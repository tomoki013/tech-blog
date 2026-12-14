import { z } from "astro/zod";
import { slug as githubSlug } from "github-slugger";
import { projectIds } from "./project-ids.ts";

export const articleFrontmatter = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
  projectIds: z.array(z.enum(projectIds)).default([]),
});

export function generateArticleId({
  entry,
  data,
}: {
  entry: string;
  data: Record<string, unknown>;
}) {
  if (data.slug) return String(data.slug);

  // Use the same slug algorithm as Astro's default Markdown glob loader.
  return entry
    .replace(/\.md$/, "")
    .split("/")
    .map((segment) => githubSlug(segment))
    .join("/")
    .replace(/\/index$/, "");
}

export function isPublishedArticleData(data: { draft: boolean }) {
  return !data.draft;
}
