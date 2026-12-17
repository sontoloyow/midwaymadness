import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { ItemIcon } from '../ItemIcon';
import { formatGold } from '../../utils/formatters';
import type { ResolvedRecipeNode } from '../../utils/recipeEngine';

interface RecipeTreeViewProps {
  node: ResolvedRecipeNode;
  onToggleOwned: (itemId: string, delta: number) => void;
  depth?: number;
}

export const RecipeTreeView: React.FC<RecipeTreeViewProps> = ({
  node,
  onToggleOwned,
  depth = 0,
}) => {
  const { itemById } = useWikiData();
  const { t } = useI18n();
  const item = itemById[node.itemId];
  const isRoot = depth === 0;

  const statusClass = node.ownedDirectly
    ? 'owned'
    : node.coveredByAncestor
      ? 'inherited'
      : node.craftableNow
        ? 'craftable'
        : '';

  return (
    <div style={{ marginLeft: depth > 0 ? 14 : 0, marginTop: depth > 0 ? 5 : 0 }}>
      {!isRoot && (
        <button
          type="button"
          className={`recipe-tree-node ${statusClass}`}
          onClick={() => onToggleOwned(node.itemId, node.ownedDirectly ? -1 : 1)}
          title={
            node.ownedDirectly
              ? t('Klik untuk hapus 1 dari item yang dimiliki', 'Click to remove 1 from owned')
              : t('Klik untuk tandai sudah punya item ini', 'Click to mark this sub-item as owned')
          }
          style={{ width: '100%', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <ItemIcon itemId={node.itemId} size="xs" />
            <span
              style={{
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                textDecoration: node.ownedDirectly || node.coveredByAncestor ? 'none' : 'none',
              }}
            >
              {item?.name_en ?? node.itemId}
            </span>
          </span>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            {node.ownedDirectly ? (
              <span style={{ color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 2, fontWeight: 700 }}>
                <Check size={12} /> {t('Punya', 'Owned')}
              </span>
            ) : node.coveredByAncestor ? (
              <span style={{ color: 'var(--emerald)', fontSize: 11 }}>
                {t('Sudah jadi', 'Covered')}
              </span>
            ) : node.craftableNow ? (
              <span style={{ color: 'var(--gold-bright)', display: 'inline-flex', alignItems: 'center', gap: 2, fontWeight: 700 }}>
                <Sparkles size={11} /> {t('Siap Craft', 'Craftable')}
              </span>
            ) : (
              <span className="mono" style={{ color: 'var(--gold)', fontSize: 11 }}>
                {formatGold(node.remainingCost)}g
              </span>
            )}
          </span>
        </button>
      )}

      {node.children.length > 0 && (
        <div
          style={{
            borderLeft: isRoot ? 'none' : '1px dashed var(--border-subtle)',
            paddingLeft: isRoot ? 0 : 6,
          }}
        >
          {node.children.map((child, idx) => (
            <RecipeTreeView
              key={`${child.itemId}-${idx}`}
              node={child}
              onToggleOwned={onToggleOwned}
              depth={depth + 1}
            />
          ))}
          {node.recipeCost > 0 && !node.ownedDirectly && !node.coveredByAncestor && (
            <div
              style={{
                marginLeft: isRoot ? 14 : 20,
                marginTop: 4,
                fontSize: 11,
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>📜 {t('Resep', 'Recipe')}:</span>
              <span className="mono gold-text">{formatGold(node.recipeCost)}g</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
