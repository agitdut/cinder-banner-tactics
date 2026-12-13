// render.js — draws the war table on canvas: patterned terrain, translucent
// move/attack overlays that never hide the board, distinct unit silhouettes,
// health bars, status icons, projectiles, blasts and floating combat text.

import { COLS, ROWS, tileChar } from "./maps.js";
import { CLASSES } from "./units.js";

export const TILE = 64;
const INK = "#2a1a0c";

function hash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

function drawTerrain(ctx, game, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = tileChar(game.map, x, y);
    const px = x * TILE, py = y * TILE;
    const checker = (x + y) % 2 === 0;
    if (ch === "~") {
      ctx.fillStyle = checker ? "#2e6f9e" : "#2a6592";
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = "rgba(190,230,255,.75)"; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const wy = py + 14 + i * 18 + Math.sin(time / 700 + x + i) * 2;
        ctx.beginPath();
        ctx.arc(px + 16 + (i % 2) * 14, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + 42 - (i % 2) * 10, wy + 4, 8, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      continue;
    }
    ctx.fillStyle = checker ? "#7ba24c" : "#729647";
    if (ch === "F") ctx.fillStyle = checker ? "#4e7a3a" : "#477034";
    if (ch === "H") ctx.fillStyle = checker ? "#a98a52" : "#9d7f4a";
    if (ch === "=") ctx.fillStyle = checker ? "#c2a06b" : "#b7955f";
    if (ch === "B") ctx.fillStyle = "#8a6844";
    if (ch === "#") ctx.fillStyle = "#6e6258";
    if (ch === "T") ctx.fillStyle = checker ? "#b8a888" : "#ab9c7c";
    ctx.fillRect(px, py, TILE, TILE);

    if (ch === "." || ch === "=") {
      ctx.fillStyle = ch === "=" ? "rgba(90,64,32,.35)" : "rgba(46,84,28,.5)";
      for (let i = 0; i < 7; i++) {
        const gx = px + 6 + hash(x, y, i) * 52, gy = py + 8 + hash(y, x, i + 9) * 48;
        if (ch === "=") ctx.fillRect(gx, gy, 4, 3);
        else { ctx.fillRect(gx, gy, 2, 6); ctx.fillRect(gx + 3, gy + 2, 2, 4); }
      }
      if (ch === "=") {
        ctx.strokeStyle = "rgba(90,64,32,.45)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, py + 12); ctx.lineTo(px + TILE, py + 12);
        ctx.moveTo(px, py + TILE - 12); ctx.lineTo(px + TILE, py + TILE - 12); ctx.stroke();
      }
    }
    if (ch === "F") {
      for (const [tx, ty, s] of [[20, 40, 1], [44, 34, 0.85], [32, 50, 0.7]]) {
        ctx.fillStyle = "#4a3220";
        ctx.fillRect(px + tx - 2.5, py + ty, 5, 12 * s);
        ctx.fillStyle = "#2e5c26";
        ctx.beginPath();
        ctx.moveTo(px + tx, py + ty - 30 * s);
        ctx.lineTo(px + tx + 15 * s, py + ty + 4);
        ctx.lineTo(px + tx - 15 * s, py + ty + 4);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#3a7030";
        ctx.beginPath();
        ctx.moveTo(px + tx, py + ty - 30 * s);
        ctx.lineTo(px + tx + 9 * s, py + ty - 6);
        ctx.lineTo(px + tx - 9 * s, py + ty - 6);
        ctx.closePath(); ctx.fill();
      }
    }
    if (ch === "H") {
      ctx.fillStyle = "#8a6c3c";
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 32, py + 16); ctx.lineTo(px + 58, py + 52);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c8b088";
      ctx.beginPath();
      ctx.moveTo(px + 32, py + 16); ctx.lineTo(px + 42, py + 30); ctx.lineTo(px + 32, py + 36);
      ctx.lineTo(px + 23, py + 29); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(70,50,20,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 14, py + 52); ctx.lineTo(px + 50, py + 52); ctx.stroke();
    }
    if (ch === "B") {
      ctx.fillStyle = "#2e6f9e"; ctx.fillRect(px, py, TILE, 7); ctx.fillRect(px, py + TILE - 7, TILE, 7);
      ctx.fillStyle = "#9a7648";
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 9 + i * 13, TILE - 6, 9);
      ctx.strokeStyle = "#5c4020"; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) ctx.strokeRect(px + 3, py + 9 + i * 13, TILE - 6, 9);
      ctx.fillStyle = "#6e4e28";
      ctx.fillRect(px + 2, py + 4, 6, TILE - 8); ctx.fillRect(px + TILE - 8, py + 4, 6, TILE - 8);
    }
    if (ch === "#") {
      ctx.fillStyle = "#7d7062";
      ctx.fillRect(px + 4, py + 10, TILE - 8, TILE - 14);
      ctx.strokeStyle = "#4a4038"; ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath(); ctx.moveTo(px + 4, py + 26 + r * 14); ctx.lineTo(px + TILE - 4, py + 26 + r * 14); ctx.stroke();
        for (let cix = 0; cix < 3; cix++) {
          const bx = px + 18 + cix * 16 + (r % 2) * 8;
          ctx.beginPath(); ctx.moveTo(bx, py + 12 + r * 14); ctx.lineTo(bx, py + 26 + r * 14); ctx.stroke();
        }
      }
      ctx.fillStyle = "#958672";
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 15, py + 3, 10, 9);
    }
    if (ch === "T") {
      ctx.strokeStyle = "#7a6a4a"; ctx.lineWidth = 2;
      ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
      ctx.fillStyle = "#8f2a1a";
      ctx.beginPath();
      ctx.moveTo(px + 32, py + 8); ctx.lineTo(px + 46, py + 14); ctx.lineTo(px + 32, py + 22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5c4020"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 32, py + 8); ctx.lineTo(px + 32, py + 40); ctx.stroke();
      ctx.fillStyle = "#e8b64c";
      ctx.beginPath(); ctx.arc(px + 32, py + 48, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8f2a1a"; ctx.font = "bold 10px Georgia"; ctx.textAlign = "center";
      ctx.fillText("✚", px + 32, py + 52);
    }
  }
  ctx.strokeStyle = "rgba(40,58,24,.4)"; ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(COLS * TILE, y * TILE); ctx.stroke(); }
}

