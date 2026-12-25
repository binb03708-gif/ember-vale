// HUD, compass, minimap, full map and screens. The map is drawn from the
// same data as the world, so it always matches the ground under your feet.

import { WORLD, LANDMARKS, RIVER, LAKE, SEA_EDGE } from "./world-data.js";
import { questText, currentQuest } from "./quests.js";
import { clamp } from "./random.js";

const PANEL = "rgba(253,251,245,0.93)"; // modern ivory glass
const INK = "#22312a";
const ACCENT = "#f26a2e";
const GOLD = "#d95d1e"; // coral accent (labels on light glass)
const PARCHMENT = "#22312a"; // ink text on light glass

function panel(g, x, y, w, h, r = 18) {
  g.save();
  g.shadowColor = "rgba(34,49,42,0.22)"; g.shadowBlur = 18; g.shadowOffsetY = 6;
  g.fillStyle = PANEL;
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.strokeStyle = "rgba(34,49,42,0.10)"; g.lineWidth = 1; g.stroke();
  g.restore();
}

export function drawCompass(g, state) {
  // Narrow enough to sit between the quest card and the stats panel
  // without overlapping either (quest ends x=410, stats starts x=1012).
  const w = 400, x = 640 - w / 2, y = 16;
  panel(g, x, y, w, 44, 22);
  const heading = state.player.heading; // radians, 0 = east
  const dirs = [["E", 0], ["SE", Math.PI / 4], ["S", Math.PI / 2], ["SW", 3 * Math.PI / 4],
    ["W", Math.PI], ["NW", -3 * Math.PI / 4], ["N", -Math.PI / 2], ["NE", -Math.PI / 4]];
  g.textAlign = "center";
  for (const [label, a] of dirs) {
    let rel = a - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.35) continue;
    const px = 640 + (rel / 1.35) * (w / 2 - 34);
    g.font = label.length === 1 ? "700 22px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" : "600 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    g.fillStyle = label === "N" ? "#f26a2e" : PARCHMENT;
    g.fillText(label, px, y + 30);
  }
  // Quest marker rides the compass, so navigation never needs the map open.
  const target = state.questTarget;
  if (target) {
    let rel = Math.atan2(target.y - state.player.y, target.x - state.player.x) - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const px = 640 + clamp(rel / 1.35, -1, 1) * (w / 2 - 34);
    g.fillStyle = "#f26a2e";
    g.beginPath();
    g.moveTo(px, y + 6); g.lineTo(px + 9, y + 20); g.lineTo(px, y + 34); g.lineTo(px - 9, y + 20);
    g.closePath(); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.stroke();
  }
  g.fillStyle = GOLD;
  g.beginPath(); g.moveTo(640, y + 2); g.lineTo(632, y - 8); g.lineTo(648, y - 8); g.closePath(); g.fill();
}

export function drawQuestCard(g, state) {
  // Compact card: the objective and the distance, nothing else. The world
  // is the picture; the HUD is the caption.
  panel(g, 18, 16, 336, 108);
  g.textAlign = "left";
  g.font = "700 14px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  const q = currentQuest(state.quests);
  g.fillText(q ? `COURIER'S ROUND · ${state.quests.index + 1} OF 6` : "COURIER'S ROUND · COMPLETE", 36, 40);
  g.font = "600 17px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  wrapText(g, questText(state.quests), 36, 64, 304, 21, 2);
  if (state.questTarget) {
    const d = Math.round(Math.hypot(state.questTarget.x - state.player.x, state.questTarget.y - state.player.y) / 10);
    g.font = "500 15px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
    g.fillText(`${d} paces · follow the coral marker`, 36, 110);
  }
  // Active side errand rides under the card as a single quiet line.
  const side = state.activeSideQuest;
  if (side) {
    g.font = "600 15px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    const text = `✦ ${side.title} · ${side.progress}/${side.count}`;
    const w = g.measureText(text).width + 30;
    panel(g, 18, 132, w, 34, 17);
    g.fillStyle = "#b45309"; g.fillText(text, 33, 154);
  }
}

function wrapText(g, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (g.measureText(test).width > maxWidth && line) {
      g.fillText(line, x, y + lines * lineHeight); lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) g.fillText(line, x, y + lines * lineHeight);
}

