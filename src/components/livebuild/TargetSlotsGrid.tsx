import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Plus, Target, X } from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { useLiveBuild } from '../../context/LiveBuildContext';
import { useItemTooltip } from '../../context/ItemTooltipContext';
import { ItemIcon } from '../ItemIcon';
import { RecipeTreeView } from './RecipeTreeView';
import { formatGold, wrColorClass } from '../../utils/formatters';
import type { LiveBuildSolution, SlotStatus } from '../../utils/recipeEngine';

interface TargetSlotsGridProps {
  solution: LiveBuildSolution;
  onOpenPickerForSlot: (slotIndex: number) => void;
}

export const TargetSlotsGrid: React.FC<TargetSlotsGridProps> = ({
  solution,
  onOpenPickerForSlot,
}) => {
  const { heroById, itemById, getHeroItemStat } = useWikiData();
  const { t } = useI18n();
  const {
    heroId,
    setSlotItem,
    moveSlot,
    setPreferredVariant,
    addOwnedItem,
    craftItem,
  } = useLiveBuild();

  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const tooltip = useItemTooltip();
  const hero = heroId ? heroById[heroId] : null;
  const poolSet = hero
    ? new Set([...(hero.pools.items ?? []), ...(hero.pools.antiques ?? [])])
    : null;

  const statusMeta = (status: SlotStatus) => {
    switch (status) {
      case 'completed':
        return { label: t('SELESAI', 'COMPLETED'), cls: 'badge-emerald' };
      case 'ready_to_craft':
        return { label: t('SIAP CRAFT!', 'READY TO CRAFT!'), cls: 'badge-gold' };
      case 'in_progress':
        return { label: t('PROGRES', 'IN PROGRESS'), cls: 'badge-blue' };
      case 'planned':
        return { label: t('RENCANA', 'PLANNED'), cls: '' };
      default:
        return { label: t('KOSONG', 'EMPTY'), cls: '' };
    }
  };

  return (
    <section className="section-card">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Target size={18} color="var(--gold)" />
            {t('2. Rencana 6-Slot End Item', '2. 6-Slot End Item Plan')}
          </h2>
          <p className="page-subtitle">
            {t(
              'Isi 6 slot item tujuanmu. Klik sub-item di dalam pohon resep untuk langsung menandai item yang sudah kamu punya.',
              'Plan your 6 target slots. Click any sub-item in a recipe tree to toggle owning it.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {t('Total Kemajuan Build', 'Overall Build Progress')}
            </div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>
              <span className="gold-text">{solution.overallProgressPct}%</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: 12 }}>
                {' '}
                · {t('Sisa', 'Left')}: {formatGold(solution.totalRemainingGold)}g /{' '}
                {formatGold(solution.totalPlannedGold)}g
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-3">
        {solution.slots.map((slot) => {
          const item = slot.itemId ? itemById[slot.itemId] : null;
          const badge = statusMeta(slot.status);
          const isCollapsed = collapsed[slot.slotIndex] ?? false;

          if (!item || !slot.tree) {
            return (
              <button
                key={slot.slotIndex}
                type="button"
                onClick={() => onOpenPickerForSlot(slot.slotIndex)}
                style={{
                  minHeight: 160,
                  borderRadius: 8,
                  border: '1px dashed var(--border-hover)',
                  background: 'var(--bg-inset)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: '1px solid var(--border-gold)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--gold)',
                  }}
                >
                  <Plus size={18} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  Slot #{slot.slotIndex + 1} · {t('Pilih Target Item', 'Pick Target Item')}
                </div>
              </button>
            );
          }

          const inPool = poolSet ? poolSet.has(item.id) : false;
          const hStat = heroId ? getHeroItemStat(heroId, item.id) : undefined;
          const variants = item.recipe?.variants ?? [];
          const activeVariant = variants[slot.variantIndex] ?? [];

          return (
            <div
              key={slot.slotIndex}
              style={{
                borderRadius: 8,
                border: `1px solid ${
                  slot.status === 'completed'
                    ? 'rgba(52, 211, 153, 0.55)'
                    : slot.status === 'ready_to_craft'
                      ? 'var(--gold-bright)'
                      : item.category === 'antique'
                        ? 'var(--border-gold)'
                        : 'var(--border-subtle)'
                }`,
                background: 'var(--bg-inset)',
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {/* Top row: Slot # + controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="badge" style={{ fontWeight: 800 }}>
                    #{slot.slotIndex + 1}
                  </span>
                  <span className={`badge ${badge.cls}`}>{badge.label}</span>
                  {inPool && (
                    <span className="badge badge-emerald" title={t('Masuk Hero Pool', 'In Hero Pool')}>
                      Pool
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-xs"
                    disabled={slot.slotIndex === 0}
                    onClick={() => moveSlot(slot.slotIndex, -1)}
                    title={t('Geser prioritas ke kiri', 'Move priority left')}
                  >
                    <ArrowLeft size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    disabled={slot.slotIndex === 5}
                    onClick={() => moveSlot(slot.slotIndex, 1)}
                    title={t('Geser prioritas ke kanan', 'Move priority right')}
                  >
                    <ArrowRight size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-crimson"
                    onClick={() => setSlotItem(slot.slotIndex, null)}
                    title={t('Kosongkan slot', 'Clear slot')}
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>

              {/* Item identity */}
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                onMouseEnter={(e) => tooltip?.showTooltip(item.id, e.currentTarget)}
                onMouseLeave={() => tooltip?.hideTooltip(item.id)}
              >
                <button
                  type="button"
                  onClick={() => onOpenPickerForSlot(slot.slotIndex)}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                >
                  <ItemIcon itemId={item.id} size="md" disableTooltip />
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: item.category === 'antique' ? 'var(--gold-bright)' : 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.name_en}
                  </div>
                  <div style={{ fontSize: 11.5, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="mono gold-text">{formatGold(slot.totalCost)}g</span>
                    {hStat && (
                      <span className={wrColorClass(hStat.winrate)}>
                        {hStat.winrate.toFixed(1)}% WR
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenPickerForSlot(slot.slotIndex)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--accent-blue)',
                        fontSize: 11,
                        cursor: 'pointer',
                      }}
                    >
                      {t('Ganti', 'Change')}
                    </button>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {slot.progressPct}% {t('tercapai', 'complete')}
                  </span>
                  <span className="mono" style={{ color: slot.remainingCost === 0 ? 'var(--emerald)' : 'var(--gold)' }}>
                    {slot.remainingCost === 0
                      ? t('Lengkap ✓', 'Ready ✓')
                      : `${t('Sisa', 'Need')} ${formatGold(slot.remainingCost)}g`}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${slot.progressPct >= 100 ? 'done' : ''}`}
                    style={{ width: `${slot.progressPct}%` }}
                  />
                </div>
              </div>

              {/* Ready-to-craft CTA for this slot */}
              {slot.status === 'ready_to_craft' && activeVariant.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-gold"
                  onClick={() => craftItem(item.id, activeVariant)}
                >
                  ⚡ {t('Craft Item Ini Sekarang!', 'Craft This Item Now!')}
                  {slot.tree.recipeCost > 0 ? ` (+${slot.tree.recipeCost}g)` : ''}
                </button>
              )}

              {/* Mark finished directly button if not yet completed */}
              {slot.status !== 'completed' && slot.status !== 'ready_to_craft' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-xs btn-emerald"
                    onClick={() => addOwnedItem(item.id, 1)}
                  >
                    + {t('Tandai Sudah Jadi', 'Mark Owned')}
                  </button>
                  {slot.tree.children.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        setCollapsed((prev) => ({ ...prev, [slot.slotIndex]: !isCollapsed }))
                      }
                    >
                      {isCollapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                      {t('Resep', 'Recipe')}
                    </button>
                  )}
                </div>
              )}

              {/* Variant selector if item has multiple recipes */}
              {slot.variantCount > 1 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {variants.map((v, vIdx) => (
                    <button
                      key={vIdx}
                      type="button"
                      className={`btn btn-xs ${slot.variantIndex === vIdx ? 'btn-gold' : ''}`}
                      onClick={() => setPreferredVariant(slot.slotIndex, vIdx)}
                    >
                      {t('Jalur', 'Path')} {vIdx + 1}: {v.map((c) => itemById[c]?.name_en?.split(' ')[0] ?? c).join('+')}
                    </button>
                  ))}
                </div>
              )}

              {/* Recipe tree */}
              {!isCollapsed && slot.tree.children.length > 0 && (
                <RecipeTreeView node={slot.tree} onToggleOwned={addOwnedItem} />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
