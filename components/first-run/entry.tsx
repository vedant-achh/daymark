import { type ReactElement, useEffect, useEffectEvent, useRef } from "react";
import { HandEntrySheet } from "@/components/hand-entry-sheet";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";

// The first entry. Hand entry opens with the first employer and today; a saved entry sends the worker on once its sheet has
// closed. The card routes tell the window of every save, and a profile card's id is a signed token (`v1.…`), so it isn't
// taken for an entry.
export function Entry({ lang, pack, employer, onSaved }: {
  lang: LangCode;
  pack: "construction" | "gig";
  employer: { id: string; name: string };
  onSaved: () => void;
}): ReactElement {
  const sheet = useSheet("first-entry");
  const saved = useRef(false);

  useEffect(() => {
    const onCard = (event: Event) => {
      const { id, status } = (event as CustomEvent<{ id: string; status: string }>).detail;
      if (status === "saved" && !id.startsWith("v1.")) saved.current = true;
    };
    window.addEventListener("daymark:card", onCard);
    return () => window.removeEventListener("daymark:card", onCard);
  }, []);

  // Opens as the step is entered, and again from the button when the worker has closed it without saving.
  const arrive = useEffectEvent(() => sheet.show(null));
  const done = useEffectEvent(onSaved);
  useEffect(() => {
    arrive();
  }, []);

  useEffect(() => {
    if (!sheet.open && saved.current) done();
  }, [sheet.open]);

  return (
    <div className="dm-stack">
      <h1 className="title text-pretty">{t(lang, "startFirstTitle")}</h1>
      <p className="body text-pretty">{t(lang, "startFirstBody")}</p>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press"
        onClick={(event) => sheet.show(event.currentTarget)}>
        {t(lang, "startFirstGo")}
      </button>
      <HandEntrySheet worker={{ lang, pack }} employers={[employer]} preset={{ employerId: employer.id }} sheet={sheet} />
    </div>
  );
}
