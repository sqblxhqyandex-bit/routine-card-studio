// Privacy: a side index beside the policy, so a visitor looking for one
// answer (are my routines uploaded?) finds it without reading the page.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageHero, ProseBody, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

export function PrivacyPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap legal-grid">
          <nav className="legal-toc" aria-label={content.h1}>
            <p className="legal-toc-title">{content.h1}</p>
            <ul>
              {sections.map((s, i) => (
                <li key={s.id ?? i}>
                  <a href={`#${s.id ?? `s-${i}`}`}>{s.title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="legal-body">
            {sections.map((s, i) => {
              const highlight = s.id === "your-files";
              return (
                <section
                  className={`page-section legal-section${highlight ? " legal-highlight" : ""}`}
                  id={s.id ?? `s-${i}`}
                  key={s.id ?? i}
                >
                  {s.title ? <h2>{s.title}</h2> : null}
                  <ProseBody text={s.body} />
                  {Array.isArray(s.items) ? (
                    <dl className="legal-terms">
                      {s.items.map((item: any, j: number) => (
                        <div key={j}>
                          <dt>{item.title}</dt>
                          <dd>
                            <ProseBody text={item.body} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </section>
              );
            })}
            {Array.isArray(content.faq) && content.faq.length ? (
              <section className="page-section" id="faq">
                <h2>Questions</h2>
                <dl className="legal-terms">
                  {content.faq.map((qa: any, i: number) => (
                    <div key={i}>
                      <dt>{qa.question}</dt>
                      <dd>
                        <ProseBody text={qa.answer} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        </div>
        <section className="wrap cta-band">
          <h2>Your routine stays in this browser</h2>
          <p>{t.footnotePrivacy}</p>
          <Link className="btn btn-primary" href="/#working-tool">
            {t.backToTool}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
