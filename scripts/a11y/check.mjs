// Accessibility check for the website: axe-core on every page in docs/, at 1280 and 360 px (#37).
//
//   npm ci --prefix scripts/a11y && node scripts/a11y/check.mjs    # exit 1 on any violation
//
// Rules: WCAG 2.0 and 2.1, levels A and AA. It drives an installed Chrome (set CHROME_PATH if it
// is somewhere else) and downloads no browser. Pages open from disk, and every web request is
// blocked, so this never reaches MTA. "Needs review" is what axe could not decide: a person looks.

import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const DOCS = fileURLToPath(new URL("../../docs/", import.meta.url));
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const CHROME = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("no Chrome found: set CHROME_PATH");

const pages = readdirSync(DOCS).filter((f) => f.endsWith(".html"));
if (pages.length === 0) throw new Error(`no pages found in ${DOCS}`);

const browser = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
let violations = 0;
try {
  for (const file of pages) {
    for (const width of [1280, 360]) {
      const page = await browser.newPage();
      await page.setViewport({ width, height: 900 });
      await page.setRequestInterception(true);
      page.on("request", (r) => (/^(file|data):/.test(r.url()) ? r.continue() : r.abort()));
      await page.goto(pathToFileURL(DOCS + file).href);
      // Show what a reader can open: folded sections, and the demo answers that appear on scroll.
      await page.addStyleTag({ content: ".out.hide{display:block!important}" });
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      await page.addScriptTag({ path: AXE });
      const result = await page.evaluate(
        (tags) => window.axe.run(document, { runOnly: { type: "tag", values: tags } }),
        TAGS
      );
      for (const [kind, rules] of [["FAIL", result.violations], ["needs review", result.incomplete]]) {
        for (const rule of rules) {
          console.log(`${file} at ${width}px, ${kind}: ${rule.id}, ${rule.help}`);
          for (const n of rule.nodes) console.log(`    ${n.target.join(" ")}`);
        }
      }
      violations += result.violations.reduce((sum, rule) => sum + rule.nodes.length, 0);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`${pages.length} pages at 2 widths: ${violations} violation(s)`);
process.exitCode = violations ? 1 : 0;
