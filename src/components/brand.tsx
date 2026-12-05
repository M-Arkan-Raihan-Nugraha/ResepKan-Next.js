import Link from "next/link";
import { Logo } from "./icons";

export function Brand({
  href = "/",
  compact = false,
  className = "",
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-2.5 ${className}`}>
      <Logo className="h-10 w-10 shrink-0 rounded-xl shadow-sm transition group-hover:-rotate-3" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-semibold tracking-tight text-forest-900">
          Resep<span className="text-clay-500">Kan</span>
        </span>
        {!compact && (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-forest-500">
            Dapur Nusantara
          </span>
        )}
      </span>
    </Link>
  );
}
