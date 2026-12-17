import { Alert, Button } from '@mui/material';
import { ArrowUpRight, Bookmark, Check, Feather, ScrollText } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Article } from './api';
import type { Language } from './i18n';

type ArticleViewProps = {
  article: Article;
  language: Language;
  t: (text: string) => string;
  source: boolean;
  setSource: (source: boolean) => void;
  saved: string[];
  toggleSave: () => void;
  setDraft: (draft: string) => void;
  setEditing: (editing: boolean) => void;
  characterIndex: number;
  characterList: Article[];
  navigate: (slug: string) => void;
  browse: (category: string) => void;
  articles: Article[];
  headingId: (text: string) => string;
  slug: string;
};

export function ArticleView({
  article,
  language,
  t,
  source,
  setSource,
  saved,
  toggleSave,
  setDraft,
  setEditing,
  characterIndex,
  characterList,
  navigate,
  browse,
  articles,
  headingId,
  slug,
}: ArticleViewProps) {
  return (
    <>
      <div className="eyebrow">
        <span /> {t(article.category)} <span className="eyebrow-line" /> {t('SOURCE NOTES')}
      </div>

      {language === 'zh' && !article.translations?.zh && (
        <Alert severity="info">{t('Chinese translation unavailable; showing English.')}</Alert>
      )}
      <h1>{article.title}</h1>
      <p className="subtitle">{article.stats.Title || t('From the world of Quoderat')}</p>

      <div className="article-meta">
        <span>
          <Feather size={14} /> Axiom
        </span>
        <span>{t('Worldbuilding archive')}</span>
        <span>
          {Math.max(
            1,
            Math.ceil(language === 'zh' ? article.body.length / 400 : article.body.split(/\s+/).length / 200),
          )}{' '}
          {t('min read')}
        </span>
      </div>

      <div className="article-toolbar">
        <div>
          <button className={!source ? 'tab selected' : 'tab'} onClick={() => setSource(false)}>
            {t('Read')}
          </button>
          <button className={source ? 'tab selected' : 'tab'} onClick={() => setSource(true)}>
            Markdown
          </button>
        </div>
        <div className="toolbar-actions">
          <button
            className="icon-button"
            aria-label={saved.includes(slug) ? t('Unsave page') : t('Save page')}
            onClick={toggleSave}
          >
            {saved.includes(slug) ? <Check size={17} /> : <Bookmark size={17} />}
          </button>
          <Button
            size="small"
            startIcon={<Feather size={14} />}
            onClick={() => {
              setDraft(article.body);
              setEditing(true);
            }}
          >
            {t('Try editing')}
          </Button>
        </div>
      </div>

      {article.slug === 'ilar-hesabu' && (
        <div className="intro-callout">
          <span>“</span>
          <p>
            {t('His law operates everywhere,')}
            <br />
            {t('yet no one knows where he is.')}
          </p>
          <div className="callout-mark">ℕ</div>
        </div>
      )}

      {source ? (
        <pre className="source-view">{article.body}</pre>
      ) : (
        <article className="prose">
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              h2: ({ children }) => <h2 id={headingId(String(children))}>{children}</h2>,
              h3: ({ children }) => <h3 id={headingId(String(children))}>{children}</h3>,
            }}
          >
            {article.body}
          </Markdown>
        </article>
      )}

      {article.category === 'Characters' && (
        <nav className="character-pager" aria-label={t('Character navigation')}>
          <button disabled={characterIndex <= 0} onClick={() => navigate(characterList[characterIndex - 1].slug)}>
            <small>← {t('Previous')}</small>
            <strong>{characterList[characterIndex - 1]?.title || t('Start of the list')}</strong>
          </button>
          <button className="pager-index" onClick={() => browse('Characters')}>
            {t('All characters')}
            <small>
              {characterIndex + 1} / {characterList.length}
            </small>
          </button>
          <button
            disabled={characterIndex === characterList.length - 1}
            onClick={() => navigate(characterList[characterIndex + 1].slug)}
          >
            <small>{t('Next')} →</small>
            <strong>{characterList[characterIndex + 1]?.title || t('End of the list')}</strong>
          </button>
        </nav>
      )}

      <div className="source-note">
        <ScrollText size={17} />
        <span>
          {t('From')} <strong>{article.source}</strong>
          <br />
          {t('Original notes preserved. Unresolved details remain unresolved.')}
        </span>
      </div>

      <div className="related">
        <p className="eyebrow">{t('CONTINUE EXPLORING')}</p>
        <div className="related-grid">
          {articles
            .filter((a) => a.slug !== slug && ['ensa', 'dragons', 'law-holders'].includes(a.slug))
            .slice(0, 2)
            .map((a) => (
              <button key={a.slug} onClick={() => navigate(a.slug)}>
                <small>{t(a.category)}</small>
                <span>
                  {a.title}
                  <ArrowUpRight size={18} />
                </span>
              </button>
            ))}
        </div>
      </div>
    </>
  );
}
