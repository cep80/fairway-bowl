import { create } from "zustand";
import { ARCHETYPES, CART_DRINKS, EVENTS, FAN_GIGS, SHOP, SPONSORS, TRAIN_OPTIONS } from "./data";
import {
  aiHoleScore,
  buildHole,
  effectiveStats,
  fieldForEvent,
  groundY,
  makeEventRound,
  makePracticeRound,
  purseShare,
  standingLines,
} from "./sim";
import type {
  ArchetypeId,
  Career,
  Equipment,
  LiveRound,
  Recap,
  Screen,
  Settings,
  ShotResult,
  Stats,
} from "./types";
import { cartOf, clubOf, homeTurf, migrateCareer, migrateLive, pickCartHand, sponsorBlock } from "./world";

const SAVE_KEY = "fairway-bowl-v1";
const SAVE_VERSION = 3;

export type GameStore = {
  hydrated: boolean;
  screen: Screen;
  career: Career | null;
  live: LiveRound | null;
  recap: Recap | null;
  settings: Settings;
  flash: string | null;
  hydrate: () => void;
  persist: () => void;
  setScreen: (s: Screen) => void;
  setMute: (v: boolean) => void;
  setShake: (v: boolean) => void;
  newCareer: (name: string, archetype: ArchetypeId) => void;
  startEvent: () => void;
  startRange: () => void;
  applyShot: (result: ShotResult) => void;
  nextHole: () => void;
  finishRangeHole: () => void;
  closeRound: () => void;
  restWeek: () => void;
  train: (id: string) => void;
  buy: (id: string) => void;
  signSponsor: (id: string) => void;
  dropSponsor: () => void;
  joinClub: (id: string) => void;
  buyDrink: (drinkId: string, fromCart?: boolean) => void;
  waveCart: () => void;
  setFavoriteCart: (id: string) => void;
  runGig: (id: string) => void;
  resetCareer: () => void;
  setFlash: (s: string | null) => void;
};

function bonusesOf(eq: Equipment): Partial<Stats> {
  const ids = [eq.driverId, eq.ironsId, eq.putterId, eq.ballId, eq.caddieId];
  const out: Partial<Stats> = {};
  for (const id of ids) {
    const item = SHOP.find((s) => s.id === id);
    if (!item) continue;
    for (const [k, v] of Object.entries(item.bonuses)) {
      if (k === "forgiveness" || v == null) continue;
      const key = k as keyof Stats;
      out[key] = (out[key] ?? 0) + (v as number);
    }
  }
  return out;
}

export function liveStats(career: Career): Stats {
  const s = effectiveStats(career.stats, bonusesOf(career.equipment));
  const event = EVENTS[(career.week - 1) % EVENTS.length]!;
  if (homeTurf(career, event.theme)) {
    s.focus = Math.min(99, s.focus + 3);
    s.clutch = Math.min(99, s.clutch + 2);
  }
  if (career.fans >= 80) s.clutch = Math.min(99, s.clutch + 3);
  else if (career.fans >= 40) s.clutch = Math.min(99, s.clutch + 1);
  return s;
}

function defaultEquipment(): Equipment {
  return {
    driverId: "starter-dr",
    ironsId: "starter-dr",
    putterId: "starter-dr",
    ballId: "starter-dr",
    caddieId: "caddie-rookie",
  };
}

function currentEvent(career: Career) {
  return EVENTS[(career.week - 1) % EVENTS.length]!;
}

function newsId() {
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function pushNews(career: Career, text: string) {
  career.news = [{ id: newsId(), week: career.week, text }, ...career.news].slice(0, 12);
}

function loadRaw(): { career: Career; settings: Settings; live: LiveRound | null } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      version?: number;
      career?: Career;
      settings?: Settings;
      live?: LiveRound | null;
    };
    if (!parsed.career) return null;
    return {
      career: migrateCareer(parsed.career),
      settings: parsed.settings ?? { mute: false, shake: true },
      live: parsed.live ? migrateLive(parsed.live) : null,
    };
  } catch {
    return null;
  }
}

function writeSave(career: Career | null, settings: Settings, live: LiveRound | null) {
  if (typeof window === "undefined") return;
  try {
    if (!career) {
      localStorage.removeItem(SAVE_KEY);
      return;
    }
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: SAVE_VERSION, career, settings, live, savedAt: Date.now() }),
    );
  } catch {
    /* private mode */
  }
}

