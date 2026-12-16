"use client";
import type { GameProps } from "@/lib/types";
import { MODES } from "@/lib/modes";
import TapEngine from "./TapEngine";
import ChoiceEngine from "./ChoiceEngine";
import SpanEngine from "./SpanEngine";
import BoardEngine from "./BoardEngine";
import TimingEngine from "./TimingEngine";

export default function GameHost({ cfg, onDone }: GameProps) {
  const fam = MODES[cfg.mode]?.family;
  switch (fam) {
    case "tap": return <TapEngine cfg={cfg} onDone={onDone} />;
    case "choice": return <ChoiceEngine cfg={cfg} onDone={onDone} />;
    case "span": return <SpanEngine cfg={cfg} onDone={onDone} />;
    case "board": return <BoardEngine cfg={cfg} onDone={onDone} />;
    case "timing": return <TimingEngine cfg={cfg} onDone={onDone} />;
    default: return <div className="p-10 text-center">Tapşırıq tapılmadı</div>;
  }
}
