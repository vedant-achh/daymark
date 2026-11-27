import test from "node:test";
import assert from "node:assert/strict";
import { numberWords, parseRupees, rupees, spokenRupees } from "./money.ts";

test("parseRupees takes clean amounts", () => {
  assert.equal(parseRupees("₹1,500"), 150000);
  assert.equal(parseRupees("1500"), 150000);
  assert.equal(parseRupees("१५००"), 150000);
  assert.equal(parseRupees(" 362.50 "), 36250);
  assert.equal(parseRupees("362.5"), 36250);
  assert.equal(parseRupees(700), 70000);
});

test("parseRupees takes Indian and international grouping, ₹ with a space, other scripts", () => {
  assert.equal(parseRupees("1,25,000"), 12500000);
  assert.equal(parseRupees("125,000"), 12500000);
  assert.equal(parseRupees("₹ 700"), 70000);
  assert.equal(parseRupees("৭০০"), 70000);
  assert.equal(parseRupees("٧٠٠"), 70000);
  assert.equal(parseRupees(362.5), 36250);
  assert.equal(parseRupees(0.07), 7);
});

test("parseRupees refuses anything else", () => {
  for (const bad of ["15OO", "1.2.3", "-500", "362.505", "", "  ", "७०० रुपये", null, -5, 1.234, Number.NaN])
    assert.equal(parseRupees(bad), null, String(bad));
  for (const bad of [1e21, "1e3", "12,50,0", "1,2,3", "1,5000", "12,34,56,78", ",500", "500,", "₹", "362.", ".5", undefined, {}, "9007199254740993"])
    assert.equal(parseRupees(bad), null, String(bad));
});

test("rupees uses Indian grouping", () => {
  assert.equal(rupees(70000), "₹700");
  assert.equal(rupees(12500000), "₹1,25,000");
  assert.equal(rupees(36250), "₹362.50");
  assert.equal(rupees(0), "₹0");
  assert.equal(rupees(5), "₹0.05");
});

test("Hindi number words", () => {
  const cases: [number, string][] = [[0, "शून्य"], [1, "एक"], [11, "ग्यारह"], [19, "उन्नीस"], [29, "उनतीस"],
    [35, "पैंतीस"], [49, "उनचास"], [58, "अट्ठावन"], [69, "उनहत्तर"], [77, "सतहत्तर"], [89, "नवासी"],
    [99, "निन्यानवे"], [100, "एक सौ"], [105, "एक सौ पाँच"], [350, "तीन सौ पचास"], [1500, "एक हज़ार पाँच सौ"],
    [4200, "चार हज़ार दो सौ"], [100000, "एक लाख"], [1250000, "बारह लाख पचास हज़ार"],
    [6, "छह"], [23, "तेईस"], [28, "अट्ठाईस"], [38, "अड़तीस"], [500, "पाँच सौ"], [700, "सात सौ"],
    [10000000, "एक करोड़"], [1234567890, "एक सौ तेईस करोड़ पैंतालीस लाख सड़सठ हज़ार आठ सौ नब्बे"]];
  for (const [n, w] of cases) assert.equal(numberWords(n, "hi"), w, String(n));
  assert.equal(spokenRupees(36250, "hi"), "तीन सौ बासठ रुपये पचास पैसे");
  assert.equal(spokenRupees(70000, "en"), "seven hundred rupees");
});

test("every Hindi word is NFC", () => {
  for (let n = 0; n < 100; n++) assert.equal(numberWords(n, "hi"), numberWords(n, "hi").normalize("NFC"), String(n));
  for (const n of [1e3, 1e5, 1e7]) assert.equal(numberWords(n, "hi"), numberWords(n, "hi").normalize("NFC"), String(n));
});

test("English number words", () => {
  const cases: [number, string][] = [[0, "zero"], [1, "one"], [13, "thirteen"], [20, "twenty"], [25, "twenty-five"],
    [105, "one hundred five"], [700, "seven hundred"], [1500, "one thousand five hundred"],
    [125000, "one lakh twenty-five thousand"], [10000000, "one crore"]];
  for (const [n, w] of cases) assert.equal(numberWords(n, "en"), w, String(n));
  assert.equal(spokenRupees(12500000, "en"), "one lakh twenty-five thousand rupees");
  assert.equal(spokenRupees(36250, "en"), "three hundred sixty-two rupees fifty paise");
});

test("one is singular, zero paise is left out", () => {
  assert.equal(spokenRupees(100, "en"), "one rupee");
  assert.equal(spokenRupees(101, "en"), "one rupee one paisa");
  assert.equal(spokenRupees(1, "en"), "one paisa");
  assert.equal(spokenRupees(100, "hi"), "एक रुपया");
  assert.equal(spokenRupees(101, "hi"), "एक रुपया एक पैसा");
  assert.equal(spokenRupees(1, "hi"), "एक पैसा");
  assert.equal(spokenRupees(0, "hi"), "शून्य रुपये");
  assert.equal(spokenRupees(0, "en"), "zero rupees");
});

test("Tamil stays digits", () => {
  assert.equal(numberWords(1500, "ta"), "1500");
  assert.equal(spokenRupees(12500000, "ta"), rupees(12500000));
});
