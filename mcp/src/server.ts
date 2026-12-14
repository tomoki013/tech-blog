import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadPortfolio } from "@tech-blog/portfolio-core/data";
import {
  createReadTools,
  readAnnotations,
  sourceNotice,
  ToolInputError,
} from "@tech-blog/portfolio-core/tools";

export function createServer(siteOrigin: string) {
  const server = new McpServer(
    { name: "tomokichi-portfolio", version: "0.1.0" },
    { instructions: sourceNotice },
  );

  for (const tool of createReadTools(loadPortfolio, siteOrigin)) {
    server.registerTool(
      tool.name,
      { description: tool.description, inputSchema: tool.schema, annotations: readAnnotations },
      async (input, { signal }) => {
        try {
          const result = await tool.execute(input, undefined, signal);
          return {
            content: [{ type: "text", text: JSON.stringify(result) }],
            structuredContent: result,
          };
        } catch (error) {
          if (!(error instanceof ToolInputError)) throw error;
          return { isError: true, content: [{ type: "text", text: error.message }] };
        }
      },
    );
  }

  return server;
}
