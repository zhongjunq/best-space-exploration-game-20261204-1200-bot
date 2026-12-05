// Scanning, mining and salvaging: the verbs that fill the discovery log.
// A scan answers what a body holds; mining takes what it holds; a find in
// the log changes the next move (Bruma's scan reveals the hidden moon Nyx).
import { bodyPosition, visibleBodies } from './system.js';

export const SCAN_RANGE = 420;
export const SCAN_TIME = 1.6;
export const MINE_TIME = 3.0;

export function createCargo() {
  return { salvage: 0, ore: 0, data: 0, relics: 0 };
}

export function cargoScore(cargo) {
  return cargo.salvage + cargo.ore * 2 + cargo.data * 5 + cargo.relics * 50;
}

export function nearestBody(system, x, y, time, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const body of visibleBodies(system)) {
    const p = bodyPosition(body, time);
    const d = Math.hypot(p.x - x, p.y - y) - body.radius;
    if (d < bestD) { bestD = d; best = { body, pos: p, edge: d }; }
  }
  return best;
}

export function nearestRock(system, x, y, time, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const rock of system.belt) {
    if (rock.taken || rock.ore === 0) continue;
    const a = rock.angle + rock.speed * time;
    const rx = Math.cos(a) * rock.orbitR;
    const ry = Math.sin(a) * rock.orbitR;
    const d = Math.hypot(rx - x, ry - y) - rock.radius;
    if (d < bestD) { bestD = d; best = { rock, pos: { x: rx, y: ry }, edge: d }; }
  }
  return best;
}

// Start a scan of the nearest body in range. Returns a scan job or null.
export function startScan(game, target) {
  if (game.scan) return null;
  game.scan = { body: target.body, pos: target.pos, t: 0, done: false };
  game.audio.scanStart();
  return game.scan;
}

// Finish a scan: mark the body known, write the log, reveal hidden things.
export function finishScan(game) {
  const scan = game.scan;
  if (!scan) return;
  const body = scan.body;
  body.scanned = true;
  game.cargo.data += 1;
  let text = `Scanned ${body.name} (${body.type}): ${body.blurb}`;
  if (body.kind === 'planet' || body.kind === 'moon') {
    text += ` Ore ${body.ore} · salvage ${body.salvage}${body.relic ? ' · RELIC signal!' : ''}`;
  } else if (body.kind === 'wreck') {
    text += ` Salvage ${body.salvage} aboard.`;
  }
  addLog(game, text);
  if (body.name === 'Bruma' && game.system.moon.hidden) {
    game.system.moon.hidden = false;
    addLog(game, 'Scan echo: a small moon, Nyx, hides in Bruma\'s shadow. New site on the map.');
  }
  game.audio.scanDone();
  game.scan = null;
}

// Hold-to-mine: call every frame while F is held near a scanned body.
export function updateMining(game, dt) {
  const m = game.mining;
  if (!m) return;
  m.t += dt;
  if (m.t >= MINE_TIME) {
    const body = m.body;
    body.mined += 1;
    if (body.kind === 'planet' || body.kind === 'moon') {
      const ore = Math.max(4, Math.round(body.ore / 3));
      const salv = Math.max(2, Math.round(body.salvage / 3));
      body.ore = Math.max(0, body.ore - ore);
      body.salvage = Math.max(0, body.salvage - salv);
      game.cargo.ore += ore;
      game.cargo.salvage += salv;
      addLog(game, `Mined ${body.name}: +${ore} ore, +${salv} salvage.`);
      if (body.relic && !body.relicTaken) {
        body.relicTaken = true;
        game.cargo.relics += 1;
        addLog(game, `RELIC recovered on ${body.name}! A pre-Collapse survey beacon — ${game.cargo.relics} of 3.`);
        game.audio.relic();
      } else {
        game.audio.mineDone();
      }
    } else if (body.kind === 'wreck') {
      game.cargo.salvage += body.salvage;
      addLog(game, `Salvaged the ${body.name}: +${body.salvage} salvage. Hull stripped clean.`);
      body.salvage = 0;
      body.mined = 99;
      game.audio.mineDone();
    }
    game.mining = null;
  }
}

export function startMining(game, target) {
  if (game.mining) return;
  if (target.body.kind === 'wreck') {
    game.mining = { body: target.body, pos: target.pos, t: 0, kind: 'wreck' };
  } else {
    game.mining = { body: target.body, pos: target.pos, t: 0, kind: 'mine' };
  }
  game.audio.mineStart();
}

export function mineRock(game, rock) {
  rock.taken = true;
  game.cargo.ore += rock.ore;
  addLog(game, `Cracked an asteroid: +${rock.ore} ore.`);
  game.audio.mineDone();
}

export function addLog(game, text) {
  game.log.unshift({ time: game.clock, text });
  if (game.log.length > 40) game.log.length = 40;
}

export function surveyProgress(system) {
  const planets = system.planets.filter((p) => p.scanned).length;
  const relics = system.planets.filter((p) => p.relicTaken).length;
  return { scanned: planets, total: system.planets.length, relics, relicTotal: 3 };
}

export function surveyComplete(system) {
  const p = surveyProgress(system);
  return p.scanned >= p.total && p.relics >= p.relicTotal;
}
