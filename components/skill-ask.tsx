"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { SKILLS, type Skill } from "@/lib/engine/min-wage";
import { useOnline } from "@/lib/use-outbox";

// The first time the minimum wage check would show, it asks once for the worker's level of work. The save is the same
// /api/settings the Settings page uses, and the page is read again after it, so the check appears at once.
export function SkillAsk({ employerId, title, note, levels, failed }:
  { employerId: string; title: string; note: string; levels: Record<Skill, string>; failed: string }): ReactElement {
  const router = useRouter();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);

  const pick = async (skill: Skill): Promise<void> => {
    if (busy || !online) return;
    setBusy(true);
    setProblem(false);
    const response = await fetch("/api/settings", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setting: "skill", value: skill, employerId }),
    }).catch(() => null);
    if (response?.status === 200) {
      const data: { employerId?: unknown } = await response.json().catch(() => ({}));
      // A demo visitor's first save makes their own copy, whose employers have new ids.
      return typeof data.employerId === "string" && data.employerId !== employerId
        ? router.replace(`/employer/${encodeURIComponent(data.employerId)}`) : router.refresh();
    }
    setProblem(true);
    setBusy(false);
  };

  return (
    <div className="dm-stack">
      <h2 className="label dm-2">{title}</h2>
      <div className="dm-chips">
        {SKILLS.map((skill) => (
          <button key={skill} type="button" className="dm-chip dm-chip-plain dm-press" aria-disabled={busy || !online} onClick={() => void pick(skill)}>
            {levels[skill]}
          </button>
        ))}
      </div>
      <p className="dm-tag">{note}</p>
      <div role="alert">
        {problem && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{failed}</p>}
      </div>
    </div>
  );
}
