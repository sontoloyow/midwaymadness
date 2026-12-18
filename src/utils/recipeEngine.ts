import type { ItemWinratesData, WikiHero, WikiItem } from '../types/wiki.ts';

export type SlotStatus = 'empty' | 'completed' | 'ready_to_craft' | 'in_progress' | 'planned';

export interface ResolvedRecipeNode {
  itemId: string;
  cost: number;
  recipeCost: number;
  ownedDirectly: boolean;
  coveredByAncestor: boolean;
  craftableNow: boolean;
  isBasic: boolean;
  totalCost: number;
  remainingCost: number;
  coveredValue: number;
  variantIndex: number;
  variantCount: number;
  children: ResolvedRecipeNode[];
}

export interface ResolvedSlot {
  slotIndex: number;
  itemId: string | null;
  tree: ResolvedRecipeNode | null;
  variantIndex: number;
  variantCount: number;
  totalCost: number;
  remainingCost: number;
  coveredValue: number;
  progressPct: number;
  status: SlotStatus;
  missingComponents: Record<string, number>;
  missingRecipeGold: number;
  missingSteps: { itemId: string; recipeCost: number }[];
}

export interface NeededSubItem {
  itemId: string;
  neededTotal: number;
  stillNeeded: number;
  ownedQty: number;
  isBasic: boolean;
  cost: number;
  usedBySlots: number[];
}

export interface CraftableAction {
  itemId: string;
  variantIndex: number;
  variantComponents: string[];
  recipeCost: number;
  isTargetSlot: boolean;
  isSubItemOfPlan: boolean;
  targetSlotIndices: number[];
  usedBySlots: number[];
}

export interface ShoppingListItem {
  itemId: string;
  qtyNeeded: number;
  unitCost: number;
  totalCost: number;
  forSlots: number[];
}

export interface LiveBuildSolution {
  slots: ResolvedSlot[];
  neededSubItems: NeededSubItem[];
  craftableNow: CraftableAction[];
  shoppingList: ShoppingListItem[];
  totalMissingRecipeGold: number;
  totalRemainingGold: number;
  totalPlannedGold: number;
  totalCoveredGold: number;
  overallProgressPct: number;
  unusedOwned: { itemId: string; qty: number }[];
  bagSlotCount: number;
  bagOverLimit: boolean;
}

export interface EndItemRecommendation {
  itemId: string;
  coveragePct: number;
  goldSaved: number;
  remainingCost: number;
  matchedSubItems: string[];
  unusedCoveragePct: number;
  inHeroPool: boolean;
  isAntique: boolean;
  heroWinrate?: number;
  heroPickrate?: number;
}

export interface ComputedBuildStats {
  hp: number;
  mana: number;
  str: number;
  agi: number;
  int: number;
  armor: number;
  damageMin: number;
  damageMax: number;
  moveSpeed: number;
  attackSpeedBonus: number;
  hpRegenBonus: number;
  manaRegenBonus: number;
  spellAmp: number;
  castRangeBonus: number;
  evasion: number;
  lifesteal: number;
  spellLifesteal: number;
}

export interface BuildPreset {
  id: string;
  labelId: string;
  labelEn: string;
  items: string[];
}

function cloneInventory(inv: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(inv)) {
    if (v > 0) out[k] = Math.floor(v);
  }
  return out;
}

function hasAllComponents(pool: Record<string, number>, components: string[]): boolean {
  const counts: Record<string, number> = {};
  for (const c of components) {
    counts[c] = (counts[c] || 0) + 1;
  }
  for (const [c, need] of Object.entries(counts)) {
    if ((pool[c] || 0) < need) return false;
  }
  return true;
}

