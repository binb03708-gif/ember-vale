// World rendering: a pre-rendered terrain painting (biomes, river, roads)
// plus hand-drawn landmark architecture, so the vale looks composed rather
// than tiled, and the frame budget goes to living things.

import { WORLD, LANDMARKS, HOUSES, RIVER, LAKE, SEA_EDGE } from "./world-data.js";
import { biomeAt, BRIDGE } from "./terrain.js";
import { clamp } from "./random.js";

const BIOME_COLORS = {
  sea: "#35a7c9", lake: "#4db8d6", shore: "#eed9a8", beach: "#f6e3b4",
  meadow: "#8fce62", "meadow-bright": "#a8e07a", forest: "#6fb457",
  pineforest: "#4f9a63", snow: "#f4fafe", dunes: "#f2cd8a",
};

export function paintTerrain(decor, roads) {
  const scale = 0.5;
  const c = document.createElement("canvas");
  c.width = WORLD.width * scale; c.height = WORLD.height * scale;
  const g = c.getContext("2d");
  g.scale(scale, scale);
  // Fine tiles + two noise octaves: the eye should read meadow, not a
  // checkerboard. Biome colour first, then soft light/dark mottling whose
  // scale is far larger than the tile, so no grid rhythm survives.
  const tile = 13;
  for (let y = 0; y < WORLD.height; y += tile) {
    for (let x = 0; x < WORLD.width; x += tile) {
      const b = biomeAt(x + tile / 2, y + tile / 2, decor.noise);
      g.fillStyle = BIOME_COLORS[b];
      g.fillRect(x - 1, y - 1, tile + 2, tile + 2);
      if (b !== "sea" && b !== "lake") {
        const broad = decor.noise(x * 0.55, y * 0.55);
        const fine = decor.noise(x * 3.1 + 900, y * 3.1);
        const a = Math.abs(broad - 0.5) * 0.16 + Math.abs(fine - 0.5) * 0.05;
        g.fillStyle = broad > 0.5 ? `rgba(255,255,220,${a})` : `rgba(20,50,20,${a})`;
        g.fillRect(x, y, tile, tile);
      }
    }
  }
  // Sea shading and foam line.
  const seaGrad = g.createLinearGradient(0, 0, SEA_EDGE + 260, 0);
  seaGrad.addColorStop(0, "rgba(20,90,120,0.35)");
  seaGrad.addColorStop(1, "rgba(10,50,80,0)");
  g.fillStyle = seaGrad; g.fillRect(0, 0, SEA_EDGE + 260, WORLD.height);
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 5; g.beginPath();
  for (let y = 0; y <= WORLD.height; y += 60) {
    const x = SEA_EDGE + 40 + decor.noise(300, y) * 90;
    y === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  // Lake sparkle.
  g.fillStyle = "rgba(255,255,255,0.10)";
  g.beginPath(); g.ellipse(LAKE.x - 90, LAKE.y - 60, LAKE.rx * 0.55, LAKE.ry * 0.4, -0.4, 0, 6.29); g.fill();
  // The Serein river, banked then watered.
  const strokeRiver = (width, style) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath();
    RIVER.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();
  };
  strokeRiver(118, "#e8d5a8");
  strokeRiver(104, "#4db8d6");
  strokeRiver(58, "#63c7e2");
  // Roads: pale dirt with darker wheel ruts, drawn over terrain, under life.
  for (const road of roads) {
    const path = () => {
      g.beginPath();
      road.points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    };
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = "rgba(120,90,55,0.55)"; g.lineWidth = 52; path(); g.stroke();
    g.strokeStyle = "#f0dcae"; g.lineWidth = 42; path(); g.stroke();
    g.strokeStyle = "rgba(160,125,75,0.5)"; g.lineWidth = 5;
    g.setLineDash([26, 30]); path(); g.stroke(); g.setLineDash([]);
  }
  // Elevation shading: broad hill light in the pine country and snow,
  // contour strokes so the north reads as rising ground, dune ripples in
  // the south-east. Flat colour is what makes a world look like a diagram.
  for (let i = 0; i < 46; i++) {
    const hx = 1500 + ((i * 389) % 2000), hy = 80 + ((i * 271) % 1150);
    const grad = g.createRadialGradient(hx, hy, 20, hx, hy, 300);
    grad.addColorStop(0, i % 2 ? "rgba(255,250,220,0.13)" : "rgba(24,52,30,0.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(hx, hy, 300, 0, 6.29); g.fill();
  }
  g.strokeStyle = "rgba(70,90,70,0.10)"; g.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    const cx = 1750 + ((i * 461) % 1750), cy = 120 + ((i * 337) % 1000);
    for (const r of [70, 130, 200]) {
      g.beginPath(); g.ellipse(cx, cy, r, r * 0.55, 0.4, 0.3, 4.6); g.stroke();
    }
  }
  g.strokeStyle = "rgba(190,150,90,0.45)"; g.lineWidth = 4;
  for (let i = 0; i < 34; i++) {
    const dx = 2550 + ((i * 307) % 980), dy = 1750 + ((i * 211) % 780);
    g.beginPath(); g.arc(dx, dy, 60 + (i % 4) * 26, 3.4, 5.9); g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 220; i++) {
    const sx = 2250 + ((i * 173) % 1300), sy = 40 + ((i * 131) % 640);
    g.fillRect(sx, sy, 3, 3);
  }
  // Worked land around Pinewatch: striped fields, a fenced paddock and
  // haystacks, so home looks farmed rather than spawned.
  const field = (x, y, w, h, base, stripe, angle) => {
    g.save(); g.translate(x, y); g.rotate(angle);
    g.fillStyle = base; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = stripe;
    for (let fx = -w / 2; fx < w / 2; fx += 26) g.fillRect(fx, -h / 2, 12, h);
    g.strokeStyle = "rgba(90,65,40,0.55)"; g.lineWidth = 4; g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
  };
  field(880, 1330, 340, 220, "#c9a85c", "rgba(160,120,55,0.38)", -0.12);
  field(1520, 1620, 380, 240, "#8fae4e", "rgba(110,140,60,0.42)", 0.08);
  field(920, 1740, 280, 180, "#b58a4a", "rgba(140,100,50,0.38)", 0.05);
  g.strokeStyle = "#7a5a38"; g.lineWidth = 5; g.lineCap = "round";
  const fence = (x1, y1, x2, y2) => {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 44);
    for (let i = 0; i <= n; i++) {
      const fx = x1 + ((x2 - x1) * i) / n, fy = y1 + ((y2 - y1) * i) / n;
      g.beginPath(); g.moveTo(fx, fy + 8); g.lineTo(fx, fy - 14); g.stroke();
    }
  };
  fence(1010, 1700, 1330, 1700); fence(1330, 1700, 1330, 1860);
  fence(1330, 1860, 1010, 1860); fence(1010, 1860, 1010, 1700);
  for (const [hx, hy] of [[860, 1560], [1560, 1400], [1460, 1800]]) {
    g.fillStyle = "#dcbc72";
    g.beginPath(); g.moveTo(hx - 42, hy + 22); g.quadraticCurveTo(hx, hy - 58, hx + 42, hy + 22); g.closePath(); g.fill();
    g.strokeStyle = "rgba(160,120,55,0.6)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(hx - 28, hy + 6); g.quadraticCurveTo(hx, hy - 34, hx + 28, hy + 6); g.stroke();
  }
  // Flower meadows and grass tufts baked in.
  for (const f of decor.flowers) { g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, 3.4, 0, 6.29); g.fill(); }
  g.strokeStyle = "rgba(40,80,35,0.35)"; g.lineWidth = 2;
  for (const t of decor.tufts) {
    g.beginPath();
    g.moveTo(t.x, t.y); g.lineTo(t.x + Math.cos(t.a) * 7, t.y - 8);
    g.moveTo(t.x + 4, t.y); g.lineTo(t.x + 4 + Math.cos(t.a + 1) * 7, t.y - 9);
    g.stroke();
  }
  return c;
}

