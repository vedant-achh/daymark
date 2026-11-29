"use client";

import { useEffect } from "react";
import { t } from "@/lib/i18n";
import { fonts } from "./fonts";
import "./globals.css";

// Shown in place of the root layout when the layout itself fails, so it brings its own document and styles. The
// worker isn't known here, so the line is in Hindi with English beneath. Try again fetches the layout again and
// renders it.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="hi" dir="ltr" className={fonts}>
      <body>
        <title>Daymark</title>
        <main className="dm-screen">
          <div className="dm-stack">
            <h1 className="title">{t("hi", "errorTitle")}</h1>
            <p className="body" lang="en">{t("en", "errorTitle")}</p>
          </div>
          <button type="button" className="dm-btn dm-btn-primary dm-press dm-self-start flex-col gap-0 py-2"
            onClick={() => retry()}>
            <span>{t("hi", "tryAgain")}</span>
            <span lang="en">{t("en", "tryAgain")}</span>
          </button>
        </main>
      </body>
    </html>
  );
}