function resolveNode(
  itemId: string,
  pool: Record<string, number>,
  itemById: Record<string, WikiItem>,
  visited: Set<string>,
  coveredByAncestor: boolean,
  preferredVariantIdx?: number
): ResolvedRecipeNode {
  const item = itemById[itemId];
  const baseCost = item?.cost ?? 0;
  const variants = item?.recipe?.variants ?? [];
  const recipeCost = item?.recipe?.recipe_cost ?? 0;

  if (coveredByAncestor) {
    if (variants.length === 0 || visited.has(itemId)) {
      return {
        itemId,
        cost: baseCost,
        recipeCost: 0,
        ownedDirectly: false,
        coveredByAncestor: true,
        craftableNow: false,
        isBasic: variants.length === 0,
        totalCost: baseCost,
        remainingCost: 0,
        coveredValue: baseCost,
        variantIndex: 0,
        variantCount: variants.length,
        children: [],
      };
    }
    const nextVisited = new Set(visited);
    nextVisited.add(itemId);
    const vIdx = preferredVariantIdx !== undefined && variants[preferredVariantIdx] ? preferredVariantIdx : 0;
    const children = variants[vIdx].map((cid) =>
      resolveNode(cid, pool, itemById, nextVisited, true)
    );
    return {
      itemId,
      cost: baseCost,
      recipeCost,
      ownedDirectly: false,
      coveredByAncestor: true,
      craftableNow: false,
      isBasic: false,
      totalCost: baseCost,
      remainingCost: 0,
      coveredValue: baseCost,
      variantIndex: vIdx,
      variantCount: variants.length,
      children,
    };
  }

  // Check if this item itself is owned in the remaining pool
  if ((pool[itemId] || 0) > 0) {
    pool[itemId] -= 1;
    if (pool[itemId] <= 0) delete pool[itemId];

    const nextVisited = new Set(visited);
    nextVisited.add(itemId);
    const vIdx = preferredVariantIdx !== undefined && variants[preferredVariantIdx] ? preferredVariantIdx : 0;
    const children =
      variants.length > 0 && !visited.has(itemId)
        ? variants[vIdx].map((cid) => resolveNode(cid, pool, itemById, nextVisited, true))
        : [];

    return {
      itemId,
      cost: baseCost,
      recipeCost,
      ownedDirectly: true,
      coveredByAncestor: false,
      craftableNow: false,
      isBasic: variants.length === 0,
      totalCost: baseCost,
      remainingCost: 0,
      coveredValue: baseCost,
      variantIndex: vIdx,
      variantCount: variants.length,
      children,
    };
  }

  // Leaf or cycle
  if (variants.length === 0 || visited.has(itemId)) {
    return {
      itemId,
      cost: baseCost,
      recipeCost: 0,
      ownedDirectly: false,
      coveredByAncestor: false,
      craftableNow: false,
      isBasic: true,
      totalCost: baseCost,
      remainingCost: baseCost,
      coveredValue: 0,
      variantIndex: 0,
      variantCount: 0,
      children: [],
    };
  }

  // Pick variant (manual override or best match against current pool)
  const nextVisited = new Set(visited);
  nextVisited.add(itemId);

  let chosenIdx = 0;
  if (preferredVariantIdx !== undefined && variants[preferredVariantIdx]) {
    chosenIdx = preferredVariantIdx;
  } else if (variants.length > 1) {
    let bestScore = -1;
    let bestRemaining = Number.POSITIVE_INFINITY;
    for (let i = 0; i < variants.length; i++) {
      const simPool = cloneInventory(pool);
      const simChildren = variants[i].map((cid) =>
        resolveNode(cid, simPool, itemById, nextVisited, false)
      );
      const simCovered = simChildren.reduce((acc, c) => acc + c.coveredValue, 0);
      const simRem = simChildren.reduce((acc, c) => acc + c.remainingCost, 0) + recipeCost;
      if (simCovered > bestScore || (simCovered === bestScore && simRem < bestRemaining)) {
        bestScore = simCovered;
        bestRemaining = simRem;
        chosenIdx = i;
      }
    }
  }

  const chosenComponents = variants[chosenIdx];
  const children = chosenComponents.map((cid) =>
    resolveNode(cid, pool, itemById, nextVisited, false)
  );

  const anyChildOwnedOrCovered = children.some((c) => c.coveredValue > 0);
  const rawRemaining = children.reduce((acc, c) => acc + c.remainingCost, 0) + recipeCost;
  const remainingCost = anyChildOwnedOrCovered
    ? Math.max(0, Math.min(baseCost, rawRemaining))
    : baseCost;
  const coveredValue = Math.max(0, baseCost - remainingCost);
  const craftableNow = children.every((c) => c.ownedDirectly);

  return {
    itemId,
    cost: baseCost,
    recipeCost,
    ownedDirectly: false,
    coveredByAncestor: false,
    craftableNow,
    isBasic: false,
    totalCost: baseCost,
    remainingCost,
    coveredValue,
    variantIndex: chosenIdx,
    variantCount: variants.length,
    children,
  };
}

