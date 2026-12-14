export const onRequestPost = async (): Promise<Response> => {
  return new Response(
    JSON.stringify({
      mode: 'browser',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );
};
