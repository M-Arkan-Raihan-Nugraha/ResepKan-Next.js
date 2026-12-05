export function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "-";
  if (minutes < 60) return `${minutes} mnt`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} mnt`;
}

export function formatMatchLabel(percent: number): string {
  if (percent >= 100) return "Semua bahan siap";
  if (percent >= 75) return "Hampir lengkap";
  if (percent >= 50) return "Bisa dicoba";
  if (percent > 0) return "Butuh belanja";
  return "Belum cocok";
}

export function initials(value: string): string {
  return value
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function titleCase(value: string): string {
  return value
    .split(" ")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
}

export function formatDateID(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function difficultyTone(difficulty: string): string {
  switch (difficulty) {
    case "Mudah":
      return "bg-emerald-50 text-emerald-700 ring-emerald-100";
    case "Sulit":
      return "bg-clay-50 text-clay-700 ring-clay-100";
    default:
      return "bg-saffron-50 text-saffron-800 ring-saffron-100";
  }
}

export function statusTone(status: string): string {
  switch (status) {
    case "approved":
      return "bg-emerald-50 text-emerald-700 ring-emerald-100";
    case "rejected":
      return "bg-clay-50 text-clay-700 ring-clay-100";
    default:
      return "bg-saffron-50 text-saffron-800 ring-saffron-100";
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case "approved":
      return "Diterbitkan";
    case "rejected":
      return "Perlu revisi";
    default:
      return "Menunggu tinjauan";
  }
}

function formatScaledNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/\.?0+$/, "");
}

function parseQuantityToken(token: string): number | null {
  const normalized = token.trim().replace(",", ".");
  const mixed = normalized.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    return den > 0 ? whole + num / den : null;
  }
  const frac = normalized.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    return den > 0 ? num / den : null;
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

/** Skala takaran bahan berdasarkan perbandingan porsi target terhadap porsi dasar resep. */
export function scaleAmount(amount: string, baseServings: number, targetServings: number): string {
  if (!amount || baseServings <= 0 || targetServings <= 0 || baseServings === targetServings) {
    return amount;
  }
  const factor = targetServings / baseServings;
  const match = amount.match(
    /^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?))?(.*)$/,
  );
  if (!match) return amount;

  const first = parseQuantityToken(match[1]);
  if (first === null) return amount;
  const second = match[2] ? parseQuantityToken(match[2]) : null;
  const rest = match[3] ?? "";

  if (second !== null) {
    return `${formatScaledNumber(first * factor)}-${formatScaledNumber(second * factor)}${rest}`;
  }
  return `${formatScaledNumber(first * factor)}${rest}`;
}

/** Ekstrak durasi (dalam detik) dari teks instruksi langkah memasak. */
export function extractStepSeconds(instruction: string): number | null {
  const match = instruction.match(
    /(\d+(?:[.,]\d+)?)(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*(jam|menit|mnt|detik|dtk)\b/i,
  );
  if (!match) return null;
  const value = Number(match[1].replace(",", "."));
  if (!Number.isFinite(value) || value <= 0) return null;
  const unit = match[2].toLowerCase();
  if (unit === "jam") return Math.round(value * 3600);
  if (unit === "detik" || unit === "dtk") return Math.round(value);
  return Math.round(value * 60);
}
