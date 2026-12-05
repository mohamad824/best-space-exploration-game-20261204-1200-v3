// Combat outcomes: damage to the Emberstar, victory and defeat, pickups
// drifting from wreckage, and the ship's guns.

import { addLog } from './log.js';
import { showBanner } from './banner.js';
import { deriveStats } from './systems.js';
import { checkQuests } from './quests.js';
import { addXp } from './skills.js';
import { clearSave } from './save.js';
import { sfx } from './audio.js';

export function createCombat(game) {
  const { hud } = game;
  const st = () => game.state;

  function damageShip(dmg) {
    const s = st();
    game.shieldRegenCd = 4;
    let left = dmg;
    if (s.ship.shield > 0) {
      const absorbed = Math.min(s.ship.shield, left);
      s.ship.shield -= absorbed;
      left -= absorbed;
    }
    if (left > 0) s.ship.hull -= left;
    game.sysFx.particles.burst(s.ship.pos.x, 2, s.ship.pos.z, 0xff8855, 10, 14, 0.5, 1.6);
    sfx('hit');
    if (s.ship.hull <= 0 && !s.flags.lost) {
      s.ship.hull = 0;
      loseGame('hull');
    }
  }

  function loseGame(reason) {
    const s = st();
    s.flags.lost = reason;
    s.mode = 'lost';
    sfx('explosion');
    game.sysFx.particles.burst(s.ship.pos.x, 3, s.ship.pos.z, 0xffcc66, 90, 30, 1.6, 3);
    hud.showEnd(s, false, reason);
    clearSave();
  }

  function winGame() {
    const s = st();
    s.flags.won = true;
    s.mode = 'won';
    showBanner('EXTRACTION BEACON LIT', 'The Emberstar rides the storm out', '#7dffb0');
    sfx('win');
    hud.showEnd(s, true, 'beacon');
    clearSave();
  }

  function dropPickup(x, z, kind, amount) {
    const mesh = game.systemView.makePickupMesh(kind);
    mesh.position.set(x, 1.5, z);
    game.systemView.scene.add(mesh);
    game.pickups.push({ mesh, x, z, kind, amount, t: 0 });
  }

  function collectPickups(dt) {
    const s = st();
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const p = game.pickups[i];
      p.t += dt;
      p.mesh.rotation.y += dt * 2;
      p.mesh.position.y = 1.5 + Math.sin(p.t * 3) * 0.4;
      const dx = p.x - s.ship.pos.x;
      const dz = p.z - s.ship.pos.z;
      if (dx * dx + dz * dz < 30) {
        s.resources[p.kind] += p.amount;
        addLog(s, `Recovered ${p.amount} ${p.kind === 'tech' ? 'Tech Core' : 'Alloy'}.`, 'loot');
        sfx('pickup');
        addXp(s, 8, game.fxHooks);
        game.systemView.scene.remove(p.mesh);
        game.pickups.splice(i, 1);
      }
    }
  }

  function onGuardianDeath(g) {
    const s = st();
    s.counters.guardianKills++;
    dropPickup(g.pos.x, g.pos.z, 'tech', 1);
    addLog(s, `Guardian ${g.name} destroyed. Tech Core drifting free.`, 'combat');
    const planet = s.system.planets.find((p) => p.id === g.planetId);
    const left = game.guardians.aliveFor(g.planetId);
    if (left === 0 && planet) {
      showBanner('GUARD BROKEN', `${planet.name} is open for landing`, '#7dffb0');
      addLog(s, `The guard over ${planet.name} is broken. Landing is clear.`, 'discovery');
    } else {
      showBanner('GUARDIAN DOWN', `${left} still guard ${planet ? planet.name : 'the planet'}`, '#ffb347');
    }
    sfx('explosion');
    addXp(s, 60, game.fxHooks);
    checkQuests(s, game.fxHooks);
  }

  function onDroneDeath(d) {
    const s = st();
    s.counters.droneKills++;
    addLog(s, `Pirate drone ${d.name} scrapped.`, 'combat');
    if (Math.random() < 0.6) dropPickup(d.pos.x, d.pos.z, 'alloy', 1);
    sfx('explosion');
    addXp(s, 15, game.fxHooks);
  }

  function fireShipWeapon() {
    const s = st();
    const stats = deriveStats(s);
    if (game.fireCd > 0) return;
    game.fireCd = 1 / stats.fireRate;
    const dx = Math.sin(s.ship.angle);
    const dz = Math.cos(s.ship.angle);
    const nx = s.ship.pos.x + dx * 5;
    const nz = s.ship.pos.z + dz * 5;
    game.sysFx.weapons.fireBolt(nx, 1.6, nz, dx, dz, 240, stats.damage, true, 0x7dd7ff);
    if (stats.twinBolts) {
      const px = dz * 1.6;
      const pz = -dx * 1.6;
      game.sysFx.weapons.fireBolt(nx + px, 1.6, nz + pz, dx, dz, 240, stats.damage, true, 0x7dd7ff);
    }
    sfx('laser');
  }

  return { damageShip, loseGame, winGame, collectPickups, onGuardianDeath, onDroneDeath, fireShipWeapon };
}
