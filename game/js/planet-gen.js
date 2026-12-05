// One star system at a time: planets with types, resource profiles, wealth
// scores and guardian counts, all derived from the star's own seed.

import { rngFor, range, intRange, pick, chance } from './rng.js';
import { planetName } from './names.js';

export const PLANET_TYPES = {
  rocky: { label: 'Rocky', color: 0xb08a6a, color2: 0x6e5540, landable: true, res: { fuel: 2, alloy: 5, bio: 1, tech: 1 } },
  desert: { label: 'Desert', color: 0xe0b878, color2: 0xa87c46, landable: true, res: { fuel: 4, alloy: 3, bio: 1, tech: 1 } },
  ice: { label: 'Ice', color: 0xcfe8f5, color2: 0x7fa8c8, landable: true, res: { fuel: 3, alloy: 2, bio: 2, tech: 2 } },
  jungle: { label: 'Jungle', color: 0x5fae5f, color2: 0x2e6b3a, landable: true, res: { fuel: 2, alloy: 2, bio: 6, tech: 1 } },
  ocean: { label: 'Ocean', color: 0x4f8fd0, color2: 0x2a5a96, landable: true, res: { fuel: 3, alloy: 2, bio: 5, tech: 2 } },
  lava: { label: 'Lava', color: 0xd06a3a, color2: 0x5a2418, landable: true, res: { fuel: 5, alloy: 4, bio: 0, tech: 3 } },
  gas: { label: 'Gas giant', color: 0xd8b48a, color2: 0x9a7a5c, landable: false, res: { fuel: 6, alloy: 1, bio: 0, tech: 4 } },
};

const TYPE_KEYS = Object.keys(PLANET_TYPES);

function guardianCountFor(rng, wealth, isHome) {
  if (isHome) return 0;
  if (wealth >= 88) return 3;
  if (wealth >= 74) return 2;
  if (wealth >= 58) return 1;
  return chance(rng, 0.12) ? 1 : 0;
}

export function generateSystem(galaxy, starId) {
  const star = galaxy.stars[starId];
  const rng = rngFor(galaxy.seed, starId, 0x5157);
  const isHome = starId === galaxy.homeId;
  const count = Math.max(star.planets, isHome ? 5 : 1);
  const planets = [];
  let orbit = 70;
  for (let i = 0; i < count; i++) {
    const typeKey = pick(rng, TYPE_KEYS);
    const type = PLANET_TYPES[typeKey];
    orbit += range(rng, 34, 62);
    const wealth = intRange(rng, 5, 100);
    const resources = {
      fuel: Math.max(0, type.res.fuel + intRange(rng, -1, 2)),
      alloy: Math.max(0, type.res.alloy + intRange(rng, -1, 2)),
      bio: Math.max(0, type.res.bio + intRange(rng, -1, 2)),
      tech: Math.max(0, type.res.tech + intRange(rng, -1, 2)),
    };
    planets.push({
      id: `${starId}:${i}`,
      starId,
      index: i,
      name: planetName(star.name, i),
      type: typeKey,
      typeLabel: type.label,
      color: type.color,
      color2: type.color2,
      radius: typeKey === 'gas' ? range(rng, 15, 20) : range(rng, 6.5, 12),
      orbitR: orbit,
      angle: range(rng, 0, Math.PI * 2),
      orbitSpeed: range(rng, 0.004, 0.012),
      wealth,
      resources,
      guardians: type.landable ? guardianCountFor(rng, wealth, isHome) : 0,
      landable: type.landable,
      seed: rngFor(galaxy.seed, starId, 0x9000 + i)() * 1e9 | 0,
      scanned: false,
      landed: false,
      crashSite: false,
    });
  }
  if (isHome) {
    // The crash site: a jungle world with a fair spread of early resources.
    const crash = planets.find((p) => p.landable) || planets[0];
    crash.crashSite = true;
    crash.type = 'jungle';
    crash.typeLabel = 'Jungle';
    crash.color = PLANET_TYPES.jungle.color;
    crash.color2 = PLANET_TYPES.jungle.color2;
    crash.resources = { fuel: 3, alloy: 4, bio: 4, tech: 1 };
    crash.guardians = 0;
    crash.scanned = true;
    // One guarded prize world in the home system, so the guard mechanic
    // shows up in the first session.
    const prize = planets.find((p) => p.landable && !p.crashSite);
    if (prize) {
      prize.wealth = 82;
      prize.guardians = 2;
      prize.resources.tech = 4;
      prize.resources.alloy = 5;
    }
  }
  return { star, planets };
}

export function planetRichness(planet) {
  const r = planet.resources;
  return r.fuel + r.alloy + r.bio + r.tech;
}
