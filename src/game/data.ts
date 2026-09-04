import type {
  ArchetypeId,
  CartDrink,
  CartHand,
  Club,
  CountryClub,
  FanGig,
  Golfer,
  ShopItem,
  Sponsor,
  Stats,
  TourEvent,
} from "./types";

export const STAT_LABELS: Record<keyof Stats, string> = {
  drive: "Drive",
  iron: "Iron",
  wedge: "Wedge",
  putt: "Putt",
  focus: "Focus",
  clutch: "Clutch",
  stamina: "Stamina",
};

export const CLUBS: Club[] = [
  { id: "dr", name: "Driver", short: "Dr", loft: 10.5, carry: 278, roll: 0.22, meter: 1.18 },
  { id: "3w", name: "3 Wood", short: "3W", loft: 15, carry: 236, roll: 0.18, meter: 1.1 },
  { id: "5i", name: "5 Iron", short: "5i", loft: 27, carry: 188, roll: 0.12, meter: 1.02 },
  { id: "7i", name: "7 Iron", short: "7i", loft: 34, carry: 162, roll: 0.1, meter: 0.96 },
  { id: "9i", name: "9 Iron", short: "9i", loft: 41, carry: 136, roll: 0.08, meter: 0.9 },
  { id: "pw", name: "Pitching Wedge", short: "PW", loft: 46, carry: 114, roll: 0.06, meter: 0.84 },
  { id: "sw", name: "Sand Wedge", short: "SW", loft: 56, carry: 84, roll: 0.04, meter: 0.78 },
  { id: "pt", name: "Putter", short: "Pt", loft: 3, carry: 0, roll: 1, meter: 0.52, putter: true },
];

export const ARCHETYPES: Record<
  ArchetypeId,
  { label: string; blurb: string; stats: Stats }
> = {
  bomber: {
    label: "Bomber",
    blurb: "Kills it off the tee. The rest is a conversation.",
    stats: { drive: 76, iron: 58, wedge: 54, putt: 57, focus: 54, clutch: 60, stamina: 70 },
  },
  technician: {
    label: "Technician",
    blurb: "Irons on a string. Builds cards the hard way.",
    stats: { drive: 58, iron: 76, wedge: 64, putt: 60, focus: 68, clutch: 58, stamina: 62 },
  },
  magician: {
    label: "Magician",
    blurb: "Wedges and touch. Gets up and down from anywhere.",
    stats: { drive: 56, iron: 62, wedge: 78, putt: 70, focus: 64, clutch: 62, stamina: 58 },
  },
  ice: {
    label: "Ice",
    blurb: "Nothing gets in. Putts drop on Sunday.",
    stats: { drive: 60, iron: 62, wedge: 60, putt: 78, focus: 74, clutch: 76, stamina: 56 },
  },
};

export const RIVALS: Golfer[] = [
  { id: "cade", name: "Cade Harlan", short: "Harlan", country: "USA", color: "#7a2e2e", personality: "loud", stats: { drive: 88, iron: 70, wedge: 62, putt: 68, focus: 60, clutch: 72, stamina: 80 } },
  { id: "mina", name: "Mina Voss", short: "Voss", country: "SWE", color: "#2e4a7a", personality: "ice", stats: { drive: 70, iron: 74, wedge: 78, putt: 90, focus: 88, clutch: 86, stamina: 70 } },
  { id: "jp", name: "J.P. Rhee", short: "Rhee", country: "KOR", color: "#2e6a4a", personality: "quiet", stats: { drive: 72, iron: 90, wedge: 80, putt: 74, focus: 84, clutch: 70, stamina: 74 } },
  { id: "walt", name: "Walt Kern", short: "Kern", country: "USA", color: "#6a5a2e", personality: "veteran", stats: { drive: 64, iron: 78, wedge: 82, putt: 80, focus: 76, clutch: 84, stamina: 60 } },
  { id: "sable", name: "Sable Quinn", short: "Quinn", country: "IRL", color: "#4a2e6a", personality: "flash", stats: { drive: 68, iron: 72, wedge: 90, putt: 76, focus: 70, clutch: 74, stamina: 66 } },
  { id: "rio", name: "Rio Pacheco", short: "Pacheco", country: "MEX", color: "#7a4a2e", personality: "kid", stats: { drive: 86, iron: 66, wedge: 64, putt: 62, focus: 58, clutch: 64, stamina: 84 } },
  { id: "helen", name: "Helen Cho", short: "Cho", country: "CAN", color: "#2e6a6a", personality: "clutch", stats: { drive: 74, iron: 76, wedge: 74, putt: 82, focus: 80, clutch: 90, stamina: 72 } },
  { id: "anders", name: "Anders Holm", short: "Holm", country: "DEN", color: "#3a5a6a", personality: "links", stats: { drive: 70, iron: 80, wedge: 84, putt: 72, focus: 78, clutch: 70, stamina: 76 } },
  { id: "tess", name: "Tess Okonkwo", short: "Okonkwo", country: "NGA", color: "#2e3a2a", personality: "all", stats: { drive: 80, iron: 80, wedge: 78, putt: 78, focus: 76, clutch: 80, stamina: 82 } },
  { id: "vic", name: "Vic Lang", short: "Lang", country: "AUS", color: "#5a2e2e", personality: "villain", stats: { drive: 82, iron: 74, wedge: 70, putt: 70, focus: 64, clutch: 76, stamina: 78 } },
  { id: "yuki", name: "Yuki Sato", short: "Sato", country: "JPN", color: "#3a3a6a", personality: "iron", stats: { drive: 66, iron: 88, wedge: 82, putt: 76, focus: 86, clutch: 72, stamina: 70 } },
];

