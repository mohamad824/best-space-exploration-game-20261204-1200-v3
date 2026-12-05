// Three cameras for three kinds of looking: an orbiting chart table for
// the galaxy, a chase rig that keeps the Emberstar big in frame, and a
// shoulder rig for walking alien ground.

import * as THREE from 'three';

export function createCameras() {
  const aspect = window.innerWidth / window.innerHeight;

  const galaxyCam = new THREE.PerspectiveCamera(52, aspect, 1, 6000);
  const galaxyRig = {
    camera: galaxyCam,
    yaw: 0.6, pitch: 0.85, dist: 620,
    center: new THREE.Vector3(),
    update(state, input, dt) {
      if (input.mouse.dragging) {
        this.yaw -= input.mouse.dx * 0.005;
        this.pitch = Math.max(0.15, Math.min(1.45, this.pitch + input.mouse.dy * 0.004));
      }
      if (input.mouse.wheel) this.dist = Math.max(120, Math.min(1500, this.dist * (1 + input.mouse.wheel * 0.12)));
      const target = this.focusStar || { x: 0, y: 0, z: 0 };
      this.center.lerp(new THREE.Vector3(target.x, target.y, target.z), 1 - Math.pow(0.001, dt));
      galaxyCam.position.set(
        this.center.x + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist,
        this.center.y + Math.sin(this.pitch) * this.dist,
        this.center.z + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist,
      );
      galaxyCam.lookAt(this.center);
    },
    focusStar: null,
  };

  const systemCam = new THREE.PerspectiveCamera(55, aspect, 0.5, 4000);
  const systemRig = {
    camera: systemCam,
    dist: 17, height: 7.5,
    smoothAngle: 0,
    update(state, dt) {
      const ship = state.ship;
      // Follow behind the ship's heading, eased so turns sweep the view.
      let da = ship.angle - this.smoothAngle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      this.smoothAngle += da * Math.min(1, dt * 3.2);
      const back = this.smoothAngle + Math.PI;
      const cx = ship.pos.x + Math.sin(back) * this.dist;
      const cz = ship.pos.z + Math.cos(back) * this.dist;
      systemCam.position.set(cx, this.height, cz);
      systemCam.lookAt(
        ship.pos.x + Math.sin(ship.angle) * 9,
        1.2,
        ship.pos.z + Math.cos(ship.angle) * 9,
      );
    },
  };

  const surfaceCam = new THREE.PerspectiveCamera(58, aspect, 0.3, 3000);
  const surfaceRig = {
    camera: surfaceCam,
    yaw: 0, pitch: 0.42, dist: 11,
    update(state, surfaceView, input, dt) {
      if (input.mouse.dragging) {
        this.yaw -= input.mouse.dx * 0.006;
        this.pitch = Math.max(0.08, Math.min(1.2, this.pitch + input.mouse.dy * 0.004));
      }
      if (input.mouse.wheel) this.dist = Math.max(6, Math.min(26, this.dist * (1 + input.mouse.wheel * 0.1)));
      const a = surfaceView.avatarPos();
      const cx = a.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist;
      const cz = a.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist;
      const cy = a.y + 2.2 + Math.sin(this.pitch) * this.dist;
      surfaceCam.position.set(cx, Math.max(cy, surfaceView.heightAt(cx, cz) + 1.6), cz);
      surfaceCam.lookAt(a.x, a.y + 1.7, a.z);
      surfaceView.setCamYaw(this.yaw);
      void dt;
      void state;
    },
  };

  return {
    galaxy: galaxyRig,
    system: systemRig,
    surface: surfaceRig,
    resize(newAspect) {
      for (const cam of [galaxyCam, systemCam, surfaceCam]) {
        cam.aspect = newAspect;
        cam.updateProjectionMatrix();
      }
    },
  };
}
