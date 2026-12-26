// The bilingual morning routine the builder opens on. The landing page's
// step-by-step render reads this same preset, so what it shows is the
// builder's own output, never a retyped copy.
import { DEFAULT_MM, type Paper } from "./routine-sheet";

export const BILINGUAL_MORNING_PRESET: {
  steps: string;
  paper: Paper;
  mm: number;
  ink: "off" | "on";
} = {
  steps: [
    "brush | Brush teeth | Cepillarse los dientes",
    "wash-hands | Wash hands | Lavarse las manos",
    "dress | Get dressed | Vestirse",
    "breakfast | Breakfast | Desayuno",
  ].join("\n"),
  paper: "letter",
  mm: DEFAULT_MM,
  ink: "off",
};
