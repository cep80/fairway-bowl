import { useEffect, useRef } from "react";
import { expLerp } from "@/lib/utils";
import { drawScene, loadImages, type Images, type Particle } from "@/game/render";
import type { BuiltHole, Lie, ShotResult, Vec3, WorldView } from "@/game/types";

type Props = {
  hole: BuiltHole;
  ball: Vec3;
  lie: Lie;
  aimDeg: number;
  showAim: boolean;
  playback: ShotResult | null;
  putting: boolean;
  shakeOn: boolean;
  world?: WorldView;
  onImpact: (result: ShotResult) => void;
  onDone: (result: ShotResult) => void;
};

export function HoleCanvas({
  hole,
  ball,
  lie,
  aimDeg,
  showAim,
  playback,
  putting,
  shakeOn,
  world,
  onImpact,
  onDone,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Images | null>(null);
  const stateRef = useRef({
    hole,
    ball,
    lie,
    aimDeg,
    showAim,
    playback,
    putting,
    shakeOn,
    world,
  });
  stateRef.current = { hole, ball, lie, aimDeg, showAim, playback, putting, shakeOn, world };
  const cbRef = useRef({ onImpact, onDone });
  cbRef.current = { onImpact, onDone };

  useEffect(() => {
    let cancelled = false;
    void loadImages().then((imgs) => {
      if (!cancelled) imagesRef.current = imgs;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let time = 0;
    let camX = ball.x - 14;
    let camY = 2;
    let pose: "idle" | "swing" | "follow" = "idle";
    let poseFrame = 0;
    let poseT = 0;
    let flyT = 0;
    let launched = false;
    let finished = false;
    let trauma = 0;
    let particles: Particle[] = [];
    let currentPlayback: ShotResult | null = null;
    let ballPos: Vec3 = { ...ball };

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      time += dt;
      const s = stateRef.current;
      const images = imagesRef.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (s.playback !== currentPlayback) {
        currentPlayback = s.playback;
        launched = false;
        finished = false;
        flyT = 0;
        poseT = 0;
        poseFrame = 0;
        if (s.playback) pose = "swing";
        else {
          pose = "idle";
          ballPos = { ...s.ball };
        }
      }

      if (!s.playback) {
        pose = "idle";
        poseT += dt;
        if (poseT > 0.16) {
          poseT = 0;
          poseFrame = (poseFrame + 1) % 4;
        }
        ballPos = { ...s.ball };
      } else if (pose === "swing") {
        poseT += dt;
        const step = s.playback.contact.includes("putt") ? 0.055 : 0.07;
        if (poseT > step) {
          poseT = 0;
          poseFrame += 1;
        }
        const impactAt = 4;
        if (!launched && poseFrame >= impactAt) {
          launched = true;
          cbRef.current.onImpact(s.playback);
          trauma = Math.min(1, trauma + (s.playback.quality > 0.85 ? 0.55 : 0.28));
          burst(particles, ballPos, s.playback);
        }
        if (poseFrame >= 5) {
          pose = "follow";
          poseFrame = 5;
        }
        ballPos = { ...s.ball };
      } else if (s.playback && launched) {
        flyT += dt;
        const path = s.playback.path;
        const dur = Math.min(2.5, Math.max(0.4, path.length * s.playback.dt * 0.48));
        const u = Math.min(1, flyT / dur);
        const idx = Math.min(path.length - 1, Math.floor(u * (path.length - 1)));
        const a = path[idx]!;
        const b = path[Math.min(path.length - 1, idx + 1)]!;
        const frac = u * (path.length - 1) - idx;
        ballPos = {
          x: a.x + (b.x - a.x) * frac,
          y: a.y + (b.y - a.y) * frac,
          z: a.z + (b.z - a.z) * frac,
        };
        if (u >= 1 && !finished) {
          finished = true;
          ballPos = { ...s.playback.final };
          if (s.playback.holed) trauma = Math.min(1, trauma + 0.4);
          cbRef.current.onDone(s.playback);
        }
      }

      const px = s.putting ? 11.5 : 5.35;
      const look = launched ? 22 : 12;
      const targetX = ballPos.x - look;
      const targetY = Math.max(-2, ballPos.y * 0.25);
      camX = expLerp(camX, targetX, 4.2, dt);
      camY = expLerp(camY, targetY, 3.2, dt);
      trauma = Math.max(0, trauma - dt * 1.8);
      const shake = s.shakeOn ? trauma * trauma : 0;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const shakeX = reduced || !s.shakeOn ? 0 : (Math.random() * 2 - 1) * shake * 10;
      const shakeY = reduced || !s.shakeOn ? 0 : (Math.random() * 2 - 1) * shake * 7;

      particles = particles.filter((p) => {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 18 * dt;
        return p.life > 0;
      });

      ctx.clearRect(0, 0, w, h);
      if (images) {
        drawScene(
          ctx,
          w,
          h,
          {
            hole: s.hole,
            ball: ballPos,
            lie: s.lie,
            aimDeg: s.aimDeg,
            pose,
            poseFrame,
            time,
            path: launched && currentPlayback ? currentPlayback.path.slice(0, Math.max(2, Math.floor((flyT / 0.01) * 0.4))) : null,
            showAim: s.showAim && !currentPlayback,
            camX,
            camY,
            shakeX,
            shakeY,
            px,
            particles,
            world: s.world,
          },
          images,
        );
      } else {
        ctx.fillStyle = "#08110d";
        ctx.fillRect(0, 0, w, h);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full touch-none bg-ink"
      aria-label={`${hole.name}, par ${hole.par}`}
    />
  );
}

function burst(particles: Particle[], ball: Vec3, result: ShotResult) {
  const n = result.contact.includes("putt") ? 4 : 14;
  for (let i = 0; i < n; i++) {
    particles.push({
      x: ball.x,
      y: ball.y + 0.4,
      z: ball.z,
      vx: (Math.random() - 0.3) * 18,
      vy: 4 + Math.random() * 10,
      life: 0.35 + Math.random() * 0.35,
      max: 0.7,
      color: result.lie === "bunker" ? "#cbb07a" : result.lie === "water" ? "#8ec4d4" : "#7a9a6a",
      size: 1.5 + Math.random() * 2,
    });
  }
}
