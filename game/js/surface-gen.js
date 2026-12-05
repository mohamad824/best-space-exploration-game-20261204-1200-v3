// Planet surfaces: multi-octave value-noise heightfields with vertex-color
// shading — pale highlands, dark lowlands, slope-tinted rock — plus the
// resource nodes and creature spawns a landing party will find.

import * as THREE from 'three';
import { rngFor, range, intRange } from './rng.js';

const SIZE = 540;
const SEG = 150;

const PALETTES = {
  jungle: { low: [0.10, 0.24, 0.15], mid: [0.22, 0.44, 0.24], high: [0.78, 0.86, 0.62], rock: [0.42, 0.35, 0.28], sky: 0x9fd4e8, fog: 0x9fd4c0, sun: 0xfff2d8 },
  desert: { low: [0.48, 0.32, 0.16], mid: [0.76, 0.58, 0.33], high: [0.95, 0.86, 0.66], rock: [0.46, 0.28, 0.20], sky: 0xf2cf9a, fog: 0xe8c493, sun: 0xffe9c0 },
  ice: { low: [0.34, 0.50, 0.64], mid: [0.64, 0.79, 0.89], high: [1.0, 1.0, 1.0], rock: [0.42, 0.49, 0.57], sky: 0xcfe4f4, fog: 0xd8ecf8, sun: 0xf4f8ff },
  rocky: { low: [0.27, 0.21, 0.17], mid: [0.53, 0.42, 0.32], high: [0.84, 0.76, 0.64], rock: [0.35, 0.28, 0.23], sky: 0xd8b89a, fog: 0xc8a888, sun: 0xffe0b8 },
  ocean: { low: [0.10, 0.28, 0.42], mid: [0.24, 0.48, 0.35], high: [0.91, 0.87, 0.74], rock: [0.40, 0.36, 0.30], sky: 0xa8d8f0, fog: 0xaed8e8, sun: 0xfff2d8 },
  lava: { low: [0.15, 0.07, 0.05], mid: [0.40, 0.19, 0.11], high: [0.82, 0.63, 0.44], rock: [0.22, 0.12, 0.09], sky: 0x5a2e22, fog: 0x6e3424, sun: 0xffb088 },
  gas: { low: [0.4, 0.3, 0.2], mid: [0.6, 0.5, 0.35], high: [0.9, 0.8, 0.6], rock: [0.4, 0.3, 0.2], sky: 0xd8b48a, fog: 0xd8b48a, sun: 0xfff2d8 },
};

