"use client";

import { useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";

// The layout puts the worker's screen language on <html>. The server can't read it here, so it renders Hindi, and the
// browser puts in the right language as it takes over.
const unchanging = () => () => {};
const htmlLang = () => (document.documentElement.lang === "en" ? "en" : "hi");

// A screen that failed to open, said in the worker's language inside the layout. Try again renders it again.
export default function ErrorScreen({ reset }: { reset: () => void }) {
  const lang = useSyncExternalStore(unchanging, htmlLang, () => "hi" as const);
  return (
    <main className="dm-stack">
      <h1 className="title">{t(lang, "errorTitle")}</h1>
      <button type="button" className="dm-btn dm-btn-primary dm-press dm-self-start" onClick={() => reset()}>
        {t(lang, "tryAgain")}
      </button>
    </main>
  );
}
