import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { ItemIcon } from '../components/ItemIcon';
import { formatGold, wrColorClass } from '../utils/formatters';

export const ItemsPage: React.FC = () => {
  const { data, heroById } = useWikiData();
  const { t } = useI18n();

  const [tab, setTab] = useState<'catalog' | 'winrates'>('catalog');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'antique' | 'normal' | 'special'>('all');
  const [heroFilter, setHeroFilter] = useState('');

  const filteredItems = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const hero = heroFilter ? heroById[heroFilter] : null;
    const pool = hero
      ? new Set([...(hero.pools.items ?? []), ...(hero.pools.antiques ?? [])])
      : null;

    return data.items
      .filter((it) => {
        if (it.hidden_from_catalog) return false;
        if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
        if (pool && !pool.has(it.id)) return false;
        if (!q) return true;
        return (
          it.name_en.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q) ||
          it.search_aliases?.some((a) => a.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.category === 'antique' && b.category !== 'antique') return -1;
        if (b.category === 'antique' && a.category !== 'antique') return 1;
        return b.cost - a.cost;
      });
  }, [data, search, categoryFilter, heroFilter, heroById]);

  const winrateRows = useMemo(() => {
    if (!data) return [];
    return Object.values(data.itemWinrates.items || {})
      .slice()
      .sort((a, b) => b.winrate - a.winrate);
  }, [data]);

  if (!data) return null;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Package size={24} color="var(--gold)" />
          Items & Antiques
        </h1>
        <p className="page-subtitle">
          {t(
            'Semua item shop, komponen dasar, dan 26+ Antiques lengkap dengan pohon resep serta statistik winrate.',
            'All shop items, base components, and Antiques with complete recipe trees and live winrates.'
          )}
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'catalog' ? 'active' : ''}`}
          onClick={() => setTab('catalog')}
        >
          {t('Katalog Item', 'Item Catalog')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'winrates' ? 'active' : ''}`}
          onClick={() => setTab('winrates')}
        >
          {t('Statistik Winrate Item', 'Item Winrates')}
        </button>
      </div>

      {tab === 'catalog' && (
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
                placeholder={t('Cari item...', 'Search items...')}
              />
            </div>

            <select
              className="input-field"
              value={heroFilter}
              onChange={(e) => setHeroFilter(e.target.value)}
            >
              <option value="">{t('Filter Pool Hero: Semua', 'Filter Hero Pool: All')}</option>
              {data.heroes
                .slice()
                .sort((a, b) => a.name_en.localeCompare(b.name_en))
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name_en}
                  </option>
                ))}
            </select>

            <div className="tabs-bar" style={{ marginBottom: 0 }}>
              {[
                { id: 'all', label: t('Semua', 'All') },
                { id: 'antique', label: 'Antiques' },
                { id: 'normal', label: 'Normal' },
                { id: 'special', label: 'Special' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`tab-btn ${categoryFilter === c.id ? 'active' : ''}`}
                  onClick={() => setCategoryFilter(c.id as typeof categoryFilter)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-auto">
            {filteredItems.map((it) => {
              const wr = data.itemWinrates.items?.[it.id];
              return (
                <Link
                  key={it.id}
                  to={`/item/${it.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${it.category === 'antique' ? 'var(--border-gold)' : 'var(--border-subtle)'}`,
                    background: 'var(--bg-inset)',
                  }}
                >
                  <ItemIcon itemId={it.id} size="md" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 13,
                        color: it.category === 'antique' ? 'var(--gold-bright)' : 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {it.name_en}
                    </div>
                    <div style={{ display: 'flex', gap: 8, fontSize: 11.5, marginTop: 2 }}>
                      <span className="mono gold-text">{formatGold(it.cost)}g</span>
                      {wr && <span className={wrColorClass(wr.winrate)}>{wr.winrate.toFixed(1)}% WR</span>}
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
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Item</th>
                  <th>Cost</th>
                  <th>Winrate</th>
                  <th>Delta</th>
                  <th>Pickrate</th>
                  <th>Games</th>
                </tr>
              </thead>
              <tbody>
                {winrateRows.map((row, idx) => {
                  const it = data.items.find((x) => x.id === row.item_id);
                  if (!it) return null;
                  return (
                    <tr key={row.item_id}>
                      <td className="mono text-muted">{idx + 1}</td>
                      <td>
                        <Link to={`/item/${it.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                          <ItemIcon itemId={it.id} size="sm" />
                          <span style={{ color: it.category === 'antique' ? 'var(--gold-bright)' : undefined }}>
                            {it.name_en}
                          </span>
                        </Link>
                      </td>
                      <td className="mono gold-text">{formatGold(it.cost)}g</td>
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