function collectMissingFromTree(
  node: ResolvedRecipeNode,
  missingComponents: Record<string, number>,
  missingSteps: { itemId: string; recipeCost: number }[]
): number {
  if (node.ownedDirectly || node.coveredByAncestor) {
    return 0;
  }
  if (node.children.length === 0) {
    missingComponents[node.itemId] = (missingComponents[node.itemId] || 0) + 1;
    return 0;
  }
  let recipeSum = node.recipeCost;
  if (node.recipeCost > 0) {
    missingSteps.push({ itemId: node.itemId, recipeCost: node.recipeCost });
  }
  for (const ch of node.children) {
    recipeSum += collectMissingFromTree(ch, missingComponents, missingSteps);
  }
  return recipeSum;
}

export function solveLiveBuild(
  plannedSlots: (string | null)[],
  ownedInventory: Record<string, number>,
  itemById: Record<string, WikiItem>,
  preferredVariants: Record<number, number> = {}
): LiveBuildSolution {
  const normalizedSlots: (string | null)[] = Array.from({ length: 6 }, (_, i) => plannedSlots[i] ?? null);
  const rawOwned = cloneInventory(ownedInventory);
  const pool = cloneInventory(ownedInventory);

  const slots: ResolvedSlot[] = [];
  const subItemMap: Record<
    string,
    {
      neededTotal: number;
      stillNeeded: number;
      usedBySlots: Set<number>;
    }
  > = {};

  const shoppingAgg: Record<string, { qty: number; forSlots: Set<number> }> = {};
  let totalMissingRecipeGold = 0;
  let totalPlannedGold = 0;
  let totalRemainingGold = 0;

  const recordSubItems = (node: ResolvedRecipeNode, slotIndex: number, isRoot: boolean) => {
    if (!isRoot) {
      if (!subItemMap[node.itemId]) {
        subItemMap[node.itemId] = { neededTotal: 0, stillNeeded: 0, usedBySlots: new Set() };
      }
      subItemMap[node.itemId].neededTotal += 1;
      if (!node.ownedDirectly && !node.coveredByAncestor) {
        subItemMap[node.itemId].stillNeeded += 1;
      }
      subItemMap[node.itemId].usedBySlots.add(slotIndex);
    }
    for (const ch of node.children) {
      recordSubItems(ch, slotIndex, false);
    }
  };

  for (let i = 0; i < 6; i++) {
    const itemId = normalizedSlots[i];
    if (!itemId || !itemById[itemId]) {
      slots.push({
        slotIndex: i,
        itemId: null,
        tree: null,
        variantIndex: 0,
        variantCount: 0,
        totalCost: 0,
        remainingCost: 0,
        coveredValue: 0,
        progressPct: 0,
        status: 'empty',
        missingComponents: {},
        missingRecipeGold: 0,
        missingSteps: [],
      });
      continue;
    }

    const tree = resolveNode(itemId, pool, itemById, new Set(), false, preferredVariants[i]);
    recordSubItems(tree, i, true);

    const missingComponents: Record<string, number> = {};
    const missingSteps: { itemId: string; recipeCost: number }[] = [];
    const missingRecipeGold = collectMissingFromTree(tree, missingComponents, missingSteps);

    for (const [cid, qty] of Object.entries(missingComponents)) {
      if (!shoppingAgg[cid]) {
        shoppingAgg[cid] = { qty: 0, forSlots: new Set() };
      }
      shoppingAgg[cid].qty += qty;
      shoppingAgg[cid].forSlots.add(i);
    }

    totalMissingRecipeGold += missingRecipeGold;
    totalPlannedGold += tree.totalCost;
    totalRemainingGold += tree.remainingCost;

    const progressPct =
      tree.totalCost > 0
        ? Math.min(100, Math.round((tree.coveredValue / tree.totalCost) * 100))
        : tree.ownedDirectly
          ? 100
          : 0;

    let status: SlotStatus = 'planned';
    if (tree.ownedDirectly) {
      status = 'completed';
    } else if (tree.craftableNow) {
      status = 'ready_to_craft';
    } else if (tree.coveredValue > 0) {
      status = 'in_progress';
    }

    slots.push({
      slotIndex: i,
      itemId,
      tree,
      variantIndex: tree.variantIndex,
      variantCount: tree.variantCount,
      totalCost: tree.totalCost,
      remainingCost: tree.remainingCost,
      coveredValue: tree.coveredValue,
      progressPct,
      status,
      missingComponents,
      missingRecipeGold,
      missingSteps,
    });
  }

  // Needed sub-items sorted: basic first or intermediates, by used slots then cost
  const neededSubItems: NeededSubItem[] = Object.entries(subItemMap)
    .map(([itemId, info]) => {
      const it = itemById[itemId];
      const isBasic = !(it?.recipe?.variants && it.recipe.variants.length > 0);
      return {
        itemId,
        neededTotal: info.neededTotal,
        stillNeeded: info.stillNeeded,
        ownedQty: rawOwned[itemId] || 0,
        isBasic,
        cost: it?.cost ?? 0,
        usedBySlots: Array.from(info.usedBySlots).sort((a, b) => a - b),
      };
    })
    .sort((a, b) => {
      if (a.isBasic !== b.isBasic) return a.isBasic ? -1 : 1;
      return a.cost - b.cost;
    });

  // Craftable now across ALL items in itemById against rawOwned
  const targetSlotLookup: Record<string, number[]> = {};
  slots.forEach((s) => {
    if (s.itemId && s.status !== 'completed') {
      if (!targetSlotLookup[s.itemId]) targetSlotLookup[s.itemId] = [];
      targetSlotLookup[s.itemId].push(s.slotIndex);
    }
  });

  const craftableNow: CraftableAction[] = [];
  for (const it of Object.values(itemById)) {
    const variants = it.recipe?.variants;
    if (!variants || variants.length === 0) continue;
    for (let vIdx = 0; vIdx < variants.length; vIdx++) {
      const vComps = variants[vIdx];
      if (vComps.length > 0 && hasAllComponents(rawOwned, vComps)) {
        const targetSlotsForItem = targetSlotLookup[it.id] || [];
        const subInfo = subItemMap[it.id];
        const isSubItemOfPlan = Boolean(subInfo && subInfo.stillNeeded > 0);
        craftableNow.push({
          itemId: it.id,
          variantIndex: vIdx,
          variantComponents: vComps,
          recipeCost: it.recipe?.recipe_cost ?? 0,
          isTargetSlot: targetSlotsForItem.length > 0,
          isSubItemOfPlan,
          targetSlotIndices: targetSlotsForItem,
          usedBySlots: subInfo ? Array.from(subInfo.usedBySlots).sort((a, b) => a - b) : [],
        });
        break; // show once per craftable item
      }
    }
  }

  craftableNow.sort((a, b) => {
    if (a.isTargetSlot !== b.isTargetSlot) return a.isTargetSlot ? -1 : 1;
    if (a.isSubItemOfPlan !== b.isSubItemOfPlan) return a.isSubItemOfPlan ? -1 : 1;
    return (itemById[b.itemId]?.cost ?? 0) - (itemById[a.itemId]?.cost ?? 0);
  });

  const shoppingList: ShoppingListItem[] = Object.entries(shoppingAgg)
    .map(([itemId, info]) => {
      const unitCost = itemById[itemId]?.cost ?? 0;
      return {
        itemId,
        qtyNeeded: info.qty,
        unitCost,
        totalCost: unitCost * info.qty,
        forSlots: Array.from(info.forSlots).sort((a, b) => a - b),
      };
    })
    .sort((a, b) => a.unitCost - b.unitCost);

  const unusedOwned = Object.entries(pool)
    .filter(([, qty]) => qty > 0)
    .map(([itemId, qty]) => ({ itemId, qty }))
    .sort((a, b) => (itemById[b.itemId]?.cost ?? 0) - (itemById[a.itemId]?.cost ?? 0));

  const bagSlotCount = Object.values(rawOwned).reduce((acc, q) => acc + q, 0);
  const totalCoveredGold = Math.max(0, totalPlannedGold - totalRemainingGold);
  const overallProgressPct =
    totalPlannedGold > 0 ? Math.min(100, Math.round((totalCoveredGold / totalPlannedGold) * 100)) : 0;

  return {
    slots,
    neededSubItems,
    craftableNow,
    shoppingList,
    totalMissingRecipeGold,
    totalRemainingGold,
    totalPlannedGold,
    totalCoveredGold,
    overallProgressPct,
    unusedOwned,
    bagSlotCount,
    bagOverLimit: bagSlotCount > 6,
  };
}

