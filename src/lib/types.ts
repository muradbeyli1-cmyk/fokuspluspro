export type Domain = "attention" | "impulsivity" | "hyperactivity" | "timing" | "memory" | "perception";
export const DOMAINS: Domain[] = ["attention", "impulsivity", "hyperactivity", "timing", "memory", "perception"];

export type AgeGroup = "g5_9" | "g9_12" | "g12_15" | "g15p";
export type Gender = "male" | "female";

export const DOMAIN_META: Record<
  Domain,
  { label: string; short: string; color: string; soft: string; icon: string; measures: string }
> = {
  attention: {
    label: "Diqqət",
    short: "Diqqət",
    color: "#2f9e9a",
    soft: "#dff3f1",
    icon: "🎯",
    measures: "Davamlı diqqət, hədəfi izləmə və reaksiya sabitliyi",
  },
  impulsivity: {
    label: "İmpulsivlik",
    short: "İmpuls",
    color: "#e9825f",
    soft: "#fde8df",
    icon: "✋",
    measures: "Düşünmədən cavab vermənin qarşısını almaq, ləngitmə bacarığı",
  },
  hyperactivity: {
    label: "Hiperaktivlik",
    short: "Aktivlik",
    color: "#e0a63c",
    soft: "#fbf0d6",
    icon: "🌿",
    measures: "Lazımsız hərəkət, gözləmə və özünü sakitləşdirmə",
  },
  timing: {
    label: "Zamanlama",
    short: "Zaman",
    color: "#8c7bd1",
    soft: "#ebe7f8",
    icon: "⏱️",
    measures: "Ritmə uyğunluq, vaxtı qiymətləndirmə və vaxtında hərəkət",
  },
  memory: {
    label: "Hafizə və yaddaş",
    short: "Hafizə",
    color: "#4f8fd6",
    soft: "#dfeafa",
    icon: "🧠",
    measures: "İşçi yaddaş, vizual-məkan və rəqəm yaddaşı",
  },
  perception: {
    label: "Qavrama",
    short: "Qavrama",
    color: "#5cb27c",
    soft: "#e0f3e7",
    icon: "👁️",
    measures: "Vizual fərqləndirmə, fəza təsəvvürü və emal sürəti",
  },
};

export const AGE_GROUPS: AgeGroup[] = ["g5_9", "g9_12", "g12_15", "g15p"];
export const AGE_GROUP_LABEL: Record<AgeGroup, string> = {
  g5_9: "5–9 yaş",
  g9_12: "9–12 yaş",
  g12_15: "12–15 yaş",
  g15p: "15+ yaş",
};

export interface TaskConfig {
  key: string;
  idx: number;
  mode: string;
  title: string;
  blurb: string;
  how: string;
  domain: Domain;
  icon: string;
  level: number; // 1..10
  p: number; // 0..1 progression
  ag: AgeGroup;
  durationSec: number;
  themeId: string;
  assess: boolean;
  parts?: TaskConfig[];
}

export interface Outcome {
  score: number; // 0-100
  metrics: Record<string, number>;
  durationSec: number;
}

export interface GameProps {
  cfg: TaskConfig;
  onDone: (o: Outcome) => void;
}

export const MEASURE_SESSIONS = [1, 5, 10, 15, 20, 25];
export const TOTAL_SESSIONS = 25;
