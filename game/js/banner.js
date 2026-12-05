// Center-screen banners for the moments that matter: a guard broken, a
// system repaired, the storm closing in. One at a time, queued, fading.

let queue = [];
let active = null;
let timer = 0;

export function showBanner(main, sub, color = '#7dd7ff') {
  queue.push({ main, sub, color });
  if (!active) next();
}

function next() {
  active = queue.shift() || null;
  timer = 0;
  const el = document.getElementById('banner');
  if (!el) return;
  if (!active) {
    el.classList.remove('banner-show');
    return;
  }
  document.getElementById('banner-main').textContent = active.main;
  document.getElementById('banner-main').style.color = active.color;
  document.getElementById('banner-sub').textContent = active.sub || '';
  el.classList.add('banner-show');
}

export function updateBanner(dt) {
  if (!active) return;
  timer += dt;
  if (timer > 2.6) next();
}

export function clearBanners() {
  queue = [];
  active = null;
  const el = document.getElementById('banner');
  if (el) el.classList.remove('banner-show');
}
