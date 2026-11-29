import { FileTextIcon } from "@phosphor-icons/react/dist/ssr/FileText";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { HelpList } from "@/components/help-list";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { helpFor, type Sphere } from "@/lib/help";
import { t } from "@/lib/i18n";
import { currentWorker } from "@/lib/session";

// The numbers a worker can call: first one question, whether the work was for a central or a state body, then their
// state's own numbers and the national ones, the chosen sphere's first, Tele-MANAS always among them. The answer is
// in the URL (?sphere=central or state), so the screen holds no state of its own.
export default async function Help({ searchParams }: PageProps<"/help">): Promise<ReactElement> {
  await connection();
  const [{ sphere: asked }, db] = await Promise.all([searchParams, getDb()]);
  const { lang, state } = await currentWorker(db);
  const sphere: Sphere | null = asked === "central" || asked === "state" ? asked : null;
  const choices = [{ value: "central", label: t(lang, "helpSphereCentral") }, { value: "state", label: t(lang, "helpSphereState") }] as const;
  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "helpTitle")}</h1>
      </header>
      <main className="dm-home">
        <section className="dm-stack" aria-labelledby="sphere">
          <h2 className="body dm-strong" id="sphere">{t(lang, "helpSphereAsk")}</h2>
          <div className="dm-stack">
            {choices.map(({ value, label }) => (
              <Link key={value} href={`/help?sphere=${value}`} replace aria-current={sphere === value ? "true" : undefined}
                className={`dm-btn ${sphere === value ? "dm-btn-primary" : "dm-btn-secondary"} dm-btn-lg dm-btn-block dm-press`}>
                {label}
              </Link>
            ))}
          </div>
        </section>
        <p className="body dm-2">{t(lang, sphere ? "helpSphereShown" : "helpSay")}</p>
        <Link href="/help/case" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press">
          <FileTextIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "caseMake")}
        </Link>
        <HelpList rows={helpFor(state, null, sphere)} lang={lang} />
      </main>
    </>
  );
}
