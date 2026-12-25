// Living things: the courier, her horse, villagers and wolves, all drawn
// from primitives with walk cycles, shadows and flowing cloth.

function shadow(g, x, y, rx, ry) {
  g.fillStyle = "rgba(20,30,20,0.30)";
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill();
}

export function drawCourier(g, p, time, night) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 5 : Math.sin(time * 2) * 1.2;
  const flip = p.facing < 0 ? -1 : 1;
  shadow(g, p.x, p.y + 8, 22, 8);
  g.save(); g.translate(p.x, p.y - bob); g.scale(flip, 1);
  // Legs.
  g.strokeStyle = "#4a3a5e"; g.lineWidth = 9; g.lineCap = "round";
  const swing = p.moving ? Math.sin(p.walkPhase) * 13 : 0;
  g.beginPath(); g.moveTo(0, -16); g.lineTo(swing, 4); g.stroke();
  g.beginPath(); g.moveTo(0, -16); g.lineTo(-swing, 4); g.stroke();
  // Cloak.
  const flutter = Math.sin(time * 6 + p.walkPhase) * 4 * (p.moving ? 1 : 0.3);
  g.fillStyle = "#2e6d6a";
  g.beginPath();
  g.moveTo(-6, -52); g.quadraticCurveTo(-26 - flutter, -28, -20 - flutter, -2);
  g.lineTo(12, -4); g.quadraticCurveTo(16, -34, 8, -52);
  g.closePath(); g.fill();
  g.fillStyle = "#37908a";
  g.beginPath();
  g.moveTo(-2, -54); g.quadraticCurveTo(16, -40, 14, -8); g.lineTo(2, -6);
  g.quadraticCurveTo(6, -34, -2, -54); g.closePath(); g.fill();
  // Parcel satchel.
  g.fillStyle = "#b07a2e"; g.fillRect(-18, -38, 20, 17);
  g.strokeStyle = "#7a5320"; g.lineWidth = 2.5; g.strokeRect(-18, -38, 20, 17);
  g.beginPath(); g.moveTo(-18, -38); g.lineTo(-8, -29); g.lineTo(2, -38); g.stroke();
  // Arm + lantern.
  g.strokeStyle = "#2e6d6a"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(8, -44); g.lineTo(20, -26 + swing * 0.3); g.stroke();
  if (night > 0.15) {
    const lx = 24, ly = -18 + swing * 0.3;
    const grad = g.createRadialGradient(lx, ly, 2, lx, ly, 150);
    grad.addColorStop(0, `rgba(255,214,120,${0.55 * night})`);
    grad.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(lx, ly, 150, 0, 6.29); g.fill();
    g.fillStyle = "#ffd76a"; g.beginPath(); g.arc(lx, ly, 6, 0, 6.29); g.fill();
    g.strokeStyle = "#5d4326"; g.lineWidth = 2.5; g.strokeRect(lx - 6, ly - 8, 12, 16);
  }
  // Head, hood, scarf.
  g.fillStyle = "#f2c49b"; g.beginPath(); g.arc(3, -62, 13, 0, 6.29); g.fill();
  g.fillStyle = "#25605c";
  g.beginPath(); g.arc(1, -64, 15, Math.PI * 0.85, Math.PI * 2.05); g.fill();
  g.beginPath(); g.moveTo(-13, -68); g.lineTo(-24 - flutter, -52); g.lineTo(-8, -54); g.closePath(); g.fill();
  g.fillStyle = "#e8a33c";
  g.beginPath();
  g.moveTo(-8, -52); g.quadraticCurveTo(-30 - flutter * 1.6, -46, -38 - flutter * 2, -34);
  g.lineTo(-30 - flutter, -30); g.quadraticCurveTo(-16, -38, -4, -44);
  g.closePath(); g.fill();
  g.fillStyle = "#2b2118"; g.beginPath(); g.arc(9, -62, 2.2, 0, 6.29); g.fill();
  // Belt, brass buckle and the sword riding at her hip between swings.
  g.fillStyle = "#5d4326"; g.fillRect(-10, -24, 24, 6);
  g.fillStyle = "#d8a83c"; g.fillRect(2, -24, 7, 6);
  if (p.swingT <= 0) {
    g.strokeStyle = "#dfe8f2"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-8, -20); g.lineTo(-24, 2); g.stroke();
    g.strokeStyle = "#8a5a1a"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-12, -26); g.lineTo(-4, -16); g.stroke();
  }
  // Sword swing arc.
  if (p.swingT > 0) {
    const t = 1 - p.swingT / 0.28;
    g.strokeStyle = `rgba(240,248,255,${0.85 * (1 - t)})`; g.lineWidth = 7;
    g.beginPath(); g.arc(10, -34, 52, -1.5 + t * 2.2, -0.7 + t * 2.2); g.stroke();
    g.strokeStyle = "#dfe8f2"; g.lineWidth = 4;
    const a = -0.7 + t * 2.2;
    g.beginPath(); g.moveTo(16, -34); g.lineTo(16 + Math.cos(a) * 46, -34 + Math.sin(a) * 46); g.stroke();
  }
  g.restore();
  if (p.hurtT > 0) {
    g.fillStyle = `rgba(220,60,50,${p.hurtT * 1.4})`;
    g.beginPath(); g.arc(p.x, p.y - 36, 34, 0, 6.29); g.fill();
  }
}

