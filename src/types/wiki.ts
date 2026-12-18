export interface HeroBaseStats {
  hp: number;
  mana: number;
  armor: number;
  damage_min: number;
  damage_max: number;
  move_speed: number;
  attack_range: number;
  is_ranged: boolean;
  str: number;
  str_gain: number;
  agi: number;
  agi_gain: number;
  int: number;
  int_gain: number;
}

export interface HeroAbility {
  id: string;
  name_en: string;
  description_en?: string | null;
  description_html_en?: string | null;
  description_html?: string | null;
  scepter_html_en?: string | null;
  scepter_html?: string | null;
  shard_html_en?: string | null;
  shard_html?: string | null;
  behavior?: string | null;
  damage_type?: string | null;
  cooldown?: string | number | number[] | null;
  mana_cost?: string | number | number[] | null;
  cast_range?: string | number | number[] | null;
  slot?: number;
  is_innate?: boolean;
  is_talent?: boolean;
  is_dc_override?: boolean;
  values?: Record<string, string | number | { value?: string | number }>;
}

export interface WikiHero {
  id: string;
  short_name: string;
  name_en: string;
  search_aliases?: string[];
  primary_attribute:
    | 'DOTA_ATTRIBUTE_STRENGTH'
    | 'DOTA_ATTRIBUTE_AGILITY'
    | 'DOTA_ATTRIBUTE_INTELLECT'
    | 'DOTA_ATTRIBUTE_ALL'
    | string;
  base_stats: HeroBaseStats;
  is_starter: boolean;
  unlock_cost_cogs: number;
  requires_chapter_2: boolean;
  pools: {
    items: string[];
    antiques: string[];
    souvenirs: string[];
    flex_souvenirs?: string[];
  };
  affix_ids?: string[];
  abilities: HeroAbility[];
}

export interface ItemRecipe {
  recipe_id?: string | null;
  recipe_cost: number;
  variants: string[][];
  is_custom_recipe?: boolean;
}

export interface WikiItem {
  id: string;
  category: 'normal' | 'antique' | 'special' | string;
  shop_group: string;
  name_en: string;
  search_aliases?: string[];
  description_en?: string | null;
  lore_en?: string | null;
  note_en?: string | null;
  cost: number;
  recipe?: ItemRecipe | null;
  used_in: string[];
  behavior?: string | null;
  cooldown?: string | number | number[] | null;
  mana_cost?: string | number | number[] | null;
  damage_type?: string | null;
  texture?: string | null;
  values?: Record<string, string | number | { value?: string | number }>;
  stat_labels_en?: Record<string, string>;
  stat_pct_keys?: string[];
  description_stat_keys?: string[];
  hidden_from_catalog?: boolean;
  in_limited_offer?: boolean;
  heroes?: string[];
  sockets?: number;
}

export interface WikiSouvenir {
  id: string;
  name_en: string;
  description_en?: string | null;
  lore_en?: string | null;
  cost?: number;
  in_pool?: boolean;
  heroes_core?: string[];
  heroes_flex?: string[];
  affix_ids?: string[];
  cooldown?: string | number | null;
  mana_cost?: string | number | null;
  values?: Record<string, string | number | { value?: string | number }>;
  stats?: Record<string, unknown>;
  texture?: string | null;
}

export interface WikiAffix {
  id: string;
  name_en?: string | null;
  description_en?: string | null;
  pool?: string | null;
  source?: string | null;
  eldritch_modifier?: string | null;
  drop_disabled?: boolean;
  gold_costs?: number[] | null;
  target_hero?: string | null;
  target_id?: string | null;
  target_name_en?: string | null;
  npc_id?: string | null;
  stats?: Record<string, unknown>;
}

export interface RunRound {
  round_index: number;
  kind: string;
  name_en: string;
  duration_sec?: number | null;
  duration_range?: number[] | null;
  gold_pool?: number | null;
  xp_pool?: number | null;
  first_place_gold?: number | null;
  chicken_gold?: number | null;
  has_shop?: boolean;
  has_shrine?: boolean;
  shop_min_cost?: number | null;
  shop_max_cost?: number | null;
  max_affix_level?: number | null;
  boss_ids?: string[];
  npc_ids?: string[];
  captains?: string[];
  regular_enemies?: string[];
  encounters?: unknown[];
  sideshows_en?: string[];
}

export interface RunBoss {
  id: string;
  unit_id?: string;
  icon?: string;
  name_en: string;
  role?: string;
  stage_label_en?: string;
  round_indices?: number[];
  mechanics_en?: string[] | string | null;
  abilities?: Array<{
    id?: string;
    name_en?: string;
    description_en?: string;
    cooldown?: number | string;
  }>;
  stats?: Record<string, unknown>;
  achievement_ids?: string[];
  elite_modifiers?: string[];
}

