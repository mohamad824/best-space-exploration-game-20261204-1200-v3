// The galaxy chart: 109,000+ catalogued stars as a point cloud, big
// markers and name plates for the neighborhood, a thick glowing route
// line to the selected star, and the storm wall closing over the rim.

import * as THREE from 'three';
import { makeTextSprite, makeGlowSprite } from './labels.js';
import { stormProgress } from './storm.js';

export function createGalaxyView(galaxy) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04070f);
  scene.add(new THREE.AmbientLight(0xffffff, 1.2));

  const group = new THREE.Group();
  scene.add(group);

  // The full catalog as one point cloud with spectral colors.
  const n = galaxy.starCount;
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const s = galaxy.stars[i];
    positions[i * 3] = s.x;
    positions[i * 3 + 1] = s.y;
    positions[i * 3 + 2] = s.z;
    tmp.setHex(s.color);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 2.6, vertexColors: true, sizeAttenuation: true,
    transparent: true, opacity: 0.95, depthWrite: false,
  }));
  group.add(points);

  // Chart grid under the disc for a map-table feel.
  const grid = new THREE.PolarGridHelper(950, 12, 8, 64, 0x1c3a5c, 0x12283f);
  grid.position.y = -46;
  grid.material.transparent = true;
  grid.material.opacity = 0.5;
  group.add(grid);

  // Neighborhood markers: big glowing sprites + name plates near the player.
  const markerGroup = new THREE.Group();
  group.add(markerGroup);
  let markers = [];
  let markerCenter = -1;

  function rebuildMarkers(centerId) {
    markerCenter = centerId;
    for (const m of markers) markerGroup.remove(m.sprite, m.label);
    markers = [];
    const me = galaxy.stars[centerId];
    const near = [];
    for (const s of galaxy.stars) {
      const d = Math.hypot(s.x - me.x, s.z - me.z);
      if (d < 300) near.push({ s, d });
    }
    near.sort((a, b) => a.d - b.d);
    for (const { s, d } of near.slice(0, 46)) {
      const isMe = s.id === centerId;
      const sprite = makeGlowSprite(isMe ? 0xffd76a : s.color, isMe ? 15 : 8.5);
      sprite.position.set(s.x, s.y, s.z);
      markerGroup.add(sprite);
      let label = null;
      if (d < 190 || isMe) {
        label = makeTextSprite(s.name, {
          fontPx: 44,
          color: isMe ? '#ffd76a' : '#eaf6ff',
          sub: `${s.planets} planets`,
          scaleX: 26,
        });
        label.position.set(s.x, s.y + 11, s.z);
        markerGroup.add(label);
      }
      markers.push({ id: s.id, sprite, label, star: s });
    }
  }

  // Current-position ring.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(9, 10.4, 40),
    new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  // Route: a fat emissive tube with pulses running along it.
  let routeMesh = null;
  let routeCurve = null;
  const pulses = [];
  for (let i = 0; i < 5; i++) {
    const p = makeGlowSprite(0x9feaff, 9);
    p.visible = false;
    group.add(p);
    pulses.push(p);
  }

  function setRoute(fromId, toId) {
    if (routeMesh) { group.remove(routeMesh); routeMesh.geometry.dispose(); routeMesh = null; }
    routeCurve = null;
    for (const p of pulses) p.visible = false;
    if (fromId === toId || toId === null || toId === undefined) return;
    const a = galaxy.stars[fromId];
    const b = galaxy.stars[toId];
    const mid = new THREE.Vector3(
      (a.x + b.x) / 2,
      Math.max(a.y, b.y) + 26 + Math.hypot(b.x - a.x, b.z - a.z) * 0.12,
      (a.z + b.z) / 2,
    );
    routeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(a.x, a.y, a.z), mid, new THREE.Vector3(b.x, b.y, b.z),
    );
    const tube = new THREE.TubeGeometry(routeCurve, 40, 1.5, 8, false);
    routeMesh = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: 0x37c8ff, transparent: true, opacity: 0.92 }));
    group.add(routeMesh);
    const halo = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 40, 3.4, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x37c8ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    routeMesh.add(halo);
    for (const p of pulses) p.visible = true;
  }

  // The storm wall: a red shell closing from the rim toward the core.
  const stormShell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 24),
    new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.13, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  group.add(stormShell);
  const stormRim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.006, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0xff6b5e, transparent: true, opacity: 0.85 }),
  );
  stormRim.rotation.x = Math.PI / 2;
  group.add(stormRim);
  const stormLabel = makeTextSprite('STORM WALL', { fontPx: 48, color: '#ff9a8a', scaleX: 60 });
  group.add(stormLabel);

  const raycaster = new THREE.Raycaster();
  let pulseT = 0;

  return {
    scene,
    setRoute,
    pick(ndc, camera) {
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      let bestId = null;
      let bestScore = Infinity;
      const pt = new THREE.Vector3();
      for (const m of markers) {
        pt.set(m.star.x, m.star.y, m.star.z);
        const d = raycaster.ray.distanceToPoint(pt);
        const along = raycaster.ray.direction.dot(pt.clone().sub(raycaster.ray.origin));
        if (along < 0) continue;
        const score = d / Math.max(1, along * 0.02);
        if (score < bestScore) { bestScore = score; bestId = m.id; }
      }
      return bestScore < 14 ? bestId : null;
    },
    update(state, dt, input, rig) {
      if (markerCenter !== state.starId) rebuildMarkers(state.starId);
      const me = galaxy.stars[state.starId];
      ring.position.set(me.x, me.y - 1, me.z);
      ring.rotation.z += dt * 0.6;
      rig.focusStar = galaxy.stars[state.selectedStarId] || me;
      const prog = stormProgress(state);
      const radius = 1010 * (1 - prog) + 30;
      stormShell.scale.setScalar(radius);
      stormRim.scale.setScalar(radius);
      stormLabel.position.set(radius * 0.72, 26, radius * 0.72);
      pulseT += dt * 0.22;
      if (routeCurve) {
        for (let i = 0; i < pulses.length; i++) {
          const t = (pulseT + i / pulses.length) % 1;
          const p = routeCurve.getPoint(t);
          pulses[i].position.copy(p);
        }
      }
      void input;
    },
  };
}
