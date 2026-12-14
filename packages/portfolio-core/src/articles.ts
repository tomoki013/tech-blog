import type { PublicArticle } from "./schemas.ts";

interface ArticleFilters {
  limit?: number;
  offset?: number;
  projectId?: string;
  query?: string;
}

const normalize = (value: string) => value.normalize("NFKC").toLowerCase();

export function listArticles(articles: PublicArticle[], filters: ArticleFilters) {
  const { limit = 10, offset = 0, projectId, query } = filters;
  const terms = query ? normalize(query).split(/\s+/u).filter(Boolean) : [];
  const matches = articles.filter((article) => {
    if (projectId && !article.projectIds.includes(projectId)) return false;
    if (terms.length === 0) return true;

    const searchable = normalize(
      [article.title, article.description, article.slug, ...article.tags].join(" "),
    );
    return terms.every((term) => searchable.includes(term));
  });

  const end = offset + limit;
  return {
    articles: matches.slice(offset, end),
    total: matches.length,
    nextOffset: end < matches.length ? end : null,
  };
}
