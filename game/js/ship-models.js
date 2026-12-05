// Ship and figure meshes, built from primitives with strong silhouettes:
// the Emberstar reads at a glance, guardians look heavy and hostile,
// the surveyor carries a pack, a visor and a blaster.

import * as THREE from 'three';
import { makeGlowSprite } from './labels.js';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.45, ...opts });
}

function box(w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z);
  return m;
}

export function buildHeroShip() {
  const ship = new THREE.Group();
  const hull = 0xd8e4f0;
  const accent = 0xff8c3a;
  const dark = 0x2a3648;
  // Main hull: long wedge nose (+Z is forward).
  const body = box(2.2, 1.5, 7.5, hull, 0, 0, 0.4);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.4, 4), mat(hull));
  nose.rotation.x = Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  nose.scale.y = 1;
  nose.position.set(0, 0, 5.6);
  const cockpit = box(1.5, 0.8, 2.2, 0x18324a, 0, 0.85, 2.4, { roughness: 0.15, metalness: 0.2, emissive: 0x1a4a66, emissiveIntensity: 0.7 });
  const stripe = box(2.3, 0.35, 5.5, accent, 0, 0.25, 0.2, { emissive: 0x7a3800, emissiveIntensity: 0.5 });
  const wingL = box(5.2, 0.28, 2.4, dark, -3.4, -0.1, -1.6);
  wingL.rotation.z = 0.1;
  const wingR = box(5.2, 0.28, 2.4, dark, 3.4, -0.1, -1.6);
  wingR.rotation.z = -0.1;
  const tipL = box(0.5, 1.1, 2.0, accent, -5.8, 0.3, -1.6, { emissive: 0x7a3800, emissiveIntensity: 0.6 });
  const tipR = box(0.5, 1.1, 2.0, accent, 5.8, 0.3, -1.6, { emissive: 0x7a3800, emissiveIntensity: 0.6 });
  const fin = box(0.25, 1.8, 2.2, accent, 0, 1.1, -2.4, { emissive: 0x7a3800, emissiveIntensity: 0.5 });
  const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.6, 10), mat(dark));
  engL.rotation.x = Math.PI / 2;
  engL.position.set(-1.1, 0, -3.6);
  const engR = engL.clone();
  engR.position.x = 1.1;
  const glowL = makeGlowSprite(0x66ccff, 3.2);
  glowL.position.set(-1.1, 0, -4.6);
  const glowR = makeGlowSprite(0x66ccff, 3.2);
  glowR.position.set(1.1, 0, -4.6);
  const beacon = makeGlowSprite(0xff5544, 1.6);
  beacon.position.set(0, 2.1, -2.4);
  ship.add(body, nose, cockpit, stripe, wingL, wingR, tipL, tipR, fin, engL, engR, glowL, glowR, beacon);
  ship.userData.glows = [glowL, glowR];
  ship.userData.beacon = beacon;
  return ship;
}

export function buildDrone() {
  const drone = new THREE.Group();
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1.5), mat(0x8a2f3a, { emissive: 0x3a0a10, emissiveIntensity: 0.6 }));
  body.scale.set(1, 0.55, 1.5);
  const eye = makeGlowSprite(0xff3344, 2.2);
  eye.position.set(0, 0.2, 1.6);
  const spikeL = box(0.25, 0.25, 2.6, 0x55222c, -1.4, 0, 0.4);
  const spikeR = box(0.25, 0.25, 2.6, 0x55222c, 1.4, 0, 0.4);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.14, 8, 20), mat(0x6e2430));
  ring.rotation.x = Math.PI / 2;
  drone.add(body, eye, spikeL, spikeR, ring);
  drone.userData.ring = ring;
  drone.userData.eye = eye;
  return drone;
}

