"use client";

import { useRef, useSyncExternalStore } from "react";
import { competitionStatus, localDateKey } from "@/lib/competition";
import { WinnerCelebration } from "@/components/WinnerCelebration";

function subscribe() {
  // Same one-shot correction as LiveMissingToday — nothing to subscribe to,
  // this doesn't change while the page is open.
  return () => {};
}

/**
 * The server decides "has the competition ended" in UTC, which lags AU/NZ
 * visitors by hours — the same class of bug as the countdown, the missing-
 * today nudge, and the weigh-in form's default date. A visitor whose local
 * calendar has already moved past the competition's end would otherwise see
 * nothing until the server's UTC clock caught up, sometimes most of a day
 * later. This renders the server's UTC-based fallback first (so SSR output
 * matches hydration), then corrects against the visitor's actual local date.
 */
export function LiveWinnerCelebration({
  top3,
  goalAchievers,
  slacker,
  fallbackEnded,
}: {
  top3: { rank: number; fullName: string; percentChange: number | null }[];
  goalAchievers: { fullName: string }[];
  slacker: { fullName: string; longestGapDays: number } | null;
  fallbackEnded: boolean;
}) {
  const cacheRef = useRef<{ key: string; value: boolean } | null>(null);

  function getSnapshot(): boolean {
    const todayKey = localDateKey(new Date());
    if (cacheRef.current && cacheRef.current.key === todayKey) {
      return cacheRef.current.value;
    }
    const value = competitionStatus(todayKey) === "ended";
    cacheRef.current = { key: todayKey, value };
    return value;
  }

  function getServerSnapshot(): boolean {
    return fallbackEnded;
  }

  const ended = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!ended || top3.length === 0) return null;
  return <WinnerCelebration top3={top3} goalAchievers={goalAchievers} slacker={slacker} />;
}