export const EVENTS: TourEvent[] = [
  { id: "pine1", week: 1, name: "Pine Hollow Invitational", venue: "Pine Hollow", theme: "parkland", purse: 1_200_000, major: false, energy: 22 },
  { id: "mesa1", week: 2, name: "Red Mesa Classic", venue: "Red Mesa", theme: "desert", purse: 1_100_000, major: false, energy: 24 },
  { id: "cape1", week: 3, name: "Cape Dunes Open", venue: "Cape Dunes", theme: "links", purse: 1_350_000, major: false, energy: 26 },
  { id: "black", week: 4, name: "Blackthorn Championship", venue: "Blackthorn", theme: "parkland", purse: 2_400_000, major: true, energy: 32 },
  { id: "harbor", week: 5, name: "Harbor Light", venue: "Harbor Light", theme: "links", purse: 1_250_000, major: false, energy: 24 },
  { id: "ironw", week: 6, name: "Ironwood Open", venue: "Ironwood", theme: "parkland", purse: 1_150_000, major: false, energy: 22 },
  { id: "sky", week: 7, name: "Painted Sky", venue: "Painted Sky", theme: "desert", purse: 1_300_000, major: false, energy: 26 },
  { id: "south", week: 8, name: "Southern Trust", venue: "Southern Trust", theme: "parkland", purse: 2_200_000, major: true, energy: 32 },
  { id: "breeze", week: 9, name: "Breeze Bay", venue: "Breeze Bay", theme: "links", purse: 1_400_000, major: false, energy: 26 },
  { id: "oak", week: 10, name: "Oak Ridge", venue: "Oak Ridge", theme: "parkland", purse: 1_200_000, major: false, energy: 22 },
  { id: "cinder", week: 11, name: "Cinder Hills", venue: "Cinder Hills", theme: "desert", purse: 1_350_000, major: false, energy: 26 },
  { id: "bowl", week: 12, name: "The Fairway Bowl", venue: "The Bowl", theme: "parkland", purse: 3_000_000, major: true, energy: 36 },
];

export const SHOP: ShopItem[] = [
  { id: "starter-dr", slot: "driverId", name: "Stock Driver", blurb: "What they handed you at Q-school.", cost: 0, bonuses: {} },
  { id: "tour-dr", slot: "driverId", name: "Apex Tour Driver", blurb: "+6 Drive. A little less forgiving.", cost: 120_000, bonuses: { drive: 6, focus: -2 } },
  { id: "forged-ir", slot: "ironsId", name: "Forged Players Irons", blurb: "+6 Iron. Tight windows.", cost: 95_000, bonuses: { iron: 6 } },
  { id: "cavity-ir", slot: "ironsId", name: "Cavity Backs", blurb: "+3 Iron, +3 Focus. Easy to find.", cost: 55_000, bonuses: { iron: 3, focus: 3 } },
  { id: "mallet-pt", slot: "putterId", name: "Mallet One", blurb: "+7 Putt. Rolls true.", cost: 70_000, bonuses: { putt: 7 } },
  { id: "blade-pt", slot: "putterId", name: "Tour Blade", blurb: "+4 Putt, +3 Clutch. For the brave.", cost: 80_000, bonuses: { putt: 4, clutch: 3 } },
  { id: "pro-ball", slot: "ballId", name: "Pro Urethane", blurb: "+3 Wedge, +2 Focus. Soft cover.", cost: 28_000, bonuses: { wedge: 3, focus: 2 } },
  { id: "caddie-rookie", slot: "caddieId", name: "Rookie Caddie", blurb: "Reads a book. Sometimes the right one.", cost: 0, bonuses: {} },
  { id: "caddie-tour", slot: "caddieId", name: "Tour Caddie", blurb: "+4 Focus. Better numbers, fewer guesses.", cost: 180_000, bonuses: { focus: 4 } },
];

