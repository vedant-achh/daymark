"use client";

import { BellRingingIcon } from "@phosphor-icons/react/dist/ssr/BellRinging";
import type { ReactElement } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { dateReminder, downloadIcs, weeklyReminder } from "@/lib/ics";

// Each button makes its calendar file in the browser and downloads it. Nothing goes to a server.
function ReminderButton({ label, hint, onPress }: { label: string; hint: string; onPress: () => void }): ReactElement {
  return (
    <div className="dm-stack dm-self-start">
      <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={onPress}>
        <BellRingingIcon className="dm-i" weight="bold" aria-hidden />
        {label}
      </button>
      <p className="dm-note">{hint}</p>
    </div>
  );
}

// Home: every Sunday evening, so the worker records the week.
export function WeeklyReminder({ lang }: { lang: Lang }): ReactElement {
  return (
    <ReminderButton label={t(lang, "remWeekly")} hint={t(lang, "remHint")}
      onPress={() => downloadIcs("daymark-weekly.ics", weeklyReminder({ summary: t(lang, "remWeeklySummary"), description: t(lang, "remWeeklyText") }, new Date()))} />
  );
}

// The board screen, once a renewal date (YYYY-MM-DD) exists: all day on that date, with a nudge a week before.
export function RenewalReminder({ lang, date }: { lang: Lang; date: string }): ReactElement {
  return (
    <ReminderButton label={t(lang, "remRenewal")} hint={t(lang, "remHint")}
      onPress={() => downloadIcs("daymark-renewal.ics", dateReminder({ summary: t(lang, "remRenewalSummary"), description: t(lang, "remRenewalText") }, date, new Date()))} />
  );
}
