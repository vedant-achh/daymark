import test from "node:test";
import assert from "node:assert/strict";
import { spring, type SpringOptions } from "motion";
import { NUMBER_SPRING, numberText, towards } from "./animated-number.ts";
import { rupees } from "./engine/money.ts";

// The values one change shows, sampled at 120 frames a second, from the spring useSpring builds: these options plus
// the rest thresholds it adds itself (motion-dom 14.14.0, value/utils/follow.mjs). A spring already moving when the
// value changes starts with that velocity, in units a second.
function frames(options: SpringOptions, from: number, to: number, velocity = 0): number[] {
  const generator = spring({ keyframes: [from, to], velocity, restDelta: 0.001, restSpeed: 0.01, ...options });
  const values: number[] = [];
  for (let t = 0, done = false; !done && t < 10_000; t += 1000 / 120) {
    const state = generator.next(t);
    values.push(state.value);
    done = state.done;
  }
  return values;
}

const money = numberText("paise", "hi-IN");

test("a number rolls to its new value and never passes it", () => {
  const rolled = frames(NUMBER_SPRING, 1_000_000, 1_070_050);
  assert.equal(Math.max(...rolled), 1_070_050);
  assert.equal(rolled.at(-1), 1_070_050);
  // motion's own default spring does pass it, so the check above can see an overshoot
  assert.ok(Math.max(...frames({}, 1_000_000, 1_070_050)) > 1_070_050);
});

test("money rolls through rupees() on every frame and settles on the record's text", () => {
  const texts = frames(NUMBER_SPRING, 1_000_000, 1_070_050).map(money);
  assert.deepEqual(texts.filter((text) => !/^₹\d{1,2}(,\d\d)*,\d{3}(\.\d\d)?$/.test(text)), []);
  assert.equal(texts.at(-1), "₹10,700.50");
});

test("a count rolls in whole numbers, grouped the Indian way", () => {
  const count = numberText("count", "hi-IN");
  assert.equal(count(86.6), "87");
  assert.equal(count(123456), "1,23,456");
});

test("a frame prints between the number on screen and the target", () => {
  assert.equal(money(towards(300000, 400000, 412345)), rupees(400000));
  assert.equal(money(towards(300000, 200000, 310000)), rupees(300000));
  assert.equal(money(towards(300000, 200000, 190000)), rupees(200000));
  assert.equal(money(towards(300000, 200000, 200000)), rupees(200000));
});

// The roll from 300000 to 400000 is 50 ms in, its seventh frame, when the value changes again. The spring keeps its
// velocity, so it runs past a near target, and it first moves away from a target behind it.
test("a value that changes mid-roll never shows a number past its target, or one moving away from it", () => {
  const first = frames(NUMBER_SPRING, 300000, 400000);
  const shown = first.slice(0, 7).reduce((on, frame) => towards(on, 400000, frame), 300000);
  const velocity = (first[6]! - first[5]!) * 120; // indexes 5 and 6 exist: the roll lasts well over 7 frames
  for (const target of [340000, 200000]) {
    const raw = frames(NUMBER_SPRING, shown, target, velocity);
    const toward = Math.sign(target - shown);
    // the spring itself leaves the range, so the checks below can see it
    assert.ok(raw.some((frame) => toward * (frame - target) > 0 || toward * (frame - shown) < 0));
    let on = shown;
    for (const frame of raw) {
      const next = towards(on, target, frame);
      assert.ok(toward * (next - on) >= 0 && toward * (next - target) <= 0, `a frame at ${frame} showed ${next} after ${on}`);
      on = next;
    }
    assert.equal(money(on), rupees(target));
  }
});
