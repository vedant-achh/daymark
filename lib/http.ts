import { isPlainObject } from "./engine/validate.ts";

// A POST body as a plain object, or null when it isn't a JSON object labelled application/json. A page on another
// site can post JSON with no preflight only by labelling it text/plain, so the label check keeps other sites out.
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return null;
  const body: unknown = await request.json().catch(() => undefined);
  return isPlainObject(body) ? body : null;
}
