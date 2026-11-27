import test from "node:test";
import assert from "node:assert/strict";
import { asciiDigits, canonical, digitsIn, normalize } from "./text.ts";
import { sha256Hex } from "./hash.ts";

test("normalize", () => {
  assert.equal(normalize("  हाँ जी, लिख दो।  "), "हाँ जी लिख दो");
  assert.equal(normalize("Haan JI!!"), "haan ji");
  assert.equal(normalize("७००"), "700");
  assert.equal(normalize("शर्मा".normalize("NFD")), "शर्मा");
});

test("every Indic decimal digit becomes 0 to 9", () => {
  const zeros = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x1c50, 0xabf0, 0x660, 0x6f0];
  for (const z of zeros)
    assert.equal(normalize(Array.from({ length: 10 }, (_, i) => String.fromCodePoint(z + i)).join("")), "0123456789", z.toString(16));
  assert.equal(asciiDigits("₹१,५००"), "₹1,500");
});

test("normalize keeps the zero-width joiners that spell some words", () => {
  assert.equal(normalize("ക്‍"), "ക്‍");
});

test("digitsIn reads any Indian digits and commas", () => {
  assert.deepEqual(digitsIn("हाँ, ७०० था और 1,500 भी"), [700, 1500]);
  assert.deepEqual(digitsIn("हाँ जी"), []);
  assert.deepEqual(digitsIn("१,५०० और ٧٠٠"), [1500, 700]);
});

test("canonical sorts keys and normalises strings", () => {
  assert.equal(canonical({ b: 1, a: { d: "शर्मा".normalize("NFD"), c: null } }), '{"a":{"c":null,"d":"शर्मा"},"b":1}');
  assert.equal(canonical({ a: 1, b: undefined }), '{"a":1}');
  assert.equal(sha256Hex(canonical({ n: "शर्मा".normalize("NFD") })), sha256Hex(canonical({ n: "शर्मा" })));
});

test("canonical handles arrays and scalars like JSON", () => {
  assert.equal(canonical([1, undefined, "x", { z: true, y: [] }]), '[1,null,"x",{"y":[],"z":true}]');
  assert.equal(canonical(null), "null");
  assert.equal(canonical({ t: "2026-11-27T10:00:00.000Z" }), '{"t":"2026-11-27T10:00:00.000Z"}');
});

test("sha256Hex", () => {
  assert.equal(sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