export function drawHorse(g, h, time, rider) {
  const flip = h.facing < 0 ? -1 : 1;
  const gallop = h.moving ? Math.sin(h.walkPhase) : 0;
  const bob = h.moving ? Math.abs(Math.cos(h.walkPhase)) * 6 : Math.sin(time * 1.6) * 1.5;
  shadow(g, h.x, h.y + 14, 52, 13);
  g.save(); g.translate(h.x, h.y - bob); g.scale(flip, 1);
  // Tail and legs.
  g.strokeStyle = "#4a3220"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.moveTo(-46, -44);
  g.quadraticCurveTo(-66, -26 + gallop * 6, -60, 2 + gallop * 8); g.stroke();
  g.strokeStyle = "#7a5230"; g.lineWidth = 10;
  const legSwing = h.moving ? Math.sin(h.walkPhase) * 22 : 0;
  for (const [lx, phase] of [[-34, 0], [-24, Math.PI], [30, Math.PI], [40, 0]]) {
    const s = h.moving ? Math.sin(h.walkPhase + phase) * 22 : 0;
    g.beginPath(); g.moveTo(lx, -26); g.lineTo(lx + s, 12); g.stroke();
  }
  void legSwing;
  // Body.
  g.fillStyle = "#96683c";
  g.beginPath(); g.ellipse(0, -44, 54, 27, 0, 0, 6.29); g.fill();
  g.fillStyle = "#a97847";
  g.beginPath(); g.ellipse(-4, -52, 46, 19, 0, 0, 6.29); g.fill();
  // Neck and head.
  g.fillStyle = "#96683c";
  g.beginPath();
  g.moveTo(34, -58); g.lineTo(66, -92); g.lineTo(86, -82); g.lineTo(58, -38);
  g.closePath(); g.fill();
  g.beginPath(); g.ellipse(80, -84, 22, 13, 0.5, 0, 6.29); g.fill();
  g.fillStyle = "#7a5230"; g.beginPath(); g.ellipse(94, -76, 10, 8, 0.5, 0, 6.29); g.fill();
  g.fillStyle = "#2b2118"; g.beginPath(); g.arc(74, -90, 3, 0, 6.29); g.fill();
  g.fillStyle = "#96683c";
  g.beginPath(); g.moveTo(58, -98); g.lineTo(64, -114); g.lineTo(70, -97); g.closePath(); g.fill();
  // Mane.
  g.strokeStyle = "#4a3220"; g.lineWidth = 11;
  g.beginPath(); g.moveTo(58, -100);
  g.quadraticCurveTo(38, -78 + gallop * 4, 30, -52); g.stroke();
  // Saddle, patterned blanket, bridle and parcel bags: a working courier
  // horse, dressed for the road.
  g.fillStyle = "#b0402f"; g.fillRect(-22, -68, 46, 26);
  g.fillStyle = "#e8a33c"; g.fillRect(-22, -48, 46, 5);
  g.fillStyle = "#ffd76a";
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-16 + i * 12, -62); g.lineTo(-10 + i * 12, -54); g.lineTo(-16 + i * 12, -46);
    g.lineTo(-22 + i * 12, -54); g.closePath(); g.fill();
  }
  g.fillStyle = "#6b4a2f";
  g.beginPath(); g.ellipse(1, -70, 21, 9, 0, 0, 6.29); g.fill();
  g.fillStyle = "#8a5f3a"; g.fillRect(-44, -58, 18, 20);
  g.strokeStyle = "#5d4326"; g.lineWidth = 2.5; g.strokeRect(-44, -58, 18, 20);
  g.strokeStyle = "#4a3220"; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(66, -96); g.lineTo(92, -70); g.stroke();
  g.beginPath(); g.moveTo(58, -82); g.lineTo(88, -78); g.stroke();
  g.fillStyle = "#d8a83c"; g.beginPath(); g.arc(76, -84, 3.4, 0, 6.29); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(75.5, -91.5, 1.4, 0, 6.29); g.fill();
  g.fillStyle = "#4a3220"; g.beginPath(); g.arc(98, -73, 2.6, 0, 6.29); g.fill();
  g.restore();
  if (rider) {
    const rp = { ...rider, x: h.x, y: h.y - 58 - bob, moving: false, swingT: rider.swingT, hurtT: rider.hurtT };
    drawCourier(g, rp, time, 0);
  }
}

