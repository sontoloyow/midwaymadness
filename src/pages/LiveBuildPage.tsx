import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { useLiveBuild } from '../context/LiveBuildContext';
import { solveLiveBuild } from '../utils/recipeEngine';
import { HeroSelectorPanel } from '../components/livebuild/HeroSelectorPanel';
import { TargetSlotsGrid } from '../components/livebuild/TargetSlotsGrid';
import { OwnedSubItemsPanel } from '../components/livebuild/OwnedSubItemsPanel';
import { LiveAssistPanels } from '../components/livebuild/LiveAssistPanels';
import { ItemPickerModal } from '../components/livebuild/ItemPickerModal';

export const LiveBuildPage: React.FC = () => {
  const { heroByShort, heroById, itemById } = useWikiData();
  const { t } = useI18n();
  const {
    heroId,
    setHeroId,
    plannedSlots,
    setSlotItem,
    addItemToNextSlot,
    ownedInventory,
    addOwnedItem,
    preferredVariants,
  } = useLiveBuild();

  const [searchParams, setSearchParams] = useSearchParams();
  const [pickerState, setPickerState] = useState<{
    open: boolean;
    mode: 'slot' | 'owned';
    slotIndex?: number;
  }>({ open: false, mode: 'slot' });

  // Handle deep-links: ?hero=crystal-maiden&addItem=item_dc_khanda&items=a,b,c
  useEffect(() => {
    const heroParam = searchParams.get('hero');
    const addItemParam = searchParams.get('addItem');
    const itemsParam = searchParams.get('items');
    let changed = false;

    if (heroParam) {
      const h = heroByShort[heroParam] || heroById[heroParam];
      if (h) {
        setHeroId(h.id);
        changed = true;
      }
    }
    if (addItemParam && itemById[addItemParam]) {
      addItemToNextSlot(addItemParam);
      changed = true;
    }
    if (itemsParam) {
      const parts = itemsParam.split(',').filter((id) => Boolean(itemById[id]));
      parts.slice(0, 6).forEach((id, idx) => setSlotItem(idx, id));
      changed = true;
    }
    if (changed) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, heroByShort, heroById, itemById, setHeroId, addItemToNextSlot, setSlotItem, setSearchParams]);

  const solution = useMemo(
    () => solveLiveBuild(plannedSlots, ownedInventory, itemById, preferredVariants),
    [plannedSlots, ownedInventory, itemById, preferredVariants]
  );

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Zap size={24} color="var(--gold-bright)" />
          <span>Live Build Tracker</span>
          <span className="badge badge-gold">Midway of Madness</span>
        </h1>
        <p className="page-subtitle">
          {t(
            'Pilih hero, rencanakan 6 slot end item, lalu tandai sub-item yang sudah kamu punya. Dapatkan kalkulasi sisa gold, tombol 1-klik craft, dan rekomendasi end item otomatis!',
            'Pick your hero, plan your 6 target end items, and track owned sub-items for live remaining gold, 1-click crafting, and reverse end-item recommendations.'
          )}
        </p>
      </div>

      <HeroSelectorPanel />

      <TargetSlotsGrid
        solution={solution}
        onOpenPickerForSlot={(slotIndex) =>
          setPickerState({ open: true, mode: 'slot', slotIndex })
        }
      />

      <OwnedSubItemsPanel
        solution={solution}
        onOpenAddOwnedModal={() => setPickerState({ open: true, mode: 'owned' })}
      />

      <LiveAssistPanels solution={solution} />

      <ItemPickerModal
        open={pickerState.open}
        mode={pickerState.mode}
        slotIndex={pickerState.slotIndex}
        heroId={heroId}
        onClose={() => setPickerState((p) => ({ ...p, open: false }))}
        onSelect={(itemId) => {
          if (pickerState.mode === 'slot' && pickerState.slotIndex !== undefined) {
            setSlotItem(pickerState.slotIndex, itemId);
          } else {
            addOwnedItem(itemId, 1);
          }
        }}
      />
    </div>
  );
};
