// Ember Vale — an open-world courier adventure.
// Cross a hand-placed vale on foot or horseback: six deliveries link eight
// landmarks across meadow, forest, coast, snow and dunes, under a turning
// sky. Roads are fast, the wilds are rich, and the wolves own the dark.

import { WORLD, LANDMARKS, HOUSES, START, STABLE, landmarkById } from "./world-data.js";
import { buildRoads, generateDecor, generateCollectibles, isWater, speedFactorAt, biomeAt } from "./terrain.js";
import { newQuestState, advanceQuest, questTarget } from "./quests.js";
import { paintTerrain, drawTree, drawRock, drawCactus, drawPalm, drawLandmark, drawHouses, drawRuin, drawRoadLamp, drawSignpost, inView } from "./render-world.js";
import { drawCourier, drawHorse, drawVillager, drawWolf, drawShard, drawHerb, drawDeer, drawChest, drawCampfire, drawWagon } from "./actors.js";
import { SIDE_QUESTS, newSideQuestState, sideQuestProgress, sideQuestReady, RUINS, CAMPFIRES, FISHING_SPOTS, TALK, rankFor, emberTier, swordDamage, TONIC, canBrew } from "./systems.js";
import * as hud from "./hud.js";
import { initAudio, setWind, sfx } from "./audio.js";
import { clamp, lerp, dist, makeRng } from "./random.js";

const params = new URLSearchParams(location.search);
const SEED = params.get("seed") || "ember-1";
const SHOT = params.get("shot");

const canvas = document.getElementById("game");
const g = canvas.getContext("2d");
const roads = buildRoads(SEED);
const decor = generateDecor(SEED, roads);
const loot = generateCollectibles(SEED, roads);
const terrainPainting = paintTerrain(decor, roads);
const rng = makeRng(SEED + ":life");
// Lamps every few hundred paces of road, signposts at the junctions.
const roadLamps = [];
for (const road of roads) {
  road.points.forEach(([x, y], i) => {
    if (i % 14 === 6) roadLamps.push({ x: x + 36, y: y - 24 });
  });
}
const signposts = [
  { x: 1370, y: 1540, names: ["Windmill", "Harbor", "The Ford"] },
  { x: 2060, y: 1210, names: ["Frostpeak", "Shrine", "Pinewatch"] },
  { x: 620, y: 2070, names: ["Gullspire", "Pinewatch"] },
];

const VILLAGERS = [
  ["Marta the baker", "pinewatch", "#a34a3a", "#f0e2c4"], ["Stablehand Pip", "pinewatch", "#3f6d8e", "#b07a2e"],
  ["Old Bram", "windmill", "#7a5a38", "#5d4326"], ["Harbor-master Sella", "harbor", "#31556e", "#c94f42"],
  ["Keeper Wren", "lighthouse", "#c94f42", "#33404f"], ["Shrine-keeper Ivo", "shrine", "#b07a2e", "#f0e2c4"],
  ["Warden Hale", "castle", "#4a5d78", "#9aa3ad"], ["Caravan-master Noor", "oasis", "#a34a6d", "#e8a33c"],
  ["Fisher Tam", "harbor", "#5d7a3a", "#31556e"], ["Herbalist June", "pinewatch", "#5d9448", "#f2a7c3"],
];

function freshState() {
  return {
    mode: "title", time: 0, elapsed: 0,
    clock: 0.36, weather: "clear", weatherLabel: "Clear", weatherT: 46,
    player: { x: START.x, y: START.y, vx: 0, vy: 0, heading: -0.6, facing: 1,
      moving: false, walkPhase: 0, hp: 100, stamina: 100, swingT: 0, hurtT: 0, stepT: 0 },
    horse: { x: STABLE.x, y: STABLE.y, facing: 1, moving: false, walkPhase: 0, called: false },
    mounted: false, coins: 25, shards: 0, herbs: 0, wolvesBested: 0,
    gems: 0, fish: 0, xp: 0, rankTitle: "Road Runner", nextXp: 120,
    emberTier: 0, maxStamina: 100, activeSideQuest: null, sideQuestLines: [],
    sideQuests: newSideQuestState(), talkIndex: {}, fishing: null,
    chests: RUINS.map((r) => ({ ...r, opened: false, found: false })),
    quests: newQuestState(), questTarget: null,
    discovered: new Set(["pinewatch"]), dialogue: null, banner: null, bannerT: 0,
    mapOpen: false, satchelOpen: false, prompt: "", zoom: 1, shake: 0,
    cam: { x: START.x - 640, y: START.y - 400, w: 1280, h: 800 },
    particles: [], birds: [], rain: [],
    villagers: VILLAGERS.map(([name, home, color, hat], i) => {
      const l = landmarkById(home);
      return { name, home, color, hat, x: l.x + rng.range(-90, 90), y: l.y + rng.range(30, 110),
        tx: l.x, ty: l.y + 70, facing: 1, moving: false, walkPhase: rng.range(0, 6), phase: i, wait: rng.range(0, 3) };
    }),
    wolves: Array.from({ length: 15 }, (_, i) => {
      const zones = [[1900, 700], [2600, 900], [2900, 700], [900, 700], [2300, 1900], [1500, 2100]];
      const [zx, zy] = zones[i % zones.length];
      return { x: zx + rng.range(-260, 260), y: zy + rng.range(-200, 200),
        hp: 60, maxHp: 60, facing: 1, moving: false, walkPhase: rng.range(0, 6),
        tx: zx, ty: zy, wait: rng.range(0, 2), biteT: 0, hurtT: 0 };
    }),
    deer: Array.from({ length: 12 }, (_, i) => {
      const zones = [[1750, 760], [1350, 1050], [2450, 1180], [980, 1240]];
      const [zx, zy] = zones[i % zones.length];
      let x = zx, y = zy, guard = 0;
      do { x = zx + rng.range(-240, 240); y = zy + rng.range(-160, 160); }
      while (isWater(x, y, decor.noise) && guard++ < 40);
      return { x, y, facing: 1, moving: false, walkPhase: rng.range(0, 6),
        tx: zx, ty: zy, wait: rng.range(0, 3) };
    }),
    // The caravan walks the shrine road forever, trading as it goes.
    wagon: { road: 8, t: 0.2, dir: 1, x: 1700, y: 1550, facing: 1, walkPhase: 0, moving: true },
    howlT: 30,
  };
}

