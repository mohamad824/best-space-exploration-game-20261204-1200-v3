// Surface fauna with readable silhouettes: moss-backed grazers, venom
// spitters, horn chargers and the rare spined apex. Legs move, eyes glow,
// and each kind behaves the way its shape promises.

import * as THREE from 'three';
import { makeHpBar, makeGlowSprite } from './labels.js';
import { rngFor } from './rng.js';
import { creatureName } from './names.js';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...opts });
}

function leg(x, z, len, color) {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, len, 6), mat(color));
  mesh.position.y = -len / 2;
  g.add(mesh);
  g.position.set(x, len, z);
  return g;
}

function eyePair(color, spread, y, z, size = 0.09) {
  const group = new THREE.Group();
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(size, 8, 8),
      new THREE.MeshBasicMaterial({ color }),
    );
    eye.position.set(spread * s, y, z);
    const glow = makeGlowSprite(color, size * 7);
    glow.position.copy(eye.position);
    group.add(eye, glow);
  }
  return group;
}

export function buildCreature(kind, rng) {
  const group = new THREE.Group();
  const legs = [];
  if (kind === 'grazer') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.15, 4, 10), mat(0x5f7a4a));
    body.rotation.z = Math.PI / 2;
    body.rotation.y = Math.PI / 2;
    body.position.y = 1.35;
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), mat(0x3d6b34));
    moss.scale.set(1.15, 0.5, 1.5);
    moss.position.y = 1.85;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.9, 7), mat(0x5f7a4a));
    neck.position.set(0, 1.7, 1.05);
    neck.rotation.x = 0.5;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.8), mat(0x6e8a55));
    head.position.set(0, 2.05, 1.45);
    const hornGeo = new THREE.ConeGeometry(0.09, 0.55, 6);
    const hornL = new THREE.Mesh(hornGeo, mat(0xe8dcc0));
    hornL.position.set(-0.3, 2.3, 1.3);
    hornL.rotation.z = 0.5;
    const hornR = hornL.clone();
    hornR.position.x = 0.3;
    hornR.rotation.z = -0.5;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.9, 5), mat(0x4a6238));
    tail.position.set(0, 1.5, -1.25);
    tail.rotation.x = -0.6;
    for (const [x, z] of [[-0.42, 0.62], [0.42, 0.62], [-0.42, -0.62], [0.42, -0.62]]) legs.push(leg(x, z, 1.15, 0x4a6238));
    group.add(body, moss, neck, head, hornL, hornR, tail, eyePair(0xffd76a, 0.2, 2.1, 1.82));
  } else if (kind === 'spitter') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.9, 4, 10), mat(0x7a5a8a));
    body.rotation.x = Math.PI / 2;
    body.position.y = 1.5;
    const sac = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), mat(0x9fe870, { emissive: 0x4a8a1a, emissiveIntensity: 0.8 }));
    sac.position.set(0, 2.0, -0.45);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.7), mat(0x8a6a9a));
    head.position.set(0, 1.85, 0.95);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.55, 7), mat(0x6e4a7e));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.8, 1.45);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 5), mat(0x9fe870, { emissive: 0x3a6e14, emissiveIntensity: 0.6 }));
    crest.position.set(0, 2.35, 0.8);
    for (const [x, z] of [[-0.38, 0.5], [0.38, 0.5], [-0.38, -0.5], [0.38, -0.5]]) legs.push(leg(x, z, 1.3, 0x5e446e));
    group.add(body, sac, head, snout, crest, eyePair(0xffb347, 0.17, 1.92, 1.28));
    group.userData.sac = sac;
  } else if (kind === 'charger') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.78, 1.1, 4, 10), mat(0x8a5a44));
    body.rotation.x = Math.PI / 2;
    body.position.y = 1.5;
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.72, 8, 6), mat(0x6e4433));
    hump.scale.set(1, 0.8, 1.1);
    hump.position.set(0, 2.05, 0.35);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 0.85), mat(0x9a6a50));
    head.position.set(0, 1.55, 1.35);
    const hornGeo = new THREE.ConeGeometry(0.14, 1.15, 6);
    const hornL = new THREE.Mesh(hornGeo, mat(0xf0e4c8));
    hornL.rotation.x = Math.PI / 2.3;
    hornL.position.set(-0.42, 1.75, 1.9);
    const hornR = hornL.clone();
    hornR.position.x = 0.42;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 1.8), mat(0x5c3a2c));
    plate.position.set(0, 2.2, -0.2);
    for (const [x, z] of [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.6], [0.5, -0.6]]) legs.push(leg(x, z, 1.3, 0x6e4433));
    group.add(body, hump, head, hornL, hornR, plate, eyePair(0xff5544, 0.24, 1.62, 1.76, 0.1));
  } else {
    // apex: a spined giant
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 1.9, 4, 12), mat(0x4a3a5c));
    body.rotation.x = Math.PI / 2;
    body.position.y = 2.3;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 1.3), mat(0x5c4a6e));
    head.position.set(0, 2.5, 2.0);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 1.1), mat(0x3c2e4c));
    jaw.position.set(0, 2.05, 2.1);
    const hornGeo = new THREE.ConeGeometry(0.18, 1.6, 6);
    const hornL = new THREE.Mesh(hornGeo, mat(0xe8d8f0));
    hornL.rotation.x = Math.PI / 2.4;
    hornL.position.set(-0.55, 2.85, 2.3);
    const hornR = hornL.clone();
    hornR.position.x = 0.55;
    for (let i = 0; i < 6; i++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1 - i * 0.1, 5), mat(0xff6fe0, { emissive: 0x8a2a7a, emissiveIntensity: 0.7 }));
      spine.position.set(0, 3.3 - i * 0.06, 0.9 - i * 0.5);
      spine.rotation.x = -0.25;
      group.add(spine);
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.05, 2.4, 6), mat(0x4a3a5c));
    tail.position.set(0, 2.2, -2.4);
    tail.rotation.x = -0.7;
    const sting = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 5), mat(0xff6fe0, { emissive: 0x8a2a7a, emissiveIntensity: 0.8 }));
    sting.position.set(0, 2.9, -3.4);
    sting.rotation.x = 2.4;
    for (const [x, z] of [[-0.7, 0.9], [0.7, 0.9], [-0.7, -0.9], [0.7, -0.9]]) legs.push(leg(x, z, 1.9, 0x3c2e4c));
    group.add(body, head, jaw, hornL, hornR, tail, sting, eyePair(0xff6fe0, 0.3, 2.6, 2.62, 0.13));
  }
  for (const l of legs) group.add(l);
  group.userData.legs = legs;
  group.userData.kind = kind;
  void rng;
  return group;
}

