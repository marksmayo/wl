// Fixed competition window. Dates are treated as UTC calendar days.
export const COMPETITION_START = "2026-09-04";
export const COMPETITION_END = "2026-12-12";

export const COMPETITION_START_DATE = new Date(`${COMPETITION_START}T00:00:00.000Z`);
export const COMPETITION_END_DATE = new Date(`${COMPETITION_END}T00:00:00.000Z`);

export const COMPETITION_TOTAL_DAYS =
  Math.round(
    (COMPETITION_END_DATE.getTime() - COMPETITION_START_DATE.getTime()) / 86_400_000
  ) + 1;

export function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

// Same idea as todayDateKey, but reads the calendar date from wherever this
// runs — the visitor's local timezone in the browser — instead of UTC. Server
// rendering always resolves "today" in UTC, which is hours behind AU/NZ, so
// status/day-count text needs this to be correct for those visitors.
export function localDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// For server-side jobs with no visitor to correct to (e.g. a daily cron) —
// resolves "today" in a fixed IANA timezone instead of the server's UTC.
export function todayDateKeyInTimeZone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

export function dateKeyToLabel(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00.000Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function clampToCompetitionWindow(dateKey: string): boolean {
  return dateKey >= COMPETITION_START && dateKey <= COMPETITION_END;
}

export type CompetitionStatus = "upcoming" | "active" | "ended";

export function competitionStatus(todayKey: string = todayDateKey()): CompetitionStatus {
  if (todayKey < COMPETITION_START) return "upcoming";
  if (todayKey > COMPETITION_END) return "ended";
  return "active";
}

export function daysUntilStart(todayKey: string = todayDateKey()): number {
  const diff = COMPETITION_START_DATE.getTime() - new Date(`${todayKey}T00:00:00.000Z`).getTime();
  return Math.max(0, Math.round(diff / 86_400_000));
}

export function daysRemaining(todayKey: string = todayDateKey()): number {
  const diff = COMPETITION_END_DATE.getTime() - new Date(`${todayKey}T00:00:00.000Z`).getTime();
  return Math.max(0, Math.round(diff / 86_400_000));
}

function daysBetweenKeys(laterKey: string, earlierKey: string): number {
  const laterMs = new Date(`${laterKey}T00:00:00.000Z`).getTime();
  const earlierMs = new Date(`${earlierKey}T00:00:00.000Z`).getTime();
  return Math.round((laterMs - earlierMs) / 86_400_000);
}

export type MissingPerson = { id: string; fullName: string; daysSinceLastWeighIn: number };

/**
 * People missing today's weigh-in, each tagged with how many days it's been
 * since their last logged entry (or since the competition started, for
 * someone who's never logged at all — always at least as large a gap as
 * anyone who's logged at least once, so they naturally sort to the top).
 * Ordered least-recent first. Shared between the server's UTC-based
 * fallback and the client's visitor-local-date correction so both compute
 * "missing" and the day count the same way.
 */
export function computeMissingList(
  roster: { id: string; fullName: string; loggedDates: string[] }[],
  todayKey: string
): MissingPerson[] {
  const missing = roster
    .filter((r) => !r.loggedDates.includes(todayKey))
    .map((r) => {
      // loggedDates is populated in ascending date order, so the last
      // element is the most recent entry.
      const lastDateKey = r.loggedDates.length > 0 ? r.loggedDates[r.loggedDates.length - 1] : null;
      const daysSinceLastWeighIn = daysBetweenKeys(todayKey, lastDateKey ?? COMPETITION_START);
      return { id: r.id, fullName: r.fullName, daysSinceLastWeighIn };
    });

  missing.sort((a, b) => b.daysSinceLastWeighIn - a.daysSinceLastWeighIn);
  return missing;
}

export type Person = { id: string; fullName: string };

/** The complement of computeMissingList: everyone who HAS logged today. */
export function computeWeighedInList(
  roster: { id: string; fullName: string; loggedDates: string[] }[],
  todayKey: string
): Person[] {
  return roster
    .filter((r) => r.loggedDates.includes(todayKey))
    .map((r) => ({ id: r.id, fullName: r.fullName }));
}

export type SlackerCandidate = { id: string; fullName: string; longestGapDays: number };

/**
 * For the end-of-competition "Slacker Award" — everyone's longest stretch
 * without a weigh-in anywhere across the whole competition (not just since
 * their last entry), sorted worst-first. Someone who never logged at all
 * gets the full competition length as their gap. A diligent daily logger's
 * worst gap is naturally just 1 day (the normal day-to-day cadence), so no
 * special-casing is needed to keep them off the top of this list.
 */
export function computeLongestGaps(
  roster: { id: string; fullName: string; loggedDates: string[] }[]
): SlackerCandidate[] {
  const gaps = roster.map((r) => {
    if (r.loggedDates.length === 0) {
      return {
        id: r.id,
        fullName: r.fullName,
        longestGapDays: daysBetweenKeys(COMPETITION_END, COMPETITION_START),
      };
    }
    let maxGap = daysBetweenKeys(r.loggedDates[0], COMPETITION_START);
    for (let i = 1; i < r.loggedDates.length; i++) {
      maxGap = Math.max(maxGap, daysBetweenKeys(r.loggedDates[i], r.loggedDates[i - 1]));
    }
    maxGap = Math.max(maxGap, daysBetweenKeys(COMPETITION_END, r.loggedDates[r.loggedDates.length - 1]));
    return { id: r.id, fullName: r.fullName, longestGapDays: maxGap };
  });
  gaps.sort((a, b) => b.longestGapDays - a.longestGapDays);
  return gaps;
}
