import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import type { ReactElement } from "react";
import type { Lang } from "@/lib/engine/types";
import { type MessageKey, t } from "@/lib/i18n";

// What the first-run screens, the board pack and the Self Declaration review say about who sees the record. The board
// screens pass `line="packStays"`: the record stays in the worker's own account.
export function TrustLine({ lang, line = "trustLine" }: { lang: Lang; line?: MessageKey }): ReactElement {
  return (
    <p className="dm-note">
      <ShieldCheckIcon className="dm-i" weight="fill" aria-hidden />
      <span>{t(lang, line)}</span>
    </p>
  );
}
