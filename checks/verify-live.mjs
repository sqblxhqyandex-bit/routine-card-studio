import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(1);
}
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const engine = BROWSER === "webkit" ? webkit : chromium;
const isChromium = BROWSER !== "webkit";
const FIXTURES = process.env.SHIPSITE_FIXTURES ? JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")) : null;

const result = {
  controls: [],
  downloads: [],
  overflow: [],
  consoleErrors: [],
  failedRequests: [],
  realInput: [],
};

function report(name, ok, detail) {
  result.controls.push({ name, ok: !!ok, detail: String(detail).slice(0, 180) });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${detail}`);
}

function attach(page, label) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/\[Report Only\]|report-only mode/i.test(text)) return;
    result.consoleErrors.push(`${label}: ${text}`.slice(0, 220));
  });
  page.on("pageerror", (err) => {
    result.consoleErrors.push(`${label}: ${String(err.message || err)}`.slice(0, 220));
  });
  page.on("requestfailed", (req) => {
    if (!req.url().startsWith(BASE)) return;
    result.failedRequests.push(`${label}: ${req.method()} ${req.url()} ${req.failure()?.errorText || ""}`.slice(0, 220));
  });
  page.on("response", (res) => {
    if (!res.url().startsWith(BASE)) return;
    if (res.status() >= 400) result.failedRequests.push(`${label}: ${res.status()} ${res.url()}`.slice(0, 220));
  });
}

async function checkOverflow(page, label, maxWidth) {
  const info = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (info.scrollWidth > maxWidth + 1) {
    result.overflow.push(`${label}: scrollWidth ${info.scrollWidth} > ${maxWidth}`);
    return false;
  }
  return true;
}

const SAMPLE_STEPS = [
  "wake-up | Wake up | 7:00 a.m.",
  "breakfast | Breakfast | Eat at the table",
  "brush-teeth | Brush teeth | 2 minutes",
].join("\n");

async function waitReadout(page) {
  await page.waitForFunction(() => {
    const el = document.querySelector("[data-tool-output]");
    return el && (el.textContent || "").trim().length > 0;
  }, null, { timeout: 20000 });
  return (await page.locator("[data-tool-output]").innerText()).trim();
}

async function runTool(page, prefix, phone) {
  const root = page.locator('[data-capability="routine-card-sheet"]').first();
  const steps = page.locator("#steps").first();
  await steps.waitFor({ state: "visible", timeout: 20000 });

  // empty state: primary is not-ready, no result box
  const printBtn = page.locator("button[data-print]").first();
  await printBtn.waitFor({ state: "visible", timeout: 15000 });

  // 1. paste steps
  await steps.fill(SAMPLE_STEPS);
  let text = await waitReadout(page);
  report(`${prefix} steps readout`, /Cards:\s*3 at 60 mm/.test(text) && /Ruler check:\s*50 mm/.test(text) && /Wake up \/ 7:00 a\.m\./.test(text), text.split("\n").slice(0, 6).join(" | "));

  // 2. preview cards
  const cards = await page.locator("[data-sheet-paper] [data-card-index], [data-sheet-paper] .card-face, [data-sheet-paper] article").count();
  report(`${prefix} sheet preview`, cards >= 3, `${cards} card faces in preview`);
  const stateAttr = await root.getAttribute("data-state");
  report(`${prefix} tool state success`, stateAttr === "success", `data-state=${stateAttr}`);

  // 3. paper select
  const paper = page.locator("#paper").first();
  if (await paper.count()) {
    const before = text;
    await paper.selectOption("a4");
    await page.waitForTimeout(150);
    text = await waitReadout(page);
    report(`${prefix} paper A4`, /A4/.test(text) && text !== before, text.split("\n")[0]);
    await paper.selectOption("letter");
    await page.waitForTimeout(100);
    text = await waitReadout(page);
  }

  // 4. ink saver
  const ink = page.locator("#ink-saver").first();
  if (await ink.count()) {
    const before = text;
    await ink.setChecked(true);
    await page.waitForTimeout(150);
    text = await waitReadout(page);
    report(`${prefix} ink saver`, /ink/i.test(text) && text !== before, text.split("\n").find((l) => /ink/i.test(l)) || "changed");
    await ink.setChecked(false);
    await page.waitForTimeout(100);
  }

  // 5. card size out of range -> error next to the field
  const mm = page.locator("#card-size-mm").first();
  if (await mm.count()) {
    await mm.fill("15");
    await page.waitForTimeout(200);
    text = await waitReadout(page);
    const errShown = /Card size must be between 20 and 200 mm/.test(text) || /Card size must be between 20 and 200 mm/.test(await page.locator("body").innerText());
    report(`${prefix} size error`, errShown, text.split("\n")[0]);
    await mm.fill("60");
    await page.waitForTimeout(150);
    text = await waitReadout(page);
  }

  // 6. sample from the page below + undo
  const stepsBefore = await steps.inputValue();
  const sampleBtn = page.locator('button:has-text("sample"), button:has-text("Sample"), button:has-text("example"), button:has-text("Example")').first();
  if (await sampleBtn.count()) {
    await sampleBtn.click();
    await page.waitForTimeout(400);
    const afterSample = await steps.inputValue();
    const sampleReadout = await waitReadout(page);
    report(`${prefix} sample loads`, afterSample.length > 0 && /Ruler check/.test(sampleReadout), `${afterSample.split("\n").length} lines`);
    const undo = page.locator("[data-undo-sample]").first();
    if (await undo.count()) {
      await undo.click();
      await page.waitForTimeout(400);
      const undone = await steps.inputValue();
      report(`${prefix} sample undo`, undone === stepsBefore, undone === stepsBefore ? "restored own steps" : "steps differ after undo");
    } else {
      report(`${prefix} sample undo`, false, "no undo control");
    }
  } else {
    report(`${prefix} sample button`, true, "no sample control on this page");
  }

  // 7. print action
  await steps.fill(SAMPLE_STEPS);
  await waitReadout(page);
  const printedBefore = await page.evaluate(() => window.__printed || 0);
  await printBtn.click();
  await page.waitForTimeout(300);
  const printedAfter = await page.evaluate(() => window.__printed || 0);
  report(`${prefix} print action`, printedAfter > printedBefore, `window.print called ${printedAfter} time(s)`);

  // 8. saved card / reprint if offered
  const saveBtn = page.locator('button:has-text("Save"), button:has-text("save")').first();
  if (await saveBtn.count()) {
    try {
      await saveBtn.click();
      await page.waitForTimeout(500);
      text = await waitReadout(page);
      report(`${prefix} save card`, /Reprint:|reprint/i.test(text) || /saved/i.test(await page.locator("body").innerText()), text.split("\n").slice(0, 2).join(" | "));
    } catch (e) {
      report(`${prefix} save card`, false, String(e.message).slice(0, 120));
    }
  }
}

const browser = await engine.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  window.__printed = 0;
  window.print = () => { window.__printed = (window.__printed || 0) + 1; };
});
const page = await context.newPage();
attach(page, "desktop");

// ---- real input first (Chromium only) ----
let realInputDone = false;
if (isChromium && FIXTURES) {
  const assignment = (FIXTURES.assignments || []).find((a) => a.tool === "routine-card-sheet");
  if (assignment) {
    const fixture = FIXTURES.fixtures[assignment.fixture];
    const filePath = path.join(process.cwd(), FIXTURES.dir, fixture.file);
    const text = fs.readFileSync(filePath, "utf8");
    const assign2 = (FIXTURES.assignments || []).filter((a) => a.tool === "routine-card-sheet");
    const t0 = Date.now();
    try {
      await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
      await page.locator("#steps").waitFor({ state: "visible", timeout: 30000 });
      await page.locator("#steps").fill(text);
      const readout = await waitReadout(page);
      const stateAttr = await page.locator('[data-capability="routine-card-sheet"]').first().getAttribute("data-state");
      const ok = /Cards:\s*\d+ at/.test(readout) && /Ruler check:\s*50 mm/.test(readout);
      result.realInput.push({
        tool: "routine-card-sheet",
        fixtures: assign2.map((a) => a.fixture),
        ok,
        finished: true,
        seconds: Math.round((Date.now() - t0) / 1000),
        detail: ok ? `readout ready (${stateAttr}): ${readout.split("\n").slice(0, 3).join(" | ")}` : `unexpected readout: ${readout.slice(0, 120)}`,
      });
      realInputDone = ok;
    } catch (e) {
      result.realInput.push({
        tool: "routine-card-sheet",
        fixtures: assign2.map((a) => a.fixture),
        ok: false,
        finished: true,
        seconds: Math.round((Date.now() - t0) / 1000),
        detail: String(e.message).slice(0, 180),
      });
    }
  }
}

// ---- core tool flow ----
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.evaluate(() => { try { localStorage.clear(); } catch {} });
await page.reload({ waitUntil: "networkidle" });
await runTool(page, "desktop", false);

// geometry on the first screen after filling (desktop)
await page.locator("#steps").fill(SAMPLE_STEPS);
await waitReadout(page);
const geom = await page.evaluate(() => {
  const pick = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
  };
  return {
    h: window.innerHeight,
    steps: pick("#steps"),
    print: pick("button[data-print]"),
    output: pick("[data-tool-output]"),
  };
});
report("desktop first screen", geom.steps && geom.print && geom.print.bottom <= geom.h && geom.steps.top >= 0 && geom.steps.bottom <= geom.h, JSON.stringify(geom));
await checkOverflow(page, "desktop /", 1440);

// ---- other pages at desktop ----
const routes = ["/pricing/", "/privacy/", "/contact/", "/terms/", "/cookies/", "/refund/"];
for (const route of routes) {
  try {
    const resp = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const status = resp ? resp.status() : 0;
    const heading = (await page.locator("h1").first().innerText().catch(() => "")).trim();
    report(`page ${route}`, status === 200 && heading.length > 0 && heading.length < 120, `${status} h1="${heading.slice(0, 60)}"`);
    await checkOverflow(page, `desktop ${route}`, 1440);
  } catch (e) {
    report(`page ${route}`, false, String(e.message).slice(0, 120));
  }
}

// pricing: no dead checkout when sales are paused
try {
  await page.goto(`${BASE}/pricing/`, { waitUntil: "networkidle" });
  const checkouts = await page.locator("[data-shipsite-checkout]").count();
  if (checkouts === 0) {
    report("pricing no dead checkout", true, "no checkout control shown (sales paused)");
  } else {
    const hrefs = await page.locator("[data-shipsite-checkout]").evaluateAll((els) => els.map((e) => e.getAttribute("href") || ""));
    report("pricing no dead checkout", false, `${checkouts} checkout link(s) shown: ${hrefs.join(",").slice(0, 100)}`);
  }
} catch (e) {
  report("pricing no dead checkout", false, String(e.message).slice(0, 120));
}

// contact form
try {
  await page.goto(`${BASE}/contact/`, { waitUntil: "networkidle" });
  const form = page.locator("form[data-shipsite-contact]").first();
  await form.waitFor({ state: "visible", timeout: 15000 });
  await form.locator('input[type="email"]').first().fill("verify-live@example.com");
  await form.locator("textarea").first().fill("Testing the contact form from the site's own verify-live script.");
  await form.locator('button[type="submit"], button').first().click();
  await page.waitForFunction(() => {
    const el = document.querySelector("[data-shipsite-status]");
    return el && (el.textContent || "").trim().length > 0;
  }, null, { timeout: 20000 });
  const status = (await page.locator("[data-shipsite-status]").first().innerText()).trim();
  report("contact form", status.length > 0 && !/error|failed|could not|went wrong/i.test(status), status.slice(0, 140));
} catch (e) {
  report("contact form", false, String(e.message).slice(0, 140));
}

// ---- phone pass (Chromium only, as the spec asks) ----
if (isChromium) {
  const phoneCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await phoneCtx.addInitScript(() => {
    try { delete Navigator.prototype.gpu; } catch {}
    window.__printed = 0;
    window.print = () => { window.__printed = (window.__printed || 0) + 1; };
  });
  const phone = await phoneCtx.newPage();
  attach(phone, "phone");
  await phone.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await phone.locator("#steps").fill(SAMPLE_STEPS);
  await waitReadout(phone);
  const pg = await phone.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
    };
    return { h: window.innerHeight, steps: pick("#steps"), print: pick("button[data-print]"), output: pick("[data-tool-output]") };
  });
  report("phone first screen", pg.steps && pg.print && pg.print.bottom <= pg.h && pg.steps.top >= 0, JSON.stringify(pg));
  await runTool(phone, "phone", true);
  await checkOverflow(phone, "phone /", 390);
  for (const route of routes) {
    try {
      const resp = await phone.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      report(`phone ${route}`, resp && resp.status() === 200, `${resp ? resp.status() : 0}`);
      await checkOverflow(phone, `phone ${route}`, 390);
    } catch (e) {
      report(`phone ${route}`, false, String(e.message).slice(0, 120));
    }
  }
  await phone.close();
  await phoneCtx.close();
}

await browser.close();

const failedControls = result.controls.filter((c) => !c.ok);
const allOk =
  failedControls.length === 0 &&
  result.overflow.length === 0 &&
  result.consoleErrors.length === 0 &&
  result.failedRequests.length === 0 &&
  result.realInput.every((r) => r.ok);

console.log("VERIFY_LIVE " + JSON.stringify(result));
process.exit(allOk ? 0 : 1);
