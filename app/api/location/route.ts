import { getDb } from "@/lib/db/client";
import { STATES } from "@/lib/engine/setting";
import { isPlainObject } from "@/lib/engine/validate";
import { readJsonObject, sameOrigin } from "@/lib/http";
import { ownWorker } from "@/lib/session";

// "Fill from my location": the tap's coordinates, turned into a pincode, a district and a state by OpenStreetMap's
// Nominatim. The browser can't call it (connect-src is 'self'), and Nominatim wants a User-Agent, so it goes from here.
// The coordinates are rounded to two decimals (about 1 km) before they leave, and are never stored or logged: nothing
// below writes them anywhere, and the reply holds only the three answers the worker then checks and saves.
const NOMINATIM = "https://nominatim.openstreetmap.org/reverse";
const TIMEOUT_MS = 6000;
// Nominatim's ISO 3166-2 codes that the settings' state list spells another way.
const STATE_CODE: Record<string, string> = { DN: "DD", OR: "OD" };

const round = (n: number): string => (Math.round(n * 100) / 100).toFixed(2);

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ reason: "cross_site" }, { status: 403 });
  const body = await readJsonObject(request);
  const { lat, lon } = body ?? {};
  if (typeof lat !== "number" || typeof lon !== "number" || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }
  const worker = await ownWorker(await getDb());
  if (!worker) return Response.json({ reason: "no_session" }, { status: 401 });

  const url = `${NOMINATIM}?format=jsonv2&lat=${round(lat)}&lon=${round(lon)}&zoom=14&addressdetails=1&accept-language=${worker.lang}`;
  const response = await fetch(url, { headers: { "User-Agent": "Daymark/1.0" }, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" })
    .catch(() => null);
  if (!response?.ok) return Response.json({ reason: "failed" }, { status: 502 });
  const data: unknown = await response.json().catch(() => null);
  const address = isPlainObject(data) && isPlainObject(data.address) ? data.address : null;
  const text = (key: string): string | null => (typeof address?.[key] === "string" ? address[key].trim() : null);

  const pincode = (text("postcode") ?? "").replace(/\s/g, "");
  const iso = (text("ISO3166-2-lvl4") ?? "").replace(/^IN-/, "");
  const code = STATE_CODE[iso] ?? iso;
  const state = STATES.find((s) => s === code) ?? null;
  const district = (text("state_district") ?? text("county") ?? text("city") ?? "").slice(0, 60);
  if (!/^[1-9]\d{5}$/.test(pincode) && district === "" && state === null) return Response.json({ reason: "none" }, { status: 404 });
  return Response.json({ pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : null, district: district || null, state });
}
