import type { Worker } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { EverythingSheet } from "./everything-sheet";

// Home's top bar: the greeting on the start side and Everything on the end side. A Tamil name keeps its own lang,
// since a Tamil worker's screens read in English for now.
export function TopBar({ worker }: { worker: Worker }) {
  const firstName = worker.name.split(" ")[0];
  return (
    <header className="dm-between">
      <h1 className="title">
        {t(worker.lang, "greeting")} {worker.lang === "ta" ? <span lang="ta">{firstName}</span> : firstName}
      </h1>
      <EverythingSheet lang={worker.lang} pack={worker.pack} />
    </header>
  );
}
