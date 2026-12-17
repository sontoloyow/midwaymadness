import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  HeroItemStatEntry,
  RunBoss,
  RunNpc,
  WikiAffix,
  WikiDataset,
  WikiHero,
  WikiItem,
  WikiSouvenir,
} from '../types/wiki';

interface WikiDataContextValue {
  data: WikiDataset | null;
  loading: boolean;
  error: string | null;
  heroById: Record<string, WikiHero>;
  heroByShort: Record<string, WikiHero>;
  itemById: Record<string, WikiItem>;
  souvenirById: Record<string, WikiSouvenir>;
  affixById: Record<string, WikiAffix>;
  bossById: Record<string, RunBoss>;
  npcById: Record<string, RunNpc>;
  getIcon: (category: string, id: string) => string | undefined;
  getHeroItemStat: (heroId: string, itemId: string) => HeroItemStatEntry | undefined;
}

const WikiDataContext = createContext<WikiDataContextValue | null>(null);

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${url}`);
  }
  return (await res.json()) as T;
}

export const WikiDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<WikiDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [
          heroes,
          items,
          souvenirs,
          affixes,
          runData,
          gameMode,
          blessingsTree,
          winrates,
          itemWinrates,
          iconsManifest,
        ] = await Promise.all([
          fetchJson<WikiDataset['heroes']>('/data/heroes.json'),
          fetchJson<WikiDataset['items']>('/data/items.json'),
          fetchJson<WikiDataset['souvenirs']>('/data/souvenirs.json'),
          fetchJson<WikiDataset['affixes']>('/data/affixes.json'),
          fetchJson<WikiDataset['runData']>('/data/run_data.json'),
          fetchJson<WikiDataset['gameMode']>('/data/game_mode.json'),
          fetchJson<WikiDataset['blessingsTree']>('/data/blessings_tree.json'),
          fetchJson<WikiDataset['winrates']>('/data/winrates.json'),
          fetchJson<WikiDataset['itemWinrates']>('/data/item_winrates.json'),
          fetchJson<WikiDataset['iconsManifest']>('/data/icons_manifest.json'),
        ]);

        if (!cancelled) {
          setData({
            heroes,
            items,
            souvenirs,
            affixes,
            runData,
            gameMode,
            blessingsTree,
            winrates,
            itemWinrates,
            iconsManifest,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<WikiDataContextValue>(() => {
    const heroById: Record<string, WikiHero> = {};
    const heroByShort: Record<string, WikiHero> = {};
    const itemById: Record<string, WikiItem> = {};
    const souvenirById: Record<string, WikiSouvenir> = {};
    const affixById: Record<string, WikiAffix> = {};
    const bossById: Record<string, RunBoss> = {};
    const npcById: Record<string, RunNpc> = {};
    const heroItemMap: Record<string, Record<string, HeroItemStatEntry>> = {};

    if (data) {
      for (const h of data.heroes) {
        heroById[h.id] = h;
        heroByShort[h.short_name] = h;
      }
      for (const it of data.items) {
        itemById[it.id] = it;
      }
      for (const s of data.souvenirs) {
        souvenirById[s.id] = s;
      }
      for (const a of data.affixes) {
        affixById[a.id] = a;
      }
      for (const b of data.runData.bosses) {
        bossById[b.id] = b;
      }
      for (const n of data.runData.npcs) {
        npcById[n.id] = n;
      }
      for (const [hid, hStats] of Object.entries(data.itemWinrates.heroes || {})) {
        const m: Record<string, HeroItemStatEntry> = {};
        for (const entry of hStats.item_stats || []) {
          m[entry.item_id] = entry;
        }
        heroItemMap[hid] = m;
      }
    }

    const getIcon = (category: string, id: string): string | undefined => {
      const rel = data?.iconsManifest?.[category]?.[id];
      if (!rel) return undefined;
      return `/${rel.replace(/^\/+/, '')}`;
    };

    const getHeroItemStat = (heroId: string, itemId: string): HeroItemStatEntry | undefined => {
      return heroItemMap[heroId]?.[itemId];
    };

    return {
      data,
      loading,
      error,
      heroById,
      heroByShort,
      itemById,
      souvenirById,
      affixById,
      bossById,
      npcById,
      getIcon,
      getHeroItemStat,
    };
  }, [data, loading, error]);

  return <WikiDataContext.Provider value={value}>{children}</WikiDataContext.Provider>;
};

export function useWikiData(): WikiDataContextValue {
  const ctx = useContext(WikiDataContext);
  if (!ctx) throw new Error('useWikiData must be used within WikiDataProvider');
  return ctx;
}
