import {
  createMcpHandler,
  isLegacyRequest,
  McpServer,
  WebStandardStreamableHTTPServerTransport,
} from "@modelcontextprotocol/server";
import { loadPortfolio } from "@tech-blog/portfolio-core/data";
import {
  createReadTools,
  readAnnotations,
  sourceNotice,
  ToolInputError,
} from "@tech-blog/portfolio-core/tools";

function createServer(siteOrigin: string) {
  const server = new McpServer(
    { name: "tomokichi-portfolio", version: "0.1.0" },
    { instructions: sourceNotice },
  );

  for (const tool of createReadTools(loadPortfolio, siteOrigin)) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: {
          "~standard": {
            ...tool.schema["~standard"],
            jsonSchema: {
              input: () => tool.inputSchema,
              output: () => tool.inputSchema,
            },
          },
        },
        annotations: readAnnotations,
      },
      async (input, { mcpReq }) => {
        try {
          const result = await tool.execute(input, undefined, mcpReq.signal);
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

export async function handleMcpRequest(request: Request, siteOrigin: string) {
  const factory = () => createServer(siteOrigin);
  if (!(await isLegacyRequest(request))) {
    const handler = createMcpHandler(factory, { legacy: "reject", responseMode: "json" });
    return handler.fetch(request);
  }

  // Keep the JSON response format used by existing 2025 Streamable HTTP clients.
  const server = factory();
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}
