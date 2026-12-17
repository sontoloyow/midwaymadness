import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Hammer, Package, Sparkles, Swords, Users, Wrench, Zap } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { HeroAvatar } from '../components/HeroAvatar';
import { ItemIcon } from '../components/ItemIcon';
import { formatDuration, wrColorClass } from '../utils/formatters';

export const HomePage: React.FC = () => {
  const { data, heroById } = useWikiData();
  const { t } = useI18n();

  const topHeroes = useMemo(() => {
    if (!data) return [];
    return Object.values(data.winrates.heroes || {})
      .slice()
      .sort((a, b) => b.winrate - a.winrate)
      .slice(0, 6);
  }, [data]);

  const featuredAntiques = useMemo(() => {
    if (!data) return [];
    return data.items
      .filter((i) => i.category === 'antique' && !i.hidden_from_catalog)
      .slice(0, 12);
  }, [data]);

  if (!data) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Banner */}
      <section
        className="section-card gold-edge"
        style={{
          marginBottom: 0,
          position: 'relative',
          overflow: 'hidden',
          backgroundImage: `linear-gradient(105deg, rgba(12, 14, 19, 0.94) 42%, rgba(12, 14, 19, 0.72) 100%), url(/icons/ui/bg_banner.webp)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: '28px 24px',
        }}
      >
        <div style={{ maxWidth: 740, position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
            <span className="badge badge-gold">Dota 2 · Dark Carnival Act II</span>
            <span className="badge">
              {data.winrates.total_runs.toLocaleString()} {t('runs tercatat', 'runs recorded')}
            </span>
            <span className="badge">
              Baseline WR: {data.winrates.baseline_winrate.toFixed(1)}%
            </span>
          </div>

          <h1 style={{ margin: '0 0 8px', fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>
            Midway of Madness <span className="gold-text">Local Wiki</span>
          </h1>
          <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', fontSize: 14.5 }}>
            {t(
              'Versi lokal lengkap dari MidwayWiki dengan semua data Hero, Item, Antique, Souvenir, Augment, Boss, Round 1–15, plus menu baru Live Build untuk melacak item & sub-item secara real-time saat bermain.',
              'Complete local mirror of MidwayWiki with all Heroes, Items, Antiques, Souvenirs, Augments, Bosses, Rounds 1–15, plus the new Live Build tracker for real-time 6-slot & sub-item planning.'
            )}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/live-build" className="btn btn-gold" style={{ padding: '10px 18px', fontSize: 14 }}>
              <Zap size={16} />
              {t('Buka Live Build Tracker', 'Open Live Build Tracker')}
              <ArrowRight size={15} />
            </Link>
            <Link to="/heroes" className="btn">
              <Users size={15} />
              {t('Lihat Meta Hero', 'Explore Hero Meta')}
            </Link>
            <Link to="/run" className="btn">
              <BookOpen size={15} />
              {t('Panduan Round & Boss', 'Run & Boss Guide')}
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Nav Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
          gap: 10,
        }}
      >
        {[
          { to: '/live-build', title: 'Live Build', count: '6-Slot + Sub-Item', icon: Zap, gold: true },
          { to: '/heroes', title: 'Heroes', count: `${data.heroes.length} Heroes`, icon: Users },
          { to: '/items', title: 'Items & Antiques', count: `${data.items.length} Items`, icon: Package },
          { to: '/souvenirs', title: 'Souvenirs', count: `${data.souvenirs.length} Souvenirs`, icon: Sparkles },
          { to: '/augments', title: 'Augments', count: `${data.affixes.length} Augments`, icon: Swords },
          { to: '/run', title: t('Panduan Run', 'Run Guide'), count: '15 Rounds · 11 Bosses', icon: BookOpen },
          { to: '/builder', title: 'Build Planner', count: 'Static Planner', icon: Hammer },
          { to: '/mechanics', title: t('Mekanik', 'Mechanics'), count: '6 Difficulties', icon: Wrench },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className={`section-card ${card.gold ? 'gold-edge' : ''}`}
              style={{
                marginBottom: 0,
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  background: card.gold ? 'rgba(212, 173, 85, 0.18)' : 'var(--bg-inset)',
                  border: `1px solid ${card.gold ? 'var(--border-gold)' : 'var(--border-subtle)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: card.gold ? 'var(--gold-bright)' : 'var(--accent-blue)',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{card.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{card.count}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Top Heroes + Top Comps */}
      <div className="grid-2">
        <section className="section-card" style={{ marginBottom: 0 }}>
          <div className="section-header">
            <h2 className="section-title">{t('Top 6 Winrate Hero', 'Top 6 Winrate Heroes')}</h2>
            <Link to="/heroes?tab=winrates" style={{ fontSize: 12, color: 'var(--accent-blue)' }}>
              {t('Lihat semua →', 'View all →')}
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topHeroes.map((hw) => {
              const h = heroById[hw.hero_id];
              if (!h) return null;
              return (
                <Link
                  key={hw.hero_id}
                  to={`/hero/${h.short_name}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <HeroAvatar heroId={h.id} size="sm" />
                    <div>
                      <div style={{ fontWeight: 700 }}>{h.name_en}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {hw.games.toLocaleString()} runs · {hw.pickrate.toFixed(1)}% pick
                      </div>
                    </div>
                  </div>
                  <div className={`mono ${wrColorClass(hw.winrate)}`} style={{ fontWeight: 800 }}>
                    {hw.winrate.toFixed(1)}%
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="section-card" style={{ marginBottom: 0 }}>
          <div className="section-header">
            <h2 className="section-title">{t('Top 4-Hero Comps', 'Top 4-Hero Comps')}</h2>
            <Link to="/heroes?tab=comps" style={{ fontSize: 12, color: 'var(--accent-blue)' }}>
              {t('Lihat semua →', 'View all →')}
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data.winrates.top_comps || []).slice(0, 4).map((comp, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 10px',
                  borderRadius: 6,
                  background: 'var(--bg-inset)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {comp.heroes.map((hid) => {
                    const h = heroById[hid];
                    return (
                      <Link key={hid} to={h ? `/hero/${h.short_name}` : '/heroes'} title={h?.name_en}>
                        <HeroAvatar heroId={hid} size="sm" />
                      </Link>
                    );
                  })}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={`mono ${wrColorClass(comp.winrate)}`} style={{ fontWeight: 800 }}>
                    {comp.winrate.toFixed(1)}% WR
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {comp.games} games · {formatDuration(comp.avg_win_duration)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Featured Antiques */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <div className="section-header">
          <h2 className="section-title">{t('Antiques Unggulan', 'Featured Antiques')}</h2>
          <Link to="/items" style={{ fontSize: 12, color: 'var(--accent-blue)' }}>
            {t('Semua Item & Antique →', 'All Items & Antiques →')}
          </Link>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
            gap: 8,
          }}
        >
          {featuredAntiques.map((it) => (
            <Link
              key={it.id}
              to={`/item/${it.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 6,
                background: 'var(--bg-inset)',
                border: '1px solid var(--border-gold)',
              }}
            >
              <ItemIcon itemId={it.id} size="sm" />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 12.5,
                    color: 'var(--gold-bright)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {it.name_en}
                </div>
                <div className="mono gold-text" style={{ fontSize: 11 }}>
                  {it.cost.toLocaleString()}g
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
