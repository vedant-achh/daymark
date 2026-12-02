import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ClockCounterClockwise";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { ElementType, ReactNode } from "react";
import { dateLabel } from "@/lib/engine/dates";
import { rupees } from "@/lib/engine/money";
import type { Employer, Lang } from "@/lib/engine/types";
import { datesOf, NEW_EMPLOYER } from "@/lib/engine/validate";
import { dayPart, screenLang, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";

type Field = { label: string; value: string; remembered: boolean };
// One item of the card: the employer it is for, and what it saves.
type Group = { name: string; fields: Field[] };

// What a card saves, one group for each of its items: the day, or the days of a range, and the work or the money. A
// removal has no fields; its sentence says what goes.
function groupsOf(card: Pick<Card, "draft">, lang: Lang, employers: Pick<Employer, "id" | "name">[]): Group[] {
  const { draft } = card;
  // In the screen's language, as the log has it.
  const day = (date: string) => dateLabel(date, screenLang(lang));
  let at = 0;
  return draft.input.items.flatMap((item, i): Group[] => {
    // A base item has one body for each of its dates, as validate expanded them. A fix or a removal has one.
    const span = item.kind === "fix" || item.kind === "removal" ? 1 : datesOf(item).length;
    const bodies = draft.bodies.slice(at, at + span).flatMap((body) => (body.kind === "removal" ? [] : [body.kind === "fix" ? body.body : body]));
    at += span;
    const [first] = bodies;
    const last = bodies.at(-1);
    if (!first || !last) return [];
    const date = first.date === last.date ? day(first.date) : t(lang, "dateRange", { from: day(first.date), to: day(last.date) });
    const field = (label: string, value: string, remembered = false): Field => ({ label, value, remembered });
    const fields = [field(t(lang, "date"), date)];
    if (first.kind === "work") {
      const part = first.hours === undefined ? dayPart(lang, first) : t(lang, "hoursValue", { count: first.hours });
      const remembered = draft.remembered.some((r) => r.item === i && r.field === "rate");
      fields.push(field(t(lang, "howMuch"), part), field(t(lang, "rateLabel"), rupees(first.ratePaise), remembered));
    } else if (first.kind === "platform_day") {
      if (first.earnedPaise !== undefined) fields.push(field(t(lang, "earnedLabel"), rupees(first.earnedPaise)));
    } else {
      fields.push(field(t(lang, `kind_${first.kind}`), rupees(first.amountPaise)));
    }
    const name = first.employerId === NEW_EMPLOYER ? draft.newEmployer?.name : employers.find((e) => e.id === first.employerId)?.name;
    return [{ name: name ?? "", fields }];
  });
}

const FieldList = ({ fields }: { fields: Field[] }) => (
  <dl className="dm-fields">
    {fields.map((f) => (
      <div key={f.label}>
        <dt className="label dm-2">{f.label}</dt>
        <dd className={f.remembered ? "body dm-strong dm-memory" : "body dm-strong"}>{f.value}</dd>
      </div>
    ))}
  </dl>
);

// A card's sentence and what it saves, with a dashed underline on anything filled from memory. A card of several items
// shows a group of fields for each, headed with its employer's name. The caller picks the sentence's element, so a
// sheet can make the sentence its name, and puts the card's buttons in as children.
export function ReadbackCard({ card, lang, employers, Title = "p", children }: {
  card: Pick<Card, "text" | "draft" | "lang">; lang: Lang; employers: Pick<Employer, "id" | "name">[];
  Title?: ElementType; children?: ReactNode;
}) {
  const groups = groupsOf(card, lang, employers);
  const remembered = groups.flatMap((g) => g.fields).find((f) => f.remembered);
  return (
    <div className="dm-card dm-card-lift">
      <Title className="readback" lang={card.lang}>{card.text}</Title>
      {groups.length === 1 && groups[0] && <FieldList fields={groups[0].fields} />}
      {groups.length > 1 && groups.map((group, i) => (
        <div key={i} role="group" aria-label={group.name} className="dm-stack">
          <p className="label dm-strong">{group.name}</p>
          <FieldList fields={group.fields} />
        </div>
      ))}
      {remembered && (
        <p className="dm-note">
          <ClockCounterClockwiseIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "asBefore", { amount: remembered.value })}
        </p>
      )}
      {card.draft.warnings.map((warning, i) => (
        <p key={i} className="dm-note">
          <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
          {warning.code === "late" ? t(lang, "lateLabel") : warning.code === "repeat" ? t(lang, "pmRepeat")
            : t(lang, "usually", { amount: rupees(warning.usualPaise) })}
        </p>
      ))}
      {children}
    </div>
  );
}
