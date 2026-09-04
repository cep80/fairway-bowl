import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CART_CREW, CART_DRINKS, COUNTRY_CLUBS, FAN_GIGS, SPONSORS } from "@/game/data";
import { liveStats, useGame } from "@/game/store";
import { sfx, tap } from "@/game/audio";
import { cn, formatMoney } from "@/lib/utils";
import { clubOf, fanTitle, joinBlock, sponsorBlock } from "@/game/world";

type Tab = "club" | "cart" | "fans" | "ink";

export function HouseScreen() {
  const career = useGame((s) => s.career)!;
  const setScreen = useGame((s) => s.setScreen);
  const flash = useGame((s) => s.flash);
  const joinClub = useGame((s) => s.joinClub);
  const buyDrink = useGame((s) => s.buyDrink);
  const setFavoriteCart = useGame((s) => s.setFavoriteCart);
  const runGig = useGame((s) => s.runGig);
  const sign = useGame((s) => s.signSponsor);
  const [tab, setTab] = useState<Tab>("club");
  const club = clubOf(career.clubId);
  const stats = liveStats(career);

  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col bg-ink text-cream">
      <header className="relative h-36 shrink-0 overflow-hidden">
        <img src={club.photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20" />
        <div className="relative flex h-full flex-col justify-between px-4 pb-3 pt-6">
          <button
            type="button"
            onClick={() => setScreen("hub")}
            className="self-start text-xs uppercase tracking-wider text-cream/80"
          >
            Back
          </button>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-moss">The house</p>
              <h1 className="font-display text-4xl leading-none">{club.short}</h1>
            </div>
            <p className="font-display text-2xl tabular-nums">{formatMoney(career.money)}</p>
          </div>
        </div>
      </header>

      {flash ? <p className="mx-4 mt-3 rounded-sm bg-panel-2 px-3 py-2 text-sm text-accent">{flash}</p> : null}

      <div className="mx-4 mt-3 grid grid-cols-4 gap-1 rounded-md bg-ink-2 p-1">
        {(["club", "cart", "fans", "ink"] as Tab[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              sfx.click();
              setTab(id);
            }}
            className={cn(
              "h-10 rounded-sm text-xs uppercase tracking-wider",
              tab === id ? "bg-panel-2 text-accent" : "text-moss",
            )}
          >
            {id === "ink" ? "Ink" : id === "club" ? "Club" : id === "cart" ? "Cart" : "Fans"}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {tab === "club" && (
          <div className="space-y-2">
            <p className="text-sm text-moss">
              {club.blurb} {club.perk} Dues {club.dues ? `${formatMoney(club.dues)}/wk` : "none"}.
            </p>
            {COUNTRY_CLUBS.map((c) => {
              const home = career.clubId === c.id;
              const block = joinBlock(career, c);
              return (
                <article key={c.id} className="overflow-hidden rounded-lg border border-line bg-panel">
                  <div className="relative h-24">
                    <img src={c.photo} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-panel to-transparent" />
                    <p className="absolute bottom-2 left-3 font-display text-2xl leading-none">{c.name}</p>
                  </div>
                  <div className="flex items-start justify-between gap-3 p-3">
                    <div>
                      <p className="text-xs text-moss">
                        {c.city} · {c.theme}
                        {c.join > 0 ? ` · ${formatMoney(c.join)} in` : ""}
                      </p>
                      <p className="mt-1 text-sm text-cream">{c.perk}</p>
                      {block && !home ? <p className="mt-1 text-xs text-faint">{block}</p> : null}
                    </div>
                    <Button
                      size="sm"
                      variant={home ? "secondary" : "primary"}
                      disabled={home || !!block}
                      onClick={() => {
                        tap();
                        joinClub(c.id);
                      }}
                    >
                      {home ? "Home" : c.join ? formatMoney(c.join) : "Join"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === "cart" && (
          <div className="space-y-3">
            <p className="text-sm text-moss">
              They roll up on the back nine. A drink puts energy back. After a few stops, pick a favorite.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CART_CREW.map((hand) => {
                const fav = career.favoriteCartId === hand.id;
                return (
                  <button
                    key={hand.id}
                    type="button"
                    onClick={() => {
                      tap();
                      setFavoriteCart(hand.id);
                    }}
                    className={cn(
                      "overflow-hidden rounded-lg border text-left",
                      fav ? "border-accent bg-panel-2" : "border-line bg-panel",
                    )}
                  >
                    <img src={hand.photo} alt="" className="h-36 w-full object-cover object-top" />
                    <div className="p-2">
                      <p className="font-display text-xl leading-none">{hand.short}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-moss">{hand.line}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-faint">
                        {fav ? "Your cart" : career.cartFavors < 4 ? "Earn a round" : "Tap to pin"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="pt-1 text-xs uppercase tracking-[0.22em] text-moss">Lounge</p>
            <ul className="space-y-2">
              {CART_DRINKS.map((d) => (
                <li key={d.id} className="flex items-center justify-between rounded-lg border border-line bg-panel p-3">
                  <div>
                    <p className="font-display text-2xl leading-none">{d.name}</p>
                    <p className="text-xs text-moss">
                      {d.blurb} · +{d.energy} energy
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      tap();
                      buyDrink(d.id, false);
                    }}
                  >
                    {d.cost === 0 ? "Free" : formatMoney(d.cost)}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "fans" && (
          <div className="space-y-3">
            <section className="rounded-xl border border-line bg-panel p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-moss">{fanTitle(career.fans)}</p>
              <p className="font-display text-5xl leading-none tabular-nums">{career.fans}</p>
              <p className="mt-1 text-sm text-moss">
                Gallery on the tee. Bigger numbers unlock better ink and the clubs that vote.
              </p>
              <p className="mt-2 text-xs text-faint">
                Clutch {stats.clutch} with this gallery. Energy {career.energy}.
              </p>
            </section>
            <ul className="space-y-2">
              {FAN_GIGS.map((g) => {
                const locked = !!(g.needClub && career.clubId === "muni");
                return (
                  <li key={g.id} className="rounded-lg border border-line bg-panel p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-2xl leading-none">{g.name}</p>
                        <p className="mt-1 text-xs text-moss">
                          {g.blurb} · +{g.fans} fans · {g.energy} energy
                          {g.money ? ` · ${formatMoney(g.money)}` : ""}
                        </p>
                        {locked ? <p className="mt-1 text-xs text-faint">Needs a club membership.</p> : null}
                      </div>
                      <Button
                        size="sm"
                        disabled={locked}
                        onClick={() => {
                          tap();
                          runGig(g.id);
                        }}
                      >
                        {g.cost ? formatMoney(g.cost) : "Go"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {tab === "ink" && (
          <div className="space-y-2">
            <p className="text-sm text-moss">
              One deal at a time. Hit the brief, they pay a bonus. Miss it, they stay quiet.
            </p>
            {SPONSORS.map((sp) => {
              const on = career.sponsor?.id === sp.id;
              const block = sponsorBlock(career, sp);
              return (
                <article key={sp.id} className="rounded-lg border border-line bg-panel p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-2xl leading-none">{sp.name}</p>
                      <p className="mt-1 text-xs text-moss">
                        {formatMoney(sp.weekly)} / week · {sp.task}
                      </p>
                      {block && !on ? <p className="mt-1 text-xs text-faint">{block}</p> : null}
                    </div>
                    <Button
                      size="sm"
                      variant={on ? "secondary" : "primary"}
                      disabled={!on && !!block}
                      onClick={() => {
                        tap();
                        sign(sp.id);
                      }}
                    >
                      {on ? "Signed" : "Sign"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