export function craftItemInInventory(
  ownedInventory: Record<string, number>,
  targetItemId: string,
  variantComponents: string[]
): Record<string, number> {
  if (!hasAllComponents(ownedInventory, variantComponents)) {
    return ownedInventory;
  }
  const next = cloneInventory(ownedInventory);
  for (const comp of variantComponents) {
    next[comp] = (next[comp] || 0) - 1;
    if (next[comp] <= 0) delete next[comp];
  }
  next[targetItemId] = (next[targetItemId] || 0) + 1;
  return next;
}

function collectMatchedLabels(node: ResolvedRecipeNode, out: Set<string>) {
  if (node.ownedDirectly) {
    out.add(node.itemId);
    return;
  }
  for (const ch of node.children) {
    collectMatchedLabels(ch, out);
  }
}

export function recommendEndItems(
  ownedInventory: Record<string, number>,
  unusedOwned: { itemId: string; qty: number }[],
  plannedSlots: (string | null)[],
  hero: WikiHero | null,
  itemById: Record<string, WikiItem>,
  itemWinrates?: ItemWinratesData | null
): EndItemRecommendation[] {
  const ownedTotal = Object.values(ownedInventory).reduce((s, q) => s + q, 0);
  if (ownedTotal === 0) return [];

  const unusedMap: Record<string, number> = {};
  for (const u of unusedOwned) {
    unusedMap[u.itemId] = u.qty;
  }
  const hasUnused = unusedOwned.length > 0;

  const plannedCounts: Record<string, number> = {};
  for (const s of plannedSlots) {
    if (s) plannedCounts[s] = (plannedCounts[s] || 0) + 1;
  }

  const heroPoolSet = new Set<string>([
    ...(hero?.pools?.items ?? []),
    ...(hero?.pools?.antiques ?? []),
  ]);

  const heroStatsMap: Record<string, { winrate: number; pickrate: number }> = {};
  if (hero && itemWinrates?.heroes?.[hero.id]?.item_stats) {
    for (const st of itemWinrates.heroes[hero.id].item_stats) {
      heroStatsMap[st.item_id] = { winrate: st.winrate, pickrate: st.pickrate };
    }
  }

  const candidates: EndItemRecommendation[] = [];

  for (const it of Object.values(itemById)) {
    if (it.hidden_from_catalog) continue;
    if (it.category !== 'normal' && it.category !== 'antique') continue;
    if (it.shop_group === 'special' || it.shop_group === 'augments') continue;

    const hasRecipe = Boolean(it.recipe?.variants && it.recipe.variants.length > 0);
    if (!hasRecipe && it.cost < 1500) continue;

    // Evaluate against full ownedInventory
    const simPool = cloneInventory(ownedInventory);
    const tree = resolveNode(it.id, simPool, itemById, new Set(), false);
    if (tree.coveredValue <= 0) continue;

    // Skip if already owned directly AND already planned in slots
    if (tree.ownedDirectly && (plannedCounts[it.id] || 0) > 0) continue;

    // Also evaluate against unusedOwned if there are spare items
    let unusedCoveragePct = 0;
    if (hasUnused) {
      const simUnused = cloneInventory(unusedMap);
      const uTree = resolveNode(it.id, simUnused, itemById, new Set(), false);
      unusedCoveragePct =
        uTree.totalCost > 0 ? Math.min(100, Math.round((uTree.coveredValue / uTree.totalCost) * 100)) : 0;
    }

    const matched = new Set<string>();
    collectMatchedLabels(tree, matched);

    const coveragePct =
      tree.totalCost > 0 ? Math.min(100, Math.round((tree.coveredValue / tree.totalCost) * 100)) : 0;
    const heroStat = heroStatsMap[it.id];

    candidates.push({
      itemId: it.id,
      coveragePct,
      goldSaved: tree.coveredValue,
      remainingCost: tree.remainingCost,
      matchedSubItems: Array.from(matched),
      unusedCoveragePct,
      inHeroPool: hero ? heroPoolSet.has(it.id) : false,
      isAntique: it.category === 'antique',
      heroWinrate: heroStat?.winrate,
      heroPickrate: heroStat?.pickrate,
    });
  }

  candidates.sort((a, b) => {
    // Prioritize unused matches when user already planned some slots
    if (hasUnused && (a.unusedCoveragePct > 0) !== (b.unusedCoveragePct > 0)) {
      return a.unusedCoveragePct > 0 ? -1 : 1;
    }
    const covA = hasUnused && a.unusedCoveragePct > 0 ? a.unusedCoveragePct : a.coveragePct;
    const covB = hasUnused && b.unusedCoveragePct > 0 ? b.unusedCoveragePct : b.coveragePct;
    if (covB !== covA) return covB - covA;
    if (a.inHeroPool !== b.inHeroPool) return a.inHeroPool ? -1 : 1;
    return (b.heroWinrate ?? 0) - (a.heroWinrate ?? 0);
  });

  return candidates.slice(0, 12);
}

