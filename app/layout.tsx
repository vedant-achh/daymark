import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { AgentSheet } from "@/components/agent/agent-sheet";
import { Dock } from "@/components/dock";
import { MotionShell } from "@/components/motion-shell";
import { Toaster } from "@/components/ui/toast";
import { getDb } from "@/lib/db/client";
import { screenLang } from "@/lib/i18n";
import { listEmployers } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";
import { fonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daymark",
  description: "Daymark keeps a record of your work and pay.",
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
  const employers = await listEmployers(db, worker.id);
  // Checked on every request, so setting the key and restarting is enough. The browser never sees the key itself.
  const hasKey = Boolean(process.env.ELEVENLABS_API_KEY);
  return (
    // lang is the language the strings are in. No Phase 1 script reads right to left.
    <html lang={screenLang(worker.lang)} dir="ltr" className={fonts}>
      <body>
        <MotionShell>
          <div className="dm-screen">{children}</div>
          <Dock worker={{ lang: worker.lang, pack: worker.pack }} employers={employers} hasKey={hasKey} />
          {hasKey && <AgentSheet worker={{ name: worker.name, lang: worker.lang, demoSlug: worker.slug === "ramesh" || worker.slug === "selvi" ? worker.slug : null }} />}
        </MotionShell>
        <Toaster lang={worker.lang} />
      </body>
    </html>
  );
}

