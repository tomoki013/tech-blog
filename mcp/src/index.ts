import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { isAllowedRequest, jsonResponse, limitRequestBody } from "./middleware/request.ts";
import { createServer } from "./server.ts";

interface Env {
  MCP_ENABLED: string;
  MCP_ORIGIN: string;
  SITE_ORIGIN: string;
  PORTFOLIO_RATE_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!isAllowedRequest(request, env.MCP_ORIGIN)) {
      return jsonResponse({ error: "Forbidden host or origin" }, 403);
    }

    const { pathname } = new URL(request.url);
    if (pathname !== "/mcp" && pathname !== "/health") {
      return jsonResponse({ error: "Not found" }, 404);
    }
    if (env.MCP_ENABLED !== "true") {
      return jsonResponse({ status: "disabled" }, 503);
    }
    if (pathname === "/health" && request.method === "GET") {
      return jsonResponse({ status: "ok" });
    }
    if (pathname !== "/mcp" || request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, {
        Allow: pathname === "/mcp" ? "POST" : "GET",
      });
    }

    try {
      const { success } = await env.PORTFOLIO_RATE_LIMIT.limit({
        key: request.headers.get("CF-Connecting-IP") ?? "unknown",
      });
      if (!success)
        return jsonResponse({ error: "Rate limit exceeded" }, 429, { "Retry-After": "60" });

      const bounded = await limitRequestBody(request);
      if (!bounded) return jsonResponse({ error: "Request body too large" }, 413);

      const server = createServer(env.SITE_ORIGIN);
      const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
      try {
        await server.connect(transport);
        const response = await transport.handleRequest(bounded);
        const headers = new Headers(response.headers);
        headers.set("Cache-Control", "no-store");
        headers.set("X-Content-Type-Options", "nosniff");
        return new Response(response.body, { status: response.status, headers });
      } finally {
        await server.close();
      }
    } catch {
      console.error("Portfolio MCP request failed");
      return jsonResponse({ error: "Portfolio MCP unavailable" }, 503);
    }
  },
};
