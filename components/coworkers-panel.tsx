"use client";

import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type ReactElement, useId, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useRefresh, useSheet } from "@/lib/use-sheet";

type Row = { id: string; name: string; phone: string | null };
const WHY = {
  too_many: "cowTooMany", bad_name: "cowBadName", bad_phone: "cowBadPhone", looks_like_id: "cowLooksLikeId", no_employer: "cowNoEmployer",
} as const;
const whyKey = (reason: string | undefined) => (reason !== undefined && Object.hasOwn(WHY, reason) ? WHY[reason as keyof typeof WHY] : null);

// Up to two people who worked beside the worker at one employer, for the board to ask. Each row has an in place
// "हटाएँ?" and the add sheet always shows the line asking the worker to ask them first.
export function CoworkersPanel({ employerId, rows, lang, canAdd }: { employerId: string; rows: Row[]; lang: Lang; canAdd: boolean }): ReactElement {
  const sheet = useSheet(`coworker-${employerId}`);
  const refresh = useRefresh();
  const id = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);

  const post = (url: string, body: object) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }).catch(() => null);

  const add = async () => {
    if (saving) return;
    setSaving(true);
    setProblem(null);
    const response = await post("/api/coworkers", { employerId, name, phone: phone.trim() === "" ? undefined : phone });
    const data: { reason?: string } = response ? await response.json().catch(() => ({})) : {};
    setSaving(false);
    if (response?.status === 200) {
      sheet.onOpenChange(false);
      toast.add({ title: t(lang, "saved"), type: "saved" });
      refresh();
    } else {
      const key = response?.status === 422 ? whyKey(data.reason) : null;
      setProblem(t(lang, key ?? "notSaved"));
    }
  };

  const remove = async (rowId: string) => {
    const response = await post("/api/coworkers/remove", { id: rowId });
    setAsking(null);
    if (response?.status === 200) refresh();
    else toast.add({ title: t(lang, "notSaved"), type: "error" });
  };

  return (
    <section className="dm-card dm-stack" aria-labelledby={`${id}h`}>
      <h2 className="label dm-2" id={`${id}h`}>{t(lang, "cowHeading")}</h2>
      {rows.length > 0 && (
        <ul className="dm-stack">
          {rows.map((row) => (
            <li key={row.id} className="dm-chips">
              <span className="body dm-strong">{row.name}</span>
              <span className="body dm-2">{row.phone ?? t(lang, "cowNoPhone")}</span>
              {asking === row.id ? (
                <span className="dm-chips" role="group" aria-label={t(lang, "cowRemoveAsk")}>
                  <span className="body">{t(lang, "cowRemoveAsk")}</span>
                  <button type="button" className="dm-btn dm-btn-secondary dm-press" style={{ minBlockSize: 48 }} onClick={() => void remove(row.id)}>
                    {t(lang, "cowRemoveYes")}
                  </button>
                  <button type="button" className="dm-btn dm-btn-quiet dm-press" style={{ minBlockSize: 48 }} onClick={() => setAsking(null)}>
                    {t(lang, "cowRemoveNo")}
                  </button>
                </span>
              ) : (
                <button type="button" className="dm-btn dm-btn-quiet dm-press" style={{ minBlockSize: 48 }} onClick={() => setAsking(row.id)}>
                  {t(lang, "cowRemove")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canAdd && (
        <Drawer open={sheet.open} onOpenChange={(open, details) => {
          if (open) {
            setName("");
            setPhone("");
            setProblem(null);
          }
          sheet.onOpenChange(open, details);
        }}>
          <DrawerTrigger className="dm-btn dm-btn-secondary dm-press" style={{ minBlockSize: 48 }}>
            <PlusIcon className="dm-i" weight="bold" aria-hidden />
            {t(lang, "cowAdd")}
          </DrawerTrigger>
          <DrawerContent finalFocus={sheet.finalFocus}>
            <form className="dm-sheet-body" noValidate onSubmit={(event) => {
              event.preventDefault();
              void add();
            }}>
              <span className="dm-grab" aria-hidden="true" />
              <DrawerTitle className="title">{t(lang, "cowAdd")}</DrawerTitle>
              <div className="dm-form">
                <div className="dm-field">
                  <label className="label" htmlFor={`${id}n`}>{t(lang, "cowName")}</label>
                  <input id={`${id}n`} className="dm-input" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
                </div>
                <div className="dm-field">
                  <label className="label" htmlFor={`${id}p`}>{t(lang, "cowPhone")}</label>
                  <input id={`${id}p`} className="dm-input" type="tel" inputMode="tel" autoComplete="off" value={phone}
                    onChange={(event) => setPhone(event.target.value)} />
                </div>
                <div role="alert">
                  {problem && (
                    <p className="dm-problem">
                      <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
                      {problem}
                    </p>
                  )}
                </div>
                <p className="body dm-strong">{t(lang, "cowAsk")}</p>
                <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" style={{ minBlockSize: 64 }} aria-disabled={saving}>
                  {t(lang, "cowAddButton")}
                </button>
              </div>
            </form>
          </DrawerContent>
        </Drawer>
      )}
      <p className="dm-note">{t(lang, "cowNote")}</p>
    </section>
  );
}
