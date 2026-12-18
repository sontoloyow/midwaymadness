import React, { useLayoutEffect, useRef, useState } from 'react';
import { Clock, Droplets } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { ItemIcon } from './ItemIcon';
import { formatAbilityVal, formatGold } from '../utils/formatters';
import type { WikiItem } from '../types/wiki';

interface ItemHoverCardProps {
  itemId: string;
  anchorRect: DOMRect;
}

function unwrapVal(v: string | number | { value?: string | number } | undefined): string | null {
  if (v == null) return null;
  if (typeof v === 'object') {
    return v.value != null ? String(v.value) : null;
  }
  return String(v);
}

function isZeroVal(v: string | null): boolean {
  if (v == null || v === '') return true;
  const trimmed = v.trim();
  if (trimmed === '0' || trimmed === '0.0') return true;
  const num = Number(trimmed);
  return Number.isFinite(num) && num === 0;
}

function detectItemModes(item: WikiItem): { hasActive: boolean; hasPassive: boolean } {
  const desc = item.description_en || '';
  const hasActiveText = /^(Active|Use|Toggle):/im.test(desc);
  const hasPassiveText = /^(Passive|Aura):/im.test(desc);

  const behavior = (item.behavior || '').trim();
  const behaviorIsPassiveOnly =
    !behavior || behavior === 'DOTA_ABILITY_BEHAVIOR_PASSIVE';
  const hasActiveBehavior = Boolean(behavior) && !behaviorIsPassiveOnly;

  const hasActive = hasActiveText || hasActiveBehavior;
  const hasPassive = hasPassiveText || !hasActive || Boolean(Object.keys(item.stat_labels_en || {}).length);

  return { hasActive, hasPassive };
}

export const ItemHoverCard: React.FC<ItemHoverCardProps> = ({ itemId, anchorRect }) => {
  const { itemById } = useWikiData();
  const { t } = useI18n();
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number }>({
    top: anchorRect.top,
    left: anchorRect.right + 10,
  });

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;
    const gap = 10;

    // Prefer right side, then left side, then below/above
    let left = anchorRect.right + gap;
    if (left + rect.width > vw - pad) {
      left = anchorRect.left - rect.width - gap;
    }
    if (left < pad) {
      left = Math.max(pad, Math.min(vw - rect.width - pad, anchorRect.left));
    }

    let top = anchorRect.top;
    if (top + rect.height > vh - pad) {
      top = vh - rect.height - pad;
    }
    if (top < pad) {
      top = pad;
    }

    setPos({ top, left });
  }, [anchorRect, itemId]);

  const item = itemById[itemId];
  if (!item) return null;

  const { hasActive, hasPassive } = detectItemModes(item);
  const isAntique = item.category === 'antique';

  const cdStr = formatAbilityVal(item.cooldown);
  const manaStr = formatAbilityVal(item.mana_cost);
  const showCd = cdStr !== '—';
  const showMana = manaStr !== '—';

  const statsList = Object.entries(item.stat_labels_en || {})
    .map(([key, label]) => {
      const val = unwrapVal(item.values?.[key]);
      if (isZeroVal(val)) return null;
      const isPct = item.stat_pct_keys?.includes(key);
      return { key, label, val: `${val}${isPct ? '%' : ''}` };
    })
    .filter((x): x is { key: string; label: string; val: string } => Boolean(x));

  const paragraphs = (item.description_en || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      ref={cardRef}
      className={`item-tooltip-card ${isAntique ? 'antique' : ''}`}
      style={{ top: pos.top, left: pos.left }}
      role="tooltip"
    >
      {/* Header */}
      <div className="item-tooltip-head">
        <ItemIcon itemId={item.id} size="md" disableTooltip />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: 14,
              color: isAntique ? 'var(--gold-bright)' : 'var(--text-primary)',
              lineHeight: 1.2,
            }}
          >
            {item.name_en}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginTop: 4 }}>
            <span className="mono gold-text" style={{ fontSize: 11.5, fontWeight: 700 }}>
              {formatGold(item.cost)}g
            </span>
            {isAntique && (
              <span className="badge badge-gold" style={{ fontSize: 10, padding: '0 5px' }}>
                Antique
              </span>
            )}
            {hasActive && (
              <span className="badge badge-blue" style={{ fontSize: 10, padding: '0 5px' }}>
                Active
              </span>
            )}
            {hasPassive && (
              <span className="badge badge-emerald" style={{ fontSize: 10, padding: '0 5px' }}>
                Passive
              </span>
            )}
            {showCd && (
              <span
                className="mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  fontSize: 10.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <Clock size={10} /> {cdStr}s
              </span>
            )}
            {showMana && (
              <span
                className="mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  fontSize: 10.5,
                  color: 'var(--accent-blue)',
                }}
              >
                <Droplets size={10} /> {manaStr}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      {statsList.length > 0 && (
        <div className="item-tooltip-stats">
          {statsList.map((st) => (
            <div key={st.key} className="item-tooltip-stat-row">
              <span className="mono" style={{ color: 'var(--emerald)', fontWeight: 700 }}>
                +{st.val}
              </span>{' '}
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Active / Passive Effect Blocks */}
      {paragraphs.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {paragraphs.map((para, idx) => {
            const lines = para.split('\n');
            const first = lines[0] || '';
            const rest = lines.slice(1).join('\n');
            const isActiveBlock = /^(Active|Use|Toggle):/i.test(first);
            const isPassiveBlock = /^(Passive|Aura):/i.test(first);

            if (isActiveBlock || isPassiveBlock) {
              return (
                <div
                  key={idx}
                  className={
                    isActiveBlock ? 'item-tooltip-active' : 'item-tooltip-passive'
                  }
                >
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 12,
                      color: isActiveBlock ? 'var(--accent-blue)' : 'var(--emerald)',
                    }}
                  >
                    {first}
                  </div>
                  {rest && (
                    <div
                      style={{
                        fontSize: 11.5,
                        color: 'var(--text-secondary)',
                        marginTop: 2,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {rest}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div
                key={idx}
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-line',
                }}
              >
                {para}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {t(
            'Passive — Bonus statistik item',
            'Passive — Stat bonus item'
          )}
        </div>
      )}

      {item.note_en && (
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 6,
          }}
        >
          {item.note_en}
        </div>
      )}
    </div>
  );
};