function shadow(g, x, y, rx, ry) {
  g.fillStyle = "rgba(20,30,20,0.28)";
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill();
}

export function drawTree(g, t, time) {
  const sway = Math.sin(time * 0.9 + t.x * 0.01) * 2;
  shadow(g, t.x + 8, t.y + 6, 26 * t.s, 9 * t.s);
  g.fillStyle = "#6b4a2f";
  g.fillRect(t.x - 4 * t.s, t.y - 26 * t.s, 8 * t.s, 28 * t.s);
  if (t.pine) {
    const greens = ["#2f5d3a", "#386b43", "#42794c"];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = t.y - (86 - i * 24) * t.s;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(t.x + sway * (i + 1) * 0.4, top);
      g.lineTo(t.x - w / 2, top + 40 * t.s);
      g.lineTo(t.x + w / 2, top + 40 * t.s);
      g.closePath(); g.fill();
    }
  } else {
    const greens = t.hue > 0.82 ? ["#c96f3a", "#dd8a45", "#e8a558"] : ["#4a7d3c", "#5d9448", "#74ab58"];
    // Irregular canopy silhouette (seeded by position) with a darker rim,
    // so a forest reads as many trees, not one repeated circle stamp.
    const seed = (t.x * 0.013 + t.y * 0.007) % 6.28;
    const blob = (ox, oy, r, color) => {
      g.fillStyle = color; g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const wob = 1 + 0.14 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2);
        const px = t.x + (ox + Math.cos(a) * r * wob) * t.s + sway;
        const py = t.y + (oy + Math.sin(a) * r * wob * 0.92) * t.s;
        i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    };
    blob(0, -46, 38, greens[0]);
    blob(-24, -40, 25, greens[1]);
    blob(24, -40, 25, greens[1]);
    blob(0, -58, 30, greens[2]);
    g.fillStyle = "rgba(255,240,180,0.22)";
    g.beginPath(); g.arc(t.x - 12 * t.s + sway, t.y - 68 * t.s, 14 * t.s, 0, 6.29); g.fill();
    g.fillStyle = "rgba(20,40,20,0.18)";
    g.beginPath(); g.ellipse(t.x + 8 * t.s + sway, t.y - 30 * t.s, 26 * t.s, 10 * t.s, 0, 0, 6.29); g.fill();
  }
}

