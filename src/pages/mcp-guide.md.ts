import type { APIRoute } from "astro";
import guide from "../../docs/mcp.md?raw";

export const GET: APIRoute = () => {
  const host = import.meta.env.PUBLIC_PORTFOLIO_MCP_HOST;
  const endpoint = host && /^[a-z0-9.-]+$/i.test(host) ? `https://${host}/mcp` : "unpublished";
  return new Response(guide.replace("{{MCP_URL}}", endpoint), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