let state = freshState();
state.questTarget = questTarget(state.quests);
for (let i = 0; i < 26; i++) state.birds.push({ x: rng.range(0, WORLD.width), y: rng.range(0, 1400), phase: rng.range(0, 6), speed: rng.range(26, 44) });
for (let i = 0; i < 130; i++) state.rain.push({ x: rng.range(0, 1280), y: rng.range(0, 800), v: rng.range(620, 900) });

const keys = new Set();
let mouseWaypoint = null;

addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  initAudio();
  if (e.code === "Enter") confirm();
  if (e.code === "KeyM" && state.mode === "play") state.mapOpen = !state.mapOpen;
  if (e.code === "KeyI" && state.mode === "play") state.satchelOpen = !state.satchelOpen;
  if (e.code === "Escape") { state.mapOpen = false; state.satchelOpen = false; }
  if (e.code === "KeyQ") brewTonic();
  if (e.code === "KeyP" && state.mode === "play") state.mode = "pause";
  else if (e.code === "KeyP" && state.mode === "pause") state.mode = "play";
  if (e.code === "KeyE") interact();
  if (e.code === "Space") swing();
  if (e.code === "KeyH" && state.mode === "play" && !state.mounted) {
    state.horse.called = true; sfx.mount();
    banner("You whistle", "Your horse comes trotting");
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("pointerdown", (e) => {
  initAudio();
  if (state.mode === "title" || state.mode === "won" || state.mode === "down") { confirm(); return; }
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * 1280;
  const sy = ((e.clientY - rect.top) / rect.height) * 800;
  if (state.mapOpen) {
    // Fast travel: click a discovered landmark on the map (15 coins).
    const wx = ((sx - 140) / 1000) * WORLD.width;
    const wy = ((sy - 162) / 520) * WORLD.height;
    const dest = LANDMARKS.find((l) => state.discovered.has(l.id) && dist(wx, wy, l.x, l.y) < 150);
    if (dest && state.coins >= 15) {
      state.coins -= 15;
      state.player.x = dest.x + 60; state.player.y = dest.y + 120;
      state.horse.x = dest.x + 10; state.horse.y = dest.y + 150;
      state.mapOpen = false;
      banner(dest.name, "A long ride, shortened · −15 coins");
      sfx.discover();
    } else if (dest) banner("Not enough coin", "Fast travel costs 15 coins");
    return;
  }
  mouseWaypoint = { x: state.cam.x + sx / state.zoom, y: state.cam.y + sy / state.zoom };
});
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  state.zoom = clamp(state.zoom - Math.sign(e.deltaY) * 0.09, 0.72, 1.45);
}, { passive: false });

function confirm() {
  if (state.mode === "title") {
    state.mode = "play";
    banner("Pinewatch Village", "Speak with Marta the baker to begin your round");
    sfx.bell();
  } else if (state.mode === "won") {
    state.mode = "play";
    banner("Free to roam", "The vale is yours — shards and roads remain");
  } else if (state.mode === "down") {
    const keep = { coins: Math.max(0, state.coins - 10), quests: state.quests,
      discovered: state.discovered, shards: state.shards, herbs: state.herbs,
      gems: state.gems, fish: state.fish, xp: state.xp, rankTitle: state.rankTitle,
      nextXp: state.nextXp, emberTier: state.emberTier, maxStamina: state.maxStamina,
      sideQuests: state.sideQuests, wolvesBested: state.wolvesBested,
      chests: state.chests };
    const shardsTaken = loot.shards.map((s) => s.taken), herbsTaken = loot.herbs.map((s) => s.taken);
    state = freshState();
    Object.assign(state, keep, { mode: "play" });
    loot.shards.forEach((s, i) => (s.taken = shardsTaken[i]));
    loot.herbs.forEach((s, i) => (s.taken = herbsTaken[i]));
    state.questTarget = questTarget(state.quests);
    banner("Pinewatch Village", "You wake at the courier post, parcel safe");
  }
}

function banner(title, sub) {
  state.banner = { title, sub }; state.bannerT = 3.4;
}

function gainXp(amount) {
  const before = rankFor(state.xp).level;
  state.xp += amount;
  const rank = rankFor(state.xp);
  state.rankTitle = rank.title; state.nextXp = rank.nextXp;
  state.maxStamina = 100 + (rank.level - 1) * 18;
  if (rank.level > before) {
    banner(`Rank up — ${rank.title}`, "Steadier legs, longer gallop");
    sfx.levelup(); burst(state.player.x, state.player.y - 70, "#ffd76a", 22);
  }
}

function counters() {
  return { herbs: state.herbs, wolves: state.wolvesBested, shards: state.shards, fish: state.fish };
}

function refreshSideQuests() {
  const active = SIDE_QUESTS.find((q) => state.sideQuests[q.id] === "active");
  state.activeSideQuest = active
    ? { ...active, progress: sideQuestProgress(active, counters()) } : null;
  state.sideQuestLines = SIDE_QUESTS.map((q) => {
    const s = state.sideQuests[q.id];
    if (s === "done") return `✓ ${q.title} — done`;
    if (s === "active") return `✦ ${q.title} — ${sideQuestProgress(q, counters())}/${q.count} for ${q.giver}`;
    return `· ${q.title} — ask ${q.giver}`;
  });
}

function brewTonic() {
  if (state.mode !== "play") return;
  if (!canBrew(state.herbs)) {
    banner("No tonic yet", `Two moonherbs brew one · you carry ${state.herbs}`);
    return;
  }
  state.herbs -= TONIC.herbs;
  state.player.hp = clamp(state.player.hp + TONIC.heal, 0, 100);
  banner("Moonherb tonic", `+${TONIC.heal} health · ${state.herbs} herbs left`);
  sfx.brew(); burst(state.player.x, state.player.y - 50, "#b8e6ff", 14);
  refreshSideQuests();
}

