import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { RoutineCardTool } from "./RoutineCardTool";
import { SampleSheet } from "./SampleSheet";
import { RichText } from "./RichText";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Item = { title?: string; body?: string };
type SectionData = {
  id: string;
  title?: string;
  body?: string;
  items?: Item[];
};
type Content = {
  h1?: string;
  heroText?: string;
  sections?: SectionData[];
  faq?: Array<{ question: string; answer: string }>;
  ctas?: Array<{ label: string; href: string; primary?: boolean }>;
};

export function HomePage({ content, config }: { content: unknown; config: { language?: string } }) {
  const c = (content ?? {}) as Content;
  const strings = uiStringsFor(config?.language || "en") as unknown as Record<string, string>;
  const sections = c.sections ?? [];
  const cta = c.ctas && c.ctas[0];

  return (
    <div className="rc-page">
      <SiteHeader config={siteConfig} />
      <main id="main">
        {sections.map((s) => {
          const isTool = s.id === "working-tool";
          return (
            <section key={s.id} id={s.id} className={`section wrap${isTool ? " rc-hero" : ""}`}>
              {isTool ? (
                <>
                  <h1 className="rc-h1">{c.h1}</h1>
                  <RoutineCardTool strings={strings} />
                  {c.heroText ? (
                    <p className="rc-lede">
                      <RichText text={c.heroText} />
                    </p>
                  ) : null}
                </>
              ) : null}
              {s.title ? <h2>{s.title}</h2> : null}
              {s.body ? (
                <p className="rc-body">
                  <RichText text={s.body} />
                </p>
              ) : null}
              {s.items && s.items.length ? (
                <ul className="rc-points">
                  {s.items.map((it, i) => (
                    <li key={i}>
                      {it.title ? <h3>{it.title}</h3> : null}
                      {it.body ? (
                        <p>
                          <RichText text={it.body} />
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.id === "sample-output" ? (
                <>
                  <SampleSheet strings={strings} />
                  <p className="rc-body">
                    <Link href="/bilingual-routine-example/">
                      <RichText text={strings.bilingualPrintable ?? "Bilingual visual schedule printable"} />
                    </Link>
                  </p>
                </>
              ) : null}
            </section>
          );
        })}

        {c.faq && c.faq.length ? (
          <section className="section wrap rc-faq" id="faq">
            <h2>{strings.faqHeading}</h2>
            <div className="faq">
              {c.faq.map((q, i) => (
                <details key={i}>
                  <summary>{q.question}</summary>
                  <p>
                    <RichText text={q.answer} />
                  </p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {cta ? (
          <section className="section wrap rc-closing">
            <h2>{strings.toolPrint}</h2>
            <Link className="btn btn-primary" href="#working-tool">
              {cta.label}
            </Link>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
