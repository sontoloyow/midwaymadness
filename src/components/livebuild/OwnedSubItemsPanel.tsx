import React, { useMemo, useState } from 'react';
import { AlertTriangle, Backpack, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { useLiveBuild } from '../../context/LiveBuildContext';
import { useItemTooltip } from '../../context/ItemTooltipContext';
import { ItemIcon } from '../ItemIcon';
import { formatGold } from '../../utils/formatters';
import type { LiveBuildSolution } from '../../utils/recipeEngine';
import type { WikiItem } from '../../types/wiki';

interface BasicRecipeBreakdown {
  components: { itemId: string; qty: number }[];
  totalRecipeCost: number;
}

function getBasicRecipeBreakdown(
  itemId: string,
  itemById: Record<string, WikiItem>
): BasicRecipeBreakdown {
  const counts: Record<string, number> = {};
  let totalRecipeCost = 0;

  const walk = (id: string, visited: Set<string>) => {
    const it = itemById[id];
    const variants = it?.recipe?.variants;
    if (!it || !variants || variants.length === 0 || visited.has(id)) {
      counts[id] = (counts[id] || 0) + 1;
      return;
    }
    totalRecipeCost += it.recipe?.recipe_cost ?? 0;
    const nextVisited = new Set(visited);
    nextVisited.add(id);
    for (const childId of variants[0]) {
      walk(childId, nextVisited);
    }
  };

  walk(itemId, new Set());

  const components = Object.entries(counts)
    .map(([id, qty]) => ({ itemId: id, qty }))
    .sort((a, b) => (itemById[a.itemId]?.cost ?? 0) - (itemById[b.itemId]?.cost ?? 0));

  return { components, totalRecipeCost };
}

interface OwnedSubItemsPanelProps {
  solution: LiveBuildSolution;
  onOpenAddOwnedModal: () => void;
}

export const OwnedSubItemsPanel: React.FC<OwnedSubItemsPanelProps> = ({
  solution,
  onOpenAddOwnedModal,
}) => {
  const { data, itemById } = useWikiData();
  const { t } = useI18n();
  const { ownedInventory, addOwnedItem, setOwnedQty } = useLiveBuild();
  const tooltip = useItemTooltip();
  const [basicSearchQuery, setBasicSearchQuery] = useState('');

  const ownedEntries = Object.entries(ownedInventory)
    .filter(([, q]) => q > 0)
    .sort((a, b) => (itemById[b[0]]?.cost ?? 0) - (itemById[a[0]]?.cost ?? 0));

  const ownedCompositeEntries = ownedEntries.filter(([id]) =>
    Boolean(itemById[id]?.recipe?.variants?.length)
  );
  const ownedBasicEntries = ownedEntries.filter(
    ([id]) => !itemById[id]?.recipe?.variants?.length
  );

  const coveredBasicMap: Record<string, { qty: number; sources: Set<string> }> = {};
  for (const [compId, compQty] of ownedCompositeEntries) {
    const sourceName = itemById[compId]?.name_en ?? compId;
    const breakdown = getBasicRecipeBreakdown(compId, itemById);
    for (const c of breakdown.components) {
      if (!coveredBasicMap[c.itemId]) {
        coveredBasicMap[c.itemId] = { qty: 0, sources: new Set() };
      }
      coveredBasicMap[c.itemId].qty += c.qty * compQty;
      coveredBasicMap[c.itemId].sources.add(sourceName);
    }
  }
  const coveredBasicsFromOwnedComposites = Object.entries(coveredBasicMap)
    .map(([itemId, info]) => ({
      itemId,
      qty: info.qty,
      sources: Array.from(info.sources),
    }))
    .sort((a, b) => (itemById[a.itemId]?.cost ?? 0) - (itemById[b.itemId]?.cost ?? 0));

  const basicNeeded = solution.neededSubItems.filter((s) => s.isBasic);
  const intermediateNeeded = solution.neededSubItems.filter((s) => !s.isBasic);

  const hasAnyPlannedSlot = solution.slots.some((s) => Boolean(s.itemId));

  const plannedBasicMap = useMemo(() => {
    const map: Record<string, number[]> = {};
    for (const b of basicNeeded) {
      map[b.itemId] = b.usedBySlots;
    }
    return map;
  }, [basicNeeded]);

  const allBasicItems = useMemo(() => {
    if (!data) return [];
    return data.items
      .filter(
        (it) =>
          !it.hidden_from_catalog &&
          it.category === 'normal' &&
          it.shop_group !== 'special' &&
          it.shop_group !== 'augments' &&
          !(it.recipe?.variants && it.recipe.variants.length > 0) &&
          it.cost > 0
      )
      .sort((a, b) => a.name_en.localeCompare(b.name_en));
  }, [data]);

  const basicSearchResults = useMemo(() => {
    const q = basicSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return allBasicItems
      .filter(
        (it) =>
          it.name_en.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q) ||
          it.search_aliases?.some((a) => a.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        const aInPlan = Boolean(plannedBasicMap[a.id]);
        const bInPlan = Boolean(plannedBasicMap[b.id]);
        if (aInPlan !== bInPlan) return aInPlan ? -1 : 1;
        return a.cost - b.cost;
      })
      .slice(0, 12);
  }, [allBasicItems, basicSearchQuery, plannedBasicMap]);

  const unneededOwnedBasics = hasAnyPlannedSlot
    ? ownedBasicEntries.filter(([id]) => !plannedBasicMap[id])
    : [];

  return (
    <section className="section-card">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Backpack size={18} color="var(--gold)" />
            {t('3. Sub-Item & Drop yang Sudah Dimiliki', '3. Owned Sub-Items & Drops')}
          </h2>
          <p className="page-subtitle">
            {t(
              'Klik + / - pada sub-item yang sudah kamu beli atau dapat dari drop. Progress 6 slot dan daftar belanja akan otomatis terhitung.',
              'Click + / - on sub-items you already bought or dropped. Slot progress and shopping list update automatically.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className={`badge ${solution.bagOverLimit ? 'badge-amber' : 'badge-emerald'}`}
            style={{ fontSize: 12, padding: '4px 9px' }}
          >
            {solution.bagOverLimit && <AlertTriangle size={13} />}
            {t('Tekanan Tas', 'Bag Slots')}: {solution.bagSlotCount} / 6
          </span>
          <button type="button" className="btn btn-sm btn-gold" onClick={onOpenAddOwnedModal}>
            <Plus size={14} />
            {t('Tambah Sub-Item / Drop Bebas', 'Add Any Sub-Item / Drop')}
          </button>
        </div>
      </div>

      {/* Bag pressure warning */}
      {solution.bagOverLimit && (
        <div
          style={{
            marginBottom: 12,
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid rgba(245, 158, 11, 0.45)',
            background: 'rgba(245, 158, 11, 0.1)',
            fontSize: 12.5,
            color: '#fde68a',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={15} />
          <span>
            {t(
              `Kamu sedang memegang ${solution.bagSlotCount} item (lebih dari 6 slot utama!). Gabungkan item yang sudah siap di panel "Siap Craft" atau gunakan backpack.`,
              `You currently hold ${solution.bagSlotCount} items (above 6 main inventory slots!). Combine ready items below or stash extras in backpack.`
            )}
          </span>
        </div>
      )}

      {/* Current Inventory Strip */}
      <div
        style={{
          marginBottom: 14,
          padding: 10,
          borderRadius: 8,
          background: 'var(--bg-inset)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
          {t('Tas / Inventaris Saat Ini', 'Current Owned Inventory')} ({ownedEntries.length}{' '}
          {t('jenis', 'types')})
        </div>

        {ownedCompositeEntries.length > 0 && (
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--gold)', marginBottom: 6 }}>
              {t('Sub-Item / Item Jadi yang Dimiliki', 'Owned Sub-Items / Completed Items')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ownedCompositeEntries.map(([itemId, qty]) => {
                const it = itemById[itemId];
                return (
                  <div
                    key={itemId}
                    onMouseEnter={(e) => tooltip?.showTooltip(itemId, e.currentTarget)}
                    onMouseLeave={() => tooltip?.hideTooltip(itemId)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 8px',
                      borderRadius: 6,
                      border: '1px solid rgba(52, 211, 153, 0.45)',
                      background: 'rgba(52, 211, 153, 0.08)',
                    }}
                  >
                    <ItemIcon itemId={itemId} size="sm" />
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{it?.name_en ?? itemId}</div>
                      <div className="mono gold-text" style={{ fontSize: 11 }}>
                        {formatGold(it?.cost ?? 0)}g × {qty}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 3 }}>
                      <button
                        type="button"
                        className="btn btn-xs"
                        onClick={() => addOwnedItem(itemId, -1)}
                      >
                        <Minus size={11} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        onClick={() => addOwnedItem(itemId, 1)}
                      >
                        <Plus size={11} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-crimson"
                        onClick={() => setOwnedQty(itemId, 0)}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-blue)' }}>
              {t('Komponen Dasar yang Sudah Dimiliki', 'Owned Basic Components')} ({ownedBasicEntries.length})
            </div>

            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: 9,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                className="input-field"
                style={{ width: '100%', padding: '4px 28px 4px 28px', fontSize: 12 }}
                value={basicSearchQuery}
                onChange={(e) => setBasicSearchQuery(e.target.value)}
                placeholder={t(
                  'Cari & tambah komponen dasar...',
                  'Search & add basic component...'
                )}
              />
              {basicSearchQuery && (
                <button
                  type="button"
                  onClick={() => setBasicSearchQuery('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: 6,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'inline-flex',
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {basicSearchQuery.trim().length > 0 && (
            <div
              style={{
                marginBottom: 10,
                padding: 8,
                borderRadius: 6,
                border: '1px solid var(--border-subtle)',
                background: 'rgba(12, 14, 19, 0.65)',
              }}
            >
              {basicSearchResults.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {t('Komponen dasar tidak ditemukan.', 'No matching basic components found.')}
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {basicSearchResults.map((it) => {
                    const neededSlots = plannedBasicMap[it.id];
                    const inPlan = Boolean(neededSlots);
                    const notInPlanWarn = hasAnyPlannedSlot && !inPlan;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => addOwnedItem(it.id, 1)}
                        onMouseEnter={(e) => tooltip?.showTooltip(it.id, e.currentTarget)}
                        onMouseLeave={() => tooltip?.hideTooltip(it.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 8px',
                          borderRadius: 5,
                          border: `1px solid ${
                            notInPlanWarn
                              ? 'rgba(245, 158, 11, 0.55)'
                              : inPlan
                                ? 'rgba(52, 211, 153, 0.45)'
                                : 'var(--border-subtle)'
                          }`,
                          background: notInPlanWarn
                            ? 'rgba(245, 158, 11, 0.1)'
                            : inPlan
                              ? 'rgba(52, 211, 153, 0.08)'
                              : 'var(--bg-card-solid)',
                          cursor: 'pointer',
                          fontSize: 11.5,
                        }}
                      >
                        <ItemIcon itemId={it.id} size="xs" />
                        <span style={{ fontWeight: 600 }}>{it.name_en}</span>
                        <span className="mono gold-text" style={{ fontSize: 10.5 }}>
                          {formatGold(it.cost)}g
                        </span>
                        {inPlan ? (
                          <span className="badge badge-emerald" style={{ fontSize: 10, padding: '0 4px' }}>
                            {neededSlots.map((s) => `#${s + 1}`).join(',')}
                          </span>
                        ) : notInPlanWarn ? (
                          <span className="badge badge-amber" style={{ fontSize: 10, padding: '0 4px' }}>
                            ⚠ {t('Tidak di rencana', 'Not in plan')}
                          </span>
                        ) : null}
                        <Plus size={12} color="var(--emerald)" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {unneededOwnedBasics.length > 0 && (
            <div
              style={{
                marginBottom: 8,
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid rgba(245, 158, 11, 0.45)',
                background: 'rgba(245, 158, 11, 0.1)',
                fontSize: 12,
                color: '#fde68a',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>
                {t(
                  `Peringatan: ${unneededOwnedBasics.map(([id]) => itemById[id]?.name_en ?? id).join(', ')} tidak dibutuhkan oleh item rencana awal 6-slot kamu. Cek panel Rekomendasi di bawah jika ingin pivot, atau hapus jika salah pilih.`,
                  `Warning: ${unneededOwnedBasics.map(([id]) => itemById[id]?.name_en ?? id).join(', ')} ${unneededOwnedBasics.length > 1 ? 'are' : 'is'} not needed for your initial 6-slot plan. Check Reverse Discovery below to pivot, or remove if unneeded.`
                )}
              </span>
            </div>
          )}

          {ownedBasicEntries.length === 0 && coveredBasicsFromOwnedComposites.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {t(
                'Belum ada komponen dasar yang dimiliki. Cari lewat kolom di atas atau klik komponen di bawah.',
                'No basic components owned yet. Search above or click any component below.'
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ownedBasicEntries.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ownedBasicEntries.map(([itemId, qty]) => {
                    const it = itemById[itemId];
                    const isUnneeded = hasAnyPlannedSlot && !plannedBasicMap[itemId];
                    return (
                      <div
                        key={itemId}
                        onMouseEnter={(e) => tooltip?.showTooltip(itemId, e.currentTarget)}
                        onMouseLeave={() => tooltip?.hideTooltip(itemId)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '5px 8px',
                          borderRadius: 6,
                          border: `1px solid ${
                            isUnneeded
                              ? 'rgba(245, 158, 11, 0.6)'
                              : 'rgba(52, 211, 153, 0.45)'
                          }`,
                          background: isUnneeded
                            ? 'rgba(245, 158, 11, 0.1)'
                            : 'rgba(52, 211, 153, 0.08)',
                        }}
                      >
                        <ItemIcon itemId={itemId} size="sm" />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700 }}>{it?.name_en ?? itemId}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="mono gold-text" style={{ fontSize: 11 }}>
                              {formatGold(it?.cost ?? 0)}g × {qty}
                            </span>
                            {isUnneeded && (
                              <span style={{ fontSize: 10, color: '#fcd34d', fontWeight: 700 }}>
                                ⚠ {t('Tidak dibutuhkan di rencana', 'Not needed in plan')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 3 }}>
                          <button
                            type="button"
                            className="btn btn-xs"
                            onClick={() => addOwnedItem(itemId, -1)}
                          >
                            <Minus size={11} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs"
                            onClick={() => addOwnedItem(itemId, 1)}
                          >
                            <Plus size={11} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-crimson"
                            onClick={() => setOwnedQty(itemId, 0)}
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {coveredBasicsFromOwnedComposites.length > 0 && (
                <div
                  style={{
                    borderTop: ownedBasicEntries.length > 0 ? '1px dashed var(--border-subtle)' : 'none',
                    paddingTop: ownedBasicEntries.length > 0 ? 6 : 0,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {t('Sudah tercakup di Sub-Item / Item Jadi:', 'Covered inside owned Sub-Items:')}
                  </span>
                  {coveredBasicsFromOwnedComposites.map((cov) => {
                    const it = itemById[cov.itemId];
                    return (
                      <span
                        key={cov.itemId}
                        onMouseEnter={(e) => tooltip?.showTooltip(cov.itemId, e.currentTarget)}
                        onMouseLeave={() => tooltip?.hideTooltip(cov.itemId)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '2px 7px',
                          borderRadius: 4,
                          border: '1px solid rgba(52, 211, 153, 0.35)',
                          background: 'rgba(52, 211, 153, 0.08)',
                          fontSize: 11,
                          color: '#6ee7b7',
                        }}
                      >
                        <ItemIcon itemId={cov.itemId} size="xs" />
                        <span>{it?.name_en ?? cov.itemId}</span>
                        {cov.qty > 1 && <span className="mono">×{cov.qty}</span>}
                        <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                          ({t('dari', 'from')} {cov.sources.join(', ')})
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Needed Sub-items from planned 6 slots */}
      {solution.neededSubItems.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
          {t(
            'Pilih minimal 1 target end item di Bagian 2 untuk melihat daftar sub-item otomatisnya di sini.',
            'Select at least 1 target item in Section 2 to auto-populate its required sub-items here.'
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {intermediateNeeded.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', marginBottom: 8 }}>
                {t('Sub-Item Menengah yang Dibutuhkan', 'Intermediate Sub-Items Needed')}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: 8,
                }}
              >
                {intermediateNeeded.map((sub) => {
                  const it = itemById[sub.itemId];
                  const satisfied = sub.stillNeeded === 0;
                  const breakdown = getBasicRecipeBreakdown(sub.itemId, itemById);
                  return (
                    <div
                      key={sub.itemId}
                      onMouseEnter={(e) => tooltip?.showTooltip(sub.itemId, e.currentTarget)}
                      onMouseLeave={() => tooltip?.hideTooltip(sub.itemId)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 7,
                        border: `1px solid ${satisfied ? 'rgba(52, 211, 153, 0.5)' : 'var(--border-subtle)'}`,
                        background: satisfied ? 'rgba(52, 211, 153, 0.08)' : 'var(--bg-inset)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}
                          onMouseEnter={(e) => tooltip?.showTooltip(sub.itemId, e.currentTarget)}
                          onMouseLeave={() => tooltip?.hideTooltip(sub.itemId)}
                        >
                          <ItemIcon itemId={sub.itemId} size="sm" disableTooltip />
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {it?.name_en ?? sub.itemId}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', gap: 6 }}>
                              <span className="mono gold-text">{formatGold(sub.cost)}g</span>
                              <span>
                                {sub.ownedQty}/{sub.neededTotal}
                              </span>
                              <span style={{ color: 'var(--text-muted)' }}>
                                {sub.usedBySlots.map((s) => `#${s + 1}`).join(',')}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-xs"
                            disabled={sub.ownedQty === 0}
                            onClick={() => addOwnedItem(sub.itemId, -1)}
                          >
                            <Minus size={11} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-emerald"
                            onClick={() => addOwnedItem(sub.itemId, 1)}
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </div>

                      {breakdown.components.length > 0 && (
                        <div
                          style={{
                            borderTop: '1px dashed var(--border-subtle)',
                            paddingTop: 6,
                            marginTop: 2,
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <span style={{ fontSize: 10.5, color: 'var(--text-muted)', marginRight: 2 }}>
                            {t('Item dasar:', 'Base items:')}
                          </span>
                          {breakdown.components.map((c) => {
                            const compItem = itemById[c.itemId];
                            const hasEnough = satisfied || (ownedInventory[c.itemId] || 0) >= c.qty;
                            return (
                              <button
                                key={c.itemId}
                                type="button"
                                onClick={() => addOwnedItem(c.itemId, 1)}
                                onMouseEnter={(e) => tooltip?.showTooltip(c.itemId, e.currentTarget)}
                                onMouseLeave={() => tooltip?.hideTooltip(c.itemId)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  border: `1px solid ${hasEnough ? 'rgba(52, 211, 153, 0.5)' : 'var(--border-subtle)'}`,
                                  background: hasEnough ? 'rgba(52, 211, 153, 0.12)' : 'rgba(21, 25, 34, 0.7)',
                                  fontSize: 10.5,
                                  cursor: 'pointer',
                                  color: hasEnough ? '#6ee7b7' : 'var(--text-secondary)',
                                }}
                              >
                                <ItemIcon itemId={c.itemId} size="xs" />
                                <span>{compItem?.name_en ?? c.itemId}</span>
                                {c.qty > 1 && <span className="mono">×{c.qty}</span>}
                                {hasEnough && <span>✓</span>}
                              </button>
                            );
                          })}
                          {breakdown.totalRecipeCost > 0 && (
                            <span
                              className="badge mono"
                              style={{ fontSize: 10, padding: '1px 5px', color: 'var(--gold)' }}
                            >
                              📜 +{formatGold(breakdown.totalRecipeCost)}g
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {basicNeeded.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)', marginBottom: 8 }}>
                {t('Komponen Dasar yang Dibutuhkan', 'Basic Components Needed')}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: 8,
                }}
              >
                {basicNeeded.map((sub) => {
                  const it = itemById[sub.itemId];
                  const satisfied = sub.stillNeeded === 0;
                  return (
                    <div
                      key={sub.itemId}
                      onMouseEnter={(e) => tooltip?.showTooltip(sub.itemId, e.currentTarget)}
                      onMouseLeave={() => tooltip?.hideTooltip(sub.itemId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 7,
                        border: `1px solid ${satisfied ? 'rgba(52, 211, 153, 0.5)' : 'var(--border-subtle)'}`,
                        background: satisfied ? 'rgba(52, 211, 153, 0.08)' : 'var(--bg-inset)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <ItemIcon itemId={sub.itemId} size="sm" />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {it?.name_en ?? sub.itemId}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <span className="mono gold-text">{formatGold(sub.cost)}g</span>
                            <span>
                              {sub.ownedQty}/{sub.neededTotal}
                            </span>
                            <span>
                              {satisfied
                                ? t('Terpenuhi ✓', 'Covered ✓')
                                : `${t('Kurang', 'Need')} ${sub.stillNeeded}`}
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>
                              {sub.usedBySlots.map((s) => `#${s + 1}`).join(',')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-xs"
                          disabled={sub.ownedQty === 0}
                          onClick={() => addOwnedItem(sub.itemId, -1)}
                        >
                          <Minus size={11} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-emerald"
                          onClick={() => addOwnedItem(sub.itemId, 1)}
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
