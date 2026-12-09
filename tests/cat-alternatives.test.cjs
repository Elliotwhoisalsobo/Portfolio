const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const root = resolve(__dirname, "..");
const html = readFileSync(resolve(root, "cat-alternatives.html"), "utf8");
const sources = [...html.matchAll(/class="cat-mascot" src="([^"]+)"/g)].map((match) => match[1]);

test("Drie zelfstandige SVG's behouden hun verhouding en ondersteunen stilstand", () => {
  assert.equal(new Set(sources).size, 3);
  for (const source of sources) {
    const svg = readFileSync(resolve(root, source), "utf8");
    assert.match(svg, /width="240" height="200" viewBox="0 0 240 200"/);
    assert.match(svg, /id="stil"/);
    assert.match(svg, /:root:target \*\s*\{ animation: none !important;/);
    assert.match(svg, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(svg, /@keyframes/);
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|preserveAspectRatio="none"/);
    assert.deepEqual([...new Set(svg.match(/#[\da-f]{6}\b/gi))].sort(), ["#141414", "#f4f4f4"]);
  }
});

test("Pauzeren en hervatten wisselen de afbeelding en de knopstatus", () => {
  const cats = sources.map((src) => ({ src }));
  let click;
  const button = {
    pressed: "false",
    getAttribute() { return this.pressed; },
    setAttribute(name, value) { assert.equal(name, "aria-pressed"); this.pressed = value; },
    addEventListener(name, callback) { assert.equal(name, "click"); click = callback; },
  };
  const document = {
    querySelector: () => button,
    querySelectorAll: () => cats,
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document });
  for (let cycle = 0; cycle < 2; cycle++) {
    click();
    assert.equal(button.pressed, "true");
    assert.equal(button.textContent, "Animaties hervatten");
    assert.deepEqual(cats.map((cat) => cat.src), sources.map((src) => `${src}#stil`));
    click();
    assert.equal(button.pressed, "false");
    assert.equal(button.textContent, "Animaties pauzeren");
    assert.deepEqual(cats.map((cat) => cat.src), sources);
  }
});
