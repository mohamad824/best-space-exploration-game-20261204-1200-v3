// World-space text and meters: planet name plates, guardian HP bars and
// soft glows, all drawn on canvases so they stay crisp at any distance.

import * as THREE from 'three';

export function makeTextSprite(text, opts = {}) {
  const {
    fontPx = 46,
    color = '#eaf6ff',
    sub = '',
    subColor = '#9fd8ff',
    scaleX = 20,
  } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = sub ? 168 : 104;
  const g = canvas.getContext('2d');
  g.textAlign = 'center';
  g.font = `800 ${fontPx}px "Trebuchet MS", Arial, sans-serif`;
  g.lineWidth = 9;
  g.strokeStyle = 'rgba(2,8,18,0.92)';
  g.strokeText(text, 320, 62);
  g.fillStyle = color;
  g.fillText(text, 320, 62);
  if (sub) {
    g.font = `700 34px "Trebuchet MS", Arial, sans-serif`;
    g.lineWidth = 7;
    g.strokeText(sub, 320, 122);
    g.fillStyle = subColor;
    g.fillText(sub, 320, 122);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  const aspect = canvas.height / canvas.width;
  sprite.scale.set(scaleX, scaleX * aspect, 1);
  return sprite;
}

export function makeHpBar(width = 7) {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.85),
    new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  const fg = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.3, 0.55),
    new THREE.MeshBasicMaterial({ color: 0xff5d5d, depthWrite: false }),
  );
  fg.position.z = 0.02;
  group.add(bg, fg);
  return {
    group,
    set(frac, color) {
      const f = Math.max(0, Math.min(1, frac));
      fg.scale.x = Math.max(0.001, f);
      fg.position.x = -((width - 0.3) * (1 - f)) / 2;
      if (color !== undefined) fg.material.color.setHex(color);
    },
    faceCamera(camera) {
      group.quaternion.copy(camera.quaternion);
    },
  };
}

let glowTexture = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(canvas);
  return glowTexture;
}

export function makeGlowSprite(color, scale) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}
