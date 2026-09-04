import { clamp } from "@/lib/utils";
import { centerlineZ, fairwayHalf, groundY, hashSeed, mulberry } from "./sim";
import type { BuiltHole, Lie, Theme, Vec3, WorldView } from "./types";

export type Images = {
  idle: HTMLImageElement[];
  swing: HTMLImageElement[];
  flag: HTMLImageElement | null;
  tree: HTMLImageElement | null;
  sky: Record<Theme, HTMLImageElement | null>;
};

export type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
};

export type DrawView = {
  hole: BuiltHole;
  ball: Vec3;
  lie: Lie;
  aimDeg: number;
  pose: "idle" | "swing" | "follow";
  poseFrame: number;
  time: number;
  path: Vec3[] | null;
  showAim: boolean;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  px: number;
  particles: Particle[];
  world?: WorldView;
};

const THEME: Record<
  Theme,
  {
    fairway: string;
    fairwayHi: string;
    rough: string;
    deep: string;
    green: string;
    sand: string;
    water: string;
    dirt: string;
    sky: string;
  }
> = {
  parkland: {
    fairway: "#3d7a4c",
    fairwayHi: "#4e915c",
    rough: "#2a5534",
    deep: "#163222",
    green: "#5aa866",
    sand: "#cbb07a",
    water: "#2c6d8a",
    dirt: "#3a2818",
    sky: "#87a7c4",
  },
  links: {
    fairway: "#6b8a4e",
    fairwayHi: "#7e9c5c",
    rough: "#6a6a3a",
    deep: "#2a3220",
    green: "#6e9a58",
    sand: "#d2c094",
    water: "#3a6a80",
    dirt: "#4a3a24",
    sky: "#8aa0b0",
  },
  desert: {
    fairway: "#6a8a48",
    fairwayHi: "#7c9c54",
    rough: "#b08a4c",
    deep: "#3a2a14",
    green: "#6e9a50",
    sand: "#d4b06a",
    water: "#4a6a6a",
    dirt: "#6a4a28",
    sky: "#d4a070",
  },
};

export async function loadImages(): Promise<Images> {
  const load = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  const [i1, i2, i3, i4, s1, s2, s3, s4, s5, s6, flag, tree, park, links, desert] = await Promise.all([
    load("/sprites/idle-1.png"),
    load("/sprites/idle-2.png"),
    load("/sprites/idle-3.png"),
    load("/sprites/idle-4.png"),
    load("/sprites/swing-1.png"),
    load("/sprites/swing-2.png"),
    load("/sprites/swing-3.png"),
    load("/sprites/swing-4.png"),
    load("/sprites/swing-5.png"),
    load("/sprites/swing-6.png"),
    load("/sprites/flag.png"),
    load("/sprites/tree.png"),
    load("/game/sky-parkland.jpg"),
    load("/game/sky-links.jpg"),
    load("/game/sky-desert.jpg"),
  ]);
  return {
    idle: [i1, i2, i3, i4].filter((x): x is HTMLImageElement => !!x),
    swing: [s1, s2, s3, s4, s5, s6].filter((x): x is HTMLImageElement => !!x),
    flag,
    tree,
    sky: { parkland: park, links, desert },
  };
}

function project(
  x: number,
  y: number,
  z: number,
  camX: number,
  camY: number,
  w: number,
  h: number,
  px: number,
) {
  const horizon = h * 0.5;
  const sx = (x - camX) * px + w * 0.24;
  const sy = horizon - (y - camY) * px * 0.92 + z * 0.35;
  return { sx, sy, sc: clamp(1 - Math.abs(z) * 0.008, 0.7, 1.15) };
}

