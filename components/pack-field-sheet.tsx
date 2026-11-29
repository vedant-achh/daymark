"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useId, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { FieldId } from "@/lib/packs/board";
import { type Sheet, useRefresh } from "@/lib/use-sheet";

// What the sheet shows for one field. The page writes the words in the worker's language, so the sheet holds none.
export type PackFieldDto = { id: FieldId; label: string; kind: "text" | "phone" | "date" | "yesno"; value: string | null };
export type PackFieldWords = { yes: string; no: string; save: string; saved: string; notSaved: string; numberRefused: string };

// One answer for the board pack, saved on its own button. Tapping a field opens it; the sheet starts from what is saved.
export function PackFieldSheet({ field, words, sheet }: { field: PackFieldDto; words: PackFieldWords; sheet: Sheet }): ReactElement {
  const refresh = useRefresh();
  const id = useId();
  const [value, setValue] = useState(field.value ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (answer: string) => {
    if (saving) return;
    setSaving(true);
    setProblem(null);
    const response = await fetch("/api/board/answers", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: { [field.id]: answer } }),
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

  const input = { id, className: "dm-input", autoComplete: "off", maxLength: 200, value, "aria-invalid": problem !== null,
    "aria-describedby": problem ? `${id}-problem` : undefined,
    onChange: (event: { target: { value: string } }) => setValue(event.target.value) } as const;

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <form className="dm-sheet-body" noValidate onSubmit={(event) => {
          event.preventDefault();
          if (field.kind !== "yesno") void save(value);
        }}>
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title"><label htmlFor={id}>{field.label}</label></DrawerTitle>
          <div className="dm-form">
            {field.kind === "yesno" ? (
              <div className="dm-pack-actions" role="group" aria-label={field.label}>
                {(["yes", "no"] as const).map((answer) => (
                  <button key={answer} type="button" className="dm-chip dm-chip-plain dm-press" aria-pressed={field.value === answer}
                    onClick={() => void save(answer)}>
                    {words[answer]}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <input {...input} type={field.kind === "date" ? "date" : field.kind === "phone" ? "tel" : "text"}
                  inputMode={field.kind === "phone" ? "tel" : undefined} />
                <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={saving}>
                  {words.save}
                </button>
              </>
            )}
            <div role="alert">
              {problem && (
                <p id={`${id}-problem`} className="dm-problem">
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
