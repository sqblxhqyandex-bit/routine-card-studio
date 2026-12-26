"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { PICTOGRAMS, PICTOGRAM_NAMES } from "./routine-icons";
import { SheetPreview } from "./SheetPreview";
import {
  DEFAULT_MM,
  MAX_MM,
  MAX_STEPS,
  MIN_MM,
  SAVED_LIMIT,
  cardLabel,
  formatReadout,
  parseSheet,
  type CardStep,
  type Paper,
} from "@/lib/routine-sheet";

type Strings = Record<string, string>;

type SavedCard = {
  id: string;
  icon: string | null;
  line1: string;
  line2: string;
  mm: number;
  paper: Paper;
};

const DEFAULT_STEPS = [
  "brush | Brush teeth | Cepillarse los dientes",
  "wash-hands | Wash hands | Lavarse las manos",
  "dress | Get dressed | Vestirse",
  "breakfast | Breakfast | Desayuno",
].join("\n");

const LS = {
  steps: "rc.steps.v1",
  paper: "rc.paper.v1",
  mm: "rc.mm.v1",
  ink: "rc.ink.v1",
  saved: "rc.saved.v1",
};

export function RoutineCardTool({ strings }: { strings: Strings }) {
  const [steps, setSteps] = useState(DEFAULT_STEPS);
  const [paper, setPaper] = useState<Paper>("letter");
  const [mmText, setMmText] = useState(String(DEFAULT_MM));
  const [ink, setInk] = useState<"off" | "on">("off");
  const [saved, setSaved] = useState<SavedCard[]>([]);
  const [reprint, setReprint] = useState<SavedCard | null>(null);
  const [printing, setPrinting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [hasUndo, setHasUndo] = useState(false);
  const prevRef = useRef<{ steps: string; paper: Paper; mm: string; ink: "off" | "on" } | null>(null);

  // Restore what this browser kept from a previous visit.
  useEffect(() => {
    try {
      const s = localStorage.getItem(LS.steps);
      const p = localStorage.getItem(LS.paper);
      const m = localStorage.getItem(LS.mm);
      const k = localStorage.getItem(LS.ink);
      const sv = localStorage.getItem(LS.saved);
      if (typeof s === "string") setSteps(s);
      if (p === "letter" || p === "a4") setPaper(p);
      if (typeof m === "string" && m !== "") setMmText(m);
      if (k === "on" || k === "off") setInk(k);
      if (sv) {
        const parsed = JSON.parse(sv);
        if (Array.isArray(parsed)) setSaved(parsed.slice(0, SAVED_LIMIT));
      }
    } catch {
      // A browser that refuses storage still builds and prints the sheet.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS.steps, steps);
      localStorage.setItem(LS.paper, paper);
      localStorage.setItem(LS.mm, mmText);
      localStorage.setItem(LS.ink, ink);
      localStorage.setItem(LS.saved, JSON.stringify(saved));
    } catch {
      // Storage full or blocked: the tool still works for this visit.
    }
  }, [hydrated, steps, paper, mmText, ink, saved]);

  // A sample from the page below loads here; the visitor's own work is kept
  // aside so one press puts it back.
  useEffect(() => {
    const onSample = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        | { steps?: string; paper?: Paper; mm?: number; ink?: "off" | "on" }
        | undefined;
      if (!detail || typeof detail.steps !== "string") return;
      prevRef.current = { steps, paper, mm: mmText, ink };
      setSteps(detail.steps);
      if (detail.paper === "letter" || detail.paper === "a4") setPaper(detail.paper);
      if (typeof detail.mm === "number") setMmText(String(detail.mm));
      if (detail.ink === "on" || detail.ink === "off") setInk(detail.ink);
      setReprint(null);
      setHasUndo(true);
    };
    window.addEventListener("rc:sample", onSample as EventListener);
    return () => window.removeEventListener("rc:sample", onSample as EventListener);
  }, [steps, paper, mmText, ink]);

  const sheet = useMemo(
    () =>
      parseSheet(
        { stepsText: steps, paper, mmText, inkSaver: ink === "on" },
        PICTOGRAM_NAMES,
      ),
    [steps, paper, mmText, ink],
  );

  const readout = useMemo(
    () =>
      formatReadout(
        {
          steps: sheet.steps,
          paper: sheet.paper,
          mm: sheet.mm ?? DEFAULT_MM,
          inkSaver: sheet.inkSaver,
          tooMany: sheet.tooMany,
          mmValid: sheet.mmValid,
        },
        strings,
        reprint
          ? { label: cardLabel(reprint), mm: reprint.mm, paper: reprint.paper }
          : null,
      ),
    [sheet, strings, reprint],
  );

  const savedFull = saved.length >= SAVED_LIMIT;
  const missingSteps = sheet.steps.length === 0;
  const canPrint = sheet.valid && !missingSteps && !printing;
  const state = sheet.mmValid ? "success" : "error";
  const printLabel = missingSteps
    ? strings.toolStepsEmpty
    : printing
      ? strings.toolPrintBusy
      : strings.toolPrint;

  const shownSteps: CardStep[] = reprint
    ? [{ icon: reprint.icon, line1: reprint.line1, line2: reprint.line2 }]
    : sheet.steps;
  const shownMm = reprint ? reprint.mm : (sheet.mm ?? DEFAULT_MM);
  const printPaper: Paper = reprint ? reprint.paper : sheet.paper;

  const editSteps = useCallback((value: string) => {
    setSteps(value);
    setReprint(null);
    setHasUndo(false);
  }, []);

  function addPictogram(id: string) {
    if (sheet.steps.length >= MAX_STEPS) return;
    const line = `${id} | `;
    editSteps(steps.trim() ? `${steps.replace(/\s+$/, "")}\n${line}` : line);
    const el = document.getElementById("steps") as HTMLTextAreaElement | null;
    if (el) {
      el.focus();
      const end = el.value.length;
      try {
        el.setSelectionRange(end, end);
      } catch {
        // Some browsers refuse selection on a not-yet-focused field.
      }
    }
  }

  function saveCard(step: CardStep) {
    if (!sheet.valid || savedFull || sheet.mm === null) return;
    const card: SavedCard = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      icon: step.icon,
      line1: step.line1,
      line2: step.line2,
      mm: sheet.mm,
      paper: sheet.paper,
    };
    setSaved([card, ...saved].slice(0, SAVED_LIMIT));
  }

  function reprintCard(card: SavedCard) {
    setReprint(card);
  }

  function removeSaved(id: string) {
    setSaved(saved.filter((c) => c.id !== id));
    if (reprint && reprint.id === id) setReprint(null);
  }

  function clearSaved() {
    setSaved([]);
    setReprint(null);
  }

  function undoSample() {
    const prev = prevRef.current;
    if (!prev) {
      setHasUndo(false);
      return;
    }
    setSteps(prev.steps);
    setPaper(prev.paper);
    setMmText(prev.mm);
    setInk(prev.ink);
    setReprint(null);
    setHasUndo(false);
  }

  function handlePrint() {
    if (!canPrint) {
      const target = !sheet.mmValid ? "card-size-mm" : "steps";
      const el = document.getElementById(target) as HTMLElement | null;
      if (el) el.focus();
      return;
    }
    setPrinting(true);
    window.requestAnimationFrame(() => {
      window.print();
      window.setTimeout(() => setPrinting(false), 400);
    });
  }

  return (
    <div
      className="rc-tool"
      data-capability="routine-card-sheet"
      data-operation="build-sheet"
      data-state={state}
    >
      <style>{`@page { size: ${printPaper === "a4" ? "A4" : "letter"}; margin: 12mm; }`}</style>

      <div className="tool-frame">
        <div className="tool-editor">
          <div className="tool-field">
            <label htmlFor="steps">{strings.toolStepsLabel}</label>
            <p className="field-hint" id="steps-hint">
              {strings.toolStepsHint}
            </p>
            <textarea
              id="steps"
              name="steps"
              className="tool-input"
              data-tool-input="steps"
              rows={5}
              spellCheck={false}
              value={steps}
              placeholder={strings.toolStepsPlaceholder}
              aria-describedby="steps-hint"
              onChange={(e) => editSteps(e.target.value)}
            />
            {sheet.tooMany ? (
              <p className="field-error" data-steps-trimmed>
                {strings.toolStepsTrimmed}
              </p>
            ) : null}
          </div>

          <div className="field-row">
            <div className="tool-field">
              <label htmlFor="paper">{strings.toolPaperLabel}</label>
              <select
                id="paper"
                name="paper"
                className="tool-input"
                data-tool-input="paper"
                value={paper}
                onChange={(e) => {
                  setPaper(e.target.value === "A4" ? "a4" : "letter");
                  setReprint(null);
                }}
              >
                <option value="Letter">{strings.toolPaperLetter}</option>
                <option value="A4">{strings.toolPaperA4}</option>
              </select>
            </div>

            <div className="tool-field">
              <label htmlFor="card-size-mm">{strings.toolCardSizeLabel}</label>
              <input
                id="card-size-mm"
                name="card-size-mm"
                className="tool-input"
                data-tool-input="card-size-mm"
                type="number"
                inputMode="numeric"
                min={MIN_MM}
                max={MAX_MM}
                step={1}
                value={mmText}
                aria-invalid={!sheet.mmValid ? "true" : undefined}
                aria-describedby={!sheet.mmValid ? "card-size-error" : undefined}
                onChange={(e) => {
                  setMmText(e.target.value);
                  setReprint(null);
                }}
              />
              {!sheet.mmValid ? (
                <p className="field-error" id="card-size-error" role="alert">
                  {strings.toolCardSizeError}
                </p>
              ) : null}
            </div>

            <div className="tool-field">
              <label htmlFor="ink-saver">{strings.toolInkSaverLabel}</label>
              <select
                id="ink-saver"
                name="ink-saver"
                className="tool-input"
                data-tool-input="ink-saver"
                value={ink}
                onChange={(e) => {
                  setInk(e.target.value === "on" ? "on" : "off");
                  setReprint(null);
                }}
              >
                <option value="off">{strings.toolInkSaverOff}</option>
                <option value="on">{strings.toolInkSaverOn}</option>
              </select>
            </div>
          </div>

          <details className="rc-picker">
            <summary>{strings.toolPictogramsLabel}</summary>
            <div className="pictogram-strip">
              {PICTOGRAM_NAMES.map((id) => (
                <button
                  type="button"
                  key={id}
                  className="icon-tile"
                  onClick={() => addPictogram(id)}
                  aria-label={id.replace(/-/g, " ")}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    {PICTOGRAMS[id]}
                  </svg>
                  <span className="icon-tile-label">{id.replace(/-/g, " ")}</span>
                </button>
              ))}
            </div>
          </details>

          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary print-btn"
              data-print
              data-jtbd-action
              aria-disabled={missingSteps ? "true" : undefined}
              onClick={handlePrint}
            >
              {printLabel}
            </button>
            {hasUndo ? (
              <button type="button" className="small-btn" data-undo-sample onClick={undoSample}>
                {strings.toolUndo}
              </button>
            ) : null}
            {reprint ? (
              <button type="button" className="small-btn" onClick={() => setReprint(null)}>
                {strings.backToSheet}
              </button>
            ) : null}
          </div>

          <div className="tool-readout">
            <h3 className="saved-title">{strings.toolReadoutTitle}</h3>
            <pre
              className="tool-output"
              data-tool-output
              data-state={readout.state}
              role="region"
              aria-label={strings.toolReadoutLabel}
            >
              {readout.text}
            </pre>
            <p className="field-hint">{strings.toolPrintHint}</p>
          </div>

          <div className="saved-panel">
            <div className="saved-head">
              <h3 className="saved-title">{strings.toolSavedTitle}</h3>
              {saved.length ? (
                <button type="button" className="small-btn" onClick={clearSaved}>
                  {strings.toolSavedClear}
                </button>
              ) : null}
            </div>
            <div className="saved-list" data-saved-cards>
              {saved.length === 0 ? (
                <p className="saved-empty">{strings.toolSavedEmpty}</p>
              ) : (
                saved.map((card) => (
                  <div className="saved-item" key={card.id}>
                    <span className="saved-name">
                      {cardLabel(card)} at {card.mm} mm
                      <small>
                        {card.paper === "a4" ? strings.toolPaperA4 : strings.toolPaperLetter}
                      </small>
                    </span>
                    <button
                      type="button"
                      className="small-btn"
                      data-reprint-card
                      onClick={() => reprintCard(card)}
                    >
                      {strings.toolReprint}
                    </button>
                    <button
                      type="button"
                      className="saved-remove"
                      aria-label={`${strings.toolRemoveStep}: ${cardLabel(card)}`}
                      onClick={() => removeSaved(card.id)}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
            {savedFull ? (
              <p className="field-hint">
                {strings.toolSavedFull}{" "}
                <Link href="/pricing/">{strings.pricingMore}</Link>
              </p>
            ) : null}
          </div>
        </div>

        <div className="sheet-pane">
          <div className="sheet-pane-head">
            <h2 className="saved-title">{strings.toolSheetTitle}</h2>
            <span className="tool-meta">
              {sheet.steps.length} {sheet.steps.length === 1 ? "card" : "cards"} · {shownMm} mm
            </span>
          </div>
          <div className="sheet-stack" data-sheet-preview data-state={state}>
            {sheet.valid || reprint ? (
              <div
                className={`sheet-paper sheet-arrive${sheet.inkSaver ? " ink-saver" : ""}`}
                data-sheet-paper
              >
                {reprint ? (
                  <p className="rc-reprint-note">
                    {strings.toolReadoutReprint}: {cardLabel(reprint)} at {reprint.mm} mm —{" "}
                    {reprint.paper === "a4" ? strings.toolPaperA4 : strings.toolPaperLetter}
                  </p>
                ) : null}
                <SheetPreview
                  steps={shownSteps}
                  mm={shownMm}
                  strings={strings}
                  onSave={reprint ? undefined : saveCard}
                  saveDisabled={!sheet.valid || savedFull}
                />
              </div>
            ) : (
              <p className="sheet-empty">{strings.toolCardSizeError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
