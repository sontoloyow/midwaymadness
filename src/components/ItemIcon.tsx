import React from 'react';
import { useWikiData } from '../context/WikiDataContext';

interface ItemIconProps {
  itemId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  size = 'md',
  className = '',
  title,
}) => {
  const { itemById, getIcon } = useWikiData();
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
        title={title ?? item?.name_en ?? itemId}
      >
        ?
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={item?.name_en ?? itemId}
      title={title ?? item?.name_en ?? itemId}
      className={`item-thumb ${isAntique ? 'antique' : ''} ${className}`}
      style={dims}
      loading="lazy"
    />
  );
};
