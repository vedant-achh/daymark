"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { Switch } from "@/components/animate-ui/components/base/switch";

export type ConsentWords = { label: string; on: string; off: string; kept: string; offNote: string; changed: string; failed: string };

// The consent switch (§9): a tap is the only way it goes on. The whole row is the 48 px target, since the switch itself
// is 20 by 32. It moves at once and goes back if the server refuses. A refusal for a changed notice says so, and the
// page is read again so the worker sees the new text before tapping.
export function ConsentSwitch({ initial, noticeHash, words }: { initial: boolean; noticeHash: string; words: ConsentWords }): ReactElement {
  const [on, setOn] = useState(initial);
  const [problem, setProblem] = useState<"changed" | "failed" | null>(null);
  const router = useRouter();

  const change = async (next: boolean) => {
    setOn(next);
    setProblem(null);
    const response = await fetch("/api/consent", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on: next, noticeHash }),
    }).catch(() => null);
    if (response?.status === 200) {
      router.refresh();
      return;
    }
    setOn(!next);
    setProblem(response?.status === 409 ? "changed" : "failed");
    if (response?.status === 409) router.refresh();
  };

  return (
    <div className="dm-stack">
      <label className="dm-switchrow w-full">
        <span className="body dm-strong">{words.label}</span>
        <span className="dm-row-h">
          <span className="label dm-2" aria-hidden>{on ? words.on : words.off}</span>
          <Switch checked={on} onCheckedChange={(next) => void change(next)} />
        </span>
      </label>
      <p className="dm-tag">{words.kept}</p>
      {!on && <p className="dm-tag">{words.offNote}</p>}
      <div role="alert">
        {problem && (
          <p className="dm-problem">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            {problem === "changed" ? words.changed : words.failed}
          </p>
        )}
      </div>
    </div>
  );
}
