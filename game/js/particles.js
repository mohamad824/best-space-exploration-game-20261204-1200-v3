// One pooled particle system per scene: engine trails, hit sparks,
// explosions and harvest glitter all come out of the same buffer.

import * as THREE from 'three';

const MAX = 2400;

export function createParticles(scene) {
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const sizes = new Float32Array(MAX);
  const vel = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const maxLife = new Float32Array(MAX);
  const baseSize = new Float32Array(MAX);
  const drag = new Float32Array(MAX);
  let cursor = 0;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    vertexShader: `
      attribute float size;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (240.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, a);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  const tmpColor = new THREE.Color();

  function spawn(x, y, z, vx, vy, vz, color, lifeSec, size, dragK) {
    const i = cursor;
    cursor = (cursor + 1) % MAX;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
    vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    tmpColor.setHex(color);
    colors[i * 3] = tmpColor.r; colors[i * 3 + 1] = tmpColor.g; colors[i * 3 + 2] = tmpColor.b;
    life[i] = lifeSec;
    maxLife[i] = lifeSec;
    baseSize[i] = size;
    sizes[i] = size;
    drag[i] = dragK;
  }

  return {
    burst(x, y, z, color, n, speed, lifeSec, size) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const b = Math.acos(2 * Math.random() - 1);
        const s = speed * (0.3 + Math.random() * 0.7);
        spawn(
          x, y, z,
          Math.sin(b) * Math.cos(a) * s,
          Math.cos(b) * s * 0.7,
          Math.sin(b) * Math.sin(a) * s,
          color, lifeSec * (0.6 + Math.random() * 0.7), size * (0.7 + Math.random() * 0.6), 1.6,
        );
      }
    },
    trail(x, y, z, vx, vy, vz, color) {
      spawn(x, y, z, vx + (Math.random() - 0.5) * 2, vy, vz + (Math.random() - 0.5) * 2, color, 0.55, 2.6, 2.2);
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        if (life[i] <= 0) { sizes[i] = 0; continue; }
        life[i] -= dt;
        const d = Math.max(0, 1 - drag[i] * dt);
        vel[i * 3] *= d; vel[i * 3 + 1] *= d; vel[i * 3 + 2] *= d;
        positions[i * 3] += vel[i * 3] * dt;
        positions[i * 3 + 1] += vel[i * 3 + 1] * dt;
        positions[i * 3 + 2] += vel[i * 3 + 2] * dt;
        sizes[i] = baseSize[i] * Math.max(0, life[i] / maxLife[i]);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      geo.attributes.size.needsUpdate = true;
    },
  };
}
