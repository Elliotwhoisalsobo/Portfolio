const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const root = resolve(__dirname, "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");

test("De regen is verwijderd uit de hoofdpagina", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /bg-rain|three\.min\.js|unpkg\.com\/three/);
  assert.match(html, /id="bg-app"/);
  const css = read("css/style.css");
  assert.match(css, /background-image:/);
  assert.doesNotMatch(css, /#bg-app canvas/);
});

test("De katanimaties blijven geactiveerd in de hoofdpagina", () => {
  const html = read("index.html");
  assert.match(html, /src="js\/kat-footer\.js" defer/);
  assert.match(html, /src="js\/hackathon-cat\.js" defer/);
});

test("De contactpuls speelt alleen zonder prefers-reduced-motion", () => {
  const css = read("css/style.css");
  const guard = css.match(
    /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.contact-title\.pulse-actief/
  );
  assert.ok(guard, "pulse-actief moet binnen de no-preference media query staan");
});

test("Animaties gebruiken gedeelde easing-tokens in plaats van standaard ease", () => {
  const css = read("css/style.css");
  assert.match(css, /--ease-out-smooth: cubic-bezier\(0\.16, 1, 0\.3, 1\)/);
  assert.match(css, /--ease-spring: cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/);
  // .reveal en de kaart-hover gebruiken de tokens
  assert.match(css, /transition: opacity [\d.]+s var\(--ease-out-smooth\)/);
  assert.match(css, /transform [\d.]+s var\(--ease-spring\)/);
  // geen kale ease meer in transitie-regels
  const na = css.match(/transition:[^;]*;/g) ?? [];
  for (const regel of na) assert.doesNotMatch(regel, / ease[,; ]/);
});
