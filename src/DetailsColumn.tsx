import { Chip } from '@mui/material';
import { Scale } from 'lucide-react';
import type { Article } from './api';

type DetailsColumnProps = {
  article: Article | undefined;
  t: (text: string) => string;
  emblems: Record<string, string>;
  headings: string[];
  headingId: (text: string) => string;
};

export function DetailsColumn({ article, t, emblems, headings, headingId }: DetailsColumnProps) {
  return (
    <aside className="details">
      <div className="details-label">
        {article?.category === 'Characters' ? t('CHARACTER DOSSIER') : t('ARCHIVE NOTES')}
        <span>↗</span>
      </div>

      {article?.category === 'Characters' ? (
        <div className="dossier">
          <div className="sigil">
            <div className="sigil-ring" />
            <div className="sigil-ring inner" />
            <span>{emblems[article.slug] || '✧'}</span>
            <i>✧</i>
            <small>{(article.stats['Held law'] || article.stats['Elemental power'])?.toUpperCase()}</small>
          </div>
          <div className="dossier-title">
            <h2>{article.title}</h2>
            <p>{article.stats.Title || article.stats['Held law'] || article.stats['Elemental power']}</p>
            <Chip size="small" variant="outlined" label={article.stats.Role || t('Law holder')} />
          </div>
          <dl>
            {Object.entries(article.stats).map(([k, v]) => (
              <div key={k}>
                <dt>{t(k)}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="dossier-footer">
            <span /> {t('Source-backed profile')}
          </div>
        </div>
      ) : (
        <div className="note-card">
          <Scale size={26} />
          <h3>{t('Power follows proof.')}</h3>
          <p>{t('Laws are unique. Physical powers are shared. Every claim has a consequence.')}</p>
        </div>
      )}

      <div className="contents">
        <p className="eyebrow">{t('ON THIS PAGE')}</p>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          {t('Overview')}
        </a>
        {headings.map((h) => (
          <a
            href={`#${headingId(h)}`}
            key={h}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(headingId(h))?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {h}
          </a>
        ))}
        <p className="margin-note">
          “{t('Which was to be demonstrated.')}”
          <span>{t('— THE NAME QUODERAT')}</span>
        </p>
      </div>
    </aside>
  );
}
