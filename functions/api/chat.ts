import {
  buildSystemInstruction,
  DEFAULT_MODEL_ID,
  CLOUDFLARE_MODELS,
  type AppLang,
  type WorkspaceMode,
} from '../../src/lib/models';

interface WorkersAiBinding {
  run: (
    model: string,
    inputs: {
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
      stream?: boolean;
      max_tokens?: number;
    }
  ) => Promise<ReadableStream<Uint8Array> | { response?: string }>;
}

interface Env {
  AI?: WorkersAiBinding;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface ChatRequestBody {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  mode?: WorkspaceMode;
  model?: string;
  customPrompt?: string;
  lang?: AppLang;
  fastMode?: boolean;
  documents?: Array<{ name: string; content: string }>;
}

export const onRequestPost = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context;

  if (!env.AI) {
    return new Response(
      JSON.stringify({
        error:
          'Cloudflare Workers AI binding ("AI") is not configured. Add [ai] binding = "AI" in Cloudflare Pages Settings > Functions > Bindings.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response(JSON.stringify({ error: 'Messages array is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const mode: WorkspaceMode =
    body.mode === 'coding' || body.mode === 'document' ? body.mode : 'general';
  const lang: AppLang = body.lang === 'en' ? 'en' : 'fa';

  const fastMode = body.fastMode !== false;

  const allowedModelIds = new Set(CLOUDFLARE_MODELS.map((m) => m.id));
  const selectedModel =
    body.model && allowedModelIds.has(body.model) ? body.model : DEFAULT_MODEL_ID;

  const systemInstruction = buildSystemInstruction({
    mode,
    customPrompt: body.customPrompt,
    lang,
    fastMode,
  });

  const documents = Array.isArray(body.documents) ? body.documents : [];
  const docsPrefix =
    documents.length > 0
      ? `[Attached Documents]\n${documents
          .map(
            (doc, idx) =>
              `--- Document ${idx + 1}: ${doc.name} ---\n${doc.content.slice(0, 32000)}`
          )
          .join('\n\n')}\n[End Attached Documents]\n\n`
      : '';

  const sanitizedMessages = body.messages
    .filter(
      (m) =>
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-14);

  const cfMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemInstruction },
    ...sanitizedMessages.map((msg, idx) => {
      const isLastUser = idx === sanitizedMessages.length - 1 && msg.role === 'user';
      return {
        role: msg.role,
        content: isLastUser && docsPrefix ? `${docsPrefix}${msg.content}` : msg.content,
      };
    }),
  ];

  try {
    const aiResult = await env.AI.run(selectedModel, {
      messages: cfMessages,
      stream: true,
      max_tokens: fastMode ? 1536 : 2048,
    });

    const encoder = new TextEncoder();

    if (aiResult instanceof ReadableStream) {
      const decoder = new TextDecoder();
      let buffer = '';

      const transformed = new ReadableStream<Uint8Array>({
        async start(controller) {
          const reader = aiResult.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() ?? '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith('data:')) continue;
                const payload = trimmed.slice(5).trim();
                if (!payload || payload === '[DONE]') continue;

                try {
                  const parsed = JSON.parse(payload) as {
                    response?: string;
                    choices?: Array<{ delta?: { content?: string } }>;
                  };
                  const text =
                    parsed.response ?? parsed.choices?.[0]?.delta?.content ?? '';
                  if (text) {
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
                    );
                  }
                } catch {
                  // Ignore malformed partial SSE frames
                }
              }
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Stream interrupted.';
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`)
            );
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        },
      });

      return new Response(transformed, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        },
      });
    }

    const singleText =
      typeof aiResult === 'object' && aiResult && 'response' in aiResult
        ? String(aiResult.response ?? '')
        : '';

    const singleStream = new ReadableStream<Uint8Array>({
      start(controller) {
        if (singleText) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text: singleText })}\n\n`)
          );
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    return new Response(singleStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Workers AI execution failed.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
