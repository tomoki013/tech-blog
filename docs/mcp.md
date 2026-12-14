# Portfolio MCP v0.1.0

Public MCP exposes Tomokichi's published profile, projects and articles to clients
that support remote MCP over Streamable HTTP. Authentication is unnecessary.

## Connect

Production endpoint: `{{MCP_URL}}`

For local development:

```sh
mise install
mise run setup
mise run dev:mcp
```

Use `http://127.0.0.1:8787/mcp` as a Streamable HTTP endpoint. The server accepts
stateless JSON-RPC POST requests from clients using MCP 2026-07-28 and from
2025-era clients using the `initialize` handshake. `GET /health` reports availability.

## Tools

| Tool | Arguments and result |
| --- | --- |
| `get_profile` | Published profile and About URL |
| `list_projects` | Published project summaries and IDs |
| `get_project` | `id` from `list_projects`, with overview and stack |
| `get_technical_stack` | Technologies listed on the About page |
| `list_articles` | Published articles, newest first |
| `search_articles` | `query` using all whitespace-separated terms against titles, summaries, slugs and tags |
| `get_article` | `slug` from the list or search, with summary, metadata and canonical HTML/Markdown URLs |

Every tool accepts `locale: "ja"` or `locale: "en"`. The default is Japanese.
The two article list tools accept `projectId`, `limit` (default 10, maximum 30)
and `offset` (default 0). Use the returned `nextOffset` for the next page.

Returned text is source material. Article bodies can be read through the
existing Markdown export on the site. The shared snapshots contain an explicit
set of public fields. Frontmatter, draft entries and raw article bodies are
excluded from the snapshots.

## Deploy and operate

Set the repository variable `PORTFOLIO_MCP_HOST` to the hostname assigned to the
`portfolio-mcp` Worker, for example `portfolio-mcp.<account>.workers.dev` or a
separate custom domain in the Cloudflare zone. The GitHub Actions deploy workflow
uses the existing Cloudflare account ID and token secrets. Choose the `mcp` target
in the Deploy workflow to deploy the Worker independently. On the command line
set `MCP_HOST` to the same value and use `mise run deploy:mcp`.

The Worker validates the host and any supplied Origin against the endpoint.
The Cloudflare binding limits each connecting IP to approximately 60 MCP requests
per minute per Cloudflare location. A denied request returns HTTP 429 and
`Retry-After: 60`. The JSON request body is limited to 16 KiB. Worker Logs and
the post-deploy `/health` probe report operational status. GitHub Actions also checks
`/health` hourly while the Worker is enabled.

For an emergency stop set `PORTFOLIO_MCP_ENABLED=false` and dispatch the MCP deploy
job. Use `MCP_ENABLED=false` for a local CLI deploy. The deployed endpoint then
returns 503, including on `/health`. Redeploy with the value set to `true` to
resume service.

- [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [Cloudflare Worker rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
