type ScoreThreshold = {
  level: string;
  range: string;
  description: string;
};

type ScoreBreakdownItem = {
  label: string;
  value: string | number;
};

export function ScoreMethodologyPanel({
  formula,
  thresholds,
  breakdown,
}: {
  formula: string;
  thresholds: ScoreThreshold[];
  breakdown?: ScoreBreakdownItem[];
}) {
  return (
    <div className="mt-5 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-cyan-300">
        Score Methodology
      </p>

      <p className="mt-3 text-sm leading-6 text-cyan-50/85">{formula}</p>

      {breakdown && breakdown.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {breakdown.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/10 bg-slate-950/50 p-3"
            >
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                {item.label}
              </p>
              <p className="mt-2 text-sm font-semibold text-white">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {thresholds.map((threshold) => (
          <div
            key={`${threshold.level}-${threshold.range}`}
            className="rounded-xl border border-white/10 bg-slate-950/50 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">
                {threshold.level}
              </p>
              <p className="text-xs font-semibold text-cyan-200">
                {threshold.range}
              </p>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {threshold.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