export function drawDeer(g, d, time) {
  const flip = d.facing < 0 ? -1 : 1;
  const run = d.moving ? Math.sin(d.walkPhase) : 0;
  shadow(g, d.x, d.y + 10, 36, 10);
  g.save(); g.translate(d.x, d.y - Math.abs(run) * 7); g.scale(flip, 1);
  g.strokeStyle = "#8a5f3a"; g.lineWidth = 7; g.lineCap = "round";
  for (const [lx, phase] of [[-24, 0], [-15, Math.PI], [20, Math.PI], [29, 0]]) {
    const s = d.moving ? Math.sin(d.walkPhase + phase) * 20 : 0;
    g.beginPath(); g.moveTo(lx, -24); g.lineTo(lx + s, 10); g.stroke();
  }
  g.fillStyle = "#a97847";
  g.beginPath(); g.ellipse(0, -38, 40, 21, 0, 0, 6.29); g.fill();
  g.fillStyle = "#f4ead2";
  for (const [sx, sy] of [[-18, -44], [2, -50], [16, -40], [-6, -34]]) {
    g.beginPath(); g.arc(sx, sy, 3.4, 0, 6.29); g.fill();
  }
  g.strokeStyle = "#a97847"; g.lineWidth = 13;
  g.beginPath(); g.moveTo(30, -48); g.lineTo(48, -74); g.stroke();
  g.fillStyle = "#b98a55";
  g.beginPath(); g.ellipse(56, -78, 15, 10, 0.4, 0, 6.29); g.fill();
  g.strokeStyle = "#6b4a2f"; g.lineWidth = 4;
  for (const dir of [-1, 1]) {
    g.beginPath(); g.moveTo(48, -86);
    g.quadraticCurveTo(40 + dir * 4, -106, 34 + dir * 10, -114);
    g.moveTo(44, -98); g.lineTo(36 + dir * 8, -106);
    g.stroke();
  }
  g.fillStyle = "#2b2118"; g.beginPath(); g.arc(60, -80, 2.6, 0, 6.29); g.fill();
  g.fillStyle = "#f4ead2";
  g.beginPath(); g.moveTo(-38, -46); g.lineTo(-48, -34); g.lineTo(-36, -30); g.closePath(); g.fill();
  g.restore();
}

