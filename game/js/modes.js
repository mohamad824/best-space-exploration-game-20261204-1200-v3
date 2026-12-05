// The three play modes stepped each tick: system flight with combat,
// the galaxy chart, and the surface survey. Input becomes action here.

import { stepShip } from './ship-physics.js';
import { deriveStats } from './systems.js';
import { addLog } from './log.js';
import { showBanner } from './banner.js';
import { sfx } from './audio.js';

export function createModes(game) {
  const { input, hud, galaxy } = game;
  const st = () => game.state;
  const act = () => game.actions;

  function updatePromptSystem(planet, dist) {
    const s = st();
    // The prompt speaks for the targeted planet when it is the focus of flight.
    const target = s.system.planets.find((p) => p.id === s.targetPlanetId);
    if (target) {
      const tp = game.systemView.planetPos(target, s.time);
      const td = Math.hypot(tp.x - s.ship.pos.x, tp.z - s.ship.pos.z) - target.radius;
      if (td < 130) { planet = target; dist = td; }
    }
    if (!planet) { hud.setPrompt(''); return; }
    const guards = game.guardians.aliveFor(planet.id);
    let text = '';
    if (dist < 40) {
      if (!planet.landable) text = `${planet.name} — gas giant, scan only`;
      else if (guards > 0) text = `${planet.name} — ${guards} guardian${guards > 1 ? 's' : ''} block landing · [Space] fire`;
      else text = `[L] Land on ${planet.name} · [F] Scan`;
    } else if (dist < deriveStats(s).scanRange) {
      text = `[F] Scan ${planet.name}`;
    } else {
      text = `Nearest: ${planet.name} — fly closer to scan`;
    }
    hud.setPrompt(text);
  }

  function stepSystem(dt) {
    const s = st();
    const stats = deriveStats(s);
    stepShip(s, input, dt, game.sysFx.particles, stats);
    game.fireCd = Math.max(0, game.fireCd - dt);
    if (input.down('Space') || input.mouse.down) act().fireShipWeapon();

    const collide = (bolt) => {
      if (bolt.fromPlayer) {
        if (game.guardians.hitTest(bolt.x, bolt.z, bolt.damage, game.sysFx, act().onGuardianDeath)) return true;
        return game.drones.hitTest(bolt.x, bolt.z, bolt.damage, game.sysFx, act().onDroneDeath);
      }
      const dx = bolt.x - s.ship.pos.x;
      const dz = bolt.z - s.ship.pos.z;
      if (dx * dx + dz * dz < 20) {
        act().damageShip(bolt.damage);
        return true;
      }
      return false;
    };
    game.sysFx.weapons.update(dt, collide);
    game.drones.update(dt, s, game.sysFx, (dmg) => act().damageShip(dmg));
    game.guardians.update(dt, s, game.sysFx, (dmg) => act().damageShip(dmg), (p, t) => game.systemView.planetPos(p, t));
    game.sysFx.particles.update(dt);
    game.sysFx.scanPulse.update(dt);
    act().collectPickups(dt);

    if (game.shieldRegenCd > 0) game.shieldRegenCd -= dt;
    else if (s.ship.shield < stats.maxShield) {
      s.ship.shield = Math.min(stats.maxShield, s.ship.shield + stats.shieldRegen * dt);
    }

    const { planet, dist } = act().nearestPlanet(400);
    // Keep the player's chosen target (T key) until it falls far behind.
    const curTarget = s.system.planets.find((p) => p.id === s.targetPlanetId);
    let targetFar = !curTarget;
    if (curTarget) {
      const tp = game.systemView.planetPos(curTarget, s.time);
      targetFar = Math.hypot(tp.x - s.ship.pos.x, tp.z - s.ship.pos.z) - curTarget.radius > 260;
    }
    if (planet && targetFar) s.targetPlanetId = planet.id;
    game.systemView.update(s, dt, game.guardians);

    if (input.hit('KeyF')) act().tryScan();
    if (input.hit('KeyL')) act().tryLand();
    if (input.hit('KeyG')) { s.mode = 'galaxy'; sfx('ui'); }
    if (input.hit('KeyB')) act().openShipyard();
    if (input.hit('KeyT')) act().cycleTarget();
    updatePromptSystem(planet, dist);
  }

  function stepGalaxy(dt) {
    const s = st();
    game.galaxyView.update(s, dt, input, game.cameras.galaxy);
    if (input.mouse.clicked) {
      const id = game.galaxyView.pick(input.mouse.ndc, game.cameras.galaxy.camera);
      if (id !== null && id !== undefined) {
        s.selectedStarId = id;
        game.galaxyView.setRoute(s.starId, id);
        sfx('ui');
      }
    }
    if (input.hit('Enter') || hud.jumpClicked()) act().tryJump();
    if (input.hit('KeyG') || input.hit('Escape')) { s.mode = 'system'; sfx('ui'); }
    if (input.hit('KeyB')) act().openShipyard();
    hud.updateGalaxyPanel(s, galaxy);
  }

  function stepSurface(dt) {
    const s = st();
    const events = game.surfaceView.update(s, dt, input, game.surfFx, game.fxHooks);
    game.surfFx.particles.update(dt);
    game.surfFx.weapons.update(dt, (bolt) => game.surfaceView.boltHit(bolt, game.surfFx));
    if (events.liftoff) act().liftoff();
    if (events.suitDown) {
      s.resources.alloy = Math.max(0, s.resources.alloy - 1);
      addLog(s, 'Suit breach! Emergency recall dragged you back to the ship.', 'warn');
      showBanner('SUIT BREACH', 'Emergency recall — some cargo lost', '#ff7d7d');
      act().damageShip(8);
      act().liftoff();
    }
    if (input.hit('KeyB')) act().openShipyard();
    hud.setPrompt(events.prompt || '');
  }

  return { stepSystem, stepGalaxy, stepSurface };
}