export const SPONSORS: Sponsor[] = [
  { id: "cola", name: "Birdie Cola", weekly: 8_000, task: "Card at least one birdie this week", kind: "birdie", minFans: 0, minRank: 200, tone: "bad", mark: "COLA" },
  { id: "fair", name: "Fairway Financial", weekly: 10_000, task: "Hit 6 fairways in a round", kind: "fairway", minFans: 0, minRank: 200, tone: "water", mark: "FF" },
  { id: "apex", name: "Apex Golf", weekly: 14_000, task: "Finish top 8", kind: "top10", minFans: 14, minRank: 130, tone: "good", mark: "APEX" },
  { id: "north", name: "Northstar Watches", weekly: 18_000, task: "Finish under par", kind: "under", minFans: 22, minRank: 100, tone: "cream", mark: "NS" },
  { id: "mesa", name: "Red Mesa Outfitters", weekly: 16_000, task: "Hit 6 fairways in a round", kind: "fairway", minFans: 18, minRank: 120, tone: "sand", mark: "MESA" },
  { id: "harbor", name: "Harbor Light Resorts", weekly: 20_000, task: "Card at least one birdie this week", kind: "birdie", minFans: 30, minRank: 80, tone: "water", mark: "HBR" },
  { id: "iron", name: "Ironwood Motors", weekly: 26_000, task: "Finish top 8", kind: "top10", minFans: 48, minRank: 50, tone: "bad", mark: "IRN" },
  { id: "south", name: "Southern Trust", weekly: 32_000, task: "Finish under par", kind: "under", minFans: 55, minRank: 40, tone: "sand", mark: "ST" },
  { id: "capeair", name: "Cape Air", weekly: 38_000, task: "Win the event", kind: "win", minFans: 90, minRank: 28, tone: "moss", mark: "AIR" },
  { id: "bowlsp", name: "Bowl Reserve", weekly: 52_000, task: "Win the event", kind: "win", minFans: 130, minRank: 16, tone: "cream", mark: "BOWL" },
];

export const COUNTRY_CLUBS: CountryClub[] = [
  {
    id: "muni",
    name: "Riverside Municipal",
    short: "The Muni",
    city: "Riverside",
    theme: "parkland",
    join: 0,
    dues: 0,
    minRank: 200,
    minFans: 0,
    blurb: "Dawn tee times. Coffee in a paper cup. Nobody asks for autographs.",
    perk: "It's a place to park the car.",
    restBonus: 0,
    trainDiscount: 0,
    fanWeekly: 0,
    appearance: 0,
    photo: "/game/clubs/muni.jpg",
  },
  {
    id: "pine",
    name: "Pine Hollow Golf Club",
    short: "Pine Hollow",
    city: "Pine Hollow",
    theme: "parkland",
    join: 42_000,
    dues: 2_400,
    minRank: 148,
    minFans: 8,
    blurb: "Where the tour actually practices. Bentgrass that behaves.",
    perk: "20% off training. A little rest in the locker room.",
    restBonus: 8,
    trainDiscount: 0.2,
    fanWeekly: 1,
    appearance: 2_000,
    photo: "/game/clubs/pine.jpg",
  },
  {
    id: "cape",
    name: "Cape Dunes",
    short: "Cape Dunes",
    city: "Cape Dunes",
    theme: "links",
    join: 68_000,
    dues: 3_200,
    minRank: 90,
    minFans: 22,
    blurb: "Wind, gorse, members who still walk. The bar faces the ocean.",
    perk: "Home-turf focus on links weeks. Better rest.",
    restBonus: 10,
    trainDiscount: 0.15,
    fanWeekly: 2,
    appearance: 4_000,
    photo: "/game/clubs/cape.jpg",
  },
  {
    id: "mesa",
    name: "Painted Sky Ranch",
    short: "Painted Sky",
    city: "Red Mesa",
    theme: "desert",
    join: 55_000,
    dues: 2_800,
    minRank: 110,
    minFans: 16,
    blurb: "Desert light. A gym that actually works. Tequila after, if you ask.",
    perk: "Big rest bonus. Desert weeks feel like home.",
    restBonus: 16,
    trainDiscount: 0.1,
    fanWeekly: 2,
    appearance: 3_000,
    photo: "/game/clubs/mesa.jpg",
  },
  {
    id: "black",
    name: "Blackthorn",
    short: "Blackthorn",
    city: "Blackthorn",
    theme: "parkland",
    join: 160_000,
    dues: 6_200,
    minRank: 42,
    minFans: 55,
    blurb: "They still vote. The locker room has oil portraits.",
    perk: "Serious training discount. Appearance money. The gallery notices.",
    restBonus: 12,
    trainDiscount: 0.3,
    fanWeekly: 4,
    appearance: 10_000,
    photo: "/game/clubs/black.jpg",
  },
  {
    id: "bowl",
    name: "The Bowl Club",
    short: "The Bowl",
    city: "The Bowl",
    theme: "parkland",
    join: 280_000,
    dues: 9_000,
    minRank: 18,
    minFans: 110,
    blurb: "You don't apply. They call. Flags on the terrace at dusk.",
    perk: "The house. Best rest, best ink, appearance fees that matter.",
    restBonus: 18,
    trainDiscount: 0.4,
    fanWeekly: 6,
    appearance: 22_000,
    photo: "/game/clubs/bowl.jpg",
  },
];

