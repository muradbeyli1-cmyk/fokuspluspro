import type { Domain, Gender } from "./types";

/**
 * Yaş və cins normaları.
 * Dəyərlər inkişaf psixologiyası ədəbiyyatında (CPT, Go/No-Go, Corsi, Digit Span, sinxron tapping
 * tədqiqatları) təsvir olunan inkişaf trayektoriyasına əsaslanan istinad dəyərləridir.
 * Yaş üzrə xətti interpolyasiya aparılır, cins üçün isə orta dəyərə kiçik düzəliş tətbiq olunur.
 */
export const AGE_ANCHORS = [5, 7, 9, 12, 15, 18];

export interface MetricDef {
  key: string;
  label: string;
  unit: string;
  domain: Domain;
  higherBetter: boolean;
  mean: number[];
  sd: number[];
  gShift: number; // oğlan ortalaması - qız ortalaması, SD vahidi ilə
  dec: number;
  note: string;
}

export const METRICS: MetricDef[] = [
  { key: "hitRate", label: "Hədəfə düzgün cavab", unit: "%", domain: "attention", higherBetter: true,
    mean: [72, 82, 88, 92, 94, 95], sd: [14, 10, 7, 5, 4, 4], gShift: -0.15, dec: 0,
    note: "Hədəf göründükdə vaxtında toxunma faizi (buraxılmış hədəflər diqqət itkisini göstərir)." },
  { key: "rtSd", label: "Reaksiya dəyişkənliyi", unit: "ms", domain: "attention", higherBetter: false,
    mean: [330, 260, 200, 160, 130, 115], sd: [100, 70, 50, 35, 28, 25], gShift: 0.1, dec: 0,
    note: "Reaksiya vaxtlarının dalğalanması — diqqətin sabitliyinin ən həssas göstəricisi." },
  { key: "ngCommission", label: "Qadağaya rəğmən toxunma", unit: "%", domain: "impulsivity", higherBetter: false,
    mean: [38, 28, 20, 14, 10, 8], sd: [18, 15, 12, 9, 7, 6], gShift: 0.2, dec: 0,
    note: "'Toxunma' siqnalında yenə də toxunma faizi — cavabı ləngitmə qabiliyyəti." },
  { key: "cptCommission", label: "Lazımsız cavab (davamlı diqqət testi)", unit: "%", domain: "impulsivity", higherBetter: false,
    mean: [18, 12, 8, 5, 3.5, 3], sd: [10, 8, 5, 4, 3, 2.5], gShift: 0.2, dec: 1,
    note: "Hədəf olmayan stimula verilən cavablar." },
  { key: "extraPerMin", label: "Lazımsız toxunma", unit: "/dəq", domain: "hyperactivity", higherBetter: false,
    mean: [3.0, 2.0, 1.3, 0.9, 0.6, 0.5], sd: [2.5, 1.8, 1.2, 0.9, 0.6, 0.5], gShift: 0.3, dec: 1,
    note: "Heç bir stimul olmadığı anda edilən hərəkətlər — motor hiperaktivlik göstəricisi." },
  { key: "waitPerMin", label: "Gözləmə zamanı tez toxunma", unit: "/dəq", domain: "hyperactivity", higherBetter: false,
    mean: [4.0, 2.8, 1.8, 1.2, 0.8, 0.6], sd: [3.0, 2.2, 1.5, 1.0, 0.7, 0.5], gShift: 0.3, dec: 1,
    note: "Uzun gözləmə şəraitində səbirsizlik hərəkətlərinin tezliyi." },
  { key: "syncDev", label: "Ritmə uyğunluq sapması", unit: "ms", domain: "timing", higherBetter: false,
    mean: [150, 120, 95, 75, 62, 55], sd: [50, 38, 28, 20, 15, 13], gShift: 0.15, dec: 0,
    note: "Metronom döyüntüsü ilə toxunuş arasındakı orta mütləq fərq (Interactive Metronome prinsipi)." },
  { key: "timeErr", label: "Vaxt qiymətləndirmə xətası", unit: "%", domain: "timing", higherBetter: false,
    mean: [45, 35, 27, 20, 15, 13], sd: [20, 15, 12, 9, 7, 6], gShift: 0.05, dec: 0,
    note: "Hədəf müddəti (məs. 5 saniyə) daxili saatla ölçmə dəqiqliyi." },
  { key: "visualSpan", label: "Vizual-məkan yaddaş həcmi", unit: "element", domain: "memory", higherBetter: true,
    mean: [3.2, 4.0, 4.8, 5.5, 6.0, 6.3], sd: [0.8, 0.9, 0.9, 1.0, 1.0, 1.0], gShift: 0.1, dec: 1,
    note: "Corsi blokları: ardıcıllığı düzgün təkrar edilən ən uzun silsilə." },
  { key: "digitFwd", label: "Rəqəm yaddaşı — düz", unit: "rəqəm", domain: "memory", higherBetter: true,
    mean: [3.5, 4.3, 5.0, 5.6, 6.2, 6.6], sd: [0.8, 0.9, 1.0, 1.0, 1.1, 1.1], gShift: -0.05, dec: 1,
    note: "Qısamüddətli yaddaş həcmi." },
  { key: "digitBwd", label: "Rəqəm yaddaşı — tərs", unit: "rəqəm", domain: "memory", higherBetter: true,
    mean: [1.5, 2.6, 3.5, 4.2, 4.9, 5.3], sd: [0.8, 0.9, 0.9, 1.0, 1.0, 1.1], gShift: -0.05, dec: 1,
    note: "İşçi yaddaş: məlumatı saxlamaq və eyni zamanda çevirmək." },
  { key: "percAcc", label: "Qavrama dəqiqliyi", unit: "%", domain: "perception", higherBetter: true,
    mean: [68, 76, 83, 88, 91, 93], sd: [14, 12, 9, 7, 6, 5], gShift: 0.0, dec: 0,
    note: "Fərqləndirmə və fəza tapşırıqlarında düzgün cavab faizi." },
  { key: "percRt", label: "Qavrama sürəti", unit: "ms", domain: "perception", higherBetter: false,
    mean: [3600, 3000, 2400, 1900, 1600, 1450], sd: [1000, 800, 600, 450, 350, 300], gShift: 0.05, dec: 0,
    note: "Vizual qərar vermənin orta müddəti." },
];

