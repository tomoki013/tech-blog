import { loadPortfolio } from "@tech-blog/portfolio-core/data";
import { createReadTools, readAnnotations, ToolInputError } from "@tech-blog/portfolio-core/tools";
import { isLocale } from "../i18n/config.ts";
import { createNavigationTools } from "./navigation.ts";
import type { WebMcpDocument, WebMcpTool } from "./types.ts";

const registered = new WeakMap<WebMcpDocument, Promise<void>>();

export function installWebMcp(doc: WebMcpDocument, navigate: (path: string) => Promise<void>) {
  const modelContext = doc.modelContext;
  const view = doc.defaultView;
  if (!modelContext?.registerTool || !view || view.top !== view) return;

  const existing = registered.get(doc);
  if (existing) return existing;

  const attach = () => {
    const controller = new AbortController();
    const origin = view.location.origin;
    const tools = [
      ...createReadTools(loadPortfolio, origin).map((tool) => ({
        tool,
        annotations: readAnnotations,
      })),
      ...createNavigationTools(loadPortfolio, origin, navigate).map((tool) => ({
        tool,
        annotations: { readOnlyHint: false, untrustedContentHint: false },
      })),
    ];

    function toBrowserTool({ tool, annotations }: (typeof tools)[number]): WebMcpTool {
      return {
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations,
        async execute(input, options) {
          const locale = doc.documentElement.lang;
          const signal = options?.signal
            ? AbortSignal.any([options.signal, controller.signal])
            : controller.signal;

          try {
            const result = await tool.execute(input, isLocale(locale) ? locale : undefined, signal);
            return { content: [{ type: "text", text: JSON.stringify(result) }] };
          } catch (error) {
            if (!(error instanceof ToolInputError)) throw error;
            return { isError: true, content: [{ type: "text", text: error.message }] };
          }
        },
      };
    }

    const ready = Promise.resolve().then(async () => {
      try {
        for (const entry of tools) {
          if (controller.signal.aborted) return;
          await modelContext.registerTool(toBrowserTool(entry), { signal: controller.signal });
        }
      } catch {
        controller.abort();
      }
    });
    registered.set(doc, ready);
    view.addEventListener("pagehide", () => controller.abort(), { once: true });
    return ready;
  };

  // Astro's client router swaps page content within the same document.
  view.addEventListener("pageshow", (event) => {
    if (event.persisted) void attach();
  });
  return attach();
}
