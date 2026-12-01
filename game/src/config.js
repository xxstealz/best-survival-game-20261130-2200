// Emberfall Isle — every tunable number lives here so Phase 2 can add jobs,
// recipes and creatures by editing data, not the engine.
export const CFG = {
  WORLD_W: 2400,
  WORLD_H: 1800,
  TILE: 48,
  VIEW_W: 1280,
  VIEW_H: 720,
  STEP: 1 / 60,
  // One full day is 180 s: day 0.00-0.60, dusk 0.60-0.70, night 0.70-0.95, dawn 0.95-1.00.
  DAY_SECONDS: 180,
  PLAYER_SPEED: 215,
  PLAYER_RADIUS: 16,
  GATHER_RANGE: 96,
  // Stat drains per second.
  DRAIN: {
    hunger: 0.32,
    thirst: 0.46,
    warmthDay: -0.6, // negative = regains in daylight
    warmthNight: 1.15,
    warmthRain: 0.55,
    warmthStorm: 0.8,
    healthStarving: 1.6,
    healthRegen: 0.9,
  },
  WOLF: {
    speed: 132,
    radius: 15,
    damage: 12,
    attackCooldown: 1.2,
    hp: 3,
    spawnNight: 2,
    fearFireRadius: 170,
  },
  // Node hit points and yields: [hits, yield].
  NODES: {
    tree: { hp: 3, yield: { wood: 3 } },
    rock: { hp: 4, yield: { stone: 3 } },
    bush: { hp: 1, yield: { berry: 4 }, regrowDay: 1 },
    spring: { hp: Infinity, yield: { water: 1 } },
    grass: { hp: 1, yield: { fiber: 2 } },
    fruittree: { hp: 3, yield: { apple: 3 }, regrowDay: 1 },
    cave: { hp: 6, yield: { stone: 4 } },
    wreck: { hp: 2, yield: { salvage: 2, wood: 3 } },
  },
  CHOP_SECONDS: 0.9, // per hit without an axe
  AXE_CHOP_SECONDS: 0.45,
  IRON_AXE_CHOP_SECONDS: 0.22,
  WATER_SECONDS: 0.6,
  INVENTORY_MAX: 99,
  // Food and drink values.
  EAT_BERRY: 12,
  EAT_APPLE: 15,
  EAT_MEAT: 25,
  EAT_COOKED: 45,
  EAT_FISH: 20,
  DRINK_WATER: 30,
  BANDAGE_HEAL: 40,
  // Warmth radius of a lit campfire and a shelter.
  FIRE_WARM_RADIUS: 220,
  SHELTER_WARM_RADIUS: 150,
  TORCH_LIGHT: 150,
  BIG_TORCH_LIGHT: 260,
  PLAYER_LIGHT: 90,
};

// Recipes are data: Phase 2 adds more by appending rows, never by touching craft.js.
export const RECIPES = [
  {
    id: 'axe', key: '3', name: 'Stone Axe', kind: 'tool',
    needs: { wood: 2, stone: 2 },
    desc: 'Chops twice as fast. Press 3 to craft.',
  },
  {
    id: 'torch', key: '6', name: 'Torch', kind: 'tool',
    needs: { wood: 1, fiber: 1 },
    desc: 'Light for the night, a little warmth. Press 6 to craft.',
  },
  {
    id: 'spear', key: '4', name: 'Spear', kind: 'tool',
    needs: { wood: 2, stone: 1 },
    desc: 'Fight the wolves. Space to thrust. Press 4 to craft.',
  },
  {
    id: 'campfire', key: '1', name: 'Campfire', kind: 'structure',
    needs: { wood: 5, stone: 3 },
    desc: 'Warmth, light, and a flame to carry. Press 1 to build.',
  },
  {
    id: 'shelter', key: '2', name: 'Shelter', kind: 'structure',
    needs: { wood: 8, fiber: 4 },
    desc: 'A roof against the cold night. Press 2 to build.',
  },
  {
    id: 'signal', key: '5', name: 'Signal Fire', kind: 'structure',
    needs: { wood: 10, fiber: 5 },
    requiresCampfire: true,
    desc: 'Light it near a campfire to call rescue. Press 5 to build.',
  },
];

