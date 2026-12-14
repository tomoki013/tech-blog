import { describe, expect, it, vi } from "vitest";
import { installWebMcp } from "./register.ts";
import type { WebMcpDocument, WebMcpTool } from "./types.ts";

function setup(supported: boolean) {
  const view = Object.assign(new EventTarget(), {
    location: { origin: "https://portfolio.example.com" },
    top: undefined as unknown,
  });
  view.top = view;

  const registered = new Map<string, WebMcpTool>();
  const registerTool = vi.fn(async (tool: WebMcpTool, { signal }: { signal: AbortSignal }) => {
    if (signal.aborted) throw signal.reason;
    if (registered.has(tool.name)) throw new Error("Duplicate tool");
    registered.set(tool.name, tool);
    signal.addEventListener("abort", () => registered.delete(tool.name), { once: true });
  });

  const page = {
    modelContext: supported ? { registerTool } : undefined,
    documentElement: { lang: "ja" },
    defaultView: view,
  };
  return { page, doc: page as unknown as WebMcpDocument, view, registered, registerTool };
}

describe("WebMCP registration", () => {
  it("leaves an unsupported document untouched", () => {
    const { doc, registerTool } = setup(false);
    const navigate = vi.fn(async () => {});
    expect(installWebMcp(doc, navigate)).toBeUndefined();
    expect(registerTool).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("registers once per document, uses the current locale and restores BFCache tools", async () => {
    const { doc, page, view, registered, registerTool } = setup(true);
    const navigate = vi.fn(async (_path: string) => {});
    const ready = installWebMcp(doc, navigate);
    expect(installWebMcp(doc, navigate)).toBe(ready);
    await ready;
    expect(registered.size).toBe(10);
    expect(registered.get("get_article")?.annotations.untrustedContentHint).toBe(true);

    page.documentElement.lang = "en";
    const profile = await registered.get("get_profile")?.execute({});
    expect(profile).toMatchObject({
      content: [{ text: expect.stringContaining("https://portfolio.example.com/en/about/") }],
    });
    await registered.get("navigate_to_article")?.execute({ slug: "about-this-blog" });
    await registered.get("navigate_to_project")?.execute({ id: "tech-blog", locale: "ja" });
    await registered.get("navigate_to_page")?.execute({ page: "about" });
    expect(navigate.mock.calls).toEqual([
      ["/en/articles/about-this-blog/"],
      ["/works/tech-blog/"],
      ["/en/about/"],
    ]);

    view.dispatchEvent(new Event("pagehide"));
    expect(registered.size).toBe(0);
    view.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    await installWebMcp(doc, navigate);
    expect(registerTool).toHaveBeenCalledTimes(20);
    expect(registered.size).toBe(10);
  });

  it("rejects unknown, unpublished, arbitrary and cancelled destinations", async () => {
    const { doc, registered } = setup(true);
    const navigate = vi.fn(async () => {});
    await installWebMcp(doc, navigate);
    const checks = [
      ["navigate_to_project", { id: "missing" }],
      ["navigate_to_article", { slug: "tabidea-itinerary-pipeline-cloud-run-migration" }],
      ["navigate_to_page", { page: "https://example.com" }],
      ["navigate_to_page", { page: "about", url: "https://example.com" }],
    ] as const;
    for (const [name, input] of checks) {
      expect(await registered.get(name)?.execute(input)).toMatchObject({ isError: true });
    }
    await expect(
      registered
        .get("navigate_to_page")
        ?.execute({ page: "about" }, { signal: AbortSignal.abort() }),
    ).rejects.toHaveProperty("name", "AbortError");
    expect(navigate).not.toHaveBeenCalled();
  });
});
