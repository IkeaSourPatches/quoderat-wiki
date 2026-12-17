import '@fontsource/stix-two-text/400.css';
import '@fontsource/stix-two-text/400-italic.css';
import '@fontsource/stix-two-text/600.css';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, ThemeProvider } from '@mui/material';
import { SaiGame } from './game/SaiGame';
import { AxiomMachine } from './game/AxiomMachine';
import { KeepItFlat } from './game/KeepItFlat';
import { SpearShieldCourt } from './game/SpearShieldCourt';
import { GameShelf, games } from './game/GameShelf';
import { Gacha } from './gacha/Gacha';
import { emblems } from './emblems';
import { LoreHome } from './LoreHome';
import { WorldHome } from './WorldHome';
import { SuggestionBox } from './SuggestionBox';
import { WorldRewound } from './timeline/WorldRewound';
import { getArticles, lettersOpen, type Article } from './api';
import { localizeArticle, translate, type Language } from './i18n';
import { lawExpressions, theme } from './theme';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ArticleView } from './ArticleView';
import { DetailsColumn } from './DetailsColumn';
import { CatalogueView } from './CatalogueView';
import { MarkdownWorkspace } from './MarkdownWorkspace';
import './styles.css';

function App() {
  const [rawArticles, setArticles] = useState<Article[]>([]);
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem('quoderat-language') === 'zh' ? 'zh' : 'en';
    } catch {
      return 'en';
    }
  });
  const t = (text: string) => translate(language, text);
  const articles = rawArticles.map((entry) => localizeArticle(entry, language));
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('quoderat-language', language);
    } catch {
      /* Preference still works in memory. */
    }
  }, [language]);

  const [error, setError] = useState('');
  const [slug, setSlug] = useState(decodeURIComponent(location.hash.slice(1)) || 'home');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(
    location.hash === '#saved'
      ? 'Saved pages'
      : location.hash.startsWith('#lore/')
        ? decodeURIComponent(location.hash.slice(6))
        : location.hash === '#browse'
          ? 'All entries'
          : 'Characters',
  );
  const [mobile, setMobile] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [source, setSource] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('quoderat-bookmarks') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    getArticles()
      .then(setArticles)
      .catch((e) => setError(e.message));

    const onHash = () => {
      const next = decodeURIComponent(location.hash.slice(1)) || 'home';
      setSlug(next);
      if (next === 'characters') setCategory('Characters');
      if (next.startsWith('lore/')) setCategory(next.slice(5));
      if (next === 'saved') setCategory('Saved pages');
      if (next === 'browse') setCategory('All entries');
    };

    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const article = articles.find((a) => a.slug === slug);
  const characterList = articles.filter((a) => a.category === 'Characters');
  const characterIndex = characterList.findIndex((a) => a.slug === slug);

  useEffect(() => {
    const zh = language === 'zh',
      search = query.trim(),
      game = games.find((g) => g.slug === slug);
    const page = search
      ? zh
        ? `搜索：${search}`
        : `Search: ${search}`
      : slug === 'home' || !rawArticles.length
        ? ''
        : game
          ? game.title[zh ? 1 : 0]
          : slug === 'play'
            ? zh
              ? '游玩'
              : 'Play'
            : slug === 'gacha'
              ? zh
                ? '抽卡'
                : 'Gacha'
              : slug === 'lore'
                ? t('Lore')
                : slug === 'suggestions'
                  ? zh
                    ? '提问与建议'
                    : 'Questions & suggestions'
                  : article
                    ? article.title
                    : t(category);
    document.title = page
      ? `${page} — ${zh ? '证毕' : 'Quoderat'}`
      : zh
        ? '证毕 — 一个力量源于法则的世界'
        : 'Quoderat — A World of Living Laws';
  }, [language, slug, query, article?.title, category, rawArticles.length]);

  const loreActive = slug === 'lore' || slug.startsWith('lore/') || (!!article && article.category !== 'Characters');

  const filtered = articles.filter(
    (a) =>
      ((category === 'All lore' ? a.category !== 'Characters' : category === 'All entries') ||
        (category === 'Saved pages' ? saved.includes(a.slug) : a.category === category)) &&
      [
        a.title,
        a.body,
        rawArticles.find((entry) => entry.slug === a.slug)?.title,
        rawArticles.find((entry) => entry.slug === a.slug)?.body,
        a.translations?.zh?.title,
        a.translations?.zh?.body,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  const browse = (cat: string) => {
    setCategory(cat);
    setSlug('');
    location.hash =
      cat === 'Characters'
        ? 'characters'
        : cat === 'Saved pages'
          ? 'saved'
          : cat === 'All entries'
            ? 'browse'
            : `lore/${encodeURIComponent(cat)}`;
    setQuery('');
    window.scrollTo(0, 0);
    setMobile(false);
  };

  const navigate = (s: string) => {
    location.hash = s;
    setSlug(s);
    setQuery('');
    setMobile(false);
    setSource(false);
    window.scrollTo(0, 0);
  };

  const toggleSave = () => {
    if (!article) return;
    const next = saved.includes(slug) ? saved.filter((x) => x !== slug) : [...saved, slug];
    setSaved(next);
    localStorage.setItem('quoderat-bookmarks', JSON.stringify(next));
  };

  const headings =
    article?.body
      .split('\n')
      .filter((x) => /^#{2,3} /.test(x))
      .map((x) => x.replace(/^#+ /, '')) || [];

  const headingId = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');

  return (
    <>
      <Sidebar
        mobile={mobile}
        setMobile={setMobile}
        slug={slug}
        article={article}
        loreActive={loreActive}
        category={category}
        characterCount={characterList.length}
        savedCount={saved.length}
        lettersOpen={lettersOpen}
        language={language}
        t={t}
        navigate={navigate}
        browse={browse}
      />

      <div className="workspace">
        <TopBar
          setMobile={setMobile}
          t={t}
          slug={slug}
          language={language}
          setLanguage={setLanguage}
          article={article}
          category={category}
          query={query}
          setQuery={setQuery}
          setSlug={setSlug}
          setCategory={setCategory}
        />

        {error ? (
          <Alert severity="error">{t(error)}</Alert>
        ) : !articles.length ? (
          <p className="loading">{t('Opening the archive…')}</p>
        ) : (
          <div className={`page ${!article || (slug === 'timeline' && !query) ? 'catalogue-page' : 'reading-page'}`}>
            <main>
              {slug === 'gacha' && !query ? (
                <Gacha language={language} articles={articles} open={navigate} />
              ) : slug === 'play' && !query ? (
                <GameShelf language={language} open={navigate} />
              ) : slug === 'play/sai' && !query ? (
                <SaiGame language={language} open={navigate} />
              ) : slug === 'play/axiom' && !query ? (
                <AxiomMachine language={language} open={navigate} />
              ) : slug === 'play/flat' && !query ? (
                <KeepItFlat language={language} open={navigate} />
              ) : slug === 'play/court' && !query ? (
                <SpearShieldCourt language={language} open={navigate} />
              ) : slug === 'suggestions' && !query ? (
                <SuggestionBox language={language} />
              ) : slug === 'home' && !query ? (
                <WorldHome
                  language={language}
                  articles={articles}
                  open={navigate}
                  browse={browse}
                  emblems={emblems}
                  lawExpressions={lawExpressions}
                />
              ) : slug === 'lore' && !query ? (
                <LoreHome language={language} articles={articles} browse={browse} />
              ) : slug === 'timeline' && !query && article ? (
                <WorldRewound language={language} article={article} articles={articles} />
              ) : article ? (
                <ArticleView
                  article={article}
                  language={language}
                  t={t}
                  source={source}
                  setSource={setSource}
                  saved={saved}
                  toggleSave={toggleSave}
                  setDraft={setDraft}
                  setEditing={setEditing}
                  characterIndex={characterIndex}
                  characterList={characterList}
                  navigate={navigate}
                  browse={browse}
                  articles={articles}
                  headingId={headingId}
                  slug={slug}
                />
              ) : (
                <CatalogueView
                  query={query}
                  category={category}
                  filtered={filtered}
                  navigate={navigate}
                  t={t}
                  emblems={emblems}
                  lawExpressions={lawExpressions}
                />
              )}
            </main>

            <DetailsColumn article={article} t={t} emblems={emblems} headings={headings} headingId={headingId} />
          </div>
        )}

        <footer>
          {t('QUODERAT')} <span>{t('A living world. An unfinished record.')}</span>
          <span>{language === 'zh' ? 'Axiom 的原创世界 · 2026' : 'An original world by Axiom · 2026'}</span>
        </footer>
      </div>

      <MarkdownWorkspace
        editing={editing}
        setEditing={setEditing}
        t={t}
        draft={draft}
        setDraft={setDraft}
        slug={slug}
        language={language}
        notice={notice}
        setNotice={setNotice}
      />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
