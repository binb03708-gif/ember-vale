// Second-layer systems that make the vale a place, not a route: side
// errands from named villagers, treasure ruins, campfires, fishing spots,
// herb tonics, ember-forged upgrades and a courier rank that grows with
// everything you do. Pure data + logic; main.js owns the living state.

export const SIDE_QUESTS = [
  { id: "herb-bundle", giver: "Herbalist June", need: "herbs", count: 3, reward: 70,
    title: "A bundle of moonherbs",
    ask: "Three moonherbs, courier, and my poultices will keep the whole village walking. They glow pale blue off the roads.",
    thanks: "Still cool from the shade. You have a gatherer's eye." },
  { id: "wolf-bounty", giver: "Warden Hale", need: "wolves", count: 3, reward: 110,
    title: "Thin the wolf packs",
    ask: "The packs grow bold after dark. Best three wolves and the keep pays the bounty, no questions asked.",
    thanks: "Three fewer shadows on the road. The vale sleeps easier." },
  { id: "shard-hunt", giver: "Shrine-keeper Ivo", need: "shards", count: 6, reward: 130,
    title: "Embers for the shrine",
    ask: "Six ember shards for the shrine fire, courier. They sing faintly where the old roads used to run.",
    thanks: "The fire stands taller tonight. The stones remember you." },
  { id: "fish-supper", giver: "Fisher Tam", need: "fish", count: 2, reward: 60,
    title: "Two fish for supper",
    ask: "Cast at a rippling spot — lake, river or shore — and bring me two fish. Press E when the ripple rings.",
    thanks: "Fat ones! Supper at the harbor is on me, courier." },
];

export function newSideQuestState() {
  return Object.fromEntries(SIDE_QUESTS.map((q) => [q.id, "open"])); // open|active|done
}

// Progress reads the same counters the HUD shows, so a side errand can
// never disagree with the world.
export function sideQuestProgress(quest, counters) {
  return Math.min(counters[quest.need] || 0, quest.count);
}
export function sideQuestReady(quest, counters) {
  return sideQuestProgress(quest, counters) >= quest.count;
}

// Treasure ruins: broken towers and barrows off the roads, each with a
// chest. Exploring pays in coin, gems and the occasional tonic.
export const RUINS = [
  { id: "barrow", name: "The Hollow Barrow", x: 960, y: 420, coins: 90, gems: 1 },
  { id: "watchtower", name: "Broken Watchtower", x: 2620, y: 760, coins: 120, gems: 1 },
  { id: "sunken-steps", name: "Sunken Steps", x: 1460, y: 2280, coins: 80, gems: 2 },
  { id: "dune-tomb", name: "Dune Tomb", x: 3260, y: 1860, coins: 150, gems: 2 },
  { id: "pine-circle", name: "Pine Circle", x: 1850, y: 560, coins: 100, gems: 1 },
];

// Campfires: rest to heal and let the sky turn to the next dawn or dusk.
export const CAMPFIRES = [
  { x: 1320, y: 1180 }, { x: 700, y: 1720 }, { x: 2180, y: 1420 },
  { x: 2720, y: 1080 }, { x: 2620, y: 1960 },
];

// Fishing spots ripple where fish rise; E casts, E again on the ring lands it.
export const FISHING_SPOTS = [
  { x: 1150, y: 860 }, { x: 420, y: 1500 }, { x: 360, y: 1760 },
  { x: 1750, y: 1900 }, { x: 1900, y: 760 },
];

// Villager small-talk: two lines each, rotating, so E near a person always
// answers — and hints at a system worth trying.
export const TALK = {
  "Marta the baker": [
    "Rye, barley, and a little honey if the bees were kind. Roads permitting, we eat well.",
    "June pays good coin for moonherbs. Pale blue, off the road, mind the wolves."],
  "Stablehand Pip": [
    "Your horse knows every road by smell. Whistle with H and she'll come trotting.",
    "Gallop on the road, walk the rough country. Hooves last longer that way."],
  "Old Bram": [
    "Windmill's turned forty years. Rain, fog, dawn — she doesn't care, and neither do I.",
    "There's an old barrow north of the lake. Treasure, they say. Wolves, I say."],
  "Harbor-master Sella": [
    "Tide-bell rings, boats come home. That's the whole of my religion, courier.",
    "Tam will pay for fish. Cast where the water ripples and strike on the ring."],
  "Keeper Wren": [
    "One beam, all night, every night. Ships you will never see owe you their shore.",
    "The star-chart road east is long. Rest at a campfire and let the sky turn."],
  "Shrine-keeper Ivo": [
    "Ember shards gather where the old roads ran. Six of them make a sword sing.",
    "Stand in the ring at dusk. The stones hum. Or that's my knees."],
  "Warden Hale": [
    "Snow, wolves and a long road south. The keep asks much and pays honestly.",
    "Deer run the pine edge at dawn. Harmless, beautiful, and faster than you."],
  "Caravan-master Noor": [
    "Amber, salt and stories — the caravan trades in all three, in that order.",
    "Dunes slow a horse to a walk. The shrine road is worth the detour."],
  "Fisher Tam": [
    "Fish rise where the water rings. Cast, wait for the ring, strike. Simple as soup.",
    "Two fish and supper's on me. That's a standing offer, courier."],
  "Herbalist June": [
    "Two moonherbs steeped make a tonic. Press Q to brew and drink in one go.",
    "Herbs heal, tonics heal faster. Wolves do not wait for either."],
};

// Courier rank: XP from deliveries, discoveries, chests, bounties and fish.
// Each rank steadies the legs (stamina) and lengthens the gallop.
export const RANKS = [
  { xp: 0, title: "Road Runner" }, { xp: 120, title: "Vale Courier" },
  { xp: 300, title: "Road Warden" }, { xp: 550, title: "Ember Rider" },
  { xp: 900, title: "Legend of the Vale" },
];
export function rankFor(xp) {
  let rank = RANKS[0], level = 1;
  for (const r of RANKS) if (xp >= r.xp) { rank = r; level = RANKS.indexOf(r) + 1; }
  const next = RANKS[level] || null;
  return { ...rank, level, nextXp: next ? next.xp : null };
}

// Ember-forging: every six shards collected permanently sharpens the sword
// and quickens the gallop. Shards are never spent — the vale remembers.
export function emberTier(shards) {
  return Math.min(4, Math.floor(shards / 6));
}
export function swordDamage(shards) {
  return 34 + emberTier(shards) * 12;
}

// Tonic: two moonherbs brewed with Q restore most of your health at once.
export const TONIC = { herbs: 2, heal: 65 };
export function canBrew(herbs) {
  return herbs >= TONIC.herbs;
}
