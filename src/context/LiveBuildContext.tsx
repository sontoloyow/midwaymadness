import React, { createContext, useContext, useEffect, useState } from 'react';
import { craftItemInInventory } from '../utils/recipeEngine';

export interface SavedLivePreset {
  id: string;
  name: string;
  heroId: string | null;
  plannedSlots: (string | null)[];
  createdAt: number;
}

export interface LiveBuildState {
  heroId: string | null;
  plannedSlots: (string | null)[];
  ownedInventory: Record<string, number>;
  preferredVariants: Record<number, number>;
  hasShard: boolean;
  hasScepter: boolean;
  currentRound: number;
  currentGold: string;
}

interface LiveBuildContextValue extends LiveBuildState {
  presets: SavedLivePreset[];
  setHeroId: (heroId: string | null) => void;
  setSlotItem: (slotIndex: number, itemId: string | null) => void;
  addItemToNextSlot: (itemId: string) => number;
  moveSlot: (slotIndex: number, dir: -1 | 1) => void;
  setPreferredVariant: (slotIndex: number, variantIdx: number) => void;
  addOwnedItem: (itemId: string, delta: number) => void;
  setOwnedQty: (itemId: string, qty: number) => void;
  craftItem: (targetItemId: string, variantComponents: string[]) => void;
  applyPreset: (items: string[], heroIdOverride?: string | null) => void;
  saveCustomPreset: (name: string) => void;
  loadCustomPreset: (preset: SavedLivePreset) => void;
  deleteCustomPreset: (id: string) => void;
  resetOwnedOnly: () => void;
  clearAll: () => void;
  setHasShard: (v: boolean) => void;
  setHasScepter: (v: boolean) => void;
  setCurrentRound: (r: number) => void;
  setCurrentGold: (g: string) => void;
}

const STATE_KEY = 'midway_live_build_v1';
const PRESETS_KEY = 'midway_live_build_presets_v1';

const DEFAULT_STATE: LiveBuildState = {
  heroId: null,
  plannedSlots: [null, null, null, null, null, null],
  ownedInventory: {},
  preferredVariants: {},
  hasShard: false,
  hasScepter: false,
  currentRound: 1,
  currentGold: '',
};

const LiveBuildContext = createContext<LiveBuildContextValue | null>(null);

