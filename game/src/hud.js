// The side panel and overlays: resources, survey progress, the discovery
// log, controls, and the title / stranded / victory screens. Drawn on the
// same canvas so every screenshot shows the whole game at a glance.
import { VIEW_W, VIEW_H } from './render.js';
import { cargoScore, surveyProgress } from './scan.js';
import { shipSpeed } from './ship.js';

const PANEL_X = VIEW_W;
const PANEL_W = 1280 - VIEW_W;

export function drawHud(ctx, game) {
  const { ship, cargo, clock } = game;
  ctx.save();
  // Panel background.
  ctx.fillStyle = '#0a0f1e';
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW_H);
  ctx.strokeStyle = '#22314f';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(PANEL_X + 0.5, 0); ctx.lineTo(PANEL_X + 0.5, VIEW_H); ctx.stroke();

  let y = 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fd4ff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('KESTREL // SALVAGE', PANEL_X + 16, y);
  y += 22;
  ctx.fillStyle = '#5d7290';
  ctx.font = '11px monospace';
  ctx.fillText('VEYRA REACH · MISSION CLOCK ' + formatClock(clock), PANEL_X + 16, y);

  y += 30;
  sectionTitle(ctx, 'RESOURCES', PANEL_X + 16, y);
  y += 24;
  y = resourceRow(ctx, '◈ SALVAGE', cargo.salvage, '#ffd27a', y);
  y = resourceRow(ctx, '⬢ ORE', cargo.ore, '#d9a05b', y);
  y = resourceRow(ctx, '▣ DATA', cargo.data, '#7fd4ff', y);
  y = resourceRow(ctx, '◆ RELICS', cargo.relics + ' / 3', '#ff9ecf', y);
  y += 8;
  ctx.fillStyle = '#8fa3c0';
  ctx.font = '12px monospace';
  ctx.fillText('SCORE ' + cargoScore(cargo), PANEL_X + 16, y);

  y += 34;
  sectionTitle(ctx, 'FUEL', PANEL_X + 16, y);
  y += 12;
  fuelGauge(ctx, ship.fuel, ship.maxFuel, PANEL_X + 16, y, PANEL_W - 32, 14);
  y += 30;
  ctx.fillStyle = ship.fuel < 20 ? '#ff7a6b' : '#8fa3c0';
  ctx.font = '11px monospace';
  ctx.fillText(ship.fuel < 20 ? '⚠ LOW FUEL — dock at Anchorage' : 'SPEED ' + Math.round(shipSpeed(ship)) + ' u/s', PANEL_X + 16, y);

  y += 30;
  sectionTitle(ctx, 'GRAND SURVEY', PANEL_X + 16, y);
  y += 22;
  const prog = surveyProgress(game.system);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = '12px monospace';
  ctx.fillText(`Scan all planets: ${prog.scanned}/${prog.total}`, PANEL_X + 16, y);
  y += 18;
  ctx.fillText(`Recover relics:   ${prog.relics}/${prog.relicTotal}`, PANEL_X + 16, y);
  y += 18;
  const done = prog.scanned + prog.relics;
  const total = prog.total + prog.relicTotal;
  ctx.fillStyle = '#22314f';
  ctx.fillRect(PANEL_X + 16, y, PANEL_W - 32, 8);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(PANEL_X + 16, y, (PANEL_W - 32) * (done / total), 8);

  y += 34;
  sectionTitle(ctx, 'DISCOVERY LOG', PANEL_X + 16, y);
  y += 8;
  drawLog(ctx, game, PANEL_X + 16, y, PANEL_W - 32, VIEW_H - y - 118);

  // Controls footer.
  const fy = VIEW_H - 100;
  ctx.strokeStyle = '#22314f';
  ctx.beginPath(); ctx.moveTo(PANEL_X, fy - 12); ctx.lineTo(1280, fy - 12); ctx.stroke();
  ctx.fillStyle = '#5d7290';
  ctx.font = '11px monospace';
  const controls = [
    'W thrust · A/D turn · S brake',
    'Click: set course · E: scan',
    'F: mine / salvage · M: star map',
    'R: buy fuel at Tollgate (25 salv)',
  ];
  controls.forEach((line, i) => ctx.fillText(line, PANEL_X + 16, fy + i * 16));

  drawTopBar(ctx, game);
  ctx.restore();
}

function sectionTitle(ctx, text, x, y) {
  ctx.fillStyle = '#7fd4ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(text, x, y);
  ctx.fillStyle = '#22314f';
  ctx.fillRect(x, y + 6, 288, 1);
}

