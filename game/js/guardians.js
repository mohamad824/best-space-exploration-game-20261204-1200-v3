// Guardian ships: heavy bronze-crimson wardens in orbit over rich worlds.
// Shield first, then hull; landing stays blocked while any of them live.

import * as THREE from 'three';
import { buildGuardian } from './ship-models.js';
import { makeHpBar, makeTextSprite } from './labels.js';
import { rngFor } from './rng.js';
import { guardianName } from './names.js';

export function createGuardians(scene, system, state) {
  const list = [];
  const byPlanet = new Map();
  for (const planet of system.planets) {
    if (!planet.guardians) continue;
    const rng = rngFor(planet.seed, 0x6a2d, 7);
    const guards = [];
    for (let i = 0; i < planet.guardians; i++) {
      const mesh = buildGuardian();
      scene.add(mesh);
      const name = guardianName(rng);
      const label = makeTextSprite(name, { fontPx: 40, color: '#ffd9a8', sub: 'GUARDIAN', subColor: '#ff9a7d', scaleX: 17 });
      scene.add(label);
      const bar = makeHpBar(9);
      scene.add(bar.group);
      const g = {
        mesh, label, bar, name,
        planetId: planet.id,
        planet,
        orbitAngle: (i / planet.guardians) * Math.PI * 2 + rng(),
        orbitR: planet.radius + 17 + i * 5,
        orbitSpeed: 0.14 + rng() * 0.05,
        pos: { x: 0, z: 0 },
        shield: 55, maxShield: 55,
        hull: 95, maxHull: 95,
        fireCd: 1.5 + rng() * 2,
        alive: true,
        flash: 0,
        shieldRegenCd: 0,
      };
      guards.push(g);
      list.push(g);
    }
    byPlanet.set(planet.id, guards);
  }

  function kill(g, fx, onDeath) {
    g.alive = false;
    scene.remove(g.mesh);
    scene.remove(g.label);
    scene.remove(g.bar.group);
    fx.particles.burst(g.pos.x, 3, g.pos.z, 0xffcc66, 70, 26, 1.4, 3.4);
    fx.particles.burst(g.pos.x, 3, g.pos.z, 0xff8855, 50, 18, 1.1, 2.6);
    fx.particles.burst(g.pos.x, 3, g.pos.z, 0xfff2c8, 26, 34, 0.7, 2.2);
    if (onDeath) onDeath(g);
  }

  return {
    list,
    aliveFor(planetId) {
      const guards = byPlanet.get(planetId) || [];
      return guards.filter((g) => g.alive).length;
    },
    hitTest(x, z, damage, fx, onDeath) {
      for (const g of list) {
        if (!g.alive) continue;
        const dx = x - g.pos.x;
        const dz = z - g.pos.z;
        if (dx * dx + dz * dz < 46) {
          let left = damage;
          if (g.shield > 0) {
            const absorbed = Math.min(g.shield, left);
            g.shield -= absorbed;
            left -= absorbed;
            g.shieldRegenCd = 5;
            fx.particles.burst(x, 2.4, z, 0xffcc88, 10, 12, 0.45, 2);
          }
          if (left > 0) {
            g.hull -= left;
            fx.particles.burst(x, 2.4, z, 0xff9966, 12, 14, 0.5, 2.2);
          }
          g.flash = 0.12;
          if (g.hull <= 0) kill(g, fx, onDeath);
          return true;
        }
      }
      return false;
    },
    update(dt, state, fx, damagePlayer, planetPosFn) {
      const ship = state.ship;
      for (const g of list) {
        if (!g.alive) continue;
        const pp = planetPosFn(g.planet, state.time);
        g.orbitAngle += g.orbitSpeed * dt;
        g.pos.x = pp.x + Math.cos(g.orbitAngle) * g.orbitR;
        g.pos.z = pp.z + Math.sin(g.orbitAngle) * g.orbitR;
        g.mesh.position.set(g.pos.x, 2.2, g.pos.z);
        // Face tangentially along the orbit, guns toward the player when close.
        const dx = ship.pos.x - g.pos.x;
        const dz = ship.pos.z - g.pos.z;
        const dist = Math.hypot(dx, dz);
        const face = dist < 130 ? Math.atan2(dx, dz) : g.orbitAngle + Math.PI / 2;
        g.mesh.rotation.y = face;
        g.mesh.userData.shieldRing.rotation.z += dt * 0.8;
        g.mesh.userData.shieldRing.material.opacity = g.shield > 0 ? 0.55 : 0.08;
        if (g.flash > 0) {
          g.flash -= dt;
          g.mesh.scale.setScalar(1.07);
        } else g.mesh.scale.setScalar(1);
        if (g.shieldRegenCd > 0) g.shieldRegenCd -= dt;
        else if (g.shield < g.maxShield) g.shield = Math.min(g.maxShield, g.shield + 3.2 * dt);
        g.label.position.set(g.pos.x, 10.5, g.pos.z);
        g.bar.group.position.set(g.pos.x, 8.2, g.pos.z);
        const frac = (g.shield + g.hull) / (g.maxShield + g.maxHull);
        g.bar.set(frac, g.shield > 0 ? 0xffcc55 : 0xff5d5d);
        g.bar.faceCamera(fx.camera);
        g.fireCd -= dt;
        if (dist < 135 && g.fireCd <= 0) {
          g.fireCd = 1.25 + Math.random() * 0.7;
          const lead = 0.3;
          const tx = ship.pos.x + ship.vel.x * lead - g.pos.x;
          const tz = ship.pos.z + ship.vel.z * lead - g.pos.z;
          fx.weapons.fireBolt(g.pos.x, 2.2, g.pos.z, tx, tz, 165, 7, false, 0xffaa44);
        }
      }
      void damagePlayer;
    },
    dispose() {
      for (const g of list) {
        scene.remove(g.mesh);
        scene.remove(g.label);
        scene.remove(g.bar.group);
      }
    },
  };
}
