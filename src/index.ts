export interface Env {}

function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");

  return new Response(JSON.stringify(data), {
    ...init,
    headers
  });
}

export default {
  async fetch(request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    if (url.pathname === "/health") {
      return json({ ok: true, service: "cloudflare-subtools" });
    }

    if (url.pathname === "/") {
      return json({
        name: "cloudflare-subtools",
        status: "ready"
      });
    }

    return json({ error: "Not found" }, { status: 404 });
  }
} satisfies ExportedHandler<Env>;
