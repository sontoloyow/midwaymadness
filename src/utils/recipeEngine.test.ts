import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { WikiHero, WikiItem } from '../types/wiki.ts';
import {
  computeBuildStats,
  craftItemInInventory,
  recommendEndItems,
  solveLiveBuild,
} from './recipeEngine.ts';

const itemsRaw = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/data/items.json'), 'utf8')
) as WikiItem[];
const heroesRaw = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/data/heroes.json'), 'utf8')
) as WikiHero[];

const itemById: Record<string, WikiItem> = {};
for (const it of itemsRaw) itemById[it.id] = it;

const heroById: Record<string, WikiHero> = {};
for (const h of heroesRaw) heroById[h.id] = h;

test('resolves deep 3-level antique recipe (Khanda) and updates progress & remaining gold', () => {
  // Khanda = Phylactery (Pers + Diadem + 200) + Crystalys (Claymore + Blades of Attack + 200)
  const slots = ['item_dc_khanda', null, null, null, null, null];
  const emptySol = solveLiveBuild(slots, {}, itemById);
  assert.equal(emptySol.slots[0].status, 'planned');
  assert.equal(emptySol.slots[0].remainingCost, itemById['item_dc_khanda'].cost);
  assert.equal(emptySol.slots[0].progressPct, 0);

  // Own Phylactery + Claymore
  const owned = { item_phylactery: 1, item_claymore: 1 };
  const sol = solveLiveBuild(slots, owned, itemById);
  const s0 = sol.slots[0];
  assert.equal(s0.status, 'in_progress');
  assert.ok(s0.coveredValue > 0);
  assert.ok(s0.remainingCost < s0.totalCost);
  assert.equal(s0.missingComponents['item_blades_of_attack'], 1);
  // Pers & Diadem should have stillNeeded === 0 since Phylactery is already owned
  const pers = sol.neededSubItems.find((x) => x.itemId === 'item_pers');
  assert.ok(pers);
  assert.equal(pers.stillNeeded, 0);
});

test('handles duplicate component requirements properly (Desolator 2x Mithril Hammer, Vambrace 2x Bracer)', () => {
  const slots = ['item_desolator', null, null, null, null, null];
  const oneHammer = solveLiveBuild(slots, { item_mithril_hammer: 1 }, itemById);
  assert.equal(oneHammer.slots[0].missingComponents['item_mithril_hammer'], 1);
  assert.equal(oneHammer.slots[0].missingComponents['item_blight_stone'], 1);

  const readyToCraft = solveLiveBuild(
    slots,
    { item_mithril_hammer: 2, item_blight_stone: 1 },
    itemById
  );
  assert.equal(readyToCraft.slots[0].status, 'ready_to_craft');
  assert.ok(readyToCraft.craftableNow.some((c) => c.itemId === 'item_desolator'));

  // Vambrace requires 2x Bracer (or Null or Wraith) + 990 recipe
  const vambracePartial = solveLiveBuild(
    ['item_dc_vambrace', null, null, null, null, null],
    { item_bracer: 1 },
    itemById
  );
  const bracerNeed = vambracePartial.neededSubItems.find((s) => s.itemId === 'item_bracer');
  assert.ok(bracerNeed);
  assert.equal(bracerNeed.neededTotal, 2);
  assert.equal(bracerNeed.stillNeeded, 1);
  assert.equal(vambracePartial.slots[0].missingComponents['item_circlet'], 1);
  assert.equal(vambracePartial.slots[0].missingComponents['item_gauntlets'], 1);
});

test('auto-selects best recipe variant for Trident and Power Treads', () => {
  const tridentSol = solveLiveBuild(
    ['item_dc_trident', null, null, null, null, null],
    { item_sange_and_yasha: 1 },
    itemById
  );
  // Variant 2 of Trident is ['item_sange_and_yasha', 'item_kaya']
  const s0 = tridentSol.slots[0];
  assert.equal(s0.variantIndex, 2);
  assert.equal(s0.missingComponents['item_sange'], undefined);
  assert.ok(s0.tree?.children.some((c) => c.itemId === 'item_sange_and_yasha' && c.ownedDirectly));

  const treadsSol = solveLiveBuild(
    ['item_power_treads', null, null, null, null, null],
    { item_robe: 1 },
    itemById
  );
  assert.equal(treadsSol.slots[0].variantIndex, 1);
  assert.equal(treadsSol.slots[0].missingComponents['item_belt_of_strength'], undefined);
});

test('does not double-count shared sub-items across multiple planned slots', () => {
  // Both Khanda (via Crystalys) and Daedalus (via Crystalys) need Claymore
  const slots = ['item_dc_khanda', 'item_greater_crit', null, null, null, null];
  const sol = solveLiveBuild(slots, { item_claymore: 1 }, itemById);
  assert.equal(sol.slots[0].missingComponents['item_claymore'] ?? 0, 0);
  assert.equal(sol.slots[1].missingComponents['item_claymore'], 1);
  assert.equal(sol.unusedOwned.length, 0);
});

test('craftItemInInventory consumes exact components and adds crafted item', () => {
  const inv = { item_claymore: 1, item_blades_of_attack: 1, item_phylactery: 1 };
  const next = craftItemInInventory(inv, 'item_lesser_crit', ['item_claymore', 'item_blades_of_attack']);
  assert.equal(next['item_claymore'], undefined);
  assert.equal(next['item_blades_of_attack'], undefined);
  assert.equal(next['item_lesser_crit'], 1);
  assert.equal(next['item_phylactery'], 1);
});

test('recommendEndItems discovers Minotaur Horn from owned Sange + Wind Lace', () => {
  const cm = heroById['npc_dota_hero_crystal_maiden'];
  const recs = recommendEndItems(
    { item_sange: 1, item_wind_lace: 1 },
    [
      { itemId: 'item_sange', qty: 1 },
      { itemId: 'item_wind_lace', qty: 1 },
    ],
    [null, null, null, null, null, null],
    cm,
    itemById
  );
  const minotaur = recs.find((r) => r.itemId === 'item_dc_minotaur_horn');
  assert.ok(minotaur);
  assert.ok(minotaur.coveragePct > 50);
  assert.ok(minotaur.matchedSubItems.includes('item_sange'));
  assert.ok(minotaur.matchedSubItems.includes('item_wind_lace'));
});

test('computeBuildStats sums hero base stats with item bonuses', () => {
  const axe = heroById['npc_dota_hero_axe'];
  const baseOnly = computeBuildStats(axe, [], itemById);
  const withBracer = computeBuildStats(axe, ['item_bracer'], itemById);
  assert.ok(withBracer.str > baseOnly.str);
  assert.ok(withBracer.hp > baseOnly.hp);
});