function interact() {
  if (state.mode !== "play") return;
  if (state.dialogue) { state.dialogue = null; sfx.talk(); return; }
  const p = state.player;
  // Fishing: strike while the ring is open.
  if (state.fishing) {
    const f = state.fishing;
    if (f.phase === "ring") {
      state.fish++; state.coins += 12;
      banner("Fish landed!", `${state.fish} caught · +12 coins at the market`);
      sfx.fish(); burst(f.x, f.y - 16, "#b8e6ff", 14); gainXp(12);
    } else {
      banner("Too soon", "Wait for the ripple ring, then strike");
      sfx.splash();
    }
    state.fishing = null; refreshSideQuests();
    return;
  }
  if (!state.mounted) {
    // Treasure chest.
    const chest = state.chests.find((c) => !c.opened && dist(p.x, p.y, c.x, c.y) < 85);
    if (chest) {
      chest.opened = true; chest.found = true;
      state.coins += chest.coins; state.gems += chest.gems;
      state.dialogue = { speaker: chest.name,
        text: `Under a fallen lintel: ${chest.coins} coins and ${chest.gems} gem${chest.gems > 1 ? "s" : ""}, left by someone who never came back.`,
        reward: chest.coins };
      sfx.chest(); burst(chest.x, chest.y - 40, "#ffd76a", 24); gainXp(45);
      return;
    }
    // Campfire rest: heal, and the sky turns to the next dawn or dusk.
    const fire = CAMPFIRES.find((f) => dist(p.x, p.y, f.x, f.y) < 85);
    if (fire) {
      p.hp = 100; p.stamina = state.maxStamina;
      state.clock = state.clock < 0.5 ? 0.76 : 0.27;
      banner("Rest by the fire", state.clock < 0.5 ? "Dawn breaks over the vale" : "Dusk settles; lamps are lit");
      sfx.brew(); gainXp(4);
      return;
    }
    // Fishing spot.
    const spot = FISHING_SPOTS.find((f) => dist(p.x, p.y, f.x, f.y) < 110);
    if (spot) {
      state.fishing = { x: spot.x, y: spot.y, t: 0, phase: "wait", ringAt: rng.range(1.4, 2.8) };
      banner("Cast", "Wait for the ripple ring… then E");
      sfx.splash();
      return;
    }
    // Talk: side errands first, then rotating small-talk with real hints.
    const npc = state.villagers.find((n) => dist(p.x, p.y, n.x, n.y) < 95);
    if (npc) {
      const quest = SIDE_QUESTS.find((q) => q.giver === npc.name && state.sideQuests[q.id] !== "done");
      if (quest && state.sideQuests[quest.id] === "open") {
        state.sideQuests[quest.id] = "active";
        state.dialogue = { speaker: npc.name, text: quest.ask, reward: 0 };
        refreshSideQuests(); sfx.talk();
        return;
      }
      if (quest && sideQuestReady(quest, counters())) {
        state.sideQuests[quest.id] = "done";
        state.coins += quest.reward;
        state.dialogue = { speaker: npc.name, text: quest.thanks, reward: quest.reward };
        sfx.bell(); gainXp(60); refreshSideQuests();
        return;
      }
      const lines = TALK[npc.name] || ["Fine road today, courier."];
      const i = state.talkIndex[npc.name] || 0;
      state.talkIndex[npc.name] = i + 1;
      const progress = quest
        ? ` (${sideQuestProgress(quest, counters())}/${quest.count} for ${quest.title.toLowerCase()})` : "";
      state.dialogue = { speaker: npc.name, text: lines[i % lines.length] + progress, reward: 0 };
      sfx.talk();
      return;
    }
    if (dist(p.x, p.y, state.horse.x, state.horse.y) < 95) {
      state.mounted = true; state.horse.called = false; sfx.mount();
      banner("Mounted", "Shift to gallop · E to dismount · roads are fastest");
      return;
    }
  }
  if (state.mounted) {
    state.mounted = false;
    state.horse.x = p.x - 46 * p.facing; state.horse.y = p.y + 10;
    sfx.step();
  }
}

function swing() {
  const p = state.player;
  if (state.mode !== "play" || p.swingT > 0) return;
  p.swingT = 0.28; sfx.swing();
  for (const w of state.wolves) {
    if (dist(p.x, p.y, w.x, w.y) < 105) {
      w.hp -= swordDamage(state.shards); w.hurtT = 0.25;
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      w.x += Math.cos(a) * 46; w.y += Math.sin(a) * 46;
      sfx.hit(); burst(w.x, w.y - 30, "#cfd8e2", 10);
      state.shake = Math.max(state.shake, 4);
      if (w.hp <= 0) {
        state.wolvesBested++; state.coins += 15;
        banner("Wolf bested", "+15 coins · the road is safer");
        gainXp(20); refreshSideQuests();
        w.hp = w.maxHp; w.x = 2400 + rng.range(-500, 500); w.y = 600 + rng.range(-200, 300);
        sfx.bell();
      }
    }
  }
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({ x, y, vx: rng.range(-90, 90), vy: rng.range(-130, -20),
      life: rng.range(0.4, 0.9), color, size: rng.range(2.5, 5.5) });
  }
}

function blocked(x, y) {
  if (x < 70 || y < 70 || x > WORLD.width - 70 || y > WORLD.height - 70) return true;
  if (isWater(x, y, decor.noise)) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + 14 && Math.abs(y - h.y) < h.h / 2 + 12) return true;
  }
  for (const l of LANDMARKS) {
    const r = { windmill: 52, lighthouse: 46, castle: 128, shrine: 30 }[l.kind];
    if (r && dist(x, y, l.x, l.y + (l.kind === "castle" ? 30 : 10)) < r) return true;
  }
  return false;
}

function moveActor(a, dx, dy) {
  if (!blocked(a.x + dx, a.y)) a.x += dx;
  if (!blocked(a.x, a.y + dy)) a.y += dy;
}

const nightAmount = () => {
  const c = state.clock;
  if (c < 0.21 || c > 0.83) return 1;
  if (c < 0.3) return 1 - (c - 0.21) / 0.09;
  if (c > 0.72) return (c - 0.72) / 0.11;
  return 0;
};

