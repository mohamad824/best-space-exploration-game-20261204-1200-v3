// Thrust and drift: the ship turns, burns, and slides. Velocity keeps a
// little of its history, so flight feels like mass in motion, not a cursor.

export function stepShip(state, input, dt, particles, stats) {
  const ship = state.ship;
  const turnRate = 2.6;
  if (input.down('KeyA') || input.down('ArrowLeft')) ship.angle += turnRate * dt;
  if (input.down('KeyD') || input.down('ArrowRight')) ship.angle -= turnRate * dt;

  const thrusting = input.down('KeyW') || input.down('ArrowUp');
  const braking = input.down('KeyS') || input.down('ArrowDown');
  const dx = Math.sin(ship.angle);
  const dz = Math.cos(ship.angle);
  if (thrusting) {
    ship.vel.x += dx * stats.thrust * dt;
    ship.vel.z += dz * stats.thrust * dt;
    particles.trail(
      ship.pos.x - dx * 5, 0.4, ship.pos.z - dz * 5,
      -dx * 16 - ship.vel.x * 0.2, 0, -dz * 16 - ship.vel.z * 0.2,
      0x66ccff,
    );
  }
  if (braking) {
    ship.vel.x -= dx * stats.thrust * 0.55 * dt;
    ship.vel.z -= dz * stats.thrust * 0.55 * dt;
  }
  // Gentle drag: drift decays, never stops dead.
  const drag = Math.max(0, 1 - 0.32 * dt);
  ship.vel.x *= drag;
  ship.vel.z *= drag;
  const speed = Math.hypot(ship.vel.x, ship.vel.z);
  if (speed > stats.maxSpeed) {
    ship.vel.x = (ship.vel.x / speed) * stats.maxSpeed;
    ship.vel.z = (ship.vel.z / speed) * stats.maxSpeed;
  }
  ship.pos.x += ship.vel.x * dt;
  ship.pos.z += ship.vel.z * dt;
  // Soft system boundary: the star's gravity well edge.
  const r = Math.hypot(ship.pos.x, ship.pos.z);
  if (r > 560) {
    ship.pos.x = (ship.pos.x / r) * 560;
    ship.pos.z = (ship.pos.z / r) * 560;
  }
  ship.bank = (input.down('KeyA') ? 0.4 : 0) + (input.down('KeyD') ? -0.4 : 0);
  ship.thrusting = thrusting;
  return speed;
}
