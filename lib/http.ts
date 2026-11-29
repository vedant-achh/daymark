import { isPlainObject } from "./engine/validate.ts";

const MAX_BODY_BYTES = 32 * 1024;

// False for a request another site sent: an Origin whose host isn't this request's Host, an Origin that isn't a URL
// (a sandboxed frame sends "null"), a fetch the browser marks cross-site, or no Origin at all. A browser always sends an
// Origin on a POST, so a missing one is a script. A route that changes state answers 403 { reason: "cross_site" } when
// this is false.
export function sameOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  if (!URL.canParse(origin)) return false;
  return new URL(origin).host === request.headers.get("host")?.toLowerCase();
}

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
