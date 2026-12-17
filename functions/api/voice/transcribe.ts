interface WorkersAiBinding {
  run: (
    model: string,
    inputs: Record<string, unknown>
  ) => Promise<{ text?: string; vtt?: string }>;
}

interface PagesContext {
  request: Request;
  env: {
    AI?: WorkersAiBinding;
  };
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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
      JSON.stringify({ error: 'Workers AI binding is not configured.' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  }

  let body: { audioBase64?: string; lang?: string };
  try {
    body = (await request.json()) as { audioBase64?: string; lang?: string };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }

  const audioBase64 = body.audioBase64?.trim();
  if (!audioBase64) {
    return new Response(JSON.stringify({ error: 'audioBase64 is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  }

  const language = body.lang === 'fa' ? 'fa' : body.lang === 'en' ? 'en' : undefined;

  try {
    const result = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
      audio: audioBase64,
      task: 'transcribe',
      vad_filter: true,
      ...(language ? { language } : {}),
    });

    return new Response(
      JSON.stringify({ text: (result?.text ?? '').trim() }),
      { headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
    );
  } catch (turboError) {
    try {
      const audioBytes = Array.from(base64ToUint8Array(audioBase64));
      const fallback = await env.AI.run('@cf/openai/whisper', {
        audio: audioBytes,
      });
      return new Response(
        JSON.stringify({ text: (fallback?.text ?? '').trim() }),
        { headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } }
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : turboError instanceof Error
            ? turboError.message
            : 'Transcription failed.';
      return new Response(JSON.stringify({ error: message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      });
    }
  }
};
