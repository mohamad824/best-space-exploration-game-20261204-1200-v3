// Pirate drones: red-eyed scavengers that chase the Emberstar and spit
// bolts. Fragile, annoying, and worth scrap when they pop.

import * as THREE from 'three';
import { buildDrone } from './ship-models.js';
import { makeHpBar, makeTextSprite } from './labels.js';
import { rngFor } from './rng.js';
import { droneName } from './names.js';

export function createDrones(scene, system, state) {
  const rng = rngFor(system.star.seed, 0xd20e, state.counters.droneKills);
  const count = 2 + Math.floor(rng() * 3);
  const list = [];
  for (let i = 0; i < count; i++) {
    const mesh = buildDrone();
    const angle = rng() * Math.PI * 2;
    const dist = 180 + rng() * 220;
    const pos = { x: Math.cos(angle) * dist, z: Math.sin(angle) * dist };
    mesh.position.set(pos.x, 1.6, pos.z);
    scene.add(mesh);
    const bar = makeHpBar(5);
    bar.group.position.set(pos.x, 5.2, pos.z);
    scene.add(bar.group);
    list.push({
      mesh, bar, pos,
      vel: { x: 0, z: 0 },
      hp: 26, maxHp: 26,
      name: droneName(rng),
      fireCd: 1 + rng() * 2,
      wobble: rng() * Math.PI * 2,
      alive: true,
      flash: 0,
    });
  }

  function kill(d, fx, onDeath) {
    d.alive = false;
    scene.remove(d.mesh);
    scene.remove(d.bar.group);
    fx.particles.burst(d.pos.x, 2, d.pos.z, 0xff8855, 34, 20, 0.9, 2.4);
    fx.particles.burst(d.pos.x, 2, d.pos.z, 0xffcc66, 18, 12, 0.6, 3);
    if (onDeath) onDeath(d);
  }

  return {
    list,
    hitTest(x, z, damage, fx, onDeath) {
      for (const d of list) {
        if (!d.alive) continue;
        const dx = x - d.pos.x;
        const dz = z - d.pos.z;
        if (dx * dx + dz * dz < 14) {
          d.hp -= damage;
          d.flash = 0.12;
          fx.particles.burst(x, 1.8, z, 0xffaa66, 8, 10, 0.4, 1.6);
          if (d.hp <= 0) kill(d, fx, onDeath);
          return true;
        }
      }
      return false;
    },
    update(dt, state, fx, damagePlayer) {
      const ship = state.ship;
      for (const d of list) {
        if (!d.alive) continue;
        d.wobble += dt * 3;
        const dx = ship.pos.x - d.pos.x;
        const dz = ship.pos.z - d.pos.z;
        const dist = Math.hypot(dx, dz);
        const aggro = dist < 190;
        const desired = aggro ? 34 : 0;
        const speed = aggro ? 46 : 10;
        if (dist > desired + 2) {
          d.vel.x += (dx / dist) * speed * dt * 1.6;
          d.vel.z += (dz / dist) * speed * dt * 1.6;
        } else if (aggro && dist < desired - 6) {
          d.vel.x -= (dx / dist) * speed * dt;
          d.vel.z -= (dz / dist) * speed * dt;
        }
        // Strafe wobble keeps drones from flying in dead-straight lines.
        d.vel.x += Math.cos(d.wobble) * 6 * dt;
        d.vel.z += Math.sin(d.wobble) * 6 * dt;
        const drag = Math.max(0, 1 - 1.4 * dt);
        d.vel.x *= drag;
        d.vel.z *= drag;
        d.pos.x += d.vel.x * dt;
        d.pos.z += d.vel.z * dt;
        d.mesh.position.set(d.pos.x, 1.6 + Math.sin(d.wobble * 1.7) * 0.4, d.pos.z);
        d.mesh.rotation.y = Math.atan2(dx, dz);
        d.mesh.userData.ring.rotation.z += dt * 4;
        if (d.flash > 0) {
          d.flash -= dt;
          d.mesh.scale.setScalar(1.18);
        } else d.mesh.scale.setScalar(1);
        d.bar.group.position.set(d.pos.x, 5.4, d.pos.z);
        d.bar.set(d.hp / d.maxHp, 0xff5d5d);
        d.bar.faceCamera(fx.camera);
        d.fireCd -= dt;
        if (aggro && dist < 120 && d.fireCd <= 0) {
          d.fireCd = 1.5 + Math.random() * 0.9;
          const lead = 0.35;
          const tx = ship.pos.x + ship.vel.x * lead - d.pos.x;
          const tz = ship.pos.z + ship.vel.z * lead - d.pos.z;
          fx.weapons.fireBolt(d.pos.x, 1.6, d.pos.z, tx, tz, 150, 5, false, 0xff6644);
        }
      }
      void damagePlayer;
    },
    dispose() {
      for (const d of list) {
        scene.remove(d.mesh);
        scene.remove(d.bar.group);
      }
    },
  };
}
