"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

const brand = config.brandName;
const t = uiStringsFor(config.language || "en");

export type SiteHeaderProps = { config: SiteConfig; currentPath?: string };

function norm(href: string): string {
  if (href === "/") return "/";
  return href.endsWith("/") ? href : `${href}/`;
}

export function SiteHeader({ config, currentPath }: SiteHeaderProps) {
  const routePath = usePathname() || "/";
  const pathname = currentPath ?? routePath;
  const [open, setOpen] = useState(false);
  const t = uiStringsFor(config.language || "en");
  const nav = config.nav ?? [];
  const here = norm(pathname);

  return (
    <header className="site-header" data-site-header>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <div className="site-header-inner wrap">
        <Link href="/" className="brand" aria-label={t.brandHome}>
          <img className="brand-logo" src={config.brandLogo || "/brand/logo.svg"} alt="" width={36} height={36} />
          <span className="brand-name">{config.brandName}</span>
        </Link>

        <nav className="site-nav" aria-label={t.mainNavLabel}>
          {nav.map((item: { label: string; href: string }) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={norm(item.href) === here ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-end">
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="phone-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? t.closeMenu : t.openMenu}
          </button>
        </div>
      </div>

      {open ? (
        <div className="phone-menu" id="phone-menu">
          <nav className="phone-nav" aria-label={t.mainNavLabel}>
            {nav.map((item: { label: string; href: string }) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                onClick={() => setOpen(false)}
                aria-current={norm(item.href) === here ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/contact/" className="nav-link" onClick={() => setOpen(false)}>
              Contact
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  const groups: Array<{ title: string; links: Array<{ label: string; href: string }> }> = config.footerGroups ?? [];
  return (
    <footer className="site-footer" data-site-footer>
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <div className="brand">
            <img className="brand-mark" src={config.brandLogo || "/brand/logo.svg"} alt="" width={32} height={32} />
            <span className="brand-name">{brand}</span>
          </div>
          <p className="footer-note">{config.footerNote}</p>
        </div>
        <nav className="footer-groups" aria-label={t.footerNavLabel}>
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <p className="footer-group-title">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