export function drawRock(g, r) {
  shadow(g, r.x + 5, r.y + 4, 20 * r.s, 7 * r.s);
  g.fillStyle = "#8d9299";
  g.beginPath();
  g.moveTo(r.x - 20 * r.s, r.y + 6 * r.s);
  g.lineTo(r.x - 8 * r.s, r.y - 16 * r.s);
  g.lineTo(r.x + 10 * r.s, r.y - 20 * r.s);
  g.lineTo(r.x + 21 * r.s, r.y + 5 * r.s);
  g.closePath(); g.fill();
  g.fillStyle = "#aab0b8";
  g.beginPath();
  g.moveTo(r.x - 8 * r.s, r.y - 16 * r.s);
  g.lineTo(r.x + 10 * r.s, r.y - 20 * r.s);
  g.lineTo(r.x + 4 * r.s, r.y - 2 * r.s);
  g.closePath(); g.fill();
}

export function drawCactus(g, c) {
  shadow(g, c.x + 6, c.y + 4, 14 * c.s, 5 * c.s);
  g.strokeStyle = "#4a7d4f"; g.lineCap = "round"; g.lineWidth = 13 * c.s;
  g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x, c.y - 52 * c.s); g.stroke();
  g.lineWidth = 9 * c.s;
  g.beginPath(); g.moveTo(c.x, c.y - 30 * c.s); g.lineTo(c.x - 18 * c.s, c.y - 30 * c.s); g.lineTo(c.x - 18 * c.s, c.y - 44 * c.s); g.stroke();
  g.beginPath(); g.moveTo(c.x, c.y - 38 * c.s); g.lineTo(c.x + 17 * c.s, c.y - 38 * c.s); g.lineTo(c.x + 17 * c.s, c.y - 50 * c.s); g.stroke();
  g.fillStyle = "#f2a7c3"; g.beginPath(); g.arc(c.x, c.y - 56 * c.s, 5 * c.s, 0, 6.29); g.fill();
}

