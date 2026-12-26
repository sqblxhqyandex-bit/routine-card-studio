// The preset's steps as they print: parsed by the builder's own engine, in
// running order, each card carrying its real pictogram and both caption lines.
import { PICTOGRAMS, PICTOGRAM_NAMES } from "./routine-icons";
import { BILINGUAL_MORNING_PRESET } from "@/lib/routine-preset";
import { parseSheet } from "@/lib/routine-sheet";

export function BilingualPresetSteps() {
  const sheet = parseSheet(
    {
      stepsText: BILINGUAL_MORNING_PRESET.steps,
      paper: BILINGUAL_MORNING_PRESET.paper,
      mmText: String(BILINGUAL_MORNING_PRESET.mm),
      inkSaver: BILINGUAL_MORNING_PRESET.ink === "on",
    },
    PICTOGRAM_NAMES,
  );

  return (
    <ol className="rc-preset-steps" data-preset-output>
      {sheet.steps.map((step, i) => (
        <li className="rc-preset-card" key={i}>
          <span className="rc-preset-icon" aria-hidden="true">
            {step.icon && PICTOGRAMS[step.icon] ? (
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
                {PICTOGRAMS[step.icon]}
              </svg>
            ) : null}
          </span>
          <span className="rc-preset-line1">{step.line1}</span>
          <span className="rc-preset-line2">{step.line2}</span>
        </li>
      ))}
    </ol>
  );
}
