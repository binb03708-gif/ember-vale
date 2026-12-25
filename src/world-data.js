// Ember Vale's geography as data: one hand-placed vale, seeded decoration.
// Landmarks are the navigation skeleton — every road, quest and sightline
// points at one of them, so the world reads at a glance and rewards crossing it.

export const WORLD = { width: 3600, height: 2600, name: "Ember Vale" };

export const LANDMARKS = [
  { id: "pinewatch", name: "Pinewatch Village", x: 1180, y: 1500, kind: "village",
    blurb: "Home. The courier post, the stable and Marta's bakery." },
  { id: "windmill", name: "Windmill Hill", x: 1620, y: 980, kind: "windmill",
    blurb: "Old Bram's mill grinds for three villages." },
  { id: "harbor", name: "Emberport Harbor", x: 430, y: 2050, kind: "harbor",
    blurb: "Fishing boats, gulls and the tide-bell." },
  { id: "lighthouse", name: "Gullspire Light", x: 300, y: 1180, kind: "lighthouse",
    blurb: "Its beam sweeps the western sea all night." },
  { id: "shrine", name: "Sun Shrine", x: 2380, y: 1620, kind: "shrine",
    blurb: "A ring of standing stones older than the vale's name." },
  { id: "castle", name: "Frostpeak Keep", x: 3050, y: 520, kind: "castle",
    blurb: "The warden's keep above the snowline." },
  { id: "oasis", name: "Amber Oasis", x: 2980, y: 2120, kind: "oasis",
    blurb: "Palms and sweet water in the Amber Dunes." },
  { id: "ford", name: "Miller's Ford", x: 1980, y: 1290, kind: "bridge",
    blurb: "The stone bridge where the road crosses the Serein." },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads connect the landmarks; riding them is faster than rough country,
// so choosing a route is a real decision, not decoration.
export const ROADS = [
  ["pinewatch", "windmill"], ["pinewatch", "harbor"], ["pinewatch", "ford"],
  ["ford", "shrine"], ["ford", "castle"], ["shrine", "oasis"],
  ["harbor", "lighthouse"], ["windmill", "castle"], ["pinewatch", "shrine"],
];

// The Serein river runs north-east to the lake; the ford bridge crosses it.
export const RIVER = [
  [2150, -60], [2080, 420], [1980, 900], [1980, 1290], [1880, 1720], [1760, 2140], [1700, 2660],
];
export const LAKE = { x: 760, y: 760, rx: 430, ry: 300 };
export const SEA_EDGE = 250; // open water west of this line, beach just east of it

export const HOUSES = [
  // Pinewatch Village
  { x: 1080, y: 1420, w: 92, h: 70, roof: "#a34a3a", label: "Courier Post" },
  { x: 1250, y: 1400, w: 84, h: 64, roof: "#7a4a8c", label: "Bakery" },
  { x: 1100, y: 1600, w: 96, h: 66, roof: "#3f6d8e", label: "Stable" },
  { x: 1280, y: 1580, w: 78, h: 60, roof: "#b07a2e", label: "" },
  { x: 1180, y: 1330, w: 70, h: 56, roof: "#5d7a3a", label: "" },
  // Emberport Harbor
  { x: 470, y: 1960, w: 88, h: 64, roof: "#31556e", label: "Fish Market" },
  { x: 560, y: 2100, w: 76, h: 58, roof: "#8c4a3a", label: "" },
  { x: 400, y: 2160, w: 72, h: 56, roof: "#6d5a2e", label: "Tide-bell" },
  // Amber Oasis camp
  { x: 2920, y: 2030, w: 74, h: 56, roof: "#c96f3a", label: "Caravanserai" },
  { x: 3060, y: 2200, w: 66, h: 52, roof: "#a34a6d", label: "" },
];

export const START = { x: 1180, y: 1500 };
export const STABLE = { x: 1150, y: 1660 };
