// Routine Card Studio — the site's own Worker API.
// Free-first launch: the schedule maker runs entirely in the browser, so the
// API answers the free tier, stores contact messages and aggregate events,
// and keeps the paid routes honest while sales are paused.

const FREE_LIMITS = { pictograms: 48, steps_per_routine: 12, saved_routines: 3, theme_sets: 0 };
const TIERS = {
  free: { limits: FREE_LIMITS, theme_sets: [], ready_routines: 0 },
  theme_pack: { limits: { pictograms: 88, steps_per_routine: 12, saved_routines: 15, theme_sets: 1 }, theme_sets: ["morning-birds"], ready_routines: 2 },
  theme_library: { limits: { pictograms: 168, steps_per_routine: 12, saved_routines: 40, theme_sets: 3 }, theme_sets: ["morning-birds", "after-school", "bedtime-stars"], ready_routines: 6 },
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
}

// Sliding-window limiter kept in D1 so it holds across isolates.
async function rateLimited(env, key, limit, windowSec) {
  if (!env.DB) return false;
  const now = Math.floor(Date.now() / 1000);
  try {
    await env.DB.prepare("DELETE FROM rate_events WHERE at < ?").bind(now - 3600).run();
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM rate_events WHERE key = ? AND at > ?").bind(key, now - windowSec).first();
    if (row && Number(row.n) >= limit) return true;
    await env.DB.prepare("INSERT INTO rate_events(key, at) VALUES(?, ?)").bind(key, now).run();
    return false;
  } catch {
    return false;
  }
}

// Read the signed-in email from the auth bridge's session cookie, if present.
async function sessionUser(request, env) {
  if (!env.DB) return null;
  try {
    const cookie = request.headers.get("Cookie") || "";
    const match = /(?:^|;\s*)shipsite_session=([^;]+)/.exec(cookie);
    if (!match) return null;
    const tokenHash = await sha256Hex(decodeURIComponent(match[1]));
    const now = Math.floor(Date.now() / 1000);
    const row = await env.DB.prepare("SELECT user_email, expire_at FROM sessions WHERE token_hash = ?").bind(tokenHash).first();
    if (!row || Number(row.expire_at) < now) return null;
    return String(row.user_email);
  } catch {
    return null;
  }
}

async function planFor(email, env) {
  const tier = { tier: "free", signed_in: Boolean(email), limits: { ...FREE_LIMITS }, entitlements: { theme_sets: [], ready_routines: 0 } };
  if (!email || !env.DB) return tier;
  try {
    const row = await env.DB.prepare("SELECT plan, theme_sets, saved_routine_limit FROM entitlements WHERE user_email = ? ORDER BY granted_at DESC").bind(email).first();
    if (!row) return tier;
    const def = TIERS[row.plan] || TIERS.free;
    let sets = def.theme_sets;
    try { sets = JSON.parse(row.theme_sets || "[]"); } catch { /* keep defaults */ }
    return {
      tier: row.plan,
      signed_in: true,
      limits: { ...def.limits, saved_routines: Number(row.saved_routine_limit) || def.limits.saved_routines },
      entitlements: { theme_sets: sets, ready_routines: def.ready_routines },
    };
  } catch {
    return tier;
  }
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "invalid_json" }, 400);
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "invalid_email" }, 400);
  if (message.length < 1) return json({ error: "invalid_message" }, 400);
  if (message.length > 4000) return json({ error: "message_too_long" }, 400);
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  const ipHash = await sha256Hex(`${clientIp(request)}|routine-card-studio`);
  const limitKey = qaVisit ? `contact:visit:${qaVisit}` : `contact:${ipHash}`;
  if (await rateLimited(env, limitKey, 5, 60)) return json({ error: "rate_limited" }, 429);
  let path = String(body.path ?? "").trim().slice(0, 256);
  if (!path) {
    try {
      const ref = request.headers.get("Referer");
      path = ref ? new URL(ref).pathname : "";
    } catch { path = ""; }
  }
  if (!path) path = "/contact/";
  const payload = { name: String(body.name ?? "").trim().slice(0, 120), email, message };
  for (const [k, v] of Object.entries(body)) {
    if (k === "path" || k in payload) continue;
    if (typeof v === "string") payload[k] = v.slice(0, 500);
    else if (typeof v === "number" || typeof v === "boolean") payload[k] = v;
  }
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  const id = `msg_${randomHex(8)}`;
  const createdAt = new Date().toISOString();
  try {
    await env.DB.prepare("INSERT INTO shipsite_contact_messages(id, path, payload, created_at) VALUES(?, ?, ?, ?)")
      .bind(id, path, JSON.stringify(payload), createdAt).run();
  } catch {
    return json({ error: "storage_unavailable" }, 503);
  }
  return json({ ok: true, stored: true, id }, 200);
}

