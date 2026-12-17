import { ChevronRight, Menu, Search, X } from 'lucide-react';
import type { Article } from './api';
import type { Language } from './i18n';

type TopBarProps = {
  setMobile: (open: boolean) => void;
  t: (text: string) => string;
  slug: string;
  language: Language;
  setLanguage: (language: Language) => void;
  article: Article | undefined;
  category: string;
  query: string;
  setQuery: (query: string) => void;
  setSlug: (slug: string) => void;
  setCategory: (category: string) => void;
};

export function TopBar({
  setMobile,
  t,
  slug,
  language,
  setLanguage,
  article,
  category,
  query,
  setQuery,
  setSlug,
  setCategory,
}: TopBarProps) {
  return (
    <header className="topbar">
      <button className="mobile-menu icon-button" onClick={() => setMobile(true)} aria-label={t('Open navigation')}>
        <Menu size={21} />
      </button>

      <div className="breadcrumb">
        Quoderat <ChevronRight size={13} />{' '}
        {slug === 'home'
          ? language === 'zh'
            ? '世界首页'
            : 'The world'
          : slug.startsWith('play')
            ? language === 'zh'
              ? '游玩'
              : 'Play'
            : slug === 'gacha'
              ? language === 'zh'
                ? '抽卡'
                : 'Gacha'
              : slug === 'lore'
                ? t('Lore')
                : slug === 'suggestions'
                  ? language === 'zh'
                    ? '提问与建议'
                    : 'Questions & suggestions'
                  : t(article?.category || category)}
      </div>

      <div className="search-wrap">
        <Search size={17} />
        <input
          aria-label={t('Search the archive')}
          placeholder={t('Search the archive…')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value) {
              setSlug('');
              setCategory('All entries');
            }
          }}
        />
        {query && (
          <button className="icon-button" aria-label={t('Clear search')} onClick={() => setQuery('')}>
            <X size={14} />
          </button>
        )}
      </div>

      <div className="language-toggle" role="group" aria-label="Language / 语言">
        <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
          EN
        </button>
        <button type="button" lang="zh-CN" aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>
          中文
        </button>
      </div>
    </header>
  );
}