function update(dt) {
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  const p = state.player;
  if (state.mode === "title") {
    const t = state.time * 0.05;
    state.cam.x = lerp(START.x, 1620, 0.5 + 0.5 * Math.sin(t)) - 640;
    state.cam.y = lerp(START.y, 1080, 0.5 + 0.5 * Math.sin(t)) - 400;
    updateAmbient(dt);
    return;
  }
  if (state.mode !== "play") { updateAmbient(dt); return; }
  state.elapsed += dt;
  state.clock = (state.clock + dt / 300) % 1; // a full day in five minutes
  state.weatherT -= dt;
  if (state.weatherT <= 0) {
    state.weatherT = rng.range(42, 70);
    state.weather = rng.pick(["clear", "clear", "rain", "fog", "breeze"]);
    state.weatherLabel = { clear: "Clear", rain: "Rain", fog: "Fog", breeze: "Breeze" }[state.weather];
    if (state.weather === "rain") banner("Rain over the vale", "Roads still run fast; take care in the wilds");
  }
  setWind(state.weather === "rain" ? 0.8 : state.weather === "breeze" ? 0.6 : 0.2);

  // --- movement: keyboard, or click-to-ride waypoint ---
  let mx = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  let my = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);
  if (mx || my) mouseWaypoint = null;
  else if (mouseWaypoint) {
    const d = dist(p.x, p.y, mouseWaypoint.x, mouseWaypoint.y);
    if (d < 26) mouseWaypoint = null;
    else { mx = (mouseWaypoint.x - p.x) / d; my = (mouseWaypoint.y - p.y) / d; }
  }
  const sprinting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && p.stamina > 1 && (mx || my);
  p.stamina = clamp(p.stamina + (sprinting ? -26 : 15) * dt, 0, state.maxStamina);
  p.hp = clamp(p.hp + dt * 0.7, 0, 100);
  const len = Math.hypot(mx, my) || 1;
  const base = (state.mounted ? 355 : 215) * (1 + emberTier(state.shards) * 0.03);
  const speed = base * (sprinting ? (state.mounted ? 1.45 : 1.55) : 1) *
    speedFactorAt(roads, p.x, p.y, decor.noise) *
    (state.weather === "rain" && !state.mounted ? 0.94 : 1);
  const targetVx = (mx / len) * speed * (mx || my ? 1 : 0);
  const targetVy = (my / len) * speed * (mx || my ? 1 : 0);
  const accel = state.mounted ? 3.2 : 9; // the horse has weight; feet are nimble
  p.vx = lerp(p.vx, targetVx, clamp(accel * dt, 0, 1));
  p.vy = lerp(p.vy, targetVy, clamp(accel * dt, 0, 1));
  moveActor(p, p.vx * dt, p.vy * dt);
  p.moving = Math.hypot(p.vx, p.vy) > 24;
  if (p.moving) {
    p.heading = Math.atan2(p.vy, p.vx);
    if (Math.abs(p.vx) > 18) p.facing = p.vx < 0 ? -1 : 1;
    p.walkPhase += dt * (state.mounted ? 11 : sprinting ? 13 : 9.5);
    p.stepT -= dt;
    if (p.stepT <= 0) { p.stepT = state.mounted ? 0.24 : 0.34; state.mounted ? sfx.hoof() : sfx.step(); }
    if (state.mounted && Math.random() < 0.5) {
      state.particles.push({ x: p.x - p.facing * 30, y: p.y + 12, vx: rng.range(-30, 10),
        vy: rng.range(-46, -12), life: rng.range(0.35, 0.7), color: "rgba(216,189,138,0.8)", size: rng.range(3, 7) });
    }
  }
  if (state.mounted) {
    state.horse.x = p.x; state.horse.y = p.y;
    state.horse.facing = p.facing; state.horse.moving = p.moving;
    state.horse.walkPhase = p.walkPhase;
  } else if (state.horse.called) {
    const h = state.horse, d = dist(h.x, h.y, p.x, p.y);
    if (d < 80) { h.called = false; h.moving = false; }
    else {
      h.moving = true; h.facing = p.x < h.x ? -1 : 1; h.walkPhase += dt * 11;
      moveActor(h, ((p.x - h.x) / d) * 330 * dt, ((p.y - h.y) / d) * 330 * dt);
    }
  } else state.horse.moving = false;

  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  // --- landmarks: discovery, quests, prompts ---
  state.prompt = "";
  for (const l of LANDMARKS) {
    if (dist(p.x, p.y, l.x, l.y) < 235 && !state.discovered.has(l.id)) {
      state.discovered.add(l.id); state.coins += 10;
      banner(l.name, `${l.blurb}  (+10 coins)`);
      sfx.discover(); gainXp(30);
    }
    if (dist(p.x, p.y, l.x, l.y) < 185) {
      const event = advanceQuest(state.quests, l.id);
      if (event) {
        state.dialogue = event;
        state.coins += event.reward;
        if (event.reward) gainXp(70);
        state.questTarget = questTarget(state.quests);
        event.reward ? sfx.bell() : sfx.talk();
        burst(p.x, p.y - 60, "#ffd76a", 16);
        if (state.quests.done) setTimeout(() => { if (state.mode === "play") state.mode = "won"; }, 2600);
      }
    }
  }
  // Contextual prompt: whatever E will do here, named plainly.
  if (!state.dialogue && !state.mounted) {
    const npc = state.villagers.find((n) => dist(p.x, p.y, n.x, n.y) < 95);
    const chest = state.chests.find((c) => !c.opened && dist(p.x, p.y, c.x, c.y) < 85);
    const fire = CAMPFIRES.find((f) => dist(p.x, p.y, f.x, f.y) < 85);
    const spot = FISHING_SPOTS.find((f) => dist(p.x, p.y, f.x, f.y) < 110);
    if (state.fishing) state.prompt = state.fishing.phase === "ring" ? "E — strike!" : "Wait for the ring…";
    else if (chest) state.prompt = `E — open the chest at ${chest.name}`;
    else if (fire) state.prompt = "E — rest by the fire";
    else if (spot) state.prompt = "E — cast a line";
    else if (npc) state.prompt = `E — talk with ${npc.name}`;
    else if (dist(p.x, p.y, state.horse.x, state.horse.y) < 95) state.prompt = "E — mount your horse";
  }
  for (const c of state.chests) {
    if (!c.found && dist(p.x, p.y, c.x, c.y) < 300) {
      c.found = true;
      banner(c.name, "A treasure ruin — marked on your map");
      sfx.discover();
    }
  }
  if (state.fishing) {
    const f = state.fishing;
    f.t += dt;
    if (f.phase === "wait" && f.t >= f.ringAt) { f.phase = "ring"; f.t = 0; sfx.splash(); }
    else if (f.phase === "ring" && f.t > 0.85) {
      state.fishing = null;
      banner("It slipped away", "Strike the moment the ring opens");
    }
  }

  // --- collectibles ---
  for (const s of loot.shards) {
    if (!s.taken && dist(p.x, p.y, s.x, s.y) < 52) {
      s.taken = true; state.shards++; state.coins += 20;
      const tier = emberTier(state.shards);
      banner("Ember shard found", tier > state.emberTier
        ? `${state.shards} of 24 · ember-forged! Sword and gallop quicken`
        : `${state.shards} of 24 · +20 coins`);
      state.emberTier = tier;
      sfx.pickup(); burst(s.x, s.y - 26, "#ff9d45", 18);
      gainXp(18); refreshSideQuests();
    }
  }
  for (const s of loot.herbs) {
    if (!s.taken && dist(p.x, p.y, s.x, s.y) < 48) {
      s.taken = true; state.herbs++; p.hp = clamp(p.hp + 35, 0, 100);
      banner("Moonherb gathered", `${state.herbs} carried · Q brews a tonic from two`);
      sfx.herb(); burst(s.x, s.y - 26, "#b8e6ff", 12);
      gainXp(10); refreshSideQuests();
    }
  }

  updateVillagers(dt);
  updateWolves(dt);
  updateDeer(dt);
  updateWagon(dt);
  for (const n of state.villagers) {
    const d = dist(p.x, p.y, n.x, n.y);
    n.labelAlpha = clamp((330 - d) / 140, 0, 1);
  }
  state.howlT -= dt;
  if (state.howlT <= 0) {
    state.howlT = rng.range(35, 70);
    if (nightAmount() > 0.5) sfx.howl();
  }
  updateAmbient(dt);

  // --- camera: eased follow with lookahead toward travel ---
  const lookX = clamp(p.vx * 0.42, -150, 150), lookY = clamp(p.vy * 0.42, -110, 110);
  const viewW = 1280 / state.zoom, viewH = 800 / state.zoom;
  state.cam.w = viewW; state.cam.h = viewH;
  state.cam.x = lerp(state.cam.x, clamp(p.x + lookX - viewW / 2, 0, WORLD.width - viewW), clamp(4.2 * dt, 0, 1));
  state.cam.y = lerp(state.cam.y, clamp(p.y + lookY - viewH / 2, 0, WORLD.height - viewH), clamp(4.2 * dt, 0, 1));
}