export const CART_CREW: CartHand[] = [
  {
    id: "tess",
    name: "Tess Marlow",
    short: "Tess",
    theme: "parkland",
    line: "Don't duck-hook it into my cooler.",
    serve: "That's the one. Now hit a fairway.",
    wave: "Your funeral. There's water left.",
    photo: "/game/cart/tess.jpg",
  },
  {
    id: "june",
    name: "June Hale",
    short: "June",
    theme: "desert",
    line: "You look like you need the cold one.",
    serve: "Drink it before the ninth gets ideas.",
    wave: "Proud and thirsty. Fine.",
    photo: "/game/cart/june.jpg",
  },
  {
    id: "kit",
    name: "Kit Brennan",
    short: "Kit",
    theme: "links",
    line: "Sign the chit. The gallery's watching.",
    serve: "Don't make me come back.",
    wave: "Suit yourself.",
    photo: "/game/cart/kit.jpg",
  },
  {
    id: "wes",
    name: "Wes Calder",
    short: "Wes",
    theme: "parkland",
    line: "I stock what the members drink. You're close.",
    serve: "Keep the receipt. The house notices.",
    wave: "Walking past money. Bold.",
    photo: "/game/cart/wes.jpg",
  },
  {
    id: "dana",
    name: "Dana Cho",
    short: "Dana",
    theme: "links",
    line: "Caddie said you're leaking a fade. Drink anyway.",
    serve: "That's for the nerves. Not a swing thought.",
    wave: "Stay stubborn.",
    photo: "/game/cart/dana.jpg",
  },
];

export const CART_DRINKS: CartDrink[] = [
  { id: "water", name: "Water", blurb: "Stay sharp.", cost: 0, energy: 4 },
  { id: "tea", name: "Sweet tea", blurb: "Cold. Honest.", cost: 16, energy: 8 },
  { id: "wrap", name: "Turkey wrap", blurb: "You forgot to eat. Again.", cost: 24, energy: 11 },
  { id: "teeth", name: "Something with teeth", blurb: "Takes the edge off the 14th.", cost: 38, energy: 15 },
];

export const FAN_GIGS: FanGig[] = [
  { id: "clinic", name: "Junior clinic", blurb: "Range full of kids. You keep the seven-iron.", cost: 8_000, energy: 16, fans: 9, money: 0 },
  { id: "media", name: "Presser", blurb: "A folding table and three cameras. Don't be clever.", cost: 5_000, energy: 8, fans: 6, money: 0 },
  { id: "proam", name: "Member-guest", blurb: "Play with a member who talks too much. Check clears.", cost: 0, energy: 18, fans: 7, money: 14_000, needClub: true },
  { id: "charity", name: "Charity nine", blurb: "You pay. They clap. The wire notices.", cost: 22_000, energy: 12, fans: 16, money: 0 },
];

export const TRAIN_OPTIONS: {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  energy: number;
  stat: keyof Stats;
}[] = [
  { id: "range", name: "Range session", blurb: "Bucket after bucket. Groove the long clubs.", cost: 12_000, energy: 14, stat: "drive" },
  { id: "irons", name: "Iron ladder", blurb: "Flags. Distances. Repeat.", cost: 12_000, energy: 14, stat: "iron" },
  { id: "short", name: "Short-game lab", blurb: "Bunkers, chips, 30-yard checkers.", cost: 14_000, energy: 12, stat: "wedge" },
  { id: "green", name: "Putting clock", blurb: "Three-footers until they rattle.", cost: 10_000, energy: 10, stat: "putt" },
  { id: "mind", name: "Quiet eye", blurb: "A sports psych with a stopwatch.", cost: 18_000, energy: 8, stat: "focus" },
  { id: "gym", name: "Gym block", blurb: "Hips, back, another season in the tank.", cost: 9_000, energy: 16, stat: "stamina" },
];

