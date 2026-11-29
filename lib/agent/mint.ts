// The conversation id of a freshly minted session. The mint response's own field first, then the one a signed URL
// carries as a query parameter, then one the server issues (16 random bytes as base64url), so the server always has an id
// to store at mint and provenance never depends on ElevenLabs sending one.
export function conversationIdOf(response: Record<string, unknown>, issue: () => string): string {
  const field = response.conversation_id;
  if (typeof field === "string" && field !== "") return field;
  const url = response.signed_url;
  if (typeof url === "string" && URL.canParse(url)) {
    const fromUrl = new URL(url).searchParams.get("conversation_id");
    if (fromUrl) return fromUrl;
  }
  return issue();
}
