// Screenshot staging: ?shot=start|play|scan|map&seed=N puts the game into a
// fixed, readable state for its screenshots. Played games never use this.
import { bodyPosition } from './system.js';
import { addLog } from './scan.js';

export function applyShot(game, name) {
  if (name === 'start') {
    game.mode = 'title';
    return;
  }
  game.mode = 'playing';
  const system = game.system;
  const ship = game.ship;

  if (name === 'play') {
    // Park the Kestrel beside Calder, close enough that the star Veyra
    // glows in the same frame, autopilot burning toward the planet.
    const calder = system.planets[0];
    const p = bodyPosition(calder, game.time);
    ship.x = p.x - 260;
    ship.y = p.y - 150;
    ship.vx = 30; ship.vy = -10;
    ship.angle = 0.5;
    ship.fuel = 78;
    game.waypoint = { x: p.x, y: p.y };
    calder.scanned = true;
    system.planets[2].scanned = true;
    game.cargo.salvage = 86;
    game.cargo.ore = 24;
    game.cargo.data = 2;
    game.clock = 142;
    addLog(game, 'Scanned Calder (Volcanic): Basalt plains split by rivers of slow lava. Ore 42 · salvage 12');
    addLog(game, 'Mined Calder: +14 ore, +4 salvage.');
    addLog(game, 'Scanned Marlowe (Ocean): One endless ocean; the storms never stop. Ore 18 · salvage 30');
    addLog(game, 'Cracked an asteroid: +7 ore.');
    game.spawnExhaust(6);
  } else if (name === 'scan') {
    // Mid-scan of Ivo, relic signal visible, log showing the find.
    const ivo = system.planets[1];
    const p = bodyPosition(ivo, game.time);
    ship.x = p.x - 190;
    ship.y = p.y + 120;
    ship.vx = 0; ship.vy = 0;
    ship.angle = -0.9;
    ship.fuel = 58;
    game.cargo.salvage = 134;
    game.cargo.ore = 41;
    game.cargo.data = 3;
    game.cargo.relics = 1;
    game.clock = 268;
    ivo.scanned = false;
    ivo.relicTaken = true;
    system.planets[0].scanned = true;
    system.planets[2].scanned = true;
    game.scan = { body: ivo, pos: p, t: 0.3, done: false };
    addLog(game, 'RELIC recovered on Ivo! A pre-Collapse survey beacon — 1 of 3.');
    addLog(game, 'Scanned Marlowe (Ocean): Ore 18 · salvage 30');
    addLog(game, 'Salvaged the Derelict Freighter: +44 salvage. Hull stripped clean.');
    addLog(game, 'Scan echo: a small moon, Nyx, hides in Bruma\'s shadow. New site on the map.');
  } else if (name === 'map') {
    // Whole-system view: every orbit, the belt, both stations, the log mid-run.
    game.mapMode = true;
    game.cam.zoom = 0.14;
    game.cam.x = 0;
    game.cam.y = 0;
    ship.x = 900;
    ship.y = -500;
    ship.vx = 30; ship.vy = 20;
    ship.angle = 0.4;
    ship.fuel = 83;
    game.cargo.salvage = 210;
    game.cargo.ore = 63;
    game.cargo.data = 5;
    game.cargo.relics = 2;
    game.clock = 411;
    for (const pl of system.planets) pl.scanned = true;
    system.planets[1].relicTaken = true;
    system.planets[5].relicTaken = true;
    system.moon.hidden = false;
    addLog(game, 'RELIC recovered on Hallow! A pre-Collapse survey beacon — 2 of 3.');
    addLog(game, 'Scanned Vireo (Jungle): Canopy from pole to pole; the air hums. Ore 22 · salvage 34 · RELIC signal!');
    addLog(game, 'Scanned Nyx (Ice Moon): A shepherd moon. Old wreckage rings its equator. Ore 14 · salvage 40');
    addLog(game, 'Docked at Kestrel Anchorage. Fuel topped up, coffee hot.');
  }
}
