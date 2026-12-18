import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Zap } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { ItemIcon } from '../components/ItemIcon';
import { HeroAvatar } from '../components/HeroAvatar';
import { formatGold, wrColorClass } from '../utils/formatters';

export const ItemDetailPage: React.FC = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const { data, itemById, heroById } = useWikiData();
  const { t } = useI18n();

  if (!data) return null;
  const item = itemId ? itemById[itemId] : undefined;

  if (!item) {
    return (
      <section className="section-card">
        <p>{t('Item tidak ditemukan.', 'Item not found.')}</p>
        <Link to="/items" className="btn btn-sm">
          ← {t('Kembali ke Items', 'Back to Items')}
        </Link>
      </section>
    );
  }

  const wr = data.itemWinrates.items?.[item.id];
  const statEntries = Object.entries(item.stat_labels_en || {});

  const renderTree = (id: string, depth = 0, visited = new Set<string>()): React.ReactNode => {
    const cur = itemById[id];
    if (!cur || visited.has(id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(id);
    const comps = cur.recipe?.variants?.[0] ?? [];
    return (
      <div style={{ marginLeft: depth > 0 ? 18 : 0, marginTop: 6 }}>
        <Link
          to={`/item/${cur.id}`}
          className="badge"
          style={{
            padding: '5px 9px',
            gap: 8,
            borderColor: cur.category === 'antique' ? 'var(--border-gold)' : undefined,
          }}
        >
          <ItemIcon itemId={cur.id} size="xs" />
          <span style={{ fontWeight: 700 }}>{cur.name_en}</span>
          <span className="mono gold-text">{formatGold(cur.cost)}g</span>
        </Link>
        {comps.length > 0 && (
          <div style={{ borderLeft: '1px dashed var(--border-subtle)', paddingLeft: 8 }}>
            {comps.map((c, idx) => (
              <React.Fragment key={`${c}-${idx}`}>{renderTree(c, depth + 1, nextVisited)}</React.Fragment>
            ))}
            {(cur.recipe?.recipe_cost ?? 0) > 0 && (
              <div style={{ marginLeft: 18, marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                📜 Recipe: <span className="mono gold-text">{formatGold(cur.recipe!.recipe_cost)}g</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link to="/items" className="btn btn-sm">
          <ArrowLeft size={14} />
          {t('Semua Item', 'All Items')}
        </Link>
      </div>

      <section className={`section-card ${item.category === 'antique' ? 'gold-edge' : ''}`} style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <ItemIcon itemId={item.id} size="lg" />
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 24,
                  fontWeight: 900,
                  color: item.category === 'antique' ? 'var(--gold-bright)' : 'var(--text-primary)',
                }}
              >
                {item.name_en}
              </h1>
              <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-gold mono">{formatGold(item.cost)} gold</span>
                <span className="badge">{item.category}</span>
                <span className="badge">{item.shop_group}</span>
                {wr && (
                  <span className={`badge ${wrColorClass(wr.winrate)}`}>
                    {wr.winrate.toFixed(1)}% WR ({wr.games.toLocaleString()} games)
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link to={`/live-build?addItem=${item.id}`} className="btn btn-gold">
            <Zap size={15} />
            {t('Tambahkan ke Live Build', 'Add to Live Build')}
          </Link>
        </div>

        {item.description_en && (
          <p style={{ margin: '14px 0 0', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
            {item.description_en}
          </p>
        )}

        {statEntries.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {statEntries.map(([key, label]) => {
              const raw = item.values?.[key];
              const val = raw && typeof raw === 'object' ? raw.value : raw;
              if (val == null || val === '0' || val === 0) return null;
              const isPct = item.stat_pct_keys?.includes(key);
              return (
                <span key={key} className="badge" style={{ padding: '4px 8px' }}>
                  +{val}
                  {isPct ? '%' : ''} {label}
                </span>
              );
            })}
          </div>
        )}

        {item.lore_en && (
          <p style={{ margin: '12px 0 0', fontSize: 12, fontStyle: 'italic', color: 'var(--text-muted)' }}>
            {item.lore_en}
          </p>
        )}
      </section>

      <div className="grid-2">
        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 10 }}>
            {t('Pohon Resep', 'Recipe Tree')}
          </h2>
          {item.recipe?.variants?.length ? (
            renderTree(item.id)
          ) : (
            <div className="text-muted" style={{ fontSize: 13 }}>
              {t('Komponen dasar (tidak membutuhkan resep).', 'Base item (no recipe required).')}
            </div>
          )}
        </section>

        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 10 }}>
            {t('Bisa Di-upgrade Menjadi', 'Builds Into')} ({item.used_in?.length || 0})
          </h2>
          {item.used_in?.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {item.used_in.map((uid) => {
                const target = itemById[uid];
                if (!target) return null;
                return (
                  <Link
                    key={uid}
                    to={`/item/${uid}`}
                    className={`badge ${target.category === 'antique' ? 'badge-gold' : ''}`}
                    style={{ padding: '5px 9px', gap: 8 }}
                  >
                    <ItemIcon itemId={uid} size="xs" />
                    <span>{target.name_en}</span>
                    <span className="mono gold-text">{formatGold(target.cost)}g</span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-muted" style={{ fontSize: 13 }}>
              {t('Item akhir (tidak menjadi komponen item lain).', 'End-tier item (not used in other recipes).')}
            </div>
          )}

          {wr?.top_heroes && wr.top_heroes.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 13, margin: '0 0 8px', color: 'var(--text-secondary)' }}>
                {t('Hero Pengguna Terbaik', 'Top Heroes Using This Item')}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {wr.top_heroes.map((th) => {
                  const h = heroById[th.hero_id];
                  if (!h) return null;
                  return (
                    <Link
                      key={th.hero_id}
                      to={`/hero/${h.short_name}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'var(--bg-inset)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <HeroAvatar heroId={h.id} size="xs" />
                        <span style={{ fontWeight: 600 }}>{h.name_en}</span>
                      </div>
                      <span className={`mono ${wrColorClass(th.winrate)}`}>
                        {th.winrate.toFixed(1)}% WR
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