export function drawPalm(g, p, time) {
  shadow(g, p.x + 10, p.y + 5, 24 * p.s, 8 * p.s);
  const topX = p.x + p.lean * 70 * p.s, topY = p.y - 84 * p.s;
  g.strokeStyle = "#8a6a45"; g.lineWidth = 9 * p.s; g.lineCap = "round";
  g.beginPath(); g.moveTo(p.x, p.y);
  g.quadraticCurveTo(p.x + p.lean * 30 * p.s, p.y - 46 * p.s, topX, topY); g.stroke();
  g.strokeStyle = "#4f9455"; g.lineWidth = 6 * p.s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + Math.sin(time + p.x) * 0.05;
    g.beginPath(); g.moveTo(topX, topY);
    g.quadraticCurveTo(topX + Math.cos(a) * 34 * p.s, topY + Math.sin(a) * 16 * p.s - 12 * p.s,
      topX + Math.cos(a) * 52 * p.s, topY + Math.sin(a) * 26 * p.s + 8 * p.s);
    g.stroke();
  }
}

function drawHouse(g, h, time, night, player) {
  shadow(g, h.x + 10, h.y + h.h / 2 + 8, h.w * 0.62, 14);
  g.fillStyle = "#f0e2c4"; g.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  // Timber framing and a stone footing: built, not stamped.
  g.strokeStyle = "rgba(107,74,47,0.75)"; g.lineWidth = 5;
  g.strokeRect(h.x - h.w / 2 + 3, h.y - h.h / 2 + 3, h.w - 6, h.h - 6);
  g.beginPath();
  g.moveTo(h.x - h.w / 2, h.y); g.lineTo(h.x + h.w / 2, h.y);
  g.moveTo(h.x, h.y - h.h / 2); g.lineTo(h.x, h.y + h.h / 2);
  g.stroke();
  g.fillStyle = "#9aa3ad"; g.fillRect(h.x - h.w / 2 - 3, h.y + h.h / 2 - 4, h.w + 6, 10);
  g.fillStyle = "rgba(120,90,60,0.25)"; g.fillRect(h.x - h.w / 2, h.y + h.h / 2 - 10, h.w, 10);
  g.fillStyle = h.roof;
  g.beginPath();
  g.moveTo(h.x - h.w / 2 - 12, h.y - h.h / 2 + 6);
  g.lineTo(h.x, h.y - h.h / 2 - 42);
  g.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 6);
  g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.16)";
  g.beginPath();
  g.moveTo(h.x, h.y - h.h / 2 - 42);
  g.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 6);
  g.lineTo(h.x + 8, h.y - h.h / 2 + 6);
  g.closePath(); g.fill();
  g.fillStyle = "#6b4a2f"; g.fillRect(h.x - 10, h.y + h.h / 2 - 34, 20, 34);
  g.fillStyle = night > 0.35 ? "#ffd76a" : "#9fc6d8";
  g.fillRect(h.x - h.w / 2 + 12, h.y - 8, 16, 16);
  g.fillRect(h.x + h.w / 2 - 28, h.y - 8, 16, 16);
  // Chimney smoke.
  g.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.25 + i / 3 + h.x * 0.001) % 1;
    g.beginPath();
    g.arc(h.x + h.w / 4 + t * 22, h.y - h.h / 2 - 34 - t * 44, 6 + t * 11, 0, 6.29);
    g.fill();
  }
  // Window flower boxes, lit windows after dark.
  g.fillStyle = "#7a4a8c";
  g.fillRect(h.x - h.w / 2 + 10, h.y + 10, 20, 7);
  g.fillRect(h.x + h.w / 2 - 30, h.y + 10, 20, 7);
  if (night > 0.3) {
    const grad = g.createRadialGradient(h.x, h.y, 10, h.x, h.y, 130);
    grad.addColorStop(0, `rgba(255,214,120,${0.28 * night})`);
    grad.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(h.x, h.y, 130, 0, 6.29); g.fill();
  }
  // Building names only when the courier is close enough to read a sign.
  if (h.label && player && Math.hypot(player.x - h.x, player.y - h.y) < 340) {
    g.font = "600 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
    g.fillStyle = "rgba(253,251,245,0.92)";
    const w = g.measureText(h.label).width + 18;
    g.beginPath(); g.roundRect(h.x - w / 2, h.y + h.h / 2 + 14, w, 25, 7); g.fill();
    g.fillStyle = "#22312a"; g.fillText(h.label, h.x, h.y + h.h / 2 + 31);
  }
}

