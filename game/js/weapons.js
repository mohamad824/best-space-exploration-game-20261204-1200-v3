// Bolts: bright elongated shots with a glow core. One pool serves the
// player's guns, pirate drones, guardian batteries and the surface blaster.

import * as THREE from 'three';

const MAX_BOLTS = 160;

export function createWeapons(scene) {
  const bolts = [];
  const geo = new THREE.BoxGeometry(0.32, 0.32, 3.2);
  for (let i = 0; i < MAX_BOLTS; i++) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    mesh.visible = false;
    scene.add(mesh);
    bolts.push({ mesh, active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, damage: 0, fromPlayer: false });
  }
  let cursor = 0;

  return {
    fireBolt(x, y, z, dirX, dirZ, speed, damage, fromPlayer, color, dirY = 0) {
      const b = bolts[cursor];
      cursor = (cursor + 1) % MAX_BOLTS;
      const len = Math.hypot(dirX, dirY, dirZ) || 1;
      b.x = x; b.y = y; b.z = z;
      b.vx = (dirX / len) * speed;
      b.vy = (dirY / len) * speed;
      b.vz = (dirZ / len) * speed;
      b.life = 1.7;
      b.damage = damage;
      b.fromPlayer = fromPlayer;
      b.active = true;
      b.mesh.visible = true;
      b.mesh.material.color.setHex(color);
      b.mesh.position.set(x, y, z);
      b.mesh.lookAt(x + dirX, y + dirY, z + dirZ);
    },
    update(dt, collide) {
      for (const b of bolts) {
        if (!b.active) continue;
        b.life -= dt;
        if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, b.y, b.z);
        if (collide && collide(b)) {
          b.active = false;
          b.mesh.visible = false;
        }
      }
    },
    clear() {
      for (const b of bolts) { b.active = false; b.mesh.visible = false; }
    },
  };
}
