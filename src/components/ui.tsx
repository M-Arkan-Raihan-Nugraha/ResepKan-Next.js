import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "./icons";

export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "Lihat semua",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-4 ${className}`}>
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-1.5 max-w-xl text-sm text-stone-500">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-forest-700 hover:text-clay-600 sm:inline-flex"
        >
          {linkLabel}
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`card flex flex-col items-center gap-3 px-6 py-12 text-center ${className}`}>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cream-100 text-forest-600">
        {icon}
      </span>
      <h3 className="font-display text-xl text-forest-900">{title}</h3>
      <p className="max-w-sm text-sm leading-relaxed text-stone-500">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function StatChip({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-cream-200 bg-white/80 px-3.5 py-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-cream-100 text-clay-600">{icon}</span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-bold text-forest-900">{value}</span>
        <span className="text-[10px] font-medium uppercase tracking-wide text-stone-400">{label}</span>
      </span>
    </div>
  );
}

export function InfoBanner({
  title,
  children,
  tone = "cream",
  className = "",
}: {
  title: string;
  children: ReactNode;
  tone?: "cream" | "forest" | "clay";
  className?: string;
}) {
  const tones: Record<string, string> = {
    cream: "border-cream-200 bg-cream-100/70 text-forest-800",
    forest: "border-forest-700 bg-forest-800 text-cream-50",
    clay: "border-clay-100 bg-clay-50 text-clay-700",
  };
  return (
    <div className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${tones[tone]} ${className}`}>
      <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] opacity-80">{title}</p>
      <div>{children}</div>
    </div>
  );
}