export function buildGuardian() {
  const ship = new THREE.Group();
  const bronze = 0xa8763e;
  const crimson = 0x7a1f2b;
  const dark = 0x33231a;
  // Heavy hull: broad, armored, unmistakably a warship.
  const hull = box(4.6, 2.6, 10, bronze, 0, 0, 0, { roughness: 0.4, metalness: 0.7 });
  const prow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 4), mat(crimson, { metalness: 0.6 }));
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 0, 7.2);
  const bridge = box(2.4, 1.6, 3, crimson, 0, 1.9, 1.2);
  const eyeStrip = box(2.5, 0.4, 0.3, 0xff3344, 0, 2.1, 2.75, { emissive: 0xff2233, emissiveIntensity: 1.6 });
  const plateL = box(1.2, 2.2, 7, crimson, -2.9, 0.2, -0.4);
  const plateR = box(1.2, 2.2, 7, crimson, 2.9, 0.2, -0.4);
  const gunL = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.6, 8), mat(dark));
  gunL.rotation.x = Math.PI / 2;
  gunL.position.set(-3.4, -0.4, 3.4);
  const gunR = gunL.clone();
  gunR.position.x = 3.4;
  const hornL = box(0.4, 2.6, 0.4, bronze, -1.6, 2.2, -2.6);
  hornL.rotation.z = 0.35;
  const hornR = box(0.4, 2.6, 0.4, bronze, 1.6, 2.2, -2.6);
  hornR.rotation.z = -0.35;
  const engGlow = makeGlowSprite(0xff7744, 5);
  engGlow.position.set(0, 0, -5.6);
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(7.5, 0.22, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xffaa55, transparent: true, opacity: 0.5 }),
  );
  shieldRing.rotation.x = Math.PI / 2;
  ship.add(hull, prow, bridge, eyeStrip, plateL, plateR, gunL, gunR, hornL, hornR, engGlow, shieldRing);
  ship.userData.shieldRing = shieldRing;
  ship.userData.eyeStrip = eyeStrip;
  return ship;
}

export function buildAvatar() {
  const avatar = new THREE.Group();
  const suit = 0xe8eef4;
  const accent = 0xff8c3a;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 4, 10), mat(suit, { roughness: 0.6, metalness: 0.1 }));
  body.position.y = 1.05;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), mat(0xf4f8fc, { roughness: 0.25, metalness: 0.15 }));
  helmet.position.y = 1.95;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, -0.7, 1.4, 1.1, 1.1), mat(0x14324a, { roughness: 0.1, metalness: 0.3, emissive: 0x1a5a7a, emissiveIntensity: 0.8 }));
  visor.position.y = 1.95;
  const pack = box(0.62, 0.85, 0.34, accent, 0, 1.2, -0.5, { emissive: 0x7a3800, emissiveIntensity: 0.35 });
  const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 8), mat(0x9fb4c8));
  tankL.position.set(-0.2, 1.75, -0.52);
  const tankR = tankL.clone();
  tankR.position.x = 0.2;
  const armL = new THREE.Group();
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 3, 8), mat(suit));
  armLMesh.position.y = -0.32;
  armL.add(armLMesh);
  armL.position.set(-0.55, 1.5, 0);
  const armR = armL.clone();
  armR.position.x = 0.55;
  const blaster = box(0.14, 0.2, 0.62, 0x2a3648, 0, -0.62, 0.3);
  const blasterTip = makeGlowSprite(0x7dd7ff, 0.7);
  blasterTip.position.set(0, -0.62, 0.66);
  armR.add(blaster, blasterTip);
  const legL = new THREE.Group();
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.45, 3, 8), mat(0xc8d4e2));
  legLMesh.position.y = -0.3;
  legL.add(legLMesh);
  legL.position.set(-0.2, 0.62, 0);
  const legR = legL.clone();
  legR.position.x = 0.2;
  const lamp = makeGlowSprite(0xfff2c8, 1.1);
  lamp.position.set(0.3, 2.2, 0.3);
  avatar.add(body, helmet, visor, pack, tankL, tankR, armL, armR, legL, legR, lamp);
  avatar.userData = { armL, armR, legL, legR, lamp };
  return avatar;
}

export function buildLandedShip() {
  const ship = buildHeroShip();
  ship.scale.setScalar(1.6);
  const legGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.6, 8);
  const legMat = mat(0x2a3648);
  for (const [x, z] of [[-2.4, 2.6], [2.4, 2.6], [-2.4, -2.8], [2.4, -2.8]]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, -1.6, z);
    ship.add(leg);
  }
  const ramp = box(1.6, 0.14, 3.4, 0x8a97a8, 0, -1.2, 6.4);
  ramp.rotation.x = 0.32;
  ship.add(ramp);
  return ship;
}
