const MANILA_TZ = "Asia/Manila";

function manilaDateParts(): { year: number; month: number; day: number } {
  const now = new Date();
  const local = now.toLocaleString("en-US", {
    timeZone: MANILA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour12: false,
  });
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(local);
  if (!m) {
    const fallback = now.toLocaleString("en-GB", {
      timeZone: MANILA_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const m2 = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(fallback);
    if (!m2) return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
    return { year: +m2[3], month: +m2[1], day: +m2[2] };
  }
  return { year: +m[3], month: +m[1], day: +m[2] };
}

export function manilaTodayIso(): string {
  const { year, month, day } = manilaDateParts();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function manilaDateLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-PH", {
    timeZone: MANILA_TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function manilaDatetimeLabel(iso: string): string {
  const base = new Date(iso + "T00:00:00");
  const datePart = base.toLocaleDateString("en-PH", {
    timeZone: MANILA_TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timePart = base.toLocaleTimeString("en-PH", {
    timeZone: MANILA_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

export function fixedCurrency(amount: number): string {
  return `₱${amount.toLocaleString("en-PH")}`;
}
