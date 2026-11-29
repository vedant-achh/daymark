import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import type { ReactElement } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// What the first-run screens, the board pack and the Self Declaration review say about who sees the record.
export function TrustLine({ lang }: { lang: Lang }): ReactElement {
  return (
    <p className="dm-note">
      <ShieldCheckIcon className="dm-i" weight="fill" aria-hidden />
      <span>{t(lang, "trustLine")}</span>
    </p>
  );
}
