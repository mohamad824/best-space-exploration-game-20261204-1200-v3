// The DOM interface: ship vitals, resources, quest tracker, galaxy panel,
// shipyard console and end screens. Sized for a 768px-wide contact sheet:
// big chips, bold numerals, high contrast on dark glass panels.

import { SYSTEMS, deriveStats, repairCost } from './systems.js';
import { MODULES, moduleCost } from './modules.js';
import { QUESTS } from './quests.js';
import { xpForLevel } from './skills.js';
import { jumpCost } from './galaxy-gen.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

function bar(id, frac, color) {
  const el = $(id);
  if (!el) return;
  el.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  if (color) el.style.background = color;
}

function costText(cost) {
  const names = { fuelCrystal: 'Fuel Crystal', alloy: 'Alloy', bio: 'Bio-Matter', tech: 'Tech Core' };
  return Object.entries(cost).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${names[k]}`).join(' · ');
}

function canAfford(state, cost) {
  return Object.entries(cost).every(([k, n]) => state.resources[k] >= n);
}

export function createHud() {
  let launch = false;
  let restart = false;
  let jump = false;
  let continueFn = null;

  $('launch-btn').addEventListener('click', () => { launch = true; });
  $('continue-btn').addEventListener('click', () => { if (continueFn) continueFn(); launch = true; });
  $('restart-btn').addEventListener('click', () => { restart = true; });
  $('jump-btn').addEventListener('click', () => { jump = true; });

  return {
    launchClicked() { const v = launch; launch = false; return v; },
    restartClicked() { const v = restart; restart = false; return v; },
    jumpClicked() { const v = jump; jump = false; return v; },

    showTitle(galaxy, hasSave, onContinue) {
      $('title-counts').textContent = `${fmt(galaxy.starCount)} catalogued stars · ${fmt(galaxy.planetCount)} charted planets`;
      $('continue-btn').style.display = hasSave ? '' : 'none';
      continueFn = onContinue;
      $('title-screen').classList.add('show');
    },
    hideTitle() { $('title-screen').classList.remove('show'); },

    setPrompt(text) {
      const el = $('prompt');
      el.textContent = text;
      el.style.opacity = text ? '1' : '0';
    },

    update(state, game) {
      const stats = deriveStats(state);
      const solNow = Math.floor(state.sol) + 1;
      const left = Math.max(0, state.stormSol - Math.floor(state.sol));
      $('sol-display').textContent = `SOL ${solNow} / ${state.stormSol}`;
      $('storm-display').textContent = state.flags.won ? 'STORM OUTRUN' : `STORM IN ${left} SOL${left === 1 ? '' : 'S'}`;
      $('storm-display').style.color = left <= 5 ? '#ff7d7d' : left <= 10 ? '#ffb347' : '#9fd8ff';
      bar('storm-bar', 1 - state.sol / state.stormSol, left <= 5 ? '#ff5252' : '#ffb347');

      bar('bar-hull', state.ship.hull / stats.maxHull, state.ship.hull < 25 ? '#ff5252' : '#7dffb0');
      $('val-hull').textContent = `${Math.ceil(state.ship.hull)}/${stats.maxHull}`;
      bar('bar-shield', stats.maxShield ? state.ship.shield / stats.maxShield : 0, '#7dd7ff');
      $('val-shield').textContent = stats.maxShield ? `${Math.ceil(state.ship.shield)}/${stats.maxShield}` : 'OFFLINE';
      bar('bar-oxygen', state.ship.oxygen / stats.maxOxygen, state.ship.oxygen < 30 ? '#ff5252' : '#b0f0ff');
      $('val-oxygen').textContent = `${Math.ceil(state.ship.oxygen)}/${stats.maxOxygen}`;
      bar('bar-fuel', state.ship.fuel / stats.maxFuel, '#ffb347');
      $('val-fuel').textContent = `${Math.floor(state.ship.fuel)}/${stats.maxFuel}`;
      bar('bar-suit', state.ship.suit / 100, state.ship.suit < 30 ? '#ff5252' : '#e8b0ff');
      $('val-suit').textContent = `${Math.ceil(state.ship.suit)}/100`;

      $('res-fuel').textContent = state.resources.fuelCrystal;
      $('res-alloy').textContent = state.resources.alloy;
      $('res-bio').textContent = state.resources.bio;
      $('res-tech').textContent = state.resources.tech;

      $('level-display').textContent = `LV ${state.level}`;
      bar('xp-bar', state.xp / xpForLevel(state.level), '#ffd76a');
      $('xp-text').textContent = `${state.xp} XP`;
      $('skill-points').textContent = state.skillPoints > 0 ? `+${state.skillPoints} SKILL PT — press B` : '';
      $('skills-display').textContent = `SURV ${state.skills.survival} · ENG ${state.skills.engineering} · CBT ${state.skills.combat}`;

      const quest = QUESTS[state.questIndex];
      if (quest) {
        const [n, total] = quest.progress(state);
        $('quest-title').textContent = `QUEST: ${quest.title}`;
        $('quest-desc').textContent = `${quest.desc} (${Math.min(n, total)}/${total})`;
      } else {
        $('quest-title').textContent = 'QUEST: Beacon lit';
        $('quest-desc').textContent = 'The Emberstar is free of the storm.';
      }

      const modeNames = { galaxy: 'GALAXY MAP', system: 'SYSTEM FLIGHT', surface: 'SURFACE SURVEY', shipyard: 'SHIPYARD', title: '', won: '', lost: '' };
      $('mode-display').textContent = modeNames[state.mode] || '';
      $('galaxy-panel').classList.toggle('show', state.mode === 'galaxy');
      $('suit-row').style.display = state.mode === 'surface' ? '' : 'none';
      void game;
    },

    updateGalaxyPanel(state, galaxy) {
      const sel = galaxy.stars[state.selectedStarId];
      const cur = galaxy.stars[state.starId];
      if (!sel) return;
      const stats = deriveStats(state);
      const cost = jumpCost(galaxy, state.starId, state.selectedStarId, stats.jumpMul);
      $('star-info').innerHTML =
        `<div class="star-name">${sel.name} <span class="star-cls">class ${sel.cls}</span></div>` +
        `<div>${sel.planets} planets · ${Math.round(cost.dist)} ly from ${cur.name}</div>` +
        `<div>Jump: <b>${cost.fuel} fuel</b> · ${cost.sols} sol${cost.sols > 1 ? 's' : ''} · tank ${Math.floor(state.ship.fuel)}</div>` +
        (state.systems.engine ? '' : '<div class="warn-text">Engine wrecked — repair it to jump</div>');
      $('jump-btn').disabled = !(state.systems.engine && state.ship.fuel >= cost.fuel && state.selectedStarId !== state.starId);
    },

    renderShipyard(state, actions, msg = '') {
      const stats = deriveStats(state);
      $('yard-res').innerHTML =
        `<span class="chip chip-fuel">Fuel Crystal <b>${state.resources.fuelCrystal}</b></span>` +
        `<span class="chip chip-alloy">Alloy <b>${state.resources.alloy}</b></span>` +
        `<span class="chip chip-bio">Bio-Matter <b>${state.resources.bio}</b></span>` +
        `<span class="chip chip-tech">Tech Core <b>${state.resources.tech}</b></span>` +
        `<span class="chip">Fuel tank <b>${Math.floor(state.ship.fuel)}/${stats.maxFuel}</b></span>`;
      $('yard-msg').textContent = msg;

      $('sys-list').innerHTML = SYSTEMS.map((s) => {
        const done = state.systems[s.id];
        const cost = repairCost(state, s);
        const afford = canAfford(state, cost);
        return `<div class="yard-row ${done ? 'done' : ''}">
          <div class="yard-main"><div class="yard-name">${s.name} ${done ? '<span class="ok">ONLINE</span>' : '<span class="bad">WRECKED</span>'}</div>
          <div class="yard-desc">${s.desc}</div></div>
          ${done ? '' : `<button class="yard-btn" data-act="repair" data-id="${s.id}" ${afford ? '' : 'disabled'}>Repair<br><small>${costText(cost)}</small></button>`}
        </div>`;
      }).join('');

      $('mod-list').innerHTML = MODULES.map((m) => {
        const done = state.modules[m.id];
        const cost = moduleCost(state, m);
        const afford = canAfford(state, cost);
        const reqOk = !m.requires || state.systems[m.requires] || state.modules[m.requires];
        return `<div class="yard-row ${done ? 'done' : ''} ${m.id === 'beacon' ? 'beacon-row' : ''}">
          <div class="yard-main"><div class="yard-name">${m.name} ${done ? '<span class="ok">BUILT</span>' : ''}</div>
          <div class="yard-desc">${m.desc}${reqOk ? '' : ` <span class="bad">Needs ${m.requiresLabel}</span>`}</div></div>
          ${done ? '' : `<button class="yard-btn" data-act="build" data-id="${m.id}" ${afford && reqOk ? '' : 'disabled'}>Build<br><small>${costText(cost)}</small></button>`}
        </div>`;
      }).join('');

      $('skill-list').innerHTML = ['survival', 'engineering', 'combat'].map((name) => `
        <div class="yard-row">
          <div class="yard-main"><div class="yard-name">${name.toUpperCase()} — Lv ${state.skills[name]}</div>
          <div class="yard-desc">${{ survival: 'Oxygen lasts longer, harvests yield more', engineering: 'Repairs and modules cost less', combat: 'Weapons hit harder, shields mend faster' }[name]}</div></div>
          <button class="yard-btn" data-act="skill" data-id="${name}" ${state.skillPoints > 0 ? '' : 'disabled'}>+1</button>
        </div>`).join('') +
        `<div class="yard-row"><div class="yard-main"><div class="yard-name">Skill points: ${state.skillPoints}</div>
        <div class="yard-desc">Earn XP by scanning, harvesting, fighting and building.</div></div></div>`;

      $('refine-btn').disabled = !(state.resources.fuelCrystal > 0 && state.ship.fuel < stats.maxFuel);
      $('shipyard').classList.add('show');

      for (const btn of document.querySelectorAll('#shipyard [data-act]')) {
        btn.onclick = () => {
          const act = btn.dataset.act;
          const id = btn.dataset.id;
          if (act === 'repair') actions.repair(id);
          else if (act === 'build') actions.build(id);
          else if (act === 'skill') actions.skill(id);
        };
      }
      $('refine-btn').onclick = () => actions.refine();
      $('yard-close').onclick = () => actions.close();
    },

    hideShipyard() { $('shipyard').classList.remove('show'); },

    showEnd(state, won, reason) {
      $('end-title').textContent = won ? 'EXTRACTION COMPLETE' : 'THE EMBERSTAR IS LOST';
      $('end-title').style.color = won ? '#7dffb0' : '#ff7d7d';
      $('end-reason').textContent = won
        ? 'The beacon punched a corridor through the storm wall. The crew rides it home.'
        : reason === 'storm'
          ? 'The storm wall arrived before the beacon was lit.'
          : 'The hull gave out under fire.';
      const c = state.counters;
      $('end-stats').innerHTML =
        `<div>Sols survived: <b>${Math.floor(state.sol) + 1}</b></div>` +
        `<div>Level reached: <b>${state.level}</b></div>` +
        `<div>Planets scanned: <b>${c.scans}</b> · Landings: <b>${c.landings}</b></div>` +
        `<div>Guardians destroyed: <b>${c.guardianKills}</b> · Drones scrapped: <b>${c.droneKills}</b></div>` +
        `<div>Systems repaired: <b>${c.repairs}</b> · Modules built: <b>${c.modulesBuilt}</b></div>`;
      $('end-screen').classList.add('show');
    },
    hideEnd() { $('end-screen').classList.remove('show'); },
  };
}