export type HoleLayout = {
  id: string;
  name: string;
  par: 3 | 4 | 5;
  yards: number;
  dogleg: number;
  elev: "flat" | "uphill" | "downhill" | "valley" | "ridge";
  fw: number;
  greenR: number;
  ocean?: "L" | "R";
  hazards: { type: "water" | "bunker" | "trees" | "wash"; x: number; w: number; z: number; zw: number }[];
};

export const HOLE_LAYOUTS: HoleLayout[] = [
  {
    id: "h1",
    name: "Opening Drive",
    par: 4,
    yards: 402,
    dogleg: 8,
    elev: "flat",
    fw: 22,
    greenR: 14,
    hazards: [
      { type: "bunker", x: 248, w: 16, z: 16, zw: 12 },
      { type: "trees", x: 90, w: 80, z: -28, zw: 12 },
    ],
  },
  {
    id: "h2",
    name: "The Creek",
    par: 3,
    yards: 174,
    dogleg: 0,
    elev: "flat",
    fw: 16,
    greenR: 11,
    hazards: [
      { type: "water", x: 148, w: 18, z: 0, zw: 36 },
      { type: "bunker", x: 168, w: 12, z: -12, zw: 10 },
    ],
  },
  {
    id: "h3",
    name: "Long Walk",
    par: 5,
    yards: 528,
    dogleg: -12,
    elev: "valley",
    fw: 24,
    greenR: 15,
    hazards: [
      { type: "bunker", x: 262, w: 18, z: -14, zw: 12 },
      { type: "water", x: 470, w: 22, z: 18, zw: 28 },
      { type: "trees", x: 140, w: 120, z: 30, zw: 14 },
    ],
  },
  {
    id: "h4",
    name: "Tight Timber",
    par: 4,
    yards: 438,
    dogleg: 0,
    elev: "uphill",
    fw: 16,
    greenR: 12,
    hazards: [
      { type: "trees", x: 60, w: 300, z: -24, zw: 12 },
      { type: "trees", x: 60, w: 300, z: 24, zw: 12 },
      { type: "bunker", x: 420, w: 14, z: 10, zw: 10 },
    ],
  },
  {
    id: "h5",
    name: "Long Three",
    par: 3,
    yards: 206,
    dogleg: 0,
    elev: "uphill",
    fw: 14,
    greenR: 10,
    hazards: [
      { type: "bunker", x: 190, w: 16, z: 0, zw: 18 },
      { type: "bunker", x: 198, w: 10, z: -14, zw: 8 },
    ],
  },
  {
    id: "h6",
    name: "Dogleg Left",
    par: 4,
    yards: 386,
    dogleg: -18,
    elev: "flat",
    fw: 20,
    greenR: 13,
    hazards: [
      { type: "trees", x: 150, w: 90, z: -8, zw: 16 },
      { type: "bunker", x: 230, w: 14, z: -20, zw: 12 },
      { type: "bunker", x: 372, w: 12, z: 12, zw: 10 },
    ],
  },
  {
    id: "h7",
    name: "The Cape",
    par: 5,
    yards: 554,
    dogleg: 14,
    elev: "ridge",
    fw: 22,
    greenR: 14,
    ocean: "R",
    hazards: [
      { type: "water", x: 300, w: 240, z: 32, zw: 40 },
      { type: "bunker", x: 270, w: 16, z: 12, zw: 12 },
      { type: "bunker", x: 530, w: 14, z: -10, zw: 10 },
    ],
  },
  {
    id: "h8",
    name: "Brute",
    par: 4,
    yards: 468,
    dogleg: 6,
    elev: "uphill",
    fw: 18,
    greenR: 12,
    hazards: [
      { type: "bunker", x: 270, w: 18, z: 14, zw: 12 },
      { type: "bunker", x: 450, w: 16, z: -8, zw: 14 },
      { type: "trees", x: 80, w: 160, z: -30, zw: 12 },
    ],
  },
  {
    id: "h9",
    name: "The Close",
    par: 4,
    yards: 414,
    dogleg: -6,
    elev: "valley",
    fw: 21,
    greenR: 13,
    hazards: [
      { type: "bunker", x: 390, w: 12, z: -14, zw: 10 },
      { type: "bunker", x: 392, w: 12, z: 14, zw: 10 },
      { type: "water", x: 200, w: 16, z: 22, zw: 18 },
    ],
  },
];
