// The courier chain: six deliveries that walk the player across the whole
// vale, each leg teaching a new region, road and landmark. Pure state logic.

import { landmarkById } from "./world-data.js";

export const QUESTS = [
  { id: "flour", from: "pinewatch", to: "windmill", giver: "Marta the baker",
    item: "a sack of Marta's rye flour", reward: 40,
    ask: "Bram's millstones are idle without flour. Take this sack up Windmill Hill, courier — the road north is kind.",
    thanks: "Flour at last! The whole vale eats because you walked, courier." },
  { id: "letter", from: "windmill", to: "harbor", giver: "Old Bram",
    item: "Bram's letter to the harbor-master", reward: 55,
    ask: "Carry this letter down to Emberport. Mind the wolves in the pines — and take a horse from the stable if your legs complain.",
    thanks: "Bram's handwriting! He still owes me a cask. Here, for your trouble." },
  { id: "lamp-oil", from: "harbor", to: "lighthouse", giver: "Harbor-master Sella",
    item: "a can of lamp oil", reward: 60,
    ask: "Gullspire Light burns low. Haul this oil up the coast road before dark, and the ships will thank you.",
    thanks: "Oil! Tonight the beam sweeps bright because of you." },
  { id: "chart", from: "lighthouse", to: "shrine", giver: "Keeper Wren",
    item: "a star-chart for the Sun Shrine", reward: 85,
    ask: "The shrine-keepers read the sky. Cross Miller's Ford and carry this chart east — the standing stones are unmissable.",
    thanks: "The chart aligns with the stones. The vale is in order, courier." },
  { id: "dispatch", from: "shrine", to: "castle", giver: "Shrine-keeper Ivo",
    item: "a sealed dispatch for Frostpeak Keep", reward: 110,
    ask: "North into the snow, courier. The warden waits for this dispatch. Dress warm in your heart, if nowhere else.",
    thanks: "Sealed and dry, through snow and wolf country. The warden commends you." },
  { id: "amber", from: "castle", to: "oasis", giver: "Warden Hale",
    item: "the warden's amber seal for the caravan", reward: 140,
    ask: "Last road: south past the shrine into the Amber Dunes. Give my seal to the caravan at the oasis, and the vale is yours.",
    thanks: "The warden's own seal! Every road in Ember Vale knows your name now, courier." },
];

export function newQuestState() {
  return { index: 0, stage: "to-giver", done: false, earned: 0, log: [] };
}

export function currentQuest(state) {
  return state.done ? null : QUESTS[state.index];
}

export function questTarget(state) {
  const q = currentQuest(state);
  if (!q) return null;
  return landmarkById(state.stage === "to-giver" ? q.from : q.to);
}

export function questText(state) {
  const q = currentQuest(state);
  if (!q) return "Every road walked. Ember Vale is yours to roam.";
  const target = questTarget(state);
  return state.stage === "to-giver"
    ? `Speak with ${q.giver} — ${target.name}`
    : `Deliver ${q.item} — ${target.name}`;
}

// Advance the chain when the player reaches the right landmark.
// Returns a dialogue event ({speaker, text, reward}) or null.
export function advanceQuest(state, landmarkId) {
  const q = currentQuest(state);
  if (!q) return null;
  if (state.stage === "to-giver" && landmarkId === q.from) {
    state.stage = "deliver";
    return { speaker: q.giver, text: q.ask, reward: 0, pickedUp: q.item };
  }
  if (state.stage === "deliver" && landmarkId === q.to) {
    state.earned += q.reward;
    state.log.push(q.id);
    const event = { speaker: `At ${landmarkById(q.to).name}`, text: q.thanks, reward: q.reward, delivered: q.item };
    state.index += 1;
    state.stage = "to-giver";
    if (state.index >= QUESTS.length) state.done = true;
    return event;
  }
  return null;
}
