// Visual schedule maker privacy guide: a side index beside the sections, in
// the same family as /pricing/ and /privacy/. Each section's notes sit as
// equal-width cards, so a reader scanning for "does it upload my routine?"
// lands on the answer before reading the page.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageHero, SectionBlocks, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

// The maker itself lives on the home page at /#working-tool; a "#maker"
// target in the copy is that same tool.
function toolHref(href: string): string {
  const clean = String(href || "/");
  if (clean === "#maker" || clean === "/#maker" || clean === "/") return "/#working-tool";
  return clean;
}

export function VisualScheduleMakerPrivacyPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  const ctas: Array<{ label?: string; href?: string; primary?: boolean }> = Array.isArray(content.ctas)
    ? content.ctas
    : [];
  const primaryCta = ctas.find((c) => c.primary) ?? ctas[0];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText}>
          {ctas.length ? (
            <div className="btn-row">
              {ctas.map((cta, i) => (
                <Link
                  key={i}
                  className={`btn ${i === 0 ? "btn-primary" : "btn-secondary"}`}
                  href={toolHref(String(cta.href ?? "/"))}
                >
                  {cta.label}
                </Link>
              ))}
            </div>
          ) : null}
        </PageHero>
        <div className="wrap legal-grid">
          <nav className="legal-toc" aria-label={t.guideTocLabel}>
            <p className="legal-toc-title">{t.guideTocLabel}</p>
            <ul>
              {sections.map((s, i) => (
                <li key={s.id ?? i}>
                  <a href={`#${s.id ?? `s-${i}`}`}>{s.title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="legal-body">
            {sections.map((s, i) => (
              <SectionBlocks key={s.id ?? i} section={{ ...s, id: s.id ?? `s-${i}` }} />
            ))}
          </div>
        </div>
        <section className="wrap cta-band">
          <h2>{t.footnotePrivacy}</h2>
          <Link className="btn btn-primary" href="/#working-tool">
            {primaryCta?.label ?? t.openTool}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
