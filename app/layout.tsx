import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Tamil } from "next/font/google";
import { connection } from "next/server";
import { Dock } from "@/components/dock";
import { MotionShell } from "@/components/motion-shell";
import { getDb } from "@/lib/db/client";
import { screenLang } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";
import "./globals.css";

const anekLatin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek-latin" });
const anekDevanagari = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-anek-devanagari" });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], axes: ["wdth"], variable: "--font-anek-tamil", preload: false });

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
  const worker = await currentWorker(await getDb());
  // Checked on every request, so setting the key and restarting is enough. The browser never sees the key itself.
  const hasKey = Boolean(process.env.ELEVENLABS_API_KEY);
  return (
    // lang is the language the strings are in. No Phase 1 script reads right to left.
    <html lang={screenLang(worker.lang)} dir="ltr" className={`${anekLatin.variable} ${anekDevanagari.variable} ${anekTamil.variable}`}>
      <body>
        <MotionShell>
          <div className="dm-screen">{children}</div>
          <Dock lang={worker.lang} hasKey={hasKey} />
        </MotionShell>
      </body>
    </html>
  );
}
