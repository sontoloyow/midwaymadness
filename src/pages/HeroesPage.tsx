import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { HeroAvatar } from '../components/HeroAvatar';
import { attrInfo, formatDuration, wrColorClass } from '../utils/formatters';

export const HeroesPage: React.FC = () => {
  const { data, heroById } = useWikiData();
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'roster';

  const [tab, setTab] = useState<'roster' | 'winrates' | 'comps'>(
    initialTab === 'winrates' || initialTab === 'comps' ? initialTab : 'roster'
  );
  const [search, setSearch] = useState('');
  const [attr, setAttr] = useState('ALL');
  const [sortCol, setSortCol] = useState<'winrate' | 'pickrate' | 'games' | 'delta'>('winrate');

  const changeTab = (next: 'roster' | 'winrates' | 'comps') => {
    setTab(next);
    setSearchParams(next === 'roster' ? {} : { tab: next });
  };

  const filteredHeroes = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.heroes
      .filter((h) => {
        if (attr !== 'ALL' && h.primary_attribute !== attr) return false;
        if (!q) return true;
        return (
          h.name_en.toLowerCase().includes(q) ||
          h.short_name.toLowerCase().includes(q) ||
          h.search_aliases?.some((a) => a.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.name_en.localeCompare(b.name_en));
  }, [data, search, attr]);

  const winrateRows = useMemo(() => {
    if (!data) return [];
    const entries = Object.values(data.winrates.heroes || {});
    entries.sort((a, b) => b[sortCol] - a[sortCol]);
    return entries;
  }, [data, sortCol]);

  if (!data) return null;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Users size={24} color="var(--gold)" />
          Heroes & Meta
        </h1>
        <p className="page-subtitle">
          {t(
            `${data.heroes.length} hero playable di Midway of Madness lengkap dengan statistik winrate & komposisi tim terbaik.`,
            `${data.heroes.length} playable heroes in Midway of Madness with live winrate statistics and 4-hero team compositions.`
          )}
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'roster' ? 'active' : ''}`}
          onClick={() => changeTab('roster')}
        >
          {t('Semua Hero', 'All Heroes')} ({data.heroes.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'winrates' ? 'active' : ''}`}
          onClick={() => changeTab('winrates')}
        >
          {t('Statistik Winrate', 'Winrates')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'comps' ? 'active' : ''}`}
          onClick={() => changeTab('comps')}
        >
          {t('Komposisi 4-Hero', 'Best 4-Hero Comps')}
        </button>
      </div>

      {tab === 'roster' && (
        <section className="section-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 300 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                className="input-field"
                style={{ width: '100%', paddingLeft: 32 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Cari hero...', 'Search hero...')}
              />
            </div>

            <div className="tabs-bar" style={{ marginBottom: 0 }}>
              {[
                { id: 'ALL', label: t('Semua', 'All') },
                { id: 'DOTA_ATTRIBUTE_STRENGTH', label: 'STR' },
                { id: 'DOTA_ATTRIBUTE_AGILITY', label: 'AGI' },
                { id: 'DOTA_ATTRIBUTE_INTELLECT', label: 'INT' },
                { id: 'DOTA_ATTRIBUTE_ALL', label: 'ALL' },
              ].map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`tab-btn ${attr === a.id ? 'active' : ''}`}
                  onClick={() => setAttr(a.id)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-auto">
            {filteredHeroes.map((h) => {
              const wr = data.winrates.heroes?.[h.id];
              const a = attrInfo(h.primary_attribute);
              return (
                <Link
                  key={h.id}
                  to={`/hero/${h.short_name}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-inset)',
                  }}
                >
                  <HeroAvatar heroId={h.id} size="md" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{h.name_en}</div>
                    <div style={{ display: 'flex', gap: 6, fontSize: 11.5, marginTop: 2, flexWrap: 'wrap' }}>
                      <span style={{ color: a.color, fontWeight: 700 }}>{a.short}</span>
                      {wr && <span className={wrColorClass(wr.winrate)}>{wr.winrate.toFixed(1)}% WR</span>}
                      {!h.is_starter && h.unlock_cost_cogs > 0 && (
                        <span className="gold-text">{h.unlock_cost_cogs} Cogs</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'winrates' && (
        <section className="section-card">
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            {(['winrate', 'delta', 'pickrate', 'games'] as const).map((c) => (
              <button
                key={c}
                type="button"
                className={`tab-btn ${sortCol === c ? 'active' : ''}`}
                onClick={() => setSortCol(c)}
              >
                {t('Urut:', 'Sort:')} {c.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Hero</th>
                  <th>Winrate</th>
                  <th>Delta</th>
                  <th>Pickrate</th>
                  <th>Runs</th>
                  <th>Avg Win Time</th>
                </tr>
              </thead>
              <tbody>
                {winrateRows.map((row, idx) => {
                  const h = heroById[row.hero_id];
                  if (!h) return null;
                  return (
                    <tr key={row.hero_id}>
                      <td className="mono text-muted">{idx + 1}</td>
                      <td>
                        <Link
                          to={`/hero/${h.short_name}`}
                          style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}
                        >
                          <HeroAvatar heroId={h.id} size="sm" />
                          <span>{h.name_en}</span>
                        </Link>
                      </td>
                      <td className={`mono ${wrColorClass(row.winrate)}`} style={{ fontWeight: 700 }}>
                        {row.winrate.toFixed(2)}%
                      </td>
                      <td
                        className="mono"
                        style={{ color: row.delta >= 0 ? 'var(--emerald)' : 'var(--crimson)' }}
                      >
                        {row.delta >= 0 ? `+${row.delta.toFixed(2)}%` : `${row.delta.toFixed(2)}%`}
                      </td>
                      <td className="mono">{row.pickrate.toFixed(1)}%</td>
                      <td className="mono">{row.games.toLocaleString()}</td>
                      <td className="mono">{formatDuration(row.avg_win_duration)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'comps' && (
        <div className="grid-2">
          <section className="section-card">
            <h2 className="section-title" style={{ marginBottom: 12 }}>
              {t('Komposisi Winrate Tertinggi', 'Top Winrate Comps')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(data.winrates.top_comps || []).map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: 10,
                    borderRadius: 6,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {c.heroes.map((hid) => {
                      const h = heroById[hid];
                      return (
                        <Link key={hid} to={h ? `/hero/${h.short_name}` : '/heroes'} title={h?.name_en}>
                          <HeroAvatar heroId={hid} size="sm" />
                        </Link>
                      );
                    })}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`mono ${wrColorClass(c.winrate)}`} style={{ fontWeight: 700 }}>
                      {c.winrate.toFixed(1)}% WR
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {c.wins}/{c.games} wins · {formatDuration(c.avg_win_duration)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="section-card">
            <h2 className="section-title" style={{ marginBottom: 12 }}>
              {t('Komposisi Paling Populer', 'Most Popular Comps')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(data.winrates.popular_comps || []).map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: 10,
                    borderRadius: 6,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {c.heroes.map((hid) => {
                      const h = heroById[hid];
                      return (
                        <Link key={hid} to={h ? `/hero/${h.short_name}` : '/heroes'} title={h?.name_en}>
                          <HeroAvatar heroId={hid} size="sm" />
                        </Link>
                      );
                    })}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`mono ${wrColorClass(c.winrate)}`} style={{ fontWeight: 700 }}>
                      {c.winrate.toFixed(1)}% WR
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {c.games} games · {formatDuration(c.avg_win_duration)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