function updateVillagers(dt) {
  for (const n of state.villagers) {
    const home = landmarkById(n.home);
    if (n.wait > 0) { n.wait -= dt; n.moving = false; continue; }
    const d = dist(n.x, n.y, n.tx, n.ty);
    if (d < 18) {
      n.wait = rng.range(1.5, 5);
      n.tx = home.x + rng.range(-130, 130); n.ty = home.y + rng.range(10, 140);
      n.moving = false;
    } else {
      n.moving = true; n.facing = n.tx < n.x ? -1 : 1; n.walkPhase += dt * 8;
      moveActor(n, ((n.tx - n.x) / d) * 62 * dt, ((n.ty - n.y) / d) * 62 * dt);
    }
  }
}

function updateWolves(dt) {
  const p = state.player, night = nightAmount();
  for (const w of state.wolves) {
    w.hurtT = Math.max(0, w.hurtT - dt);
    w.biteT = Math.max(0, w.biteT - dt);
    const d = dist(w.x, w.y, p.x, p.y);
    const aggro = d < (night > 0.4 ? 340 : 250) && state.mode === "play";
    let tx, ty, speed;
    if (aggro) { tx = p.x; ty = p.y; speed = state.mounted ? 238 : 196; }
    else {
      if (w.wait > 0) { w.wait -= dt; w.moving = false; continue; }
      tx = w.tx; ty = w.ty; speed = 74;
      if (dist(w.x, w.y, tx, ty) < 24) {
        w.wait = rng.range(1, 4);
        w.tx = clamp(w.x + rng.range(-420, 420), 160, WORLD.width - 160);
        w.ty = clamp(w.y + rng.range(-320, 320), 160, WORLD.height - 160);
        w.moving = false; continue;
      }
    }
    const dd = dist(w.x, w.y, tx, ty) || 1;
    w.moving = dd > 30;
    w.facing = tx < w.x ? -1 : 1;
    w.walkPhase += dt * (aggro ? 13 : 8);
    if (dd > 44) moveActor(w, ((tx - w.x) / dd) * speed * dt, ((ty - w.y) / dd) * speed * dt);
    if (aggro && d < 62 && w.biteT <= 0) {
      w.biteT = 0.9;
      p.hp -= state.mounted ? 6 : 11;
      p.hurtT = 0.35; state.shake = 7;
      sfx.hurt(); burst(p.x, p.y - 40, "#e05545", 10);
      if (p.hp <= 0) { p.hp = 0; state.mode = "down"; }
    }
  }
}

function updateDeer(dt) {
  const p = state.player;
  for (const d of state.deer) {
    const pd = dist(d.x, d.y, p.x, p.y);
    if (pd < 230) {
      // Startled: bound away from the courier, faster than she can follow.
      const a = Math.atan2(d.y - p.y, d.x - p.x);
      d.moving = true; d.facing = Math.cos(a) < 0 ? -1 : 1;
      d.walkPhase += dt * 15;
      moveActor(d, Math.cos(a) * 300 * dt, Math.sin(a) * 300 * dt);
      continue;
    }
    if (d.wait > 0) { d.wait -= dt; d.moving = false; continue; }
    const dd = dist(d.x, d.y, d.tx, d.ty);
    if (dd < 24) {
      d.wait = rng.range(2, 6);
      d.tx = clamp(d.x + rng.range(-420, 420), 200, WORLD.width - 200);
      d.ty = clamp(d.y + rng.range(-300, 300), 200, WORLD.height - 200);
      d.moving = false;
    } else {
      d.moving = true; d.facing = d.tx < d.x ? -1 : 1; d.walkPhase += dt * 9;
      moveActor(d, ((d.tx - d.x) / dd) * 88 * dt, ((d.ty - d.y) / dd) * 88 * dt);
    }
  }
}

function updateWagon(dt) {
  const w = state.wagon;
  const road = roads[w.road];
  w.t += w.dir * dt * 0.011;
  if (w.t > 0.96) { w.t = 0.96; w.dir = -1; }
  if (w.t < 0.04) { w.t = 0.04; w.dir = 1; }
  const idx = w.t * (road.points.length - 1);
  const i = Math.floor(idx), frac = idx - i;
  const [ax, ay] = road.points[i], [bx, by] = road.points[Math.min(i + 1, road.points.length - 1)];
  const nx = ax + (bx - ax) * frac, ny = ay + (by - ay) * frac;
  w.facing = nx < w.x ? -1 : 1;
  w.x = nx; w.y = ny; w.moving = true; w.walkPhase += dt * 8;
}

