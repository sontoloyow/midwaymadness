import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Swords } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';

export const AffixesPage: React.FC = () => {
  const { data } = useWikiData();
  const { t } = useI18n();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [poolFilter, setPoolFilter] = useState('all');
  const [heroFilter, setHeroFilter] = useState('');
  const [limit, setLimit] = useState(120);

  const pools = useMemo(() => {
    if (!data) return [];
    const s = new Set<string>();
    for (const a of data.affixes) {
      if (a.pool) s.add(a.pool);
    }
    return Array.from(s).sort();
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.affixes.filter((a) => {
      if (poolFilter !== 'all' && a.pool !== poolFilter) return false;
      if (heroFilter && a.target_hero !== heroFilter) return false;
      if (!q) return true;
      return (
        (a.name_en && a.name_en.toLowerCase().includes(q)) ||
        (a.target_name_en && a.target_name_en.toLowerCase().includes(q)) ||
        (a.description_en && a.description_en.toLowerCase().includes(q)) ||
        a.id.toLowerCase().includes(q)
      );
    });
  }, [data, search, poolFilter, heroFilter]);

  if (!data) return null;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Swords size={24} color="var(--gold)" />
          Augments & Affixes ({data.affixes.length})
        </h1>
        <p className="page-subtitle">
          {t(
            'Semua 830 Augment beserta pool, target hero, biaya gold, dan modifier Eldritch.',
            'All 830 Augments with pools, target heroes, gold costs, and Eldritch modifier tags.'
          )}
        </p>
      </div>

      <section className="section-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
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
              placeholder={t('Cari augment atau deskripsi...', 'Search augment or description...')}
            />
          </div>

          <select
            className="input-field"
            value={poolFilter}
            onChange={(e) => setPoolFilter(e.target.value)}
          >
            <option value="all">{t('Semua Pool', 'All Pools')}</option>
            {pools.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={heroFilter}
            onChange={(e) => setHeroFilter(e.target.value)}
          >
            <option value="">{t('Semua Hero', 'All Heroes')}</option>
            {data.heroes
              .slice()
              .sort((a, b) => a.name_en.localeCompare(b.name_en))
              .map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name_en}
                </option>
              ))}
          </select>
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
          {t('Menampilkan', 'Showing')} {Math.min(limit, filtered.length)} / {filtered.length}
        </div>

        <div className="grid-2">
          {filtered.slice(0, limit).map((a) => (
            <div
              key={a.id}
              style={{
                padding: 11,
                borderRadius: 8,
                background: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <strong style={{ fontSize: 13.5 }}>{a.name_en || a.target_name_en || a.id}</strong>
                <div style={{ display: 'flex', gap: 5 }}>
                  {a.pool && <span className="badge">{a.pool}</span>}
                  {a.eldritch_modifier && <span className="badge badge-amber">Eldritch</span>}
                </div>
              </div>
              {a.description_en && (
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                  {a.description_en}
                </div>
              )}
              {a.gold_costs && a.gold_costs.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--gold)', marginTop: 6 }} className="mono">
                  Gold tiers: {a.gold_costs.join(' / ')}g
                </div>
              )}
            </div>
          ))}
        </div>

        {filtered.length > limit && (
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button type="button" className="btn" onClick={() => setLimit((n) => n + 120)}>
              {t('Muat Lebih Banyak (+120)', 'Load More (+120)')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
