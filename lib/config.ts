export const TITLE = "FG Freunde Weihnachtswichteln";

export function getDeadline(): Date {
  const raw = process.env.DEADLINE;
  const d = raw ? new Date(raw) : new Date(NaN);
  if (Number.isNaN(d.getTime())) {
    throw new Error("DEADLINE ist nicht (korrekt) gesetzt, z. B. 2026-12-15T23:59:00+01:00");
  }
  return d;
}

export function isRegistrationOpen(now = new Date()): boolean {
  return now < getDeadline();
}

export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Berlin",
  }).format(d) + " Uhr";
}

export const BUDGET = process.env.BUDGET?.trim() || "";
export const UEBERGABE = process.env.UEBERGABE?.trim() || "";
