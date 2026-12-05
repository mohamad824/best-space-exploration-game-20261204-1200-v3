// Experience and the three survival skills. Levels arrive from doing the
// game's verbs: scanning, harvesting, fighting, repairing, building.

export function xpForLevel(level) {
  return Math.round(90 * Math.pow(level, 1.35));
}

export function addXp(state, amount, hooks) {
  state.xp += amount;
  let needed = xpForLevel(state.level);
  while (state.xp >= needed) {
    state.xp -= needed;
    state.level++;
    state.skillPoints++;
    needed = xpForLevel(state.level);
    if (hooks) {
      hooks.banner(`LEVEL ${state.level}`, 'Skill point earned — press B to spend it', '#ffd76a');
      hooks.log(`Level ${state.level} reached. A skill point is ready in the shipyard.`, 'build');
      hooks.sfx('levelup');
    }
  }
}

export function spendSkill(state, name) {
  if (state.skillPoints <= 0) return false;
  if (!(name in state.skills)) return false;
  state.skillPoints--;
  state.skills[name]++;
  return true;
}
