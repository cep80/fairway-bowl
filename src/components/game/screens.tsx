import { useState, type ReactNode } from "react";
import {
  Dumbbell,
  Flag,
  Newspaper,
  ShoppingBag,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ARCHETYPES, EVENTS, RIVALS, SHOP, SPONSORS, STAT_LABELS, TRAIN_OPTIONS } from "@/game/data";
import { overall } from "@/game/sim";
import { liveStats, useGame } from "@/game/store";
import { sfx, tap } from "@/game/audio";
import { cn, formatMoney, formatToPar } from "@/lib/utils";
import type { ArchetypeId, StatKey } from "@/game/types";
import { clubOf, fanTitle, sponsorBlock } from "@/game/world";

export function TitleScreen() {
  const career = useGame((s) => s.career);
  const setScreen = useGame((s) => s.setScreen);
  const startRange = useGame((s) => s.startRange);
  const mute = useGame((s) => s.settings.mute);
  const setMute = useGame((s) => s.setMute);

  const go = (fn: () => void) => {
    tap();
    const g = useGame.getState();
    if (!g.hydrated) g.hydrate();
    fn();
  };

  return (
    <div className="relative flex min-h-full flex-col bg-ink text-cream">
      <img
        src="/game/clubhouse.jpg"
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/25" />
      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-lg flex-col justify-end px-5 pt-12 pb-[max(6.5rem,calc(env(safe-area-inset-bottom)+5.5rem))]">
        <p className="text-xs uppercase tracking-[0.28em] text-accent">Tour career</p>
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide sm:text-7xl">
          Fairway
          <br />
          Bowl
        </h1>
        <p className="mt-3 max-w-sm text-sm text-moss">
          Golf mashed with bowling. Bowl a golf ball at the rack. The flag is the pocket. Pins pay extra.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {career && (
            <Button
              size="lg"
              className="relative z-20 font-display text-2xl"
              onClick={() => go(() => setScreen("hub"))}
            >
              Continue · {career.name}
            </Button>
          )}
          <Button
            size="lg"
            variant={career ? "secondary" : "primary"}
            className="relative z-20 font-display text-2xl"
            onClick={() => go(() => setScreen("create"))}
          >
            New career
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="relative z-20"
            onClick={() => go(() => startRange())}
          >
            Driving range
          </Button>
        </div>
        <button
          type="button"
          className="relative z-20 mt-4 flex items-center gap-2 self-start text-xs text-moss"
          onClick={() => {
            tap();
            setMute(!mute);
          }}
        >
          {mute ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          {mute ? "Muted" : "Sound on"}
        </button>
      </div>
    </div>
  );
}

export function CreateScreen() {
  const newCareer = useGame((s) => s.newCareer);
  const setScreen = useGame((s) => s.setScreen);
  const [name, setName] = useState("Rookie");
  const [arch, setArch] = useState<ArchetypeId>("technician");

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-ink px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 text-cream">
      <p className="text-xs uppercase tracking-[0.25em] text-moss">Create golfer</p>
      <h1 className="font-display text-4xl">Take a card</h1>
      <label className="mt-5 text-xs uppercase tracking-wider text-moss" htmlFor="golfer-name">
        Name
      </label>
      <input
        id="golfer-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={18}
        className="mt-1 h-12 rounded-md border border-line bg-panel px-3 text-cream outline-none focus:outline-2 focus:outline-accent"
      />
      <div className="mt-5 grid grid-cols-2 gap-2">
        {(Object.keys(ARCHETYPES) as ArchetypeId[]).map((id) => {
          const a = ARCHETYPES[id];
          const on = id === arch;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                sfx.click();
                setArch(id);
              }}
              className={cn(
                "rounded-lg border p-3 text-left",
                on ? "border-accent bg-panel-2" : "border-line bg-panel",
              )}
            >
              <p className="font-display text-2xl leading-none">{a.label}</p>
              <p className="mt-1 text-xs text-moss">{a.blurb}</p>
            </button>
          );
        })}
      </div>
      <div className="mt-auto flex flex-col gap-2 pt-6">
        <Button
          size="lg"
          className="font-display text-2xl"
          onClick={() => {
            tap();
            newCareer(name, arch);
          }}
        >
          Start week one
        </Button>
        <Button variant="ghost" onClick={() => setScreen("title")}>
          Back
        </Button>
      </div>
    </div>
  );
}

