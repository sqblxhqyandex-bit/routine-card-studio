// Routine card sheet engine: turns the typed step list into the data the
// preview, the print sheet and the readout are drawn from. Pure functions so
// the same code runs in the browser and in the site's own checks.

export type Paper = "letter" | "a4";

export type CardStep = {
  icon: string | null;
  line1: string;
  line2: string;
};

export type SheetInput = {
  stepsText: string;
  paper: Paper;
  mmText: string;
  inkSaver: boolean;
};

export type SheetError = "size" | "tooMany";

export type ParsedSheet = {
  steps: CardStep[];
  paper: Paper;
  mm: number | null;
  mmValid: boolean;
  inkSaver: boolean;
  tooMany: boolean;
  errors: SheetError[];
  valid: boolean;
};

export type ReprintInfo = {
  label: string;
  mm: number;
  paper: Paper;
};

export const MIN_MM = 20;
export const MAX_MM = 200;
export const MAX_STEPS = 12;
export const SAVED_LIMIT = 3;
export const RULER_MM = 50;
export const DEFAULT_MM = 60;

export const PAPER_LABELS: Record<Paper, string> = {
  letter: "Letter (8.5 × 11 in)",
  a4: "A4 (210 × 297 mm)",
};

export function parseSteps(text: string, knownIcons: Iterable<string>): CardStep[] {
  const known = new Set(knownIcons);
  const out: CardStep[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split("|").map((p) => p.trim());
    const first = parts[0] ?? "";
    if (known.has(first)) {
      out.push({
        icon: first,
        line1: parts[1] ?? "",
        line2: parts.slice(2).filter(Boolean).join(" "),
      });
    } else {
      out.push({ icon: null, line1: parts.filter(Boolean).join(" "), line2: "" });
    }
  }
  return out;
}

export function parseSheet(input: SheetInput, knownIcons: Iterable<string>): ParsedSheet {
  const allSteps = parseSteps(input.stepsText, knownIcons);
  const raw = String(input.mmText ?? "").trim();
  const mmValue = raw === "" ? NaN : Number(raw);
  const mmValid = Number.isFinite(mmValue) && mmValue >= MIN_MM && mmValue <= MAX_MM;
  const tooMany = allSteps.length > MAX_STEPS;
  const steps = tooMany ? allSteps.slice(0, MAX_STEPS) : allSteps;
  const errors: SheetError[] = [];
  if (!mmValid) errors.push("size");
  return {
    steps,
    paper: input.paper,
    mm: mmValid ? Math.round(mmValue) : null,
    mmValid,
    inkSaver: input.inkSaver,
    tooMany,
    errors,
    valid: errors.length === 0,
  };
}

export function cardLabel(step: { icon: string | null; line1: string; line2: string }): string {
  const text = step.line1.trim() || step.line2.trim();
  if (text) return text;
  if (step.icon) return step.icon.replace(/-/g, " ");
  return "";
}

export function stepCaption(step: CardStep, noCaption: string): string {
  const a = step.line1.trim();
  const b = step.line2.trim();
  if (a && b) return `${a} / ${b}`;
  if (a) return a;
  if (b) return b;
  return noCaption;
}

export type ReadoutStrings = Record<string, string>;

export function formatReadout(
  sheet: {
    steps: CardStep[];
    paper: Paper;
    mm: number;
    inkSaver: boolean;
    tooMany: boolean;
    mmValid: boolean;
  },
  t: ReadoutStrings,
  reprint?: ReprintInfo | null,
): { text: string; state: "error" | "ready" } {
  if (!sheet.mmValid) {
    return { text: t.toolCardSizeError, state: "error" };
  }
  const lines: string[] = [];
  if (sheet.tooMany) lines.push(t.toolStepsTrimmed);
  if (reprint) {
    const paper = reprint.paper === "a4" ? "A4" : "Letter";
    lines.push(`${t.toolReadoutReprint}: ${reprint.label} at ${reprint.mm} mm on ${paper}`);
  }
  lines.push(`${t.toolReadoutPaper}: ${sheet.paper === "a4" ? t.toolPaperA4 : t.toolPaperLetter}`);
  lines.push(`${t.toolReadoutCards}: ${sheet.steps.length} at ${sheet.mm} mm`);
  lines.push(`${t.toolReadoutStrip}: ${sheet.steps.length} ${sheet.steps.length === 1 ? "step" : "steps"}`);
  lines.push(
    `${t.toolReadoutInk}: ${
      sheet.inkSaver ? (t.toolReadoutInkOn ?? "on") : (t.toolReadoutInkOff ?? "off")
    }`,
  );
  sheet.steps.forEach((st, i) => {
    lines.push(`${t.toolReadoutStep} ${i + 1}: ${stepCaption(st, t.toolNoCaption)}`);
  });
  if (sheet.steps.length >= 2) {
    const a = cardLabel(sheet.steps[0]) || t.toolNoCaption;
    const b = cardLabel(sheet.steps[1]) || t.toolNoCaption;
    lines.push(`${t.toolReadoutFirstThen}: ${a} → ${b}`);
  }
  lines.push(`${t.toolReadoutRuler}: ${RULER_MM} mm`);
  return { text: lines.join("\n"), state: "ready" };
}
