const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");
const html = readFileSync(resolve(__dirname, "../project-details-alternatives.html"), "utf8");

function element() {
  return {
    children: [],
    innerHTML: "",
    className: "",
    append(child) { this.children.push(child); },
    querySelector(selector) {
      assert.equal(selector, ".demo-grid");
      this.grid ??= element();
      return this.grid;
    },
  };
}

test("Elk ontwerp bevat acht uitklapbare kaarten met de gevraagde paneelrichting", () => {
  const designs = Array.from({ length: 3 }, element);
  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, {
    document: {
      querySelectorAll(selector) { assert.equal(selector, ".design"); return designs; },
      createElement: element,
    },
  });
  for (const design of designs) {
    assert.equal(design.children.length, 2);
    const cards = design.children.flatMap((group) => group.grid.children);
    assert.equal(cards.length, 8);
    for (const [index, card] of cards.entries()) {
      const side = [0, 4].includes(index) ? "left" : [1, 5].includes(index) ? "right" : null;
      if (side) assert.ok(card.className.includes(`side-${side}`));
      else assert.ok(!card.className.includes(" side"));
      assert.match(card.innerHTML, /<details>\s*<summary>/);
      assert.match(card.innerHTML, /Voorbeeldinhoud: afwegingen nog invullen/);
      assert.match(card.innerHTML, /aria-hidden="true"/);
      assert.doesNotMatch(card.innerHTML, /undefined/);
    }
  }
});

test("De proefpagina blijft losstaand en beperkt beweging tot de gebruikersvoorkeur", () => {
  assert.match(html, /<html lang="nl">/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, /@media \(min-width: 1380px\)/);
  assert.match(html, /@media \(max-width: 600px\)/);
  assert.match(html, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*details\[open\]/);
  assert.doesNotMatch(html, /src="js\/(main|bg-rain)\.js"/);
});
