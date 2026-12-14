import {
  articleInput,
  type Locale,
  localeInput,
  type PublicPortfolio,
  projectInput,
} from "@tech-blog/portfolio-core/schema";
import { defineTool, publicPath, ToolInputError } from "@tech-blog/portfolio-core/tools";
import * as z from "zod/mini";
import {
  getAboutPath,
  getArchivedPath,
  getArticlesPath,
  getDisclaimerPath,
  getHomePath,
  getLicensePath,
  getPrivacyPath,
  getWorksPath,
} from "../i18n/config.ts";

const pages = {
  home: getHomePath,
  about: getAboutPath,
  works: getWorksPath,
  articles: getArticlesPath,
  archived: getArchivedPath,
  privacy: getPrivacyPath,
  disclaimer: getDisclaimerPath,
  license: getLicensePath,
};
const pageInput = z.strictObject({ ...localeInput, page: z.enum(pagesToNames()) });

function pagesToNames() {
  return Object.keys(pages) as (keyof typeof pages)[];
}

export function createNavigationTools(
  load: (locale: Locale) => Promise<PublicPortfolio>,
  origin: string,
  navigate: (path: string) => Promise<void>,
) {
  async function open(path: string | undefined, signal?: AbortSignal) {
    signal?.throwIfAborted();
    if (!path) throw new ToolInputError("Published page not found.");

    const url = publicPath(origin, path);
    await navigate(path);
    return { url };
  }

  return [
    defineTool(
      "navigate_to_project",
      "Open a published project in this tab using its ID from list_projects.",
      projectInput,
      async ({ id }, locale, signal) =>
        open((await load(locale)).projects.find((project) => project.id === id)?.path, signal),
    ),
    defineTool(
      "navigate_to_article",
      "Open a published article in this tab using its slug from list_articles or search_articles.",
      articleInput,
      async ({ slug }, locale, signal) =>
        open((await load(locale)).articles.find((article) => article.slug === slug)?.path, signal),
    ),
    defineTool(
      "navigate_to_page",
      "Open a named public page in this tab.",
      pageInput,
      ({ page }, locale, signal) => open(pages[page](locale), signal),
    ),
  ];
}