function updateAmbient(dt) {
  for (const b of state.birds) {
    b.x += b.speed * dt; b.y += Math.sin(state.time * 0.7 + b.phase) * 14 * dt;
    if (b.x > WORLD.width + 80) { b.x = -80; b.y = rng.range(120, 1500); }
  }
  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 190 * dt; }
  if (state.weather === "rain") {
    for (const r of state.rain) {
      r.y += r.v * dt; r.x -= r.v * 0.22 * dt;
      if (r.y > 820) { r.y = -20; r.x = rng.range(0, 1500); }
    }
  }
  state.shake = Math.max(0, state.shake - dt * 26);
}

function render() {
  const night = nightAmount();
  const cam = state.cam;
  g.save();
  if (state.shake > 0) g.translate(rng.range(-state.shake, state.shake), rng.range(-state.shake, state.shake));
  g.scale(state.zoom, state.zoom);
  g.translate(-cam.x, -cam.y);
  // Terrain painting (pre-rendered at half scale).
  g.drawImage(terrainPainting, (cam.x - 4) / 2, (cam.y - 4) / 2, (cam.w + 8) / 2, (cam.h + 8) / 2,
    cam.x - 4, cam.y - 4, cam.w + 8, cam.h + 8);
  // Water shimmer.
  g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const wx = 60 + ((i * 173 + state.time * 34) % 300);
    const wy = cam.y + ((i * 211) % Math.max(1, cam.h));
    if (wx < cam.x + cam.w) { g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 44, wy); g.stroke(); }
  }
  // Collectibles under actors.
  for (const s of loot.herbs) if (!s.taken && inView(s.x, s.y, cam)) drawHerb(g, s, state.time);
  for (const s of loot.shards) if (!s.taken && inView(s.x, s.y, cam)) drawShard(g, s, state.time);
  // Depth-sorted living layer.
  const drawables = [];
  for (const t of decor.trees) if (inView(t.x, t.y, cam, 240)) drawables.push({ y: t.y, draw: () => drawTree(g, t, state.time) });
  for (const r of decor.rocks) if (inView(r.x, r.y, cam)) drawables.push({ y: r.y, draw: () => drawRock(g, r) });
  for (const c of decor.cacti) if (inView(c.x, c.y, cam)) drawables.push({ y: c.y, draw: () => drawCactus(g, c) });
  for (const p of decor.palms) if (inView(p.x, p.y, cam, 240)) drawables.push({ y: p.y, draw: () => drawPalm(g, p, state.time) });
  for (const l of LANDMARKS) if (inView(l.x, l.y, cam, 700)) drawables.push({ y: l.y + 40, draw: () => drawLandmark(g, l, state.time, night, state.player) });
  drawables.push({ y: 1500 + 60, draw: () => { if (inView(1180, 1500, cam, 700)) drawHouses(g, state.time, night, state.player); } });
  for (const c of state.chests) if (inView(c.x, c.y, cam, 320)) {
    drawables.push({ y: c.y - 6, draw: () => drawRuin(g, c, state.time) });
    drawables.push({ y: c.y + 8, draw: () => drawChest(g, c, state.time) });
  }
  for (const f of CAMPFIRES) if (inView(f.x, f.y, cam, 320))
    drawables.push({ y: f.y, draw: () => drawCampfire(g, f, state.time, night) });
  for (const lamp of roadLamps) if (inView(lamp.x, lamp.y, cam, 260))
    drawables.push({ y: lamp.y, draw: () => drawRoadLamp(g, lamp.x, lamp.y, state.time, night) });
  for (const s of signposts) if (inView(s.x, s.y, cam, 260))
    drawables.push({ y: s.y, draw: () => drawSignpost(g, s.x, s.y, s.names) });
  for (const d of state.deer) if (inView(d.x, d.y, cam))
    drawables.push({ y: d.y, draw: () => drawDeer(g, d, state.time) });
  if (inView(state.wagon.x, state.wagon.y, cam, 340))
    drawables.push({ y: state.wagon.y, draw: () => drawWagon(g, state.wagon, state.time) });
  // Fishing ripples: a slow ring where fish rise, a bright ring to strike.
  for (const f of FISHING_SPOTS) {
    if (!inView(f.x, f.y, cam)) continue;
    const active = state.fishing && state.fishing.x === f.x;
    const ring = active && state.fishing.phase === "ring";
    const phase = (state.time * 0.7 + f.x * 0.01) % 1;
    g.strokeStyle = ring ? "rgba(255,224,150,0.95)" : `rgba(220,245,255,${0.5 * (1 - phase)})`;
    g.lineWidth = ring ? 5 : 3;
    g.beginPath();
    g.ellipse(f.x, f.y, 14 + phase * 46, 7 + phase * 22, 0, 0, 6.29);
    g.stroke();
    if (active) {
      g.strokeStyle = "rgba(90,65,40,0.9)"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(state.player.x + 16 * state.player.facing, state.player.y - 44);
      g.quadraticCurveTo((state.player.x + f.x) / 2, Math.min(state.player.y, f.y) - 90, f.x, f.y);
      g.stroke();
    }
  }
  if (state.dialogue) for (const n of state.villagers) n.labelAlpha = 0;
  for (const n of state.villagers) if (inView(n.x, n.y, cam)) drawables.push({ y: n.y, draw: () => drawVillager(g, n, state.time) });
  for (const w of state.wolves) if (inView(w.x, w.y, cam)) drawables.push({ y: w.y, draw: () => drawWolf(g, w, state.time, night) });
  if (!state.mounted) drawables.push({ y: state.horse.y, draw: () => drawHorse(g, state.horse, state.time, null) });
  drawables.push({ y: state.player.y + 2, draw: () =>
    state.mounted ? drawHorse(g, state.horse, state.time, state.player)
                  : drawCourier(g, state.player, state.time, night) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Birds.
  g.strokeStyle = "rgba(40,50,66,0.75)"; g.lineWidth = 3;
  for (const b of state.birds) {
    if (!inView(b.x, b.y, cam)) continue;
    const flap = Math.sin(state.time * 9 + b.phase) * 7;
    g.beginPath();
    g.moveTo(b.x - 13, b.y + flap); g.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    g.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 13, b.y + flap);
    g.stroke();
  }
  // Particles.
  for (const pt of state.particles) {
    g.globalAlpha = clamp(pt.life * 1.6, 0, 1);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.size, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
  g.restore();

  drawSky(night);
  if (state.mode === "title") { hud.drawTitle(g, state); return; }
  hud.drawCompass(g, state);
  hud.drawQuestCard(g, state);
  hud.drawStats(g, state);
  hud.drawBars(g, state);
  hud.drawMinimap(g, state, roads);
  hud.drawBanner(g, state);
  hud.drawDialogue(g, state);
  hud.drawPrompt(g, state.prompt);
  drawEdgeMarker();
  hud.drawControlsHint(g, state);
  if (state.mapOpen) hud.drawFullMap(g, state, roads);
  if (state.satchelOpen) hud.drawInventory(g, state);
  if (state.mode === "pause") {
    g.fillStyle = "rgba(10,16,26,0.55)"; g.fillRect(0, 0, 1280, 800);
    g.font = "700 54px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center"; g.fillStyle = "#ffffff";
    g.fillText("Paused", 640, 390);
    g.font = "500 22px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillText("P to return to the road", 640, 436);
  }
  if (state.mode === "won") hud.drawEndScreen(g, state, true);
  if (state.mode === "down") hud.drawEndScreen(g, state, false);
}

function drawSky(night) {
  // Dawn/dusk warmth, then night with a lantern cut-out around the courier.
  const c = state.clock;
  const dusk = clamp(1 - Math.abs(c - 0.78) / 0.07, 0, 1) + clamp(1 - Math.abs(c - 0.25) / 0.06, 0, 1);
  if (dusk > 0) {
    g.fillStyle = `rgba(255,140,70,${0.16 * clamp(dusk, 0, 1)})`;
    g.fillRect(0, 0, 1280, 800);
  }
  if (night > 0.02) {
    const p = state.player;
    const sx = (p.x - state.cam.x) * state.zoom, sy = (p.y - 40 - state.cam.y) * state.zoom;
    const grad = g.createRadialGradient(sx, sy, 60, sx, sy, 560);
    grad.addColorStop(0, `rgba(12,20,44,${0.08 * night})`);
    grad.addColorStop(0.45, `rgba(12,20,44,${0.42 * night})`);
    grad.addColorStop(1, `rgba(8,14,34,${0.66 * night})`);
    g.fillStyle = grad; g.fillRect(0, 0, 1280, 800);
    // Fireflies.
    g.fillStyle = "rgba(255,230,150,0.9)";
    for (let i = 0; i < 36; i++) {
      const fx = (i * 197 + Math.sin(state.time * 0.8 + i * 2.4) * 60 + 1280) % 1280;
      const fy = (i * 149 + Math.cos(state.time * 0.6 + i) * 40 + 800) % 800;
      g.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.7 + i * 1.9)));
      g.beginPath(); g.arc(fx, fy, 2.6, 0, 6.29); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (state.weather === "rain" && state.mode !== "title") {
    g.strokeStyle = "rgba(190,220,245,0.55)"; g.lineWidth = 2; g.lineCap = "round";
    g.beginPath();
    for (const r of state.rain) { g.moveTo(r.x, r.y); g.lineTo(r.x - 7, r.y + 26); }
    g.stroke();
    g.fillStyle = "rgba(70,90,120,0.16)"; g.fillRect(0, 0, 1280, 800);
  }
  if (state.weather === "fog") {
    for (let i = 0; i < 7; i++) {
      const fx = ((i * 340 + state.time * 26) % 1700) - 220;
      const fy = 90 + i * 105;
      const grad = g.createRadialGradient(fx, fy, 20, fx, fy, 330);
      grad.addColorStop(0, "rgba(235,242,248,0.30)");
      grad.addColorStop(1, "rgba(235,242,248,0)");
      g.fillStyle = grad; g.fillRect(fx - 330, fy - 330, 660, 660);
    }
  }
  // Drifting pollen / seeds by day: every frame has motion, even standing
  // still, so the vale feels alive in play and in a still screenshot.
  if (night < 0.6 && state.mode !== "title") {
    for (let i = 0; i < 42; i++) {
      const fx = (i * 173 + state.time * (14 + (i % 5) * 4) + Math.sin(state.time * 0.9 + i * 2.1) * 26) % 1320 - 20;
      const fy = (i * 131 + Math.cos(state.time * 0.7 + i * 1.7) * 34 + 800) % 800;
      g.globalAlpha = (1 - night) * (0.18 + 0.30 * Math.abs(Math.sin(state.time * 1.3 + i * 2.7)));
      g.fillStyle = "#fff6cf";
      g.beginPath(); g.arc(fx, fy, 2.2 + (i % 3), 0, 6.29); g.fill();
    }
    g.globalAlpha = 1;
  }
  // Drifting cloud shadows by day: slow dark continents crossing the
  // vale, the cheapest cinematic light there is.
  if (night < 0.55) {
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 613 + state.time * (22 + i * 5)) % 2100) - 420;
      const cy = 90 + ((i * 271) % 620) + Math.sin(state.time * 0.12 + i) * 30;
      const grad = g.createRadialGradient(cx, cy, 40, cx, cy, 380);
      grad.addColorStop(0, `rgba(30,48,58,${0.17 * (1 - night)})`);
      grad.addColorStop(1, "rgba(30,48,58,0)");
      g.fillStyle = grad;
      g.save(); g.translate(cx, cy); g.scale(1.5, 0.72); g.translate(-cx, -cy);
      g.beginPath(); g.arc(cx, cy, 380, 0, 6.29); g.fill();
      g.restore();
    }
  }
  // Vignette.
  const vig = g.createRadialGradient(640, 400, 420, 640, 400, 860);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(10,14,22,0.30)");
  g.fillStyle = vig; g.fillRect(0, 0, 1280, 800);
}

