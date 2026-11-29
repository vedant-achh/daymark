"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useId, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { Signer } from "@/lib/engine/board-pack";
import { type Sheet, useRefresh } from "@/lib/use-sheet";

type Other = Exclude<Signer["kind"], "employer" | "none">;
// What the sheet shows. The page writes the words in the worker's language, so the sheet holds none.
export type SignerScreen = {
  employers: { id: string; label: string }[];
  others: { kind: Other; label: string }[];
  current: Signer | null;
  reason: string;
  words: { title: string; none: string; why: string; reasons: string[]; own: string; unionHint: string; next: string; save: string;
    saved: string; notSaved: string; numberRefused: string; needPick: string; needReason: string };
};

const Tick = ({ on }: { on: boolean }) => (on ? <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden /> : null);

// Who will sign the page (§5.3 part 2). Several employers can be picked; the union, the officer and "no one" are each
// alone. "No one" asks why and goes on to the Self Declaration. The save button is the yes: profile data, no card.
export function SignerSheet({ screen, sheet }: { screen: SignerScreen; sheet: Sheet }): ReactElement {
  const { words } = screen;
  const refresh = useRefresh();
  const router = useRouter();
  const id = useId();
  const [choice, setChoice] = useState<Signer | null>(screen.current);
  const [reason, setReason] = useState(screen.reason);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const picked = choice?.kind === "employer" ? choice.ids : [];

  const toggle = (employerId: string) => {
    const ids = picked.includes(employerId) ? picked.filter((x) => x !== employerId) : [...picked, employerId];
    setChoice(ids.length > 0 ? { kind: "employer", ids } : null);
  };

  const save = async () => {
    if (saving) return;
    if (choice === null) return setProblem(words.needPick);
    const why = reason.trim();
    if (choice.kind === "none" && why === "") return setProblem(words.needReason);
    setSaving(true);
    setProblem(null);
    const signer = choice.kind === "employer" ? `employer:${choice.ids.join(",")}` : choice.kind;
    const response = await fetch("/api/board/answers", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ answers: choice.kind === "none" ? { signer, noSignReason: why } : { signer } }),
    }).catch(() => null);
    const data: { problems?: { field: string; problem: string }[] } = response ? await response.json().catch(() => ({})) : {};
    setSaving(false);
    if (response?.status === 200) {
      sheet.onOpenChange(false);
      refresh();
      if (choice.kind === "none") router.push("/board/pack/declaration");
      else toast.add({ title: words.saved, type: "saved" });
    } else if (response?.status === 422 && data.problems?.some((p) => p.problem === "number_refused")) {
      setProblem(words.numberRefused);
    } else {
      setProblem(words.notSaved);
    }
  };

  const none = choice?.kind === "none";
  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <form className="dm-sheet-body" noValidate onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}>
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title" id={`${id}-title`}>{words.title}</DrawerTitle>
          <div className="dm-form">
            <div className="dm-stack" role="group" aria-labelledby={`${id}-title`}>
              {screen.employers.map((employer) => (
                <button key={employer.id} type="button" className="dm-chip dm-press" aria-pressed={picked.includes(employer.id)}
                  onClick={() => toggle(employer.id)}>
                  <Tick on={picked.includes(employer.id)} />
                  {employer.label}
                </button>
              ))}
              {screen.others.map((other) => (
                <div key={other.kind} className="dm-stack">
                  <button type="button" className="dm-chip dm-press" aria-pressed={choice?.kind === other.kind}
                    onClick={() => setChoice({ kind: other.kind })}>
                    <Tick on={choice?.kind === other.kind} />
                    {other.label}
                  </button>
                  {other.kind === "union" && choice?.kind === "union" && <p className="dm-note">{words.unionHint}</p>}
                </div>
              ))}
              <button type="button" className="dm-chip dm-press" aria-pressed={none} onClick={() => setChoice({ kind: "none" })}>
                <Tick on={none} />
                {words.none}
              </button>
            </div>
            {none && (
              <fieldset className="dm-field">
                <legend className="label">{words.why}</legend>
                <div className="dm-chips">
                  {words.reasons.map((text) => (
                    <button key={text} type="button" className="dm-chip dm-press" aria-pressed={reason === text} onClick={() => setReason(text)}>
                      <Tick on={reason === text} />
                      {text}
                    </button>
                  ))}
                </div>
                <label className="label" htmlFor={`${id}-own`}>{words.own}</label>
                <input id={`${id}-own`} className="dm-input" autoComplete="off" maxLength={200} value={reason}
                  onChange={(event) => setReason(event.target.value)} />
              </fieldset>
            )}
            <div role="alert">
              {problem && (
                <p className="dm-problem">
                  <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
                  {problem}
                </p>
              )}
            </div>
            <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={saving}>
              {none ? words.next : words.save}
            </button>
          </div>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
