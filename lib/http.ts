import { isPlainObject } from "./engine/validate.ts";

const MAX_BODY_BYTES = 32 * 1024;

// A POST body as a plain object, or null when it isn't a JSON object labelled application/json. A page on another
// site can post JSON with no preflight only by labelling it text/plain, so the label check keeps other sites out.
// Reading stops past 32 KB, which is far more than any card's input, so a larger body is null as well.
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (mediaType !== "application/json" || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(read.value, { stream: true });
  }
  text += decoder.decode();
  try {
    const body: unknown = JSON.parse(text);
    return isPlainObject(body) ? body : null;
  } catch {
    return null;
  }
}