export function drawChest(g, c, time) {
  shadow(g, c.x, c.y + 12, 34, 10);
  if (!c.opened) {
    const glow = 0.5 + 0.5 * Math.sin(time * 2.6 + c.x * 0.01);
    const grad = g.createRadialGradient(c.x, c.y - 18, 4, c.x, c.y - 18, 74);
    grad.addColorStop(0, `rgba(255,214,120,${0.35 + 0.3 * glow})`);
    grad.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(c.x, c.y - 18, 74, 0, 6.29); g.fill();
  }
  g.fillStyle = "#7a4a28"; g.fillRect(c.x - 30, c.y - 22, 60, 34);
  g.fillStyle = "#8f5a32";
  g.beginPath();
  if (c.opened) { g.moveTo(c.x - 30, c.y - 22); g.lineTo(c.x - 44, c.y - 52); g.lineTo(c.x + 16, c.y - 58); g.lineTo(c.x + 30, c.y - 22); }
  else { g.moveTo(c.x - 30, c.y - 22); g.quadraticCurveTo(c.x, c.y - 48, c.x + 30, c.y - 22); }
  g.closePath(); g.fill();
  if (c.opened) {
    g.fillStyle = "#ffd76a"; g.beginPath(); g.ellipse(c.x, c.y - 20, 24, 8, 0, 0, 6.29); g.fill();
  }
  g.fillStyle = "#d8a83c"; g.fillRect(c.x - 5, c.y - 26, 10, 16);
  g.strokeStyle = "rgba(60,38,18,0.7)"; g.lineWidth = 3;
  g.strokeRect(c.x - 30, c.y - 22, 60, 34);
}

export function drawCampfire(g, f, time, night) {
  shadow(g, f.x, f.y + 8, 34, 10);
  g.fillStyle = "#8d9299";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28;
    g.beginPath(); g.arc(f.x + Math.cos(a) * 30, f.y + Math.sin(a) * 13, 7, 0, 6.29); g.fill();
  }
  g.strokeStyle = "#6b4a2f"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(f.x - 20, f.y + 6); g.lineTo(f.x + 18, f.y - 4); g.stroke();
  g.beginPath(); g.moveTo(f.x + 20, f.y + 6); g.lineTo(f.x - 18, f.y - 4); g.stroke();
  const flick = Math.sin(time * 9 + f.x) * 4 + Math.sin(time * 23 + f.y) * 2;
  const grad = g.createRadialGradient(f.x, f.y - 16, 4, f.x, f.y - 16, 130 + night * 90);
  grad.addColorStop(0, `rgba(255,190,90,${0.5 + night * 0.35})`);
  grad.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = grad; g.beginPath(); g.arc(f.x, f.y - 16, 130 + night * 90, 0, 6.29); g.fill();
  for (const [w, h, col] of [[20, 44, "#e8763a"], [13, 34, "#f2a33c"], [7, 22, "#ffd76a"]]) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(f.x - w / 2, f.y);
    g.quadraticCurveTo(f.x - w / 2, f.y - h * 0.6, f.x + flick * 0.4, f.y - h - flick);
    g.quadraticCurveTo(f.x + w / 2, f.y - h * 0.6, f.x + w / 2, f.y);
    g.closePath(); g.fill();
  }
  g.fillStyle = "rgba(255,220,150,0.9)";
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.5 + i / 5 + f.x * 0.001) % 1;
    g.globalAlpha = 1 - t;
    g.beginPath(); g.arc(f.x + Math.sin(t * 9 + i) * 10, f.y - 30 - t * 70, 2.4, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
}

