import { ArrowUpRight } from 'lucide-react';
import type { Article } from './api';

type CatalogueViewProps = {
  query: string;
  category: string;
  filtered: Article[];
  navigate: (slug: string) => void;
  t: (text: string) => string;
  emblems: Record<string, string>;
  lawExpressions: Record<string, string>;
};

export function CatalogueView({ query, category, filtered, navigate, t, emblems, lawExpressions }: CatalogueViewProps) {
  return (
    <>
      <div className="eyebrow">{t('THE LIVING ARCHIVE')}</div>
      <h1>{query ? t('Search results') : t(category)}</h1>
      <p className="subtitle">
        {query ? `${t('Entries matching')} “${query}”` : t('Laws, lives, and the world between them.')}
      </p>
      <p className="results-count">
        {filtered.length} {t('entries')}
      </p>

      <div className={category === 'Characters' ? 'entry-list character-gallery' : 'entry-list'}>
        {filtered.map((a, index) => (
          <button key={a.slug} onClick={() => navigate(a.slug)}>
            {category === 'Characters' && (
              <div className={`character-art tone-${index % 4}`} aria-hidden="true">
                <span className="folio-number">{String(index + 1).padStart(3, '0')} / QUODERAT</span>
                <div className="engraving-orbit" />
                <div className="engraving-diamond" />
                <span className="character-emblem">{emblems[a.slug] || '✧'}</span>
                <span className="art-law">{a.stats['Held law'] || a.stats['Elemental power']}</span>
              </div>
            )}
            <span>
              <small>
                {category === 'Characters'
                  ? `No. ${String(index + 1).padStart(3, '0')} · ${['ersetu', 'imaq', 'salkhi', 'illapa'].includes(a.slug) ? t('Dragon') : 'Folio'}`
                  : t(a.category)}
              </small>
              <h2>{a.title}</h2>
              <p>
                {category === 'Characters'
                  ? lawExpressions[a.slug] || a.stats['Held law'] || a.stats['Elemental power']
                  : `${a.body.replace(/[#*]/g, '').slice(0, 125)}…`}
              </p>
            </span>
            <ArrowUpRight size={21} />
          </button>
        ))}
      </div>

      {!filtered.length && <p>{t('No entries found. Try a different search or category.')}</p>}
    </>
  );
}