async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const name = String(body?.name ?? "").slice(0, 64);
  if (!name) return json({ error: "missing_name" }, 400);
  const path = String(body?.path ?? "/").slice(0, 256);
  let props = body?.props && typeof body.props === "object" ? { ...body.props } : {};
  // Aggregate mode: no identifiers are kept.
  for (const key of ["sid", "attempt_id", "session_id", "checkout_ref", "order_id"]) delete props[key];
  if (name === "checkout_started" || name === "purchase" || name === "refund") {
    return json({ error: "server_only_event" }, 400);
  }
  if (env.DB) {
    try {
      await env.DB.prepare("INSERT INTO shipsite_events(id, name, path, props, created_at) VALUES(?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(), name, path, JSON.stringify(props), Date.now()).run();
    } catch { /* analytics never blocks the visitor */ }
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

async function handlePay(request, env, url) {
  const path = url.pathname;
  const salesPaused = true; // free-first launch: public sales are not open yet

  if (path === "/api/pay/plan" || path === "/api/pay/status") {
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    const ipHash = await sha256Hex(`${clientIp(request)}|plan`);
    if (await rateLimited(env, `plan:${ipHash}`, 30, 60)) return json({ error: "rate_limited" }, 429);
    const email = await sessionUser(request, env);
    if (path === "/api/pay/plan") {
      const plan = await planFor(email, env);
      return json(plan, 200);
    }
    return json({
      keysBound: false,
      mode: "setup",
      ready: false,
      project: env.SHIPSITE_PROJECT_ID || "",
      products: [],
      publicSalesAllowed: false,
    });
  }

  if (path === "/api/entitlements") {
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    const email = await sessionUser(request, env);
    if (!email) return json({ error: "not_signed_in" }, 401);
    const plan = await planFor(email, env);
    return json({
      signed_in: true,
      theme_sets: plan.entitlements.theme_sets,
      saved_routine_limit: plan.limits.saved_routines,
      tier: plan.tier,
    });
  }

  if (path === "/api/pay/checkout") {
    if (salesPaused) {
      return json({ error: "sales_paused", message: "Paid packs are not on sale yet." }, 503);
    }
    return json({ error: "payment_not_connected" }, 503);
  }

  if (path === "/api/pay/return") {
    return Response.redirect(new URL("/pricing/?checkout=return", url.origin).href, 303);
  }

  if (path === "/api/pay/webhook") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    // No verified provider signature can be checked without merchant keys:
    // refuse and write nothing.
    return json({ error: "invalid_signature" }, 400);
  }

  if (path === "/api/pay/portal") {
    const email = await sessionUser(request, env);
    if (!email) return json({ error: "not_signed_in" }, 401);
    return json({ error: "payment_not_connected" }, 503);
  }

  return null;
}

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  let response = null;

  if (path.startsWith("/api/auth/")) {
    try {
      const { handleShipsiteAuth } = await import("../lib/shipsite-auth.mjs");
      response = await handleShipsiteAuth(request, env, {});
    } catch {
      response = json({ error: "sign_in_not_configured" }, 503);
    }
    if (!response) {
      // Broker unbound (free-first launch): answer the read-only probes so no
      // page ever meets raw JSON 404 or a broken sign-in control.
      if (path === "/api/auth/config" && request.method === "GET") {
        response = json({ sign_in_ready: false, unified_broker: true }, 200);
      } else if (path === "/api/auth/me" && request.method === "GET") {
        response = json({ signedIn: false }, 401);
      } else if (path === "/api/auth/logout") {
        response = json({ ok: true }, 200);
      } else {
        response = json({ error: "sign_in_unavailable" }, 503);
      }
    }
  } else if (path === "/api/_site/contact" || path === "/api/contact") {
    response = await handleContact(request, env);
  } else if (path === "/api/_site/events" || path === "/api/events") {
    response = await handleEvents(request, env);
  } else if (path.startsWith("/api/pay/")) {
    response = await handlePay(request, env, url);
    if (!response) response = json({ error: "not_found" }, 404);
  } else {
    return null;
  }

  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  if (env.SHIPSITE_ENVIRONMENT !== "production") headers.set("X-Robots-Tag", "noindex, nofollow");
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
