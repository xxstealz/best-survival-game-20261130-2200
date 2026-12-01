// The tutorial: one hint at a time, only while it is still new. Each
// step retires the moment the survivor does the thing, so veterans never
// see it again — the title screen keeps the full control list instead.
export function tutorialHint(state) {
  const p = state.player;
  const t = state.tut;
  if (!t.gathered) return 'First: hold E near a tree to chop wood';
  if (!t.crafted) return 'Got wood? Press 1 to build a campfire (5 wood, 3 stone)';
  if (!t.ate && p.inv.berry > 0) return 'Hungry? Press Q to eat berries';
  if (!t.drank && p.inv.water > 0) return 'Thirsty? Press T to drink water';
  if (!t.cooked && p.inv.meat > 0) return 'Meat cooks by a campfire — press C';
  if (!t.fished && p.tools.spear) return 'Fish at a spring — hold G by the blue water';
  if (!t.shopped && (p.inv.salvage || 0) >= 3) return 'Salvage buys gear — press H for the shop';
  return null;
}
