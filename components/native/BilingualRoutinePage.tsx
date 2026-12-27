// The bilingual printable landing: the builder opens on the bilingual morning
// preset, followed by what it prints, editing the captions, the print-size
// check, the preset's own step render, the closing print section and the FAQ.
// Same family and parts as /pricing/.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { RoutineCardTool } from "./RoutineCardTool";
import { BilingualPresetSteps } from "./BilingualPresetSteps";
import {
  FaqList,
  PageHero,
  ProseBody,
  SectionBlocks,
  sectionsOf,
  type AnySection,
} from "./PageParts";

type Props = { content: any; config?: any };

function BilingualSection({ section }: { section: AnySection }) {
  if (section.id === "routine-steps") {
    return (
      <section className="page-section" id="routine-steps">
        {section.title ? <h2>{section.title}</h2> : null}
        <ProseBody text={section.body} />
        <BilingualPresetSteps />
      </section>
    );
  }
  return <SectionBlocks section={section} />;
}

export function BilingualRoutinePage({ content }: Props) {
  const sections = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  const nav = Array.isArray(config.nav) ? (config.nav as Array<{ label?: string; href?: string }>) : [];
  const pricing = nav.find((n) => n.href === "/pricing/");
  const guideRoute = (config.routes ?? []).find((r) => r.path === "/visual-schedule-maker-privacy/");
  const privacyLabel = guideRoute?.navLabel ?? nav.find((n) => n.href === "/visual-schedule-maker-privacy/")?.label;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap">
          <section className="page-section bilingual-builder" id="builder">
            <RoutineCardTool strings={t} />
          </section>
        </div>
        <div className="wrap bilingual-body">
          {sections.map((s) => (
            <BilingualSection key={s.id ?? s.title} section={s} />
          ))}
          {Array.isArray(content.faq) && content.faq.length ? (
            <section className="page-section faq-section" id="faq">
              <h2>{t.faqHeadingBilingual}</h2>
              <FaqList faq={content.faq} />
            </section>
          ) : null}
        </div>
        <div className="wrap bilingual-related">
          <p>
            <Link href="/#working-tool">{t.openTool}</Link>
            {pricing?.label ? (
              <>
                {" · "}
                <Link href="/pricing/">{pricing.label}</Link>
              </>
            ) : null}
            {" · "}
            <Link href="/visual-schedule-maker-privacy/">{privacyLabel ?? "Privacy guide"}</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