export function drawLandmark(g, l, time, night, player) {
  const { x, y } = l;
  if (l.kind === "windmill") {
    shadow(g, x + 16, y + 66, 62, 16);
    g.fillStyle = "#e8dcc0";
    g.beginPath(); g.moveTo(x - 42, y + 66); g.lineTo(x - 24, y - 92); g.lineTo(x + 24, y - 92); g.lineTo(x + 42, y + 66); g.closePath(); g.fill();
    g.fillStyle = "#a34a3a";
    g.beginPath(); g.moveTo(x - 34, y - 88); g.lineTo(x, y - 132); g.lineTo(x + 34, y - 88); g.closePath(); g.fill();
    g.fillStyle = "#6b4a2f"; g.fillRect(x - 13, y + 26, 26, 40);
    g.fillStyle = night > 0.35 ? "#ffd76a" : "#9fc6d8"; g.fillRect(x - 9, y - 62, 18, 20);
    const hubY = y - 104, a0 = time * 0.55;
    g.strokeStyle = "#7a5a38"; g.lineWidth = 7; g.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a = a0 + (i * Math.PI) / 2;
      const ex = x + Math.cos(a) * 108, ey = hubY + Math.sin(a) * 108;
      g.beginPath(); g.moveTo(x, hubY); g.lineTo(ex, ey); g.stroke();
      g.fillStyle = "rgba(250,244,224,0.92)";
      const px = Math.cos(a + 1.57) * 26, py = Math.sin(a + 1.57) * 26;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 34, hubY + Math.sin(a) * 34);
      g.lineTo(ex, ey); g.lineTo(ex + px, ey + py);
      g.lineTo(x + Math.cos(a) * 34 + px, hubY + Math.sin(a) * 34 + py);
      g.closePath(); g.fill();
    }
    g.fillStyle = "#5d4326"; g.beginPath(); g.arc(x, hubY, 11, 0, 6.29); g.fill();
  } else if (l.kind === "lighthouse") {
    shadow(g, x + 14, y + 78, 52, 14);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#c94f42" : "#f4ead2";
      const wTop = 30 - i * 2.4, wBot = 34 - i * 2.4, yy = y + 72 - i * 34;
      g.beginPath();
      g.moveTo(x - wBot, yy); g.lineTo(x - wTop, yy - 34);
      g.lineTo(x + wTop, yy - 34); g.lineTo(x + wBot, yy);
      g.closePath(); g.fill();
    }
    g.fillStyle = "#33404f"; g.fillRect(x - 24, y - 122, 48, 26);
    g.fillStyle = "#ffd76a"; g.beginPath(); g.arc(x, y - 109, 12, 0, 6.29); g.fill();
    g.fillStyle = "#c94f42";
    g.beginPath(); g.moveTo(x - 30, y - 122); g.lineTo(x, y - 152); g.lineTo(x + 30, y - 122); g.closePath(); g.fill();
    if (night > 0.12) {
      const a = time * 0.45;
      const grad = g.createRadialGradient(x, y - 109, 10, x, y - 109, 560);
      grad.addColorStop(0, `rgba(255,226,140,${0.5 * night})`);
      grad.addColorStop(1, "rgba(255,226,140,0)");
      g.fillStyle = grad;
      for (const dir of [a, a + Math.PI]) {
        g.beginPath(); g.moveTo(x, y - 109);
        g.lineTo(x + Math.cos(dir - 0.13) * 560, y - 109 + Math.sin(dir - 0.13) * 560);
        g.lineTo(x + Math.cos(dir + 0.13) * 560, y - 109 + Math.sin(dir + 0.13) * 560);
        g.closePath(); g.fill();
      }
    }
  } else if (l.kind === "castle") {
    shadow(g, x + 18, y + 92, 150, 24);
    g.fillStyle = "#9aa3ad"; g.fillRect(x - 118, y - 30, 236, 118);
    g.fillStyle = "#828c97"; g.fillRect(x - 118, y + 62, 236, 26);
    for (const [tx, th] of [[-118, 168], [76, 168], [-34, 216]]) {
      g.fillStyle = "#a7b0ba"; g.fillRect(x + tx, y + 88 - th, 58, th);
      g.fillStyle = "#4a5d78";
      g.beginPath(); g.moveTo(x + tx - 8, y + 88 - th); g.lineTo(x + tx + 29, y + 34 - th); g.lineTo(x + tx + 66, y + 88 - th); g.closePath(); g.fill();
      g.fillStyle = night > 0.35 ? "#ffd76a" : "#33404f";
      g.fillRect(x + tx + 20, y + 112 - th, 17, 24);
      const wave = Math.sin(time * 3 + tx) * 5;
      g.fillStyle = "#c94f42";
      g.beginPath();
      g.moveTo(x + tx + 29, y + 34 - th);
      g.lineTo(x + tx + 66, y + 44 - th + wave);
      g.lineTo(x + tx + 29, y + 56 - th);
      g.closePath(); g.fill();
    }
    g.fillStyle = "#3c4654";
    g.beginPath(); g.roundRect(x - 30, y + 26, 60, 62, [28, 28, 0, 0]); g.fill();
    g.strokeStyle = "rgba(60,70,84,0.5)"; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 118, y - 2 + i * 26); g.lineTo(x + 118, y - 2 + i * 26); g.stroke(); }
  } else if (l.kind === "shrine") {
    g.fillStyle = "rgba(255,214,120,0.14)";
    g.beginPath(); g.ellipse(x, y + 16, 168, 92, 0, 0, 6.29); g.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + 0.3;
      const sx = x + Math.cos(a) * 132, sy = y + Math.sin(a) * 70;
      const hgt = 74 + ((i * 37) % 40);
      shadow(g, sx + 8, sy + 8, 26, 8);
      g.fillStyle = i % 2 ? "#8d9299" : "#7c838c";
      g.beginPath();
      g.moveTo(sx - 20, sy + 10); g.lineTo(sx - 13, sy - hgt);
      g.lineTo(sx + 12, sy - hgt - 8); g.lineTo(sx + 20, sy + 10);
      g.closePath(); g.fill();
      g.fillStyle = `rgba(255,190,80,${0.55 + 0.4 * Math.sin(time * 2 + i)})`;
      g.beginPath(); g.arc(sx, sy - hgt * 0.55, 4.5, 0, 6.29); g.fill();
    }
    const pulse = 0.6 + 0.4 * Math.sin(time * 2.2);
    const grad = g.createRadialGradient(x, y - 26, 4, x, y - 26, 90);
    grad.addColorStop(0, `rgba(255,224,150,${0.85 * pulse})`);
    grad.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(x, y - 26, 90, 0, 6.29); g.fill();
    g.fillStyle = "#ffcf6a";
    g.beginPath(); g.arc(x, y - 26, 17, 0, 6.29); g.fill();
    g.strokeStyle = "#ffcf6a"; g.lineWidth = 5; g.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28 + time * 0.25;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 26, y - 26 + Math.sin(a) * 26);
      g.lineTo(x + Math.cos(a) * 40, y - 26 + Math.sin(a) * 40);
      g.stroke();
    }
  } else if (l.kind === "harbor") {
    // Pier and bobbing boats.
    g.fillStyle = "#8a6a45"; g.fillRect(x - 250, y + 66, 300, 26);
    g.fillStyle = "rgba(90,65,40,0.6)";
    for (let i = 0; i < 9; i++) g.fillRect(x - 244 + i * 34, y + 66, 5, 26);
    for (const [bx, by, hull, sail] of [[-215, 30, "#a34a3a", "#f4ead2"], [-150, 118, "#31556e", "#e8dcc0"], [-262, 128, "#5d7a3a", "#f2d8a7"]]) {
      const bob = Math.sin(time * 1.4 + bx) * 5;
      shadow(g, x + bx, y + by + 26, 46, 10);
      g.fillStyle = hull;
      g.beginPath();
      g.moveTo(x + bx - 48, y + by); g.lineTo(x + bx + 48, y + by);
      g.lineTo(x + bx + 30, y + by + 24); g.lineTo(x + bx - 30, y + by + 24);
      g.closePath(); g.fill();
      g.strokeStyle = "#6b4a2f"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x + bx, y + by); g.lineTo(x + bx, y + by - 74 + bob * 0.3); g.stroke();
      g.fillStyle = sail;
      g.beginPath();
      g.moveTo(x + bx + 4, y + by - 70 + bob * 0.3);
      g.lineTo(x + bx + 4, y + by - 6);
      g.lineTo(x + bx + 42, y + by - 8);
      g.closePath(); g.fill();
    }
    // Tide-bell post.
    g.strokeStyle = "#6b4a2f"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(x + 96, y + 40); g.lineTo(x + 96, y - 52); g.lineTo(x + 146, y - 52); g.stroke();
    g.fillStyle = "#d8a83c";
    g.beginPath(); g.arc(x + 138, y - 30 + Math.sin(time * 1.8) * 3, 15, 0, 6.29); g.fill();
  } else if (l.kind === "oasis") {
    g.fillStyle = "#63c7e2";
    g.beginPath(); g.ellipse(x, y + 26, 118, 52, 0, 0, 6.29); g.fill();
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.beginPath(); g.ellipse(x - 34, y + 12, 52, 18, -0.3, 0, 6.29); g.fill();
    for (const [tx, ty, col] of [[-150, -70, "#c96f3a"], [150, -54, "#a34a6d"], [128, 84, "#7a4a8c"]]) {
      shadow(g, x + tx + 8, y + ty + 34, 52, 12);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + tx - 54, y + ty + 34); g.lineTo(x + tx, y + ty - 48); g.lineTo(x + tx + 54, y + ty + 34);
      g.closePath(); g.fill();
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.beginPath();
      g.moveTo(x + tx - 15, y + ty + 34); g.lineTo(x + tx, y + ty - 6); g.lineTo(x + tx + 15, y + ty + 34);
      g.closePath(); g.fill();
    }
  } else if (l.kind === "bridge") {
    g.save();
    g.translate(BRIDGE.x, BRIDGE.y); g.rotate(-0.12);
    shadow(g, 0, 26, 150, 20);
    g.fillStyle = "#9aa3ad"; g.fillRect(-150, -34, 300, 68);
    g.fillStyle = "#828c97"; g.fillRect(-150, 18, 300, 16);
    g.fillStyle = "#b8c0c9";
    for (let i = 0; i < 8; i++) g.fillRect(-142 + i * 37, -30, 28, 60);
    g.fillStyle = "#6d7680"; g.fillRect(-150, -44, 300, 12); g.fillRect(-150, 32, 300, 12);
    for (const px of [-138, -46, 46, 138]) {
      g.fillStyle = "#5d6672"; g.fillRect(px - 8, -58, 16, 24); g.fillRect(px - 8, 34, 16, 24);
      if (night > 0.2) {
        g.fillStyle = "#ffd76a"; g.beginPath(); g.arc(px, -64, 7, 0, 6.29); g.fill();
        g.beginPath(); g.arc(px, 64, 7, 0, 6.29); g.fill();
      }
    }
    g.restore();
  }
  // Name plate when the courier is near; from afar the architecture
  // itself is the sign, and the frame stays clean.
  if (player && Math.hypot(player.x - x, player.y - y) > 520) return;
  g.font = "700 20px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  const w = g.measureText(l.name).width + 30;
  const ly = y + (l.kind === "castle" ? 118 : l.kind === "shrine" ? 118 : 96);
  g.fillStyle = "rgba(253,251,245,0.94)";
  g.beginPath(); g.roundRect(x - w / 2, ly, w, 34, 9); g.fill();
  g.strokeStyle = "rgba(34,49,42,0.12)"; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = "#22312a"; g.fillText(l.name, x, ly + 24);
}