function makeNoise(rng, gridSize) {
  const grid = new Float32Array((gridSize + 1) * (gridSize + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  return (u, v) => {
    const x = u * gridSize;
    const y = v * gridSize;
    const xi = Math.floor(x) % gridSize;
    const yi = Math.floor(y) % gridSize;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const s = (a, b) => grid[((b % gridSize) * (gridSize + 1)) + (a % gridSize)];
    const sx = xf * xf * (3 - 2 * xf);
    const sy = yf * yf * (3 - 2 * yf);
    const top = s(xi, yi) + (s(xi + 1, yi) - s(xi, yi)) * sx;
    const bot = s(xi, yi + 1) + (s(xi + 1, yi + 1) - s(xi, yi + 1)) * sx;
    return top + (bot - top) * sy;
  };
}

export function buildTerrain(planet) {
  const rng = rngFor(planet.seed, 0x7e22, 5);
  const octaves = [makeNoise(rng, 6), makeNoise(rng, 12), makeNoise(rng, 24), makeNoise(rng, 48), makeNoise(rng, 96)];
  const weights = [1, 0.5, 0.26, 0.13, 0.06];
  const heightRaw = (u, v) => {
    let h = 0;
    let w = 0;
    for (let i = 0; i < octaves.length; i++) { h += octaves[i](u, v) * weights[i]; w += weights[i]; }
    return h / w;
  };

  const heights = new Float32Array((SEG + 1) * (SEG + 1));
  const amp = planet.type === 'desert' ? 10 : planet.type === 'ice' ? 13 : 16;
  for (let j = 0; j <= SEG; j++) {
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const v = j / SEG;
      let h = (heightRaw(u, v) - 0.42) * amp * 2.2;
      // Flatten the landing pad near the center.
      const dx = u - 0.5;
      const dz = v - 0.5;
      const d = Math.hypot(dx, dz);
      const pad = Math.max(0, Math.min(1, (d - 0.045) / 0.09));
      h *= pad * pad * (3 - 2 * pad);
      // Rim mountains so the playable bowl reads as a place.
      const rim = Math.max(0, (Math.hypot(dx, dz) - 0.36) / 0.14);
      h += rim * rim * 26;
      heights[j * (SEG + 1) + i] = h;
    }
  }

  const heightAt = (x, z) => {
    const u = (x / SIZE + 0.5) * SEG;
    const v = (z / SIZE + 0.5) * SEG;
    const i = Math.max(0, Math.min(SEG - 1, Math.floor(u)));
    const j = Math.max(0, Math.min(SEG - 1, Math.floor(v)));
    const fu = u - i;
    const fv = v - j;
    const a = heights[j * (SEG + 1) + i];
    const b = heights[j * (SEG + 1) + i + 1];
    const c = heights[(j + 1) * (SEG + 1) + i];
    const d = heights[(j + 1) * (SEG + 1) + i + 1];
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  };

  const pal = PALETTES[planet.type] || PALETTES.rocky;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k);
    const z = pos.getZ(k);
    const h = heightAt(x, z);
    pos.setY(k, h);
    const slope = Math.abs(heightAt(x + 3, z) - h) + Math.abs(heightAt(x, z + 3) - h);
    const t = Math.max(0, Math.min(1, (h + 6) / 22));
    let col = t < 0.5 ? mix(pal.low, pal.mid, t * 2) : mix(pal.mid, pal.high, (t - 0.5) * 2);
    const rockT = Math.max(0, Math.min(1, (slope - 0.9) / 2.2));
    col = mix(col, pal.rock, rockT * 0.85);
    if (planet.type === 'lava' && h < -3.2) col = [2.3, 0.85, 0.22];
    if (planet.type === 'ocean' && h < -2.4) col = [0.12, 0.38, 0.62];
    const jitter = 0.94 + rng() * 0.12;
    colors[k * 3] = col[0] * jitter;
    colors[k * 3 + 1] = col[1] * jitter;
    colors[k * 3 + 2] = col[2] * jitter;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.02, flatShading: true }));

  // Resource nodes scattered over the bowl, denser where the planet is rich.
  const nodes = [];
  const kinds = ['fuel', 'alloy', 'bio', 'tech'];
  for (const kind of kinds) {
    const count = planet.resources[kind === 'fuel' ? 'fuel' : kind];
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = 26 + rng() * 150;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      nodes.push({ kind, x, z, amount: intRange(rng, 2, 3), taken: false });
    }
  }

  // Creature spawns by biome.
  const spawns = [];
  const addSpawns = (kind, n) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const r = 40 + rng() * 140;
      spawns.push({ kind, x: Math.cos(a) * r, z: Math.sin(a) * r });
    }
  };
  if (planet.type !== 'lava') addSpawns('grazer', intRange(rng, 4, 6));
  if (['jungle', 'ocean', 'desert'].includes(planet.type)) addSpawns('spitter', intRange(rng, 2, 4));
  if (['rocky', 'desert', 'lava', 'ice'].includes(planet.type)) addSpawns('charger', intRange(rng, 2, 3));
  if (planet.wealth > 62) addSpawns('apex', 1);

  // Scenery: rocks and alien flora silhouettes.
  const props = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(pal.rock[0], pal.rock[1], pal.rock[2]), roughness: 1, flatShading: true });
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2;
    const r = 20 + rng() * 200;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const s = range(rng, 0.8, 3.4);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, heightAt(x, z) + s * 0.3, z);
    rock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    props.add(rock);
  }
  if (planet.type === 'jungle' || planet.type === 'ocean') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7a44, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 46; i++) {
      const a = rng() * Math.PI * 2;
      const r = 24 + rng() * 190;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = range(rng, 3, 6.5);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h, 6), trunkMat);
      trunk.position.set(x, heightAt(x, z) + h / 2, z);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(range(rng, 1.4, 2.4), range(rng, 2.4, 4), 7), leafMat);
      crown.position.set(x, heightAt(x, z) + h + 1.4, z);
      props.add(trunk, crown);
    }
  }
  if (planet.type === 'ice') {
    const spireMat = new THREE.MeshStandardMaterial({ color: 0xbfe4f8, roughness: 0.3, metalness: 0.1, flatShading: true, emissive: 0x224a66, emissiveIntensity: 0.4 });
    for (let i = 0; i < 34; i++) {
      const a = rng() * Math.PI * 2;
      const r = 24 + rng() * 190;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(range(rng, 0.8, 1.8), range(rng, 3, 8), 5), spireMat);
      spire.position.set(x, heightAt(x, z) + 2, z);
      spire.rotation.z = range(rng, -0.18, 0.18);
      props.add(spire);
    }
  }

  return { mesh, props, heightAt, nodes, spawns, palette: pal, padPos: { x: 0, z: 0 } };
}
