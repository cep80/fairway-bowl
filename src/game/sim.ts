import { clamp } from "@/lib/utils";
import { CLUBS, HOLE_LAYOUTS, RIVALS } from "./data";
import type {
  BuiltHole,
  Club,
  Golfer,
  Hazard,
  Lie,
  LiveRound,
  ShotResult,
  Stats,
  Theme,
  TourEvent,
  Vec3,
} from "./types";

export function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(...parts: number[]) {
  let h = 2166136261;
  for (const p of parts) {
    h ^= p | 0;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function elevAt(kind: (typeof HOLE_LAYOUTS)[number]["elev"], t: number, yards: number) {
  const wiggle = Math.sin(t * 9.4) * 0.7 + Math.sin(t * 4.1) * 0.45;
  switch (kind) {
    case "uphill":
      return t * Math.min(16, yards * 0.028) + wiggle;
    case "downhill":
      return (1 - t) * Math.min(14, yards * 0.024) + wiggle;
    case "valley":
      return Math.sin(t * Math.PI) * -9 + wiggle;
    case "ridge":
      return Math.sin(t * Math.PI) * 8 + wiggle;
    default:
      return wiggle;
  }
}

function themeHazard(type: Hazard["type"], theme: Theme): Hazard["type"] {
  if (theme === "desert" && type === "water") return "wash";
  return type;
}

export function buildHole(index: number, theme: Theme, seed: number, major: boolean): BuiltHole {
  const layout = HOLE_LAYOUTS[index % HOLE_LAYOUTS.length]!;
  const rng = mulberry(hashSeed(seed, index + 1, theme.length));
  const step = 4;
  const extra = 36;
  const n = Math.ceil((layout.yards + extra) / step) + 1;
  const elevation: number[] = [];
  const fairwayHalf: number[] = [];
  const centerZ: number[] = [];

  for (let i = 0; i < n; i++) {
    const x = i * step;
    const t = clamp(x / layout.yards, 0, 1);
    elevation.push(elevAt(layout.elev, t, layout.yards));
    const dog = layout.dogleg * (t < 0.25 ? 0 : t < 0.7 ? (t - 0.25) / 0.45 : 1);
    centerZ.push(dog);
    const neck = t < 0.08 ? 0.7 : t > 0.88 ? 0.55 : 1;
    fairwayHalf.push(layout.fw * neck * (0.92 + rng() * 0.12));
  }

  const pinDepth = 0.28 + rng() * 0.5;
  const pinSide = (rng() - 0.5) * layout.greenR * 0.7;
  const greenX = layout.yards;
  const greenZ = layout.dogleg;
  const pin = {
    x: greenX - layout.greenR * 0.6 + pinDepth * layout.greenR * 1.1,
    z: greenZ + pinSide,
  };
  const slopeScale = major ? 1.25 : 1;
  const green = {
    x: greenX,
    z: greenZ,
    rx: layout.greenR * (0.95 + rng() * 0.1),
    rz: layout.greenR * 0.82,
    slopeX: (rng() - 0.45) * 0.1 * slopeScale,
    slopeZ: (rng() - 0.5) * 0.12 * slopeScale,
  };

  const hazards: Hazard[] = layout.hazards.map((h) => ({
    type: themeHazard(h.type, theme),
    x0: h.x - h.w / 2,
    x1: h.x + h.w / 2,
    z0: h.z - h.zw / 2,
    z1: h.z + h.zw / 2,
  }));

  const trees: BuiltHole["trees"] = [];
  for (const h of hazards) {
    if (h.type !== "trees") continue;
    const count = 5 + Math.floor(rng() * 5);
    for (let i = 0; i < count; i++) {
      trees.push({
        x: h.x0 + rng() * (h.x1 - h.x0),
        z: h.z0 + rng() * (h.z1 - h.z0),
        scale: 0.75 + rng() * 0.55,
        flip: rng() > 0.5,
      });
    }
  }
  const roughTrees = 8 + Math.floor(rng() * 6);
  for (let i = 0; i < roughTrees; i++) {
    const side = rng() > 0.5 ? 1 : -1;
    trees.push({
      x: 40 + rng() * (layout.yards - 50),
      z: side * (layout.fw + 10 + rng() * 16),
      scale: 0.65 + rng() * 0.5,
      flip: side < 0,
    });
  }

  const windDir = rng() * 360;
  const windBase = theme === "links" ? 9 : theme === "desert" ? 6 : 5;
  const wind = {
    speed: windBase + rng() * (major ? 10 : 7),
    dirDeg: windDir,
  };

  return {
    id: `${layout.id}-${theme}-${index}`,
    name: layout.name,
    par: layout.par,
    yards: layout.yards,
    theme,
    dogleg: layout.dogleg,
    elevation,
    step,
    fairwayHalf,
    centerZ,
    green,
    pin,
    tee: { x: 0, z: 0 },
    hazards,
    trees,
    wind,
    ocean: theme === "links" ? layout.ocean : undefined,
    pins: placePins(pin),
  };
}

export function placePins(cup: { x: number; z: number }) {
  const len = Math.hypot(cup.x, cup.z) || 1;
  const fx = cup.x / len;
  const fz = cup.z / len;
  const rx = -fz;
  const rz = fx;
  const gap = 1.68;
  const headX = cup.x - fx * 7.4;
  const headZ = cup.z - fz * 7.4;
  const rows: [number, number][] = [
    [0, 0],
    [-0.5, 1],
    [0.5, 1],
    [-1, 2],
    [0, 2],
    [1, 2],
    [-1.5, 3],
    [-0.5, 3],
    [0.5, 3],
    [1.5, 3],
  ];
  return rows.map(([lat, back], id) => ({
    id,
    x: headX + fx * back * gap + rx * lat * gap,
    z: headZ + fz * back * gap + rz * lat * gap,
  }));
}

export function sample(arr: number[], x: number, step: number) {
  const i = x / step;
  const i0 = Math.floor(i);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const t = i - i0;
  const a = arr[clamp(i0, 0, arr.length - 1)] ?? 0;
  const b = arr[i1] ?? a;
  return a + (b - a) * t;
}

export function groundY(hole: BuiltHole, x: number) {
  return sample(hole.elevation, x, hole.step);
}

export function centerlineZ(hole: BuiltHole, x: number) {
  return sample(hole.centerZ, x, hole.step);
}

export function fairwayHalf(hole: BuiltHole, x: number) {
  return sample(hole.fairwayHalf, x, hole.step);
}

function inRect(x: number, z: number, h: Hazard) {
  return x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1;
}

function inGreen(hole: BuiltHole, x: number, z: number) {
  const dx = (x - hole.green.x) / hole.green.rx;
  const dz = (z - hole.green.z) / hole.green.rz;
  return dx * dx + dz * dz <= 1;
}

export function surfaceAt(hole: BuiltHole, x: number, z: number): Lie {
  if (inGreen(hole, x, z)) return "green";
  if (x < -12 || x > hole.yards + 28) return "ob";
  if (hole.ocean === "R" && z > 34) return "water";
  if (hole.ocean === "L" && z < -34) return "water";
  for (const h of hole.hazards) {
    if (!inRect(x, z, h)) continue;
    if (h.type === "water") return "water";
    if (h.type === "bunker" || h.type === "wash") return "bunker";
    if (h.type === "trees") return "ob";
  }
  const cz = centerlineZ(hole, x);
  const fw = fairwayHalf(hole, x);
  const d = Math.abs(z - cz);
  if (d <= fw) return x < 8 ? "tee" : "fairway";
  if (d <= fw + 22) return "rough";
  if (Math.abs(z) > 54) return "ob";
  return "rough";
}

export function lieMultiplier(lie: Lie) {
  switch (lie) {
    case "tee":
      return 1;
    case "fairway":
    case "drop":
      return 0.99;
    case "green":
      return 1;
    case "rough":
      return 0.82;
    case "bunker":
      return 0.56;
    default:
      return 0.75;
  }
}

export function effectiveStats(base: Stats, bonuses: Partial<Stats>): Stats {
  const out = { ...base };
  (Object.keys(out) as (keyof Stats)[]).forEach((k) => {
    out[k] = clamp(Math.round(out[k] + (bonuses[k] ?? 0)), 1, 99);
  });
  return out;
}

function clubStat(club: Club, stats: Stats) {
  if (club.putter) return 0.82 + stats.putt / 280;
  if (club.id === "dr" || club.id === "3w") return 0.84 + stats.drive / 320;
  if (club.id === "sw" || club.id === "pw") return 0.84 + stats.wedge / 320;
  return 0.84 + stats.iron / 320;
}

function powerCurve(p: number) {
  if (p < 0) return 0;
  if (p <= 1) return Math.pow(p, 1.12);
  return 1 + (p - 1) * 0.35;
}

function windVec(hole: BuiltHole) {
  const a = (hole.wind.dirDeg * Math.PI) / 180;
  return { x: Math.cos(a) * hole.wind.speed, z: Math.sin(a) * hole.wind.speed };
}

export function yardsToPin(hole: BuiltHole, ball: Vec3) {
  return Math.hypot(hole.pin.x - ball.x, hole.pin.z - ball.z);
}

export function recommendClub(hole: BuiltHole, ball: Vec3, lie: Lie, stats: Stats): Club {
  if (lie === "green") return CLUBS.find((c) => c.putter)!;
  const dist = yardsToPin(hole, ball);
  const wind = windVec(hole);
  const into = -wind.x * 0.55;
  const target = Math.max(20, dist + into - (dist > 120 ? 12 : 4));
  const playable = CLUBS.filter((c) => {
    if (c.putter) return false;
    if (lie === "bunker" && (c.id === "dr" || c.id === "3w")) return false;
    if (lie !== "tee" && c.id === "dr" && dist < 230) return false;
    return true;
  });
  let best = playable[0] ?? CLUBS[3]!;
  let bestErr = 9999;
  for (const c of playable) {
    const carry = c.carry * clubStat(c, stats) * lieMultiplier(lie);
    const err = Math.abs(carry - target);
    if (err < bestErr) {
      best = c;
      bestErr = err;
    }
  }
  if (dist < 40) return CLUBS.find((c) => c.id === "sw")!;
  return best;
}

export function caddieLine(hole: BuiltHole, ball: Vec3, lie: Lie, _stats: Stats, club: Club) {
  const dist = yardsToPin(hole, ball);
  const wind = windVec(hole);
  const dir = windDirLabel(hole.wind.dirDeg);
  const aimZ = -wind.z * 0.42 - (hole.pin.z - ball.z) * 0.08;
  const aimTxt =
    Math.abs(aimZ) < 2.2 ? "the pocket" : aimZ < 0 ? `${Math.abs(aimZ) | 0} left of the 1-3` : `${aimZ | 0} right, play through`;
  if (lie === "green") {
    const brk = hole.green.slopeZ * 18;
    const brkTxt = Math.abs(brk) < 1.2 ? "little break" : brk > 0 ? "breaks right" : "breaks left";
    return `${dist.toFixed(1)} yds. ${brkTxt}. Bowl it dead at the cup.`;
  }
  if (lie === "bunker") return `${dist | 0} yds. Sand. Open the face. Don't be a hero.`;
  if (lie === "rough") return `${dist | 0} yds. Heavy lie. Take one more club. Play ${aimTxt}.`;
  return `${dist | 0} to the flag. Wind ${hole.wind.speed | 0} ${dir}. ${club.short}. Hook it into ${aimTxt}.`;
}

export function windDirLabel(dirDeg: number) {
  const d = ((dirDeg % 360) + 360) % 360;
  if (d < 22.5 || d >= 337.5) return "down";
  if (d < 67.5) return "off right";
  if (d < 112.5) return "right to left";
  if (d < 157.5) return "into, off right";
  if (d < 202.5) return "into";
  if (d < 247.5) return "into, off left";
  if (d < 292.5) return "left to right";
  return "off left";
}

const G = 10.6;
const DT = 1 / 120;

function restSurface(lie: Lie) {
  switch (lie) {
    case "green":
      return { bounce: 0.18, friction: 2.6 };
    case "fairway":
    case "tee":
    case "drop":
      return { bounce: 0.22, friction: 1.05 };
    case "rough":
      return { bounce: 0.12, friction: 3.1 };
    case "bunker":
      return { bounce: 0.05, friction: 6.2 };
    default:
      return { bounce: 0.2, friction: 2 };
  }
}

export function simulateShot(input: {
  hole: BuiltHole;
  start: Vec3;
  lie: Lie;
  club: Club;
  power: number;
  timing: number;
  aimDeg: number;
  stats: Stats;
  energy: number;
  downPins?: number[];
}): ShotResult {
  const { hole, start, lie, club, stats } = input;
  const tired = input.energy < 35 ? 1.15 : input.energy < 55 ? 1.06 : 1;
  const timing = clamp(input.timing * tired, -1.4, 1.4);
  const absT = Math.abs(timing);
  const quality = clamp(1 - absT * 1.2, 0.12, 1);
  const path: Vec3[] = [];
  const wind = windVec(hole);

  let contact: ShotResult["contact"] = "pure";
  if (club.putter) {
    contact = absT < 0.12 ? "pure-putt" : absT < 0.35 ? "lag" : "miss-putt";
  } else if (absT < 0.08) contact = "pure";
  else if (timing < -0.45) contact = "fat";
  else if (timing > 0.45) contact = "thin";
  else if (timing < 0) contact = "hook";
  else contact = "slice";

  let x = start.x;
  let y = Math.max(start.y, groundY(hole, start.x) + 0.12);
  let z = start.z;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let carry = 0;
  let airborne = true;
  let holed = false;
  let gimme = false;
  let penalty: 0 | 1 = 0;
  let finalLie: Lie = lie;
  let drop: Vec3 | undefined;
  let lastX = x;

  const already = new Set(input.downPins ?? []);
  const knocked = new Set<number>();
  const pins = hole.pins ?? [];

  const aim = (input.aimDeg * Math.PI) / 180;
  const sidespin = timing * (1.15 - stats.focus / 220);

  if (club.putter) {
    const maxPutt = 8 + stats.putt * 0.22;
    const dist = powerCurve(clamp(input.power, 0.04, 1.08)) * maxPutt * (0.78 + quality * 0.22);
    const speed = dist * 1.65;
    vx = Math.cos(aim) * speed;
    vz = Math.sin(aim) * speed;
    vy = 0;
    y = groundY(hole, x);
    airborne = false;
  } else {
    const lieMul = lieMultiplier(lie);
    const fatMul = contact === "fat" ? 0.72 : contact === "thin" ? 0.9 : 1;
    const carryYds =
      club.carry *
      powerCurve(input.power) *
      quality *
      lieMul *
      fatMul *
      clubStat(club, stats);
    const launch =
      (club.loft * 0.58 + (contact === "thin" ? 3 : contact === "fat" ? -4 : 0)) * (Math.PI / 180);
    const twoA = Math.sin(2 * launch) || 0.35;
    const speed = Math.sqrt((carryYds * G) / twoA);
    vx = Math.cos(launch) * speed * Math.cos(aim);
    vy = Math.sin(launch) * speed * 0.72;
    vz = Math.cos(launch) * speed * Math.sin(aim) + sidespin * 6;
  }

  const hitPins = () => {
    const spd = Math.hypot(vx, vz);
    if (spd < 1.15) return;
    for (const pin of pins) {
      if (already.has(pin.id) || knocked.has(pin.id)) continue;
      const d = Math.hypot(x - pin.x, z - pin.z);
      if (d >= 1.05) continue;
      knocked.add(pin.id);
      const nx = (x - pin.x) / (d || 1);
      const nz = (z - pin.z) / (d || 1);
      vx += nx * 1.6;
      vz += nz * 1.6;
      vx *= 0.9;
      vz *= 0.9;
      for (const n of pins) {
        if (already.has(n.id) || knocked.has(n.id) || n.id === pin.id) continue;
        const nd = Math.hypot(pin.x - n.x, pin.z - n.z);
        if (nd < 2.35 && spd > 3.2) knocked.add(n.id);
      }
    }
  };

  const maxSteps = 30 * 120;
  let steps = 0;
  let peak = y;
  while (steps++ < maxSteps) {
    const gy = groundY(hole, x);
    if (airborne) {
      vx += wind.x * 0.085 * DT;
      vz += wind.z * 0.085 * DT;
      vy -= G * DT;
      x += vx * DT;
      y += vy * DT;
      z += vz * DT;
      if (y > peak) peak = y;
      if (y < gy + 2.2) hitPins();
      if (y <= gy) {
        y = gy;
        const surf = surfaceAt(hole, x, z);
        if (surf === "water") {
          finalLie = "water";
          penalty = 1;
          drop = { x: Math.max(0, lastX - 4), y: groundY(hole, lastX - 4), z: centerlineZ(hole, lastX - 4) };
          path.push({ x, y, z });
          break;
        }
        if (surf === "ob") {
          finalLie = "ob";
          penalty = 1;
          drop = { x: lastX, y: groundY(hole, lastX), z: centerlineZ(hole, lastX) };
          path.push({ x, y, z });
          break;
        }
        if (carry === 0) carry = Math.hypot(x - start.x, z - start.z);
        const rs = restSurface(surf);
        vy = -vy * rs.bounce;
        vx *= 0.74;
        vz *= 0.74;
        if (surf === "bunker") {
          vx *= 0.4;
          vz *= 0.4;
          vy = 0;
          airborne = false;
        } else if (Math.abs(vy) < 1.4) {
          vy = 0;
          airborne = false;
          y = gy;
        }
      }
    } else {
      const surf = surfaceAt(hole, x, z);
      if (surf === "water") {
        finalLie = "water";
        penalty = 1;
        drop = { x: Math.max(0, lastX - 4), y: groundY(hole, lastX - 4), z: centerlineZ(hole, lastX - 4) };
        break;
      }
      if (surf === "ob") {
        finalLie = "ob";
        penalty = 1;
        drop = { x: lastX, y: groundY(hole, lastX), z: centerlineZ(hole, lastX) };
        break;
      }
      if (surf === "green") {
        vx += hole.green.slopeX * 16 * DT;
        vz += hole.green.slopeZ * 18 * DT;
      }
      const rs = restSurface(surf);
      const spd = Math.hypot(vx, vz);
      if (spd > 0.001) {
        const f = rs.friction * DT;
        const ns = Math.max(0, spd - f);
        vx *= ns / spd;
        vz *= ns / spd;
      }
      const toPin = Math.hypot(hole.pin.x - x, hole.pin.z - z);
      const hook = toPin < 32 ? 18 : toPin < 80 ? 7 : 2.2;
      vz += -timing * hook * DT * Math.min(spd, 13);
      x += vx * DT;
      z += vz * DT;
      y = groundY(hole, x);
      hitPins();
      const distPin = Math.hypot(x - hole.pin.x, z - hole.pin.z);
      const speed = Math.hypot(vx, vz);
      if (surf === "green" && distPin < 0.42 && speed < 9.5) {
        if (speed > 7.2) {
          vx = -vx * 0.35 + 0.6;
          vz = -vz * 0.4;
        } else {
          holed = true;
          x = hole.pin.x;
          z = hole.pin.z;
          vx = 0;
          vz = 0;
          break;
        }
      }
      if (speed < 0.35) {
        finalLie = surfaceAt(hole, x, z);
        if (finalLie === "green" && distPin < 0.9) {
          holed = true;
          gimme = distPin > 0.2;
        }
        break;
      }
    }
    if (x > lastX) lastX = x;
    if (steps % 2 === 0) path.push({ x, y, z });
  }

  if (!holed && path.length) {
    finalLie = surfaceAt(hole, x, z);
    if (finalLie === "green" && Math.hypot(x - hole.pin.x, z - hole.pin.z) < 0.9) {
      holed = true;
      gimme = true;
    }
  }

  const total = Math.hypot(x - start.x, z - start.z);
  if (carry === 0) carry = airborne ? total : total * 0.7;

  const pinsDown = [...knocked];
  const pinCount = already.size + pinsDown.length;
  const commentary = shotLine({
    contact,
    holed,
    gimme,
    lie: finalLie,
    quality,
    club,
    carry,
    penalty,
    pinsHit: pinsDown.length,
    pinCount,
  });
  return {
    path: path.length ? path : [{ x, y, z }],
    dt: DT * 2,
    final: { x, y, z },
    lie: finalLie,
    holed,
    gimme,
    carry,
    total,
    penalty,
    drop,
    quality,
    contact,
    commentary,
    pinsDown,
  };
}

function shotLine(p: {
  contact: ShotResult["contact"];
  holed: boolean;
  gimme: boolean;
  lie: Lie;
  quality: number;
  club: Club;
  carry: number;
  penalty: number;
  pinsHit: number;
  pinCount: number;
}) {
  if (p.pinCount >= 10 && p.pinsHit >= 10) return "STRIKE. The rack is gone.";
  if (p.pinCount >= 10 && p.pinsHit > 0) return "Spare. Deck's clean. Now the cup.";
  if (p.holed && p.gimme) return "Good enough. Pick it up.";
  if (p.holed && p.club.putter) return p.quality > 0.9 ? "Center cut." : "It drops.";
  if (p.holed) return "In the hole.";
  if (p.penalty && p.lie === "water") return "Wet. Drop and play.";
  if (p.penalty) return "Gone. Reload.";
  if (p.pinsHit >= 7) return "Heavy in the pocket. Leave the tap.";
  if (p.pinsHit >= 4) return `${p.pinsHit} down. The 1-3 took it.`;
  if (p.pinsHit > 0) return `${p.pinsHit} dance. Finish the spare.`;
  if (p.contact === "pure") return p.carry > 250 ? "Flushed. That's gone." : "Rolled it true.";
  if (p.contact === "hook") return "Hooks late. That's the ball.";
  if (p.contact === "slice") return "Backup ball. Missed the pocket.";
  if (p.contact === "fat") return "Heavy. Stays in the turf.";
  if (p.contact === "thin") return "Thin. Keep running.";
  if (p.lie === "bunker") return "In the beach.";
  if (p.lie === "rough") return "Rough. Sit up, maybe.";
  if (p.contact === "miss-putt") return "Misread. Or mis-hit. Both, probably.";
  if (p.lie === "green") return "On the dance floor.";
  return "In play.";
}

export function scoreName(diff: number) {
  if (diff <= -3) return "Albatross";
  if (diff === -2) return "Eagle";
  if (diff === -1) return "Birdie";
  if (diff === 0) return "Par";
  if (diff === 1) return "Bogey";
  if (diff === 2) return "Double";
  return `+${diff}`;
}

export function overall(stats: Stats) {
  return Math.round(
    stats.drive * 0.22 +
      stats.iron * 0.2 +
      stats.wedge * 0.14 +
      stats.putt * 0.2 +
      stats.focus * 0.1 +
      stats.clutch * 0.08 +
      stats.stamina * 0.06,
  );
}

export function aiHoleScore(golfer: Golfer, hole: BuiltHole, rng: () => number, major: boolean) {
  const skill = overall(golfer.stats);
  const hard = (hole.par === 3 ? 0.15 : 0) + (hole.yards / 500) + (major ? 0.12 : 0) + hole.wind.speed / 80;
  const expected = clamp((78 - skill) / 22 + hard * 0.45, -0.55, 1.35);
  const r = rng();
  let diff = 0;
  const clutch = golfer.stats.clutch / 100;
  if (r < 0.015 + clutch * 0.01 && hole.par >= 4) diff = -2;
  else if (r < 0.18 + (0.5 - expected) * 0.12 + clutch * 0.05) diff = -1;
  else if (r < 0.62 - expected * 0.12) diff = 0;
  else if (r < 0.86 + expected * 0.08) diff = 1;
  else if (r < 0.96) diff = 2;
  else diff = 3;
  return hole.par + diff;
}

export function purseShare(place: number, field: number, purse: number) {
  const weights = [];
  for (let i = 0; i < field; i++) weights.push(Math.pow(0.72, i));
  const sum = weights.reduce((a, b) => a + b, 0);
  return Math.round((weights[place] ?? 0.01) * purse * 0.92 / sum);
}

export function fieldForEvent(event: TourEvent): Golfer[] {
  const n = event.major ? 11 : 9;
  return RIVALS.slice(0, n);
}

export function emptyFieldScores(field: Golfer[]): Record<string, number[]> {
  const o: Record<string, number[]> = {};
  for (const g of field) o[g.id] = [];
  return o;
}

export function makePracticeRound(): LiveRound {
  const hole = buildHole(4, "parkland", 7, false);
  return {
    eventId: "range",
    practice: true,
    holeIndex: 0,
    holes: [hole],
    ball: { x: 0, y: groundY(hole, 0), z: 0 },
    lie: "tee",
    strokes: 0,
    scores: [],
    fieldScores: {},
    lastComment: "Range. Bowl it. The pins are the pocket.",
    holeComplete: false,
    roundComplete: false,
    fairwaysHit: 0,
    cartOffer: null,
    cartStops: 0,
    pinsDown: [],
    pinCash: 0,
  };
}

export function makeEventRound(event: TourEvent, season: number): LiveRound {
  const seed = hashSeed(event.week, season, event.name.length);
  const holes = HOLE_LAYOUTS.map((_, i) => buildHole(i, event.theme, seed, event.major));
  const first = holes[0]!;
  return {
    eventId: event.id,
    practice: false,
    holeIndex: 0,
    holes,
    ball: { x: 0, y: groundY(first, 0), z: 0 },
    lie: "tee",
    strokes: 0,
    scores: [],
    fieldScores: emptyFieldScores(fieldForEvent(event)),
    lastComment: `${event.venue}. Bowl it at the flag. The rack pays extra.`,
    holeComplete: false,
    roundComplete: false,
    fairwaysHit: 0,
    cartOffer: null,
    cartStops: 0,
    pinsDown: [],
    pinCash: 0,
  };
}

export function standingLines(round: LiveRound, playerName: string, playerScores: number[]) {
  const parSoFar = round.holes.slice(0, playerScores.length).reduce((a, h) => a + h.par, 0);
  const playerTotal = playerScores.reduce((a, b) => a + b, 0);
  const rows: { id: string; name: string; toPar: number; total: number }[] = [
    { id: "you", name: playerName, toPar: playerTotal - parSoFar, total: playerTotal },
  ];
  const field = RIVALS.filter((r) => round.fieldScores[r.id]);
  for (const g of field) {
    const sc = round.fieldScores[g.id] ?? [];
    const tot = sc.reduce((a, b) => a + b, 0);
    const p = round.holes.slice(0, sc.length).reduce((a, h) => a + h.par, 0);
    rows.push({ id: g.id, name: g.short, toPar: tot - p, total: tot });
  }
  rows.sort((a, b) => a.toPar - b.toPar || a.total - b.total);
  return rows;
}
