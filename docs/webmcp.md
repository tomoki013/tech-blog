# Portfolio WebMCP v0.1.0

A WebMCP-compatible browser or agent can discover tools while visiting the
portfolio. Try this locally with `mise run dev` and a Chrome build with WebMCP
enabled. Inspect the registered tools from Chrome DevTools or a WebMCP agent.

The browser exposes the seven information tools described in the
[Public MCP guide](/mcp-guide.md). The current page language supplies the default
locale. An explicit `locale` overrides it.

| Tool | Arguments |
| --- | --- |
| `navigate_to_project` | `id` from `list_projects` |
| `navigate_to_article` | `slug` from `list_articles` or `search_articles` |
| `navigate_to_page` | `page` is one of `home`, `about`, `works`, `articles`, `archived`, `privacy`, `disclaimer`, `license` |

Navigation stays in the current tab and uses published site routes. Tool input
accepts identifiers and named pages. Each tool validates its inputs and sends
public fields only. Browser storage and cookies are outside the tool API.
The old article-only `get_current_article_markdown` tool was replaced by
`get_article`, which supplies the public Markdown URL.

Astro serves the same static pages and loads the tool module only when
`document.modelContext.registerTool` is present. Data is split by language and
loaded on the first call that needs it. The tool module and data use the site's
own origin. The deployment sends `Permissions-Policy: tools=(self)` and
`Origin-Agent-Cluster: ?1`. A site CSP should permit script modules from
`'self'`; WebMCP adds no inline scripts, eval, or third-party origins.

For an emergency stop set `PUBLIC_WEBMCP_ENABLED=false` and dispatch the Web deploy
job. Existing open tabs receive the change on a full reload. The Public MCP
Worker can be operated independently.

- [Chrome WebMCP setup and availability](https://developer.chrome.com/docs/ai/webmcp)
- [Chrome imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
