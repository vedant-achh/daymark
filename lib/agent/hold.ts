// Keeps a screen change back while an answer card is on show, so the card stays in view while its `say` is read. A path
// asked for after a card was shown in the same agent turn waits, and only the last one is kept. The turn's end lets it go
// and clears the hold for the next turn. With no card shown, a path goes at once.
export type NavigationHold = { answerShown(): void; navigate(path: string): void; turnEnded(): void };

export function navigationHold(go: (path: string) => void): NavigationHold {
  let shown = false;
  let held: string | null = null;
  return {
    answerShown() {
      shown = true;
    },
    navigate(path) {
      if (shown) held = path;
      else go(path);
    },
    turnEnded() {
      const path = held;
      shown = false;
      held = null;
      if (path !== null) go(path);
    },
  };
}
