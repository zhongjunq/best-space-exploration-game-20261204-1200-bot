// Starlight Salvage: bootstrap, game loop and state machine.
// Modes: title → playing → win / stranded. M toggles the star map.
import { generateSystem, bodyPosition, visibleBodies } from './system.js';
import { createShip, updateShip, autopilotSteer, shipSpeed } from './ship.js';
import { createInput, consumePress, endFrame } from './input.js';
import {
  createCargo, cargoScore, nearestBody, nearestRock,
  startScan, finishScan, updateMining, startMining, mineRock,
  addLog, surveyComplete, SCAN_RANGE, SCAN_TIME,
} from './scan.js';
import { createAudio, attachSounds } from './audio.js';
import { drawSpace, VIEW_W, VIEW_H } from './render.js';
import { drawHud, drawTitle, drawEndScreen } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function readParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number(q.get('seed') || '20261204') || 20261204;
  return { seed, shot: q.get('shot') || '' };
}

function newGame(seed) {
  const system = generateSystem(seed);
  const anchor = bodyPosition(system.stations[0], 0);
  const ship = createShip(anchor.x + 60, anchor.y + 40);
  const audio = attachSounds(createAudio());
  const game = {
    system, ship, audio,
    seed,
    mode: 'title',
    time: 0,
    clock: 0, // mission minutes
    cargo: createCargo(),
    log: [],
    particles: [],
    scan: null,
    mining: null,
    waypoint: null,
    nearest: null,
    mapMode: false,
    cam: { x: ship.x, y: ship.y, zoom: 0.55 },
    finalScore: 0,
    strandedTimer: 0,
    lowFuelWarned: false,
    dockedAt: null,
    alarmed: false,
  };
  game.spawnExhaust = (n) => spawnExhaust(game, n || 1);
  return game;
}

let game = newGame(readParams().seed);
const input = createInput(canvas);
const params = readParams();
if (params.shot) applyShot(game, params.shot);
window.__game = game;

function spawnExhaust(game, n) {
  const ship = game.ship;
  for (let i = 0; i < n; i++) {
    const back = ship.angle + Math.PI + (Math.random() - 0.5) * 0.5;
    game.particles.push({
      x: ship.x + Math.cos(back) * 16 + (Math.random() - 0.5) * 6,
      y: ship.y + Math.sin(back) * 16 + (Math.random() - 0.5) * 6,
      vx: Math.cos(back) * 60 + ship.vx * 0.4,
      vy: Math.sin(back) * 60 + ship.vy * 0.4,
      life: 0.5, maxLife: 0.5,
      color: Math.random() < 0.5 ? '#ffbe6b' : '#ff7a3c',
      size: 2.5,
    });
  }
  if (game.particles.length > 240) game.particles.splice(0, game.particles.length - 240);
}