function drawEdgeMarker() {
  const t = state.questTarget;
  if (!t || state.mode !== "play" || state.mapOpen) return;
  const sx = (t.x - state.cam.x) * state.zoom, sy = (t.y - state.cam.y) * state.zoom;
  if (sx > 60 && sx < 1220 && sy > 90 && sy < 720) {
    // On-screen beacon over the target landmark.
    const bob = Math.sin(state.time * 3.4) * 8;
    g.fillStyle = "#f26a2e"; g.strokeStyle = "#ffffff"; g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(sx, sy - 150 + bob); g.lineTo(sx + 15, sy - 124 + bob);
    g.lineTo(sx, sy - 98 + bob); g.lineTo(sx - 15, sy - 124 + bob);
    g.closePath(); g.fill(); g.stroke();
    return;
  }
  const cx = clamp(sx, 70, 1210), cy = clamp(sy, 190, 640);
  const a = Math.atan2(sy - 400, sx - 640);
  g.save(); g.translate(cx, cy); g.rotate(a);
  g.fillStyle = "#f26a2e"; g.strokeStyle = "#ffffff"; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(24, 0); g.lineTo(-12, 15); g.lineTo(-4, 0); g.lineTo(-12, -15);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  const d = Math.round(dist(state.player.x, state.player.y, t.x, t.y) / 10);
  g.font = "700 17px 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; g.textAlign = "center";
  g.fillStyle = "rgba(253,251,245,0.94)";
  g.beginPath(); g.roundRect(cx - 44, cy + 20, 88, 27, 8); g.fill();
  g.fillStyle = "#22312a"; g.fillText(`${d} paces`, cx, cy + 39);
}

