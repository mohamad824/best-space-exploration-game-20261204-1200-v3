// The surface survey: walk the terrain, breathe the oxygen budget,
// harvest crystal clusters, and mind the fauna. The landed Emberstar
// is home base — air, safety and liftoff all live at the pad.

import * as THREE from 'three';
import { buildTerrain } from './surface-gen.js';
import { buildCrystalNode, RESOURCE_INFO } from './resources.js';
import { createCreatures } from './creatures.js';
import { buildAvatar, buildLandedShip } from './ship-models.js';
import { makeGlowSprite } from './labels.js';
import { deriveStats } from './systems.js';
import { rngFor } from './rng.js';

const RES_KEY = { fuel: 'fuelCrystal', alloy: 'alloy', bio: 'bio', tech: 'tech' };

export function createSurfaceView() {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x2a2418, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.1);
  sun.position.set(120, 180, 60);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  let root = null;
  let terrain = null;
  let creatures = null;
  let avatar = null;
  let shipMesh = null;
  let nodeViews = [];
  let planet = null;
  let cur = null;
  let camYaw = 0;
  const av = { x: 4, z: 9, angle: 0, walkPhase: 0, moving: false };
  let fireCd = 0;
  let channel = 0;
  let channelNode = null;
  let lastHitLog = -10;
  let time = 0;

  function blobShadow(scale) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(scale, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  return {
    scene,
    setCamYaw(yaw) { camYaw = yaw; },
    heightAt(x, z) { return terrain ? terrain.heightAt(x, z) : 0; },
    avatarPos() {
      return { x: av.x, y: terrain ? terrain.heightAt(av.x, av.z) : 0, z: av.z };
    },
    internals() {
      return { avatar: av, creatures, nodeViews, terrain, planet, shipMesh };
    },
    loadSurface(pl, state, hooks) {
      planet = pl;
      cur = { state, hooks };
      if (root) scene.remove(root);
      root = new THREE.Group();
      scene.add(root);
      terrain = buildTerrain(pl);
      root.add(terrain.mesh, terrain.props);
      scene.background = new THREE.Color(terrain.palette.sky);
      scene.fog = new THREE.Fog(terrain.palette.fog, 130, 460);
      sun.color.setHex(terrain.palette.sun);
      hemi.color.setHex(terrain.palette.sky);

      // Sun disc + a pale moon for sky interest.
      const sunSprite = makeGlowSprite(terrain.palette.sun, 90);
      sunSprite.position.set(300, 260, -420);
      root.add(sunSprite);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe8ecf2 }));
      moon.position.set(-320, 200, -380);
      root.add(moon);

      shipMesh = buildLandedShip();
      shipMesh.position.set(0, terrain.heightAt(0, 0) + 2.6, 0);
      shipMesh.rotation.y = 0.5;
      root.add(shipMesh);
      const shipShadow = blobShadow(9);
      shipShadow.position.set(0, terrain.heightAt(0, 0) + 0.15, 0);
      root.add(shipShadow);

      avatar = buildAvatar();
      av.x = 5;
      av.z = 10;
      av.angle = Math.PI;
      root.add(avatar);
      const avShadow = blobShadow(0.9);
      avShadow.name = 'avShadow';
      root.add(avShadow);

      const rng = rngFor(pl.seed, 0xc215, 2);
      nodeViews = terrain.nodes.map((node) => {
        const mesh = buildCrystalNode(node.kind, rng);
        mesh.position.set(node.x, terrain.heightAt(node.x, node.z), node.z);
        root.add(mesh);
        return { node, mesh };
      });

      creatures = createCreatures(root, terrain.spawns, pl, terrain.heightAt);
      channel = 0;
      channelNode = null;
      state.ship.suit = 100;
    },
    boltHit(bolt, fx) {
      if (!terrain || !cur) return false;
      if (bolt.fromPlayer) {
        const hit = creatures.hitTest(bolt.x, bolt.y, bolt.z, bolt.damage, fx, (c) => this.onCreatureKill(c, fx));
        if (hit) return true;
      } else {
        const ay = terrain.heightAt(av.x, av.z);
        const dx = bolt.x - av.x;
        const dz = bolt.z - av.z;
        if (dx * dx + dz * dz < 2.6 && Math.abs(bolt.y - (ay + 1.2)) < 1.9) {
          this.hurtSuit(bolt.damage, fx, null);
          return true;
        }
      }
      if (bolt.y < terrain.heightAt(bolt.x, bolt.z) + 0.2) {
        fx.particles.burst(bolt.x, bolt.y + 0.3, bolt.z, 0xd8c8a8, 5, 6, 0.35, 1.2);
        return true;
      }
      return false;
    },
    hurtSuit(dmg, fx, creature) {
      const { state, hooks } = cur;
      state.ship.suit = Math.max(0, state.ship.suit - dmg);
      const ay = terrain.heightAt(av.x, av.z);
      fx.particles.burst(av.x, ay + 1.3, av.z, 0xff8855, 8, 8, 0.4, 1.4);
      hooks.sfx('hit');
      if (creature && time - lastHitLog > 2.5) {
        lastHitLog = time;
        hooks.log(`The ${creature.name} slams your suit. Integrity ${Math.ceil(state.ship.suit)}%.`, 'warn');
      }
    },
    onCreatureKill(c, fx) {
      const { state, hooks } = cur;
      state.counters.creatureKills++;
      state.resources.bio += c.stats.bio;
      let extra = '';
      if (c.kind === 'apex') {
        state.resources.tech += 1;
        extra = ' A Tech Core glitters in the remains.';
        hooks.banner('APEX DOWN', `${c.name} brought down`, '#ff6fe0');
      }
      hooks.log(`Brought down the ${c.name}. +${c.stats.bio} Bio-Matter.${extra}`, 'combat');
      hooks.xp(c.stats.xp);
      hooks.sfx('explosion');
      void fx;
    },
    update(state, dt, input, fx, hooks) {
      cur = { state, hooks };
      time += dt;
      const stats = deriveStats(state);
      const events = { prompt: '', liftoff: false, suitDown: false };
      if (!terrain) return events;

      // Movement relative to the camera.
      const fwd = { x: -Math.sin(camYaw), z: -Math.cos(camYaw) };
      const right = { x: -fwd.z, z: fwd.x };
      let mx = 0;
      let mz = 0;
      if (input.down('KeyW') || input.down('ArrowUp')) { mx += fwd.x; mz += fwd.z; }
      if (input.down('KeyS') || input.down('ArrowDown')) { mx -= fwd.x; mz -= fwd.z; }
      if (input.down('KeyD') || input.down('ArrowRight')) { mx += right.x; mz += right.z; }
      if (input.down('KeyA') || input.down('ArrowLeft')) { mx -= right.x; mz -= right.z; }
      const sprint = input.down('ShiftLeft') || input.down('ShiftRight');
      const speed = sprint ? 14.5 : 9.5;
      av.moving = mx !== 0 || mz !== 0;
      if (av.moving) {
        const len = Math.hypot(mx, mz);
        av.x += (mx / len) * speed * dt;
        av.z += (mz / len) * speed * dt;
        av.angle = Math.atan2(mx, mz);
        av.walkPhase += dt * speed * 1.35;
      }
      const r = Math.hypot(av.x, av.z);
      if (r > 238) { av.x *= 238 / r; av.z *= 238 / r; }
      const ay = terrain.heightAt(av.x, av.z);
      avatar.position.set(av.x, ay, av.z);
      avatar.rotation.y = av.angle;
      const swing = av.moving ? Math.sin(av.walkPhase) * 0.6 : 0;
      avatar.userData.legL.rotation.x = swing;
      avatar.userData.legR.rotation.x = -swing;
      avatar.userData.armL.rotation.x = -swing * 0.8;
      avatar.userData.armR.rotation.x = swing * 0.8;
      const shadow = root.getObjectByName('avShadow');
      if (shadow) shadow.position.set(av.x, ay + 0.12, av.z);

      // Oxygen: the clock on every walk.
      const distShip = Math.hypot(av.x, av.z);
      if (distShip < 11) {
        state.ship.oxygen = Math.min(stats.maxOxygen, state.ship.oxygen + 30 * dt);
        state.ship.suit = Math.min(100, state.ship.suit + 5 * dt);
      } else {
        state.ship.oxygen = Math.max(0, state.ship.oxygen - stats.oxygenDrain * (sprint ? 1.5 : 1) * dt);
      }
      if (state.ship.oxygen <= 0) state.ship.suit = Math.max(0, state.ship.suit - 5 * dt);
      if (state.ship.suit <= 0) events.suitDown = true;

      // Blaster.
      fireCd = Math.max(0, fireCd - dt);
      if ((input.down('Space') || input.mouse.down) && fireCd <= 0) {
        fireCd = 0.24;
        let best = null;
        let bestD = 62;
        for (const c of creatures.list) {
          if (!c.alive) continue;
          const d = Math.hypot(c.pos.x - av.x, c.pos.z - av.z);
          if (d < bestD) { bestD = d; best = c; }
        }
        let dx;
        let dz;
        let dy = 0;
        if (best) {
          dx = best.pos.x - av.x;
          dz = best.pos.z - av.z;
          dy = (terrain.heightAt(best.pos.x, best.pos.z) + 1.3) - (ay + 1.4);
          av.angle = Math.atan2(dx, dz);
        } else {
          dx = Math.sin(av.angle);
          dz = Math.cos(av.angle);
        }
        fx.weapons.fireBolt(av.x, ay + 1.4, av.z, dx, dz, 95, stats.blasterDamage, true, 0x7dd7ff, dy);
        hooks.sfx('laser');
      }

      // Creatures.
      creatures.update(dt, { x: av.x, y: ay, z: av.z }, fx, (dmg, c) => this.hurtSuit(dmg, fx, c), null);

      // Harvesting.
      let nearest = null;
      let nearestD = 5.2;
      for (const nv of nodeViews) {
        if (nv.node.taken) continue;
        const d = Math.hypot(nv.node.x - av.x, nv.node.z - av.z);
        if (d < nearestD) { nearestD = d; nearest = nv; }
        const pulse = 1 + Math.sin(time * 2.4 + nv.node.x) * 0.1;
        nv.mesh.userData.glow.scale.set(6.5 * pulse, 6.5 * pulse, 1);
      }
      if (nearest) {
        const info = RESOURCE_INFO[nearest.node.kind];
        if (input.down('KeyE')) {
          if (channelNode !== nearest) { channelNode = nearest; channel = 0; }
          channel += dt;
          events.prompt = `Harvesting ${info.name}… ${Math.floor((channel / 1.1) * 100)}%`;
          if (channel >= 1.1) {
            const gain = Math.max(1, Math.round(nearest.node.amount * stats.yieldMul));
            state.resources[RES_KEY[nearest.node.kind]] += gain;
            state.counters.harvests++;
            hooks.log(`Harvested ${gain} ${info.name} on ${planet.name}.`, 'loot');
            hooks.xp(6);
            hooks.sfx('harvest');
            const ny = terrain.heightAt(nearest.node.x, nearest.node.z);
            fx.particles.burst(nearest.node.x, ny + 1.6, nearest.node.z, info.color, 22, 9, 0.8, 1.8);
            nearest.node.taken = true;
            root.remove(nearest.mesh);
            channel = 0;
            channelNode = null;
          }
        } else {
          channel = 0;
          channelNode = null;
          events.prompt = `[E] Harvest ${info.name} ×${nearest.node.amount}`;
        }
      } else if (distShip < 11) {
        events.prompt = '[L] Lift off · oxygen refilling';
        if (input.hit('KeyL')) events.liftoff = true;
      } else if (state.ship.oxygen < 30) {
        events.prompt = 'Oxygen low — return to the ship';
      } else {
        events.prompt = 'Find glowing crystals · [E] harvest · drag mouse to look';
      }
      return events;
    },
  };
}
