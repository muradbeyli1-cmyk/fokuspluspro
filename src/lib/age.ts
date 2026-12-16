import type { AgeGroup } from "./types";

export function ageOf(birthDate: string, at: Date = new Date()): number {
  const b = new Date(birthDate + "T00:00:00");
  const ms = at.getTime() - b.getTime();
  return Math.max(0, ms / (365.25 * 24 * 3600 * 1000));
}

export function ageGroupOf(age: number): AgeGroup {
  if (age < 9) return "g5_9";
  if (age < 12) return "g9_12";
  if (age < 15) return "g12_15";
  return "g15p";
}

export function ageLabel(age: number): string {
  const y = Math.floor(age);
  const m = Math.floor((age - y) * 12);
  return m > 0 ? `${y} yaş ${m} ay` : `${y} yaş`;
}

export function genderLabel(g: string): string {
  return g === "female" ? "Qız" : "Oğlan";
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const x = typeof d === "string" ? new Date(d) : d;
  const dd = String(x.getDate()).padStart(2, "0");
  const mm = String(x.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${x.getFullYear()}`;
}
