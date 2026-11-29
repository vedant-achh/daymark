// Reads text aloud with the browser's own voice, cancelling anything it was saying. onFail runs when the voice fails,
// and onEnd when the words have been said. onBoundary gets the character index of each word as it starts; some voices
// never fire it.
export function speak(text: string, bcp47: string, onFail: () => void, onEnd?: () => void, onBoundary?: (charIndex: number) => void): void {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = bcp47;
  // A cancel, from new words or the sheet closing, isn't a failure.
  utterance.onerror = (event) => {
    if (event.error !== "canceled" && event.error !== "interrupted") onFail();
  };
  if (onEnd) utterance.onend = onEnd;
  if (onBoundary) utterance.onboundary = (event) => { if (event.name !== "sentence") onBoundary(event.charIndex); };
  speechSynthesis.speak(utterance);
}
