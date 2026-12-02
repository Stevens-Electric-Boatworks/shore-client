"use client";

import { useRouter } from "next/navigation";
import { NavButton } from "./ui/nav-button";
import usePlatformSpecificKeybind from "@/hooks/use-platform-keybind";
import { useStore } from "@/store";
import { useEffect } from "react";
import { useLoopingSound } from "@/hooks/use-looping-sound";
import { useModal } from "@/hooks/use-modal";
import { useSettingsStore } from "@/settings-store";
import { useAuth } from "./contexts/AuthContext";

export const ButtonsBar = () => {
  const router = useRouter();
  const alarms = useStore((s) => s.alarms);
  const { user } = useAuth();

  const audioEnabled = useSettingsStore(
    (s) => s.settings.get("audio.enabled") as boolean,
  );
  const audioVolume = useSettingsStore(
    (s) => s.settings.get("audio.volume") as number,
  );

  const { play, stop, setVolume } = useLoopingSound("/chime-honda.ogg");

  const { onOpen } = useModal();

  usePlatformSpecificKeybind("m", () => router.push("/manned"));
  usePlatformSpecificKeybind("u", () => router.push("/unmanned"));
  usePlatformSpecificKeybind("a", () => router.push("/alarms"));
  usePlatformSpecificKeybind("d", () => router.push("/diag"));

  useEffect(() => {
    if (!audioEnabled) {
      stop();
      return;
    }

    if (
      alarms.filter((e) => e.type === "ERROR").filter((e) => !e.acknowledgedAt)
        .length > 0
    ) {
      setVolume(Math.max(0, Math.min(1, audioVolume / 100.0)));

      play();
    } else {
      stop();
    }
  }, [alarms, play, stop, audioEnabled, audioVolume, setVolume]);

  return (
    <div className="flex gap-2 p-2 bg-gradient-to-b from-zinc-100 to-zinc-300 border-t relative items-center">
      <NavButton onClick={() => router.push("/manned")}>
        <u>M</u>ANNED
      </NavButton>
      <NavButton onClick={() => router.push("/unmanned")}>
        <u>U</u>NMANNED
      </NavButton>
      <button
        onClick={() => router.push("/alarms")}
        className={`p-2 border-2 cursor-pointer
        ${
          alarms.filter(
            (e) => e.type.toUpperCase() === "ERROR" && !e.acknowledgedAt,
          ).length >= 1
            ? "bg-red-500 text-white font-bold border-t-red-400 border-l-red-400 border-b-red-700 border-r-red-700 hover:bg-red-700 blink-slow"
            : "bg-blue-600 text-white font-bold border-t-blue-400 border-l-blue-400 border-b-blue-700 border-r-blue-700 hover:bg-blue-700"
        }
        `}
      >
        <u>A</u>CTIVE ALARMS
      </button>
      <NavButton onClick={() => router.push("/diag")}>
        <u>D</u>IAGNOSTIC
      </NavButton>
      <NavButton onClick={() => router.push("/data")}>DATA</NavButton>
      {user?.role === "ADMIN" && (
        <NavButton onClick={() => router.push("/access")}>ACCESS</NavButton>
      )}
      <div className="ml-auto flex gap-2">
        <NavButton onClick={() => onOpen("settings")}>SETTINGS</NavButton>
        <NavButton>HELP</NavButton>
        <NavButton onClick={() => router.push("/dev-page")}>DEV-PAGE</NavButton>
      </div>
    </div>
  );
};
