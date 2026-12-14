interface PagesContext {
  env: {
    AI?: unknown;
  };
}

export const onRequestGet = async (context: PagesContext): Promise<Response> => {
  return new Response(
    JSON.stringify({
      ok: Boolean(context.env.AI),
      runtime: 'cloudflare-workers-ai',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );
};
