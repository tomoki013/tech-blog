const BODY_LIMIT = 16 * 1024;

export function jsonResponse(body: object, status = 200, headers?: Record<string, string>) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
  });
}

export function isAllowedRequest(request: Request, endpoint: string) {
  const publicOrigin = new URL(endpoint);
  const host = request.headers.get("Host");
  const origin = request.headers.get("Origin");
  return (
    new URL(request.url).origin === publicOrigin.origin &&
    (host === null || host.toLowerCase() === publicOrigin.host) &&
    (origin === null || origin === publicOrigin.origin)
  );
}

export async function limitRequestBody(request: Request) {
  if (Number(request.headers.get("Content-Length")) > BODY_LIMIT) return null;
  if (!request.body) return request;

  const reader = request.body.getReader();
  const bytes = new Uint8Array(BODY_LIMIT);
  let length = 0;

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value.byteLength > BODY_LIMIT - length) {
        void reader.cancel().catch(() => {});
        return null;
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  return new Request(request, { body: bytes.subarray(0, length) });
}