// Jobs are data too: id, name, hint, the day cutoffs for 3 / 2 stars, and a
// trigger the engine evaluates — structure built, tool owned, a counter
// reached, or the signal lit on a given day.
export const JOBS = [
  {
    id: 'flame', name: 'First Flame', key: 'campfire',
    hint: 'Build a campfire (1) — 5 wood, 3 stone',
    starDays: [1, 2],
    trigger: { type: 'structure', kind: 'campfire' },
  },
  {
    id: 'roof', name: 'A Roof Overhead', key: 'shelter',
    hint: 'Build a shelter (2) — 8 wood, 4 fibre',
    starDays: [1, 2],
    trigger: { type: 'structure', kind: 'shelter' },
  },
  {
    id: 'signal', name: 'Signal the Sky', key: 'signal',
    hint: 'Build a signal fire (5), press E beside it to light it',
    starDays: [2, 3],
    trigger: { type: 'structureLit', kind: 'signal' },
  },
  {
    id: 'axe', name: 'First Axe', key: 'axe',
    hint: 'Craft a stone axe (3) — 2 wood, 2 stone',
    starDays: [1, 2],
    trigger: { type: 'tool', id: 'axe' },
  },
  {
    id: 'torch', name: 'Torchbearer', key: 'torch',
    hint: 'Craft a torch (6) — 1 wood, 1 fibre',
    starDays: [1, 2],
    trigger: { type: 'tool', id: 'torch' },
  },
  {
    id: 'spear', name: 'Spearman', key: 'spear',
    hint: 'Craft a spear (4) — 2 wood, 1 stone',
    starDays: [1, 2],
    trigger: { type: 'tool', id: 'spear' },
  },
  {
    id: 'wolfkill', name: 'Wolf Hunter', key: 'wolves',
    hint: 'Kill a wolf with the spear — they hunt at night',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'wolvesKilled', atLeast: 1 },
  },
  {
    id: 'cook', name: 'Full Belly', key: 'cook',
    hint: 'Cook a meat at a campfire (C) — wolves carry it',
    starDays: [1, 2],
    trigger: { type: 'counter', key: 'meatCooked', atLeast: 1 },
  },
  {
    id: 'rain', name: 'Rain Shelter', key: 'rain',
    hint: 'Wait out 10 seconds of rain under a shelter roof',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'rainShelterSec', atLeast: 10 },
  },
  {
    id: 'wood50', name: 'Deep Woods', key: 'wood',
    hint: 'Gather 50 wood in total',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'wood', atLeast: 50 },
  },
  {
    id: 'stone20', name: 'Stone Age', key: 'stone',
    hint: 'Gather 20 stone in total',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'stone', atLeast: 20 },
  },
  {
    id: 'night2', name: 'Night Owl', key: 'nights',
    hint: 'Survive 2 nights on the island',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'nights', atLeast: 2 },
  },
  {
    id: 'fish', name: 'Fisherman', key: 'fish',
    hint: 'Catch a fish at a spring (hold G, spear in hand)',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'fishCaught', atLeast: 1 },
  },
  {
    id: 'signalfast', name: 'Signal Master', key: 'signalfast',
    hint: 'Light the signal fire on day 1',
    starDays: [1, 1],
    trigger: { type: 'signalDay', maxDay: 1 },
  },
  {
    id: 'night3', name: 'Three Nights', key: 'nights3',
    hint: 'Survive 3 nights on the island',
    starDays: [3, 4],
    trigger: { type: 'counter', key: 'nights', atLeast: 3 },
  },
  {
    id: 'herb', name: 'Herbalist', key: 'herb',
    hint: 'Eat 5 berries (Q)',
    starDays: [2, 3],
    trigger: { type: 'counter', key: 'berriesEaten', atLeast: 5 },
  },
];

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berries', water: 'Water',
  fiber: 'Fibre', meat: 'Meat', fish: 'Fish', cooked: 'Cooked',
  apple: 'Apple', salvage: 'Salvage',
};

export const ITEM_COLORS = {
  wood: '#b07a3f', stone: '#9aa3ad', berry: '#d94f6a', water: '#4fb3e8',
  fiber: '#c9d66b', meat: '#e08a5a', fish: '#7fd4c1', cooked: '#f2c14e',
  apple: '#ff5a5a', salvage: '#c9a86a',
};
