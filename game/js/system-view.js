// The system flight scene: a lit star, textured planets on charted orbits,
// big name plates, the hero ship, and a thick glowing route line to the
// targeted world. Everything the first criterion asks for, in one frame.

import * as THREE from 'three';
import { buildHeroShip } from './ship-models.js';
import { makeTextSprite, makeGlowSprite } from './labels.js';
import { rngFor } from './rng.js';

function planetTexture(planet) {
  const rng = rngFor(planet.seed, 0x7e57, 3);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const base = `#${planet.color.toString(16).padStart(6, '0')}`;
  const dark = `#${planet.color2.toString(16).padStart(6, '0')}`;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 128);
  if (planet.type === 'gas') {
    for (let y = 0; y < 128; y += 6) {
      g.fillStyle = (y / 6) % 2 ? dark : base;
      g.globalAlpha = 0.35 + rng() * 0.3;
      g.fillRect(0, y, 256, 6);
    }
    g.globalAlpha = 0.8;
    g.fillStyle = '#e88a5a';
    g.beginPath();
    g.ellipse(170, 78, 26, 12, 0, 0, Math.PI * 2);
    g.fill();
  } else {
    for (let i = 0; i < 210; i++) {
      g.fillStyle = rng() < 0.62 ? dark : base;
      g.globalAlpha = 0.3 + rng() * 0.55;
      const x = rng() * 256;
      const y = 10 + rng() * 108;
      const r = 1.5 + rng() * 11;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.35 + rng() * 0.55), rng() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // Fine speckle so the surface reads as terrain, not paint.
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rng() < 0.5 ? dark : '#ffffff';
      g.globalAlpha = 0.12 + rng() * 0.3;
      g.fillRect(rng() * 256, rng() * 128, 1.6, 1.6);
    }
    // A few bright highland patches.
    for (let i = 0; i < 26; i++) {
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.1 + rng() * 0.22;
      g.beginPath();
      g.ellipse(rng() * 256, 14 + rng() * 100, 3 + rng() * 8, 2 + rng() * 4, rng() * 3, 0, Math.PI * 2);
      g.fill();
    }
    if (planet.type === 'lava') {
      g.globalAlpha = 0.95;
      g.strokeStyle = '#ffb347';
      g.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        let x = rng() * 256;
        let y = rng() * 128;
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 40; y += (rng() - 0.5) * 20; g.lineTo(x, y); }
        g.stroke();
      }
    }
    if (planet.type === 'ice') {
      g.globalAlpha = 0.9;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 14);
      g.fillRect(0, 114, 256, 14);
    }
    if (planet.type === 'jungle' || planet.type === 'ocean') {
      g.globalAlpha = 0.5;
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 22; i++) {
        g.beginPath();
        g.ellipse(rng() * 256, 10 + rng() * 108, 8 + rng() * 18, 3 + rng() * 5, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSystemView() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05080f);
  scene.add(new THREE.AmbientLight(0x8fb4d8, 0.5));
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x141c2c, 0.75));
  const starLight = new THREE.PointLight(0xfff2d8, 2.4, 0, 0);
  scene.add(starLight);
  const shipLight = new THREE.DirectionalLight(0xd8e8ff, 0.9);
  shipLight.position.set(60, 90, 40);
  scene.add(shipLight);

  // Distant starfield shell.
  {
    const n = 1600;
    const pos = new Float32Array(n * 3);
    const rng = rngFor(7, 0x57a2, 1);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const b = Math.acos(2 * rng() - 1);
      const r = 1700;
      pos[i * 3] = Math.sin(b) * Math.cos(a) * r;
      pos[i * 3 + 1] = Math.cos(b) * r;
      pos[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe0f4, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false })));
  }

  const starMesh = new THREE.Mesh(new THREE.SphereGeometry(17, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  scene.add(starMesh);
  const starGlow = makeGlowSprite(0xffd98a, 130);
  scene.add(starGlow);
  const starLabel = makeTextSprite('', { scaleX: 34 });
  starLabel.position.set(0, 30, 0);
  scene.add(starLabel);

  const shipMesh = buildHeroShip();
  scene.add(shipMesh);

  // Route line: a glowing core cylinder + halo + traveling pulses.
  const routeCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.95 }),
  );
  const routeHalo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x37c8ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  scene.add(routeCore, routeHalo);
  const routePulses = [];
  for (let i = 0; i < 4; i++) {
    const p = makeGlowSprite(0xbdf2ff, 4.5);
    scene.add(p);
    routePulses.push(p);
  }
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.94, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0x7dd7ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  scene.add(targetRing);

  let planetViews = [];
  let system = null;
  let pulseT = 0;

  function planetPos(planet, t) {
    const a = planet.angle + planet.orbitSpeed * t;
    return { x: Math.cos(a) * planet.orbitR, z: Math.sin(a) * planet.orbitR };
  }

  function labelFor(planet, state) {
    let sub = planet.typeLabel;
    if (planet.scanned) {
      const r = planet.resources;
      const bits = [];
      if (r.fuel) bits.push(`Fuel ${r.fuel}`);
      if (r.alloy) bits.push(`Alloy ${r.alloy}`);
      if (r.bio) bits.push(`Bio ${r.bio}`);
      if (r.tech) bits.push(`Tech ${r.tech}`);
      sub = bits.join(' · ') || 'Barren';
      if (state.systems.sensors && planet.guardians > 0) sub += ` · GUARD ${planet.guardians}`;
    } else {
      sub += ' · unscanned';
    }
    return makeTextSprite(planet.name, {
      fontPx: 46,
      color: planet.crashSite ? '#ffd76a' : '#eaf6ff',
      sub,
      subColor: '#9fd8ff',
      scaleX: 21,
    });
  }

  return {
    scene,
    planetPos,
    loadSystem(sys, state) {
      system = sys;
      for (const pv of planetViews) {
        scene.remove(pv.mesh, pv.label, pv.ring);
        pv.mesh.geometry.dispose();
      }
      planetViews = [];
      starMesh.material.color.setHex(sys.star.color);
      starGlow.material.color.setHex(sys.star.color);
      starLight.color.setHex(sys.star.color);
      scene.remove(starLabel);
      const fresh = makeTextSprite(sys.star.name, { fontPx: 48, color: '#ffe9a8', sub: `class ${sys.star.cls} · ${sys.planets.length} planets`, scaleX: 36 });
      fresh.position.set(0, 31, 0);
      scene.add(fresh);
      starLabel.copy(fresh);
      for (const planet of sys.planets) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(planet.radius, 36, 26),
          new THREE.MeshStandardMaterial({ map: planetTexture(planet), roughness: 0.85, metalness: 0.05 }),
        );
        scene.add(mesh);
        const atmo = makeGlowSprite(planet.color, planet.radius * 3.1);
        mesh.add(atmo);
        const ringPts = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          ringPts.push(new THREE.Vector3(Math.cos(a) * planet.orbitR, 0, Math.sin(a) * planet.orbitR));
        }
        const ring = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ringPts),
          new THREE.LineBasicMaterial({ color: 0x2c5a86, transparent: true, opacity: 0.65 }),
        );
        scene.add(ring);
        const label = labelFor(planet, state);
        scene.add(label);
        planetViews.push({ planet, mesh, label, ring, labelKey: `${planet.scanned}|${state.systems.sensors}` });
      }
    },
    makePickupMesh(kind) {
      const group = new THREE.Group();
      const color = kind === 'tech' ? 0xff6fe0 : 0xbfe8ff;
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.3 }),
      );
      const glow = makeGlowSprite(color, 5.5);
      group.add(core, glow);
      return group;
    },
    update(state, dt, guardians) {
      const t = state.time;
      starMesh.rotation.y += dt * 0.02;
      for (const pv of planetViews) {
        const pos = planetPos(pv.planet, t);
        pv.mesh.position.set(pos.x, 0, pos.z);
        pv.mesh.rotation.y += dt * 0.05;
        pv.label.position.set(pos.x, pv.planet.radius + 5.5, pos.z);
        const key = `${pv.planet.scanned}|${state.systems.sensors}|${guardians ? guardians.aliveFor(pv.planet.id) : 0}`;
        if (key !== pv.labelKey) {
          pv.labelKey = key;
          const fresh = labelFor(pv.planet, state);
          fresh.position.copy(pv.label.position);
          scene.remove(pv.label);
          scene.add(fresh);
          pv.label = fresh;
        }
      }
      // Ship mesh follows state, banking into turns.
      const ship = state.ship;
      shipMesh.position.set(ship.pos.x, 1.4 + Math.sin(t * 1.6) * 0.22, ship.pos.z);
      shipMesh.rotation.y = ship.angle;
      shipMesh.rotation.z = THREE.MathUtils.lerp(shipMesh.rotation.z, -(ship.bank || 0) * 0.55, Math.min(1, dt * 6));
      const glowScale = ship.thrusting ? 4.6 : 2.4;
      for (const g of shipMesh.userData.glows) g.scale.set(glowScale, glowScale, 1);
      shipMesh.userData.beacon.material.opacity = 0.55 + 0.45 * Math.sin(t * 5);
      // Route line to the targeted planet.
      const target = system ? system.planets.find((p) => p.id === state.targetPlanetId) : null;
      if (target) {
        const tp = planetPos(target, t);
        const from = new THREE.Vector3(ship.pos.x, 1.4, ship.pos.z);
        const to = new THREE.Vector3(tp.x, 1.4, tp.z);
        const mid = from.clone().add(to).multiplyScalar(0.5);
        const len = from.distanceTo(to);
        for (const m of [routeCore, routeHalo]) {
          m.visible = true;
          m.position.copy(mid);
          m.scale.set(1, len, 1);
          m.lookAt(to.x, to.y + len / 2, to.z);
          m.rotateX(Math.PI / 2);
        }
        targetRing.visible = true;
        targetRing.position.set(tp.x, 0.6, tp.z);
        targetRing.scale.setScalar(target.radius + 4 + Math.sin(t * 2.4) * 0.7);
        pulseT += dt * 0.5;
        routePulses.forEach((p, i) => {
          p.visible = true;
          const f = (pulseT + i / routePulses.length) % 1;
          p.position.lerpVectors(from, to, f);
        });
      } else {
        routeCore.visible = routeHalo.visible = targetRing.visible = false;
        for (const p of routePulses) p.visible = false;
      }
    },
  };
}
