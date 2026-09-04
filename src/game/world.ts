import { CART_CREW, COUNTRY_CLUBS, SPONSORS } from "./data";
import { placePins } from "./sim";
import type { Career, CartHand, CountryClub, LiveRound, Sponsor, Theme } from "./types";

export function clubOf(id: string | null | undefined): CountryClub {
  return COUNTRY_CLUBS.find((c) => c.id === id) ?? COUNTRY_CLUBS[0]!;
}

export function cartOf(id: string | null | undefined): CartHand {
  return CART_CREW.find((c) => c.id === id) ?? CART_CREW[0]!;
}

export function fanTitle(n: number) {
  if (n >= 200) return "Headliner";
  if (n >= 110) return "National";
  if (n >= 55) return "Regional";
  if (n >= 18) return "Local name";
  return "Walk-on";
}

export function galleryCount(fans: number, major: boolean) {
  return Math.min(28, 3 + Math.floor(fans / 9) + (major ? 7 : 0));
}

export function joinBlock(career: Career, club: CountryClub): string | null {
  if (career.clubId === club.id) return null;
  if (career.rank > club.minRank) return `World ${club.minRank}`;
  if (career.fans < club.minFans) return `${club.minFans} fans`;
  if (career.money < club.join) return "Short";
  return null;
}

export function sponsorBlock(career: Career, sp: Sponsor): string | null {
  if (career.rank > sp.minRank) return `World ${sp.minRank}`;
  if (career.fans < sp.minFans) return `${sp.minFans} fans`;
  return null;
}

export function pickCartHand(career: Career, theme: Theme): CartHand {
  if (career.favoriteCartId && Math.random() < 0.58) {
    const fav = CART_CREW.find((c) => c.id === career.favoriteCartId);
    if (fav) return fav;
  }
  const themed = CART_CREW.filter((c) => c.theme === theme);
  const pool = themed.length ? themed : CART_CREW;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function migrateCareer(raw: Career): Career {
  return {
    ...raw,
    clubId: raw.clubId || "muni",
    favoriteCartId: raw.favoriteCartId ?? null,
    cartFavors: raw.cartFavors ?? 0,
    fans: typeof raw.fans === "number" ? raw.fans : 12,
    sponsor: raw.sponsor
      ? (SPONSORS.find((s) => s.id === raw.sponsor!.id) ?? {
          ...raw.sponsor,
          minFans: raw.sponsor.minFans ?? 0,
          minRank: raw.sponsor.minRank ?? 200,
          tone: raw.sponsor.tone ?? "cream",
          mark: raw.sponsor.mark ?? raw.sponsor.name.slice(0, 4).toUpperCase(),
        })
      : null,
  };
}

export function migrateLive(live: LiveRound): LiveRound {
  return {
    ...live,
    cartOffer: live.cartOffer ?? null,
    cartStops: live.cartStops ?? 0,
    pinsDown: live.pinsDown ?? [],
    pinCash: live.pinCash ?? 0,
    holes: live.holes.map((h) => ({
      ...h,
      pins: h.pins?.length === 10 ? h.pins : placePins(h.pin),
    })),
  };
}

export function homeTurf(career: Career, theme: Theme) {
  return clubOf(career.clubId).theme === theme && career.clubId !== "muni";
}
