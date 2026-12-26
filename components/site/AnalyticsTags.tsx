"use client";

import { useEffect } from "react";

// Measurement loader (owner 2026-11-20): nothing is stamped around the page
// by the platform, so the site renders its own analytics tags from the
// approved ids in lib/site-config.json (analyticsTags). Only the production
// build loads them: preview and dev builds must not report.
export type AnalyticsTagConfig = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { domain?: string; src?: string } | null;
};

const inserted = new Set<string>();
const bootstrapped = new Set<string>();

function nonEmpty(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function insertScript(key: string, src: string, attrs: Record<string, string> = {}): void {
  if (typeof document === "undefined" || inserted.has(key)) return;
  if (document.head.querySelector(`script[data-analytics-tag="${key}"]`)) {
    inserted.add(key);
    return;
  }
  inserted.add(key);
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.setAttribute("data-analytics-tag", key);
  for (const name of Object.keys(attrs)) script.setAttribute(name, attrs[name]);
  document.head.appendChild(script);
}

function tag(id: string, src: string, attrs: Record<string, string> = {}): void {
  if (id) insertScript(id, src, attrs);
}

export function AnalyticsTags({ tags }: { tags?: AnalyticsTagConfig | null }): null {
  const key = JSON.stringify(tags ?? {});

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const config: AnalyticsTagConfig = JSON.parse(key) as AnalyticsTagConfig;
    const w = window as unknown as {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
      [name: string]: unknown;
    };

    // Google Analytics 4
    const ga4 = nonEmpty(config.ga4);
    if (ga4) {
      if (!bootstrapped.has(`ga4:${ga4}`)) {
        bootstrapped.add(`ga4:${ga4}`);
        w.dataLayer = w.dataLayer || [];
        if (typeof w.gtag !== "function") {
          w.gtag = function gtag() {
            // eslint-disable-next-line prefer-rest-params
            w.dataLayer!.push(arguments);
          };
        }
        w.gtag("js", new Date());
        w.gtag("config", ga4);
      }
      tag(`ga4:${ga4}`, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    // Microsoft Clarity
    const clarity = nonEmpty(config.clarity);
    if (clarity) {
      if (typeof w.clarity !== "function") {
        const queue: unknown[] = [];
        const stub = function clarity() {
          // eslint-disable-next-line prefer-rest-params
          queue.push(arguments);
        } as ((...args: unknown[]) => void) & { q?: unknown[] };
        stub.q = queue;
        w.clarity = stub;
      }
      tag(`clarity:${clarity}`, `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    // Google Tag Manager
    const gtm = nonEmpty(config.gtm);
    if (gtm) {
      if (!bootstrapped.has(`gtm:${gtm}`)) {
        bootstrapped.add(`gtm:${gtm}`);
        w.dataLayer = w.dataLayer || [];
        w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      }
      tag(`gtm:${gtm}`, `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    // Cloudflare Web Analytics
    const cloudflare = nonEmpty(config.cloudflare);
    if (cloudflare) {
      tag(`cloudflare:${cloudflare}`, "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    // Plausible
    const plausibleSrc = nonEmpty(config.plausible?.src);
    const plausibleDomain = nonEmpty(config.plausible?.domain);
    if (plausibleSrc && plausibleDomain) {
      try {
        if (new URL(plausibleSrc).protocol === "https:") {
          tag(`plausible:${plausibleDomain}`, plausibleSrc, { "data-domain": plausibleDomain });
        }
      } catch {
        // An unreadable src is skipped rather than throwing in the effect.
      }
    }
  }, [key]);

  return null;
}
