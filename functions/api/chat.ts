import {
  buildSystemInstruction,
  DEFAULT_VISION_MODEL_ID,
  isVisionModel,
  resolveActiveModelId,
  type AppLang,
  type WorkspaceMode,
} from '../../src/lib/models';

const MOONDREAM_MODEL_ID = '@cf/moondream/moondream3.1-9B-A2B';

type CloudflareContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

interface CloudflareChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | CloudflareContentPart[];
}

interface WorkersAiBinding {
  run: (
    model: string,
    inputs:
      | {
          messages: CloudflareChatMessage[];
          stream?: boolean;
          max_tokens?: number;
        }
      | {
          task: 'query' | 'caption' | 'point' | 'detect';
          image?: string;
          question?: string;
          reasoning?: boolean;
          max_tokens?: number;
          stream?: boolean;
        }
  ) => Promise<
    | ReadableStream<Uint8Array>
    | {
        response?: string;
        answer?: string;
        caption?: string;
        description?: string;
        text?: string;
        output_text?: string;
        choices?: Array<{ message?: { content?: string } }>;
      }
  >;
}

interface Env {
  AI?: WorkersAiBinding;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface ChatImageInput {
  name?: string;
  mimeType?: string;
  dataUrl: string;
}

interface ChatRequestBody {
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    images?: ChatImageInput[];
  }>;
  mode?: WorkspaceMode;
  model?: string;
  customPrompt?: string;
  lang?: AppLang;
  fastMode?: boolean;
  documents?: Array<{ name: string; content: string }>;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function extractResultText(result: unknown): string {
  if (typeof result === 'string') return result;
  if (!result || typeof result !== 'object') return '';
  const obj = result as Record<string, unknown>;
  if (typeof obj.response === 'string') return obj.response;
  if (typeof obj.answer === 'string') return obj.answer;
  if (typeof obj.caption === 'string') return obj.caption;
  if (typeof obj.description === 'string') return obj.description;
  if (typeof obj.text === 'string') return obj.text;
  if (typeof obj.output_text === 'string') return obj.output_text;
  if (typeof obj.token === 'string') return obj.token;
  if (typeof obj.chunk === 'string') return obj.chunk;
  if (typeof obj.delta === 'string') return obj.delta;
  if (obj.delta && typeof obj.delta === 'object') {
    const d = obj.delta as { content?: unknown; text?: unknown };
    if (typeof d.content === 'string') return d.content;
    if (typeof d.text === 'string') return d.text;
  }
  const choices = obj.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as {
      delta?: { content?: string; text?: string };
      message?: { content?: string };
    };
    return (
      first.delta?.content ??
      first.delta?.text ??
      first.message?.content ??
      ''
    );
  }
  return '';
}