function advanceWeek(career: Career) {
  career.week += 1;
  career.energy = Math.min(100, career.energy + 6);
  if (career.sponsor) career.money += career.sponsor.weekly;
  const club = clubOf(career.clubId);
  career.fans = Math.min(400, career.fans + club.fanWeekly);
  if (club.dues > 0) {
    if (career.money < club.dues) {
      career.clubId = "muni";
      pushNews(career, `Dues bounced at ${club.short}. Back to the muni.`);
    } else {
      career.money -= club.dues;
    }
  }
  if (career.week > 12) {
    career.season += 1;
    career.week = 1;
    career.seasonMoney = 0;
    career.scoringSum = 0;
    career.roundsPlayed = 0;
    pushNews(career, `Season ${career.season} is on. The field got a little meaner.`);
  }
}

export const useGame = create<GameStore>((set, get) => ({
  hydrated: false,
  screen: "title",
  career: null,
  live: null,
  recap: null,
  settings: { mute: false, shake: true },
  flash: null,

  hydrate: () => {
    if (get().hydrated) return;
    const already = get().screen;
    const loaded = loadRaw();
    if (!loaded) {
      set({ hydrated: true });
      return;
    }
    const midRound = loaded.live && !loaded.live.roundComplete && !loaded.live.practice;
    set({
      hydrated: true,
      career: loaded.career,
      settings: loaded.settings,
      live: loaded.live,
      screen: already !== "title" ? already : midRound ? "play" : "title",
    });
  },

  persist: () => {
    const s = get();
    writeSave(s.career, s.settings, s.live);
  },

  setScreen: (screen) => set({ screen, flash: null }),
  setMute: (mute) => {
    set({ settings: { ...get().settings, mute } });
    get().persist();
  },
  setShake: (shake) => {
    set({ settings: { ...get().settings, shake } });
    get().persist();
  },
  setFlash: (flash) => set({ flash }),

  newCareer: (name, archetype) => {
    const arch = ARCHETYPES[archetype];
    const career: Career = {
      name: name.trim().slice(0, 18) || "Rookie",
      archetype,
      stats: { ...arch.stats },
      money: 48_000,
      fans: 12,
      energy: 100,
      rank: 148,
      season: 1,
      week: 1,
      wins: 0,
      cuts: 0,
      equipment: defaultEquipment(),
      owned: ["starter-dr", "caddie-rookie"],
      sponsor: SPONSORS[0]!,
      sponsorProgress: 0,
      news: [
        {
          id: newsId(),
          week: 1,
          text: `${name.trim() || "Rookie"} takes a card. ${arch.label}. Week one at Pine Hollow.`,
        },
      ],
      seasonMoney: 0,
      scoringSum: 0,
      roundsPlayed: 0,
      history: [],
      clubId: "muni",
      favoriteCartId: null,
      cartFavors: 0,
    };
    set({ career, live: null, recap: null, screen: "hub" });
    get().persist();
  },

  startEvent: () => {
    const career = get().career;
    if (!career) return;
    const event = currentEvent(career);
    if (career.energy < 12) {
      set({ flash: "You're cooked. Rest a week." });
      return;
    }
    career.energy = Math.max(8, career.energy - event.energy);
    const live = makeEventRound(event, career.season);
    if (homeTurf(career, event.theme)) {
      live.lastComment = `${event.venue}. Home turf. Don't waste it.`;
    }
    set({ career: { ...career }, live, screen: "play", recap: null, flash: null });
    get().persist();
  },

  startRange: () => {
    set({ live: makePracticeRound(), screen: "play", recap: null });
  },

  applyShot: (result) => {
    const live = get().live;
    const career = get().career;
    if (!live) return;
    const hole = live.holes[live.holeIndex]!;
    live.strokes += 1 + result.penalty;
    live.lastComment = result.commentary;
    if (result.pinsDown?.length) {
      live.pinsDown = [...new Set([...(live.pinsDown ?? []), ...result.pinsDown])];
    }
    if (live.lie === "tee" && (result.lie === "fairway" || result.lie === "green")) {
      live.fairwaysHit += 1;
    }

    if (result.holed || live.strokes >= 8) {
      const n = (live.pinsDown ?? []).length;
      const strike = n >= 10 && live.strokes <= 1 + result.penalty;
      const spare = n >= 10 && !strike;
      const bonus = n * 400 + (strike ? 6000 : spare ? 1800 : 0);
      live.pinCash += bonus;
      if (!result.holed) live.lastComment = "That's enough. Pick it up.";
      else if (strike) live.lastComment = `${result.commentary} Strike money.`;
      else if (spare && bonus) live.lastComment = `${result.commentary}`;
      live.scores[live.holeIndex] = live.strokes;
      live.holeComplete = true;
      if (!live.practice) {
        const event = EVENTS.find((e) => e.id === live.eventId) ?? currentEvent(career!);
        const rng = Math.random;
        for (const g of fieldForEvent(event)) {
          const arr = live.fieldScores[g.id] ?? (live.fieldScores[g.id] = []);
          arr[live.holeIndex] = aiHoleScore(g, hole, rng, event.major);
        }
        if (
          career &&
          !live.cartOffer &&
          live.cartStops < 2 &&
          live.holeIndex >= 1 &&
          live.holeIndex <= 6 &&
          Math.random() < 0.7
        ) {
          live.cartOffer = { handId: pickCartHand(career, hole.theme).id };
        }
      }
      if (live.practice) {
        set({ live: { ...live } });
        return;
      }
      if (live.holeIndex >= live.holes.length - 1) live.roundComplete = true;
      set({ live: { ...live } });
      get().persist();
      return;
    }

    if (result.drop) {
      live.ball = { ...result.drop };
      live.lie = "drop";
    } else {
      live.ball = { ...result.final };
      live.lie = result.lie === "water" || result.lie === "ob" ? "drop" : result.lie;
    }
    set({ live: { ...live } });
    get().persist();
  },

  nextHole: () => {
    const live = get().live;
    if (!live || live.practice) return;
    if (live.roundComplete) {
      get().closeRound();
      return;
    }
    if (!live.holeComplete) return;
    const next = live.holeIndex + 1;
    if (next >= live.holes.length) {
      live.roundComplete = true;
      set({ live: { ...live } });
      get().closeRound();
      return;
    }
    const hole = live.holes[next]!;
    live.holeIndex = next;
    live.ball = { x: 0, y: groundY(hole, 0), z: 0 };
    live.lie = "tee";
    live.strokes = 0;
    live.holeComplete = false;
    live.cartOffer = null;
    live.pinsDown = [];
    live.lastComment = `${hole.name}. Par ${hole.par}. ${hole.yards} yards. Bowl the rack.`;
    set({ live: { ...live } });
    get().persist();
  },

  finishRangeHole: () => {
    const live = get().live;
    if (!live?.practice) return;
    const hole = buildHole(Math.floor(Math.random() * 9), "parkland", Date.now() & 0xffff, false);
    set({
      live: {
        ...makePracticeRound(),
        holes: [hole],
        ball: { x: 0, y: groundY(hole, 0), z: 0 },
        lastComment: `${hole.name}. Hit another.`,
      },
    });
  },

  restWeek: () => {
    const career = get().career;
    if (!career) return;
    const club = clubOf(career.clubId);
    career.energy = Math.min(100, career.energy + 46 + club.restBonus);
    pushNews(
      career,
      club.id === "muni"
        ? `Off week. The body comes back. The ranking does not.`
        : `Off week at ${club.short}. The locker room helps.`,
    );
    advanceWeek(career);
    set({ career: { ...career }, flash: "Rested. Energy back up." });
    get().persist();
  },

  train: (id) => {
    const career = get().career;
    if (!career) return;
    const opt = TRAIN_OPTIONS.find((t) => t.id === id);
    if (!opt) return;
    const club = clubOf(career.clubId);
    const cost = Math.round(opt.cost * (1 - club.trainDiscount));
    if (career.money < cost) {
      set({ flash: "Can't float that." });
      return;
    }
    if (career.energy < opt.energy) {
      set({ flash: "Too cooked to train." });
      return;
    }
    career.money -= cost;
    career.energy = Math.max(4, career.energy - opt.energy);
    const cur = career.stats[opt.stat];
    const chance = cur >= 88 ? 0.45 : cur >= 78 ? 0.7 : 0.92;
    const bump = Math.random() < chance ? (cur >= 90 ? 1 : Math.random() < 0.25 ? 2 : 1) : 0;
    if (bump === 0) {
      pushNews(career, `${opt.name} — already grooved. No jump.`);
      set({ career: { ...career }, flash: "No jump. That's how it goes at the top." });
    } else {
      career.stats[opt.stat] = Math.min(99, cur + bump);
      pushNews(career, `${opt.name}. ${opt.stat} ${cur} → ${career.stats[opt.stat]}.`);
      set({ career: { ...career }, flash: `+${bump} ${opt.stat}` });
    }
    advanceWeek(career);
    get().persist();
  },

  buy: (id) => {
    const career = get().career;
    if (!career) return;
    const item = SHOP.find((s) => s.id === id);
    if (!item || item.cost <= 0) return;
    if (career.owned.includes(id)) {
      if (item.slot !== "consumable") {
        career.equipment = { ...career.equipment, [item.slot]: id };
        set({ career: { ...career }, flash: `Equipped ${item.name}` });
        get().persist();
      }
      return;
    }
    if (career.money < item.cost) {
      set({ flash: "Not enough in the account." });
      return;
    }
    career.money -= item.cost;
    career.owned = [...career.owned, id];
    if (item.slot !== "consumable") {
      career.equipment = { ...career.equipment, [item.slot]: id };
    }
    pushNews(career, `Bag update: ${item.name}.`);
    set({ career: { ...career }, flash: `Bought ${item.name}` });
    get().persist();
  },

  signSponsor: (id) => {
    const career = get().career;
    if (!career) return;
    const sp = SPONSORS.find((s) => s.id === id);
    if (!sp) return;
    const blocked = sponsorBlock(career, sp);
    if (blocked) {
      set({ flash: `They want more. ${blocked}.` });
      return;
    }
    career.sponsor = sp;
    pushNews(career, `Signed with ${sp.name}. ${sp.task}.`);
    set({ career: { ...career }, flash: `Signed ${sp.name}` });
    get().persist();
  },

  dropSponsor: () => {
    const career = get().career;
    if (!career) return;
    career.sponsor = null;
    set({ career: { ...career } });
    get().persist();
  },

  joinClub: (id) => {
    const career = get().career;
    if (!career) return;
    const club = clubOf(id);
    if (career.clubId === club.id) {
      set({ flash: `Already home at ${club.short}.` });
      return;
    }
    if (career.rank > club.minRank) {
      set({ flash: "They don't know you yet." });
      return;
    }
    if (career.fans < club.minFans) {
      set({ flash: "Bring a gallery first." });
      return;
    }
    if (career.money < club.join) {
      set({ flash: "Initiation is not a suggestion." });
      return;
    }
    career.money -= club.join;
    career.clubId = club.id;
    pushNews(career, `Accepted at ${club.name}. Try not to look new.`);
    set({ career: { ...career }, flash: `Member · ${club.short}` });
    get().persist();
  },

  buyDrink: (drinkId, fromCart = false) => {
    const career = get().career;
    const live = get().live;
    if (!career) return;
    const drink = CART_DRINKS.find((d) => d.id === drinkId);
    if (!drink) return;
    if (career.money < drink.cost) {
      set({ flash: "Empty pockets." });
      return;
    }
    career.money -= drink.cost;
    const fav = fromCart && live?.cartOffer && career.favoriteCartId === live.cartOffer.handId;
    const gain = drink.energy + (fav ? 2 : 0);
    career.energy = Math.min(100, career.energy + gain);
    career.cartFavors += 1;
    if (fromCart && live?.cartOffer) {
      const hand = cartOf(live.cartOffer.handId);
      live.lastComment = hand.serve;
      live.cartOffer = null;
      live.cartStops += 1;
      set({ career: { ...career }, live: { ...live }, flash: `${drink.name}. +${gain} energy.` });
    } else {
      pushNews(career, `Lounge. ${drink.name}.`);
      set({ career: { ...career }, flash: `${drink.name}. +${gain} energy.` });
    }
    get().persist();
  },

  waveCart: () => {
    const live = get().live;
    if (!live?.cartOffer) return;
    const hand = cartOf(live.cartOffer.handId);
    live.lastComment = hand.wave;
    live.cartOffer = null;
    set({ live: { ...live } });
    get().persist();
  },

  setFavoriteCart: (id) => {
    const career = get().career;
    if (!career) return;
    if (career.cartFavors < 4) {
      set({ flash: "Buy a round first. Then they'll remember you." });
      return;
    }
    career.favoriteCartId = id;
    const hand = cartOf(id);
    pushNews(career, `${hand.name} knows the order now.`);
    set({ career: { ...career }, flash: `${hand.short} on the cart.` });
    get().persist();
  },

  runGig: (id) => {
    const career = get().career;
    if (!career) return;
    const gig = FAN_GIGS.find((g) => g.id === id);
    if (!gig) return;
    if (gig.needClub && career.clubId === "muni") {
      set({ flash: "Members only. Join a club." });
      return;
    }
    if (career.money < gig.cost) {
      set({ flash: "Can't float that." });
      return;
    }
    if (career.energy < gig.energy) {
      set({ flash: "Too cooked for a gig." });
      return;
    }
    career.money -= gig.cost;
    career.money += gig.money;
    career.energy = Math.max(4, career.energy - gig.energy);
    career.fans = Math.min(400, career.fans + gig.fans);
    pushNews(career, `${gig.name}. +${gig.fans} fans.`);
    advanceWeek(career);
    set({ career: { ...career }, flash: `+${gig.fans} fans` });
    get().persist();
  },

  resetCareer: () => {
    writeSave(null, get().settings, null);
    set({ career: null, live: null, recap: null, screen: "title" });
  },

  closeRound: () => {
    const live = get().live;
    const career = get().career;
    if (!live || !career || live.practice) return;
    const event = EVENTS.find((e) => e.id === live.eventId) ?? currentEvent(career);
    const rows = standingLines(live, career.name, live.scores);
    const place = Math.max(0, rows.findIndex((r) => r.id === "you"));
    const player = rows[place]!;
    const club = clubOf(career.clubId);
    const fee = club.appearance
      ? Math.round(club.appearance * (place === 0 ? 1 : place < 4 ? 0.5 : 0.18))
      : 0;
    const money = purseShare(place, rows.length, event.purse) + fee + (live.pinCash ?? 0);
    const fansGain =
      Math.max(0, 18 - place * 2) +
      (player.toPar < 0 ? 6 : 0) +
      (place === 0 ? 20 : 0) +
      Math.floor(club.fanWeekly / 2);
    career.money += money;
    career.seasonMoney += money;
    career.fans = Math.min(400, career.fans + fansGain);
    career.roundsPlayed += 1;
    career.scoringSum += player.total;
    if (place === 0) career.wins += 1;
    career.history = [
      { eventId: event.id, place: place + 1, score: player.toPar, money },
      ...career.history,
    ].slice(0, 24);
    career.rank = Math.max(
      1,
      Math.min(200, Math.round(career.rank + (place - 4) * 3 - (player.toPar < 0 ? 4 : 0) - (place === 0 ? 12 : 0))),
    );

    if (career.sponsor) {
      const birdie = live.scores.some((s, i) => s < live.holes[i]!.par);
      const ok =
        (career.sponsor.kind === "birdie" && birdie) ||
        (career.sponsor.kind === "top10" && place <= 7) ||
        (career.sponsor.kind === "under" && player.toPar < 0) ||
        (career.sponsor.kind === "fairway" && live.fairwaysHit >= 6) ||
        (career.sponsor.kind === "win" && place === 0);
      if (ok) {
        career.money += career.sponsor.weekly * 2;
        pushNews(career, `${career.sponsor.name} bonus. They noticed.`);
      } else {
        pushNews(career, `${career.sponsor.name} stayed quiet. The brief was not met.`);
      }
    }

    if (live.pinCash) pushNews(career, `Pin money. ${live.pinCash} off the rack.`);

    const quote =
      place === 0
        ? "That's the one they came to see."
        : player.toPar <= -4
          ? "Card of the week. Almost."
          : player.toPar < 0
            ? "Red numbers. Keep it."
            : place <= 3
              ? "On the board. Fine work."
              : "Lived to play next week.";

    pushNews(
      career,
      `${event.name}: ${career.name} T${place + 1}, ${player.toPar >= 0 ? "+" : ""}${player.toPar === 0 ? "E" : player.toPar}.`,
    );
    advanceWeek(career);

    const recap: Recap = {
      eventName: event.name,
      major: event.major,
      scores: live.scores,
      par: live.holes.reduce((a, h) => a + h.par, 0),
      toPar: player.toPar,
      place: place + 1,
      field: rows,
      money,
      fans: fansGain,
      energy: career.energy,
      quote,
      pinCash: live.pinCash ?? 0,
    };
    set({ career: { ...career }, live: null, recap, screen: "recap" });
    get().persist();
  },
}));
