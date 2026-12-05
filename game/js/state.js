// The whole game state as plain data: no engine objects, so it saves,
// loads and snapshots cleanly. Views read it; systems mutate it.

export function createState(galaxy) {
  return {
    mode: 'title',
    prevMode: 'system',
    time: 0,
    sol: 0,
    stormSol: 30,
    starId: galaxy.homeId,
    selectedStarId: galaxy.homeId,
    system: null,
    targetPlanetId: null,
    surface: null,
    ship: {
      pos: { x: 0, z: 0 },
      vel: { x: 0, z: 0 },
      angle: 0,
      hull: 55,
      shield: 0,
      fuel: 34,
      oxygen: 100,
      suit: 100,
    },
    resources: { fuelCrystal: 2, alloy: 3, bio: 2, tech: 0 },
    systems: {
      hull: false, engine: false, life: false, sensors: false,
      weapons: false, shields: false, cargo: false,
    },
    modules: {
      engine2: false, shield2: false, weapon2: false,
      cargo2: false, life2: false, stardrive: false, beacon: false,
    },
    level: 1,
    xp: 0,
    skillPoints: 0,
    skills: { survival: 0, engineering: 0, combat: 0 },
    questIndex: 0,
    counters: {
      scans: 0, guardianKills: 0, droneKills: 0, repairs: 0,
      modulesBuilt: 0, landings: 0, harvests: 0, creatureKills: 0,
    },
    log: [],
    flags: { won: false, lost: null },
  };
}

export function snapshotState(state) {
  return {
    mode: state.mode,
    sol: Math.floor(state.sol),
    starId: state.starId,
    hull: Math.round(state.ship.hull),
    shield: Math.round(state.ship.shield),
    fuel: Math.round(state.ship.fuel),
    oxygen: Math.round(state.ship.oxygen),
    resources: { ...state.resources },
    systems: { ...state.systems },
    modules: { ...state.modules },
    level: state.level,
    xp: state.xp,
    skills: { ...state.skills },
    questIndex: state.questIndex,
    counters: { ...state.counters },
    targetPlanetId: state.targetPlanetId,
    surface: state.surface ? { ...state.surface } : null,
    logLength: state.log.length,
  };
}