// Screenshot staging: ?shot=cover|map|night|keep poses real game state
// (position, quest, sky, weather, rank, errands) so captures show the
// game as played — dawn fields, the map, the night harbor, the snow keep.
function stageShot(name) {
  state.mode = "play";
  state.elapsed = 240; // controls hint long faded, as in real play
  const p = state.player;
  const place = (x, y, heading, mounted, zoom = 1) => {
    p.x = x; p.y = y; p.heading = heading; p.facing = Math.cos(heading) < 0 ? -1 : 1;
    p.moving = true; p.walkPhase = 2.2; p.vx = Math.cos(heading) * 200; p.vy = Math.sin(heading) * 200;
    state.mounted = mounted; state.zoom = zoom;
    state.horse.x = x; state.horse.y = y; state.horse.facing = p.facing;
    state.horse.moving = mounted; state.horse.walkPhase = 2.2;
    const vw = 1280 / zoom, vh = 800 / zoom;
    state.cam.w = vw; state.cam.h = vh;
    state.cam.x = clamp(x - vw / 2, 0, WORLD.width - vw);
    state.cam.y = clamp(y - vh / 2, 0, WORLD.height - vh);
  };
  const dress = (xp) => {
    state.xp = xp;
    const rank = rankFor(xp);
    state.rankTitle = rank.title; state.nextXp = rank.nextXp;
    state.maxStamina = 100 + (rank.level - 1) * 18;
    p.stamina = state.maxStamina;
    state.emberTier = emberTier(state.shards);
    refreshSideQuests();
  };
  if (name === "cover") {
    // Golden dawn on the windmill road: fields, village, mill, caravan
    // country — the whole promise of the vale in one frame.
    state.quests.index = 1; state.quests.stage = "deliver";
    state.coins = 148; state.shards = 5; state.herbs = 2; state.gems = 1;
    state.sideQuests["herb-bundle"] = "active";
    state.discovered = new Set(["pinewatch", "windmill", "harbor"]);
    state.clock = 0.262; state.weather = "breeze"; state.weatherLabel = "Breeze";
    const rp = roads[0].points[11];
    place(rp[0], rp[1], Math.atan2(980 - rp[1], 1620 - rp[0]), true, 0.82);
    state.wagon.x = 1880; state.wagon.y = 1610; state.wagon.facing = 1;
    banner("Windmill Hill", "Old Bram's mill grinds for three villages");
    dress(210);
  } else if (name === "map") {
    state.quests.index = 3; state.quests.stage = "deliver";
    state.coins = 296; state.shards = 11; state.herbs = 5; state.gems = 2;
    state.sideQuests["shard-hunt"] = "active";
    state.discovered = new Set(["pinewatch", "windmill", "harbor", "lighthouse", "ford", "shrine"]);
    state.chests[0].found = true; state.chests[0].opened = true;
    state.chests[2].found = true;
    state.clock = 0.46;
    place(1980, 1420, 0.4, true);
    state.mapOpen = true;
    dress(380);
  } else if (name === "night") {
    state.quests.index = 2; state.quests.stage = "deliver";
    state.coins = 212; state.shards = 8; state.herbs = 3; state.gems = 1;
    state.sideQuests["fish-supper"] = "active"; state.fish = 1;
    state.discovered = new Set(["pinewatch", "windmill", "harbor", "lighthouse"]);
    state.clock = 0.92; state.weather = "clear"; state.weatherLabel = "Clear";
    place(540, 1990, -1.35, false);
    state.horse.x = 520; state.horse.y = 1960; state.horse.facing = -1;
    state.dialogue = { speaker: "Harbor-master Sella",
      text: "Gullspire Light burns low. Haul this oil up the coast road before the ships lose the shore.",
      reward: 0 };
    dress(260);
  } else if (name === "keep" || name === "shrine") {
    // Dusk at Frostpeak Keep: snow, banners, deer at the pine edge and
    // wolves below — the far end of the courier's road.
    state.quests.index = 4; state.quests.stage = "deliver";
    state.coins = 421; state.shards = 16; state.herbs = 7; state.gems = 3;
    state.sideQuests["wolf-bounty"] = "active"; state.wolvesBested = 2;
    state.discovered = new Set(["pinewatch", "windmill", "harbor", "lighthouse", "ford", "shrine", "castle"]);
    state.clock = 0.755; state.weather = "clear"; state.weatherLabel = "Clear";
    place(2820, 760, -0.55, true, 0.9);
    state.deer[0].x = 2620; state.deer[0].y = 900; state.deer[0].facing = 1;
    state.deer[1].x = 2720; state.deer[1].y = 960; state.deer[1].facing = 1;
    state.wolves[0].x = 2980; state.wolves[0].y = 920; state.wolves[0].facing = -1;
    banner("Frostpeak Keep", "The warden's keep above the snowline");
    dress(620);
  }
  for (const n of state.villagers) {
    n.labelAlpha = clamp((330 - dist(p.x, p.y, n.x, n.y)) / 140, 0, 1);
  }
  state.questTarget = questTarget(state.quests);
  state.bannerT = 3.4;
  // Freeze the pose: render a few frames of ambience, no travel.
  state.frozen = true;
}
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (state.frozen) { state.time += dt; updateAmbient(dt); }
  else update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the logic tests and curious couriers in the console.
window.EmberVale = { state: () => state, roads, decor, loot, biomeAt: (x, y) => biomeAt(x, y, decor.noise) };