export const onRequestOptions = async (): Promise<Response> => {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
};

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
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      }
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response(JSON.stringify({ error: 'Messages array is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }

  const mode: WorkspaceMode =
    body.mode === 'coding' || body.mode === 'document' ? body.mode : 'general';
  const lang: AppLang = body.lang === 'en' ? 'en' : 'fa';
  const fastMode = body.fastMode !== false;

  const selectedModel = resolveActiveModelId(body.model);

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
    .filter((m) => {
      const hasText = typeof m.content === 'string' && m.content.trim().length > 0;
      const hasImgs = Array.isArray(m.images) && m.images.length > 0;
      return (m.role === 'user' || m.role === 'assistant') && (hasText || hasImgs);
    })
    .slice(-14);

  if (sanitizedMessages.length === 0) {
    return new Response(JSON.stringify({ error: 'At least one non-empty message is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }

  const imageMsgIndices = sanitizedMessages
    .map((m, idx) =>
      m.role === 'user' && Array.isArray(m.images) && m.images.length > 0 ? idx : -1
    )
    .filter((idx) => idx >= 0);
  const activeImageIndexSet = new Set(imageMsgIndices.slice(-2));
  const hasAnyImages = activeImageIndexSet.size > 0;

  let targetModel = selectedModel;
  if (hasAnyImages && !isVisionModel(targetModel)) {
    targetModel = DEFAULT_VISION_MODEL_ID;
  }

  try {
    let aiResult:
      | ReadableStream<Uint8Array>
      | {
          response?: string;
          answer?: string;
          caption?: string;
          description?: string;
          text?: string;
          output_text?: string;
          choices?: Array<{ message?: { content?: string } }>;
        };

    if (targetModel === MOONDREAM_MODEL_ID && hasAnyImages) {
      // Moondream 3.1 returns reliable `{ answer }` JSON with `stream: false`
      const lastImageIdx = imageMsgIndices[imageMsgIndices.length - 1];
      const latestImage = sanitizedMessages[lastImageIdx]?.images?.[0]?.dataUrl;
      const lastUserMsg = [...sanitizedMessages].reverse().find((m) => m.role === 'user');
      const rawPrompt =
        lastUserMsg?.content.trim() || 'Describe this image in detail.';
      const fullPrompt = docsPrefix ? `${docsPrefix}${rawPrompt}` : rawPrompt;
      const question =
        lang === 'fa'
          ? `${fullPrompt}\n(Please answer in clear Persian if possible.)`
          : fullPrompt;

      aiResult = await env.AI.run(MOONDREAM_MODEL_ID, {
        task: 'query',
        image: latestImage,
        question,
        reasoning: !fastMode,
        max_tokens: fastMode ? 1024 : 2048,
        stream: false,
      });
    } else {
      if (targetModel === MOONDREAM_MODEL_ID && !hasAnyImages) {
        // Use Gemma 4 Vision for text-only follow-ups so multi-turn chat keeps full context
        targetModel = DEFAULT_VISION_MODEL_ID;
      }

      const cfMessages: CloudflareChatMessage[] = [
        { role: 'system', content: systemInstruction },
        ...sanitizedMessages.map((msg, idx): CloudflareChatMessage => {
          const isLastUser = idx === sanitizedMessages.length - 1 && msg.role === 'user';
          const baseText =
            msg.content.trim() ||
            (lang === 'fa' ? 'این تصویر را با جزئیات تحلیل کن.' : 'Analyze this image in detail.');
          const textContent = isLastUser && docsPrefix ? `${docsPrefix}${baseText}` : baseText;

          if (activeImageIndexSet.has(idx) && Array.isArray(msg.images) && msg.images.length > 0) {
            const parts: CloudflareContentPart[] = [
              { type: 'text', text: textContent },
              ...msg.images.slice(0, 4).map((img) => ({
                type: 'image_url' as const,
                image_url: { url: img.dataUrl },
              })),
            ];
            return {
              role: 'user',
              content: parts,
            };
          }

          return {
            role: msg.role,
            content: textContent,
          };
        }),
      ];

      aiResult = await env.AI.run(targetModel, {
        messages: cfMessages,
        stream: true,
        max_tokens: fastMode ? 2048 : 3072,
      });
    }

    const encoder = new TextEncoder();

    if (aiResult instanceof ReadableStream) {
      const decoder = new TextDecoder();
      let buffer = '';
      let emittedAnyText = false;

      const processLine = (
        line: string,
        controller: ReadableStreamDefaultController<Uint8Array>
      ) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) return;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') return;

        try {
          const parsed = JSON.parse(payload);
          const text = extractResultText(parsed);
          if (text) {
            emittedAnyText = true;
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
            );
          }
        } catch {
          // Ignore malformed partial SSE frames
        }
      };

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
                processLine(line, controller);
              }
            }
            buffer += decoder.decode();
            if (buffer.trim()) {
              for (const line of buffer.split('\n')) {
                processLine(line, controller);
              }
            }
            if (!emittedAnyText) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    error: 'Model returned an empty response. Please try again or switch models.',
                  })}\n\n`
                )
              );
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
          ...CORS_HEADERS,
        },
      });
    }

    const singleText = extractResultText(aiResult);
    if (!singleText) {
      return new Response(
        JSON.stringify({
          error: 'Model returned an empty response. Please try again or switch models.',
        }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
        }
      );
    }

    const singleStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ text: singleText })}\n\n`)
        );
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    return new Response(singleStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Workers AI execution failed.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }
};
