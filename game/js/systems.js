// The seven wrecked ship systems and the stats they unlock. deriveStats is
// the single place where systems, modules and skills become numbers.

export const SYSTEMS = [
  { id: 'hull', name: 'Hull Plating', desc: 'Max hull 55 → 100 and patches the worst of the crash damage', cost: { alloy: 4 } },
  { id: 'engine', name: 'Engine', desc: 'Enables star jumps and full thrust', cost: { alloy: 3, fuelCrystal: 2 } },
  { id: 'life', name: 'Life Support', desc: 'Oxygen tank 100 → 170 for longer surface walks', cost: { bio: 3, alloy: 2 } },
  { id: 'sensors', name: 'Sensors', desc: 'Scan range doubles; guardian counts show on planet plates', cost: { alloy: 2, tech: 1 } },
  { id: 'weapons', name: 'Weapons', desc: 'Bolt damage 6 → 12, faster fire', cost: { alloy: 3, tech: 1 } },
  { id: 'shields', name: 'Shields', desc: 'A 60-point shield that regenerates between hits', cost: { alloy: 2, tech: 2 } },
  { id: 'cargo', name: 'Cargo Bay', desc: 'Harvest yield +50%, fuel tank 100 → 160', cost: { alloy: 4, bio: 2 } },
];

function discounted(state, cost) {
  const mul = Math.max(0.5, 1 - state.skills.engineering * 0.08);
  const out = {};
  for (const [k, n] of Object.entries(cost)) out[k] = Math.max(1, Math.round(n * mul));
  return out;
}

export function repairCost(state, sys) {
  return discounted(state, sys.cost);
}

export function repairSystem(state, id) {
  const sys = SYSTEMS.find((s) => s.id === id);
  if (!sys) return { ok: false, msg: 'Unknown system.' };
  if (state.systems[id]) return { ok: false, msg: `${sys.name} is already online.` };
  const cost = repairCost(state, sys);
  for (const [k, n] of Object.entries(cost)) {
    if (state.resources[k] < n) return { ok: false, msg: `Not enough resources for ${sys.name}.` };
  }
  for (const [k, n] of Object.entries(cost)) state.resources[k] -= n;
  state.systems[id] = true;
  state.counters.repairs++;
  const stats = deriveStats(state);
  if (id === 'hull') state.ship.hull = stats.maxHull;
  if (id === 'shields') state.ship.shield = stats.maxShield;
  if (id === 'life') state.ship.oxygen = stats.maxOxygen;
  return { ok: true, msg: `${sys.name} repaired and online.` };
}

export function deriveStats(state) {
  const s = state.systems;
  const m = state.modules;
  const sk = state.skills;
  const stats = {
    maxHull: s.hull ? 100 : 55,
    maxShield: s.shields ? (m.shield2 ? 125 : 60) : 0,
    shieldRegen: (m.shield2 ? 9 : 5) * (1 + sk.combat * 0.1),
    maxOxygen: s.life ? (m.life2 ? 250 : 170) : 100,
    oxygenDrain: 0.62 * (m.life2 ? 0.7 : 1) * Math.max(0.45, 1 - sk.survival * 0.08),
    maxFuel: s.cargo ? (m.cargo2 ? 230 : 160) : 100,
    damage: (s.weapons ? (m.weapon2 ? 21 : 12) : 6) * (1 + sk.combat * 0.12),
    fireRate: s.weapons ? (m.weapon2 ? 5.5 : 4) : 2.6,
    twinBolts: !!m.weapon2,
    thrust: (s.engine ? (m.engine2 ? 95 : 72) : 44),
    maxSpeed: s.engine ? (m.engine2 ? 88 : 68) : 42,
    scanRange: s.sensors ? 150 : 75,
    yieldMul: (s.cargo ? 1.5 : 1) * (m.cargo2 ? 1.6 : 1) * (1 + sk.survival * 0.1),
    jumpMul: (m.engine2 ? 0.65 : 1) * (m.stardrive ? 0.55 : 1),
    blasterDamage: (s.weapons ? 10 : 6) * (1 + sk.combat * 0.12),
  };
  return stats;
}
