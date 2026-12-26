// Cookies & storage: what this site keeps in a browser, shown as the keys
// themselves — a storage ledger, because that is what the page is about.
import Link from "next/link";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageHero, ProseBody, SectionBlocks, sectionsOf, type AnySection } from "./PageParts";

type Props = { content: any; config?: any };

const BARE_KEYS = [
  { name: "rc.steps.v1", role: "The routine you typed on the sheet maker.", kept: "In this browser only" },
  { name: "rc.paper.v1", role: "Whether the sheet is set to US Letter or A4.", kept: "In this browser only" },
  { name: "rc.mm.v1", role: "The card size in millimetres.", kept: "In this browser only" },
  { name: "rc.ink.v1", role: "Whether ink saver is on.", kept: "In this browser only" },
  { name: "rc.saved.v1", role: "Up to three saved cards you kept for reprinting.", kept: "In this browser only" },
];

export function CookiesPage({ content }: Props) {
  const sections: AnySection[] = sectionsOf(content);
  const t = uiStringsFor(config.language || "en");
  const hasTable = sections.some((s) => s.table);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main">
        <PageHero h1={content.h1} heroText={content.heroText} />
        <div className="wrap cookies-wrap">
          <section className="page-section storage-panel" id="stored-keys">
            <h2>What the maker stores in this browser</h2>
            <p>
              The schedule maker keeps its work under these keys in this browser&rsquo;s local storage. Nothing under
              them leaves the device.
            </p>
            <div className="ss-scroll">
              <table className="data-table storage-table">
                <thead>
                  <tr>
                    <th scope="col">Storage key</th>
                    <th scope="col">What it holds</th>
                    <th scope="col">Where</th>
                  </tr>
                </thead>
                <tbody>
                  {BARE_KEYS.map((row) => (
                    <tr key={row.name}>
                      <td>
                        <code>{row.name}</code>
                      </td>
                      <td>{row.role}</td>
                      <td>{row.kept}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {sections.filter((s) => !hasTable || s.table !== undefined).map((s, i) => (
            <SectionBlocks key={s.id ?? i} section={s} />
          ))}
          {sections.filter((s) => !hasTable || s.table === undefined).map((s, i) => (
            <SectionBlocks key={`r${s.id ?? i}`} section={s} />
          ))}
        </div>
        <section className="wrap cta-band">
          <h2>Print a routine without an account</h2>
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
