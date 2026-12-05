// EMBERSTAR 3D: Survival Protocol — entrypoint.
// Builds the renderer, galaxy and views, then runs the fixed-step loop
// that hands each tick to the current play mode.

import * as THREE from 'three';
import { generateGalaxy } from './galaxy-gen.js';
import { createState } from './state.js';
import { saveGame, loadGame, clearSave } from './save.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { updateBanner } from './banner.js';
import { createParticles } from './particles.js';
import { createWeapons } from './weapons.js';
import { createScanPulse } from './scan.js';
import { createGalaxyView } from './galaxy-view.js';
import { createSystemView } from './system-view.js';
import { createSurfaceView } from './surface-view.js';
import { createCameras } from './camera-rigs.js';
import { createActions } from './actions.js';
import { createCombat } from './combat.js';
import { createModes } from './modes.js';
import { advanceTime, checkStorm } from './storm.js';
import { showBanner } from './banner.js';
import { installDev } from './dev.js';

const STEP = 1 / 60;
const GALAXY_SEED = 7;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.getElementById('app').appendChild(renderer.domElement);

const galaxy = generateGalaxy(GALAXY_SEED);
const input = createInput(renderer.domElement);
const hud = createHud();
const cameras = createCameras();

const game = {
  galaxy,
  state: createState(galaxy),
  input,
  hud,
  cameras,
  renderer,
  shotMode: null,
  cameraOverride: null,
  pickups: [],
  fireCd: 0,
  shieldRegenCd: 0,
  saveTimer: 0,
  stormWarned: {},
  STEP,
};

game.galaxyView = createGalaxyView(galaxy);
game.systemView = createSystemView();
game.surfaceView = createSurfaceView();
game.sysFx = {
  particles: createParticles(game.systemView.scene),
  weapons: createWeapons(game.systemView.scene),
  scanPulse: createScanPulse(game.systemView.scene),
  camera: cameras.system.camera,
};
game.surfFx = {
  particles: createParticles(game.surfaceView.scene),
  weapons: createWeapons(game.surfaceView.scene),
  camera: cameras.surface.camera,
};
game.drones = null;
game.guardians = null;
game.actions = { ...createActions(game), ...createCombat(game) };
const modes = createModes(game);

function step(dt) {
  const st = game.state;
  const act = game.actions;
  if (st.mode === 'title' || st.mode === 'won' || st.mode === 'lost') {
    if (st.mode === 'title' && (input.mouse.clicked || input.hit('Enter') || hud.launchClicked())) act.startGame();
    if ((st.mode === 'won' || st.mode === 'lost') && (input.hit('KeyR') || hud.restartClicked())) {
      clearSave();
      act.resetGame();
      hud.hideEnd();
      act.startGame();
    }
    game.systemView.update(st, dt, game.guardians);
    return;
  }
  if (st.mode === 'shipyard') {
    if (input.hit('KeyB') || input.hit('Escape')) act.closeShipyard();
    return;
  }
  st.time += dt;
  advanceTime(st, dt);
  const storm = checkStorm(st);
  if (storm === 'arrived') { act.loseGame('storm'); return; }
  if (storm === 'warn10' && !game.stormWarned.w10) { game.stormWarned.w10 = true; showBanner('STORM APPROACHING', '10 sols until the wall arrives', '#ffb347'); }
  if (storm === 'warn5' && !game.stormWarned.w5) { game.stormWarned.w5 = true; showBanner('STORM CLOSE', '5 sols left — finish the beacon', '#ff7d7d'); }
  if (storm === 'warn2' && !game.stormWarned.w2) { game.stormWarned.w2 = true; showBanner('STORM IMMINENT', '2 sols left', '#ff5252'); }

  if (st.mode === 'system') modes.stepSystem(dt);
  else if (st.mode === 'galaxy') modes.stepGalaxy(dt);
  else if (st.mode === 'surface') modes.stepSurface(dt);

  game.saveTimer += dt;
  if (game.saveTimer > 12) { game.saveTimer = 0; saveGame(st); }
}

function render() {
  const st = game.state;
  updateBanner(1 / 60);
  hud.update(st, game);
  if (st.mode === 'galaxy') {
    cameras.galaxy.update(st, input, STEP);
    renderer.render(game.galaxyView.scene, cameras.galaxy.camera);
  } else if (st.mode === 'surface') {
    cameras.surface.update(st, game.surfaceView, input, STEP);
    renderer.render(game.surfaceView.scene, cameras.surface.camera);
  } else {
    if (game.cameraOverride) {
      cameras.system.camera.position.copy(game.cameraOverride.pos);
      cameras.system.camera.lookAt(game.cameraOverride.look);
    } else {
      cameras.system.update(st, STEP);
    }
    renderer.render(game.systemView.scene, cameras.system.camera);
  }
}

let last = performance.now();
let acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const frame = Math.min((now - last) / 1000, 0.25);
  last = now;
  if (!game.shotMode) {
    acc += frame;
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
    input.endFrame();
  }
  render();
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  cameras.resize(window.innerWidth / window.innerHeight);
});

game.actions.step = step;
game.actions.render = render;

game.actions.resetGame();
const saved = loadGame();
if (saved && saved.starId !== undefined) {
  hud.showTitle(galaxy, true, () => {
    game.state = saved;
    game.actions.loadSystemIntoView();
    game.actions.startGame();
  });
} else {
  hud.showTitle(galaxy, false, null);
}
installDev(game);
requestAnimationFrame(loop);
