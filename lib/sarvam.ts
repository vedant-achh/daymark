// A call to the Sarvam REST API, shared by the routes that use it (speak, transcribe). The key is read at call time from
// SARVAM_API_KEY and never leaves the server. With no key a route skips Sarvam without a word.
const BASE = "https://api.sarvam.ai";

export const sarvamConfigured = (): boolean => Boolean(process.env.SARVAM_API_KEY);

// The Response as Sarvam sent it, so a route reads JSON or bytes as its call needs. It throws when the key is missing or the
// call times out (10 seconds unless the caller says otherwise). A body that is FormData sets its own content type.
export function sarvamFetch(path: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<Response> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("sarvam: key_not_set");
  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", key);
  return fetch(`${BASE}${path}`, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(timeoutMs) });
}

// What a route says for a Sarvam status number, with no body and so nothing from the request (S11).
export function sarvamReason(status: number): "rate_limited" | "key_rejected" | "provider_error" {
  if (status === 429) return "rate_limited";
  return status === 401 || status === 403 ? "key_rejected" : "provider_error";
}