export function HubScreen() {
  const career = useGame((s) => s.career)!;
  const startEvent = useGame((s) => s.startEvent);
  const restWeek = useGame((s) => s.restWeek);
  const setScreen = useGame((s) => s.setScreen);
  const flash = useGame((s) => s.flash);
  const event = EVENTS[(career.week - 1) % EVENTS.length]!;
  const stats = liveStats(career);
  const ovr = overall(stats);
  const club = clubOf(career.clubId);

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-ink text-cream">
      <header className="flex items-end justify-between px-4 pt-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-moss">
            Season {career.season} · Week {career.week}
          </p>
          <h1 className="font-display text-4xl leading-none">{career.name}</h1>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl leading-none tabular-nums">{formatMoney(career.money)}</p>
          <p className="text-xs text-moss">
            World {career.rank} · {career.fans} fans
          </p>
        </div>
      </header>

      {flash && <p className="mx-4 mt-3 rounded-sm bg-panel-2 px-3 py-2 text-sm text-accent">{flash}</p>}

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <section className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-2xl">{ARCHETYPES[career.archetype].label}</p>
            <p className="font-display text-3xl tabular-nums">{ovr}</p>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {(Object.keys(STAT_LABELS) as StatKey[]).map((k) => (
              <div key={k} className="rounded-sm bg-ink-2 px-2 py-1">
                <p className="text-[10px] uppercase tracking-wider text-moss">{STAT_LABELS[k]}</p>
                <p className="font-display text-2xl leading-none tabular-nums">{stats[k]}</p>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs text-moss">
              <span>Energy</span>
              <span className="tabular-nums">{career.energy}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ink">
              <div className="h-full bg-good" style={{ width: `${career.energy}%` }} />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-panel p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-moss">This week</p>
          <h2 className="font-display text-3xl leading-none">
            {event.name}
            {event.major ? <span className="ml-2 text-sand">Major</span> : null}
          </h2>
          <p className="mt-1 text-sm text-moss">
            {event.venue} · {formatMoney(event.purse)} purse · {event.energy} energy
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              size="lg"
              className="font-display text-2xl"
              onClick={() => {
                tap();
                startEvent();
              }}
            >
              Bowl it
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                tap();
                restWeek();
              }}
            >
              Rest
            </Button>
          </div>
        </section>

        <button
          type="button"
          onClick={() => {
            tap();
            setScreen("house");
          }}
          className="w-full overflow-hidden rounded-xl border border-line text-left"
        >
          <div className="relative h-28">
            <img src={club.photo} alt="" className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3">
              <p className="text-xs uppercase tracking-[0.22em] text-moss">The house</p>
              <p className="font-display text-3xl leading-none">{club.short}</p>
            </div>
          </div>
          <div className="flex items-center justify-between bg-panel px-4 py-3 text-sm">
            <span className="text-moss">
              {fanTitle(career.fans)} · {career.fans} fans
            </span>
            <span className="truncate text-cream">{career.sponsor?.name ?? "No ink"}</span>
          </div>
        </button>

        <section className="rounded-xl border border-line bg-panel p-4">
          <p className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-moss">
            <Newspaper className="size-3.5" /> Wire
          </p>
          <ul className="space-y-2">
            {career.news.slice(0, 4).map((n) => (
              <li key={n.id} className="text-sm text-cream">
                <span className="text-faint">W{n.week} · </span>
                {n.text}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <nav className="grid grid-cols-4 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]">
        <NavBtn icon={<Flag className="size-4" />} label="Office" on />
        <NavBtn icon={<ShoppingBag className="size-4" />} label="Bag" onClick={() => { tap(); setScreen("shop"); }} />
        <NavBtn icon={<Dumbbell className="size-4" />} label="Train" onClick={() => { tap(); setScreen("train"); }} />
        <NavBtn icon={<Trophy className="size-4" />} label="Tour" onClick={() => { tap(); setScreen("rankings"); }} />
      </nav>
    </div>
  );
}

function NavBtn({
  icon,
  label,
  on,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  on?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] uppercase tracking-wider", on ? "text-accent" : "text-moss")}
    >
      {icon}
      {label}
    </button>
  );
}

export function RecapScreen() {
  const recap = useGame((s) => s.recap)!;
  const setScreen = useGame((s) => s.setScreen);

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-ink px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 text-cream">
      <p className="text-xs uppercase tracking-[0.25em] text-moss">{recap.eventName}</p>
      <h1 className="font-display text-5xl leading-none">
        {recap.place === 1 ? "Winner" : `T${recap.place}`}
      </h1>
      <p className="mt-2 font-display text-3xl tabular-nums text-accent">
        {formatToPar(recap.toPar)} · {recap.scores.reduce((a, b) => a + b, 0)}
      </p>
      <p className="mt-2 text-sm text-moss">{recap.quote}</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        <Stat label="Check" value={formatMoney(recap.money)} />
        <Stat label="Fans" value={`+${recap.fans}`} />
        <Stat label="Pins" value={formatMoney(recap.pinCash ?? 0)} />
      </div>
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-lg border border-line">
        {recap.field.map((row, i) => (
          <div
            key={row.id}
            className={cn(
              "flex items-center justify-between border-b border-line px-3 py-2 text-sm last:border-0",
              row.id === "you" ? "bg-panel-2" : "bg-panel",
            )}
          >
            <span className="w-8 tabular-nums text-moss">{i + 1}</span>
            <span className="flex-1">{row.name}</span>
            <span className="font-display text-xl tabular-nums">{formatToPar(row.toPar)}</span>
          </div>
        ))}
      </div>
      <Button
        className="mt-4 font-display text-2xl"
        size="lg"
        onClick={() => {
          tap();
          setScreen("hub");
        }}
      >
        Back to the house
      </Button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-panel p-3">
      <p className="text-[10px] uppercase tracking-wider text-moss">{label}</p>
      <p className="font-display text-2xl leading-none">{value}</p>
    </div>
  );
}

export function ShopScreen() {
  const career = useGame((s) => s.career)!;
  const buy = useGame((s) => s.buy);
  const setScreen = useGame((s) => s.setScreen);
  const flash = useGame((s) => s.flash);

  return (
    <Shell title="The bag" money={career.money} onBack={() => setScreen("hub")} flash={flash}>
      <div className="space-y-2">
        {SHOP.map((item) => {
          const owned = career.owned.includes(item.id);
          const equipped =
            item.slot !== "consumable" && career.equipment[item.slot] === item.id;
          return (
            <div key={item.id} className="flex items-center gap-3 rounded-lg border border-line bg-panel p-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-2xl leading-none">{item.name}</p>
                  <p className="font-display text-xl tabular-nums text-moss">
                    {item.cost ? formatMoney(item.cost) : "$0"}
                  </p>
                </div>
                <p className="mt-1 text-xs text-moss">{item.blurb}</p>
              </div>
              {equipped ? (
                <span className="shrink-0 text-xs uppercase tracking-wider text-good">In bag</span>
              ) : (
                <Button
                  size="sm"
                  variant={owned ? "secondary" : "primary"}
                  onClick={() => {
                    tap();
                    buy(item.id);
                  }}
                >
                  {owned ? "Equip" : item.cost ? "Buy" : "Take"}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}

export function TrainScreen() {
  const career = useGame((s) => s.career)!;
  const train = useGame((s) => s.train);
  const setScreen = useGame((s) => s.setScreen);
  const flash = useGame((s) => s.flash);
  const club = clubOf(career.clubId);

  return (
    <Shell title="Work" money={career.money} onBack={() => setScreen("hub")} flash={flash}>
      <p className="mb-3 text-sm text-moss">
        Energy {career.energy}. {club.trainDiscount ? `${Math.round(club.trainDiscount * 100)}% member rate.` : "Muni rates."} Training burns a week.
      </p>
      <div className="space-y-2">
        {TRAIN_OPTIONS.map((opt) => {
          const cost = Math.round(opt.cost * (1 - club.trainDiscount));
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                tap();
                train(opt.id);
              }}
              className="w-full rounded-lg border border-line bg-panel p-3 text-left"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-2xl leading-none">{opt.name}</p>
                <p className="font-display text-xl tabular-nums text-moss">{formatMoney(cost)}</p>
              </div>
              <p className="mt-1 text-xs text-moss">{opt.blurb}</p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-faint">
                {STAT_LABELS[opt.stat]} · {opt.energy} energy
              </p>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

export function RankingsScreen() {
  const career = useGame((s) => s.career)!;
  const setScreen = useGame((s) => s.setScreen);
  const resetCareer = useGame((s) => s.resetCareer);
  const youOvr = overall(liveStats(career));
  const field = [
    { id: "you", name: career.name, ovr: youOvr, rank: career.rank },
    ...RIVALS.map((r, i) => ({
      id: r.id,
      name: r.name,
      ovr: overall(r.stats),
      rank: 4 + i * 7,
    })),
  ].sort((a, b) => a.rank - b.rank);

  return (
    <Shell title="The tour" money={career.money} onBack={() => setScreen("hub")}>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <Stat label="World" value={`${career.rank}`} />
        <Stat label="Wins" value={`${career.wins}`} />
        <Stat label="Season" value={formatMoney(career.seasonMoney)} />
      </div>
      <Button className="mb-3 w-full" variant="secondary" onClick={() => { tap(); setScreen("sponsors"); }}>
        Ink · {career.sponsor?.name ?? "unsigned"}
      </Button>
      <Button className="mb-4 w-full" variant="ghost" onClick={() => { tap(); setScreen("house"); }}>
        The house
      </Button>
      <p className="mb-2 text-xs uppercase tracking-[0.22em] text-moss">Field</p>
      <div className="overflow-hidden rounded-lg border border-line">
        {field.slice(0, 12).map((row) => (
          <div
            key={row.id}
            className={cn(
              "flex items-center justify-between border-b border-line px-3 py-2 text-sm last:border-0",
              row.id === "you" ? "bg-panel-2" : "bg-panel",
            )}
          >
            <span className="w-8 tabular-nums text-moss">{row.rank}</span>
            <span className="flex-1">{row.name}</span>
            <span className="font-display text-xl tabular-nums">{row.ovr}</span>
          </div>
        ))}
      </div>
      <p className="mb-2 mt-4 text-xs uppercase tracking-[0.22em] text-moss">Calendar</p>
      <div className="space-y-1">
        {EVENTS.map((ev) => (
          <div
            key={ev.id}
            className={cn(
              "flex items-center justify-between rounded-md px-3 py-2 text-sm",
              ev.week === career.week ? "bg-panel-2 text-accent" : "bg-panel text-cream",
            )}
          >
            <span>
              W{ev.week} · {ev.name}
              {ev.major ? " · Major" : ""}
            </span>
            <span className="tabular-nums text-moss">{formatMoney(ev.purse)}</span>
          </div>
        ))}
      </div>
      <Button
        className="mt-6"
        variant="ghost"
        onClick={() => {
          tap();
          resetCareer();
        }}
      >
        Retire
      </Button>
    </Shell>
  );
}

export function SponsorsScreen() {
  const career = useGame((s) => s.career)!;
  const setScreen = useGame((s) => s.setScreen);
  const sign = useGame((s) => s.signSponsor);
  const drop = useGame((s) => s.dropSponsor);
  const flash = useGame((s) => s.flash);

  return (
    <Shell title="Sponsors" money={career.money} onBack={() => setScreen("rankings")} flash={flash}>
      <p className="mb-3 text-sm text-moss">
        Weekly check plus a bonus if you hit the brief. The gallery has to know your name first.
      </p>
      <div className="space-y-2">
        {SPONSORS.map((sp) => {
          const on = career.sponsor?.id === sp.id;
          const blocked = sponsorBlock(career, sp);
          return (
            <div key={sp.id} className="rounded-lg border border-line bg-panel p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-2xl leading-none">{sp.name}</p>
                <p className="font-display text-xl tabular-nums text-moss">{formatMoney(sp.weekly)}/wk</p>
              </div>
              <p className="mt-1 text-xs text-moss">{sp.task}</p>
              {on ? (
                <Button className="mt-3" size="sm" variant="secondary" onClick={() => { tap(); drop(); }}>
                  Drop
                </Button>
              ) : (
                <Button
                  className="mt-3"
                  size="sm"
                  disabled={!!blocked}
                  onClick={() => {
                    tap();
                    sign(sp.id);
                  }}
                >
                  {blocked ?? "Sign"}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}

function Shell({
  title,
  money,
  onBack,
  flash,
  children,
}: {
  title: string;
  money: number;
  onBack: () => void;
  flash?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-ink text-cream">
      <header className="flex items-end justify-between px-4 pt-6">
        <div>
          <button
            type="button"
            onClick={() => {
              tap();
              onBack();
            }}
            className="text-xs uppercase tracking-[0.25em] text-moss"
          >
            Back
          </button>
          <h1 className="font-display text-4xl leading-none">{title}</h1>
        </div>
        <p className="font-display text-3xl tabular-nums">{formatMoney(money)}</p>
      </header>
      {flash ? <p className="mx-4 mt-3 rounded-sm bg-panel-2 px-3 py-2 text-sm text-accent">{flash}</p> : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
        <Button className="mt-4" variant="ghost" onClick={() => { tap(); onBack(); }}>
          Back
        </Button>
      </div>
    </div>
  );
}
