import { describe, expect, it } from "vitest";
import { loadPortfolio } from "../src/data.ts";
import { createReadTools } from "../src/tools.ts";

describe("published portfolio data", () => {
  it("contains the same routes and allowlisted fields for both interfaces", async () => {
    for (const locale of ["ja", "en"] as const) {
      const { articles, profile, projects } = await loadPortfolio(locale);
      expect(articles.length).toBeGreaterThan(0);
      expect(
        articles.some(({ slug }) => slug === "tabidea-itinerary-pipeline-cloud-run-migration"),
      ).toBe(false);
      expect(
        articles.every((article) =>
          article.path.startsWith(locale === "en" ? "/en/articles/" : "/articles/"),
        ),
      ).toBe(true);
      expect(Object.keys(articles[0]).sort()).toEqual(
        expect.arrayContaining([
          "description",
          "markdownPath",
          "path",
          "projectIds",
          "publishedAt",
          "slug",
          "tags",
          "title",
        ]),
      );
      expect(articles[0]).not.toHaveProperty("draft");
      expect(articles[0]).not.toHaveProperty("body");
      expect(profile.technicalStack).toContain("Astro");
      expect(projects[0]).not.toHaveProperty("systemArchitecture");
    }
  });

  it("uses locale, pagination, normalized search and project filters", async () => {
    const tools = createReadTools(loadPortfolio, "https://portfolio.example.com");
    const list = tools.find(({ name }) => name === "list_articles");
    const search = tools.find(({ name }) => name === "search_articles");

    const first = await list?.execute({ locale: "en", limit: 1 });
    const next = await list?.execute({ locale: "en", limit: 1, offset: 1 });
    expect(first?.nextOffset).toBe(1);
    expect(first?.articles).not.toEqual(next?.articles);
    expect(await search?.execute({ query: "ＴＡＢＩＤＥＡ", projectId: "tabidea" })).toMatchObject({
      locale: "ja",
      articles: expect.arrayContaining([expect.objectContaining({ projectIds: ["tabidea"] })]),
    });
    await expect(search?.execute({ query: "   " })).rejects.toThrow("Invalid tool arguments");
    await expect(list?.execute({ limit: 31 })).rejects.toThrow("Invalid tool arguments");
  });
});
