import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Flag, Pause, Volume2, VolumeX, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoleCanvas } from "./HoleCanvas";
import { CLUBS, CART_DRINKS, EVENTS } from "@/game/data";
import { caddieLine, recommendClub, scoreName, simulateShot, windDirLabel, yardsToPin } from "@/game/sim";
import { liveStats, useGame } from "@/game/store";
import { sfx, unlockAudio } from "@/game/audio";
import { cn, formatMoney, formatToPar } from "@/lib/utils";
import type { CartHand, Club, ShotResult } from "@/game/types";
import { cartOf, homeTurf } from "@/game/world";

export function PlayView() {
  const live = useGame((s) => s.live)!;
  const career = useGame((s) => s.career);
  const settings = useGame((s) => s.settings);
  const applyShot = useGame((s) => s.applyShot);
  const nextHole = useGame((s) => s.nextHole);
  const finishRangeHole = useGame((s) => s.finishRangeHole);
  const setScreen = useGame((s) => s.setScreen);
  const setMute = useGame((s) => s.setMute);
  const closeRound = useGame((s) => s.closeRound);
  const buyDrink = useGame((s) => s.buyDrink);
  const waveCart = useGame((s) => s.waveCart);

  const hole = live.holes[live.holeIndex]!;
  const stats = career ? liveStats(career) : {
    drive: 62, iron: 62, wedge: 62, putt: 62, focus: 62, clutch: 62, stamina: 62,
  };
  const energy = career?.energy ?? 90;

  const rec = useMemo(
    () => recommendClub(hole, live.ball, live.lie, stats),
    [hole, live.ball, live.lie, stats],
  );

  const [clubId, setClubId] = useState(rec.id);
  const [aim, setAim] = useState(0);
  const [playback, setPlayback] = useState<ShotResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const meterRef = useRef<Meter>({ phase: "ready" });
  const [, bump] = useState(0);
  const resultRef = useRef<ShotResult | null>(null);

  useEffect(() => {
    setClubId(rec.id);
    setAim(0);
    setPlayback(null);
    setBusy(false);
    meterRef.current = { phase: "ready" };
    bump((n) => n + 1);
  }, [live.holeIndex, live.lie, rec.id, live.strokes]);

  const club = CLUBS.find((c) => c.id === clubId) ?? rec;
  const putting = live.lie === "green" || club.putter;
  const clubs = CLUBS.filter((c) => {
    if (live.lie === "green") return !!c.putter;
    if (c.putter) return false;
    if (live.lie === "bunker" && (c.id === "dr" || c.id === "3w")) return false;
    return true;
  });

  const advice = caddieLine(hole, live.ball, live.lie, stats, club);
  const dist = yardsToPin(hole, live.ball);
  const toPar = live.scores.reduce((a, s, i) => a + (s - live.holes[i]!.par), 0);
  const event = EVENTS.find((e) => e.id === live.eventId);
  const turf = !!(career && event && homeTurf(career, event.theme));
  const cartHand = live.cartOffer ? cartOf(live.cartOffer.handId) : null;

  const startOrLock = () => {
    try {
      unlockAudio();
    } catch {
      /* ignore */
    }
    if (paused || busy || live.holeComplete) return;
    const m = meterRef.current;
    if (m.phase === "ready") {
      sfx.click();
      meterRef.current = { phase: "power", t: 0, value: 0 };
      bump((n) => n + 1);
      return;
    }
    if (m.phase === "power") {
      sfx.click();
      meterRef.current = { phase: "timing", t: 0, power: m.value, cursor: 0 };
      bump((n) => n + 1);
      return;
    }
    if (m.phase === "timing") fire(m.power, m.cursor, club);
  };

  const fire = (power: number, cursor: number, used: Club) => {
    const sweet = 0.07 + stats.focus / 900;
    const err = (cursor - 0.5) / 0.5;
    const timing = Math.abs(err) < sweet ? err * 0.15 : err;
    const result = simulateShot({
      hole,
      start: live.ball,
      lie: live.lie,
      club: used,
      power,
      timing,
      aimDeg: aim,
      stats,
      energy,
      downPins: live.pinsDown ?? [],
    });
    resultRef.current = result;
    setBusy(true);
    setPlayback(result);
    meterRef.current = { phase: "ready" };
    sfx.whoosh();
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const m = meterRef.current;
      const speed = (club.meter * (1.2 - stats.focus / 400) * (energy < 40 ? 1.12 : 1)) * (putting ? 0.7 : 1);
      if (m.phase === "power") {
        m.t += dt * speed;
        const cyc = m.t % 2;
        m.value = (cyc < 1 ? cyc : 2 - cyc) * 1.12;
        bump((n) => n + 1);
      } else if (m.phase === "timing") {
        m.t += dt * speed * 1.15;
        const cyc = m.t % 2;
        m.cursor = cyc < 1 ? cyc : 2 - cyc;
        bump((n) => n + 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [club.meter, energy, putting, stats.focus]);

  const startRef = useRef(startOrLock);
  startRef.current = startOrLock;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        startRef.current();
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") setAim((a) => Math.max(-18, a - 1));
      if (e.code === "ArrowRight" || e.code === "KeyD") setAim((a) => Math.min(18, a + 1));
      if (e.code === "Escape") setPaused((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const meter = meterRef.current;
  const swingLabel =
    meter.phase === "ready" ? "Bowl" : meter.phase === "power" ? "Set speed" : "Set hook";

  return (
    <div className="flex h-dvh flex-col bg-ink text-cream">
      <header className="relative z-10 flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-sm border border-line bg-panel"
          onClick={() => {
            unlockAudio();
            sfx.ui();
            setPaused(true);
          }}
          aria-label="Pause"
        >
          <Pause className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none tracking-wide">
            {live.practice ? "Range" : `Hole ${live.holeIndex + 1}`}
            <span className="ml-2 text-moss">Par {hole.par}</span>
          </p>
          <p className="truncate text-xs text-moss">
            {hole.name} · {hole.yards}y · shot {live.strokes + 1}
          </p>
        </div>
        <div className="rounded-sm border border-line bg-panel px-2 py-1 text-right">
          <p className="font-display text-2xl leading-none tabular-nums">{live.practice ? "—" : formatToPar(toPar)}</p>
          <p className="text-[10px] uppercase tracking-wider text-moss">
            {live.practice ? "practice" : "round"}
          </p>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <HoleCanvas
          hole={hole}
          ball={live.ball}
          lie={live.lie}
          aimDeg={aim}
          showAim={!busy && !live.holeComplete}
          playback={playback}
          putting={!!putting}
          shakeOn={settings.shake}
          world={{
            fans: career?.fans ?? 8,
            major: event?.major ?? false,
            sponsorMark: career?.sponsor?.mark ?? null,
            sponsorTone: career?.sponsor?.tone ?? null,
            showCart: !!live.cartOffer,
            pinsDown: live.pinsDown ?? [],
          }}
          onImpact={(r) => {
            if (r.pinsDown?.length) sfx.pins();
            else if (r.contact.includes("putt")) sfx.putt();
            else sfx.impact(r.quality);
          }}
          onDone={(r) => {
            if (r.pinsDown?.length >= 10) sfx.crowd();
            if (r.holed) {
              sfx.cup();
              if (!r.gimme) sfx.crowd();
            } else if (r.lie === "water") sfx.splash();
            else if (r.lie === "bunker") sfx.sand();
            else sfx.land();
            applyShot(r);
            setPlayback(null);
            setBusy(false);
            resultRef.current = r;
          }}
        />

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          <Chip>
            <Wind className="size-3.5" />
            {hole.wind.speed | 0} {windDirLabel(hole.wind.dirDeg)}
          </Chip>
          <Chip>
            <Flag className="size-3.5" />
            {dist < 30 ? dist.toFixed(1) : Math.round(dist)} yds · {live.lie}
          </Chip>
          {turf ? <Chip>Home turf</Chip> : null}
          <Chip>Pins {(live.pinsDown ?? []).length}/10</Chip>
          <PinDeck down={live.pinsDown ?? []} />
        </div>
      </div>

      {!live.holeComplete && (
        <div className="border-t border-line bg-ink-2/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          <p className="mb-2 line-clamp-2 text-xs text-moss">{advice}</p>
          <div className="mb-2 flex items-center gap-2">
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-sm border border-line bg-panel"
              onClick={() => setAim((a) => Math.max(-18, a - 1))}
              aria-label="Aim left"
            >
              <ChevronLeft className="size-5" />
            </button>
            <p className="w-16 text-center font-display text-2xl leading-none tabular-nums">
              {aim === 0 ? "0°" : aim < 0 ? `${-aim}° L` : `${aim}° R`}
            </p>
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-sm border border-line bg-panel"
              onClick={() => setAim((a) => Math.min(18, a + 1))}
              aria-label="Aim right"
            >
              <ChevronRight className="size-5" />
            </button>
            <div className="min-w-0 flex-1 overflow-x-auto">
              <div className="flex gap-1">
                {clubs.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setClubId(c.id);
                    }}
                    className={cn(
                      "h-11 min-w-11 rounded-sm border px-2 font-display text-lg leading-none",
                      c.id === club.id
                        ? "border-accent bg-accent text-accent-fg"
                        : "border-line bg-panel text-cream",
                    )}
                  >
                    {c.short}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <MeterBar meter={meter} focus={stats.focus} />

          <Button className="mt-2 w-full font-display text-2xl tracking-wide" size="lg" onClick={startOrLock} disabled={busy}>
            {swingLabel}
          </Button>
        </div>
      )}

      {live.holeComplete && cartHand && (
        <CartStop
          hand={cartHand}
          onBuy={(id) => {
            sfx.ui();
            buyDrink(id, true);
          }}
          onWave={() => {
            sfx.ui();
            waveCart();
          }}
        />
      )}

      {live.holeComplete && !live.cartOffer && (
        <HoleBanner
          par={hole.par}
          strokes={live.strokes}
          practice={live.practice}
          last={live.roundComplete}
          comment={live.lastComment}
          pins={live.pinsDown?.length ?? 0}
          pinCash={live.pinCash ?? 0}
          onContinue={() => {
            sfx.ui();
            if (live.practice) finishRangeHole();
            else if (live.roundComplete) closeRound();
            else nextHole();
          }}
        />
      )}

      {paused && (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-ink/70 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-xl border border-line bg-panel p-5 shadow-soft">
            <h2 className="font-display text-3xl">Paused</h2>
            <p className="mt-1 text-sm text-moss">The field will wait. Barely.</p>
            <div className="mt-4 flex flex-col gap-2">
              <Button onClick={() => setPaused(false)}>Resume</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setMute(!settings.mute);
                  unlockAudio();
                }}
              >
                {settings.mute ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                {settings.mute ? "Sound off" : "Sound on"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setPaused(false);
                  if (live.practice) setScreen(career ? "hub" : "title");
                  else {
                    useGame.setState({ live: null, screen: "hub" });
                    useGame.getState().persist();
                  }
                }}
              >
                Walk off
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type Meter =
  | { phase: "ready" }
  | { phase: "power"; t: number; value: number }
  | { phase: "timing"; t: number; power: number; cursor: number };

function MeterBar({ meter, focus }: { meter: Meter; focus: number }) {
  const sweet = 0.07 + focus / 900;
  return (
    <div className="relative h-10 overflow-hidden rounded-md border border-line bg-ink">
      <div
        className="absolute inset-y-1 rounded-sm bg-good/30"
        style={{ left: `${(0.5 - sweet) * 100}%`, width: `${sweet * 2 * 100}%` }}
      />
      {meter.phase === "power" && (
        <div
          className="absolute inset-y-0 bg-accent/80"
          style={{ width: `${Math.min(100, (meter.value / 1.12) * 100)}%` }}
        />
      )}
      {meter.phase === "timing" && (
        <div
          className="absolute top-0 h-full w-0.5 bg-cream"
          style={{ left: `${meter.cursor * 100}%` }}
        />
      )}
      {meter.phase === "ready" && (
        <p className="relative z-10 flex h-full items-center justify-center text-xs text-moss">
          Power, then hook. Flag is the pocket.
        </p>
      )}
      {meter.phase === "power" && (
        <p className="relative z-10 flex h-full items-center justify-end pr-3 font-display text-xl tabular-nums">
          {Math.round(Math.min(100, (meter.value / 1.12) * 100))}
        </p>
      )}
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-sm border border-line bg-ink/70 px-2 py-1 text-[11px] uppercase tracking-wider text-cream backdrop-blur-sm">
      {children}
    </span>
  );
}

function PinDeck({ down }: { down: number[] }) {
  const gone = new Set(down);
  const rows = [[6, 7, 8, 9], [3, 4, 5], [1, 2], [0]];
  return (
    <div className="pointer-events-none mt-1 flex flex-col items-center gap-0.5 rounded-sm border border-line bg-ink/70 px-2 py-1.5 backdrop-blur-sm">
      {rows.map((row) => (
        <div key={row.join("-")} className="flex gap-0.5">
          {row.map((id) => (
            <span
              key={id}
              className={cn(
                "block size-2 rounded-full",
                gone.has(id) ? "bg-faint/40" : "bg-cream",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function HoleBanner({
  par,
  strokes,
  practice,
  last,
  comment,
  pins,
  pinCash,
  onContinue,
}: {
  par: number;
  strokes: number;
  practice: boolean;
  last: boolean;
  comment: string;
  pins: number;
  pinCash: number;
  onContinue: () => void;
}) {
  const diff = strokes - par;
  return (
    <div className="border-t border-line bg-panel px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
      <p className="font-display text-4xl leading-none tracking-wide">
        {pins >= 10 && strokes <= 1 ? "Strike" : scoreName(diff)}
      </p>
      <p className="mt-1 font-display text-2xl tabular-nums text-moss">
        {strokes} on a par {par}
        {pins ? ` · ${pins}/10 pins` : ""}
      </p>
      <p className="mt-2 text-sm text-cream">{comment}</p>
      {pinCash > 0 ? (
        <p className="mt-1 text-xs uppercase tracking-wider text-sand">Pin money {formatMoney(pinCash)}</p>
      ) : null}
      <Button className="mt-4 w-full font-display text-xl" onClick={onContinue}>
        {practice ? "Hit another" : last ? "To the house" : "Next hole"}
      </Button>
    </div>
  );
}

function CartStop({
  hand,
  onBuy,
  onWave,
}: {
  hand: CartHand;
  onBuy: (id: string) => void;
  onWave: () => void;
}) {
  return (
    <div className="border-t border-line bg-panel px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
      <div className="flex gap-3">
        <img
          src={hand.photo}
          alt=""
          className="h-24 w-16 shrink-0 rounded-md object-cover object-top"
        />
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.22em] text-moss">Beverage cart</p>
          <h2 className="font-display text-3xl leading-none">{hand.name}</h2>
          <p className="mt-1 text-sm text-cream">{hand.line}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {CART_DRINKS.map((d) => (
          <Button
            key={d.id}
            size="sm"
            variant={d.cost === 0 ? "secondary" : "primary"}
            onClick={() => onBuy(d.id)}
          >
            {d.name}
            <span className="text-xs opacity-70">{d.cost === 0 ? "free" : formatMoney(d.cost)}</span>
          </Button>
        ))}
      </div>
      <Button className="mt-2 w-full" variant="ghost" onClick={onWave}>
        Wave off
      </Button>
    </div>
  );
}