export function drawWagon(g, w, time) {
  const flip = w.facing < 0 ? -1 : 1;
  shadow(g, w.x, w.y + 16, 78, 15);
  g.save(); g.translate(w.x, w.y); g.scale(flip, 1);
  // Draft horse ahead of the wagon.
  const bob = Math.abs(Math.cos(w.walkPhase)) * 4;
  g.strokeStyle = "#5d4326"; g.lineWidth = 8; g.lineCap = "round";
  for (const [lx, phase] of [[62, 0], [72, Math.PI], [104, Math.PI], [114, 0]]) {
    const s = Math.sin(w.walkPhase + phase) * 16;
    g.beginPath(); g.moveTo(lx, -22); g.lineTo(lx + s, 12); g.stroke();
  }
  g.fillStyle = "#7a5a38";
  g.beginPath(); g.ellipse(88, -40 - bob, 42, 22, 0, 0, 6.29); g.fill();
  g.beginPath(); g.moveTo(116, -52 - bob); g.lineTo(142, -80 - bob); g.lineTo(158, -70 - bob); g.lineTo(132, -34 - bob); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(150, -72 - bob, 17, 10, 0.5, 0, 6.29); g.fill();
  g.strokeStyle = "#4a3220"; g.lineWidth = 9;
  g.beginPath(); g.moveTo(50, -44 - bob); g.quadraticCurveTo(34, -26, 40, -2); g.stroke();
  // Shafts, bed, canvas hood and cargo.
  g.strokeStyle = "#6b4a2f"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(52, -30); g.lineTo(6, -26); g.stroke();
  g.fillStyle = "#8a6a45"; g.fillRect(-72, -34, 84, 30);
  g.fillStyle = "#f0e2c4";
  g.beginPath();
  g.moveTo(-70, -34); g.quadraticCurveTo(-30, -96, 10, -34); g.closePath(); g.fill();
  g.fillStyle = "rgba(180,140,90,0.35)";
  g.beginPath();
  g.moveTo(-30, -34); g.quadraticCurveTo(-30, -80, -12, -34); g.closePath(); g.fill();
  g.fillStyle = "#c96f3a"; g.fillRect(-64, -52, 22, 20);
  g.fillStyle = "#a34a6d"; g.fillRect(-38, -46, 18, 14);
  for (const wx of [-54, 2]) {
    g.save(); g.translate(wx, 2); g.rotate(w.walkPhase * 0.7 + wx);
    g.strokeStyle = "#5d4326"; g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, 17, 0, 6.29); g.stroke();
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.28;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.stroke();
    }
    g.restore();
  }
  g.restore();
}

export function drawVillager(g, n, time) {
  const bob = n.moving ? Math.abs(Math.sin(n.walkPhase)) * 4 : Math.sin(time * 2 + n.phase) * 1.2;
  shadow(g, n.x, n.y + 7, 19, 7);
  g.save(); g.translate(n.x, n.y - bob); g.scale(n.facing < 0 ? -1 : 1, 1);
  g.strokeStyle = "#54432e"; g.lineWidth = 8; g.lineCap = "round";
  const swing = n.moving ? Math.sin(n.walkPhase) * 11 : 0;
  g.beginPath(); g.moveTo(0, -14); g.lineTo(swing, 4); g.stroke();
  g.beginPath(); g.moveTo(0, -14); g.lineTo(-swing, 4); g.stroke();
  g.fillStyle = n.color;
  g.beginPath();
  g.moveTo(-13, -46); g.quadraticCurveTo(0, -54, 13, -46);
  g.lineTo(16, -4); g.lineTo(-16, -4); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(-13, -46, 8, 42);
  g.strokeStyle = n.color; g.lineWidth = 7;
  g.beginPath(); g.moveTo(10, -40); g.lineTo(19, -22 - swing * 0.3); g.stroke();
  g.fillStyle = "#f2c49b"; g.beginPath(); g.arc(2, -58, 12, 0, 6.29); g.fill();
  g.fillStyle = n.hat;
  g.beginPath(); g.ellipse(2, -66, 19, 6, 0, 0, 6.29); g.fill();
  g.fillRect(-8, -80, 20, 15);
  g.fillStyle = "#2b2118"; g.beginPath(); g.arc(8, -58, 2, 0, 6.29); g.fill();
  g.restore();
  // Name plates fade in only near the courier, so a village reads as a
  // place first and a cast list second — no overlapping labels.
  const alpha = n.labelAlpha ?? 1;
  if (alpha <= 0.03) return;
  g.save(); g.globalAlpha = alpha;
  g.font = "600 15px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  g.fillStyle = "rgba(253,251,245,0.92)";
  const w = g.measureText(n.name).width + 16;
  g.beginPath(); g.roundRect(n.x - w / 2, n.y - 108, w, 24, 7); g.fill();
  g.fillStyle = "#22312a"; g.fillText(n.name, n.x, n.y - 91);
  g.restore();
}

