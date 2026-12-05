// Local save: the state is plain data, so a JSON round-trip is the whole job.

const KEY = 'emberstar3d-save-v3';

export function saveGame(state) {
  try {
    const data = { ...state, system: null, surface: state.surface };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (err) {
    // Storage may be unavailable (private mode, file://): the game still runs.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.starId !== 'number' || !data.ship) return null;
    data.mode = 'title';
    data.system = null;
    return data;
  } catch (err) {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch (err) {
    // Nothing to clear.
  }
}
