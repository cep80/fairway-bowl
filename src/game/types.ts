export type Screen =
  | "title"
  | "create"
  | "hub"
  | "play"
  | "recap"
  | "shop"
  | "train"
  | "rankings"
  | "sponsors"
  | "house";

export type Theme = "parkland" | "links" | "desert";
export type Lie = "tee" | "fairway" | "rough" | "bunker" | "green" | "drop" | "water" | "ob";
export type ArchetypeId = "bomber" | "technician" | "magician" | "ice";
export type StatKey = "drive" | "iron" | "wedge" | "putt" | "focus" | "clutch" | "stamina";
export type Tone = "good" | "sand" | "water" | "bad" | "cream" | "moss";

export type Stats = Record<StatKey, number>;

export type Vec3 = { x: number; y: number; z: number };

export type Club = {
  id: string;
  name: string;
  short: string;
  loft: number;
  carry: number;
  roll: number;
  meter: number;
  putter?: boolean;
};

export type Hazard = {
  type: "water" | "bunker" | "trees" | "wash";
  x0: number;
  x1: number;
  z0: number;
  z1: number;
};

export type BuiltHole = {
  id: string;
  name: string;
  par: 3 | 4 | 5;
  yards: number;
  theme: Theme;
  dogleg: number;
  elevation: number[];
  step: number;
  fairwayHalf: number[];
  centerZ: number[];
  green: { x: number; z: number; rx: number; rz: number; slopeX: number; slopeZ: number };
  pin: { x: number; z: number };
  tee: { x: number; z: number };
  hazards: Hazard[];
  trees: { x: number; z: number; scale: number; flip: boolean }[];
  wind: { speed: number; dirDeg: number };
  ocean?: "L" | "R";
  pins: { id: number; x: number; z: number }[];
};

export type ShotResult = {
  path: Vec3[];
  dt: number;
  final: Vec3;
  lie: Lie;
  holed: boolean;
  gimme: boolean;
  carry: number;
  total: number;
  penalty: 0 | 1;
  drop?: Vec3;
  quality: number;
  contact: "pure" | "thin" | "fat" | "hook" | "slice" | "pure-putt" | "lag" | "miss-putt";
  commentary: string;
  pinsDown: number[];
};

export type Golfer = {
  id: string;
  name: string;
  short: string;
  country: string;
  stats: Stats;
  color: string;
  isPlayer?: boolean;
  personality: string;
};

export type Equipment = {
  driverId: string;
  ironsId: string;
  putterId: string;
  ballId: string;
  caddieId: string;
};

export type ShopItem = {
  id: string;
  slot: keyof Equipment | "consumable";
  name: string;
  blurb: string;
  cost: number;
  bonuses: Partial<Stats> & { forgiveness?: number };
};

export type Sponsor = {
  id: string;
  name: string;
  weekly: number;
  task: string;
  kind: "top10" | "birdie" | "under" | "fairway" | "win";
  minFans: number;
  minRank: number;
  tone: Tone;
  mark: string;
};

export type CountryClub = {
  id: string;
  name: string;
  short: string;
  city: string;
  theme: Theme;
  join: number;
  dues: number;
  minRank: number;
  minFans: number;
  blurb: string;
  perk: string;
  restBonus: number;
  trainDiscount: number;
  fanWeekly: number;
  appearance: number;
  photo: string;
};

export type CartHand = {
  id: string;
  name: string;
  short: string;
  theme?: Theme;
  line: string;
  serve: string;
  wave: string;
  photo: string;
};

export type CartDrink = {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  energy: number;
};

export type FanGig = {
  id: string;
  name: string;
  blurb: string;
  cost: number;
  energy: number;
  fans: number;
  money: number;
  needClub?: boolean;
};

export type NewsItem = {
  id: string;
  week: number;
  text: string;
};

export type TourEvent = {
  id: string;
  week: number;
  name: string;
  venue: string;
  theme: Theme;
  purse: number;
  major: boolean;
  energy: number;
};

export type Career = {
  name: string;
  archetype: ArchetypeId;
  stats: Stats;
  money: number;
  fans: number;
  energy: number;
  rank: number;
  season: number;
  week: number;
  wins: number;
  cuts: number;
  equipment: Equipment;
  owned: string[];
  sponsor: Sponsor | null;
  sponsorProgress: number;
  news: NewsItem[];
  seasonMoney: number;
  scoringSum: number;
  roundsPlayed: number;
  history: { eventId: string; place: number; score: number; money: number }[];
  clubId: string;
  favoriteCartId: string | null;
  cartFavors: number;
};

export type LiveRound = {
  eventId: string;
  practice: boolean;
  holeIndex: number;
  holes: BuiltHole[];
  ball: Vec3;
  lie: Lie;
  strokes: number;
  scores: number[];
  fieldScores: Record<string, number[]>;
  lastComment: string;
  holeComplete: boolean;
  roundComplete: boolean;
  fairwaysHit: number;
  cartOffer: { handId: string } | null;
  cartStops: number;
  pinsDown: number[];
  pinCash: number;
};

export type Recap = {
  eventName: string;
  major: boolean;
  scores: number[];
  par: number;
  toPar: number;
  place: number;
  field: { id: string; name: string; toPar: number; total: number }[];
  money: number;
  fans: number;
  energy: number;
  quote: string;
  pinCash: number;
};

export type Settings = {
  mute: boolean;
  shake: boolean;
};

export type WorldView = {
  fans: number;
  major: boolean;
  sponsorMark: string | null;
  sponsorTone: Tone | null;
  showCart: boolean;
  pinsDown: number[];
};
