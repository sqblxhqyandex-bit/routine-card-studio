"use client";

import { PICTOGRAMS } from "./routine-icons";
import { RULER_MM, cardLabel, type CardStep } from "@/lib/routine-sheet";

type Strings = Record<string, string>;

function Pic({ icon }: { icon: string | null }) {
  if (!icon || !PICTOGRAMS[icon]) return null;
  return (
    <svg
      className="rc-pic"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PICTOGRAMS[icon]}
    </svg>
  );
}

function Captions({ step }: { step: CardStep }) {
  if (!step.icon) return null;
  return (
    <span className="rc-caps">
      {step.line1 ? <span className="rc-cap">{step.line1}</span> : null}
      {step.line2 ? <span className="rc-cap rc-cap2">{step.line2}</span> : null}
    </span>
  );
}

function Art({ step }: { step: CardStep }) {
  if (step.icon) return <Pic icon={step.icon} />;
  return <span className="rc-textcard">{step.line1 || step.line2}</span>;
}

export function RulerMark({ strings }: { strings: Strings }) {
  const ticks = Array.from({ length: 51 }, (_, i) => i);
  return (
    <div className="rc-ruler">
      <svg
        className="rc-ruler-svg"
        viewBox="0 0 50 12"
        style={{ width: `${RULER_MM}mm`, height: "12mm" }}
        role="img"
        aria-label={`${strings.toolRulerLabel}: ${RULER_MM} mm`}
      >
        <line x1={0} y1={0.45} x2={50} y2={0.45} stroke="currentColor" strokeWidth={0.3} />
        {ticks.map((i) => (
          <line
            key={i}
            x1={i}
            y1={0}
            x2={i}
            y2={i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 4.5}
            stroke="currentColor"
            strokeWidth={0.28}
          />
        ))}
      </svg>
      <span className="rc-ruler-label">{RULER_MM} mm</span>
    </div>
  );
}

export function SheetPreview({
  steps,
  mm,
  strings,
  onSave,
  saveDisabled,
  ruler = true,
  compact = false,
}: {
  steps: CardStep[];
  mm: number;
  strings: Strings;
  onSave?: (step: CardStep) => void;
  saveDisabled?: boolean;
  ruler?: boolean;
  compact?: boolean;
}) {
  const cardHeight = Math.round(mm * 1.18);
  return (
    <>
      {ruler ? <RulerMark strings={strings} /> : null}
      {steps.length ? (
        <>
          <div className="rc-strip" role="list" aria-label={strings.toolStripLabel}>
            {steps.map((st, i) => (
              <div className="rc-strip-item" role="listitem" key={i}>
                <Art step={st} />
                <Captions step={st} />
              </div>
            ))}
          </div>

          {compact ? null : (
          <div className="rc-cards" role="group" aria-label={strings.toolCardsLabel}>
            {steps.map((st, i) => (
              <div
                className="rc-card"
                key={i}
                style={{ width: `${mm}mm`, minHeight: `${cardHeight}mm` }}
              >
                <div className="rc-card-inner">
                  <Art step={st} />
                  <Captions step={st} />
                </div>
                {onSave ? (
                  <button
                    type="button"
                    className={`small-btn rc-save-btn${i === 0 ? " rc-save-btn-primary" : ""}`}
                    data-save-card
                    aria-label={`${strings.toolCardAriaSave}: ${cardLabel(st)}`}
                    aria-disabled={saveDisabled ? "true" : undefined}
                    onClick={() => {
                      if (!saveDisabled) onSave(st);
                    }}
                  >
                    {strings.toolSaveCard}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          )}

          {compact ? null : steps.length >= 2 ? (
            <div className="rc-board" role="group" aria-label={strings.toolBoardLabel}>
              <div className="rc-frame">
                <span className="rc-frame-tag">{strings.toolDerivedFirst}</span>
                <Art step={steps[0]} />
                <Captions step={steps[0]} />
              </div>
              <span className="rc-board-arrow" aria-hidden="true">
                →
              </span>
              <div className="rc-frame">
                <span className="rc-frame-tag">{strings.toolDerivedThen}</span>
                <Art step={steps[1]} />
                <Captions step={steps[1]} />
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <p className="sheet-empty">{strings.toolSheetEmpty}</p>
      )}
    </>
  );
}
