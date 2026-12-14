import { glob, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import type { PublicArticle, PublicPortfolio } from "@tech-blog/portfolio-core/schema";
import { identifier } from "@tech-blog/portfolio-core/schema";
import {
  articleFrontmatter,
  generateArticleId,
  isPublishedArticleData,
} from "../src/data/article-frontmatter.ts";
import { profile } from "../src/data/profile.ts";
import { projects } from "../src/data/projects.ts";
import {
  getAboutPath,
  getArticleMarkdownPath,
  getArticlePath,
  getWorkPath,
  isLocale,
  type Locale,
  locales,
} from "../src/i18n/config.ts";

process.env.TZ = "UTC";

const contentDirectory = fileURLToPath(new URL("../src/content/articles/", import.meta.url));
const outputDirectory = new URL("../packages/portfolio-core/generated/", import.meta.url);
const articles: Record<Locale, PublicArticle[]> = { ja: [], en: [] };
const visited = new Set<string>();

for await (const filename of glob("**/*.md", { cwd: contentDirectory })) {
  const { frontmatter } = parseFrontmatter(
    await readFile(join(contentDirectory, filename), "utf8"),
  );
  const id = generateArticleId({ entry: filename, data: frontmatter });
  const slash = id.indexOf("/");
  const locale = id.slice(0, slash);
  if (slash < 0 || !isLocale(locale)) continue;

  const article = articleFrontmatter.parse(frontmatter);
  if (!isPublishedArticleData(article)) continue;
  if (visited.has(id)) throw new Error(`Duplicate public article ID: ${id}`);
  visited.add(id);

  const slug = identifier.parse(id.slice(slash + 1));
  const pathSlug = encodeURIComponent(slug);
  articles[locale].push({
    slug,
    title: article.title,
    description: article.description,
    publishedAt: article.publishedAt.toISOString(),
    updatedAt: article.updatedAt?.toISOString(),
    tags: article.tags,
    projectIds: article.projectIds,
    path: getArticlePath(locale, pathSlug),
    markdownPath: getArticleMarkdownPath(locale, pathSlug),
  });
}

async function writeSnapshot(locale: Locale, data: PublicPortfolio) {
  const target = new URL(`${locale}.json`, outputDirectory);
  const temporary = new URL(`.${locale}.${process.pid}.tmp`, outputDirectory);
  const json = `${JSON.stringify(data, null, 2)}\n`;

  const previous = await readFile(target, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (previous === json) return;
  await writeFile(temporary, json);
  await rename(temporary, target);
}

await mkdir(outputDirectory, { recursive: true });
await Promise.all(
  locales.map((locale) =>
    writeSnapshot(locale, {
      profile: {
        name: profile.name,
        role: profile.role,
        bio: profile.bio[locale],
        path: getAboutPath(locale),
        technicalStack: profile.technicalStack,
      },
      projects: projects.map((project) => ({
        id: project.id,
        title: project.title[locale],
        tagline: project.tagline[locale],
        description: project.description[locale],
        category: project.category,
        status: project.status,
        stack: project.stack,
        path: getWorkPath(locale, project.id),
      })),
      articles: articles[locale].sort(
        (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug, "en"),
      ),
    }),
  ),
);
