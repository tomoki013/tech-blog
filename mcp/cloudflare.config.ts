import { bindings, defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
  const host = process.env.MCP_HOST;
  if (host && !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(host)) {
    throw new Error("MCP_HOST must be a hostname in your Cloudflare zone.");
  }

  const site = new URL(
    process.env.PUBLIC_SITE_URL || "https://engineer-blog.tomoki-ttttt.workers.dev",
  );
  if (host?.toLowerCase() === site.hostname) {
    throw new Error("MCP_HOST must be separate from the Astro website hostname.");
  }
  const workersDev = host?.toLowerCase().endsWith(".workers.dev") ?? false;
  if (workersDev && !host?.toLowerCase().startsWith("portfolio-mcp.")) {
    throw new Error("Use the portfolio-mcp Worker hostname on workers.dev.");
  }
  return {
    worker: {
      name: "portfolio-mcp",
      entrypoint: "./src/index.ts",
      compatibilityDate: "2026-12-14",
      compatibilityFlags: ["nodejs_compat"],
      domains: host && !workersDev ? [host.toLowerCase()] : [],
      workersDev,
      previewUrls: false,
      observability: { enabled: true, redactQueryString: true },
      env: {
        MCP_ENABLED: bindings.text(process.env.MCP_ENABLED ?? "true"),
        MCP_ORIGIN: bindings.text(
          mode === "development" || !host
            ? "http://127.0.0.1:8787"
            : `https://${host.toLowerCase()}`,
        ),
        SITE_ORIGIN: bindings.text(site.origin),
        PORTFOLIO_RATE_LIMIT: bindings.rateLimit({
          namespace: "10101",
          simple: { limit: 60, period: 60 },
        }),
      },
    },
  };
});
