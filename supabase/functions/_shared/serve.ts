// Any page may call this, because it needs the caller's own sign-in, which the browser never sends by itself.
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
};

export const serve = (answerTo: (request: Request) => Promise<Response>) =>
  Deno.serve(async (request) => {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const answer = await answerTo(request);
    for (const [name, value] of Object.entries(cors)) answer.headers.set(name, value);
    return answer;
  });
