import test from "node:test";
import assert from "node:assert/strict";
import { spring, type SpringOptions } from "motion";
import { NUMBER_SPRING, numberText } from "./animated-number.ts";

// The values one change shows, sampled at 120 frames a second, from the spring useSpring builds: these options plus
// the rest thresholds it adds itself (motion-dom 14.14.0, value/utils/follow.mjs).
function frames(options: SpringOptions, from: number, to: number): number[] {
  const generator = spring({ keyframes: [from, to], velocity: 0, restDelta: 0.001, restSpeed: 0.01, ...options });
  const values: number[] = [];
  for (let t = 0, done = false; !done && t < 10_000; t += 1000 / 120) {
    const state = generator.next(t);
    values.push(state.value);
    done = state.done;
  }
  return values;
}

test("a number rolls to its new value and never passes it", () => {
  const rolled = frames(NUMBER_SPRING, 1_000_000, 1_070_050);
  assert.equal(Math.max(...rolled), 1_070_050);
  assert.equal(rolled.at(-1), 1_070_050);
  // motion's own default spring does pass it, so the check above can see an overshoot
  assert.ok(Math.max(...frames({}, 1_000_000, 1_070_050)) > 1_070_050);
});

test("money rolls through rupees() on every frame and settles on the record's text", () => {
  const texts = frames(NUMBER_SPRING, 1_000_000, 1_070_050).map(numberText("paise", "hi-IN"));
  assert.deepEqual(texts.filter((text) => !/^₹\d{1,2}(,\d\d)*,\d{3}(\.\d\d)?$/.test(text)), []);
  assert.equal(texts.at(-1), "₹10,700.50");
});

test("a count rolls in whole numbers, grouped the Indian way", () => {
  const count = numberText("count", "hi-IN");
  assert.equal(count(86.6), "87");
  assert.equal(count(123456), "1,23,456");
});