export interface RunNpc {
  id: string;
  kind?: string;
  name_en: string;
  summary_en?: string | null;
  spawn_rule_en?: string | null;
  round_indices?: number[];
  granted_item_ids?: string[];
  granted_affix_ids?: string[];
  options?: Array<{
    name_en?: string;
    description_en?: string;
    cost?: number;
  }>;
}

export interface RunData {
  rounds: RunRound[];
  bosses: RunBoss[];
  npcs: RunNpc[];
  elite_modifiers: Array<{
    id: string;
    name_en: string;
    effect_en: string;
  }>;
  achievements: Array<{
    id: string;
    name_en?: string;
    description_en: string;
  }>;
}

export interface GameModeData {
  name_en: string;
  difficulties: Array<{
    ascension_level: number;
    display_level: number;
    name_en: string;
    description_en: string;
    enemy_bonus_damage_pct: number;
    enemy_bonus_health_pct: number;
    life_price: number;
    eldritch_augments_enabled: boolean;
  }>;
  item_rarities: Array<{
    id: string;
    rarity_id: number;
    name_en: string;
    min_affix_level: number;
    max_affix_level: number;
    roll_weight: number;
  }>;
  eldritch_modifiers: Array<{
    id: string;
    modifier_id: number;
    description_en: string;
  }>;
  cogs_rewards?: unknown;
  shop_summary: {
    base_legendary_affix_chance: number;
    escalating_legendary_affix_chance: number;
    rare_affix_chance: number;
    uncommon_affix_chance: number;
    reroll_starting_cost: number;
    reroll_escalating_cost: number;
    life_price: number;
    life_price_per_ascension: number;
    life_max_price: number;
    starting_respawns: number;
    default_affix_gold_costs: number[];
  };
}

export interface BlessingsTreeData {
  max_points: number;
  level_base_cost_cogs: number;
  level_cost_per_level_cogs: number;
  party_bonus_pct_per_member: number;
  hero_unlocks?: unknown;
  blessing_types?: Record<string, unknown>;
  nodes: Array<{
    key: string;
    node_id: number;
    blessing_type: string;
    name_en: string;
    description_en: string;
    cost: number;
    value: number;
    is_start_node?: boolean;
    category_en?: string;
  }>;
}

export interface HeroWinrateEntry {
  hero_id: string;
  games: number;
  wins: number;
  winrate: number;
  delta: number;
  pickrate: number;
  avg_win_duration?: number;
  high_rank_games?: number;
  high_rank_winrate?: number | null;
  synergies?: Array<{
    partner: string;
    games: number;
    wins: number;
    winrate: number;
    synergy_delta: number;
  }>;
}

export interface CompEntry {
  heroes: string[];
  games: number;
  wins: number;
  winrate: number;
  delta: number;
  avg_win_duration?: number;
}

export interface WinratesData {
  source?: string;
  fetched_at?: string;
  total_runs: number;
  total_wins: number;
  baseline_winrate: number;
  avg_win_duration?: number;
  heroes: Record<string, HeroWinrateEntry>;
  top_comps: CompEntry[];
  popular_comps: CompEntry[];
}

export interface ItemWinrateGlobal {
  item_id: string;
  games: number;
  wins: number;
  winrate: number;
  delta: number;
  pickrate: number;
  top_heroes?: Array<{
    hero_id: string;
    games: number;
    wins: number;
    winrate: number;
    pickrate: number;
  }>;
}

export interface HeroItemStatEntry {
  item_id: string;
  games: number;
  wins: number;
  winrate: number;
  pickrate: number;
}

export interface HeroItemWinrates {
  hero_id: string;
  sample_builds: number;
  sample_winrate: number;
  shard?: { games: number; pickrate: number; winrate: number };
  scepter?: { games: number; pickrate: number; winrate: number };
  top_relics: HeroItemStatEntry[];
  top_items: HeroItemStatEntry[];
  item_stats: HeroItemStatEntry[];
}

export interface ItemWinratesData {
  fetched_at?: string;
  sample_matches: number;
  sample_builds: number;
  baseline_winrate: number;
  items: Record<string, ItemWinrateGlobal>;
  heroes: Record<string, HeroItemWinrates>;
}

export type IconsManifest = Record<string, Record<string, string>>;

export interface WikiDataset {
  heroes: WikiHero[];
  items: WikiItem[];
  souvenirs: WikiSouvenir[];
  affixes: WikiAffix[];
  runData: RunData;
  gameMode: GameModeData;
  blessingsTree: BlessingsTreeData;
  winrates: WinratesData;
  itemWinrates: ItemWinratesData;
  iconsManifest: IconsManifest;
}
