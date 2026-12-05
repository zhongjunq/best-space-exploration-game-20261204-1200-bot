// Procedural star system: the Veyra Reach. One star, seven planets on slow
// orbits, two stations, three drifting wrecks and an asteroid belt. A fixed
// seed makes the same system every time; the default seed is 20261204.
import { makeRng, pick, range, intRange } from './rng.js';

const PLANET_DEFS = [
  { name: 'Calder',   type: 'Volcanic', color: '#e2572b', dark: '#7a2a12', radius: 46, ore: 42, salvage: 12, relic: false, blurb: 'Basalt plains split by rivers of slow lava.' },
  { name: 'Ivo',      type: 'Desert',   color: '#d9a05b', dark: '#8a5f2c', radius: 40, ore: 30, salvage: 18, relic: true,  blurb: 'Dune seas hide a buried survey beacon.' },
  { name: 'Marlowe',  type: 'Ocean',    color: '#3f8fd2', dark: '#1d4e7d', radius: 52, ore: 18, salvage: 30, relic: false, blurb: 'One endless ocean; the storms never stop.' },
  { name: 'Tessell',  type: 'Ice',      color: '#bfe3ee', dark: '#5d8a9c', radius: 38, ore: 26, salvage: 22, relic: false, blurb: 'Glacier fields over a black subsurface sea.' },
  { name: 'Bruma',    type: 'Gas Giant',color: '#c98a4b', dark: '#7d4f22', radius: 84, ore: 0,  salvage: 8,  relic: false, blurb: 'Banded clouds. Something small orbits in its shadow.' },
  { name: 'Hallow',   type: 'Barren',   color: '#9a94a3', dark: '#55506a', radius: 34, ore: 36, salvage: 26, relic: true,  blurb: 'Cratered and quiet. A dead colony waits below.' },
  { name: 'Vireo',    type: 'Jungle',   color: '#4da96b', dark: '#1f5c33', radius: 44, ore: 22, salvage: 34, relic: true,  blurb: 'Canopy from pole to pole; the air hums.' },
];

export function generateSystem(seed) {
  const rng = makeRng(seed);
  const star = { name: 'Veyra', x: 0, y: 0, radius: 120, color: '#ffd27a' };

  const planets = PLANET_DEFS.map((def, i) => {
    const orbitR = 520 + i * 430 + range(rng, -60, 60);
    const angle = rng() * Math.PI * 2;
    const orbitSpeed = (0.02 + rng() * 0.02) * (i % 2 === 0 ? 1 : -1);
    return {
      id: 'planet-' + i,
      kind: 'planet',
      name: def.name,
      type: def.type,
      color: def.color,
      dark: def.dark,
      radius: def.radius,
      orbitR,
      angle,
      orbitSpeed,
      ore: def.ore,
      salvage: def.salvage,
      relic: def.relic,
      relicTaken: false,
      mined: 0,
      scanned: false,
      hidden: false,
      blurb: def.blurb,
    };
  });

  // A small moon hidden in Bruma's shadow: only a scan of Bruma reveals it.
  const bruma = planets[4];
  const moon = {
    id: 'moon-nyx',
    kind: 'moon',
    name: 'Nyx',
    type: 'Ice Moon',
    color: '#dfe9f2',
    dark: '#7d93a8',
    radius: 18,
    orbitR: bruma.orbitR,
    angle: bruma.angle + 0.35,
    orbitSpeed: bruma.orbitSpeed,
    ore: 14,
    salvage: 40,
    relic: false,
    relicTaken: false,
    mined: 0,
    scanned: false,
    hidden: true,
    blurb: 'A shepherd moon. Old wreckage rings its equator.',
  };

  const stations = [
    {
      id: 'anchorage', kind: 'station', name: 'Kestrel Anchorage', type: 'Home Station',
      color: '#7fd4ff', dark: '#2b6a8f', radius: 26,
      orbitR: 340, angle: 0.6, orbitSpeed: 0.05,
      blurb: 'Home base. Free fuel, hot coffee, no questions.',
    },
    {
      id: 'outpost', kind: 'station', name: 'Tollgate Outpost', type: 'Fuel Depot',
      color: '#ffc46b', dark: '#8f6420', radius: 22,
      orbitR: 2260, angle: 3.4, orbitSpeed: -0.02,
      blurb: 'Sells fuel for salvage. 25 salvage buys a full tank top-up.',
    },
  ];

  const wrecks = [];
  for (let i = 0; i < 3; i++) {
    const angle = rng() * Math.PI * 2;
    const orbitR = range(rng, 900, 3000);
    wrecks.push({
      id: 'wreck-' + i,
      kind: 'wreck',
      name: pick(rng, ['Derelict Freighter', 'Broken Surveyor', 'Silent Tender']),
      type: 'Wreck',
      color: '#b8b0a0',
      dark: '#5c564a',
      radius: 16,
      orbitR,
      angle,
      orbitSpeed: range(rng, -0.015, 0.015),
      ore: 0,
      salvage: intRange(rng, 28, 55),
      relic: false,
      relicTaken: false,
      mined: 0,
      scanned: false,
      hidden: false,
      blurb: 'Cold hull, dead lights. The manifest is still aboard.',
    });
  }

  // Asteroid belt between Tessell and Bruma: drifting rocks, some mineable.
  const belt = [];
  for (let i = 0; i < 90; i++) {
    const angle = rng() * Math.PI * 2;
    belt.push({
      angle,
      orbitR: range(rng, 1950, 2150),
      radius: range(rng, 4, 11),
      speed: range(rng, 0.008, 0.02) * (rng() < 0.5 ? 1 : -1),
      ore: rng() < 0.3 ? intRange(rng, 4, 10) : 0,
      taken: false,
      seed: rng(),
    });
  }

  // Starfield: three parallax layers, fixed by the seed.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 140; i++) {
      stars.push({
        x: range(rng, -4200, 4200),
        y: range(rng, -4200, 4200),
        r: range(rng, 0.6, 1.6 + layer * 0.5),
        layer,
        tw: rng() * Math.PI * 2,
      });
    }
  }

  return { seed, star, planets, moon, stations, wrecks, belt, stars };
}

export function bodyPosition(body, time) {
  const a = body.angle + body.orbitSpeed * time;
  return { x: Math.cos(a) * body.orbitR, y: Math.sin(a) * body.orbitR };
}

export function allBodies(system) {
  return [...system.planets, system.moon, ...system.stations, ...system.wrecks];
}

export function visibleBodies(system) {
  return allBodies(system).filter((b) => !b.hidden);
}