export const METRIC_BY_KEY: Record<string, MetricDef> = Object.fromEntries(METRICS.map((m) => [m.key, m]));

function interp(arr: number[], age: number): number {
  const a = AGE_ANCHORS;
  if (age <= a[0]) return arr[0];
  if (age >= a[a.length - 1]) return arr[arr.length - 1];
  for (let i = 0; i < a.length - 1; i++) {
    if (age >= a[i] && age <= a[i + 1]) {
      const t = (age - a[i]) / (a[i + 1] - a[i]);
      return arr[i] + (arr[i + 1] - arr[i]) * t;
    }
  }
  return arr[arr.length - 1];
}

export function normFor(key: string, age: number, gender: Gender) {
  const d = METRIC_BY_KEY[key];
  const sd = interp(d.sd, age);
  const base = interp(d.mean, age);
  const shift = (gender === "male" ? 1 : -1) * d.gShift * sd * 0.5;
  return { mean: base + shift, sd, def: d };
}

export function zScore(key: string, value: number, age: number, gender: Gender): number {
  const { mean, sd, def } = normFor(key, age, gender);
  const z = ((value - mean) / sd) * (def.higherBetter ? 1 : -1);
  return Math.max(-3.5, Math.min(3.5, z));
}

export function ssFromZ(z: number) {
  return Math.max(40, Math.min(160, 100 + 15 * z));
}

export function standardScore(key: string, value: number, age: number, gender: Gender) {
  return ssFromZ(zScore(key, value, age, gender));
}

export function rawFromSS(key: string, age: number, gender: Gender, ss: number): number {
  const { mean, sd, def } = normFor(key, age, gender);
  const z = (ss - 100) / 15;
  return mean + z * sd * (def.higherBetter ? 1 : -1);
}

function erf(x: number) {
  const s = Math.sign(x);
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
export function percentile(ss: number): number {
  const z = (ss - 100) / 15;
  return Math.max(1, Math.min(99, Math.round(50 * (1 + erf(z / Math.SQRT2)))));
}

export type Band = "good" | "mid" | "low";
export function classify(ss: number): { band: Band; label: string; color: string; soft: string } {
  if (ss >= 90) return { band: "good", label: "Norma daxilində", color: "#2f9e6e", soft: "#dff3e8" };
  if (ss >= 80) return { band: "mid", label: "Sərhəd (diqqət tələb edir)", color: "#d9992b", soft: "#fbefd5" };
  return { band: "low", label: "Norma altı", color: "#d9634f", soft: "#fbe3dd" };
}

export function fmtVal(key: string, v: number): string {
  const d = METRIC_BY_KEY[key];
  if (!d) return String(Math.round(v));
  return v.toFixed(d.dec);
}