export function drawWolf(g, w, time, night) {
  const flip = w.facing < 0 ? -1 : 1;
  const run = w.moving ? Math.sin(w.walkPhase) : 0;
  shadow(g, w.x, w.y + 10, 38, 10);
  g.save(); g.translate(w.x, w.y - Math.abs(run) * 4); g.scale(flip, 1);
  g.strokeStyle = "#5a6068"; g.lineWidth = 8; g.lineCap = "round";
  g.beginPath(); g.moveTo(-36, -34);
  g.quadraticCurveTo(-56, -30 + run * 5, -58, -12 + run * 6); g.stroke();
  g.lineWidth = 8;
  for (const [lx, phase] of [[-26, 0], [-16, Math.PI], [22, Math.PI], [32, 0]]) {
    const s = w.moving ? Math.sin(w.walkPhase + phase) * 18 : 0;
    g.beginPath(); g.moveTo(lx, -20); g.lineTo(lx + s, 10); g.stroke();
  }
  g.fillStyle = "#6d747d";
  g.beginPath(); g.ellipse(0, -36, 42, 21, 0, 0, 6.29); g.fill();
  g.fillStyle = "#828a94";
  g.beginPath(); g.ellipse(-2, -43, 34, 14, 0, 0, 6.29); g.fill();
  g.fillStyle = "#6d747d";
  g.beginPath(); g.ellipse(44, -48, 19, 14, 0.3, 0, 6.29); g.fill();
  g.beginPath(); g.moveTo(56, -44); g.lineTo(76, -38); g.lineTo(56, -32); g.closePath(); g.fill();
  g.fillStyle = "#3c424a"; g.beginPath(); g.arc(74, -38, 4, 0, 6.29); g.fill();
  g.beginPath(); g.moveTo(32, -58); g.lineTo(36, -74); g.lineTo(44, -58); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(44, -60); g.lineTo(50, -74); g.lineTo(56, -58); g.closePath(); g.fill();
  g.fillStyle = night > 0.3 ? "#ff5a4a" : "#2b2118";
  g.beginPath(); g.arc(50, -50, 3, 0, 6.29); g.fill();
  if (w.hp < w.maxHp) {
    g.fillStyle = "rgba(20,20,20,0.55)"; g.fillRect(-30, -86, 60, 8);
    g.fillStyle = "#e05545"; g.fillRect(-29, -85, 58 * (w.hp / w.maxHp), 6);
  }
  g.restore();
}

export function drawShard(g, s, time) {
  const bob = Math.sin(time * 2.4 + s.phase) * 7;
  const grad = g.createRadialGradient(s.x, s.y - 26 + bob, 2, s.x, s.y - 26 + bob, 56);
  grad.addColorStop(0, "rgba(255,180,80,0.65)");
  grad.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = grad; g.beginPath(); g.arc(s.x, s.y - 26 + bob, 56, 0, 6.29); g.fill();
  g.save(); g.translate(s.x, s.y - 26 + bob); g.rotate(Math.sin(time * 1.8 + s.phase) * 0.25);
  g.fillStyle = "#ff9d45";
  g.beginPath(); g.moveTo(0, -24); g.lineTo(13, 0); g.lineTo(0, 24); g.lineTo(-13, 0); g.closePath(); g.fill();
  g.fillStyle = "#ffd76a";
  g.beginPath(); g.moveTo(0, -24); g.lineTo(13, 0); g.lineTo(0, 4); g.closePath(); g.fill();
  g.restore();
}

export function drawHerb(g, s, time) {
  const sway = Math.sin(time * 2 + s.phase) * 3;
  g.strokeStyle = "#3f7d4a"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.moveTo(s.x + i * 7, s.y);
    g.quadraticCurveTo(s.x + i * 10 + sway, s.y - 18, s.x + i * 13 + sway * 1.6, s.y - 30);
    g.stroke();
  }
  g.fillStyle = "#b8e6ff";
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.arc(s.x + i * 13 + sway * 1.6, s.y - 33, 5.5, 0, 6.29); g.fill();
  }
}
