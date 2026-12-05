// Buildable upgrades: five tier-II modules, the Star Drive, and the
// Extraction Beacon that wins the game. Costs are the reason to explore.

export const MODULES = [
  { id: 'engine2', name: 'Engine II', desc: 'Jump fuel −35%, stronger thrust', requires: 'engine', requiresLabel: 'Engine repaired', cost: { alloy: 5, fuelCrystal: 3, tech: 1 } },
  { id: 'shield2', name: 'Shield II', desc: 'Shield 60 → 125, faster regeneration', requires: 'shields', requiresLabel: 'Shields repaired', cost: { alloy: 4, tech: 3 } },
  { id: 'weapon2', name: 'Weapon II', desc: 'Twin bolts, damage 12 → 21', requires: 'weapons', requiresLabel: 'Weapons repaired', cost: { alloy: 5, tech: 2 } },
  { id: 'cargo2', name: 'Cargo II', desc: 'Harvest yield ×1.6 again, fuel tank 230', requires: 'cargo', requiresLabel: 'Cargo Bay repaired', cost: { alloy: 6, bio: 3 } },
  { id: 'life2', name: 'Life Support II', desc: 'Oxygen 250, drain −30%', requires: 'life', requiresLabel: 'Life Support repaired', cost: { bio: 4, alloy: 2, tech: 1 } },
  { id: 'stardrive', name: 'Star Drive', desc: 'Jump fuel halved again. The beacon needs it', requires: 'engine', requiresLabel: 'Engine repaired', cost: { tech: 4, fuelCrystal: 4, alloy: 4 } },
  { id: 'beacon', name: 'Extraction Beacon', desc: 'Punches a corridor through the storm wall. Build it to escape', requires: 'stardrive', requiresLabel: 'Star Drive built', cost: { tech: 6, alloy: 8, bio: 6, fuelCrystal: 4 } },
];

export function moduleCost(state, mod) {
  const mul = Math.max(0.5, 1 - state.skills.engineering * 0.08);
  const out = {};
  for (const [k, n] of Object.entries(mod.cost)) out[k] = Math.max(1, Math.round(n * mul));
  return out;
}

export function buildModule(state, id) {
  const mod = MODULES.find((m) => m.id === id);
  if (!mod) return { ok: false, msg: 'Unknown module.' };
  if (state.modules[id]) return { ok: false, msg: `${mod.name} is already built.` };
  const reqOk = !mod.requires || state.systems[mod.requires] || state.modules[mod.requires];
  if (!reqOk) return { ok: false, msg: `${mod.name} needs ${mod.requiresLabel}.` };
  const cost = moduleCost(state, mod);
  for (const [k, n] of Object.entries(cost)) {
    if (state.resources[k] < n) return { ok: false, msg: `Not enough resources for ${mod.name}.` };
  }
  for (const [k, n] of Object.entries(cost)) state.resources[k] -= n;
  state.modules[id] = true;
  state.counters.modulesBuilt++;
  return { ok: true, msg: `${mod.name} built and humming.` };
}
