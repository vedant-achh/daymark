import { cookies } from "next/headers";
import "@/lib/i18n/all"; // the file's header is written in the worker's language
import { getDb } from "@/lib/db/client";
import { todayIST } from "@/lib/engine/dates";
import { recordRows, toCsv } from "@/lib/engine/csv";
import { readRecord } from "@/lib/record/read";
import { currentWorker, sessionWorker, WORKER_COOKIE } from "@/lib/session";

// The record as a spreadsheet file. It is a read, so a GET. A valid cookie gets that worker's record, no cookie gets the
// shared demo's (which anyone can already see on Home), and a cookie that is present but fails its check gets a 401.
export async function GET(): Promise<Response> {
  const db = await getDb();
  const hasCookie = (await cookies()).get(WORKER_COOKIE.name) !== undefined;
  if (hasCookie && !(await sessionWorker(db))) return Response.json({ reason: "session" }, { status: 401 });
  const worker = await currentWorker(db);
  const view = await readRecord(db, worker.id);
  return new Response(toCsv(recordRows(view, worker.lang)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="daymark-${todayIST(new Date())}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
