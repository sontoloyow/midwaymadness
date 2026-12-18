import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { useItemTooltip } from '../../context/ItemTooltipContext';
import { ItemIcon } from '../ItemIcon';
import { formatGold, wrColorClass } from '../../utils/formatters';

interface ItemPickerModalProps {
  open: boolean;
  mode: 'slot' | 'owned';
  slotIndex?: number;
  heroId: string | null;
  onSelect: (itemId: string) => void;
  onClose: () => void;
}

export const ItemPickerModal: React.FC<ItemPickerModalProps> = ({
  open,
  mode,
  slotIndex,
  heroId,
  onSelect,
  onClose,
}) => {
  const { data, heroById, itemById, getHeroItemStat } = useWikiData();
  const { t } = useI18n();
  const tooltip = useItemTooltip();

  const [query, setQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'pool' | 'antiques' | 'end' | 'all'>(
    mode === 'slot' && heroId ? 'pool' : 'all'
  );
  const [sortBy, setSortBy] = useState<'pickrate' | 'winrate' | 'cost_desc' | 'cost_asc'>(
    mode === 'slot' && heroId ? 'pickrate' : 'cost_desc'
  );

  const hero = heroId ? heroById[heroId] : null;
  const heroPoolSet = useMemo(() => {
    if (!hero) return null;
    return new Set([...(hero.pools.items ?? []), ...(hero.pools.antiques ?? [])]);
  }, [hero]);

  const itemsList = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();

    const filtered = data.items.filter((it) => {
      if (it.hidden_from_catalog) return false;
      if (it.category !== 'normal' && it.category !== 'antique') return false;
      if (it.shop_group === 'special' || it.shop_group === 'augments') return false;

      if (mode === 'slot') {
        if (filterScope === 'pool' && heroPoolSet && !heroPoolSet.has(it.id)) return false;
        if (filterScope === 'antiques' && it.category !== 'antique') return false;
        if (filterScope === 'end') {
          const isEnd = (!it.used_in || it.used_in.length === 0) && (it.cost >= 1200 || it.recipe);
          if (!isEnd) return false;
        }
      } else {
        // In 'owned' mode allow basic & intermediate & antiques easily
        if (filterScope === 'antiques' && it.category !== 'antique') return false;
        if (filterScope === 'pool' && heroPoolSet && !heroPoolSet.has(it.id)) return false;
      }

      if (!q) return true;
      return (
        it.name_en.toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q) ||
        it.search_aliases?.some((a) => a.toLowerCase().includes(q))
      );
    });

    filtered.sort((a, b) => {
      if (sortBy === 'cost_desc') return b.cost - a.cost;
      if (sortBy === 'cost_asc') return a.cost - b.cost;
      if (heroId) {
        const sa = getHeroItemStat(heroId, a.id);
        const sb = getHeroItemStat(heroId, b.id);
        if (sortBy === 'winrate') return (sb?.winrate ?? 0) - (sa?.winrate ?? 0);
        return (sb?.pickrate ?? 0) - (sa?.pickrate ?? 0);
      }
      const ga = data.itemWinrates.items[a.id];
      const gb = data.itemWinrates.items[b.id];
      if (sortBy === 'winrate') return (gb?.winrate ?? 0) - (ga?.winrate ?? 0);
      return (gb?.pickrate ?? 0) - (ga?.pickrate ?? 0);
    });

    return filtered;
  }, [data, query, filterScope, sortBy, mode, heroId, heroPoolSet, getHeroItemStat]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>
              {mode === 'slot'
                ? t(`Pilih Item untuk Slot #${(slotIndex ?? 0) + 1}`, `Pick Item for Slot #${(slotIndex ?? 0) + 1}`)
                : t('Tambah Sub-Item / Drop yang Dimiliki', 'Add Owned Sub-Item / Drop')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {hero
                ? t(`Hero aktif: ${hero.name_en}`, `Active hero: ${hero.name_en}`)
                : t('Tips: Pilih hero terlebih dahulu untuk melihat Pool Item & WR hero', 'Tip: Select a hero first for Hero Pool & WR')}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            background: 'var(--bg-inset)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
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
                autoFocus
                className="input-field"
                style={{ width: '100%', paddingLeft: 32 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Cari nama item atau komponen...', 'Search item or component...')}
              />
            </div>

            <select
              className="input-field"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="pickrate">{t('Urutkan: Pickrate', 'Sort: Pickrate')}</option>
              <option value="winrate">{t('Urutkan: Winrate', 'Sort: Winrate')}</option>
              <option value="cost_desc">{t('Urutkan: Harga Tertinggi', 'Sort: Cost High → Low')}</option>
              <option value="cost_asc">{t('Urutkan: Harga Termurah', 'Sort: Cost Low → High')}</option>
            </select>
          </div>

          <div className="tabs-bar" style={{ marginBottom: 0 }}>
            {hero && mode === 'slot' && (
              <button
                type="button"
                className={`tab-btn ${filterScope === 'pool' ? 'active' : ''}`}
                onClick={() => setFilterScope('pool')}
              >
                {t('Pool Hero', 'Hero Pool')} ({heroPoolSet?.size ?? 0})
              </button>
            )}
            <button
              type="button"
              className={`tab-btn ${filterScope === 'antiques' ? 'active' : ''}`}
              onClick={() => setFilterScope('antiques')}
            >
              Antiques
            </button>
            {mode === 'slot' && (
              <button
                type="button"
                className={`tab-btn ${filterScope === 'end' ? 'active' : ''}`}
                onClick={() => setFilterScope('end')}
              >
                {t('End Items', 'End Items')}
              </button>
            )}
            <button
              type="button"
              className={`tab-btn ${filterScope === 'all' ? 'active' : ''}`}
              onClick={() => setFilterScope('all')}
            >
              {t('Semua Item', 'All Items')}
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))',
              gap: 8,
            }}
          >
            {itemsList.map((it) => {
              const inPool = heroPoolSet?.has(it.id);
              const stat = heroId
                ? getHeroItemStat(heroId, it.id)
                : data?.itemWinrates?.items?.[it.id];
              const comps = it.recipe?.variants?.[0] ?? [];

              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    onSelect(it.id);
                    if (mode === 'slot') onClose();
                  }}
                  onMouseEnter={(e) => tooltip?.showTooltip(it.id, e.currentTarget)}
                  onMouseLeave={() => tooltip?.hideTooltip(it.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${it.category === 'antique' ? 'var(--border-gold)' : 'var(--border-subtle)'}`,
                    background: 'var(--bg-inset)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11 }}>
                        <span className="mono gold-text">{formatGold(it.cost)}g</span>
                        {inPool && <span className="badge badge-emerald" style={{ padding: '0 4px', fontSize: 10 }}>Pool</span>}
                        {stat && (
                          <span className={wrColorClass(stat.winrate)}>
                            {stat.winrate.toFixed(1)}% WR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {comps.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                      {comps.map((cid, idx) => (
                        <ItemIcon
                          key={`${cid}-${idx}`}
                          itemId={cid}
                          size="xs"
                          title={itemById[cid]?.name_en}
                        />
                      ))}
                      {(it.recipe?.recipe_cost ?? 0) > 0 && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          +{it.recipe?.recipe_cost}g
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          {itemsList.length === 0 && (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
              {t('Tidak ada item yang cocok dengan filter.', 'No items match this filter.')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
