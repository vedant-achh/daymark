import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { AgentSheet } from "@/components/agent/agent-sheet";
import { DeletionBanner } from "@/components/deletion-banner";
import { Dock } from "@/components/dock";
import { MotionShell } from "@/components/motion-shell";
import { OfflineBanner } from "@/components/offline-banner";
import { OfflineGuard } from "@/components/offline-guard";
import { OutboxSender } from "@/components/outbox-sender";
import { StringsProvider } from "@/components/strings-provider";
import { SwRegister } from "@/components/sw-register";
import { Toaster } from "@/components/ui/toast";
import { getDb } from "@/lib/db/client";
import { dirOf } from "@/lib/engine/languages";
import { sha256Hex } from "@/lib/engine/hash";
import { registeredStrings, screenLang, t } from "@/lib/i18n";
import "@/lib/i18n/all";
import { PREFS_COOKIE, parsePrefs } from "@/lib/prefs";
import { pendingDeletion } from "@/lib/record/privacy";
import { listEmployers } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";
import { fonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daymark",
  description: "Daymark keeps a record of your work and pay.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#11151b" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const [employers, pending] = await Promise.all([listEmployers(db, worker.id), pendingDeletion(db, worker.id)]);
  // Whole days left, 7 on the first day. A read only: nothing here sweeps (S3).
  const daysLeft = pending ? Math.max(1, Math.ceil((pending.deleteAfter.getTime() - new Date().getTime()) / 86_400_000)) : null;
  // Checked on every request, so setting the key and restarting is enough. The browser never sees the key itself.
  const prefs = parsePrefs((await cookies()).get(PREFS_COOKIE.name)?.value);
  const hasKey = Boolean(process.env.ELEVENLABS_API_KEY);
  const mark = sha256Hex(worker.id).slice(0, 12);
  return (
    // lang is the language the strings are in.
    <html lang={screenLang(worker.lang)} dir={dirOf(screenLang(worker.lang))} data-size={prefs.size} data-aloud={prefs.aloud ? "1" : "0"} className={fonts}>
      <body>
        <StringsProvider lang={worker.lang} table={registeredStrings(worker.lang)}>
          <OutboxSender mark={mark}>
            <MotionShell>
              <div className="dm-screen">
                <OfflineBanner lang={worker.lang} />
                {daysLeft !== null && (
                  <DeletionBanner words={{ left: t(worker.lang, "privBanner", { count: daysLeft }), stop: t(worker.lang, "privStop"),
                    failed: t(worker.lang, "notSent") }} />
                )}
                {children}
              </div>
              <Dock worker={{ lang: worker.lang, pack: worker.pack }} employers={employers} hasKey={hasKey} />
              {hasKey && <AgentSheet worker={{ name: worker.name, lang: worker.lang, demoSlug: worker.slug === "ramesh" || worker.slug === "selvi" ? worker.slug : null }} mark={mark} />}
            </MotionShell>
          </OutboxSender>
          <Toaster lang={worker.lang} />
          <SwRegister />
          <OfflineGuard mark={mark} />
        </StringsProvider>
      </body>
    </html>
  );
}

