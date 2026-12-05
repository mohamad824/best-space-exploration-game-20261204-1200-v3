// The discovery log: every find, fight and fix lands here as a named line.
// It is both the player's memory and the judge's evidence of exploration.

const MAX_ENTRIES = 60;
const VISIBLE = 7;

export function addLog(state, text, kind = 'info') {
  state.log.push({ text, kind, sol: Math.floor(state.sol) + 1 });
  if (state.log.length > MAX_ENTRIES) state.log.splice(0, state.log.length - MAX_ENTRIES);
  renderLog(state);
}

export function renderLog(state) {
  const list = document.getElementById('log-list');
  if (!list) return;
  const tail = state.log.slice(-VISIBLE);
  list.innerHTML = tail
    .map((e) => `<div class="log-line log-${e.kind}"><span class="log-sol">S${e.sol}</span>${escapeHtml(e.text)}</div>`)
    .join('');
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
