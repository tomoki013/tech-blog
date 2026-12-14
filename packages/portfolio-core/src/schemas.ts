import * as z from "zod/mini";

export const locales = ["ja", "en"] as const;
export const defaultLocale = "ja";
export const localeSchema = z.enum(locales);
export type Locale = z.infer<typeof localeSchema>;

export const localeInput = { locale: z.optional(localeSchema) };
// Keep Unicode matching in runtime validation so the advertised JSON Schema stays portable.
export const identifier = z.string().check(
  z.minLength(1),
  z.maxLength(160),
  z.refine((value: string) => /^[\p{L}\p{M}\p{N}_-]+$/u.test(value)),
);

export const profileInput = z.strictObject(localeInput);
export const projectInput = z.strictObject({ ...localeInput, id: identifier });
export const articleInput = z.strictObject({ ...localeInput, slug: identifier });

const pagination = {
  limit: z.optional(z.int().check(z.minimum(1), z.maximum(30))),
  offset: z.optional(z.int().check(z.minimum(0))),
};

const articleFilters = { ...localeInput, ...pagination, projectId: z.optional(identifier) };
export const listArticlesInput = z.strictObject(articleFilters);
export const searchArticlesInput = z.strictObject({
  ...articleFilters,
  query: z.string().check(z.maxLength(160), z.trim(), z.minLength(1)),
});

export interface PublicProfile {
  name: string;
  role: string;
  bio: string;
  path: string;
  technicalStack: string[];
}

export interface PublicProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  status: string;
  stack: string[];
  path: string;
}

export interface PublicArticle {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  projectIds: string[];
  path: string;
  markdownPath: string;
}

export interface PublicPortfolio {
  profile: PublicProfile;
  projects: PublicProject[];
  articles: PublicArticle[];
}
