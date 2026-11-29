"use client";

import { PencilSimpleIcon } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { Employer, Lang, PackId, Worker } from "@/lib/engine/types";
import type { Problem } from "@/lib/engine/validate";
import { problemLine, screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { type Sheet, useRefresh, useSheet } from "@/lib/use-sheet";
import { type HandEntryPreset, HandEntrySheet } from "./hand-entry-sheet";

type Profile = Pick<Employer, "id" | "name" | "aliases" | "phone" | "site">;
type Fields = { name: string; aliases: string; phone: string; site: string };

const fieldsOf = (employer?: Profile): Fields => ({
  name: employer?.name ?? "", aliases: employer?.aliases.join(", ") ?? "", phone: employer?.phone ?? "", site: employer?.site ?? "",
});

// Adds an employer, or changes one: the name, other names, phone and site. Employers are profile data, not the record,
// so सहेजें saves at once, with no card. Each opening starts from what is saved.
// A `?add=<name>` link (the agent's prepare_employer sends one) opens the add sheet with the name filled, trimmed and cut
// to 60 characters. The param is read from the URL, so each navigation to one opens the sheet once, even for a name
// already used; it is dropped at once, so a reload doesn't open it again.
export function EmployerSheet({ lang, pack, employer }: { lang: Lang; pack: PackId; employer?: Profile }) {
  const sheet = useSheet(employer ? "employer-edit" : "employer-add");
  const refresh = useRefresh();
  const id = useId();
  const [fields, setFields] = useState(() => fieldsOf(employer));
  const [problems, setProblems] = useState<Problem[]>([]);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const noun = packs[pack].employerNoun[screenLang(lang)];
  const title = employer ? t(lang, "editEmployer") : t(lang, "addEmployer", { noun });

  const add = useSearchParams().get("add");
  const { show } = sheet;
  const handled = useRef(false);
  useEffect(() => {
    if (add === null || employer) {
      handled.current = false;
      return;
    }
    // The URL can still show the param for a render after it is dropped, so one pass per appearance.
    if (handled.current) return;
    handled.current = true;
    // Dropped in place, before the sheet pushes its own `?sheet=` entry.
    const url = new URL(window.location.href);
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url);
    setFields({ ...fieldsOf(), name: [...add.trim()].slice(0, 60).join("") });
    show(null);
  }, [add, employer, show]);
  const onOpenChange: Sheet["onOpenChange"] = (open, details) => {
    if (open) {
      setFields(fieldsOf(employer));
      setProblems([]);
      setFailed(false);
    }
    sheet.onOpenChange(open, details);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    setProblems([]);
    const aliases = fields.aliases.split(",").map((alias) => alias.trim()).filter((alias) => alias !== "");
    const response = await fetch(employer ? `/api/employers/${employer.id}` : "/api/employers", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...fields, aliases }),
    }).catch(() => null);
    const data: { problems?: Problem[] } = response ? await response.json().catch(() => ({})) : {};
    setSaving(false);
    if (response?.status === 200) {
      sheet.onOpenChange(false);
      toast.add({ title: t(lang, "saved"), type: "saved" });
      refresh();
    } else if (response?.status === 422 && data.problems) {
      setProblems(data.problems);
    } else {
      setFailed(true);
    }
  };

  // A field's problem shows under it. One with no field on the sheet, such as a full list, shows by the button.
  const problemAt = (field: keyof Fields) => problems.find((p) => p.field === field)?.code;
  const elsewhere = [...new Set(problems.filter((p) => p.field === undefined || !Object.hasOwn(fields, p.field)).map((p) => p.code))];
  const field = (name: keyof Fields, label: string, input: { type?: string; inputMode?: "tel" }, hint?: string) => {
    const code = problemAt(name);
    const describedBy = [hint && `${id}${name}-hint`, code && `${id}${name}-problem`].filter(Boolean).join(" ");
    return (
      <div className="dm-field">
        <label className="label" htmlFor={`${id}${name}`}>{label}</label>
        <input id={`${id}${name}`} className="dm-input" autoComplete="off" {...input} value={fields[name]}
          aria-invalid={code !== undefined} aria-describedby={describedBy || undefined}
          onChange={(event) => setFields((was) => ({ ...was, [name]: event.target.value }))} />
        {hint && <p id={`${id}${name}-hint`} className="dm-note">{hint}</p>}
        {code && <Problemline id={`${id}${name}-problem`}>{problemLine(lang, code)}</Problemline>}
      </div>
    );
  };

  return (
    <Drawer open={sheet.open} onOpenChange={onOpenChange}>
      <DrawerTrigger className="dm-btn dm-btn-secondary dm-press">
        {employer ? <PencilSimpleIcon className="dm-i" weight="bold" aria-hidden /> : <PlusIcon className="dm-i" weight="bold" aria-hidden />}
        {employer ? t(lang, "change") : title}
      </DrawerTrigger>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <form className="dm-sheet-body" noValidate onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}>
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{title}</DrawerTitle>
          <div className="dm-form">
            {field("name", t(lang, "newName"), {})}
            {field("aliases", t(lang, "otherNames"), {}, t(lang, "otherNamesHint"))}
            {field("phone", t(lang, "phone"), { type: "tel", inputMode: "tel" })}
            {field("site", t(lang, "site"), {})}
            <div role="alert" className="dm-stack">
              {elsewhere.map((code) => <Problemline key={code}>{problemLine(lang, code)}</Problemline>)}
              {failed && <Problemline>{t(lang, "notSaved")}</Problemline>}
            </div>
            <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={saving}>
              {t(lang, "save")}
            </button>
          </div>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function Problemline({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="dm-problem">
      <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
      {children}
    </p>
  );
}

// A button that opens hand entry already set up: a payment from one employer, or several days at once. Each button has
// its own sheet, and a new opening starts a new form.
export function HandEntryButton({ name, label, icon, worker, employers, preset }: {
  name: string; label: string; icon: ReactNode; worker: Pick<Worker, "lang" | "pack">;
  employers: Array<Pick<Employer, "id" | "name">>; preset: HandEntryPreset;
}) {
  const sheet = useSheet(name);
  const [opened, setOpened] = useState(0);
  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={(event) => {
        setOpened((n) => n + 1);
        sheet.show(event.currentTarget);
      }}>
        {icon}
        {label}
      </button>
      <HandEntrySheet key={opened} worker={worker} employers={employers} preset={preset} sheet={sheet} />
    </>
  );
}
