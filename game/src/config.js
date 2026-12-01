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
  },
  CHOP_SECONDS: 0.9, // per hit without an axe
  AXE_CHOP_SECONDS: 0.45,
  WATER_SECONDS: 0.6,
  INVENTORY_MAX: 99,
  // Food and drink values.
  EAT_BERRY: 12,
  EAT_MEAT: 25,
  DRINK_WATER: 30,
  // Warmth radius of a lit campfire and a shelter.
  FIRE_WARM_RADIUS: 220,
  SHELTER_WARM_RADIUS: 150,
  TORCH_LIGHT: 150,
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

// Jobs are data too: id, name, hint, and the day cutoffs for 3 / 2 stars.
export const JOBS = [
  {
    id: 'flame', name: 'First Flame', key: 'campfire',
    hint: 'Build a campfire (1) — 5 wood, 3 stone',
    starDays: [1, 2],
  },
  {
    id: 'roof', name: 'A Roof Overhead', key: 'shelter',
    hint: 'Build a shelter (2) — 8 wood, 4 fibre',
    starDays: [1, 2],
  },
  {
    id: 'signal', name: 'Signal the Sky', key: 'signal',
    hint: 'Build a signal fire (5), light it at your campfire',
    starDays: [2, 3],
  },
];

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berries', water: 'Water',
  fiber: 'Fibre', meat: 'Meat',
};

export const ITEM_COLORS = {
  wood: '#b07a3f', stone: '#9aa3ad', berry: '#d94f6a', water: '#4fb3e8',
  fiber: '#c9d66b', meat: '#e08a5a',
};
