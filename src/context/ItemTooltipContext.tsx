import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ItemHoverCard } from '../components/ItemHoverCard';

interface TooltipTarget {
  itemId: string;
  anchorRect: DOMRect;
}

interface ItemTooltipContextValue {
  showTooltip: (itemId: string, el: HTMLElement) => void;
  hideTooltip: (itemId?: string) => void;
}

const ItemTooltipContext = createContext<ItemTooltipContextValue | null>(null);

export const ItemTooltipProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [target, setTarget] = useState<TooltipTarget | null>(null);

  const showTooltip = useCallback((itemId: string, el: HTMLElement) => {
    if (!itemId) return;
    const anchorRect = el.getBoundingClientRect();
    setTarget({ itemId, anchorRect });
  }, []);

  const hideTooltip = useCallback((itemId?: string) => {
    setTarget((prev) => {
      if (!prev) return null;
      if (itemId && prev.itemId !== itemId) return prev;
      return null;
    });
  }, []);

  useEffect(() => {
    const clear = () => setTarget(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clear();
    };
    window.addEventListener('scroll', clear, true);
    window.addEventListener('mousedown', clear);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('mousedown', clear);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <ItemTooltipContext.Provider value={{ showTooltip, hideTooltip }}>
      {children}
      {target &&
        typeof document !== 'undefined' &&
        createPortal(
          <ItemHoverCard itemId={target.itemId} anchorRect={target.anchorRect} />,
          document.body
        )}
    </ItemTooltipContext.Provider>
  );
};

export function useItemTooltip(): ItemTooltipContextValue | null {
  return useContext(ItemTooltipContext);
}

export function useItemHover(itemId?: string | null) {
  const ctx = useItemTooltip();
  if (!ctx || !itemId) return {};
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      ctx.showTooltip(itemId, e.currentTarget);
    },
    onMouseLeave: () => {
      ctx.hideTooltip(itemId);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      ctx.showTooltip(itemId, e.currentTarget);
    },
    onBlur: () => {
      ctx.hideTooltip(itemId);
    },
  };
}
