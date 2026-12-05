// Resource crystal clusters: the glowing reasons to walk a planet.
// Each kind has a color the HUD chips echo, so a find reads instantly.

import * as THREE from 'three';
import { makeGlowSprite } from './labels.js';

export const RESOURCE_INFO = {
  fuel: { name: 'Fuel Crystal', color: 0xffb347, css: '#ffb347' },
  alloy: { name: 'Alloy', color: 0xbfe8ff, css: '#bfe8ff' },
  bio: { name: 'Bio-Matter', color: 0x7dffb0, css: '#7dffb0' },
  tech: { name: 'Tech Core', color: 0xff6fe0, css: '#ff6fe0' },
};

export function buildCrystalNode(kind, rng) {
  const info = RESOURCE_INFO[kind];
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x3a3444, roughness: 1, flatShading: true }),
  );
  base.position.y = 0.3;
  group.add(base);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: info.color,
    emissive: info.color,
    emissiveIntensity: 1.1,
    roughness: 0.15,
    metalness: 0.2,
    flatShading: true,
  });
  const count = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const h = 1.1 + rng() * 2.3;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
    crystal.scale.set(0.7, h, 0.7);
    const a = rng() * Math.PI * 2;
    const r = rng() * 0.85;
    crystal.position.set(Math.cos(a) * r, h * 0.42 + 0.35, Math.sin(a) * r);
    crystal.rotation.set((rng() - 0.5) * 0.55, rng() * 3, (rng() - 0.5) * 0.55);
    group.add(crystal);
  }
  const glow = makeGlowSprite(info.color, 6.5);
  glow.position.y = 1.6;
  group.add(glow);
  const light = new THREE.PointLight(info.color, 6, 16, 1.8);
  light.position.y = 1.8;
  group.add(light);
  group.userData = { glow, crystals: group.children.filter((c) => c.geometry && c.geometry.type === 'OctahedronGeometry') };
  return group;
}
