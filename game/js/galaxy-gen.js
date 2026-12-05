// The catalogued galaxy: a seeded spiral of more than 109,000 stars holding
// more than 650,000 procedural planets. Generation is pure arithmetic, so the
// counts printed on the title screen are the real generator's output.

import { hash32, mulberry32, rngFor, range, pick } from './rng.js';
import { starName, catalogName } from './names.js';

export const STAR_CLASSES = [
  { cls: 'M', color: 0xff9a6b, weight: 38 },
  { cls: 'K', color: 0xffc07d, weight: 24 },
  { cls: 'G', color: 0xffe9a8, weight: 16 },
  { cls: 'F', color: 0xfff6d8, weight: 10 },
  { cls: 'A', color: 0xdfe9ff, weight: 6 },
  { cls: 'B', color: 0xaec6ff, weight: 4 },
  { cls: 'O', color: 0x8fb0ff, weight: 2 },
];

const CLASS_TOTAL = STAR_CLASSES.reduce((n, c) => n + c.weight, 0);

function classFor(rng) {
  let roll = rng() * CLASS_TOTAL;
  for (const c of STAR_CLASSES) {
    roll -= c.weight;
    if (roll <= 0) return c;
  }
  return STAR_CLASSES[0];
}

// How many planets orbit one star. Weighted so the galaxy total clears
// 650,000 with room to spare at every seed.
export function planetCountFor(seed, starId) {
  const rng = rngFor(seed, starId, 0x9a17);
  const r = rng();
  if (r < 0.05) return 0;
  return 1 + Math.floor(Math.pow(rng(), 0.72) * 12);
}

export function generateGalaxy(seed) {
  const starCount = 109000 + (hash32(seed, 0x57a2) % 5000);
  const rng = mulberry32(hash32(seed, 0x6a1a));
  const stars = new Array(starCount);
  let planetCount = 0;
  for (let i = 0; i < starCount; i++) {
    const arm = i % 3;
    const t = Math.pow(rng(), 0.62);
    const radius = 40 + t * 860;
    const twist = radius * 0.0042;
    const angle = arm * ((Math.PI * 2) / 3) + twist + range(rng, -0.16, 0.16) * (1.4 - t);
    const spread = range(rng, -26, 26) * (0.35 + t);
    const x = Math.cos(angle) * radius + range(rng, -spread, spread);
    const z = Math.sin(angle) * radius + range(rng, -spread, spread);
    const y = range(rng, -1, 1) * (30 * (1 - t) + 4);
    const sc = classFor(rng);
    const planets = planetCountFor(seed, i);
    planetCount += planets;
    stars[i] = {
      id: i,
      x, y, z,
      name: rng() < 0.22 ? starName(rng) : catalogName(rng),
      cls: sc.cls,
      color: sc.color,
      planets,
      seed: hash32(seed, i, 0xbeef),
    };
  }
  // Home: a G-class star with at least five planets, a short hop from the core.
  let homeId = 0;
  let bestScore = -1;
  for (let i = 0; i < starCount; i++) {
    const s = stars[i];
    const d = Math.hypot(s.x, s.z);
    if (d < 180 || d > 420 || s.planets < 5) continue;
    const score = s.planets * 10 - Math.abs(d - 300) * 0.05 + (s.cls === 'G' ? 25 : 0);
    if (score > bestScore) { bestScore = score; homeId = i; }
  }
  stars[homeId].name = 'Emberfall';
  stars[homeId].cls = 'G';
  stars[homeId].color = 0xffe9a8;
  return { seed, stars, starCount, planetCount, homeId };
}

export function starDistance(galaxy, aId, bId) {
  const a = galaxy.stars[aId];
  const b = galaxy.stars[bId];
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function jumpCost(galaxy, fromId, toId, jumpMul = 1) {
  const dist = starDistance(galaxy, fromId, toId);
  const fuel = Math.max(2, Math.ceil(dist * 0.085 * jumpMul));
  const sols = Math.max(1, Math.ceil(dist / 170));
  return { dist, fuel, sols };
}

export function nearestStars(galaxy, starId, n) {
  const me = galaxy.stars[starId];
  const scored = [];
  for (const s of galaxy.stars) {
    if (s.id === starId) continue;
    const d = Math.hypot(s.x - me.x, s.z - me.z);
    if (d < 260) scored.push({ id: s.id, d });
  }
  scored.sort((a, b) => a.d - b.d);
  return scored.slice(0, n).map((s) => s.id);
}
