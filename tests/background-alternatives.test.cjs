const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const read = (file) => readFileSync(resolve(__dirname, "..", file), "utf8");
const html = read("background-alternatives.html");
const css = read("css/background-alternatives.css");
const script = read("js/background-alternatives.js");
const options = [...html.matchAll(/<option value="([^"]+)"([^>]*)>/g)].map(([, value, attrs]) => ({
  value,
  dataset: {
    animated: attrs.includes("data-animated=\"true\"") ? "true" : undefined,
    description: attrs.match(/data-description="([^"]+)"/)[1],
  },
}));

function setup(reduce = false) {
  const body = { dataset: {} };
  const select = { selectedOptions: [options[1]], addEventListener(_, callback) { this.change = callback; } };
  const pause = { attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, addEventListener(_, callback) { this.click = callback; } };
  const description = {};
  const motion = { matches: reduce, addEventListener(_, callback) { this.change = callback; } };
  const elements = { "#background-choice": select, "#background-pause": pause, "#background-description": description };
  runInNewContext(script, { document: { body, querySelector(selector) { return elements[selector]; } }, matchMedia() { return motion; } });
  return { body, select, pause, description, motion };
}

test("Zes achtergronden in een losse kopie, zonder analytics of nieuwe renderbibliotheek", () => {
  assert.deepEqual(options.map((option) => option.value), ["dots", "glow", "contours", "perspective", "pixels", "bands"]);
  assert.equal(html.match(/<main[\s\S]*?<\/main>/)[0], read("index.html").match(/<main[\s\S]*?<\/main>/)[0]);
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /googletagmanager|gtag\(|three\.min|bg-rain|<canvas/);
  assert.doesNotMatch(read("index.html"), /background-alternatives\.(css|js)/);
  assert.doesNotMatch(script, /requestAnimationFrame|setInterval|setTimeout/);
  for (const option of options) assert.ok(css.includes(`[data-background="${option.value}"]`));
});

test("Elke keuze wisselt de achtergrond en beschrijving", () => {
  const demo = setup();
  assert.equal(demo.body.dataset.backgroundReady, "true");
  assert.equal(demo.select.disabled, false);
  for (const option of options) {
    demo.select.selectedOptions = [option];
    demo.select.change();
    assert.equal(demo.body.dataset.background, option.value);
    assert.equal(demo.description.textContent, option.dataset.description);
    assert.equal(demo.pause.disabled, option.dataset.animated !== "true");
  }
});

test("Pauzeren blijft behouden bij wisselen en hervatten werkt", () => {
  const demo = setup();
  demo.pause.click();
  assert.equal(demo.body.dataset.backgroundPaused, "true");
  assert.equal(demo.pause.attributes["aria-pressed"], "true");
  demo.select.selectedOptions = [options[5]];
  demo.select.change();
  assert.equal(demo.body.dataset.backgroundPaused, "true");
  assert.equal(demo.pause.textContent, "Beweging hervatten");
  demo.pause.click();
  assert.equal(demo.body.dataset.backgroundPaused, "false");
});

test("Minder beweging en ontbrekend JavaScript laten achtergronden stilstaan", () => {
  const demo = setup(true);
  assert.equal(demo.body.dataset.backgroundPaused, "true");
  assert.equal(demo.pause.disabled, true);
  assert.equal(demo.pause.textContent, "Minder beweging actief");
  demo.motion.matches = false;
  demo.motion.change();
  assert.equal(demo.body.dataset.backgroundPaused, "false");
  assert.equal(demo.pause.disabled, false);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /body:not\(\[data-background-ready="true"\]\)/);
  assert.match(css, /animation-play-state: paused/);
  assert.match(html, /<noscript>/);
});
