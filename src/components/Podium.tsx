import { formatPercent } from "@/lib/format";

type PodiumEntry = { rank: number; fullName: string; percentChange: number | null };

const PODIUM_STYLES: Record<1 | 2 | 3, { medal: string; height: string; accent: string; order: string }> = {
  1: { medal: "🥇", height: "h-44", accent: "#ffd700", order: "order-2" },
  2: { medal: "🥈", height: "h-32", accent: "#c0c0c0", order: "order-1" },
  3: { medal: "🥉", height: "h-24", accent: "#cd7f32", order: "order-3" },
};

/** Top-3 podium — rank 1 in the center on the tallest stand, flanked by 2
 * (left) and 3 (right), regardless of the order entries arrive in. */
export function Podium({ top3 }: { top3: PodiumEntry[] }) {
  const ranked = top3.filter((e): e is PodiumEntry & { rank: 1 | 2 | 3 } =>
    e.rank === 1 || e.rank === 2 || e.rank === 3
  );
  if (ranked.length === 0) return null;

  return (
    <div className="mt-6 flex items-end justify-center gap-3 sm:gap-6">
      {ranked.map((entry) => {
        const style = PODIUM_STYLES[entry.rank];
        return (
          <div
            key={entry.fullName}
            className={`flex w-24 flex-col items-center sm:w-36 ${style.order}`}
          >
            <span className="text-3xl sm:text-4xl">{style.medal}</span>
            <p
              className="mt-1 max-w-full truncate text-sm font-semibold sm:text-base"
              title={entry.fullName}
            >
              {entry.fullName}
            </p>
            <p className="text-xs text-muted sm:text-sm">{formatPercent(entry.percentChange)}</p>
            <div
              className={`mt-2 flex w-full items-start justify-center rounded-t-xl ${style.height}`}
              style={{
                background: `linear-gradient(180deg, ${style.accent}66, ${style.accent}22)`,
                borderTop: `2px solid ${style.accent}`,
                boxShadow: `0 0 20px -4px ${style.accent}aa`,
              }}
            >
              <span className="mt-2 text-lg font-bold sm:text-xl" style={{ color: style.accent }}>
                {entry.rank}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