const KIND_STATS = {
  grazer: { hp: 30, speed: 5.5, dmg: 0, xp: 8, bio: 2 },
  spitter: { hp: 42, speed: 6, dmg: 7, xp: 12, bio: 3 },
  charger: { hp: 65, speed: 7, dmg: 11, xp: 16, bio: 3 },
  apex: { hp: 150, speed: 6.5, dmg: 17, xp: 45, bio: 6 },
};

export function createCreatures(scene, spawns, planet, heightAt) {
  const rng = rngFor(planet.seed, 0xc2ea, 9);
  const list = spawns.map((s) => {
    const mesh = buildCreature(s.kind, rng);
    const y = heightAt(s.x, s.z);
    mesh.position.set(s.x, y, s.z);
    scene.add(mesh);
    const bar = makeHpBar(s.kind === 'apex' ? 5 : 3.4);
    bar.group.position.set(s.x, y + (s.kind === 'apex' ? 4.6 : 3.1), s.z);
    bar.group.visible = false;
    scene.add(bar.group);
    const stats = KIND_STATS[s.kind];
    return {
      kind: s.kind,
      name: creatureName(rng, s.kind),
      mesh, bar,
      pos: { x: s.x, z: s.z },
      home: { x: s.x, z: s.z },
      hp: stats.hp, maxHp: stats.hp,
      angle: rng() * Math.PI * 2,
      wanderT: rng() * 4,
      fireCd: 1 + rng() * 2,
      hitCd: 0,
      chargeT: 0,
      walkPhase: rng() * 6,
      alive: true,
      flash: 0,
      stats,
    };
  });

  function kill(c, fx, onKill) {
    c.alive = false;
    scene.remove(c.mesh);
    scene.remove(c.bar.group);
    const y = heightAt(c.pos.x, c.pos.z) + 1.4;
    fx.particles.burst(c.pos.x, y, c.pos.z, 0x9fe870, 30, 12, 0.9, 2.2);
    fx.particles.burst(c.pos.x, y, c.pos.z, 0xfff2c8, 14, 8, 0.6, 2.6);
    if (onKill) onKill(c);
  }

  return {
    list,
    hitTest(x, y, z, damage, fx, onKill) {
      for (const c of list) {
        if (!c.alive) continue;
        const dx = x - c.pos.x;
        const dz = z - c.pos.z;
        const r = c.kind === 'apex' ? 6.5 : 2.6;
        if (dx * dx + dz * dz < r && Math.abs(y - (heightAt(c.pos.x, c.pos.z) + 1.4)) < 2.6) {
          c.hp -= damage;
          c.flash = 0.12;
          c.bar.group.visible = true;
          fx.particles.burst(x, y, z, 0xffcc88, 7, 8, 0.4, 1.5);
          if (c.hp <= 0) kill(c, fx, onKill);
          return true;
        }
      }
      return false;
    },
    update(dt, avatar, fx, onPlayerHit, onKill) {
      for (const c of list) {
        if (!c.alive) continue;
        const dx = avatar.x - c.pos.x;
        const dz = avatar.z - c.pos.z;
        const dist = Math.hypot(dx, dz);
        let moveX = 0;
        let moveZ = 0;
        let speed = 0;
        c.hitCd = Math.max(0, c.hitCd - dt);
        c.fireCd -= dt;

        if (c.kind === 'grazer') {
          c.wanderT -= dt;
          if (c.wanderT <= 0) { c.wanderT = 2 + Math.random() * 3; c.angle = Math.random() * Math.PI * 2; }
          if (dist < 14 || c.hp < c.maxHp) {
            moveX = -dx / (dist || 1); moveZ = -dz / (dist || 1); speed = c.stats.speed * 1.7;
          } else { moveX = Math.sin(c.angle); moveZ = Math.cos(c.angle); speed = c.stats.speed * 0.5; }
        } else if (c.kind === 'spitter') {
          if (dist < 46) {
            if (dist < 24) { moveX = -dx / dist; moveZ = -dz / dist; speed = c.stats.speed; }
            else if (dist > 36) { moveX = dx / dist; moveZ = dz / dist; speed = c.stats.speed * 0.8; }
            if (c.fireCd <= 0 && dist < 44) {
              c.fireCd = 1.7 + Math.random() * 0.8;
              const fromY = heightAt(c.pos.x, c.pos.z) + 2;
              const toY = avatar.y + 1.3;
              fx.weapons.fireBolt(c.pos.x, fromY, c.pos.z, dx, dz, 42, c.stats.dmg, false, 0x9fe870, (toY - fromY) * 0.9);
            }
          } else {
            c.wanderT -= dt;
            if (c.wanderT <= 0) { c.wanderT = 3 + Math.random() * 3; c.angle = Math.random() * Math.PI * 2; }
            moveX = Math.sin(c.angle); moveZ = Math.cos(c.angle); speed = c.stats.speed * 0.4;
          }
        } else {
          // charger + apex: close in, then charge / maul.
          const aggroRange = c.kind === 'apex' ? 70 : 52;
          if (dist < aggroRange) {
            moveX = dx / (dist || 1); moveZ = dz / (dist || 1);
            speed = c.stats.speed;
            if (c.kind === 'charger') {
              c.chargeT -= dt;
              if (dist < 30 && c.chargeT <= -1.2) c.chargeT = 0.75;
              if (c.chargeT > 0) speed = c.stats.speed * 2.6;
            }
            if (dist < (c.kind === 'apex' ? 4.2 : 3.2) && c.hitCd <= 0) {
              c.hitCd = 0.9;
              onPlayerHit(c.stats.dmg, c);
            }
          } else {
            c.wanderT -= dt;
            if (c.wanderT <= 0) { c.wanderT = 3 + Math.random() * 4; c.angle = Math.random() * Math.PI * 2; }
            moveX = Math.sin(c.angle); moveZ = Math.cos(c.angle); speed = c.stats.speed * 0.35;
          }
        }

        if (speed > 0) {
          c.pos.x += moveX * speed * dt;
          c.pos.z += moveZ * speed * dt;
          c.angle = Math.atan2(moveX, moveZ);
          c.walkPhase += dt * speed * 1.5;
        }
        const r = Math.hypot(c.pos.x, c.pos.z);
        if (r > 235) { c.pos.x *= 235 / r; c.pos.z *= 235 / r; }
        const y = heightAt(c.pos.x, c.pos.z);
        c.mesh.position.set(c.pos.x, y, c.pos.z);
        c.mesh.rotation.y = c.angle;
        const legs = c.mesh.userData.legs;
        legs.forEach((l, i) => { l.rotation.x = Math.sin(c.walkPhase + (i % 2) * Math.PI) * (speed > 0 ? 0.55 : 0.05); });
        if (c.mesh.userData.sac) {
          const s = 1 + Math.sin(c.walkPhase * 0.7) * 0.08;
          c.mesh.userData.sac.scale.setScalar(s);
        }
        if (c.flash > 0) { c.flash -= dt; c.mesh.scale.setScalar(1.06); } else c.mesh.scale.setScalar(1);
        c.bar.group.position.set(c.pos.x, y + (c.kind === 'apex' ? 4.6 : 3.1), c.pos.z);
        c.bar.set(c.hp / c.maxHp, 0x9fe870);
        if (fx.camera) c.bar.faceCamera(fx.camera);
      }
      void onKill;
    },
    dispose() {
      for (const c of list) {
        scene.remove(c.mesh);
        scene.remove(c.bar.group);
      }
    },
  };
}
