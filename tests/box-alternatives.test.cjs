const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");

const root = resolve(__dirname, "..");
const html = readFileSync(resolve(root, "box-alternatives.html"), "utf8");

test("Zes doosontwerpen hebben ieder een toegankelijke illustratie", () => {
  assert.match(html, /<html lang="nl">/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.equal([...html.matchAll(/<article\b/g)].length, 6);
  const scenes = [...html.matchAll(/<svg[^>]*role="img"[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)];
  assert.equal(scenes.length, 6);
  for (const [, titleId, scene] of scenes) {
    assert.ok(scene.includes(`<title id="${titleId}">`));
    assert.ok(scene.includes("<use href=\"#cat\"/>"));
    assert.ok(scene.includes("<use href=\"#paws\"/>"));
  }
  assert.equal([...html.matchAll(/viewBox="0 0 400 340"/g)].length, 6);
});

test("De statische vergelijking heeft geen scripts of ontbrekende verwijzingen", () => {
  assert.doesNotMatch(html, /<script\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g)) {
    assert.ok(ids.includes(id), `Ontbrekende SVG verwijzing: ${id}`);
  }
  assert.ok(existsSync(resolve(root, "index.html")));
  assert.match(html, /@media \(max-width: 700px\)/);
  assert.match(html, /grid-template-columns: 1fr/);
});
