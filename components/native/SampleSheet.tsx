"use client";

import { useMemo } from "react";
import { PICTOGRAM_NAMES } from "./routine-icons";
import { SheetPreview } from "./SheetPreview";
import { formatReadout, parseSheet, type Paper } from "@/lib/routine-sheet";

type Strings = Record<string, string>;

// A real bedtime routine built from the same pictograms the builder uses.
// The input text and the sheet below it are produced by the tool's own engine.
export const SAMPLE_ROUTINE = {
  steps: [
    "bath | Take a bath | Tomar un baño",
    "pyjamas | Pyjamas | Pijama",
    "brush | Brush teeth | Cepillarse los dientes",
    "story | Story time | Cuento",
  ].join("\n"),
  paper: "a4" as Paper,
  mm: 80,
  ink: "off" as "off" | "on",
};

export function SampleSheet({ strings }: { strings: Strings }) {
  const sheet = useMemo(
    () =>
      parseSheet(
        {
          stepsText: SAMPLE_ROUTINE.steps,
          paper: SAMPLE_ROUTINE.paper,
          mmText: String(SAMPLE_ROUTINE.mm),
          inkSaver: SAMPLE_ROUTINE.ink === "on",
        },
        PICTOGRAM_NAMES,
      ),
    [],
  );
  const readout = useMemo(
    () =>
      formatReadout(
        {
          steps: sheet.steps,
          paper: sheet.paper,
          mm: sheet.mm ?? SAMPLE_ROUTINE.mm,
          inkSaver: sheet.inkSaver,
          tooMany: sheet.tooMany,
          mmValid: sheet.mmValid,
        },
        strings,
      ),
    [sheet, strings],
  );

  function trySample() {
    window.dispatchEvent(
      new CustomEvent("rc:sample", {
        detail: {
          steps: SAMPLE_ROUTINE.steps,
          paper: SAMPLE_ROUTINE.paper,
          mm: SAMPLE_ROUTINE.mm,
          ink: SAMPLE_ROUTINE.ink,
        },
      }),
    );
    const tool = document.getElementById("working-tool");
    if (tool) tool.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      const el = document.getElementById("steps") as HTMLTextAreaElement | null;
      if (el) el.focus({ preventScroll: true });
    }, 420);
  }

  return (
    <figure className="rc-sample" data-shipsite-sample>
      <figcaption className="rc-sample-tag">{strings.sampleLabel}</figcaption>

      <div className="rc-sample-grid">
        <div className="rc-sample-block">
          <h3 className="rc-sample-label">{strings.sampleInputLabel}</h3>
          <pre className="rc-sample-input">{SAMPLE_ROUTINE.steps}</pre>
          <p className="field-hint">
            {strings.toolPaperA4} · {SAMPLE_ROUTINE.mm} mm
          </p>
        </div>

        <div className="rc-sample-block">
          <h3 className="rc-sample-label">{strings.sampleOutputLabel}</h3>
          <div className="sheet-paper rc-sample-paper">
            <SheetPreview steps={sheet.steps} mm={SAMPLE_ROUTINE.mm} strings={strings} compact />
          </div>
          <pre className="tool-output rc-sample-out">{readout.text}</pre>
        </div>
      </div>

      <div className="rc-sample-actions">
        <button type="button" className="btn btn-primary" data-try-sample onClick={trySample}>
          {strings.sampleTry}
        </button>
        <span className="field-hint">{strings.sampleTryHint}</span>
      </div>
    </figure>
  );
}
