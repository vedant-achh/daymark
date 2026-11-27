import { connection } from "next/server";
import { getDb } from "@/lib/db/client";
import { getWorker } from "@/lib/record/read";

export default async function Page() {
  await connection();
  const worker = await getWorker(await getDb(), "ramesh");
  if (!worker) throw new Error("demo worker ramesh is missing");
  return (
    <main>
      <h1>नमस्ते, {worker.name.split(" ")[0]}</h1>
    </main>
  );
}
