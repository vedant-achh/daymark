"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr/Phone";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import * as m from "motion/react-m";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import type { Lang } from "@/lib/engine/types";
import type { PartId } from "@/lib/packs/board";
import { useRendered, useSheet } from "@/lib/use-sheet";
import { type AgePapersScreen, AgePapersSheet } from "./age-papers-sheet";
import { NoKeySheet } from "./no-key-sheet";
import { type PackFieldDto, PackFieldSheet, type PackFieldWords } from "./pack-field-sheet";
import { type SignerScreen, SignerSheet } from "./signer-sheet";

export type PackRowDto = PackFieldDto & { text: string | null; tag: string | null; source: "record" | "said" | "portal";
  missing: boolean; editable: boolean };
// Everything the screen shows, already in the worker's language: the server writes the words, the client keeps no table.
export type PackScreen = {
  lang: Lang; hasKey: boolean; count: string; left: string | null; progress: string; asOf: string; trust: string;
  parts: { id: PartId; n: number; label: string; state: string; locked: boolean }[];
  sections: { id: string; title: string; rows: PackRowDto[] }[];
  next: string | null; bring: string; go: string; help: { label: string; number: string; href: string }[];
  words: PackFieldWords & { talk: string; make: string; failed: string };
  sign: SignerScreen; age: AgePapersScreen;
  extras: ("sign" | "affidavit")[]; // the parts besides the copy sheet that PDF makes: the ones that are ready
};

// The pack screen's body (§6.5, §6.9): the count, the four parts, every field of the sheet with where its value came
// from, and the two buttons. A missing field opens its sheet; PDF makes the copy sheet and opens it.
export function BoardPack({ screen }: { screen: PackScreen }): ReactElement {
  const fieldSheet = useSheet("packfield");
  const noKey = useSheet("packnokey");
  const signer = useSheet("signer");
  const agePapers = useSheet("agepapers");
  const [selected, setSelected] = useState<PackRowDto | null>(null);
  const [opened, setOpened] = useState(0);
  // Each opening of a part's sheet starts from what is saved.
  const [signOpened, setSignOpened] = useState(0);
  const [ageOpened, setAgeOpened] = useState(0);
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  useRendered(screen);

  // The copy sheet, then each part that is ready (the page to sign, the age affidavit), one after another. The newest opens.
  const make = async () => {
    if (making) return;
    setMaking(true);
    setFailed(false);
    let id: string | undefined;
    for (const part of ["sheet", ...screen.extras]) {
      const response = await fetch("/api/board/documents", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ part }),
      }).catch(() => null);
      const data: { id?: string } = response ? await response.json().catch(() => ({})) : {};
      if (response?.status !== 200 || !data.id) {
        setFailed(true);
        setMaking(false);
        return;
      }
      id = data.id;
    }
    router.push(`/documents/${id}`);
  };

  const partBody = (part: PackScreen["parts"][number]) => (
    <>
      <span className="dm-pack-n" aria-hidden>{part.n}</span>
      <span className="dm-stack" style={{ gap: 0 }}>
        <span className="body dm-strong">{part.label}</span>
        <span className="dm-pack-state">{part.state}</span>
      </span>
      <CaretRightIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
    </>
  );

  return (
    <>
      <section className="dm-stack" aria-label={screen.progress}>
        <p className="figure-l">{screen.count}</p>
        {screen.left && <p className="body dm-2">{screen.left}</p>}
        <p className="body dm-strong">{screen.progress}</p>
        <p className="dm-tag">{screen.asOf}</p>
      </section>

      <ol className="dm-pack-parts">
        {screen.parts.map((part) => (
          <li key={part.id}>
            {part.id === "sheet" ? (
              <a className="dm-pack-part dm-press" href="#pack-fields">{partBody(part)}</a>
            ) : part.id === "statement" ? (
              part.locked ? (
                <span className="dm-pack-part" aria-disabled="true">{partBody(part)}</span>
              ) : (
                <Link className="dm-pack-part dm-press" href="/board/pack/declaration">{partBody(part)}</Link>
              )
            ) : (
              <button type="button" className="dm-pack-part dm-press"
                onClick={(event) => {
                  if (part.id === "sign") {
                    setSignOpened((n) => n + 1);
                    signer.show(event.currentTarget);
                  } else {
                    setAgeOpened((n) => n + 1);
                    agePapers.show(event.currentTarget);
                  }
                }}>
                {partBody(part)}
              </button>
            )}
          </li>
        ))}
      </ol>

      <div className="dm-stack" id="pack-fields">
        {screen.sections.map((section) => (
          <section key={section.id} className="dm-stack" aria-labelledby={`pack-${section.id}`}>
            <h2 className="title" id={`pack-${section.id}`}>{section.title}</h2>
            <ul className="dm-pack-fields">
              {section.rows.map((row) => {
                const body = (
                  <>
                    <span className="label dm-2">{row.label}</span>
                    <span className="dm-pack-value">
                      {row.missing ? <span className="dm-pack-missing">{row.text}</span>
                        // Keyed by the value, so a new answer fades up when it lands.
                        : row.text && <span key={row.text} className="body dm-strong dm-rise">{row.text}</span>}
                      {row.tag && <span key={`${row.text}-tag`} className="dm-pack-tag dm-rise" data-source={row.source}>{row.tag}</span>}
                    </span>
                    {screen.next === row.id && <m.span layoutId="pack-ring" className="dm-pack-ring" aria-hidden />}
                  </>
                );
                return (
                  <li key={row.id}>
                    {row.editable ? (
                      <button type="button" className="dm-pack-row dm-press" onClick={(event) => {
                        setSelected(row);
                        setOpened((n) => n + 1);
                        fieldSheet.show(event.currentTarget);
                      }}>
                        {body}
                      </button>
                    ) : <div className="dm-pack-row">{body}</div>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <section className="dm-stack">
        <p className="body">{screen.bring}</p>
        <p className="body">{screen.go}</p>
        <p className="dm-note">
          <ShieldCheckIcon className="dm-i" weight="bold" aria-hidden />
          {screen.trust}
        </p>
        <ul className="dm-pack-help">
          {screen.help.map((line) => (
            <li key={line.href}>
              <a className="dm-btn dm-btn-secondary dm-btn-block dm-press" href={line.href}>
                <PhoneIcon className="dm-i" weight="bold" aria-hidden />
                {line.label}: {line.number}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="dm-pack-actions">
        <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-press" onClick={(event) => {
          if (!screen.hasKey) noKey.show(event.currentTarget);
        }}>
          <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />
          {screen.words.talk}
        </button>
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-press" aria-disabled={making} onClick={() => void make()}>
          <FilePdfIcon className="dm-i" weight="bold" aria-hidden />
          {screen.words.make}
        </button>
      </div>
      <div role="alert">
        {failed && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {screen.words.failed}
          </p>
        )}
      </div>

      <NoKeySheet lang={screen.lang} sheet={noKey} onAddByHand={() => noKey.onOpenChange(false)} />
      {selected && <PackFieldSheet key={opened} field={selected} words={screen.words} sheet={fieldSheet} />}
      <SignerSheet key={`sign${signOpened}`} screen={screen.sign} sheet={signer} />
      <AgePapersSheet key={`age${ageOpened}`} screen={screen.age} sheet={agePapers} />
    </>
  );
}
