// Terms: a clause sheet — numbered clauses in a centred reading column, so
// the page reads like the contract it is.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageHero, ProseBody, inline, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

export function TermsPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap terms-wrap">
          <ol className="clause-list">
            {sections.map((s, i) => (
              <li className="clause" id={s.id} key={s.id ?? i}>
                <h2>{s.title}</h2>
                <ProseBody text={s.body} />
                {Array.isArray(s.items) ? (
                  <ul className="clause-points">
                    {s.items.map((item: any, j: number) => (
                      <li key={j}>
                        <strong>{item.title}</strong> {inline(item.body)}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="terms-foot">
            Questions about these terms go through the <Link href="/contact/">contact page</Link>.
          </p>
          <Link className="btn btn-primary" href="/#working-tool">
            {t.openTool}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
