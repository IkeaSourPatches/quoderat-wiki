import { Globe2, Users, Gamepad2, Sparkles, BookOpen, X, Bookmark, Feather } from 'lucide-react';
import { sourceMode, type Article } from './api';
import { categories } from './theme';
import type { Language } from './i18n';

type SidebarProps = {
  mobile: boolean;
  setMobile: (open: boolean) => void;
  slug: string;
  article: Article | undefined;
  loreActive: boolean;
  category: string;
  characterCount: number;
  savedCount: number;
  lettersOpen: boolean;
  language: Language;
  t: (text: string) => string;
  navigate: (slug: string) => void;
  browse: (category: string) => void;
};

export function Sidebar({
  mobile,
  setMobile,
  slug,
  article,
  loreActive,
  category,
  characterCount,
  savedCount,
  lettersOpen,
  language,
  t,
  navigate,
  browse,
}: SidebarProps) {
  return (
    <aside className={`navigation ${mobile ? 'visible' : ''}`}>
      <a className="brand" href="#home" onClick={() => navigate('home')}>
        <span className="brand-symbol">
          Q<span>✦</span>
        </span>
        <span>
          {t('QUODERAT')}
          <small>{language === 'zh' ? '原创奇幻世界' : 'A WORLD OF LIVING LAWS'}</small>
        </span>
      </a>

      <button className="mobile-close icon-button" onClick={() => setMobile(false)} aria-label={t('Close navigation')}>
        <X size={20} />
      </button>

      <div className="nav-divider" />

      <p className="nav-label">{language === 'zh' ? '走进证毕' : 'ENTER QUODERAT'}</p>
      <button className={`nav-item ${slug === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
        <Globe2 size={18} />
        {language === 'zh' ? '世界首页' : 'The world'}
        <span>↗</span>
      </button>

      <button
        className={`nav-item ${slug === 'characters' || article?.category === 'Characters' ? 'active' : ''}`}
        onClick={() => browse('Characters')}
      >
        <Users size={18} />
        {t('Characters')}
        <span>{characterCount}</span>
      </button>
      <button className={`nav-item ${slug.startsWith('play') ? 'active' : ''}`} onClick={() => navigate('play')}>
        <Gamepad2 size={18} />
        {language === 'zh' ? '游玩' : 'Play'}
      </button>
      <button className={`nav-item ${slug === 'gacha' ? 'active' : ''}`} onClick={() => navigate('gacha')}>
        <Sparkles size={18} />
        {language === 'zh' ? '抽卡' : 'Gacha'}
      </button>
      <button className={`nav-item ${loreActive ? 'active' : ''}`} onClick={() => navigate('lore')}>
        <BookOpen size={18} />
        {t('Lore')}
        <span>↗</span>
      </button>
      {loreActive && (
        <div className="lore-subnav">
          <p className="nav-label">{t('LORE SECTIONS')}</p>
          {categories
            .filter(({ name }) => name !== 'Characters')
            .map(({ name, icon: Icon }) => (
              <button
                key={name}
                className={`nav-item ${article?.category === name || (!article && slug.startsWith('lore/') && category === name) ? 'active' : ''}`}
                onClick={() => browse(name)}
              >
                <Icon size={16} />
                {t(name)}
              </button>
            ))}
        </div>
      )}

      <div className="nav-divider" />

      <button className="nav-item" onClick={() => browse('Saved pages')}>
        <Bookmark size={18} />
        {t('Saved pages')}
        <span>{savedCount}</span>
      </button>

      {lettersOpen && (
        <button
          className={`nav-item ${slug === 'suggestions' ? 'active' : ''}`}
          onClick={() => navigate('suggestions')}
        >
          <Feather size={18} />
          {language === 'zh' ? '提问与建议' : 'Questions & suggestions'}
        </button>
      )}

      <div className="nav-bottom">
        <div className="orbit">✧</div>
        <p>
          {t('A world built on proof.')}
          <br />
          {t('An archive still unfolding.')}
        </p>
        <small>QUOD ERAT DEMONSTRANDUM</small>
        <div className="edition">
          <span /> {t(sourceMode)}
        </div>
      </div>
    </aside>
  );
}
