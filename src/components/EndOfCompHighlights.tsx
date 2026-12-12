type GoalAchiever = { fullName: string };
type Slacker = { fullName: string; longestGapDays: number } | null;

/**
 * Two lighthearted extras alongside the podium: everyone who actually hit
 * their own goal (not just ranked well), and whoever went the longest
 * without logging a single weigh-in anywhere in the competition.
 */
export function EndOfCompHighlights({
  goalAchievers,
  slacker,
}: {
  goalAchievers: GoalAchiever[];
  slacker: Slacker;
}) {
  // A diligent daily logger's worst-ever gap is just 1 day (the normal
  // day-to-day cadence) — don't hand out a "Slacker Award" for that.
  const showSlacker = slacker !== null && slacker.longestGapDays > 1;

  if (goalAchievers.length === 0 && !showSlacker) return null;

  return (
    <div className="mt-6 flex flex-col items-center gap-4">
      {goalAchievers.length > 0 && (
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Notable mentions</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {goalAchievers.map((person) => (
              <span
                key={person.fullName}
                className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm text-accent"
              >
                🎯 {person.fullName} reached their goal!
              </span>
            ))}
          </div>
        </div>
      )}

      {showSlacker && (
        <span className="rounded-full border border-border bg-surface-2 px-3 py-1.5 text-sm text-muted">
          🐌 Slacker Award: {slacker.fullName} ({slacker.longestGapDays} days without a weigh-in)
        </span>
      )}
    </div>
  );
}
