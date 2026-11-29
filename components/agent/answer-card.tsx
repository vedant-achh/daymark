import type { AnswerCard as Card } from "@/lib/agent/answers";

// Task 6's stub: Task 9 draws the answer cards. Until then the card's caption (its `say`) shows and the card itself
// is blank.
export function AnswerCard({ card }: { card: Card }) {
  void card;
  return null;
}