function numVal(v: string | number | { value?: string | number } | undefined): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') {
    const parsed = parseFloat(v.split(' ')[0]);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (v && typeof v === 'object' && v.value !== undefined) {
    return numVal(v.value);
  }
  return 0;
}

export function computeBuildStats(
  hero: WikiHero | null,
  itemIds: string[],
  itemById: Record<string, WikiItem>
): ComputedBuildStats {
  const base = hero?.base_stats;
  let str = base?.str ?? 0;
  let agi = base?.agi ?? 0;
  let int = base?.int ?? 0;
  let hp = base?.hp ?? 0;
  let mana = base?.mana ?? 0;
  let armor = base?.armor ?? 0;
  let dmgBonus = 0;
  let moveSpeed = base?.move_speed ?? 0;
  let attackSpeedBonus = 0;
  let hpRegenBonus = 0;
  let manaRegenBonus = 0;
  let spellAmp = 0;
  let castRangeBonus = 0;
  let evasion = 0;
  let lifesteal = 0;
  let spellLifesteal = 0;

  let bonusStr = 0;
  let bonusAgi = 0;
  let bonusInt = 0;
  let maxMoveSpeedBonus = 0;

  for (const id of itemIds) {
    const it = itemById[id];
    const v = it?.values;
    if (!v) continue;

    const allStats = numVal(v.bonus_all_stats);
    const s = numVal(v.bonus_strength) + allStats;
    const a = numVal(v.bonus_agility) + allStats;
    const i = numVal(v.bonus_intellect) + allStats;

    bonusStr += s;
    bonusAgi += a;
    bonusInt += i;

    hp += numVal(v.bonus_health);
    mana += numVal(v.bonus_mana);
    armor += numVal(v.bonus_armor);
    dmgBonus += numVal(v.bonus_damage);
    attackSpeedBonus += numVal(v.bonus_attack_speed);
    hpRegenBonus += numVal(v.bonus_health_regen);
    manaRegenBonus += numVal(v.bonus_mana_regen) + numVal(v.mana_regen);
    spellAmp += numVal(v.spell_amp);
    castRangeBonus += numVal(v.cast_range_bonus);
    evasion += numVal(v.bonus_evasion);
    lifesteal += numVal(v.lifesteal_percent);
    spellLifesteal += numVal(v.spell_lifesteal);

    const ms = numVal(v.bonus_movement_speed);
    if (ms > maxMoveSpeedBonus) maxMoveSpeedBonus = ms;
  }

  str += bonusStr;
  agi += bonusAgi;
  int += bonusInt;

  // Standard Dota 2 attribute conversions for delta preview
  hp += bonusStr * 22;
  mana += bonusInt * 12;
  armor += bonusAgi * 0.167;
  attackSpeedBonus += bonusAgi;

  let primaryAttrDmg = 0;
  if (hero?.primary_attribute === 'DOTA_ATTRIBUTE_STRENGTH') primaryAttrDmg = bonusStr;
  else if (hero?.primary_attribute === 'DOTA_ATTRIBUTE_AGILITY') primaryAttrDmg = bonusAgi;
  else if (hero?.primary_attribute === 'DOTA_ATTRIBUTE_INTELLECT') primaryAttrDmg = bonusInt;
  else if (hero?.primary_attribute === 'DOTA_ATTRIBUTE_ALL')
    primaryAttrDmg = Math.round((bonusStr + bonusAgi + bonusInt) * 0.45);

  const damageMin = Math.round((base?.damage_min ?? 0) + dmgBonus + primaryAttrDmg);
  const damageMax = Math.round((base?.damage_max ?? 0) + dmgBonus + primaryAttrDmg);

  return {
    hp: Math.round(hp),
    mana: Math.round(mana),
    str: Math.round(str),
    agi: Math.round(agi),
    int: Math.round(int),
    armor: Number(armor.toFixed(1)),
    damageMin,
    damageMax,
    moveSpeed: Math.round(moveSpeed + maxMoveSpeedBonus),
    attackSpeedBonus: Math.round(attackSpeedBonus),
    hpRegenBonus: Number(hpRegenBonus.toFixed(1)),
    manaRegenBonus: Number(manaRegenBonus.toFixed(1)),
    spellAmp: Math.round(spellAmp),
    castRangeBonus: Math.round(castRangeBonus),
    evasion: Math.round(evasion),
    lifesteal: Math.round(lifesteal),
    spellLifesteal: Math.round(spellLifesteal),
  };
}

