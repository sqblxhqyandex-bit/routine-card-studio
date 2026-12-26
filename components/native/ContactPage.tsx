// Contact: the form where the eye lands, then what to write about, what the
// site cannot help with, and what a reply looks like.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ContactForm } from "./ContactForm";
import { PageHero, ProseBody, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

export function ContactPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  const [first, ...others] = sections;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap contact-grid">
          <div className="contact-form-wrap">
            <ContactForm labels={t as unknown as Record<string, string>} />
          </div>
          {first ? (
            <section className="page-section contact-reasons" id={first.id}>
              {first.title ? <h2>{first.title}</h2> : null}
              <ProseBody text={first.body} />
              {Array.isArray(first.items) ? (
                <ul className="reason-list">
                  {first.items.map((item: any, i: number) => (
                    <li key={i}>
                      <h3>{item.title}</h3>
                      <ProseBody text={item.body} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>
        <div className="wrap contact-rest">
          {others.map((s) => (
            <section className="page-section" id={s.id} key={s.id ?? s.title}>
              {s.title ? <h2>{s.title}</h2> : null}
              <ProseBody text={s.body} />
              {Array.isArray(s.items) ? (
                <div className="card-grid">
                  {s.items.map((item: any, i: number) => (
                    <div className="info-card" key={i}>
                      {item.title ? <h3>{item.title}</h3> : null}
                      <ProseBody text={item.body} />
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ))}
        </div>
        <section className="wrap cta-band">
          <h2>Back to the schedule maker</h2>
          <p>Most questions about a printed sheet are answered by the ruler check on the sheet itself.</p>
          <Link className="btn btn-primary" href="/#working-tool">
            {t.openTool}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
