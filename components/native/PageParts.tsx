// Small building blocks the inner pages share: inline links in approved copy,
// section blocks, tables, item cards, FAQ and the page hero. Pages compose
// these differently, so no page is one template.
import type { ReactNode } from "react";
import Link from "next/link";

export type AnySection = {
  id?: string;
  title?: string;
  body?: string;
  items?: Array<Record<string, any>>;
  steps?: Array<any>;
  table?: any;
  lastCheckedAt?: string;
  [k: string]: any;
};

export function sectionsOf(content: any): AnySection[] {
  return Array.isArray(content?.sections) ? (content.sections as AnySection[]) : [];
}

export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2];
    out.push(
      href.startsWith("/") ? (
        <Link key={`l${k++}`} href={href}>
          {m[1]}
        </Link>
      ) : href.startsWith("#") ? (
        <a key={`l${k++}`} href={href}>
          {m[1]}
        </a>
      ) : (
        <a key={`l${k++}`} href={href} rel="noopener noreferrer" target="_blank">
          {m[1]}
        </a>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function ProseBody({ text }: { text?: string }) {
  if (!text) return null;
  const paras = String(text).split(/\n{2,}/);
  return (
    <>
      {paras.map((para, i) => (
        <p key={i}>{inline(para)}</p>
      ))}
    </>
  );
}

export function DataTable({ table }: { table: any }) {
  if (!table) return null;
  const rawCols: any[] = Array.isArray(table.columns) ? table.columns : Array.isArray(table.head) ? table.head : [];
  const cols = rawCols.map((c: any, i: number) =>
    typeof c === "string"
      ? { label: c, key: String(i), num: false }
      : { label: c.label ?? c.title ?? c.key ?? "", key: c.key ?? c.id ?? String(i), num: Boolean(c.num || c.align === "right") },
  );
  const rawRows: any[] = Array.isArray(table.rows) ? table.rows : [];
  return (
    <div className="ss-scroll">
      <table className="data-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} scope="col" className={c.num ? "num" : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rawRows.map((row: any, r: number) => (
            <tr key={r}>
              {cols.map((c, i) => {
                const cell = Array.isArray(row) ? row[i] : row?.[c.key];
                return (
                  <td key={i} className={c.num ? "num" : undefined}>
                    {cell == null ? "" : inline(String(cell))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SectionBlocks({ section }: { section: AnySection }) {
  const items = Array.isArray(section.items) ? section.items : [];
  return (
    <section className="page-section" id={section.id}>
      {section.title ? <h2>{section.title}</h2> : null}
      <ProseBody text={section.body} />
      {section.table ? <DataTable table={section.table} /> : null}
      {items.length ? (
        <div className="card-grid">
          {items.map((item, i) => (
            <div className="info-card" key={i}>
              {item.title || item.name ? <h3>{item.title ?? item.name}</h3> : null}
              {item.body || item.text || item.description ? (
                <ProseBody text={item.body ?? item.text ?? item.description} />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {section.lastCheckedAt ? (
        <p className="last-checked">
          Last checked <time dateTime={section.lastCheckedAt}>{section.lastCheckedAt}</time>
        </p>
      ) : null}
    </section>
  );
}

export function FaqList({ faq }: { faq?: Array<{ question: string; answer: string }> }) {
  if (!faq || !faq.length) return null;
  return (
    <div className="faq-list">
      {faq.map((qa, i) => (
        <details className="faq-item" key={i}>
          <summary>{qa.question}</summary>
          <div className="faq-answer">
            <ProseBody text={qa.answer} />
          </div>
        </details>
      ))}
    </div>
  );
}

export function PageHero({
  h1,
  heroText,
  children,
}: {
  h1: string;
  heroText?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-hero">
      <div className="wrap page-hero-inner">
        <h1>{h1}</h1>
        {heroText ? <p className="lede">{inline(heroText)}</p> : null}
        {children}
      </div>
    </header>
  );
}