export function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, view: DrawView, images: Images) {
  const { hole } = view;
  const pal = THEME[hole.theme];
  ctx.save();
  ctx.translate(view.shakeX, view.shakeY);

  const sky = images.sky[hole.theme];
  if (sky) {
    const srcH = Math.floor(sky.height * 0.46);
    ctx.drawImage(sky, 0, 0, sky.width, srcH, 0, 0, w, h * 0.5);
    const fade = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.54);
    fade.addColorStop(0, "rgba(8,17,13,0)");
    fade.addColorStop(0.55, pal.deep + "00");
    fade.addColorStop(1, pal.deep);
    ctx.fillStyle = fade;
    ctx.fillRect(0, h * 0.32, w, h * 0.28);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    g.addColorStop(0, pal.sky);
    g.addColorStop(1, pal.deep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = pal.deep;
  ctx.fillRect(0, h * 0.52, w, h);

  const startX = view.camX - 40;
  const endX = view.camX + w / view.px + 30;
  const step = 3;

  ctx.beginPath();
  let first = true;
  for (let x = startX; x <= endX; x += step) {
    const y = groundY(hole, x);
    const p = project(x, y, 0, view.camX, view.camY, w, h, view.px);
    if (first) {
      ctx.moveTo(p.sx, p.sy);
      first = false;
    } else ctx.lineTo(p.sx, p.sy);
  }
  const last = project(endX, groundY(hole, endX), 0, view.camX, view.camY, w, h, view.px);
  ctx.lineTo(last.sx, h + 20);
  ctx.lineTo(project(startX, 0, 0, view.camX, view.camY, w, h, view.px).sx, h + 20);
  ctx.closePath();
  ctx.fillStyle = pal.dirt;
  ctx.fill();

  ctx.beginPath();
  first = true;
  for (let x = startX; x <= endX; x += step) {
    const y = groundY(hole, x);
    const p = project(x, y, 0, view.camX, view.camY, w, h, view.px);
    if (first) {
      ctx.moveTo(p.sx, p.sy);
      first = false;
    } else ctx.lineTo(p.sx, p.sy);
  }
  for (let x = endX; x >= startX; x -= step) {
    const y = groundY(hole, x);
    const p = project(x, y - 10, 0, view.camX, view.camY, w, h, view.px);
    ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();
  ctx.fillStyle = pal.rough;
  ctx.fill();

  ctx.beginPath();
  first = true;
  for (let x = startX; x <= endX; x += step) {
    const y = groundY(hole, x);
    const fw = fairwayHalf(hole, x);
    const p = project(x, y, 0, view.camX, view.camY, w, h, view.px);
    if (first) {
      ctx.moveTo(p.sx, p.sy - fw * 0.12);
      first = false;
    } else ctx.lineTo(p.sx, p.sy - fw * 0.12);
  }
  for (let x = endX; x >= startX; x -= step) {
    const y = groundY(hole, x);
    const p = project(x, y, 0, view.camX, view.camY, w, h, view.px);
    ctx.lineTo(p.sx, p.sy + 7);
  }
  ctx.closePath();
  const fg = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.7);
  fg.addColorStop(0, pal.fairwayHi);
  fg.addColorStop(1, pal.fairway);
  ctx.fillStyle = fg;
  ctx.fill();

  drawLane(ctx, hole, view, w, h);
  drawApproach(ctx, hole, view, w, h);

  for (const hz of hole.hazards) {
    if (hz.type === "water") {
      drawWater(ctx, hole, hz.x0, hz.x1, view, w, h, pal.water);
    }
    if (hz.type === "bunker" || hz.type === "wash") {
      drawBunker(ctx, hole, hz, view, w, h, pal.sand);
    }
  }
  if (hole.ocean === "R") drawWater(ctx, hole, -10, hole.yards + 40, view, w, h, pal.water, true);

  drawGreen(ctx, hole, view, w, h, pal.green);
  drawPins(ctx, hole, view, w, h);
  drawBanners(ctx, hole, view, w, h);
  drawCart(ctx, hole, view, w, h);

  const trees = [...hole.trees].sort((a, b) => a.z - b.z);
  for (const tr of trees) {
    if (tr.x < startX - 10 || tr.x > endX + 10) continue;
    const gy = groundY(hole, tr.x);
    const p = project(tr.x, gy, tr.z, view.camX, view.camY, w, h, view.px);
    const th = 54 * tr.scale * (view.px / 5.4);
    const tw = 36 * tr.scale * (view.px / 5.4);
    ctx.save();
    ctx.translate(p.sx, p.sy);
    if (tr.flip) ctx.scale(-1, 1);
    if (images.tree) ctx.drawImage(images.tree, -tw / 2, -th, tw, th);
    else {
      ctx.fillStyle = "#2a1810";
      ctx.fillRect(-3, -th * 0.3, 6, th * 0.3);
      ctx.fillStyle = hole.theme === "desert" ? "#6a7a3a" : "#1e4a2c";
      ctx.beginPath();
      ctx.moveTo(0, -th);
      ctx.lineTo(tw / 2, -th * 0.15);
      ctx.lineTo(-tw / 2, -th * 0.15);
      ctx.fill();
    }
    ctx.restore();
  }

  drawGallery(ctx, hole, view, w, h);
  drawFlag(ctx, hole, view, w, h);
  drawYardages(ctx, hole, view, w, h);

  if (view.path && view.path.length > 1) {
    ctx.beginPath();
    ctx.strokeStyle = "rgba(239,230,210,0.55)";
    ctx.lineWidth = 2;
    view.path.forEach((pt, i) => {
      const p = project(pt.x, pt.y, pt.z, view.camX, view.camY, w, h, view.px);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.stroke();
  }

  if (view.showAim) drawAim(ctx, hole, view, w, h);

  drawGolfer(ctx, view, w, h, images);
  drawBall(ctx, view, w, h);

  for (const p of view.particles) {
    const q = project(p.x, p.y, p.z, view.camX, view.camY, w, h, view.px);
    ctx.globalAlpha = p.life / p.max;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawMinimap(ctx, w, h, view);
  ctx.restore();
}

function drawWater(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  x0: number,
  x1: number,
  view: DrawView,
  w: number,
  h: number,
  color: string,
  ocean = false,
) {
  ctx.beginPath();
  let first = true;
  const step = 4;
  for (let x = x0; x <= x1; x += step) {
    const y = ocean ? groundY(hole, x) - 4 : groundY(hole, x) - 1.2;
    const z = ocean ? 22 : 0;
    const p = project(x, y, z, view.camX, view.camY, w, h, view.px);
    if (first) {
      ctx.moveTo(p.sx, p.sy);
      first = false;
    } else ctx.lineTo(p.sx, p.sy);
  }
  const a = project(x1, groundY(hole, x1) - 8, 0, view.camX, view.camY, w, h, view.px);
  const b = project(x0, groundY(hole, x0) - 8, 0, view.camX, view.camY, w, h, view.px);
  ctx.lineTo(a.sx, a.sy + 28);
  ctx.lineTo(b.sx, b.sy + 28);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(200,230,240,0.25)";
  ctx.stroke();
}

function drawBunker(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  hz: BuiltHole["hazards"][number],
  view: DrawView,
  w: number,
  h: number,
  color: string,
) {
  const mid = (hz.x0 + hz.x1) / 2;
  const y = groundY(hole, mid);
  const p = project(mid, y, (hz.z0 + hz.z1) / 2, view.camX, view.camY, w, h, view.px);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy + 4, ((hz.x1 - hz.x0) * view.px) / 2, 10 + (hz.z1 - hz.z0) * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGreen(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
  color: string,
) {
  const y = groundY(hole, hole.green.x);
  const p = project(hole.green.x, y, hole.green.z, view.camX, view.camY, w, h, view.px);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, hole.green.rx * view.px * 0.55, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  const y = groundY(hole, hole.pin.x);
  const p = project(hole.pin.x, y, hole.pin.z, view.camX, view.camY, w, h, view.px);
  const wave = Math.sin(view.time * 3.2) * 0.12;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.rotate(wave);
  const fh = 46 * (view.px / 5.2);
  ctx.strokeStyle = "#efe6d2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -fh);
  ctx.stroke();
  ctx.fillStyle = "#c45c4a";
  ctx.beginPath();
  ctx.moveTo(1, -fh);
  ctx.lineTo(16 + wave * 10, -fh + 7);
  ctx.lineTo(1, -fh + 14);
  ctx.fill();
  ctx.restore();
}

function drawYardages(ctx: CanvasRenderingContext2D, hole: BuiltHole, view: DrawView, w: number, h: number) {
  ctx.fillStyle = "rgba(239,230,210,0.55)";
  ctx.font = "600 11px 'IBM Plex Sans', sans-serif";
  for (const yds of [100, 150, 200, 250]) {
    if (yds > hole.yards - 30) continue;
    const x = hole.yards - yds;
    const p = project(x, groundY(hole, x), 0, view.camX, view.camY, w, h, view.px);
    if (p.sx < 40 || p.sx > w - 40) continue;
    ctx.fillRect(p.sx, p.sy, 1, 8);
    ctx.fillText(`${yds}`, p.sx + 4, p.sy + 18);
  }
}

function drawAim(ctx: CanvasRenderingContext2D, hole: BuiltHole, view: DrawView, w: number, h: number) {
  const aim = (view.aimDeg * Math.PI) / 180;
  ctx.strokeStyle = "rgba(197,212,196,0.7)";
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  const from = project(view.ball.x, groundY(hole, view.ball.x) + 0.4, view.ball.z, view.camX, view.camY, w, h, view.px);
  const toX = view.ball.x + Math.cos(aim) * 48;
  const toZ = view.ball.z + Math.sin(aim) * 48;
  const to = project(toX, groundY(hole, toX) + 0.4, toZ, view.camX, view.camY, w, h, view.px);
  ctx.moveTo(from.sx, from.sy);
  ctx.lineTo(to.sx, to.sy);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawGolfer(ctx: CanvasRenderingContext2D, view: DrawView, w: number, h: number, images: Images) {
  const pos = view.pose === "follow" && view.path?.[0] ? view.path[0] : view.ball;
  const gy = groundY(view.hole, pos.x);
  const p = project(pos.x, gy, pos.z, view.camX, view.camY, w, h, view.px);
  const sheet = view.pose === "swing" || view.pose === "follow" ? images.swing : images.idle;
  const frame =
    view.pose === "swing" || view.pose === "follow"
      ? sheet[clamp(view.poseFrame, 0, Math.max(0, sheet.length - 1))]
      : sheet[clamp(view.poseFrame % Math.max(1, sheet.length), 0, Math.max(0, sheet.length - 1))];
  const gh = 78 * (view.px / 5.4);
  const gw = 56 * (view.px / 5.4);
  if (frame) ctx.drawImage(frame, p.sx - gw * 0.45, p.sy - gh, gw, gh);
  else {
    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(p.sx - 6, p.sy - 34, 12, 34);
    ctx.beginPath();
    ctx.arc(p.sx, p.sy - 40, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx: CanvasRenderingContext2D, view: DrawView, w: number, h: number) {
  const p = project(view.ball.x, view.ball.y + 0.15, view.ball.z, view.camX, view.camY, w, h, view.px);
  const r = 3.4 * (view.px / 5.4) * p.sc;
  ctx.save();
  ctx.fillStyle = "rgba(8,17,13,0.28)";
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy + r * 0.8, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efe6d2";
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(8,17,13,0.35)";
  ctx.beginPath();
  ctx.arc(p.sx - r * 0.25, p.sy - r * 0.15, r * 0.22, 0, Math.PI * 2);
  ctx.arc(p.sx + r * 0.2, p.sy - r * 0.05, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx: CanvasRenderingContext2D, w: number, h: number, view: DrawView) {
  const hole = view.hole;
  const mw = 92;
  const mh = 148;
  const x0 = w - mw - 10;
  const y0 = 10;
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = "rgba(8,17,13,0.72)";
  roundRect(ctx, x0, y0, mw, mh, 8);
  ctx.fill();
  const mapX = (x: number) => x0 + 12 + (x / (hole.yards + 20)) * (mw - 24);
  const mapZ = (z: number) => y0 + mh / 2 + z * 1.6;
  ctx.strokeStyle = "#4e915c";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(mapX(0), mapZ(0));
  for (let x = 0; x <= hole.yards; x += 12) ctx.lineTo(mapX(x), mapZ(centerlineZ(hole, x)));
  ctx.stroke();
  ctx.fillStyle = "#5aa866";
  ctx.beginPath();
  ctx.ellipse(mapX(hole.green.x), mapZ(hole.green.z), 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efe6d2";
  ctx.beginPath();
  ctx.arc(mapX(hole.pin.x), mapZ(hole.pin.z), 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c45c4a";
  for (const pin of hole.pins ?? []) {
    if ((view.world?.pinsDown ?? []).includes(pin.id)) continue;
    ctx.beginPath();
    ctx.arc(mapX(pin.x), mapZ(pin.z), 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#efe6d2";
  ctx.beginPath();
  ctx.arc(mapX(view.ball.x), mapZ(view.ball.z), 3, 0, Math.PI * 2);
  ctx.fill();
  if (view.showAim) {
    const aim = (view.aimDeg * Math.PI) / 180;
    ctx.strokeStyle = "rgba(197,212,196,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mapX(view.ball.x), mapZ(view.ball.z));
    ctx.lineTo(mapX(view.ball.x + Math.cos(aim) * 70), mapZ(view.ball.z + Math.sin(aim) * 18));
    ctx.stroke();
  }
  ctx.restore();
}

const TONE_HEX: Record<string, string> = {
  good: "#7fb892",
  sand: "#c4a574",
  water: "#3a7a94",
  bad: "#d07060",
  cream: "#efe6d2",
  moss: "#9aab9c",
};

function drawSpectator(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sc: number,
  seed: number,
) {
  const shirt = seed > 0.62 ? "#efe6d2" : seed > 0.32 ? "#1a2a44" : "#2e4a3a";
  const pants = seed > 0.5 ? "#3a3228" : "#2a3a2e";
  ctx.fillStyle = pants;
  ctx.fillRect(sx - 3.4 * sc, sy - 13 * sc, 2.6 * sc, 13 * sc);
  ctx.fillRect(sx + 0.6 * sc, sy - 13 * sc, 2.6 * sc, 13 * sc);
  ctx.fillStyle = shirt;
  ctx.fillRect(sx - 4.6 * sc, sy - 26 * sc, 9.2 * sc, 14 * sc);
  ctx.fillStyle = "#c4b48a";
  ctx.beginPath();
  ctx.arc(sx, sy - 30 * sc, 3.8 * sc, 0, Math.PI * 2);
  ctx.fill();
  if (seed > 0.55) {
    ctx.fillStyle = seed > 0.8 ? "#c45c4a" : "#1a2a44";
    ctx.fillRect(sx - 4.4 * sc, sy - 34.4 * sc, 8.8 * sc, 2.4 * sc);
    ctx.fillRect(sx + 2.2 * sc, sy - 33.2 * sc, 4.2 * sc, 1.6 * sc);
  }
}

function drawGallery(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  const fans = view.world?.fans ?? 8;
  const n = Math.min(28, 3 + Math.floor(fans / 9) + (view.world?.major ? 7 : 0));
  if (n <= 0) return;
  const rng = mulberry(hashSeed(hole.yards, hole.par, Math.round(fans)));
  const clusters: { x: number; zSide: number; count: number }[] = [
    { x: 10, zSide: 1, count: Math.ceil(n * 0.35) },
    { x: 14, zSide: -1, count: Math.ceil(n * 0.22) },
    { x: hole.green.x - 12, zSide: 1, count: Math.ceil(n * 0.28) },
    { x: hole.green.x - 6, zSide: -1, count: Math.floor(n * 0.15) },
  ];
  for (const cl of clusters) {
    for (let i = 0; i < cl.count; i++) {
      const x = cl.x + (rng() - 0.5) * 16;
      const fw = fairwayHalf(hole, x);
      const z = cl.zSide * (fw + 7 + rng() * 10);
      const gy = groundY(hole, x);
      const p = project(x, gy, z, view.camX, view.camY, w, h, view.px);
      if (p.sx < -20 || p.sx > w + 20) continue;
      const sc = 0.72 * p.sc * (view.px / 5.4);
      drawSpectator(ctx, p.sx, p.sy, sc, rng());
    }
  }
}

function drawBanners(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  const mark = view.world?.sponsorMark;
  if (!mark) return;
  const fill = TONE_HEX[view.world?.sponsorTone ?? "cream"] ?? "#efe6d2";
  for (const x of [hole.yards * 0.32, hole.yards * 0.58]) {
    const z = fairwayHalf(hole, x) + 10;
    const p = project(x, groundY(hole, x), z, view.camX, view.camY, w, h, view.px);
    if (p.sx < -20 || p.sx > w + 20) continue;
    const bw = 46 * (view.px / 5.4);
    const bh = 16 * (view.px / 5.4);
    ctx.save();
    ctx.fillStyle = fill;
    roundRect(ctx, p.sx - bw / 2, p.sy - bh - 10, bw, bh, 3);
    ctx.fill();
    ctx.fillStyle = "#08110d";
    ctx.font = `700 ${Math.round(10 * (view.px / 5.4))}px 'IBM Plex Sans', sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(mark, p.sx, p.sy - 14);
    ctx.restore();
  }
}

function drawCart(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  if (hole.par === 3 && !view.world?.showCart) return;
  const x = view.world?.showCart ? view.ball.x + 18 : hole.yards * 0.38;
  const z = -fairwayHalf(hole, x) - 8;
  const p = project(x, groundY(hole, x), z, view.camX, view.camY, w, h, view.px);
  if (p.sx < -40 || p.sx > w + 40) return;
  const sc = (view.px / 5.4) * p.sc;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.fillStyle = "rgba(8,17,13,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 22 * sc, 6 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(-12 * sc, -4 * sc, 5 * sc, 0, Math.PI * 2);
  ctx.arc(12 * sc, -4 * sc, 5 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efe6d2";
  ctx.fillRect(-18 * sc, -16 * sc, 36 * sc, 12 * sc);
  ctx.fillStyle = "#2e6a4a";
  ctx.fillRect(-14 * sc, -24 * sc, 28 * sc, 8 * sc);
  ctx.fillStyle = "#c45c4a";
  ctx.fillRect(8 * sc, -20 * sc, 10 * sc, 6 * sc);
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLane(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(239,230,210,0.22)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  const start = 8;
  const end = Math.max(start + 4, hole.green.x - hole.green.rx);
  const step = 6;
  let first = true;
  for (let x = start; x <= end; x += step) {
    const z = centerlineZ(hole, x);
    const p = project(x, groundY(hole, x) + 0.15, z, view.camX, view.camY, w, h, view.px);
    if (first) {
      ctx.moveTo(p.sx, p.sy);
      first = false;
    } else ctx.lineTo(p.sx, p.sy);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawApproach(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  if (view.camX > 36) return;
  ctx.save();
  const boards = 7;
  for (let i = 0; i < boards; i++) {
    const x = -6 + i * 1.15;
    const p0 = project(x, groundY(hole, x) + 0.05, -5.5, view.camX, view.camY, w, h, view.px);
    const p1 = project(x, groundY(hole, x) + 0.05, 5.5, view.camX, view.camY, w, h, view.px);
    ctx.strokeStyle = i % 2 ? "rgba(90,62,36,0.55)" : "rgba(122,84,48,0.5)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPins(
  ctx: CanvasRenderingContext2D,
  hole: BuiltHole,
  view: DrawView,
  w: number,
  h: number,
) {
  const pins = hole.pins ?? [];
  if (!pins.length) return;
  const down = new Set(view.world?.pinsDown ?? []);
  const ordered = [...pins].sort((a, b) => a.z - b.z);
  for (const pin of ordered) {
    const gy = groundY(hole, pin.x);
    const p = project(pin.x, gy, pin.z, view.camX, view.camY, w, h, view.px);
    if (p.sx < -16 || p.sx > w + 16) continue;
    const sc = (view.px / 5.2) * p.sc;
    ctx.save();
    ctx.translate(p.sx, p.sy);
    if (down.has(pin.id)) {
      ctx.rotate(0.9);
      ctx.fillStyle = "rgba(239,230,210,0.85)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * sc, 2.4 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c45c4a";
      ctx.fillRect(-2 * sc, -1.2 * sc, 4 * sc, 2.2 * sc);
    } else {
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.moveTo(-3.2 * sc, 0);
      ctx.lineTo(-4.2 * sc, -18 * sc);
      ctx.lineTo(0, -26 * sc);
      ctx.lineTo(4.2 * sc, -18 * sc);
      ctx.lineTo(3.2 * sc, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c45c4a";
      ctx.fillRect(-3.6 * sc, -14 * sc, 7.2 * sc, 3.2 * sc);
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.arc(0, -26 * sc, 2.4 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(8,17,13,0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 1.5 * sc, 4 * sc, 1.4 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