export function drawStats(g, state) {
  // One slim purse strip: coin, shards, gems, sky. Rank and inventory live
  // on the I panel, not on the player's view of the vale.
  panel(g, 1280 - 300, 16, 282, 92);
  g.textAlign = "left";
  g.fillStyle = "#ffd76a"; g.beginPath(); g.arc(1014, 42, 11, 0, 6.29); g.fill();
  g.fillStyle = "#ffffff"; g.font = "700 14px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  g.fillText("c", 1014, 47); g.textAlign = "left";
  g.font = "700 23px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  g.fillText(`${state.coins}`, 1032, 50);
  g.fillStyle = "#ff9d45";
  g.beginPath(); g.moveTo(1112, 30); g.lineTo(1123, 42); g.lineTo(1112, 54); g.lineTo(1101, 42); g.closePath(); g.fill();
  g.fillStyle = PARCHMENT; g.fillText(`${state.shards}/24`, 1130, 50);
  g.fillStyle = "#7fd4e8";
  g.beginPath(); g.moveTo(1206, 30); g.lineTo(1216, 42); g.lineTo(1206, 54); g.lineTo(1196, 42); g.closePath(); g.fill();
  g.fillStyle = PARCHMENT; g.fillText(`${state.gems || 0}`, 1222, 50);
  const hour = Math.floor(state.clock * 24);
  const minute = Math.floor((state.clock * 24 - hour) * 60);
  const phase = hour < 5 ? "Night" : hour < 8 ? "Dawn" : hour < 17 ? "Day" : hour < 20 ? "Dusk" : "Night";
  g.font = "600 17px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
  g.fillText(`${phase} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} · ${state.weatherLabel}`, 1004, 82);
  g.font = "500 15px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#7a8a80";
  g.fillText(`${state.rankTitle || "Road Runner"} · ${state.discovered.size}/8 landmarks`, 1004, 102);
}

export function drawBars(g, state) {
  // Slim floating bars, no panel: health and stamina read at a glance and
  // leave the corner of the world visible.
  const bar = (y, label, frac, color) => {
    g.font = "700 13px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "left";
    g.fillStyle = "rgba(253,251,245,0.92)";
    g.beginPath(); g.roundRect(18, y - 15, 252, 24, 12); g.fill();
    g.fillStyle = GOLD; g.fillText(label, 32, y + 2);
    g.fillStyle = "rgba(34,49,42,0.12)";
    g.beginPath(); g.roundRect(104, y - 7, 152, 11, 6); g.fill();
    g.fillStyle = color;
    g.beginPath(); g.roundRect(104, y - 7, 152 * clamp(frac, 0, 1), 11, 6); g.fill();
  };
  bar(800 - 62, "HEALTH", state.player.hp / 100, state.player.hp > 30 ? "#7fc46a" : "#e05545");
  bar(800 - 30, state.mounted ? "GALLOP" : "STAMINA", state.player.stamina / (state.maxStamina || 100), "#e8a33c");
}

export function drawMinimap(g, state, roads) {
  // A round brass-rimmed minimap: the classic open-world compass rose,
  // smaller than the old rectangle and kinder to the corner it sits in.
  const r = 88, cx = 1280 - r - 22, cy = 800 - r - 22;
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.clip();
  drawMapInto(g, state, roads, cx - r, cy - r, r * 2, r * 2, false);
  g.restore();
  g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.stroke();
  g.strokeStyle = "rgba(253,251,245,0.94)"; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, r + 4, 0, 6.29); g.stroke();
  g.font = "700 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center"; g.fillStyle = "#f26a2e";
  g.fillText("N", cx, cy - r + 20);
  g.font = "700 13px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText("M", cx, cy + r - 8);
}

