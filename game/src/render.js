// Canvas drawing for the space view: starfield, star, orbits, planets,
// stations, wrecks, the belt, the Kestrel herself, particles and scan rings.
import { bodyPosition } from './system.js';

export const VIEW_W = 960;
export const VIEW_H = 800;

export function worldToScreen(cam, wx, wy) {
  return {
    x: (wx - cam.x) * cam.zoom + VIEW_W / 2,
    y: (wy - cam.y) * cam.zoom + VIEW_H / 2,
  };
}

export function screenToWorld(cam, sx, sy) {
  return {
    x: (sx - VIEW_W / 2) / cam.zoom + cam.x,
    y: (sy - VIEW_H / 2) / cam.zoom + cam.y,
  };
}

export function drawSpace(ctx, game) {
  const { system, ship, cam, time } = game;
  ctx.save();
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawStarfield(ctx, game);
  drawStar(ctx, game);
  drawOrbits(ctx, game);
  drawBelt(ctx, game);
  for (const body of system.planets) drawPlanet(ctx, game, body);
  if (!system.moon.hidden) drawPlanet(ctx, game, system.moon);
  for (const body of system.stations) drawStation(ctx, game, body);
  for (const body of system.wrecks) drawWreck(ctx, game, body);
  drawParticles(ctx, game);
  drawShip(ctx, game);
  drawScanPulse(ctx, game);
  drawWaypoint(ctx, game);
  drawRangeHint(ctx, game);
  ctx.restore();
}

function drawStarfield(ctx, game) {
  const { cam, system, time } = game;
  for (const s of system.stars) {
    const par = 0.25 + s.layer * 0.22;
    const sx = (s.x - cam.x * par) * cam.zoom + VIEW_W / 2;
    const sy = (s.y - cam.y * par) * cam.zoom + VIEW_H / 2;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.tw);
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.25);
    ctx.fillStyle = s.layer === 2 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r * cam.zoom + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, game) {
  const { system, cam } = game;
  const p = worldToScreen(cam, system.star.x, system.star.y);
  const r = system.star.radius * cam.zoom;
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 4);
  glow.addColorStop(0, 'rgba(255, 210, 122, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 80, 0.16)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - r * 4, p.y - r * 4, r * 8, r * 8);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, r), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r * 0.55), 0, Math.PI * 2); ctx.fill();
  if (cam.zoom > 0.2) label(ctx, p.x, p.y - r - 10, 'VEYRA', '#ffd27a');
}