function drawOverlays(ctx, view, time) {
  const pulse = 0.16 + Math.sin(time / 260) * 0.045;
  for (const t of view.moveTiles || []) {
    ctx.fillStyle = `rgba(64,150,255,${pulse + 0.1})`;
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "rgba(170,220,255,.85)"; ctx.lineWidth = 2;
    ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = "rgba(230,245,255,.95)";
    ctx.beginPath(); ctx.arc(t.x * TILE + 32, t.y * TILE + 32, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const t of view.attackTiles || []) {
    ctx.fillStyle = "rgba(232,64,40,.20)";
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "rgba(255,110,80,.9)"; ctx.lineWidth = 2;
    const px = t.x * TILE, py = t.y * TILE, L = 13;
    ctx.beginPath();
    ctx.moveTo(px + 3, py + 3 + L); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px + 3 + L, py + 3);
    ctx.moveTo(px + TILE - 3 - L, py + 3); ctx.lineTo(px + TILE - 3, py + 3); ctx.lineTo(px + TILE - 3, py + 3 + L);
    ctx.moveTo(px + TILE - 3, py + TILE - 3 - L); ctx.lineTo(px + TILE - 3, py + TILE - 3); ctx.lineTo(px + TILE - 3 - L, py + TILE - 3);
    ctx.moveTo(px + 3 + L, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3 - L);
    ctx.stroke();
  }
  for (const t of view.abilityTiles || []) {
    ctx.fillStyle = "rgba(255,170,40,.30)";
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "#ffb02e"; ctx.lineWidth = 2.5;
    ctx.strokeRect(t.x * TILE + 4, t.y * TILE + 4, TILE - 8, TILE - 8);
  }
  if (view.hover) {
    ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3;
    ctx.strokeRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (view.pathPreview && view.pathPreview.length > 1) {
    ctx.strokeStyle = "rgba(255,243,214,.95)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.setLineDash([2, 9]);
    ctx.beginPath();
    view.pathPreview.forEach((p, i) => {
      const cx = p.x * TILE + 32, cy = p.y * TILE + 32;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
}

// One silhouette per class: shield, bow, pointed hat, sun disc, horse, horns,
// hood, pike, tall hex hat, wings, crowned warlord.
function drawUnitBody(ctx, unit, cx, cy, time) {
  const c = CLASSES[unit.cls];
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  ctx.lineJoin = "round";
  const body = (w, h, color) => {
    ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 20); ctx.lineTo(-w / 2 + 3, -h); ctx.quadraticCurveTo(0, -h - 8, w / 2 - 3, -h);
    ctx.lineTo(w / 2, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  const head = (r = 9, skin = "#f0c8a0") => {
    ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -16, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  switch (c.shape) {
    case "knight": {
      body(34, 4, c.color); head(9, "#d8dce4");
      ctx.fillStyle = "#c8432b";
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(14, -30, 16, -18);
      ctx.quadraticCurveTo(6, -20, 0, -19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8b64c"; ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-16, -8); ctx.lineTo(2, -8); ctx.lineTo(2, 8);
      ctx.quadraticCurveTo(-7, 18, -16, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8f2a1a"; ctx.fillRect(-10, -5, 4, 14); ctx.fillRect(-14, 0, 12, 4);
      ctx.strokeStyle = "#e8ecf2"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(24, -14); ctx.stroke();
      break;
    }
    case "archer": {
      body(28, 2, c.color);
      ctx.fillStyle = "#38682c"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(13, -8); ctx.lineTo(-13, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      head(8);
      ctx.strokeStyle = "#7a4d16"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(16, 0, 17, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
      ctx.strokeStyle = "#f3e7cf"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(24, -15); ctx.lineTo(24, 15); ctx.stroke();
      ctx.strokeStyle = "#d8dce4"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(27, 0); ctx.stroke();
      break;
    }
    case "mage": {
      body(30, 0, c.color); head(8.5);
      ctx.fillStyle = "#5a3494"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4, -42); ctx.lineTo(13, -18); ctx.lineTo(-15, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd98a"; ctx.font = "bold 11px Georgia"; ctx.textAlign = "center";
      ctx.fillText("★", -2, -24);
      ctx.strokeStyle = "#7a4d16"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(16, 20); ctx.lineTo(20, -18); ctx.stroke();
      const glow = 6 + Math.sin(time / 200 + unit.id) * 1.6;
      ctx.fillStyle = "#ff8a3c";
      ctx.beginPath(); ctx.arc(20, -23, glow, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe9b8";
      ctx.beginPath(); ctx.arc(20, -23, glow * 0.45, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "cleric": {
      body(30, 2, c.color); head(8.5);
      ctx.strokeStyle = "#e8a41c"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, -17, 14, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time / 2400;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 15, -17 + Math.sin(a) * 15);
        ctx.lineTo(Math.cos(a) * 19, -17 + Math.sin(a) * 19); ctx.stroke();
      }
      ctx.fillStyle = "#e8a41c";
      ctx.fillRect(-2.5, -6, 5, 20); ctx.fillRect(-8, 0, 16, 5);
      break;
    }
    case "rider": {
      ctx.fillStyle = "#8a5a30"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-2, 10, 21, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 4); ctx.lineTo(26, -8); ctx.lineTo(31, -4); ctx.lineTo(20, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#5c3410";
      ctx.fillRect(-18, 16, 4, 10); ctx.fillRect(10, 16, 4, 10);
      ctx.beginPath(); ctx.moveTo(-22, 4); ctx.quadraticCurveTo(-30, 14, -24, 22);
      ctx.quadraticCurveTo(-18, 12, -18, 6); ctx.closePath(); ctx.fill();
      body(22, 14, c.color);
      ctx.save(); ctx.translate(0, -8); head(8); ctx.restore();
      ctx.fillStyle = "#c8432b";
      ctx.beginPath(); ctx.moveTo(8, -22); ctx.lineTo(26, -17); ctx.lineTo(8, -12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#e8ecf2"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(26, -18); ctx.stroke();
      break;
    }
    case "brute": {
      body(42, 2, c.color); head(10, "#c89878");
      ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(-13, -20, 8, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(13, -20, 8, Math.PI * 1.1, Math.PI * 2.1); ctx.stroke();
      ctx.fillStyle = "#5a4632"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(-24, -8, 16, 28); ctx.strokeRect(-24, -8, 16, 28);
      ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(26, -12); ctx.stroke();
      ctx.fillStyle = "#8a8f98";
      ctx.beginPath(); ctx.moveTo(26, -20); ctx.lineTo(33, -8); ctx.lineTo(20, -6); ctx.closePath(); ctx.fill();
      break;
    }
    case "skirmisher": {
      body(26, 2, c.color);
      ctx.fillStyle = "#4a2432"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(12, -8); ctx.lineTo(-12, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      head(7.5, "#d8b090");
      ctx.strokeStyle = "#e8ecf2"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(25, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-23, 0); ctx.stroke();
      ctx.fillStyle = "#d8c8b0"; ctx.fillRect(-11, 2, 22, 4);
      break;
    }
    case "lancer": {
      body(30, 2, c.color); head(8.5);
      ctx.fillStyle = "#8a8f98"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -32, 9, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#7a4d16"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(8, 20); ctx.lineTo(30, -26); ctx.stroke();
      ctx.fillStyle = "#e8ecf2";
      ctx.beginPath(); ctx.moveTo(30, -34); ctx.lineTo(35, -22); ctx.lineTo(26, -21); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c8432b";
      ctx.beginPath(); ctx.moveTo(24, -20); ctx.lineTo(36, -16); ctx.lineTo(23, -12); ctx.closePath(); ctx.fill();
      break;
    }
    case "hexer": {
      body(28, 0, c.color); head(8, "#c8d8b0");
      ctx.fillStyle = "#2e1a4a"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(3, -46); ctx.lineTo(14, -18); ctx.lineTo(-14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9fe8c8"; ctx.beginPath(); ctx.arc(0, -26, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3a2a18"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(-19, -14); ctx.stroke();
      ctx.fillStyle = "#9fe8c8";
      ctx.beginPath(); ctx.arc(-19, -19, 5.5 + Math.sin(time / 230 + unit.id) * 1.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "wyvern": {
      const flap = Math.sin(time / 260 + unit.id * 2) * 7;
      ctx.fillStyle = "#1f5042"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 4, -6);
        ctx.quadraticCurveTo(s * 30, -26 - flap, s * 34, -8 - flap);
        ctx.quadraticCurveTo(s * 22, -12, s * 24, 2);
        ctx.quadraticCurveTo(s * 12, -2, s * 6, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.ellipse(0, 4, 13, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      head(8, "#7ab89a");
      ctx.fillStyle = "#ffd98a";
      ctx.beginPath(); ctx.moveTo(-7, -22); ctx.lineTo(-11, -31); ctx.lineTo(-3, -24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(11, -31); ctx.lineTo(3, -24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#1f5042"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(10, 28, 4, 34); ctx.stroke();
      break;
    }
    case "warlord": {
      ctx.fillStyle = "#3a0f0a";
      ctx.beginPath(); ctx.moveTo(-20, -6); ctx.lineTo(20, -6); ctx.lineTo(26, 24); ctx.lineTo(-26, 24); ctx.closePath(); ctx.fill();
      body(40, 4, c.color); head(10, "#d8a878");
      ctx.fillStyle = "#e8b64c"; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11, -22); ctx.lineTo(-11, -34); ctx.lineTo(-5, -26); ctx.lineTo(0, -38);
      ctx.lineTo(5, -26); ctx.lineTo(11, -34); ctx.lineTo(11, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e8b64c"; ctx.fillRect(-14, -2, 28, 6);
      ctx.strokeStyle = "#e8ecf2"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(30, -20); ctx.stroke();
      ctx.fillStyle = "#ff8a3c";
      ctx.beginPath(); ctx.arc(30, -24, 5 + Math.sin(time / 180) * 1.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: body(30, 2, c.color); head(9);
  }
  ctx.restore();
}

function drawUnit(ctx, game, unit, view, time) {
  const pos = view.animPos && view.animPos.get(unit.id);
  const cx = (pos ? pos.x : unit.x) * TILE + 32;
  const cy = (pos ? pos.y : unit.y) * TILE + 34;
  const c = CLASSES[unit.cls];
  const done = unit.side === "player" && game.phase === "player" && unit.acted;
  ctx.save();
  if (done) ctx.globalAlpha = 0.55;
  ctx.fillStyle = "rgba(20,30,12,.4)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === "player" ? "#57a8ff" : "#ff6a4d";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 23, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
  if (view.selected && view.selected.id === unit.id) {
    ctx.strokeStyle = "#ffe45e"; ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]); ctx.lineDashOffset = -time / 40;
    ctx.beginPath(); ctx.arc(cx, cy - 4, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffe45e";
    const ty = cy - 46 + Math.sin(time / 240) * 3;
    ctx.beginPath(); ctx.moveTo(cx - 8, ty); ctx.lineTo(cx + 8, ty); ctx.lineTo(cx, ty + 11); ctx.closePath(); ctx.fill();
  }
  const flash = view.flashes && view.flashes.get(unit.id);
  drawUnitBody(ctx, unit, cx, cy, time);
  if (flash && time - flash < 260) {
    ctx.globalAlpha = 0.55 * (1 - (time - flash) / 260);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cx, cy - 4, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = done ? 0.55 : 1;
  }
  // class badge
  ctx.fillStyle = c.color; ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(cx - 22, cy - 24, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px Georgia"; ctx.textAlign = "center";
  ctx.fillText(c.label[0], cx - 22, cy - 20);
  if (unit.marked) {
    ctx.fillStyle = "#ff8a3c"; ctx.font = "bold 17px Georgia";
    ctx.fillText("◎", cx + 23, cy - 20);
  }
  if (unit.guarding) {
    ctx.font = "15px Georgia"; ctx.fillText("🛡", cx + 23, cy + 16);
  }
  if (done) {
    ctx.fillStyle = "#2e6b21"; ctx.font = "bold 17px Georgia";
    ctx.fillText("✓", cx + 22, cy - 22);
  }
  // name + hp bar
  ctx.font = "bold 11.5px Georgia"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(20,14,6,.72)";
  const nameW = ctx.measureText(unit.name).width + 10;
  ctx.beginPath(); ctx.roundRect(cx - nameW / 2, cy + 27, nameW, 14, 6); ctx.fill();
  ctx.fillStyle = unit.side === "player" ? "#cfe6ff" : "#ffd2c2";
  ctx.fillText(unit.name, cx, cy + 38);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = "rgba(20,14,6,.8)"; ctx.fillRect(cx - 22, cy - 40, 44, 7);
  ctx.fillStyle = frac > 0.5 ? "#57c84c" : frac > 0.25 ? "#e8b64c" : "#e04a30";
  ctx.fillRect(cx - 21, cy - 39, 42 * frac, 5);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 9.5px Georgia";
  ctx.fillText(String(unit.hp), cx, cy - 33.5);
  ctx.restore();
}

function drawEffects(ctx, view, time) {
  for (const p of view.projectiles || []) {
    const t = Math.min(1, (time - p.born) / p.dur);
    const x = p.x1 + (p.x2 - p.x1) * t;
    const y = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * 26;
    ctx.save(); ctx.translate(x, y);
    ctx.rotate(Math.atan2(p.y2 - p.y1, p.x2 - p.x1));
    if (p.kind === "arrow") {
      ctx.strokeStyle = "#f3e7cf"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = "#e8ecf2";
      ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(8, -4); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = p.kind === "hex" ? "#9fe8c8" : "#ff8a3c";
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3d6";
      ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const e of view.effects || []) {
    const age = (time - e.born) / e.dur;
    if (age > 1) continue;
    const cx = e.x * TILE + 32, cy = e.y * TILE + 32;
    if (e.kind === "nova") {
      const r = 30 + age * 78;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, `rgba(255,240,190,${0.95 * (1 - age)})`);
      grad.addColorStop(0.45, `rgba(255,130,40,${0.8 * (1 - age)})`);
      grad.addColorStop(1, "rgba(200,50,20,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 22; i++) {
        const a = hash(i, e.seed, 3) * Math.PI * 2;
        const d = age * (46 + hash(i, e.seed, 5) * 62);
        ctx.fillStyle = i % 3 ? "#ffb02e" : "#ffe9b8";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d - age * 26, 3.4 - age * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(255,176,46,${1 - age})`; ctx.lineWidth = 4;
      ctx.strokeRect(e.x * TILE - TILE + 3, e.y * TILE - TILE + 3, TILE * 3 - 6, TILE * 3 - 6);
    }
    if (e.kind === "heal" || e.kind === "shield" || e.kind === "mark") {
      const color = e.kind === "heal" ? "#7fe87a" : e.kind === "shield" ? "#9fd0ff" : "#ff8a3c";
      ctx.strokeStyle = color; ctx.lineWidth = 3.5;
      ctx.globalAlpha = 1 - age;
      ctx.beginPath(); ctx.ellipse(cx, cy + 22, 16 + age * 18, 6 + age * 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color; ctx.font = "bold 18px Georgia"; ctx.textAlign = "center";
      const glyph = e.kind === "heal" ? "✚" : e.kind === "shield" ? "🛡" : "◎";
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + age * 2.4;
        ctx.fillText(glyph, cx + Math.cos(a) * 22, cy - 6 - age * 30 + Math.sin(a) * 7);
      }
    }
    if (e.kind === "slash") {
      ctx.strokeStyle = `rgba(255,255,255,${1 - age})`; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 26, -0.4 - age * 1.8, 0.7 - age * 1.8);
      ctx.stroke();
    }
    if (e.kind === "death") {
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = "#3a2a18"; ctx.font = "bold 26px Georgia"; ctx.textAlign = "center";
      ctx.fillText("✝", cx, cy + 8 - age * 18);
      ctx.globalAlpha = 1;
    }
  }
  for (const f of view.floaters || []) {
    const age = (time - f.born) / f.dur;
    if (age > 1) continue;
    ctx.save();
    ctx.globalAlpha = age < 0.75 ? 1 : 1 - (age - 0.75) / 0.25;
    ctx.font = `bold ${f.big ? 27 : 20}px Georgia`;
    ctx.textAlign = "center";
    const y = f.y * TILE + 6 - age * 44;
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(24,14,4,.9)";
    ctx.strokeText(f.text, f.x * TILE + 32, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * TILE + 32, y);
    ctx.restore();
  }
}

export function drawBoard(ctx, game, view, time) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  drawTerrain(ctx, game, time);
  drawOverlays(ctx, view, time);
  const sorted = game.units.filter((u) => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, game, unit, view, time);
  drawEffects(ctx, view, time);
  const vignette = ctx.createRadialGradient(384, 288, 330, 384, 288, 620);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(24,14,4,.34)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
}
