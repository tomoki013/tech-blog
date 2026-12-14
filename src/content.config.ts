import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { articleFrontmatter, generateArticleId } from "@/data/article-frontmatter";

const articles = defineCollection({
  loader: glob({
    base: "./src/content/articles",
    pattern: "**/*.md",
    generateId: generateArticleId,
  }),
  schema: articleFrontmatter,
});

export const collections = { articles };
