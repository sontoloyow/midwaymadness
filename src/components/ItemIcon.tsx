import React from 'react';
import { useWikiData } from '../context/WikiDataContext';
import { useItemHover } from '../context/ItemTooltipContext';

interface ItemIconProps {
  itemId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
  disableTooltip?: boolean;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  size = 'md',
  className = '',
  title,
  disableTooltip = false,
}) => {
  const { itemById, getIcon } = useWikiData();
  const hoverProps = useItemHover(disableTooltip ? null : itemId);
  const item = itemById[itemId];
  const src = getIcon('items', itemId);
  const isAntique = item?.category === 'antique';

  const dims =
    size === 'xs'
      ? { width: 24, height: 18 }
      : size === 'sm'
        ? { width: 34, height: 25 }
        : size === 'lg'
          ? { width: 62, height: 45 }
          : { width: 44, height: 32 };

  if (!src) {
    return (
      <div
        className={`item-thumb ${isAntique ? 'antique' : ''} ${className}`}
        style={{
          ...dims,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 10,
          color: 'var(--text-muted)',
        }}
        title={disableTooltip ? (title ?? item?.name_en ?? itemId) : undefined}
        {...hoverProps}
      >
        ?
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={item?.name_en ?? itemId}
      title={disableTooltip ? (title ?? item?.name_en ?? itemId) : undefined}
      className={`item-thumb ${isAntique ? 'antique' : ''} ${className}`}
      style={dims}
      loading="lazy"
      {...hoverProps}
    />
  );
};
