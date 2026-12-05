// Procedural names for stars, planets, guardians and creatures.
// Every discovery in the log carries a name, so the galaxy feels charted.

import { pick, intRange } from './rng.js';

const STAR_A = ['Vor', 'Kel', 'Ash', 'Tor', 'Mir', 'Syl', 'Dra', 'Fen', 'Kor', 'Hal', 'Zan', 'Ith', 'Oru', 'Pel', 'Ryn', 'Sel', 'Thal', 'Um', 'Vex', 'Wyn'];
const STAR_B = ['oion', 'aris', 'ek', 'una', 'ath', 'ir', 'os', 'essa', 'um', 'or', 'ia', 'eth', 'ax', 'ine', 'ur', 'ael', 'ion', 'is', 'ova', 'ek'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function starName(rng) {
  return pick(rng, STAR_A) + pick(rng, STAR_B);
}

export function catalogName(rng) {
  const letters = 'ABCDEFGHJKLMNPRSTVWXYZ';
  return `${letters[intRange(rng, 0, letters.length - 1)]}${letters[intRange(rng, 0, letters.length - 1)]}-${intRange(rng, 100, 9999)}`;
}

export function planetName(star, index) {
  return `${star} ${ROMAN[index] || index + 1}`;
}

const GUARD_A = ['Karg', 'Vess', 'Mord', 'Threx', 'Skarn', 'Obl', 'Grath', 'Vorn', 'Hex', 'Drak'];
const GUARD_B = ['ath', 'ion', 'ul', 'ax', 'or', 'eth', 'une', 'is'];

export function guardianName(rng) {
  return `${pick(rng, GUARD_A)}${pick(rng, GUARD_B)} Prime`;
}

export function droneName(rng) {
  return `Raptor-${intRange(rng, 10, 99)}`;
}

const CREATURE_NAMES = {
  grazer: ['Mossback', 'Fern grazer', 'Dusk grazer', 'Pale grazer'],
  spitter: ['Venomspitter', 'Bile spitter', 'Thorn spitter'],
  charger: ['Horncharger', 'Rambeast', 'Stone charger'],
  apex: ['Thornmaw', 'Night apex', 'Ember apex'],
};

export function creatureName(rng, kind) {
  return pick(rng, CREATURE_NAMES[kind] || CREATURE_NAMES.grazer);
}

const SITE_A = ['Ember', 'Glass', 'Salt', 'Iron', 'Mist', 'Bone', 'Storm', 'Ash', 'Crystal', 'Drift'];
const SITE_B = ['fall', 'reach', 'hollow', 'spire', 'basin', 'crown', 'veil', 'forge'];

export function siteName(rng) {
  return pick(rng, SITE_A) + pick(rng, SITE_B);
}
