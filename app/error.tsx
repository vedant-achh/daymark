"use client";

import { useEffect, useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";

// The layout puts the worker's screen language on <html>. The server can't read it here, so it renders Hindi, and the
// browser puts in the right language as it takes over.
const unchanging = () => () => {};
const htmlLang = () => (document.documentElement.lang === "en" ? "en" : "hi");

// A screen that failed to open, said in the worker's language inside the layout. Try again fetches it again from the
// server and renders it.
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const lang = useSyncExternalStore(unchanging, htmlLang, () => "hi" as const);
  // ponytail: the browser console is the only report; send it to an error service once one is chosen.
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="dm-stack">
      <h1 className="title">{t(lang, "errorTitle")}</h1>
      <button type="button" className="dm-btn dm-btn-primary dm-press dm-self-start" onClick={() => retry()}>
        {t(lang, "tryAgain")}
      </button>
    </main>
  );
}
