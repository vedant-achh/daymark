// A call to the ElevenLabs REST API, answering the parsed JSON, or null for an empty body. The key is read at call time
// and goes only into the request's header, never into an error. A non-2xx answer, or a 2xx one whose body isn't JSON,
// throws with the method, the path, the status and the start of the body.
export async function api(path: string, init?: RequestInit): Promise<unknown> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY isn't set");
  const method = init?.method ?? "GET";
  const headers = new Headers(init?.headers);
  headers.set("xi-api-key", key);
  const response = await fetch(`https://api.elevenlabs.io${path}`, { ...init, headers });
  const body = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} ${response.status} ${body.slice(0, 200)}`.trimEnd());
  if (body === "") return null;
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`${method} ${path} ${response.status} bad_json ${body.slice(0, 200)}`.trimEnd());
  }
}
