// Screenshot staging: each shot is composed from real game objects in
// real play states — a guardian mid-fight, a scan pulse mid-expansion,
// a surveyor beside a crystal cluster, the shipyard mid-refit.

import * as THREE from 'three';
import { addLog } from './log.js';
import { showBanner } from './banner.js';
import { buildCreature } from './creatures.js';
import { makeHpBar } from './labels.js';
import { rngFor } from './rng.js';

export function createStager(game, helpers) {
  const { step, shipNearPlanet, aimAtGuardian } = helpers;
  const st = () => game.state;
  const input = game.input;

  function stageCover() {
    const s = st();
    const planet = s.system.planets.find((p) => p.guardians > 0) || s.system.planets[1];
    const pp = game.systemView.planetPos(planet, s.time);
    // Stage the frame along one axis: camera behind the Emberstar, the
    // guardian mid-frame against its planet, route line crossing between.
    const dirA = 0.85;
    const dir = { x: Math.sin(dirA), z: Math.cos(dirA) };
    const tan = { x: -dir.z, z: dir.x };
    const shipDist = planet.radius + 58;
    s.ship.pos = { x: pp.x + dir.x * shipDist, z: pp.z + dir.z * shipDist };
    s.ship.vel = { x: 0, z: 0 };
    s.targetPlanetId = planet.id;
    const g = game.guardians.list.find((x) => x.planetId === planet.id && x.alive);
    let gPos = { x: pp.x + dir.x * 30, z: pp.z + dir.z * 30 };
    if (g) {
      gPos = {
        x: pp.x + dir.x * g.orbitR + tan.x * 11,
        z: pp.z + dir.z * g.orbitR + tan.z * 11,
      };
      g.orbitAngle = Math.atan2(gPos.z - pp.z, gPos.x - pp.x);
      g.orbitSpeed = 0;
    }
    s.ship.angle = Math.atan2(gPos.x - s.ship.pos.x, gPos.z - s.ship.pos.z);
    step(4);
    game.actions.tryScan();
    input.press('Space');
    for (let i = 0; i < 115; i++) {
      if (g && g.alive) aimAtGuardian(g);
      step(1);
    }
    // Freeze mid-burst: trigger still down, bolts in flight, shield flaring.
    if (g && g.alive) { aimAtGuardian(g); gPos = { x: g.pos.x, z: g.pos.z }; }
    step(2);
    const r = planet.resources;
    showBanner('DISCOVERY', `${planet.name} — Fuel ${r.fuel} · Alloy ${r.alloy} · Tech ${r.tech}`, '#7dd7ff');
    const sp = s.ship.pos;
    const camPos = new THREE.Vector3(sp.x + dir.x * 16.5, 8.2, sp.z + dir.z * 16.5);
    const look = new THREE.Vector3(gPos.x + (pp.x - gPos.x) * 0.3, 2.6, gPos.z + (pp.z - gPos.z) * 0.3);
    game.cameraOverride = { pos: camPos, look };
    game.actions.render();
  }

  function stageSystem() {
    const s = st();
    // Ship outboard of a mid-system world, thrusting in toward it with the
    // star beyond: planet, route line, scan pulse and ship in one frame.
    const target = s.system.planets[2] || s.system.planets[0];
    const pp = game.systemView.planetPos(target, s.time);
    const outLen = Math.hypot(pp.x, pp.z) || 1;
    const out = { x: pp.x / outLen, z: pp.z / outLen };
    s.ship.pos = { x: pp.x + out.x * (target.radius + 62), z: pp.z + out.z * (target.radius + 62) };
    s.ship.vel = { x: 0, z: 0 };
    s.ship.angle = Math.atan2(pp.x - s.ship.pos.x, pp.z - s.ship.pos.z);
    s.targetPlanetId = target.id;
    input.press('KeyW');
    step(46);
    game.actions.tryScan();
    step(13);
    input.release('KeyW');
    input.endFrame();
    const sp = s.ship.pos;
    const fwd = { x: Math.sin(s.ship.angle), z: Math.cos(s.ship.angle) };
    const right = { x: -Math.cos(s.ship.angle), z: Math.sin(s.ship.angle) };
    game.cameraOverride = {
      pos: new THREE.Vector3(sp.x - fwd.x * 21 + right.x * 3.2, 9.5, sp.z - fwd.z * 21 + right.z * 3.2),
      look: new THREE.Vector3(pp.x, 2.5, pp.z),
    };
    game.actions.render();
  }

  function stageSurface() {
    const s = st();
    const planet = s.system.planets.find((p) => p.crashSite) || s.system.planets[0];
    shipNearPlanet(planet, 22);
    game.actions.tryLand();
    step(20);
    const iv = game.surfaceView.internals();
    // Find a clear vantage: avatar on a ring around the pad, camera behind
    // it facing the landed ship, no tree or rock blocking the sight line.
    const propPts = iv.terrain.props.children.map((c) => c.position);
    let spot = null;
    for (let a = 0; a < Math.PI * 2 && !spot; a += 0.35) {
      const ax = Math.cos(a) * 27;
      const az = Math.sin(a) * 27;
      const yaw = Math.atan2(ax, az);
      const camX = ax + Math.sin(yaw) * 11.4;
      const camZ = az + Math.cos(yaw) * 11.4;
      let clear = true;
      for (const p of propPts) {
        if (Math.hypot(p.x - camX, p.z - camZ) < 6.5) { clear = false; break; }
        for (let t = 0.15; t < 1; t += 0.17) {
          const sx = camX + (ax - camX) * t;
          const sz = camZ + (az - camZ) * t;
          if (Math.hypot(p.x - sx, p.z - sz) < 3.4) { clear = false; break; }
        }
        if (!clear) break;
      }
      if (clear) spot = { ax, az, yaw };
    }
    if (!spot) spot = { ax: 19, az: 19, yaw: Math.atan2(19, 19) };
    iv.avatar.x = spot.ax;
    iv.avatar.z = spot.az;
    const fwd = { x: -spot.ax / 27, z: -spot.az / 27 };
    const right = { x: -fwd.z, z: fwd.x };
    iv.avatar.angle = Math.atan2(fwd.x, fwd.z);
    const at = (f, r) => ({ x: spot.ax + fwd.x * f + right.x * r, z: spot.az + fwd.z * f + right.z * r });
    const node = iv.nodeViews.find((nv) => !nv.node.taken && nv.node.kind === 'bio') || iv.nodeViews[0];
    if (node) {
      const np = at(2.2, 3.4);
      node.node.x = np.x; node.node.z = np.z;
      node.mesh.position.set(np.x, iv.terrain.heightAt(np.x, np.z), np.z);
    }
    const place = (c, f, r, angle) => {
      if (!c) return;
      const p = at(f, r);
      c.pos.x = p.x; c.pos.z = p.z; c.angle = angle; c.wanderT = 99;
      c.mesh.position.set(p.x, iv.terrain.heightAt(p.x, p.z), p.z);
      c.mesh.rotation.y = angle;
    };
    const grazers = iv.creatures.list.filter((c) => c.kind === 'grazer');
    const chargers = iv.creatures.list.filter((c) => c.kind === 'charger');
    const spitters = iv.creatures.list.filter((c) => c.kind === 'spitter');
    // An apex silhouette near the ship, built from the real creature kit.
    const rng = rngFor(planet.seed, 0xa9e5, 1);
    const apexMesh = buildCreature('apex', rng);
    iv.terrain.mesh.parent.add(apexMesh);
    const bar = makeHpBar(5);
    bar.group.visible = false;
    iv.terrain.mesh.parent.add(bar.group);
    const apex = {
      kind: 'apex', name: 'Thornmaw', mesh: apexMesh, bar,
      pos: { x: 0, z: 0 }, home: { x: 0, z: 0 },
      hp: 150, maxHp: 150, angle: 0, wanderT: 99, fireCd: 99, hitCd: 0,
      chargeT: 0, walkPhase: 0, alive: true, flash: 0,
      stats: { hp: 150, speed: 6.5, dmg: 17, xp: 45, bio: 6 },
    };
    iv.creatures.list.push(apex);
    const placeAll = () => {
      place(grazers[0], 9, 4.5, -2.0);
      place(grazers[1], 15, 8, 2.8);
      place(chargers[0], 13, -5.5, 0.6);
      place(spitters[0], 19, 6.5, -0.9);
      place(apex, 25, -8.5, 2.2);
    };
    placeAll();
    s.ship.oxygen = 118;
    s.ship.suit = 92;
    addLog(s, 'Apex Thornmaw sighted on the ridge. Keeping distance.', 'warn');
    addLog(s, 'Harvested 4 Bio-Matter on Emberfall III.', 'loot');
    game.cameras.surface.yaw = spot.yaw;
    game.cameras.surface.pitch = 0.4;
    game.cameras.surface.dist = 13;
    game.surfaceView.setCamYaw(spot.yaw);
    step(2);
    placeAll();
    game.actions.render();
  }

  function stageShipyard() {
    const s = st();
    const planet = s.system.planets.find((p) => p.crashSite) || s.system.planets[0];
    shipNearPlanet(planet, 30);
    step(10);
    game.actions.openShipyard();
    s.systems.sensors = true;
    game.hud.renderShipyard(s, game.actions.yardActions, 'Sensors repaired and online. Guardian counts now show on planet plates.');
    game.actions.render();
  }

  return { stageCover, stageSystem, stageSurface, stageShipyard };
}
