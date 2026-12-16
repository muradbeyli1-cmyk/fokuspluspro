import type { AgeGroup } from "./types";

export interface Theme {
  id: string;
  name: string; // tapşırıq adında istifadə olunur
  hue: number;
  good: string[];
  bad: string[];
}

export const THEMES: Theme[] = [
  { id: "ocean", name: "Okean", hue: 195, good: ["🐟", "🐠", "🐡", "🐙", "🦀", "🐢"], bad: ["🦈", "🐊", "🦑"] },
  { id: "forest", name: "Meşə", hue: 130, good: ["🐿️", "🦉", "🐰", "🦔", "🦌", "🐻"], bad: ["🐺", "🦊", "🕷️"] },
  { id: "farm", name: "Ferma", hue: 45, good: ["🐄", "🐑", "🐓", "🐖", "🐴", "🦆"], bad: ["🐺", "🦊", "🐍"] },
  { id: "garden", name: "Bağça", hue: 350, good: ["🍎", "🍓", "🍒", "🍐", "🍊", "🍇"], bad: ["🐛", "🐌", "🦟"] },
  { id: "space", name: "Kosmos", hue: 250, good: ["⭐", "🌟", "🪐", "🌙", "☄️", "🚀"], bad: ["👽", "🛸", "💥"] },
  { id: "sweets", name: "Şirniyyat", hue: 20, good: ["🍪", "🧁", "🍩", "🍰", "🍭", "🍫"], bad: ["🌶️", "🧅", "🍋"] },
  { id: "road", name: "Yol", hue: 215, good: ["🚗", "🚕", "🚌", "🚒", "🚜", "🚲"], bad: ["🚧", "⛔", "🚷"] },
  { id: "arena", name: "Stadion", hue: 100, good: ["⚽", "🏀", "🎾", "🏐", "🏈", "⚾"], bad: ["🧱", "💣", "🔥"] },
  { id: "jungle", name: "Cəngəl", hue: 150, good: ["🦁", "🐘", "🦒", "🦓", "🐒", "🦜"], bad: ["🐍", "🐊", "🦂"] },
  { id: "castle", name: "Sehrli qala", hue: 280, good: ["🏰", "👑", "🧙", "🧚", "🦄", "🐉"], bad: ["👹", "👻", "🕸️"] },
  { id: "polar", name: "Qütb", hue: 205, good: ["🐧", "⛄", "🦌", "🐋", "❄️", "🧊"], bad: ["🔥", "🌋", "☀️"] },
  { id: "music", name: "Musiqi", hue: 300, good: ["🎵", "🎸", "🥁", "🎹", "🎺", "🎻"], bad: ["📢", "🔔", "🚨"] },
  { id: "neon", name: "Neon", hue: 270, good: ["🔷", "🔶", "🟣", "🟢", "🔵", "🟡"], bad: ["🔴", "⬛", "🟤"] },
  { id: "code", name: "Kod", hue: 175, good: ["A", "K", "M", "R", "S", "T"], bad: ["X", "Z", "Q"] },
  { id: "matrix", name: "Matris", hue: 160, good: ["2", "4", "6", "8", "5", "3"], bad: ["7", "9", "1"] },
  { id: "vector", name: "Vektor", hue: 230, good: ["⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️"], bad: ["⬅️", "↖️", "↕️"] },
  { id: "prism", name: "Prizma", hue: 320, good: ["◆", "●", "▲", "■", "★", "✚"], bad: ["◇", "○", "△", "□", "☆"] },
  { id: "crystal", name: "Kristal", hue: 190, good: ["💎", "🔮", "🪙", "🏆", "🔑", "⚙️"], bad: ["💣", "🧨", "☠️"] },
  { id: "tech", name: "Texno", hue: 220, good: ["💻", "📱", "🎧", "📷", "🔋", "🕹️"], bad: ["🔌", "📵", "🪫"] },
  { id: "nature", name: "Təbiət", hue: 120, good: ["🌲", "🌸", "🍀", "🌻", "🌵", "🍄"], bad: ["🔥", "🌪️", "⚡"] },
];

const BY_ID: Record<string, Theme> = Object.fromEntries(THEMES.map((t) => [t.id, t]));
export const getTheme = (id: string): Theme => BY_ID[id] ?? THEMES[0];
export const allOf = (t: Theme) => [...t.good, ...t.bad];

export const AGE_THEMES: Record<AgeGroup, string[]> = {
  g5_9: ["ocean", "forest", "farm", "garden", "sweets", "jungle", "polar", "music", "castle", "road", "space", "arena"],
  g9_12: ["space", "arena", "jungle", "road", "castle", "ocean", "crystal", "music", "nature", "tech", "polar", "sweets"],
  g12_15: ["neon", "space", "tech", "crystal", "prism", "arena", "vector", "nature", "code", "matrix", "road", "music"],
  g15p: ["prism", "code", "matrix", "neon", "vector", "tech", "crystal", "nature", "space", "arena", "road", "music"],
};

/** Asimmetrik emojilər (güzgü tapşırıqları üçün) */
export const ASYM_EMOJI = ["🐟", "🐢", "🦆", "🐴", "🐘", "🦒", "🚗", "🐌", "🐕", "🦜", "🐿️", "🦔"];
export const ASYM_LETTERS = ["F", "G", "J", "L", "P", "R", "Q", "K", "N", "S"];
