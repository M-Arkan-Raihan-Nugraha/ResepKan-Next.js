import { formatMatchLabel } from "@/lib/format";

const TONE_COLORS: Record<string, string> = {
  complete: "#2c5541",
  almost: "#3a6b52",
  partial: "#dfa03a",
  far: "#dd7c53",
};

export function MatchRing({
  percent,
  size = 46,
  tone = "almost",
  className = "",
}: {
  percent: number;
  size?: number;
  tone?: string;
  className?: string;
}) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const color = TONE_COLORS[tone] ?? TONE_COLORS.almost;
  return (
    <div
      className={`relative grid shrink-0 place-items-center rounded-full ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Kecocokan bahan ${safePercent}%`}
      title={`${safePercent}%  -  ${formatMatchLabel(safePercent)}`}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{ background: `conic-gradient(${color} ${safePercent * 3.6}deg, #efe3ce 0deg)` }}
      />
      <div className="absolute inset-[3px] rounded-full bg-white" />
      <span className="relative text-[11px] font-bold tabular-nums text-forest-900">{safePercent}%</span>
    </div>
  );
}

export function MatchPill({ percent, tone = "almost" }: { percent: number; tone?: string }) {
  const styles: Record<string, string> = {
    complete: "bg-forest-800 text-cream-50",
    almost: "bg-forest-50 text-forest-700 ring-1 ring-forest-100",
    partial: "bg-saffron-50 text-saffron-800 ring-1 ring-saffron-100",
    far: "bg-clay-50 text-clay-700 ring-1 ring-clay-100",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
        styles[tone] ?? styles.almost
      }`}
    >
      {percent}% cocok
    </span>
  );
}
