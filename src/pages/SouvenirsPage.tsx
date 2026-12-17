import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { HeroAvatar } from '../components/HeroAvatar';

export const SouvenirsPage: React.FC = () => {
  const { data, getIcon } = useWikiData();
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [heroFilter, setHeroFilter] = useState('');

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.souvenirs.filter((sv) => {
      if (heroFilter) {
        const isCore = sv.heroes_core?.includes(heroFilter);
        const isFlex = sv.heroes_flex?.includes(heroFilter);
        if (!isCore && !isFlex) return false;
      }
      if (!q) return true;
      return (
        sv.name_en.toLowerCase().includes(q) ||
        (sv.description_en && sv.description_en.toLowerCase().includes(q))
      );
    });
  }, [data, search, heroFilter]);

  if (!data) return null;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={24} color="var(--gold)" />
          Souvenirs ({data.souvenirs.length})
        </h1>
        <p className="page-subtitle">
          {t(
            'Koleksi lengkap 186 Souvenir beserta hero Core & Flex yang cocok.',
            'Complete catalog of 186 Souvenirs with Core & Flex hero synergies.'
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
              placeholder={t('Cari souvenir atau efek...', 'Search souvenir or effect...')}
            />
          </div>

          <select
            className="input-field"
            value={heroFilter}
            onChange={(e) => setHeroFilter(e.target.value)}
          >
            <option value="">{t('Filter Hero: Semua', 'Filter Hero: All')}</option>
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

        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {filtered.map((sv) => {
            const icon = getIcon('souvenirs', sv.id);
            return (
              <Link
                key={sv.id}
                to={`/souvenir/${sv.id}`}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: 'var(--bg-inset)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {icon && (
                    <img
                      src={icon}
                      alt={sv.name_en}
                      style={{ width: 42, height: 32, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }}
                      loading="lazy"
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--gold-bright)' }}>
                      {sv.name_en}
                    </div>
                    {sv.in_pool === false && (
                      <span className="badge" style={{ fontSize: 10 }}>Special / Out of Pool</span>
                    )}
                  </div>
                </div>

                {sv.description_en && (
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {sv.description_en}
                  </div>
                )}

                {(sv.heroes_core?.length || 0) > 0 && (
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Core:</span>
                    {sv.heroes_core?.slice(0, 5).map((hid) => (
                      <HeroAvatar key={hid} heroId={hid} size="xs" />
                    ))}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
