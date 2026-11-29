// Renders docs/submission/deck/deck.html to docs/submission/deck/daymark-deck.pdf with the repo's Playwright Chromium.
// It fails if a web font didn't load, a slide overflows, or the page count differs from the slide count.
// Usage: node docs/submission/make-deck-pdf.mjs [slideA] [slideB]
// The optional slide numbers (1-based) are screenshotted into the system temp folder, to check the Devanagari shaping.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = createRequire(join(repo, "package.json"))("@playwright/test");

const html = join(repo, "docs/submission/deck/deck.html");
const pdf = join(repo, "docs/submission/deck/daymark-deck.pdf");
const shots = process.argv.slice(2).map(Number).filter(Boolean);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(pathToFileURL(html).href, { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.fonts.ready);

  // A system font shapes conjuncts too, so check that the web fonts themselves loaded.
  const faces = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', "")));
  for (const family of ["Anek Latin", "Anek Devanagari"]) {
    if (!faces.includes(family)) throw new Error(`${family} did not load (loaded: ${[...new Set(faces)].join(", ") || "none"})`);
  }

  // Any slide whose content spills past its box would push a page out of place.
  const spills = await page.evaluate(() =>
    [...document.querySelectorAll(".slide")].flatMap((s, i) =>
      [s, ...s.querySelectorAll(".grow, .slot, .step, td")].flatMap((el) =>
        el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1
          ? [`slide ${i + 1} ${el.className || el.tagName}: ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`] : [])));
  if (spills.length && !process.env.LOOSE) throw new Error(`overflow:\n${spills.join("\n")}`);
  if (spills.length) console.warn(`overflow:\n${spills.join("\n")}`);

  const slides = await page.locator(".slide").count();
  await page.pdf({ path: pdf, printBackground: true, landscape: true, preferCSSPageSize: true });
  const pages = (readFileSync(pdf, "latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
  console.log(`slides in HTML: ${slides}, pages in PDF: ${pages}`);
  if (pages !== slides) throw new Error("page count differs from slide count");

  for (const n of shots) {
    const out = join(tmpdir(), `deck-slide-${n}.png`);
    await page.locator(".slide").nth(n - 1).screenshot({ path: out });
    console.log(`screenshot: ${out}`);
  }
} finally {
  await browser.close();
}