export const LiveBuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LiveBuildState>(() => {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LiveBuildState>;
        return {
          ...DEFAULT_STATE,
          ...parsed,
          plannedSlots: Array.from({ length: 6 }, (_, i) => parsed.plannedSlots?.[i] ?? null),
          ownedInventory: parsed.ownedInventory ?? {},
          preferredVariants: parsed.preferredVariants ?? {},
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_STATE;
  });

  const [presets, setPresets] = useState<SavedLivePreset[]>(() => {
    try {
      const raw = localStorage.getItem(PRESETS_KEY);
      if (raw) return JSON.parse(raw) as SavedLivePreset[];
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // ignore
    }
  }, [presets]);

  const setHeroId = (heroId: string | null) =>
    setState((prev) => ({ ...prev, heroId }));

  const setSlotItem = (slotIndex: number, itemId: string | null) =>
    setState((prev) => {
      const next = [...prev.plannedSlots];
      next[slotIndex] = itemId;
      const nextVars = { ...prev.preferredVariants };
      delete nextVars[slotIndex];
      return { ...prev, plannedSlots: next, preferredVariants: nextVars };
    });

  const addItemToNextSlot = (itemId: string): number => {
    let targetIdx = -1;
    setState((prev) => {
      const next = [...prev.plannedSlots];
      const emptyIdx = next.findIndex((s) => !s);
      targetIdx = emptyIdx !== -1 ? emptyIdx : 5;
      next[targetIdx] = itemId;
      const nextVars = { ...prev.preferredVariants };
      delete nextVars[targetIdx];
      return { ...prev, plannedSlots: next, preferredVariants: nextVars };
    });
    return targetIdx;
  };

  const moveSlot = (slotIndex: number, dir: -1 | 1) => {
    const target = slotIndex + dir;
    if (target < 0 || target > 5) return;
    setState((prev) => {
      const next = [...prev.plannedSlots];
      const tmp = next[slotIndex];
      next[slotIndex] = next[target];
      next[target] = tmp;

      const nextVars = { ...prev.preferredVariants };
      const vA = nextVars[slotIndex];
      const vB = nextVars[target];
      if (vB !== undefined) nextVars[slotIndex] = vB;
      else delete nextVars[slotIndex];
      if (vA !== undefined) nextVars[target] = vA;
      else delete nextVars[target];

      return { ...prev, plannedSlots: next, preferredVariants: nextVars };
    });
  };

  const setPreferredVariant = (slotIndex: number, variantIdx: number) =>
    setState((prev) => ({
      ...prev,
      preferredVariants: { ...prev.preferredVariants, [slotIndex]: variantIdx },
    }));

  const addOwnedItem = (itemId: string, delta: number) =>
    setState((prev) => {
      const nextInv = { ...prev.ownedInventory };
      const cur = nextInv[itemId] || 0;
      const nextQty = Math.max(0, cur + delta);
      if (nextQty === 0) delete nextInv[itemId];
      else nextInv[itemId] = nextQty;
      return { ...prev, ownedInventory: nextInv };
    });

  const setOwnedQty = (itemId: string, qty: number) =>
    setState((prev) => {
      const nextInv = { ...prev.ownedInventory };
      if (qty <= 0) delete nextInv[itemId];
      else nextInv[itemId] = Math.floor(qty);
      return { ...prev, ownedInventory: nextInv };
    });

  const craftItem = (targetItemId: string, variantComponents: string[]) =>
    setState((prev) => ({
      ...prev,
      ownedInventory: craftItemInInventory(prev.ownedInventory, targetItemId, variantComponents),
    }));

  const applyPreset = (items: string[], heroIdOverride?: string | null) =>
    setState((prev) => ({
      ...prev,
      heroId: heroIdOverride !== undefined ? heroIdOverride : prev.heroId,
      plannedSlots: Array.from({ length: 6 }, (_, i) => items[i] ?? null),
      preferredVariants: {},
    }));

  const saveCustomPreset = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const next: SavedLivePreset = {
      id: `preset_${Date.now()}`,
      name: trimmed,
      heroId: state.heroId,
      plannedSlots: [...state.plannedSlots],
      createdAt: Date.now(),
    };
    setPresets((prev) => [next, ...prev]);
  };

  const loadCustomPreset = (preset: SavedLivePreset) => {
    setState((prev) => ({
      ...prev,
      heroId: preset.heroId ?? prev.heroId,
      plannedSlots: Array.from({ length: 6 }, (_, i) => preset.plannedSlots[i] ?? null),
      preferredVariants: {},
    }));
  };

  const deleteCustomPreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const resetOwnedOnly = () =>
    setState((prev) => ({
      ...prev,
      ownedInventory: {},
      hasShard: false,
      hasScepter: false,
      currentRound: 1,
      currentGold: '',
    }));

  const clearAll = () => setState(DEFAULT_STATE);

  return (
    <LiveBuildContext.Provider
      value={{
        ...state,
        presets,
        setHeroId,
        setSlotItem,
        addItemToNextSlot,
        moveSlot,
        setPreferredVariant,
        addOwnedItem,
        setOwnedQty,
        craftItem,
        applyPreset,
        saveCustomPreset,
        loadCustomPreset,
        deleteCustomPreset,
        resetOwnedOnly,
        clearAll,
        setHasShard: (v) => setState((p) => ({ ...p, hasShard: v })),
        setHasScepter: (v) => setState((p) => ({ ...p, hasScepter: v })),
        setCurrentRound: (r) => setState((p) => ({ ...p, currentRound: r })),
        setCurrentGold: (g) => setState((p) => ({ ...p, currentGold: g })),
      }}
    >
      {children}
    </LiveBuildContext.Provider>
  );
};

export function useLiveBuild(): LiveBuildContextValue {
  const ctx = useContext(LiveBuildContext);
  if (!ctx) throw new Error('useLiveBuild must be used within LiveBuildProvider');
  return ctx;
}
