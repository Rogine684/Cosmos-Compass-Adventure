import { format, parseISO } from "date-fns";

export function peso(amount: number) {
  return `₱${amount.toLocaleString("en-PH")}`;
}

/** "06:30" -> "6:30 AM" */
export function slotLabel(slot: string) {
  const [hours, minutes] = slot.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function isoDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function todayIso() {
  return isoDate(new Date());
}

export function longDate(iso: string) {
  return format(parseISO(iso), "EEE, MMM d, yyyy");
}

export function mediumDate(iso: string) {
  return format(parseISO(iso), "MMM d");
}

export function isUpcoming(dateIso: string) {
  return dateIso >= todayIso();
}

export function initials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "Traveller";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
