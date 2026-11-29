// A calendar file (RFC 5545) built in the browser, with no server. Two shapes: a weekly reminder on one weekday at an hour,
// and an all day reminder on one date. Times are floating (no zone), so the phone's own clock decides when they ring.

const CRLF = "\r\n";
const escapeText = (text: string) => text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

// Lines longer than 75 bytes are cut, each continuation starting with a space. Cut between characters, never inside one.
function fold(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  out.push(current);
  return out.join(`${CRLF} `);
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const pad = (n: number) => String(n).padStart(2, "0");

type Event = { uid: string; summary: string; description: string; start: string; allDay: boolean; rrule?: string; alarmBefore?: string };

function calendar(event: Event, now: Date): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daymark//Reminder//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${event.uid}@daymark`, `DTSTAMP:${stamp(now)}`,
    event.allDay ? `DTSTART;VALUE=DATE:${event.start}` : `DTSTART:${event.start}`,
    ...(event.rrule ? [`RRULE:${event.rrule}`] : []),
    `SUMMARY:${escapeText(event.summary)}`, `DESCRIPTION:${escapeText(event.description)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(event.summary)}`, `TRIGGER:${event.alarmBefore ?? "PT0S"}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(fold).join(CRLF) + CRLF;
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

// Every Sunday at 7 pm, starting on the coming Sunday (today's, if it is Sunday and not yet 7 pm).
export function weeklyReminder(text: { summary: string; description: string }, now: Date): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 0, 0);
  if (start.getDay() !== 0 || start.getTime() <= now.getTime()) start.setDate(start.getDate() + ((7 - start.getDay()) % 7 || 7));
  const local = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}T${pad(start.getHours())}0000`;
  return calendar({ uid: `weekly-${local}`, ...text, start: local, allDay: false, rrule: `FREQ=WEEKLY;BYDAY=${WEEKDAYS[start.getDay()]}` }, now);
}

// All day on `date` (YYYY-MM-DD), with a nudge a week before.
export function dateReminder(text: { summary: string; description: string }, date: string, now: Date): string {
  const day = date.replaceAll("-", "");
  return calendar({ uid: `date-${day}`, ...text, start: day, allDay: true, alarmBefore: "-P7D" }, now);
}

// Hands the file to the browser as a download.
export function downloadIcs(name: string, body: string): void {
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