function drawOrbits(ctx, game) {
  const { system, cam } = game;
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.14)';
  ctx.lineWidth = 1;
  const center = worldToScreen(cam, 0, 0);
  for (const body of [...system.planets, ...system.stations]) {
    ctx.beginPath();
    ctx.arc(center.x, center.y, body.orbitR * cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBelt(ctx, game) {
  const { system, cam, time } = game;
  ctx.fillStyle = '#8d8578';
  for (const rock of system.belt) {
    if (rock.taken) continue;
    const a = rock.angle + rock.speed * time;
    const p = worldToScreen(cam, Math.cos(a) * rock.orbitR, Math.sin(a) * rock.orbitR);
    if (p.x < -10 || p.x > VIEW_W + 10 || p.y < -10 || p.y > VIEW_H + 10) continue;
    ctx.globalAlpha = rock.ore > 0 ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, rock.radius * cam.zoom), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function surfaceDetail(ctx, body, p, r, time) {
  // Seeded-looking surface marks: craters on rocky worlds, bands on giants.
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = body.dark;
  if (body.type === 'Gas Giant') {
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.35;
      const y = p.y - r + (i + 0.5) * (2 * r / 5);
      ctx.fillRect(p.x - r, y - r * 0.09, r * 2, r * 0.18);
    }
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(p.x + r * 0.3, p.y + r * 0.25, r * 0.28, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const n = 5 + (body.radius % 4);
    for (let i = 0; i < n; i++) {
      const a = (i * 2.399) % (Math.PI * 2);
      const d = (i * 0.37) % 0.6;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * d, p.y + Math.sin(a) * r * d, r * (0.08 + (i % 3) * 0.04), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, game, body) {
  const { cam, time } = game;
  const pos = bodyPosition(body, time);
  const p = worldToScreen(cam, pos.x, pos.y);
  const r = Math.max(2, body.radius * cam.zoom);
  if (p.x < -r - 60 || p.x > VIEW_W + r + 60 || p.y < -r - 60 || p.y > VIEW_H + r + 60) return;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, r * 1.5);
  halo.addColorStop(0, body.color + '44');
  halo.addColorStop(1, body.color + '00');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = body.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  if (r > 6) surfaceDetail(ctx, body, p, r, time);
  // Night side shading.
  ctx.fillStyle = 'rgba(3, 5, 12, 0.35)';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, Math.PI * 0.15, Math.PI * 1.15); ctx.fill();

  if (body.type === 'Gas Giant') {
    ctx.strokeStyle = 'rgba(220, 190, 140, 0.5)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 1.7, r * 0.42, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (cam.zoom > 0.18) {
    label(ctx, p.x, p.y - r - 10, body.name.toUpperCase(), body.scanned ? '#e8f2ff' : '#9fb2cc');
    if (!body.scanned) {
      ctx.fillStyle = '#7fd4ff';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('? UNSCANNED', p.x, p.y - r - 24);
    } else if (body.relic && !body.relicTaken) {
      ctx.fillStyle = '#ffd27a';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('◆ RELIC SIGNAL', p.x, p.y - r - 24);
    }
  }
  if (game.nearest && game.nearest.body === body) {
    ctx.strokeStyle = '#7fd4ff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawStation(ctx, game, body) {
  const { cam, time } = game;
  const pos = bodyPosition(body, time);
  const p = worldToScreen(cam, pos.x, pos.y);
  const r = Math.max(3, body.radius * cam.zoom);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = body.color;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, r * 0.2), 0, Math.PI * 2); ctx.fill();
  if (cam.zoom > 0.18) label(ctx, p.x, p.y - r - 10, body.name.toUpperCase(), '#cfe8ff');
  if (game.nearest && game.nearest.body === body) {
    ctx.strokeStyle = '#7fd4ff';
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawWreck(ctx, game, body) {
  const { cam, time } = game;
  const pos = bodyPosition(body, time);
  const p = worldToScreen(cam, pos.x, pos.y);
  const r = Math.max(2.5, body.radius * cam.zoom);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(body.angle + time * 0.05);
  ctx.strokeStyle = body.salvage > 0 ? '#b8b0a0' : '#5c564a';
  ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.4); ctx.lineTo(r * 0.6, -r * 0.5); ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.5, r * 0.5); ctx.lineTo(-r * 0.7, r * 0.4); ctx.closePath();
  ctx.stroke();
  ctx.restore();
  if (cam.zoom > 0.18) label(ctx, p.x, p.y - r - 10, body.name.toUpperCase(), body.salvage > 0 ? '#d8cdb8' : '#6d675c');
  if (game.nearest && game.nearest.body === body) {
    ctx.strokeStyle = '#7fd4ff';
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const p = worldToScreen(game.cam, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, pt.size * game.cam.zoom), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, game) {
  const { ship, cam } = game;
  const p = worldToScreen(cam, ship.x, ship.y);
  const s = Math.max(6, 14 * cam.zoom + 4);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 0.8 + Math.random() * 0.5;
    const grad = ctx.createLinearGradient(-s * 0.9, 0, -s * 2.4 * flick, 0);
    grad.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
    grad.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.28);
    ctx.lineTo(-s * 2.4 * flick, 0);
    ctx.lineTo(-s * 0.8, s * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long salvage skiff with a cargo claw.
  ctx.fillStyle = '#dfe7f2';
  ctx.beginPath();
  ctx.moveTo(s * 1.3, 0);
  ctx.lineTo(-s * 0.7, -s * 0.62);
  ctx.lineTo(-s * 1.0, -s * 0.28);
  ctx.lineTo(-s * 1.0, s * 0.28);
  ctx.lineTo(-s * 0.7, s * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b3a55';
  ctx.beginPath();
  ctx.moveTo(s * 0.9, 0);
  ctx.lineTo(s * 0.1, -s * 0.3);
  ctx.lineTo(s * 0.1, s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath(); ctx.arc(s * 0.45, 0, s * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9fb2cc';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-s * 1.0, -s * 0.5); ctx.lineTo(-s * 1.35, -s * 0.75); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 1.0, s * 0.5); ctx.lineTo(-s * 1.35, s * 0.75); ctx.stroke();
  ctx.restore();
  if (cam.zoom > 0.3) label(ctx, p.x, p.y - s - 12, 'KESTREL', '#e8f2ff');
}

function drawScanPulse(ctx, game) {
  if (!game.scan) return;
  const p = worldToScreen(game.cam, game.scan.pos.x, game.scan.pos.y);
  const progress = game.scan.t / 1.6;
  const maxR = 260 * game.cam.zoom;
  ctx.strokeStyle = `rgba(127, 212, 255, ${0.9 - progress * 0.6})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 12 + progress * maxR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.beginPath(); ctx.arc(p.x, p.y, 12 + progress * maxR * 0.6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7fd4ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  // Below the planet: the name label sits above it.
  ctx.fillText(`SCANNING ${game.scan.body.name.toUpperCase()}… ${Math.round(progress * 100)}%`, p.x, p.y + (game.scan.body.radius * game.cam.zoom) + 30);
}

function drawWaypoint(ctx, game) {
  if (!game.waypoint) return;
  const shipP = worldToScreen(game.cam, game.ship.x, game.ship.y);
  const wp = worldToScreen(game.cam, game.waypoint.x, game.waypoint.y);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.45)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(shipP.x, shipP.y); ctx.lineTo(wp.x, wp.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(wp.x, wp.y, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wp.x - 12, wp.y); ctx.lineTo(wp.x + 12, wp.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wp.x, wp.y - 12); ctx.lineTo(wp.x, wp.y + 12); ctx.stroke();
}

function drawRangeHint(ctx, game) {
  if (game.mode !== 'playing' || game.scan || game.mining) return;
  const n = game.nearest;
  if (!n || n.edge > 420) return;
  const p = worldToScreen(game.cam, n.pos.x, n.pos.y);
  ctx.fillStyle = '#7fd4ff';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  const action = n.body.scanned ? (n.body.kind === 'wreck' ? '[F] SALVAGE' : '[F] MINE') : '[E] SCAN';
  ctx.fillText(action, p.x, p.y + (n.body.radius * game.cam.zoom) + 26);
}

function label(ctx, x, y, text, color) {
  ctx.fillStyle = color;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}
