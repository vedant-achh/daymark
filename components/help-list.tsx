import { GlobeIcon } from "@phosphor-icons/react/dist/ssr/Globe";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr/Phone";
import type { ReactElement } from "react";
import { type HelpRow, telHref } from "@/lib/help";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/engine/types";

// One card for each help row: its name, what it does, its hours, and a 64 px link that calls it, or opens its site when
// it has no number. The numbers are Latin digits, so they stay whole in every language.
export function HelpList({ rows, lang }: { rows: readonly HelpRow[]; lang: Lang }): ReactElement {
  return (
    <ul className="dm-stack">
      {rows.map((row) => (
        <li key={row.id} className="dm-card dm-helpcard">
          <h2 className="body dm-strong" translate="no">{row.name}</h2>
          <p className="body text-pretty">{t(lang, row.does)}</p>
          {row.hours && <p className="dm-tag">{t(lang, row.hours)}</p>}
          {row.dial !== null ? (
            <a href={telHref(row.dial)} className="dm-btn dm-btn-primary dm-btn-lg dm-helpcall">
              <PhoneIcon className="dm-i" weight="bold" aria-hidden />
              {t(lang, "call")} <span className="dm-num" translate="no">{row.shown}</span>
            </a>
          ) : row.web !== null && (
            <a href={row.web} rel="noopener noreferrer" className="dm-btn dm-btn-secondary dm-btn-lg dm-helpcall">
              <GlobeIcon className="dm-i" weight="bold" aria-hidden />
              {t(lang, "helpOpenSite")}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