const EXCLUDED_PRESET_ITEMS = new Set([
  'item_aghanims_shard',
  'item_ultimate_scepter',
  'item_ultimate_scepter_2',
]);

export function getMetaPresetsForHero(
  hero: WikiHero,
  itemById: Record<string, WikiItem>,
  itemWinrates?: ItemWinratesData | null
): BuildPreset[] {
  const hw = itemWinrates?.heroes?.[hero.id];
  if (!hw) return [];

  const isSlotCandidate = (id: string) => {
    const it = itemById[id];
    if (!it || it.hidden_from_catalog) return false;
    if (EXCLUDED_PRESET_ITEMS.has(id)) return false;
    if (it.category !== 'normal' && it.category !== 'antique') return false;
    if (it.shop_group === 'special' || it.shop_group === 'augments') return false;
    return it.cost >= 1200 || Boolean(it.recipe?.variants?.length);
  };

  const relicsByPick = (hw.top_relics || []).map((r) => r.item_id).filter(isSlotCandidate);
  const itemsByPick = (hw.item_stats || [])
    .slice()
    .sort((a, b) => b.pickrate - a.pickrate)
    .map((x) => x.item_id)
    .filter(isSlotCandidate);

  const itemsByWr = (hw.item_stats || [])
    .filter((x) => x.games >= 80 && isSlotCandidate(x.item_id))
    .slice()
    .sort((a, b) => b.winrate - a.winrate)
    .map((x) => x.item_id);

  const buildUnique = (primary: string[], fallback: string[]): string[] => {
    const out: string[] = [];
    for (const id of [...primary, ...fallback]) {
      if (!out.includes(id)) out.push(id);
      if (out.length === 6) break;
    }
    return out;
  };

  const popular = buildUnique([...relicsByPick.slice(0, 2), ...itemsByPick], itemsByWr);
  const highWr = buildUnique(itemsByWr, [...relicsByPick, ...itemsByPick]);
  const antiqueHeavy = buildUnique([...relicsByPick.slice(0, 3), ...itemsByWr], itemsByPick);

  return [
    {
      id: 'popular',
      labelId: 'Meta Populer',
      labelEn: 'Popular Meta',
      items: popular,
    },
    {
      id: 'winrate',
      labelId: 'Winrate Tertinggi',
      labelEn: 'Highest Winrate',
      items: highWr,
    },
    {
      id: 'antiques',
      labelId: 'Fokus Antique',
      labelEn: 'Antique Powerhouse',
      items: antiqueHeavy,
    },
  ].filter((p) => p.items.length > 0);
}
