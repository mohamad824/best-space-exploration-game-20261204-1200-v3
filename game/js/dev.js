// Dev hooks: deterministic drivers for playtests and screenshot staging.
// Every hook plays through the real mechanics — real bolts, real costs,
// real state changes — so a passing playtest means a working game.

import { snapshotState } from './state.js';
import { addLog } from './log.js';
import { clearBanners } from './banner.js';
import { createStager } from './dev-stage.js';

export function installDev(game) {
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message || e.error)));
  const origError = console.error.bind(console);
  console.error = (...args) => { errors.push(args.map(String).join(' ')); origError(...args); };

  const st = () => game.state;
  const input = game.input;

  function step(n = 1) {
    for (let i = 0; i < n; i++) {
      game.actions.step(game.STEP);
      input.endFrame();
    }
    game.actions.render();
  }

  function press(code) {
    input.press(code);
    step(1);
    input.release(code);
    input.endFrame();
  }

  function give(res) {
    for (const [k, v] of Object.entries(res)) st().resources[k] += v;
  }

  function shipNearPlanet(planet, dist = 30) {
    const pos = game.systemView.planetPos(planet, st().time);
    const a = Math.atan2(st().ship.pos.x - pos.x, st().ship.pos.z - pos.z);
    st().ship.pos = { x: pos.x + Math.sin(a) * (planet.radius + dist), z: pos.z + Math.cos(a) * (planet.radius + dist) };
    st().ship.vel = { x: 0, z: 0 };
    st().ship.angle = Math.atan2(pos.x - st().ship.pos.x, pos.z - st().ship.pos.z);
    st().targetPlanetId = planet.id;
    return pos;
  }

  function aimAtGuardian(g) {
    st().ship.angle = Math.atan2(g.pos.x - st().ship.pos.x, g.pos.z - st().ship.pos.z);
  }

  function followGuardian(g, dist = 34) {
    const pp = game.systemView.planetPos(g.planet, st().time);
    const dx = g.pos.x - pp.x;
    const dz = g.pos.z - pp.z;
    const len = Math.hypot(dx, dz) || 1;
    st().ship.pos = { x: g.pos.x + (dx / len) * dist, z: g.pos.z + (dz / len) * dist };
    st().ship.vel = { x: 0, z: 0 };
    aimAtGuardian(g);
  }

  const dev = {
    errors,
    counts() {
      return { stars: game.galaxy.starCount, planets: game.galaxy.planetCount, seed: game.galaxy.seed };
    },
    state() {
      const snap = snapshotState(st());
      snap.guardians = game.guardians ? game.guardians.list.map((g) => ({
        name: g.name, planetId: g.planetId, alive: g.alive,
        hp: Math.round(g.shield + g.hull), maxHp: g.maxShield + g.maxHull,
      })) : [];
      snap.dronesAlive = game.drones ? game.drones.list.filter((d) => d.alive).length : 0;
      if (st().mode === 'surface') {
        const iv = game.surfaceView.internals();
        snap.avatar = { x: Math.round(iv.avatar.x), z: Math.round(iv.avatar.z) };
        snap.creaturesAlive = iv.creatures.list.filter((c) => c.alive).length;
        snap.nodesLeft = iv.nodeViews.filter((nv) => !nv.node.taken).length;
      }
      return snap;
    },
    step,
    press,
    give,
    start() {
      game.actions.startGame();
      step(30);
      return dev.state();
    },
    reset() {
      game.actions.resetGame();
      game.cameraOverride = null;
      game.shotMode = null;
      step(2);
      return dev.state();
    },
    repair(id) {
      game.actions.yardActions.repair(id);
      step(2);
      return dev.state();
    },
    build(id) {
      game.actions.yardActions.build(id);
      step(2);
      return dev.state();
    },
    refine() {
      game.actions.yardActions.refine();
      step(2);
      return dev.state();
    },
    jumpTo(starId) {
      st().selectedStarId = starId;
      const before = { star: st().starId, fuel: st().ship.fuel };
      game.actions.tryJump();
      step(30);
      return { before, after: dev.state() };
    },
    nearestStarId() {
      let best = null;
      let bestD = Infinity;
      const me = game.galaxy.stars[st().starId];
      for (const s of game.galaxy.stars) {
        if (s.id === st().starId || s.planets < 3) continue;
        const d = Math.hypot(s.x - me.x, s.z - me.z);
        if (d < bestD) { bestD = d; best = s.id; }
      }
      return best;
    },
    scanNearest() {
      const planet = st().system.planets.find((p) => !p.scanned) || st().system.planets[0];
      shipNearPlanet(planet, 26);
      const before = st().counters.scans;
      game.actions.tryScan();
      step(40);
      return { planet: planet.name, scansBefore: before, scansAfter: st().counters.scans, state: dev.state() };
    },
    fightGuardian(maxSteps = 2400) {
      const planet = st().system.planets.find((p) => game.guardians.aliveFor(p.id) > 0);
      if (!planet) return { error: 'no guarded planet in system' };
      shipNearPlanet(planet, 40);
      step(5);
      const g0 = game.guardians.list.find((g) => g.planetId === planet.id && g.alive);
      const hpStart = g0.shield + g0.hull;
      let hpAfterBurst = hpStart;
      let steps = 0;
      input.press('Space');
      while (steps < maxSteps && game.guardians.aliveFor(planet.id) > 0 && !st().flags.lost) {
        const g = game.guardians.list.find((x) => x.planetId === planet.id && x.alive);
        followGuardian(g, 34);
        step(1);
        steps++;
        if (steps === 150) hpAfterBurst = g0.shield + g0.hull;
      }
      input.release('Space');
      input.endFrame();
      step(30);
      return {
        planet: planet.name,
        hpStart, hpAfterBurst,
        guardsLeft: game.guardians.aliveFor(planet.id),
        steps,
        state: dev.state(),
      };
    },
    land() {
      const planet = st().system.planets.find((p) => p.landable && game.guardians.aliveFor(p.id) === 0);
      if (!planet) return { error: 'no landable planet' };
      shipNearPlanet(planet, 22);
      game.actions.tryLand();
      step(30);
      return { planet: planet.name, state: dev.state() };
    },
    liftoff() {
      const iv = game.surfaceView.internals();
      iv.avatar.x = 3;
      iv.avatar.z = 4;
      step(3);
      press('KeyL');
      step(10);
      return dev.state();
    },
    harvest() {
      const iv = game.surfaceView.internals();
      const nv = iv.nodeViews.find((n) => !n.node.taken);
      if (!nv) return { error: 'no nodes left' };
      iv.avatar.x = nv.node.x + 2.5;
      iv.avatar.z = nv.node.z + 1.5;
      const before = { ...st().resources };
      input.press('KeyE');
      step(95);
      input.release('KeyE');
      input.endFrame();
      step(5);
      return { kind: nv.node.kind, before, after: { ...st().resources }, state: dev.state() };
    },
    stageShot(name) {
      game.actions.resetGame();
      game.actions.startGame();
      const s = st();
      clearBanners();
      // A mid-game captain: levelled, partly repaired, well stocked.
      s.level = 4;
      s.xp = 120;
      s.skills = { survival: 1, engineering: 1, combat: 1 };
      s.skillPoints = 1;
      s.resources = { fuelCrystal: 6, alloy: 9, bio: 7, tech: 3 };
      s.systems.hull = true;
      s.systems.engine = true;
      s.systems.life = true;
      s.systems.weapons = true;
      s.systems.shields = true;
      s.modules.engine2 = true;
      s.ship.hull = 100;
      s.ship.shield = 60;
      s.ship.fuel = 88;
      s.sol = 11.4;
      s.counters = { scans: 4, guardianKills: 1, droneKills: 3, repairs: 5, modulesBuilt: 1, landings: 2, harvests: 9, creatureKills: 4 };
      s.questIndex = 3;
      s.log = [];
      addLog(s, 'Surveyed Emberfall II (Jungle): Bio-Matter ×6, Alloy ×3.', 'discovery');
      addLog(s, 'Guardian Vessath Prime destroyed. Tech Core drifting free.', 'combat');
      addLog(s, 'Harvested 4 Fuel Crystal on Emberfall III.', 'loot');
      addLog(s, 'Weapons repaired and online.', 'repair');
      addLog(s, 'First landing on Emberfall III. The ground team logs a new world.', 'discovery');

      const stager = createStager(game, { step, shipNearPlanet, aimAtGuardian });
      if (name === 'cover') stager.stageCover();
      else if (name === 'system') stager.stageSystem();
      else if (name === 'surface') stager.stageSurface();
      else if (name === 'shipyard') stager.stageShipyard();

      game.shotMode = name;
      game.actions.render();
      window.__shotReady = name;
      return dev.state();
    },
  };

  window.__dev = dev;
  window.__game = game;
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) {
    setTimeout(() => dev.stageShot(shot), 60);
  }
}