export function drawHouses(g, time, night, player) {
  for (const h of HOUSES) drawHouse(g, h, time, night, player);
}

// A treasure ruin: broken columns, a fallen lintel and rubble around the
// chest, so the reward looks earned by the walk.
export function drawRuin(g, ruin, time) {
  const { x, y } = ruin;
  g.fillStyle = "rgba(120,110,95,0.35)";
  g.beginPath(); g.ellipse(x, y + 26, 120, 44, 0, 0, 6.29); g.fill();
  for (const [ox, hgt, tilt] of [[-86, 96, -0.06], [-38, 138, 0.03], [44, 74, 0.09], [90, 118, -0.04]]) {
    shadow(g, x + ox + 8, y + 30, 24, 8);
    g.save(); g.translate(x + ox, y + 28); g.rotate(tilt);
    g.fillStyle = "#a8a294"; g.fillRect(-15, -hgt, 30, hgt);
    g.fillStyle = "#bcb6a6"; g.fillRect(-19, -hgt - 10, 38, 12);
    g.fillStyle = "rgba(90,85,70,0.5)";
    for (let i = 1; i < 4; i++) g.fillRect(-15, -hgt + i * (hgt / 4), 30, 4);
    g.fillStyle = "rgba(95,140,80,0.55)";
    g.beginPath(); g.ellipse(-8, -hgt + 16, 10, 16, 0.4, 0, 6.29); g.fill();
    g.restore();
  }
  g.save(); g.translate(x - 4, y + 40); g.rotate(0.16);
  g.fillStyle = "#9d978a"; g.fillRect(-58, -11, 116, 22);
  g.fillStyle = "rgba(90,85,70,0.5)"; g.fillRect(-58, 4, 116, 4);
  g.restore();
  g.fillStyle = "#8d9299";
  for (const [ox, oy, r] of [[-70, 52, 13], [66, 58, 16], [16, 66, 10], [-112, 34, 9]]) {
    g.beginPath(); g.arc(x + ox, y + oy, r, 0, 6.29); g.fill();
  }
  void time;
}

