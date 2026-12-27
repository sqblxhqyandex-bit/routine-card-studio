// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "Skip to content",
  brandHome: "Routine Card Studio home",
  openMenu: "Menu",
  closeMenu: "Close",
  mainNavLabel: "Main",
  footerNavLabel: "Footer",
  // tool
  toolHeading: "Visual schedule maker",
  toolIntro: "Order your family's morning or bedtime steps, caption each card in two languages, and print a strip plus matching cut-apart cards.",
  toolStepsLabel: "Routine steps",
  toolStepsHint: "One step per line: pictogram | caption | second caption",
  toolStepsPlaceholder: "brush | Brush teeth | Cepillarse los dientes\nwash-hands | Wash hands | Lavarse las manos\npyjamas | Pyjamas | Pijamas",
  toolPictogramsLabel: "Add a pictogram step",
  toolPaperLabel: "Paper",
  toolPaperLetter: "Letter (8.5 × 11 in)",
  toolPaperA4: "A4 (210 × 297 mm)",
  toolCardSizeLabel: "Card size (mm)",
  toolInkSaverLabel: "Ink saver",
  toolInkSaverOn: "On",
  toolInkSaverOff: "Off",
  toolReadoutInkOn: "on",
  toolReadoutInkOff: "off",
  toolPrint: "Print my routine",
  toolPrintBusy: "Preparing your sheet…",
  toolSheetTitle: "Sheet preview",
  toolReadoutLabel: "Sheet summary",
  toolSavedTitle: "Saved cards",
  toolSavedEmpty: "Save a card here to reprint it at the same size if one goes missing.",
  toolSaveCard: "Save card",
  toolReprint: "Reprint",
  toolReprinted: "Added back to the sheet at its saved size.",
  toolRemoveStep: "Remove",
  toolStepsEmpty: "Add at least one step, one per line.",
  toolCardSizeError: "Card size must be between 20 and 200 mm.",
  toolStepsTrimmed: "One routine holds up to 12 steps; lines past 12 are left off.",
  toolSavedFull: "Three saved cards live in this browser. Remove one to keep another.",
  toolSavedClear: "Remove saved card",
  toolStripLabel: "Wall strip",
  toolCardsLabel: "Cut-apart cards",
  toolBoardLabel: "First-then board",
  toolRulerLabel: "50 mm ruler check",
  toolSheetCount: "Sheet {n} of {total}",
  toolPrintHint: "Print at 100% (actual size) so each card prints at {size} mm.",
  toolFirstThenPrefix: "First-then:",
  toolCardAriaSave: "Save {name} as a reprint card",
  toolSavedCount: "{n} saved",
  toolReadoutCards: "Cards",
  toolReadoutStrip: "Strip",
  toolReadoutInk: "Ink saver",
  toolReadoutPaper: "Paper",
  toolReadoutStep: "Step",
  toolReadoutRuler: "Ruler check",
  toolReadoutReprint: "Reprint",
  toolReadoutFirstThen: "First-then",
  toolNoCaption: "(no caption)",
  toolDerivedFirst: "First",
  toolDerivedThen: "Then",
  toolPrintPage: "Print",
  // contact
  contactEmailLabel: "Your email",
  contactEmailPlaceholder: "you@example.com",
  contactMessageLabel: "Your message",
  contactMessagePlaceholder: "What would you like help with?",
  contactSubmit: "Send message",
  contactSending: "Sending…",
  contactSent: "Thanks — your message was stored and we'll reply by email.",
  contactFailed: "Your message could not be sent. Please check the connection and try again.",
  contactEmailError: "Enter an email address we can reply to.",
  contactMessageError: "Tell us a little more so we can help.",
  contactMessageTooLong: "Messages are limited to 4000 characters.",
  contactFormTitle: "Send a message",
  // pricing
  pricingIncluded: "What is included",
  pricingOneTime: "one-time",
  pricingRecommended: "Recommended",
  pricingGet: "Get {tier}",
  pricingFreeNote: "Prices in USD, paid once. The free schedule maker stays free.",
  pricingCtaTitle: "Build a routine with the free maker",
  pricingCtaBody: "Order the steps, caption each card in two languages and print at the true card size.",
  faqHeading: "Questions about the packs",
  faqHeadingBilingual: "Questions about the bilingual schedule",
  bilingualPrintable: "Bilingual visual schedule printable",
  relatedLabel: "Related pages",
  guideTocLabel: "On this page",
  pricingSalesPaused: "Checkout is not connected yet. The free schedule maker works now.",
  // misc
  backToTool: "Back to the schedule maker",
  openTool: "Open the schedule maker",
  footnotePrivacy: "Routines you build stay in this browser.",
  errorGeneric: "Something went wrong. Please try again.",
  retry: "Try again",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolCardSizeError, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
