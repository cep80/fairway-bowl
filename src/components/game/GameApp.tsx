import { useEffect } from "react";
import { useGame } from "@/game/store";
import { setMuted, unlockAudio } from "@/game/audio";
import { PlayView } from "./PlayView";
import { HouseScreen } from "./HouseScreen";
import {
  CreateScreen,
  HubScreen,
  RankingsScreen,
  RecapScreen,
  ShopScreen,
  SponsorsScreen,
  TitleScreen,
  TrainScreen,
} from "./screens";

export function GameApp() {
  const screen = useGame((s) => s.screen);
  const mute = useGame((s) => s.settings.mute);
  const career = useGame((s) => s.career);
  const live = useGame((s) => s.live);
  const recap = useGame((s) => s.recap);

  useEffect(() => {
    useGame.getState().hydrate();
    const unlock = () => {
      try {
        unlockAudio();
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    const vis = () => {
      if (document.visibilityState === "visible") unlock();
      if (document.visibilityState === "hidden") useGame.getState().persist();
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  useEffect(() => {
    setMuted(mute);
  }, [mute]);

  switch (screen) {
    case "title":
      return <TitleScreen />;
    case "create":
      return <CreateScreen />;
    case "hub":
      return career ? <HubScreen /> : <TitleScreen />;
    case "play":
      return live ? <PlayView /> : career ? <HubScreen /> : <TitleScreen />;
    case "recap":
      return recap ? <RecapScreen /> : career ? <HubScreen /> : <TitleScreen />;
    case "shop":
      return career ? <ShopScreen /> : <TitleScreen />;
    case "train":
      return career ? <TrainScreen /> : <TitleScreen />;
    case "rankings":
      return career ? <RankingsScreen /> : <TitleScreen />;
    case "sponsors":
      return career ? <SponsorsScreen /> : <TitleScreen />;
    case "house":
      return career ? <HouseScreen /> : <TitleScreen />;
    default:
      return <TitleScreen />;
  }
}
