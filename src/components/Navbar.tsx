import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  Hammer,
  Menu,
  Package,
  Search,
  Sparkles,
  Swords,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const { pathname } = useLocation();
  const { lang, toggleLang, t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: '/', label: t('Beranda', 'Home'), icon: Compass, match: (p: string) => p === '/' },
    {
      to: '/live-build',
      label: 'Live Build',
      icon: Zap,
      isLiveBuild: true,
      match: (p: string) => p.startsWith('/live-build'),
    },
    { to: '/heroes', label: 'Heroes', icon: Users, match: (p: string) => p.startsWith('/hero') },
    { to: '/items', label: 'Items', icon: Package, match: (p: string) => p.startsWith('/item') },
    {
      to: '/souvenirs',
      label: 'Souvenirs',
      icon: Sparkles,
      match: (p: string) => p.startsWith('/souvenir'),
    },
    {
      to: '/augments',
      label: 'Augments',
      icon: Swords,
      match: (p: string) => p.startsWith('/augment'),
    },
    { to: '/run', label: t('Panduan Run', 'Run Guide'), icon: BookOpen, match: (p: string) => p.startsWith('/run') },
    { to: '/builder', label: 'Builder', icon: Hammer, match: (p: string) => p.startsWith('/builder') },
    {
      to: '/mechanics',
      label: t('Mekanik', 'Mechanics'),
      icon: Wrench,
      match: (p: string) => p.startsWith('/mechanics'),
    },
  ];

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <Link to="/" className="brand-link">
          <img
            src="/icons/ui/logo_dark_carnival.png"
            alt="Midway of Madness"
            className="brand-logo"
          />
          <span className="brand-title">MidwayWiki</span>
          <span className="brand-badge">Local</span>
        </Link>

        <nav className="nav-links desktop-only" aria-label="Main Navigation">
          {links.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link ${item.isLiveBuild ? 'live-build-pill' : ''} ${active ? 'active' : ''}`}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSearch}
            title={t('Cari (Ctrl+K)', 'Search (Ctrl+K)')}
          >
            <Search size={14} />
            <span className="desktop-only">{t('Cari', 'Search')}</span>
            <span className="badge desktop-only nav-kbd-hint" style={{ fontSize: 10, padding: '0 4px' }}>
              Ctrl+K
            </span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleLang}
            title={t('Ganti Bahasa', 'Switch Language')}
          >
            <span className="gold-text">{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-nav)',
            padding: '10px 16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 8,
          }}
        >
          {links.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`nav-link ${item.isLiveBuild ? 'live-build-pill' : ''} ${active ? 'active' : ''}`}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
