import bundled from '../data/articles.json';

export type Article = {
  slug: string;
  title: string;
  category: string;
  body: string;
  source: string;
  stats: Record<string, string>;
  translations?: { zh?: { title: string; body: string; stats: Record<string, string> } };
};

// Field names the API returns, mirrored from data/article-contract.json. The
// Django serializer reads that same file, and a Vitest test asserts the two stay
// in sync, so this list is the frontend half of a single source of truth.
export const ARTICLE_FIELDS = ['slug', 'title', 'category', 'body', 'source', 'stats', 'translations'] as const;
export type ArticleField = (typeof ARTICLE_FIELDS)[number];

// Compile-time lock: Article and ARTICLE_FIELDS must describe the same shape.
type _ShapeAgrees =
  (typeof ARTICLE_FIELDS)[number] extends keyof Article
    ? keyof Article extends (typeof ARTICLE_FIELDS)[number]
      ? true
      : never
    : never;
const _shapeAgrees: _ShapeAgrees = true;
void _shapeAgrees;

const api = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_BASE;
export async function getArticles(): Promise<Article[]> {
  if (!api) return bundled as Article[];
  const response = await fetch(`${api.replace(/\/$/, '')}/articles/`);
  if (!response.ok) throw new Error('The archive could not be loaded. Check that the Django server is available.');
  return response.json();
}
export const sourceMode = api ? 'Connected archive' : 'Archive edition';
// Letters need Django to store them. A static build (no VITE_API_BASE) has nowhere to send them,
// so the letterbox is hidden and its page explains why instead of failing on submit.
export const lettersOpen = Boolean(api);
