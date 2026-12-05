// Scanning: a visible pulse that answers with a named resource readout.
// The first scan of a planet is a discovery; later scans refresh the plate.

import * as THREE from 'three';

export function scanPlanet(state, planet, hooks) {
  const first = !planet.scanned;
  planet.scanned = true;
  const r = planet.resources;
  const parts = [];
  if (r.fuel) parts.push(`Fuel Crystal ×${r.fuel}`);
  if (r.alloy) parts.push(`Alloy ×${r.alloy}`);
  if (r.bio) parts.push(`Bio-Matter ×${r.bio}`);
  if (r.tech) parts.push(`Tech Core ×${r.tech}`);
  const readout = parts.length ? parts.join(', ') : 'barren rock';
  const guardNote = planet.guardians > 0 ? ` ${planet.guardians} guardian ship${planet.guardians > 1 ? 's' : ''} in orbit.` : '';
  if (first) {
    state.counters.scans++;
    hooks.log(`Surveyed ${planet.name} (${planet.typeLabel}): ${readout}.${guardNote}`, 'discovery');
    hooks.banner('DISCOVERY', `${planet.name} — ${readout}`, '#7dd7ff');
    hooks.xp(20);
  } else {
    hooks.log(`Rescanned ${planet.name}: ${readout}.${guardNote}`, 'info');
  }
  hooks.sfx('scan');
  return first;
}

export function createScanPulse(scene) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0x7dd7ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7dd7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  beam.visible = false;
  scene.add(beam);
  let t = 1;
  let targetR = 10;

  return {
    fire(x1, z1, x2, z2, planetRadius) {
      t = 0;
      targetR = planetRadius + 6;
      ring.position.set(x2, 1.2, z2);
      ring.visible = true;
      const len = Math.hypot(x2 - x1, z2 - z1);
      beam.scale.y = len;
      beam.position.set((x1 + x2) / 2, 1.2, (z1 + z2) / 2);
      beam.rotation.z = Math.PI / 2;
      beam.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      beam.visible = true;
    },
    update(dt) {
      if (t >= 1) { ring.visible = false; beam.visible = false; return; }
      t = Math.min(1, t + dt * 1.4);
      const r = 2 + t * targetR;
      ring.scale.set(r, r, 1);
      ring.material.opacity = 0.85 * (1 - t);
      beam.material.opacity = 0.5 * (1 - t);
    },
  };
}
