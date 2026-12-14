import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index.ts";

const url = new URL("https://mcp.example.com/mcp");
const env = {
  MCP_ENABLED: "true",
  MCP_ORIGIN: url.origin,
  SITE_ORIGIN: "https://portfolio.example.com",
  PORTFOLIO_RATE_LIMIT: { limit: async () => ({ success: true }) },
};

describe("Public MCP over Streamable HTTP", () => {
  it("lists seven read-only tools and returns public results with MCP 2026-07-28", async () => {
    const transport = new StreamableHTTPClientTransport(url, {
      fetch: (input, init) => worker.fetch(new Request(input, init), env),
    });
    const client = new Client(
      { name: "portfolio-test", version: "0.1.0" },
      { versionNegotiation: { mode: { pin: "2026-07-28" } } },
    );

    try {
      await client.connect(transport);
      expect(client.getProtocolEra()).toBe("modern");
      expect(client.getServerVersion()).toMatchObject({
        name: "tomokichi-portfolio",
        version: "0.1.0",
      });
      const { tools } = await client.listTools();
      expect(tools.map(({ name }) => name)).toEqual([
        "get_profile",
        "list_projects",
        "get_project",
        "get_technical_stack",
        "list_articles",
        "search_articles",
        "get_article",
      ]);
      expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
      expect(tools.find((tool) => tool.name === "search_articles")?.inputSchema).toMatchObject({
        additionalProperties: false,
        required: ["query"],
        properties: { query: { maxLength: 160 } },
      });

      const articleSchema = tools.find((tool) => tool.name === "get_article")?.inputSchema;
      expect(articleSchema?.properties?.slug).toMatchObject({ type: "string", maxLength: 160 });
      expect(articleSchema?.properties?.slug).not.toHaveProperty("pattern");

      const result = await client.callTool({
        name: "get_article",
        arguments: { slug: "about-this-blog", locale: "en" },
      });
      expect(result.structuredContent).toMatchObject({
        locale: "en",
        article: {
          slug: "about-this-blog",
          url: "https://portfolio.example.com/en/articles/about-this-blog/",
        },
      });
      expect(result.structuredContent).not.toHaveProperty("article.body");

      for (const args of [
        { slug: "tabidea-itinerary-pipeline-cloud-run-migration" },
        { slug: "about-this-blog", url: "https://example.com/" },
        { slug: "about/this/blog" },
      ]) {
        const rejected = await client.callTool({ name: "get_article", arguments: args });
        expect(rejected.isError).toBe(true);
      }
    } finally {
      await client.close();
    }
  });

  it("rejects the 2025 initialize handshake and advertises only MCP 2026-07-28", async () => {
    const request = new Request(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-11-25",
          capabilities: {},
          clientInfo: { name: "legacy-test", version: "1.0.0" },
        },
      }),
    });

    const response = await worker.fetch(request, env);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      id: 1,
      error: {
        code: -32022,
        data: { requested: "2025-11-25", supported: ["2026-07-28"] },
      },
    });
  });

  it("verifies host and origin, enforces rate and body limits, and can be disabled", async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const limited = { ...env, PORTFOLIO_RATE_LIMIT: { limit } };
    const request = (headers?: HeadersInit) => new Request(url, { method: "POST", headers });

    expect(
      (await worker.fetch(request({ Origin: "https://elsewhere.example.com" }), limited)).status,
    ).toBe(403);
    expect((await worker.fetch(request({ Host: "elsewhere.example.com" }), limited)).status).toBe(
      403,
    );
    expect(
      (
        await worker.fetch(
          new Request("https://elsewhere.example.com/mcp", { method: "POST" }),
          limited,
        )
      ).status,
    ).toBe(403);
    expect(limit).not.toHaveBeenCalled();

    const rejected = await worker.fetch(
      request({ Origin: url.origin, "CF-Connecting-IP": "192.0.2.1" }),
      limited,
    );
    expect(rejected.status).toBe(429);
    expect(rejected.headers.get("Retry-After")).toBe("60");
    expect(limit).toHaveBeenCalledWith({ key: "192.0.2.1" });

    const oversized = new Request(url, { method: "POST", body: "a".repeat(17 * 1024) });
    expect((await worker.fetch(oversized, env)).status).toBe(413);
    expect((await worker.fetch(new Request(url), env)).status).toBe(405);
    expect((await worker.fetch(request(), { ...env, MCP_ENABLED: "false" })).status).toBe(503);
    expect((await worker.fetch(new Request(new URL("/health", url)), env)).status).toBe(200);
  });
});
