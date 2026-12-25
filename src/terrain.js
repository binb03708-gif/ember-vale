// Terrain generation and queries: biomes, water, roads and seeded decoration.
// Pure logic (no canvas), so the test suite can verify the world is crossable.

import { WORLD, LANDMARKS, ROADS, RIVER, LAKE, SEA_EDGE, landmarkById } from "./world-data.js";
import { makeRng, makeNoise, clamp, dist } from "./random.js";

export function biomeAt(x, y, noise) {
  const n = noise ? noise(x, y) : 0.5;
  if (x < SEA_EDGE + n * 90) return "sea";
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 0.82) return "lake";
  if (lakeD < 1.05) return "shore";
  if (x < SEA_EDGE + 190 + n * 80) return "beach";
  const snowLine = 760 - (x - 2200) * 0.22 + n * 260;
  if (y < snowLine && x > 2050) return "snow";
  if (x > 2480 && y > 1560 + n * 240) return "dunes";
  if (x > 1500 && y < 1250 && n > 0.42) return "pineforest";
  if (x < 1500 && y < 1250 && n > 0.55) return "forest";
  if (n > 0.72) return "meadow-bright";
  return "meadow";
}

export function riverDistance(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, dist(x, y, ax + dx * t, ay + dy * t));
  }
  return best;
}

export const BRIDGE = { x: 1980, y: 1290, r: 130 };
export function isWater(x, y, noise) {
  const b = biomeAt(x, y, noise);
  if (b === "sea" || b === "lake") return true;
  if (riverDistance(x, y) < 52 && dist(x, y, BRIDGE.x, BRIDGE.y) > BRIDGE.r) return true;
  return false;
}

// Roads are gentle curves (quadratic beziers bowed by a seeded offset),
// sampled once into polylines used for drawing, speed and the map.
export function buildRoads(seed) {
  const rng = makeRng(seed + ":roads");
  return ROADS.map(([aId, bId]) => {
    const a = landmarkById(aId), b = landmarkById(bId);
    const mx = (a.x + b.x) / 2 + rng.range(-160, 160);
    const my = (a.y + b.y) / 2 + rng.range(-160, 160);
    const points = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      points.push([u * u * a.x + 2 * u * t * mx + t * t * b.x,
                   u * u * a.y + 2 * u * t * my + t * t * b.y]);
    }
    return { from: aId, to: bId, points };
  });
}

export function roadDistance(roads, x, y) {
  let best = Infinity;
  for (const road of roads) {
    for (const [px, py] of road.points) {
      const d = dist(x, y, px, py);
      if (d < best) best = d;
    }
  }
  return best;
}

const CLEARINGS = LANDMARKS.map((l) => ({ x: l.x, y: l.y, r: l.kind === "village" ? 300 : 190 }));

export function generateDecor(seed, roads) {
  const rng = makeRng(seed + ":decor");
  const noise = makeNoise(seed + ":biome");
  const trees = [], rocks = [], flowers = [], tufts = [], cacti = [], palms = [];
  const clear = (x, y, pad = 0) =>
    CLEARINGS.every((c) => dist(x, y, c.x, c.y) > c.r + pad) &&
    roadDistance(roads, x, y) > 64 + pad;
  let guard = 0;
  while (trees.length < 900 && guard++ < 30000) {
    const x = rng.range(60, WORLD.width - 60), y = rng.range(60, WORLD.height - 60);
    const b = biomeAt(x, y, noise);
    if (isWater(x, y, noise) || !clear(x, y)) continue;
    if (b === "forest" || b === "pineforest") trees.push({ x, y, s: rng.range(0.85, 1.5), pine: b === "pineforest", hue: rng.next() });
    else if ((b === "meadow" || b === "meadow-bright" || b === "snow") && rng.chance(0.16))
      trees.push({ x, y, s: rng.range(0.7, 1.15), pine: b === "snow", hue: rng.next() });
  }
  guard = 0;
  while (rocks.length < 260 && guard++ < 12000) {
    const x = rng.range(60, WORLD.width - 60), y = rng.range(60, WORLD.height - 60);
    if (isWater(x, y, noise) || !clear(x, y, -30)) continue;
    rocks.push({ x, y, s: rng.range(0.5, 1.6), a: rng.range(0, 6.28) });
  }
  for (let i = 0; i < 1600; i++) {
    const x = rng.range(40, WORLD.width - 40), y = rng.range(40, WORLD.height - 40);
    const b = biomeAt(x, y, noise);
    if (b === "meadow" || b === "meadow-bright" || b === "forest")
      flowers.push({ x, y, c: rng.pick(["#f6d365", "#f2a7c3", "#ffffff", "#c3a6f2", "#ff9d76"]) });
    if (b !== "sea" && b !== "lake") tufts.push({ x, y, a: rng.range(0, 6.28) });
    if (b === "dunes" && rng.chance(0.05) && clear(x, y)) cacti.push({ x, y, s: rng.range(0.8, 1.4) });
    if (b === "beach" && rng.chance(0.04) && clear(x, y)) palms.push({ x, y, s: rng.range(0.9, 1.3), lean: rng.range(-0.3, 0.3) });
  }
  const oasis = landmarkById("oasis");
  for (let i = 0; i < 14; i++) {
    const a = rng.range(0, 6.28), r = rng.range(90, 210);
    palms.push({ x: oasis.x + Math.cos(a) * r, y: oasis.y + Math.sin(a) * r * 0.7, s: rng.range(1, 1.4), lean: rng.range(-0.3, 0.3) });
  }
  return { trees, rocks, flowers, tufts, cacti, palms, noise };
}

// Ember shards and moonherbs: the discovery layer, placed off the roads
// so leaving the route pays.
export function generateCollectibles(seed, roads) {
  const rng = makeRng(seed + ":loot");
  const noise = makeNoise(seed + ":biome");
  const place = (count, minRoad) => {
    const out = []; let guard = 0;
    while (out.length < count && guard++ < 20000) {
      const x = rng.range(140, WORLD.width - 140), y = rng.range(140, WORLD.height - 140);
      if (isWater(x, y, noise) || roadDistance(roads, x, y) < minRoad) continue;
      if (out.some((p) => dist(x, y, p.x, p.y) < 260)) continue;
      out.push({ x, y, taken: false, phase: rng.range(0, 6.28) });
    }
    return out;
  };
  return { shards: place(24, 130), herbs: place(12, 90) };
}

export function speedFactorAt(roads, x, y, noise) {
  if (roadDistance(roads, x, y) < 46) return 1.28;      // the road is the fast way
  const b = biomeAt(x, y, noise);
  if (b === "dunes" || b === "snow") return 0.78;        // rough country costs time
  if (b === "forest" || b === "pineforest") return 0.9;
  if (b === "beach" || b === "shore") return 0.92;
  return 1;
}