export function drawMapInto(g, state, roads, x, y, w, h, big) {
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, big ? 16 : 9); g.clip();
  g.fillStyle = "#9fd66e"; g.fillRect(x, y, w, h);
  // Biome regions as irregular blobs with dithered texture, not flat
  // ellipses: a hand-drawn map feel that matches the world painting.
  const blob = (cx, cy, rx, ry, seed, color) => {
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const wob = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.10 * Math.sin(a * 7 + seed * 2.3);
      const px = cx + Math.cos(a) * rx * wob, py = cy + Math.sin(a) * ry * wob;
      i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.save(); g.clip();
    g.fillStyle = "rgba(255,255,235,0.10)";
    for (let i = 0; i < 90; i++) {
      const a = ((i * 137.5 + seed * 61) % 360) * Math.PI / 180;
      const r = ((i * 53 + seed * 29) % 100) / 100;
      g.beginPath();
      g.arc(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, big ? 5 : 2.5, 0, 6.29);
      g.fill();
    }
    g.restore();
  };
  blob(sx(3150), sy(2250), w * 0.24, h * 0.30, 1.7, "#f2cd8a");
  blob(sx(3150), sy(240), w * 0.26, h * 0.30, 4.1, "#eef3f6");
  blob(sx(2050), sy(560), w * 0.24, h * 0.30, 2.9, "#6fb457");
  blob(sx(820), sy(420), w * 0.18, h * 0.22, 5.3, "#7fbf62");
  g.fillStyle = "#35a7c9"; g.fillRect(x, y, sx(SEA_EDGE + 60) - x, h);
  g.fillStyle = "#4db8d6";
  g.beginPath(); g.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * w, (LAKE.ry / WORLD.height) * h, 0, 0, 6.29); g.fill();
  g.strokeStyle = "#4db8d6"; g.lineWidth = big ? 9 : 4; g.lineCap = "round";
  g.beginPath();
  RIVER.forEach(([rx, ry], i) => (i === 0 ? g.moveTo(sx(rx), sy(ry)) : g.lineTo(sx(rx), sy(ry))));
  g.stroke();
  g.strokeStyle = "#f0dcae"; g.lineWidth = big ? 6 : 3;
  for (const road of roads) {
    g.beginPath();
    road.points.forEach(([rx, ry], i) => (i === 0 ? g.moveTo(sx(rx), sy(ry)) : g.lineTo(sx(rx), sy(ry))));
    g.stroke();
  }
  // The chosen route: a dashed gold line from courier to task.
  if (state.questTarget) {
    g.strokeStyle = "#f26a2e"; g.lineWidth = big ? 5 : 3;
    g.setLineDash([big ? 14 : 8, big ? 10 : 6]);
    g.lineDashOffset = -state.time * 40;
    g.beginPath();
    g.moveTo(sx(state.player.x), sy(state.player.y));
    g.lineTo(sx(state.questTarget.x), sy(state.questTarget.y));
    g.stroke(); g.setLineDash([]);
  }
  // Treasure ruins the courier has found, marked with a tiny chest cross.
  for (const c of state.chests || []) {
    if (!c.found) continue;
    const px = sx(c.x), py = sy(c.y);
    g.strokeStyle = c.opened ? "rgba(120,90,55,0.7)" : "#b0402f";
    g.lineWidth = big ? 4 : 2.5; g.lineCap = "round";
    const r = big ? 9 : 5;
    g.beginPath();
    g.moveTo(px - r, py - r); g.lineTo(px + r, py + r);
    g.moveTo(px + r, py - r); g.lineTo(px - r, py + r);
    g.stroke();
  }
  const ICONS = { village: "⌂", windmill: "✳", harbor: "⚓", lighthouse: "♜",
    shrine: "☀", castle: "♞", oasis: "♣", bridge: "≋" };
  for (const l of LANDMARKS) {
    const seen = state.discovered.has(l.id);
    g.fillStyle = seen ? "#ffffff" : "rgba(255,255,255,0.55)";
    g.strokeStyle = "#6b4a2f"; g.lineWidth = 2;
    g.beginPath(); g.arc(sx(l.x), sy(l.y), big ? 13 : 7, 0, 6.29); g.fill(); g.stroke();
    g.font = `700 ${big ? 16 : 10}px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; g.textAlign = "center";
    g.fillStyle = seen ? "#6b4a2f" : "rgba(107,74,47,0.6)";
    g.fillText(seen ? (ICONS[l.kind] || "•") : "?", sx(l.x), sy(l.y) + (big ? 6 : 4));
    if (big) {
      g.font = "700 21px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
      g.fillStyle = "rgba(253,251,245,0.94)";
      const tw = g.measureText(l.name).width + 18;
      g.beginPath(); g.roundRect(sx(l.x) - tw / 2, sy(l.y) + 14, tw, 30, 8); g.fill();
      g.fillStyle = PARCHMENT; g.fillText(l.name, sx(l.x), sy(l.y) + 36);
    }
  }
  if (state.questTarget) {
    const qx = sx(state.questTarget.x), qy = sy(state.questTarget.y);
    const pulse = 1 + Math.sin(state.time * 4) * 0.18;
    g.fillStyle = "#f26a2e"; g.strokeStyle = "#ffffff"; g.lineWidth = 2;
    g.beginPath();
    const r = (big ? 17 : 10) * pulse;
    g.moveTo(qx, qy - r); g.lineTo(qx + r * 0.7, qy); g.lineTo(qx, qy + r); g.lineTo(qx - r * 0.7, qy);
    g.closePath(); g.fill(); g.stroke();
  }
  // Player arrow.
  const px = sx(state.player.x), py = sy(state.player.y);
  g.save(); g.translate(px, py); g.rotate(state.player.heading);
  g.fillStyle = "#ffffff"; g.strokeStyle = "#25605c"; g.lineWidth = 2;
  g.beginPath();
  const r = big ? 15 : 9;
  g.moveTo(r, 0); g.lineTo(-r * 0.7, r * 0.62); g.lineTo(-r * 0.35, 0); g.lineTo(-r * 0.7, -r * 0.62);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
}

export function drawFullMap(g, state, roads) {
  g.fillStyle = "rgba(34,49,42,0.42)"; g.fillRect(0, 0, 1280, 800);
  panel(g, 90, 60, 1100, 680, 20);
  g.textAlign = "center";
  g.font = "700 38px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText("Ember Vale", 640, 112);
  g.font = "500 19px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
  g.fillText("Roads are faster than rough country. The coral line is your current round.", 640, 142);
  drawMapInto(g, state, roads, 140, 162, 1000, 520, true);
  g.font = "600 18px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  g.fillText(questText(state.quests), 640, 712);
  g.font = "500 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#7a8a80";
  g.fillText("Click a discovered landmark to ride there (15 coins) · ✕ treasure ruin · ? undiscovered · M or Esc to close", 640, 736);
}

export function drawInventory(g, state) {
  // The courier's satchel (I): rank, gear, errands and what the vale owes.
  g.fillStyle = "rgba(34,49,42,0.42)"; g.fillRect(0, 0, 1280, 800);
  panel(g, 340, 110, 600, 580, 20);
  g.textAlign = "center";
  g.font = "700 36px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText("Courier's Satchel", 640, 168);
  g.font = "500 19px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
  g.fillText(`${state.rankTitle} · ${state.xp} renown${state.nextXp ? ` · next rank at ${state.nextXp}` : " · highest rank"}`, 640, 202);
  const rows = [
    ["Coins", `${state.coins}`], ["Ember shards", `${state.shards}/24 · forge tier ${state.emberTier}`],
    ["Moonherbs", `${state.herbs} · Q brews a tonic from 2`], ["Gems", `${state.gems}`],
    ["Fish caught", `${state.fish}`], ["Wolves bested", `${state.wolvesBested}`],
    ["Treasure ruins", `${state.chests.filter((c) => c.opened).length}/${state.chests.length} opened`],
    ["Landmarks", `${state.discovered.size}/8 discovered`],
    ["Deliveries", `${state.quests.log.length}/6 complete`],
  ];
  g.textAlign = "left";
  rows.forEach(([label, value], i) => {
    const y = 252 + i * 38;
    g.font = "700 19px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
    g.fillText(label, 410, y);
    g.font = "19px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
    g.fillText(value, 600, y);
  });
  g.font = "700 19px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText("Side errands", 410, 252 + rows.length * 38 + 14);
  g.font = "18px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  (state.sideQuestLines || []).forEach((line, i) => {
    g.fillText(line, 410, 252 + rows.length * 38 + 46 + i * 28);
  });
  g.textAlign = "center";
  g.font = "500 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#7a8a80";
  g.fillText("I or Esc to close", 640, 664);
}

export function drawDialogue(g, state) {
  if (!state.dialogue) return;
  const w = 740, x = 640 - w / 2, y = 800 - 196;
  panel(g, x, y, w, 150, 16);
  g.textAlign = "left";
  g.font = "700 23px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText(state.dialogue.speaker, x + 34, y + 44);
  g.font = "21px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  wrapText(g, state.dialogue.text, x + 34, y + 82, w - 68, 29, 2);
  g.font = "500 16px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#7a8a80"; g.textAlign = "right";
  g.fillText(state.dialogue.reward ? `+${state.dialogue.reward} coins · E to continue` : "E to continue", x + w - 30, y + 132);
}

export function drawBanner(g, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const a = clamp(state.bannerT, 0, 1);
  g.save(); g.globalAlpha = a;
  g.textAlign = "center";
  // A toast under the compass, not a screen-stopping billboard: the world
  // stays visible and the courier stays the subject of the frame.
  g.font = "700 34px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const titleW = g.measureText(state.banner.title).width;
  g.font = "500 18px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const subW = state.banner.sub ? g.measureText(state.banner.sub).width : 0;
  g.font = "700 34px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  g.fillStyle = "rgba(253,251,245,0.94)";
  const w = Math.max(titleW, subW) + 72;
  g.beginPath(); g.roundRect(640 - w / 2, 140, w, state.banner.sub ? 84 : 62, 14); g.fill();
  g.strokeStyle = "rgba(34,49,42,0.10)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#22312a"; g.fillText(state.banner.title, 640, 182);
  if (state.banner.sub) {
    g.font = "500 18px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#b45309";
    g.fillText(state.banner.sub, 640, 210);
  }
  g.restore();
}

export function drawPrompt(g, text) {
  if (!text) return;
  g.font = "700 21px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  const w = g.measureText(text).width + 44;
  panel(g, 640 - w / 2, 800 - 250, w, 46, 23);
  g.fillStyle = PARCHMENT; g.fillText(text, 640, 800 - 220);
}

export function drawControlsHint(g, state) {
  // Teaches for the first quarter-minute, then gets out of the picture.
  const alpha = state && state.elapsed > 14 ? Math.max(0, 1 - (state.elapsed - 14) / 3) : 1;
  if (alpha <= 0.02) return;
  g.save(); g.globalAlpha = alpha;
  const text = "WASD move · Shift sprint · E talk & mount · Space swing · Q tonic · M map · I satchel · H whistle";
  g.font = "600 15px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  const w = g.measureText(text).width + 36;
  panel(g, 640 - w / 2, 800 - 44, w, 32, 16);
  g.fillStyle = "rgba(34,49,42,0.92)";
  g.fillText(text, 640, 800 - 23);
  g.restore();
}

export function drawTitle(g, state) {
  const grad = g.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, "rgba(20,60,70,0.18)");
  grad.addColorStop(0.62, "rgba(20,60,70,0.02)");
  grad.addColorStop(1, "rgba(24,48,40,0.62)");
  g.fillStyle = grad; g.fillRect(0, 0, 1280, 800);
  g.textAlign = "center";
  g.font = "800 96px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  g.shadowColor = "rgba(0,0,0,0.55)"; g.shadowBlur = 18; g.shadowOffsetY = 5;
  g.fillStyle = "#ffffff"; g.fillText("EMBER VALE", 640, 196);
  g.shadowBlur = 8;
  g.font = "500 30px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#ffffff";
  g.fillText("One courier. Six roads. A whole vale to cross.", 640, 248);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  panel(g, 640 - 430, 470, 860, 238, 18);
  g.textAlign = "left";
  g.font = "21px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  wrapText(g, "Ride from Pinewatch Village to the windmill, the harbor, the lighthouse, the Sun Shrine, Frostpeak Keep and the Amber Oasis. Take side errands, plunder treasure ruins, fish the ripples, rest at campfires — and mind the wolves after dark.",
    640 - 386, 522, 772, 30, 3);
  g.textAlign = "center";
  g.font = "700 26px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 3);
  g.globalAlpha = pulse;
  g.fillText("Press Enter or click to begin the round", 640, 646);
  g.globalAlpha = 1;
  g.font = "600 17px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
  g.fillText("WASD move · Shift sprint · E talk & mount · Space swing · Q tonic · M map · I satchel · H whistle", 640, 682);
}

export function drawEndScreen(g, state, won) {
  g.fillStyle = "rgba(34,49,42,0.42)"; g.fillRect(0, 0, 1280, 800);
  panel(g, 640 - 380, 190, 760, 420, 20);
  g.textAlign = "center";
  g.font = "700 54px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText(won ? "The Vale Is Yours" : "Down on the Road", 640, 272);
  g.font = "500 23px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = PARCHMENT;
  g.textAlign = "left";
  wrapText(g, won
    ? "Six deliveries, eight landmarks, one courier. Every road in Ember Vale knows your name."
    : "The wolves got the better of you this time. The vale keeps your place.",
    640 - 320, 326, 640, 32, 2);
  g.textAlign = "center";
  g.font = "600 24px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = "#5d6b62";
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  g.fillText(`Coins ${state.coins} · Ember shards ${state.shards}/24 · Landmarks ${state.discovered.size}/8`, 640, 432);
  g.fillText(`Deliveries ${state.quests.log.length}/6 · Time ${mins}:${String(secs).padStart(2, "0")} · Wolves bested ${state.wolvesBested}`, 640, 472);
  g.font = "700 25px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = GOLD;
  g.fillText(won ? "Enter — keep roaming the vale" : "Enter — wake in Pinewatch Village", 640, 548);
}
