"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useId, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { PERM_FIELDS } from "@/lib/engine/board-pack";
import { type Sheet, useRefresh } from "@/lib/use-sheet";

type PermId = (typeof PERM_FIELDS)[number];
// What the sheet shows. The page writes the words in the worker's language, so the sheet holds none.
export type AgePapersScreen = {
  has: "yes" | "no" | null;
  fields: { id: PermId; label: string; value: string }[];
  words: { title: string; yes: string; no: string; intro: string; save: string; saved: string; notSaved: string;
    numberRefused: string; needAll: string };
};

// Whether the worker has a school or birth paper for the date of birth (§5.3 part 4). "Yes" saves at once and the
// affidavit isn't needed. "No" asks for the six parts of the permanent address, which go on the affidavit.
export function AgePapersSheet({ screen, sheet }: { screen: AgePapersScreen; sheet: Sheet }): ReactElement {
  const { words } = screen;
  const refresh = useRefresh();
  const id = useId();
  const [has, setHas] = useState(screen.has);
  const [values, setValues] = useState(() => Object.fromEntries(screen.fields.map((f) => [f.id, f.value])));
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (answers: Record<string, string>) => {
    if (saving) return;
    setSaving(true);
    setProblem(null);
    const response = await fetch("/api/board/answers", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers }),
    }).catch(() => null);
    const data: { problems?: { field: string; problem: string }[] } = response ? await response.json().catch(() => ({})) : {};
    setSaving(false);
    if (response?.status === 200) {
      sheet.onOpenChange(false);
      toast.add({ title: words.saved, type: "saved" });
      refresh();
    } else if (response?.status === 422 && data.problems?.some((p) => p.problem === "number_refused")) {
      setProblem(words.numberRefused);
    } else {
      setProblem(words.notSaved);
    }
  };

  const submit = () => {
    const filled = screen.fields.map((f) => [f.id, (values[f.id] ?? "").trim()] as const);
    if (filled.some(([, value]) => value === "")) return setProblem(words.needAll);
    void save({ hasAgePapers: "no", ...Object.fromEntries(filled) });
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <form className="dm-sheet-body" noValidate onSubmit={(event) => {
          event.preventDefault();
          if (has === "no") submit();
        }}>
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title" id={`${id}-title`}>{words.title}</DrawerTitle>
          <div className="dm-form">
            <div className="dm-chips" role="group" aria-labelledby={`${id}-title`}>
              <button type="button" className="dm-chip dm-chip-plain dm-press" aria-pressed={has === "yes"}
                onClick={() => void save({ hasAgePapers: "yes" })}>
                {words.yes}
              </button>
              <button type="button" className="dm-chip dm-chip-plain dm-press" aria-pressed={has === "no"} onClick={() => setHas("no")}>
                {words.no}
              </button>
            </div>
            {has === "no" && (
              <>
                <p className="body dm-strong">{words.intro}</p>
                {screen.fields.map((field) => (
                  <div key={field.id} className="dm-field">
                    <label className="label" htmlFor={`${id}-${field.id}`}>{field.label}</label>
                    <input id={`${id}-${field.id}`} name={field.id} className="dm-input" autoComplete="off" maxLength={200}
                      value={values[field.id] ?? ""} onChange={(event) => setValues((was) => ({ ...was, [field.id]: event.target.value }))} />
                  </div>
                ))}
                <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={saving}>
                  {words.save}
                </button>
              </>
            )}
            <div role="alert">
              {problem && (
                <p className="dm-problem">
                  <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
                  {problem}
                </p>
              )}
            </div>
          </div>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
