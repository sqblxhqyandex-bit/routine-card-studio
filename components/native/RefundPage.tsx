// Refund: when a pack can come back, how to ask, and what changes after —
// laid out as the three moments of a request.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageHero, ProseBody, inline, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

export function RefundPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap refund-wrap">
          <ol className="refund-flow">
            {sections.map((s, i) => (
              <li className="refund-step" id={s.id} key={s.id ?? i}>
                <div className="refund-step-head">
                  <h2>{s.title}</h2>
                  <ProseBody text={s.body} />
                </div>
                {Array.isArray(s.items) ? (
                  <ul className="refund-points">
                    {s.items.map((item: any, j: number) => (
                      <li key={j}>
                        <strong>{item.title}</strong>
                        <span>{item.body ? inline(item.body) : null}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
          <div className="refund-actions">
            <Link className="btn btn-primary" href="/contact/">
              Ask for a refund
            </Link>
            <Link className="btn btn-secondary" href="/pricing/">
              Read the pricing page
            </Link>
          </div>
        </div>
        <section className="wrap cta-band">
          <h2>Back to the schedule maker</h2>
          <p>{t.footnotePrivacy}</p>
          <Link className="btn btn-primary" href="/#working-tool">
            {t.openTool}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