function resourceRow(ctx, labelText, value, color, y) {
  ctx.fillStyle = '#c8d6ea';
  ctx.font = '13px monospace';
  ctx.fillText(labelText, 976, y);
  ctx.fillStyle = color;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(String(value), 1264, y);
  ctx.textAlign = 'left';
  return y + 22;
}

function fuelGauge(ctx, fuel, max, x, y, w, h) {
  ctx.fillStyle = '#16223a';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, fuel / max);
  ctx.fillStyle = frac < 0.2 ? '#ff7a6b' : frac < 0.45 ? '#ffc46b' : '#5fd68a';
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = '#22314f';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(fuel) + ' / ' + max, x + w / 2, y + h - 3);
  ctx.textAlign = 'left';
}

function drawLog(ctx, game, x, y, w, maxH) {
  const entries = game.log.slice(0, 9);
  ctx.font = '11px monospace';
  let cy = y + 12;
  for (const entry of entries) {
    const lines = wrapText(ctx, entry.text, w - 60);
    if (cy + lines.length * 14 > y + maxH) break;
    ctx.fillStyle = '#5d7290';
    ctx.fillText('T+' + formatClock(entry.time), x, cy);
    ctx.fillStyle = '#c8d6ea';
    lines.forEach((line, i) => ctx.fillText(line, x + 52, cy + i * 14));
    cy += Math.max(14, lines.length * 14) + 5;
  }
  if (entries.length === 0) {
    ctx.fillStyle = '#5d7290';
    ctx.fillText('No discoveries yet. Fly to a', x, y + 12);
    ctx.fillText('planet and press E to scan.', x, y + 26);
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 34);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STARLIGHT SALVAGE', 14, 22);
  ctx.fillStyle = '#8fa3c0';
  ctx.font = '12px monospace';
  const target = game.nearest ? game.nearest.body.name.toUpperCase() : '—';
  const dist = game.nearest ? Math.round(game.nearest.edge) + 'u' : '';
  ctx.fillText(`NEAREST: ${target} ${dist}`, 240, 22);
  ctx.textAlign = 'right';
  ctx.fillText(game.mapMode ? '★ STAR MAP — M to close' : 'M: STAR MAP', VIEW_W - 14, 22);
  ctx.textAlign = 'left';
}

export function formatClock(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.86)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('STARLIGHT SALVAGE', 640, 260);
  ctx.fillStyle = '#7fd4ff';
  ctx.font = '18px monospace';
  ctx.fillText('a salvage run across the Veyra Reach', 640, 300);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = '15px monospace';
  const lines = [
    'Pilot the skiff Kestrel through a living star system.',
    'Scan seven planets, crack asteroids, strip wrecks,',
    'and recover three pre-Collapse relics before your fuel',
    'and your nerve run out. Every route costs fuel —',
    'choose where the next burn takes you.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 360 + i * 26));
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 540);
  ctx.fillStyle = '#5d7290';
  ctx.font = '13px monospace';
  ctx.fillText('W thrust · A/D turn · S brake · Click to set course · E scan · F mine · M star map', 640, 580);
  ctx.textAlign = 'left';
}

export function drawEndScreen(ctx, game, kind) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.82)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  if (kind === 'win') {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 46px monospace';
    ctx.fillText('GRAND SURVEY COMPLETE', 640, 300);
    ctx.fillStyle = '#c8d6ea';
    ctx.font = '16px monospace';
    ctx.fillText('All seven planets scanned. All three relics home.', 640, 350);
  } else {
    ctx.fillStyle = '#ff7a6b';
    ctx.font = 'bold 46px monospace';
    ctx.fillText('STRANDED IN THE DARK', 640, 300);
    ctx.fillStyle = '#c8d6ea';
    ctx.font = '16px monospace';
    ctx.fillText('Fuel gone, drift carrying you nowhere. The Reach keeps its secrets.', 640, 350);
  }
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FINAL SCORE ' + game.finalScore, 640, 420);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#8fa3c0';
  ctx.fillText(`Salvage ${game.cargo.salvage} · Ore ${game.cargo.ore} · Data ${game.cargo.data} · Relics ${game.cargo.relics} · Time ${formatClock(game.clock)}`, 640, 455);
  ctx.fillStyle = '#e8f2ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('PRESS R TO FLY AGAIN', 640, 540);
  ctx.textAlign = 'left';
}
