const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");

const root = resolve(__dirname, "..");
const html = readFileSync(resolve(root, "slideshow-index.html"), "utf8");
const css = readFileSync(resolve(root, "css/slideshow.css"), "utf8");
const script = readFileSync(resolve(root, "js/slideshow.js"), "utf8");

test("De diavoorstelling is een afgeschermde alternatieve pagina", () => {
  assert.match(html, /<html lang="en" class="slideshow">/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /href="css\/slideshow\.css"/);
  assert.match(html, /src="js\/slideshow\.js"/);
  assert.doesNotMatch(html, /googletagmanager|gtag\(|dataLayer|G-SKZTM5ZJ2H/);
  assert.ok(existsSync(resolve(root, "index.html")));
});

test("Zes hoofdsecties werken als schermhoge dia's", () => {
  assert.equal([...html.matchAll(/<section id="/g)].length, 6);
  assert.match(css, /scroll-snap-type: y mandatory/);
  assert.match(css, /height: 100svh/);
  assert.match(css, /align-items: safe center/);
  assert.match(css, /scroll-snap-stop: always/);
  assert.match(css, /#work[\s\S]*?overflow-y: auto|main > section[\s\S]*?overflow-y: auto/);
});

test("Muis, toetsenbord en dianavigatie zijn aangesloten", () => {
  assert.match(script, /addEventListener\("wheel"/);
  assert.match(script, /if \(event\.ctrlKey\) return/);
  assert.match(script, /DOM_DELTA_LINE/);
  assert.match(script, /\{ passive: false \}/);
  assert.match(script, /addEventListener\("keydown"/);
  assert.match(script, /closest\("a, button, input, textarea, select/);
  assert.match(script, /slide\.scrollBy/);
  assert.match(script, /slide\.scrollTo/);
  assert.match(script, /`Dia \$\{index \+ 1\} van \$\{slides\.length\}`/);
  assert.match(script, /ArrowDown/);
  assert.match(script, /ArrowUp/);
  assert.match(script, /"Home"/);
  assert.match(script, /"End"/);
  assert.match(script, /aria-current/);
  assert.match(script, /prefers-reduced-motion/);
});
