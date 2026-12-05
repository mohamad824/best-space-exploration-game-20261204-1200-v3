// The storm wall: thirty sols of grace, counted down in the HUD and drawn
// closing over the galaxy map. Time is the resource behind all the others.

export const SOL_SECONDS = 75;

export function advanceTime(state, dtSeconds) {
  state.sol += dtSeconds / SOL_SECONDS;
}

export function solsLeft(state) {
  return Math.max(0, state.stormSol - Math.floor(state.sol));
}

export function checkStorm(state) {
  if (state.flags.won) return 'ok';
  const left = solsLeft(state);
  if (state.sol >= state.stormSol) return 'arrived';
  if (left <= 2) return 'warn2';
  if (left <= 5) return 'warn5';
  if (left <= 10) return 'warn10';
  return 'ok';
}

// 0 at the galaxy rim, 1 when the wall reaches the core.
export function stormProgress(state) {
  return Math.min(1, state.sol / state.stormSol);
}
