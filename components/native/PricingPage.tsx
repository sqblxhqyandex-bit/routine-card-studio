// Pricing: the two one-time packs side by side, what each adds over the free
// maker, one comparison table, questions. Sales are paused in this free-first
// launch, so the cards carry the prices and one path into the free maker.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { FaqList, PageHero, ProseBody, SectionBlocks, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

type Plan = { name: string; price: string; period: string; summary: string; includes: string[] };

// The approved copy names each pack and its price in one title:
// "Theme Pack — $9.99 once". Parse it so the price can be set as the big
// number a buyer reads first, and the counts become scan lines.
function planOf(item: any): Plan | null {
  const title = String(item?.title ?? item?.name ?? "");
  const m = title.match(/^(.*?)\s*[—–-]\s*(\$[\d.,]+)\s*(.*)$/);
  if (!m) return null;
  const body = String(item?.body ?? item?.summary ?? "");
  const sentences = body
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const summary = sentences[0] ?? "";
  const includes = sentences.slice(1);
  return {
    name: m[1].trim(),
    price: m[2],
    period: (m[3] || "once").trim(),
    summary,
    includes,
  };
}

function PlanSection({ section }: { section: AnySection }) {
  const items = Array.isArray(section.items) ? section.items : [];
  const plans = items.map(planOf).filter((p): p is Plan => p !== null);
  const t = uiStringsFor(config.language || "en");
  const isPlans = plans.length > 0;
  return (
    <section className={`page-section${isPlans ? " plan-section" : ""}`} id={section.id}>
      {section.title ? <h2>{section.title}</h2> : null}
      <ProseBody text={section.body} />
      {isPlans ? (
        <div className="plan-grid">
          {plans.map((plan) => (
            <article className="plan-card" key={plan.name}>
              <h3 className="plan-name">{plan.name}</h3>
              <p className="plan-price">
                <span className="plan-price-big">{plan.price}</span>{" "}
                <span className="plan-period">
                  {plan.period === "once" ? `${t.pricingOneTime ?? "paid once"}` : plan.period}
                </span>
              </p>
              {plan.summary ? <p className="plan-summary">{plan.summary}</p> : null}
              {plan.includes.length ? (
                <ul className="plan-list">
                  {plan.includes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      ) : Array.isArray(section.items) && section.items.length ? (
        <SectionBlocks section={section} />
      ) : null}
      {isPlans ? (
        <p className="plan-note">
          {t.pricingFreeNote ?? "The free schedule maker needs no purchase."}{" "}
          <Link href="/#working-tool">{t.openTool}</Link>
        </p>
      ) : null}
      {isPlans ? (
        <p className="plan-note">
          <Link href="/bilingual-routine-example/">{t.bilingualPrintable ?? "Bilingual visual schedule printable"}</Link>
        </p>
      ) : null}
    </section>
  );
}

export function PricingPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const planSection = sections.find(
    (s) => (s.items ?? []).some((it: any) => planOf(it) !== null),
  );
  const rest = sections.filter((s) => s !== planSection);
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        {planSection ? (
          <div className="wrap">
            <PlanSection section={planSection} />
          </div>
        ) : null}
        <div className="wrap pricing-body">
          {rest.length ? (
            <div className="pricing-stack">
              {rest
                .filter((s) => s.id !== "faq")
                .map((s) => (
                  <SectionBlocks key={s.id ?? s.title} section={s} />
                ))}
            </div>
          ) : null}
          {Array.isArray(content.faq) && content.faq.length ? (
            <section className="page-section faq-section" id="faq">
              <h2>{t.faqHeading}</h2>
              <FaqList faq={content.faq} />
            </section>
          ) : null}
        </div>
        <section className="wrap cta-band">
          <h2>{t.pricingCtaTitle ?? "Build a routine with the free maker"}</h2>
          <p>{t.pricingCtaBody ?? "Order the steps, caption each card in two languages and print at the true card size."}</p>
          <Link className="btn btn-primary" href="/#working-tool">
            {t.openTool}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
