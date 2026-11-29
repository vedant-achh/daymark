import { version } from "../package.json";
import type { DocBlock, DocModel, SourceTag } from "@/lib/engine/document";
import { dirOf } from "@/lib/engine/languages";
import { DocIntegrity } from "./doc-integrity";
import { printText } from "@/lib/i18n/print";
import type { Lang } from "@/lib/engine/types";

const TAG_KEYS = { record: "printTagRecord", said: "printTagSaid", portal: "printTagPortal" } as const satisfies Record<SourceTag, string>;

function Block({ block, lang }: { block: DocBlock; lang: Lang }) {
  switch (block.kind) {
    case "fields":
      return (
        <dl className="dm-doc-fields">
          {block.rows.map((row) => (
            <div key={row.label} className="dm-doc-field">
              <dt>{row.label}</dt>
              <dd><bdi>{row.value}</bdi></dd>
              {row.tag && <dd className="dm-doc-tag">{printText(lang, TAG_KEYS[row.tag])}</dd>}
            </div>
          ))}
        </dl>
      );
    case "table":
      return (
        <table className="dm-doc-table">
          <thead>
            <tr>{block.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => (
              // A row has no id of its own: a document never changes, so its position is stable.
              <tr key={i}>{row.map((cell, j) => <td key={j}><bdi>{cell}</bdi></td>)}</tr>
            ))}
          </tbody>
        </table>
      );
    case "text":
      return <p className="dm-doc-text">{block.text}</p>;
    case "sign":
      return (
        <div className="dm-doc-sign">
          {block.lines.map((line) => <p key={line}>{line}</p>)}
        </div>
      );
  }
}

// A saved document at A4: each page is one <article> in its own language, with the as-of line or the general-version
// note, the receipt line and the footer. Every value is React text, never HTML.
export function DocView({ model, lastReceipt }: { model: DocModel; lastReceipt: string | null }) {
  return (
    <div className="dm-doc-pages">
      {model.pages.map((page, i) => (
        <article key={i} className="dm-doc" lang={page.lang} dir={dirOf(page.lang)}>
          <h1 className="dm-doc-title" dir="auto">{page.heading}</h1>
          {model.asOf && <p className="dm-doc-note">{model.asOf}</p>}
          {model.note && <p className="dm-doc-note">{model.note}</p>}
          {page.blocks.map((block, j) => <Block key={j} block={block} lang={page.lang} />)}
          {lastReceipt && <p className="dm-doc-receipt"><bdi>{printText(page.lang, "printReceipt", { code: lastReceipt })}</bdi></p>}
          {model.integrity && <DocIntegrity lang={page.lang} integrity={model.integrity} version={version} />}
          <p className="dm-doc-footer">{model.footer}</p>
        </article>
      ))}
    </div>
  );
}
