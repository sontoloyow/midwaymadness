import React from 'react';
import { useWikiData } from '../context/WikiDataContext';

interface HeroAvatarProps {
  heroId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const HeroAvatar: React.FC<HeroAvatarProps> = ({
  heroId,
  size = 'md',
  className = '',
}) => {
  const { heroById, getIcon } = useWikiData();
  const hero = heroById[heroId];
  const src = getIcon('heroes', heroId);

  const px = size === 'xs' ? 24 : size === 'sm' ? 32 : size === 'lg' ? 72 : 44;

  if (!src) {
    return (
      <div
        className={`hero-thumb ${className}`}
        style={{
          width: px,
          height: px,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 11,
          color: 'var(--text-muted)',
        }}
      >
        {hero?.name_en?.slice(0, 2) ?? '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={hero?.name_en ?? heroId}
      title={hero?.name_en ?? heroId}
      className={`hero-thumb ${className}`}
      style={{ width: px, height: px }}
      loading="lazy"
    />
  );
};
