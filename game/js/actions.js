// Player actions and their consequences: jumps, scans, landings, combat
// outcomes, pickups, repairs and builds — every verb the game offers,
// wired to the state it changes.

import { generateSystem } from './planet-gen.js';
import { jumpCost } from './galaxy-gen.js';
import { createState } from './state.js';
import { saveGame } from './save.js';
import { addLog } from './log.js';
import { showBanner } from './banner.js';
import { createDrones } from './drones.js';
import { createGuardians } from './guardians.js';
import { scanPlanet } from './scan.js';
import { deriveStats, repairSystem } from './systems.js';
import { buildModule } from './modules.js';
import { checkQuests } from './quests.js';
import { addXp, spendSkill } from './skills.js';
import { advanceTime } from './storm.js';
import { sfx, initAudio } from './audio.js';

export function createActions(game) {
  const { galaxy, hud } = game;
  const st = () => game.state;

  game.fxHooks = {
    log: (text, kind) => addLog(game.state, text, kind),
    banner: (main, sub, color) => showBanner(main, sub, color),
    sfx: (name) => sfx(name),
    xp: (n) => addXp(game.state, n, game.fxHooks),
  };

  function loadSystemIntoView() {
    const s = st();
    s.system = generateSystem(galaxy, s.starId);
    game.systemView.loadSystem(s.system, s);
    if (game.drones) game.drones.dispose();
    if (game.guardians) game.guardians.dispose();
    game.drones = createDrones(game.systemView.scene, s.system, s);
    game.guardians = createGuardians(game.systemView.scene, s.system, s);
    game.pickups = [];
    s.targetPlanetId = s.system.planets.length ? s.system.planets[0].id : null;
  }

  function resetGame() {
    game.state = createState(galaxy);
    game.stormWarned = {};
    loadSystemIntoView();
    const s = st();
    const home = s.system.planets.find((p) => p.crashSite) || s.system.planets[0];
    const hp = game.systemView.planetPos(home, 0);
    s.ship.pos = { x: hp.x + home.radius + 30, z: hp.z + 10 };
    s.ship.angle = Math.atan2(hp.x - s.ship.pos.x, hp.z - s.ship.pos.z);
    s.targetPlanetId = home.id;
  }

  function startGame() {
    const s = st();
    if (s.mode !== 'title') return;
    initAudio();
    s.mode = 'system';
    hud.hideTitle();
    addLog(s, 'Crash landing survived. The Emberstar is crippled but flying.', 'story');
    addLog(s, 'A system-wide storm wall reaches us in 30 sols.', 'warn');
    addLog(s, 'Repair the ship, gather resources, build the Extraction Beacon.', 'story');
    showBanner('EMBERSTAR DOWN', '30 sols until the storm wall arrives', '#ffb347');
    sfx('discovery');
  }








  function tryJump() {
    const s = st();
    if (s.selectedStarId === null || s.selectedStarId === s.starId) return;
    const stats = deriveStats(s);
    if (!s.systems.engine) {
      addLog(s, 'Jump refused: the Engine is still wrecked. Repair it first.', 'warn');
      sfx('deny');
      return;
    }
    const cost = jumpCost(galaxy, s.starId, s.selectedStarId, stats.jumpMul);
    if (s.ship.fuel < cost.fuel) {
      addLog(s, `Jump refused: needs ${cost.fuel} fuel, tank holds ${Math.floor(s.ship.fuel)}.`, 'warn');
      sfx('deny');
      return;
    }
    s.ship.fuel -= cost.fuel;
    s.surface = null;
    s.starId = s.selectedStarId;
    advanceTime(s, cost.sols * 75);
    loadSystemIntoView();
    const star = galaxy.stars[s.starId];
    s.ship.pos = { x: -260, z: 120 };
    s.ship.vel = { x: 0, z: 0 };
    s.mode = 'system';
    addLog(s, `Jump complete: ${star.name} system. ${cost.fuel} fuel burned, ${cost.sols} sol${cost.sols > 1 ? 's' : ''} passed.`, 'story');
    showBanner(star.name.toUpperCase(), `${s.system.planets.length} planets charted`, '#7dd7ff');
    sfx('jump');
    saveGame(s);
  }

  function nearestPlanet(maxDist) {
    const s = st();
    let best = null;
    let bestD = maxDist;
    for (const p of s.system.planets) {
      const pos = game.systemView.planetPos(p, s.time);
      const d = Math.hypot(pos.x - s.ship.pos.x, pos.z - s.ship.pos.z) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { planet: best, dist: bestD };
  }

  function tryScan() {
    const s = st();
    const stats = deriveStats(s);
    // Scan the targeted planet when it is in range; otherwise the nearest one.
    let planet = null;
    const target = s.system.planets.find((p) => p.id === s.targetPlanetId);
    if (target) {
      const tp = game.systemView.planetPos(target, s.time);
      const td = Math.hypot(tp.x - s.ship.pos.x, tp.z - s.ship.pos.z) - target.radius;
      if (td <= stats.scanRange) planet = target;
    }
    if (!planet) planet = nearestPlanet(stats.scanRange).planet;
    if (!planet) {
      addLog(s, 'Scan found nothing in range. Fly closer to a planet.', 'warn');
      return;
    }
    s.targetPlanetId = planet.id;
    const pos = game.systemView.planetPos(planet, s.time);
    game.sysFx.scanPulse.fire(s.ship.pos.x, s.ship.pos.z, pos.x, pos.z, planet.radius);
    scanPlanet(s, planet, game.fxHooks);
    checkQuests(s, game.fxHooks);
  }

  function tryLand() {
    const s = st();
    const { planet } = nearestPlanet(40);
    if (!planet) return;
    if (!planet.landable) {
      addLog(s, `${planet.name} is a gas giant. No surface to land on.`, 'warn');
      sfx('deny');
      return;
    }
    const guards = game.guardians.aliveFor(planet.id);
    if (guards > 0) {
      addLog(s, `Landing blocked: ${guards} guardian ship${guards > 1 ? 's' : ''} hold ${planet.name}. Destroy them first.`, 'warn');
      showBanner('LANDING BLOCKED', 'Guardian ships hold this planet', '#ff7d7d');
      sfx('deny');
      return;
    }
    s.surface = { planetId: planet.id };
    game.surfaceView.loadSurface(planet, s, game.fxHooks);
    s.mode = 'surface';
    s.ship.oxygen = deriveStats(s).maxOxygen;
    if (!planet.landed) {
      planet.landed = true;
      s.counters.landings++;
      addLog(s, `First landing on ${planet.name}. The ground team logs a new world.`, 'discovery');
      showBanner(planet.name.toUpperCase(), 'First landing — surface survey begins', '#7dd7ff');
      addXp(s, 30, game.fxHooks);
    } else {
      addLog(s, `Touched down on ${planet.name}.`, 'story');
    }
    sfx('land');
    saveGame(s);
  }

  function liftoff() {
    const s = st();
    const planet = s.system.planets.find((p) => p.id === s.surface.planetId);
    const pos = game.systemView.planetPos(planet, s.time);
    s.ship.pos = { x: pos.x + planet.radius + 24, z: pos.z };
    s.ship.vel = { x: 0, z: 0 };
    s.surface = null;
    s.mode = 'system';
    addLog(s, `Lifted off from ${planet.name}. Oxygen tanks refilled.`, 'story');
    sfx('jump');
    saveGame(s);
  }


  // T cycles the route-line target through the system's planets, so the
  // player can plot a course to a specific world instead of the nearest one.
  function cycleTarget() {
    const s = st();
    const planets = s.system.planets;
    if (!planets.length) return;
    const idx = planets.findIndex((p) => p.id === s.targetPlanetId);
    const next = planets[(idx + 1) % planets.length];
    s.targetPlanetId = next.id;
    const pos = game.systemView.planetPos(next, s.time);
    const dist = Math.round(Math.hypot(pos.x - s.ship.pos.x, pos.z - s.ship.pos.z));
    addLog(s, `Course plotted to ${next.name} (${next.typeLabel}), ${dist} units out.`, 'info');
    sfx('ui');
  }

  function openShipyard() {
    const s = st();
    if (s.mode === 'shipyard' || s.mode === 'title' || s.mode === 'won' || s.mode === 'lost') return;
    s.prevMode = s.mode;
    s.mode = 'shipyard';
    hud.renderShipyard(s, yardActions);
    sfx('ui');
  }

  function closeShipyard() {
    const s = st();
    s.mode = s.prevMode || 'system';
    hud.hideShipyard();
    sfx('ui');
  }

  const yardActions = {
    repair: (id) => {
      const r = repairSystem(st(), id);
      if (r.ok) {
        addLog(st(), r.msg, 'repair');
        showBanner('SYSTEM REPAIRED', r.msg, '#7dffb0');
        addXp(st(), 25, game.fxHooks);
        checkQuests(st(), game.fxHooks);
        sfx('repair');
      } else sfx('deny');
      hud.renderShipyard(st(), yardActions, r.msg);
      saveGame(st());
    },
    build: (id) => {
      const r = buildModule(st(), id);
      if (r.ok) {
        addLog(st(), r.msg, 'build');
        showBanner('MODULE ONLINE', r.msg, '#7dd7ff');
        addXp(st(), 40, game.fxHooks);
        checkQuests(st(), game.fxHooks);
        sfx('build');
        if (id === 'beacon') { closeShipyard(); game.actions.winGame(); return; }
      } else sfx('deny');
      hud.renderShipyard(st(), yardActions, r.msg);
      saveGame(st());
    },
    skill: (name) => {
      if (spendSkill(st(), name)) {
        addLog(st(), `${name} skill raised to ${st().skills[name]}.`, 'build');
        sfx('build');
      } else sfx('deny');
      hud.renderShipyard(st(), yardActions);
    },
    refine: () => {
      const s = st();
      const stats = deriveStats(s);
      if (s.resources.fuelCrystal > 0 && s.ship.fuel < stats.maxFuel) {
        s.resources.fuelCrystal--;
        s.ship.fuel = Math.min(stats.maxFuel, s.ship.fuel + 15);
        addLog(s, 'Refined 1 Fuel Crystal into 15 fuel.', 'repair');
        sfx('repair');
      } else sfx('deny');
      hud.renderShipyard(s, yardActions);
    },
    close: () => closeShipyard(),
  };

  return {
    loadSystemIntoView, resetGame, startGame, tryJump, nearestPlanet,
    tryScan, tryLand, liftoff, cycleTarget,
    openShipyard, closeShipyard, yardActions,
  };
}