// Road lamps at intervals along the great roads, lit after dark, and
// signposts where roads meet: the vale is maintained by somebody.
export function drawRoadLamp(g, x, y, time, night) {
  shadow(g, x + 4, y + 5, 13, 5);
  g.strokeStyle = "#4a3a28"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y - 48); g.lineTo(x + 17, y - 48); g.stroke();
  const lit = night > 0.18;
  if (lit) {
    const grad = g.createRadialGradient(x + 18, y - 40, 3, x + 18, y - 40, 105);
    grad.addColorStop(0, `rgba(255,220,140,${0.7 * night})`);
    grad.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(x + 18, y - 40, 105, 0, 6.29); g.fill();
  }
  g.fillStyle = lit ? "#ffe9a8" : "#d8e4ec";
  g.fillRect(x + 10, y - 50, 16, 20);
  g.fillStyle = lit ? "#fff7d6" : "#eef4f8";
  g.fillRect(x + 13, y - 47, 10, 14);
  g.strokeStyle = "#4a3a28"; g.lineWidth = 2.5;
  g.strokeRect(x + 10, y - 50, 16, 20);
  void time;
}

export function drawSignpost(g, x, y, names) {
  shadow(g, x + 5, y + 6, 18, 6);
  g.strokeStyle = "#6b4a2f"; g.lineWidth = 8; g.lineCap = "round";
  g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x, y - 78); g.stroke();
  names.slice(0, 3).forEach((name, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const by = y - 70 + i * 24;
    g.fillStyle = "#8a6a45";
    g.beginPath();
    g.moveTo(x, by - 10); g.lineTo(x + dir * 74, by - 10);
    g.lineTo(x + dir * 88, by); g.lineTo(x + dir * 74, by + 10); g.lineTo(x, by + 10);
    g.closePath(); g.fill();
    g.font = "700 13px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center"; g.fillStyle = "#22312a";
    g.fillStyle = "#ffffff"; g.fillText(name, x + dir * 40, by + 5);
  });
}

export { LANDMARKS };
export const inView = (x, y, cam, pad = 180) =>
  x > cam.x - pad && x < cam.x + cam.w + pad && y > cam.y - pad && y < cam.y + cam.h + pad;
export { clamp };
