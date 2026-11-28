import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ClockCounterClockwise";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { ElementType, ReactNode } from "react";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import type { Lang } from "@/lib/engine/types";
import { dayPart, screenLang, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";

type Field = { label: string; value: string; remembered: boolean };

// What a card saves: the day, or the days of a range, and the work or the money. A removal has no fields; its
// sentence says what goes.
// ponytail: the fields of one item. Agent cards with several items come in Phase 2; give each item its own group then.
function fieldsOf(card: Pick<Card, "draft">, lang: Lang): Field[] {
  const bodies = card.draft.bodies.flatMap((body) => (body.kind === "removal" ? [] : [body.kind === "fix" ? body.body : body]));
  const [first] = bodies;
  const last = bodies.at(-1);
  if (!first || !last) return [];
  // In the screen's language, as the log has it: a Tamil worker's screens are in English in Phase 1.
  const day = (date: string) => dateLabel(date, screenLang(lang));
  const date = first.date === last.date ? day(first.date) : t(lang, "dateRange", { from: day(first.date), to: day(last.date) });
  const field = (label: string, value: string, remembered = false): Field => ({ label, value, remembered });
  const fields = [field(t(lang, "date"), date)];
  if (first.kind === "work") {
    const part = first.hours === undefined ? dayPart(lang, first) : t(lang, "hoursValue", { count: first.hours });
    const remembered = card.draft.remembered.some((r) => r.field === "rate");
    fields.push(field(t(lang, "howMuch"), part), field(t(lang, "rateLabel"), rupees(first.ratePaise), remembered));
  } else if (first.kind === "platform_day") {
    if (first.earnedPaise !== undefined) fields.push(field(t(lang, "earnedLabel"), rupees(first.earnedPaise)));
  } else {
    fields.push(field(t(lang, `kind_${first.kind}`), rupees(first.amountPaise)));
  }
  return fields;
}

// A card's sentence and what it saves, with a dashed underline on anything filled from memory. The caller picks the
// sentence's element, so a sheet can make the sentence its name, and puts the card's buttons in as children.
export function ReadbackCard({ card, lang, Title = "p", children }: {
  card: Pick<Card, "text" | "draft">; lang: Lang; Title?: ElementType; children?: ReactNode;
}) {
  const fields = fieldsOf(card, lang);
  const remembered = fields.find((f) => f.remembered);
  return (
    <div className="dm-card dm-card-lift">
      <Title className="readback">{card.text}</Title>
      {fields.length > 0 && (
        <dl className="dm-fields">
          {fields.map((f) => (
            <div key={f.label}>
              <dt className="label dm-2">{f.label}</dt>
              <dd className={f.remembered ? "body dm-strong dm-memory" : "body dm-strong"}>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {remembered && (
        <p className="dm-note">
          <ClockCounterClockwiseIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "asBefore", { amount: remembered.value })}
        </p>
      )}
      {card.draft.warnings.map((warning, i) => (
        <p key={i} className="dm-note">
          <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
          {warning.code === "late" ? t(lang, "lateLabel") : t(lang, "usually", { amount: rupees(warning.usualPaise) })}
        </p>
      ))}
      {children}
    </div>
  );
}
