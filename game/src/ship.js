// The salvage skiff Kestrel: Newtonian thrust and drift, fuel burn, docking.
export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    maxFuel: 100,
    thrusting: false,
    braking: false,
    docked: null,
    strandedTimer: 0,
  };
}

const THRUST = 260;      // acceleration while the main engine burns
const BRAKE = 200;       // retro thrust
const TURN = 3.4;        // radians per second
const DRAG = 0.12;       // gentle drag so drift stays controllable
const FUEL_BURN = 5.5;   // fuel per second of thrust
const BRAKE_BURN = 2.0;

export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  ship.braking = false;
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;

  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
  }
  if (input.brake) {
    ship.braking = true;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const k = Math.max(0, 1 - (BRAKE / speed) * dt);
      ship.vx *= k;
      ship.vy *= k;
      ship.fuel = Math.max(0, ship.fuel - BRAKE_BURN * dt);
    }
  }
  // Drag: space is not quite empty out here.
  const dragK = Math.max(0, 1 - DRAG * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Steer the nose toward a waypoint (mouse-set autopilot target).
export function autopilotSteer(ship, target, dt) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-TURN * dt, Math.min(TURN * dt, diff));
  ship.angle += turn;
  return Math.abs(diff) < 0.35;
}
