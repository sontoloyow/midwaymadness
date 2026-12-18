import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { WikiDataProvider, useWikiData } from './context/WikiDataContext';
import { I18nProvider, useI18n } from './context/I18nContext';
import { LiveBuildProvider } from './context/LiveBuildContext';
import { ItemTooltipProvider } from './context/ItemTooltipContext';
import { Navbar } from './components/Navbar';
import { GlobalSearch } from './components/GlobalSearch';
import { HomePage } from './pages/HomePage';
import { LiveBuildPage } from './pages/LiveBuildPage';
import { HeroesPage } from './pages/HeroesPage';
import { HeroDetailPage } from './pages/HeroDetailPage';
import { ItemsPage } from './pages/ItemsPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { SouvenirsPage } from './pages/SouvenirsPage';
import { SouvenirDetailPage } from './pages/SouvenirDetailPage';
import { AffixesPage } from './pages/AffixesPage';
import { RunPage } from './pages/RunPage';
import { BuilderPage } from './pages/BuilderPage';
import { MechanicsPage } from './pages/MechanicsPage';

const AppShell: React.FC = () => {
  const { loading, error, data } = useWikiData();
  const { t } = useI18n();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <main className="container" style={{ flex: 1 }}>
        {loading && (
          <div className="section-card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-secondary)' }}>
            {t('Memuat data lokal Midway of Madness...', 'Loading local Midway of Madness dataset...')}
          </div>
        )}
        {error && (
          <div className="section-card" style={{ color: '#fca5a5' }}>
            {t('Gagal memuat data:', 'Failed to load data:')} {error}
          </div>
        )}
        {!loading && !error && data && (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/live-build" element={<LiveBuildPage />} />
            <Route path="/heroes" element={<HeroesPage />} />
            <Route path="/hero/:shortName" element={<HeroDetailPage />} />
            <Route path="/items" element={<ItemsPage />} />
            <Route path="/item/:itemId" element={<ItemDetailPage />} />
            <Route path="/souvenirs" element={<SouvenirsPage />} />
            <Route path="/souvenir/:souvenirId" element={<SouvenirDetailPage />} />
            <Route path="/augments" element={<AffixesPage />} />
            <Route path="/run" element={<RunPage />} />
            <Route path="/builder" element={<BuilderPage />} />
            <Route path="/mechanics" element={<MechanicsPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        )}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>
            MidwayWiki Local — Mirror of MidwayWiki (Dota 2 Dark Carnival Act II) + Live Build Tracker
          </span>
          {data?.winrates?.fetched_at && (
            <span className="mono">
              Snapshot: {data.winrates.fetched_at.slice(0, 16).replace('T', ' ')} UTC
            </span>
          )}
        </div>
      </footer>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <I18nProvider>
        <WikiDataProvider>
          <ItemTooltipProvider>
            <LiveBuildProvider>
              <AppShell />
            </LiveBuildProvider>
          </ItemTooltipProvider>
        </WikiDataProvider>
      </I18nProvider>
    </BrowserRouter>
  );
};

export default App;