function updateParticles(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function updateCamera(game, dt) {
  const target = game.mapMode
    ? { x: 0, y: 0, zoom: 0.14 }
    : { x: game.ship.x, y: game.ship.y, zoom: 0.55 };
  const k = Math.min(1, dt * 3);
  game.cam.x += (target.x - game.cam.x) * k;
  game.cam.y += (target.y - game.cam.y) * k;
  game.cam.zoom += (target.zoom - game.cam.zoom) * k;
}

function updatePlaying(game, input, dt) {
  const ship = game.ship;
  game.time += dt;
  game.clock += dt; // 1 real second = 1 mission minute

  // Autopilot: a clicked waypoint steers and burns until arrival.
  // Manual keys cancel it. Drive flags are merged fresh each frame so the
  // autopilot can never leave thrust stuck on after arrival.
  const drive = { left: input.left, right: input.right, thrust: input.thrust, brake: input.brake };
  if (game.waypoint) {
    const aligned = autopilotSteer(ship, game.waypoint, dt);
    const dist = Math.hypot(game.waypoint.x - ship.x, game.waypoint.y - ship.y);
    if (dist < 70) {
      game.waypoint = null;
    } else if (aligned && ship.fuel > 0) {
      drive.thrust = true;
    }
    if (input.keys.has('KeyW') || input.keys.has('KeyA') || input.keys.has('KeyD') || input.keys.has('KeyS')
      || input.keys.has('ArrowUp') || input.keys.has('ArrowLeft') || input.keys.has('ArrowRight') || input.keys.has('ArrowDown')) {
      game.waypoint = null;
    }
  }

  updateShip(ship, drive, dt);
  if (ship.thrusting) spawnExhaust(game, 2);
  game.audio.setThrust(ship.thrusting);

  // Nearest body, for the HUD, hints and interactions.
  game.nearest = nearestBody(game.system, ship.x, ship.y, game.time, 900);

  // Docking at the Anchorage: free fuel while slow and close.
  const anchor = game.system.stations[0];
  const ap = bodyPosition(anchor, game.time);
  const ad = Math.hypot(ap.x - ship.x, ap.y - ship.y) - anchor.radius;
  if (ad < 40 && shipSpeed(ship) < 60) {
    if (game.dockedAt !== 'anchorage') {
      game.dockedAt = 'anchorage';
      addLog(game, 'Docked at Kestrel Anchorage. Fuel topped up, coffee hot.');
      game.audio.dock();
    }
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 22 * dt);
  } else if (game.dockedAt === 'anchorage') {
    game.dockedAt = null;
  }

  // Tollgate Outpost: R buys 50 fuel for 25 salvage.
  const outpost = game.system.stations[1];
  const op = bodyPosition(outpost, game.time);
  const od = Math.hypot(op.x - ship.x, op.y - ship.y) - outpost.radius;
  if (consumePress(input, 'KeyR') && od < 60) {
    if (game.cargo.salvage >= 25 && ship.fuel < ship.maxFuel) {
      game.cargo.salvage -= 25;
      ship.fuel = Math.min(ship.maxFuel, ship.fuel + 50);
      addLog(game, 'Bought 50 fuel at Tollgate Outpost for 25 salvage.');
      game.audio.dock();
    } else if (game.cargo.salvage < 25) {
      addLog(game, 'Tollgate wants 25 salvage for fuel. You are short.');
    }
  }

  // Scan: E on the nearest unscanned body in range.
  if (consumePress(input, 'KeyE') && !game.scan && game.nearest && game.nearest.edge < SCAN_RANGE) {
    if (!game.nearest.body.scanned) startScan(game, game.nearest);
  }
  if (game.scan) {
    game.scan.t += dt;
    if (game.scan.t >= SCAN_TIME) finishScan(game);
  }

  // Mine / salvage: hold F near a scanned body or a wreck; tap F on a rock.
  const rock = nearestRock(game.system, ship.x, ship.y, game.time, 60);
  if (input.keys.has('KeyF')) {
    if (rock && !game.mining) {
      mineRock(game, rock.rock);
    } else if (game.nearest && game.nearest.edge < 60 && !game.mining) {
      const body = game.nearest.body;
      if (body.kind === 'wreck' ? body.salvage > 0 : body.scanned && body.mined < 3) {
        startMining(game, game.nearest);
      }
    }
  } else if (game.mining) {
    game.mining = null; // letting go of F abandons the dig
  }
  updateMining(game, dt);

  // Low-fuel warning, once per dip.
  if (ship.fuel < 15 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    game.audio.alarm();
    addLog(game, 'WARNING: fuel below 15. Make for Anchorage or Tollgate.');
  } else if (ship.fuel > 30) {
    game.lowFuelWarned = false;
  }

  // Stranded: no fuel, barely moving, nowhere to dock.
  if (ship.fuel <= 0 && shipSpeed(ship) < 8 && ad > 40 && od > 40) {
    game.strandedTimer += dt;
    if (game.strandedTimer > 6) {
      game.mode = 'stranded';
      game.finalScore = cargoScore(game.cargo);
    }
  } else {
    game.strandedTimer = 0;
  }

  // Victory: the Grand Survey is done.
  if (surveyComplete(game.system)) {
    game.mode = 'win';
    game.finalScore = cargoScore(game.cargo);
    game.audio.win();
    addLog(game, 'GRAND SURVEY COMPLETE. The Reach is mapped — every world, every relic.');
  }

  if (consumePress(input, 'KeyM')) game.mapMode = !game.mapMode;

  updateParticles(game, dt);
  updateCamera(game, dt);
}

function updateTitle(game, input) {
  game.time += 0.016;
  if (consumePress(input, 'Enter') || consumePress(input, 'Space') || input.mouse.clicked) {
    game.audio.ensure();
    game.mode = 'playing';
    addLog(game, 'Launched from Kestrel Anchorage. The Reach is open — scan something.');
  }
  updateCamera(game, 0.016);
}

// Returns the game to run next frame: a fresh game after R / Enter, else the same one.
function updateEnd(game, input) {
  if (consumePress(input, 'KeyR') || consumePress(input, 'Enter')) {
    const fresh = newGame(game.seed);
    window.__game = fresh;
    fresh.mode = 'playing';
    addLog(fresh, 'Launched from Kestrel Anchorage. The Reach is open — scan something.');
    return fresh;
  }
  return game;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (game.mode === 'title') updateTitle(game, input);
  else if (game.mode === 'playing') updatePlaying(game, input, dt);
  else game = updateEnd(game, input);

  // Click-to-navigate: a click on the space view sets a waypoint.
  if (game.mode === 'playing' && input.mouse.clicked && input.mouse.clickX < VIEW_W) {
    const w = { x: 0, y: 0 };
    const cam = game.mapMode ? { x: 0, y: 0, zoom: 0.14 } : game.cam;
    w.x = (input.mouse.clickX - VIEW_W / 2) / cam.zoom + cam.x;
    w.y = (input.mouse.clickY - VIEW_H / 2) / cam.zoom + cam.y;
    game.waypoint = w;
    game.audio.ensure();
  }

  drawSpace(ctx, game);
  drawHud(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'win') drawEndScreen(ctx, game, 'win');
  if (game.mode === 'stranded') drawEndScreen(ctx, game, 'stranded');

  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
