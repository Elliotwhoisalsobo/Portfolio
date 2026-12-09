const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const html = readFileSync(resolve(__dirname, "../project-grid-mockup.html"), "utf8");

function classList(initial) {
  const values = new Set(initial);
  return {
    contains(value) { return values.has(value); },
    toggle(value, force) {
      if (force) values.add(value);
      else values.delete(value);
    },
  };
}

test("de mockup bevat beide projectgroepen en acht uitklapbare kaarten", () => {
  assert.match(html, /<html lang="nl">/);
  assert.match(html, /<h1 class="sr-only">Uitklapbare projectkaarten<\/h1>/);
  assert.equal((html.match(/class="project-card"/g) || []).length, 8);
  assert.equal((html.match(/class="expand-button"/g) || []).length, 8);
  assert.equal((html.match(/class="detail-panel"/g) || []).length, 8);
  assert.equal((html.match(/<div class="project-stack[^"]*is-open">/g) || []).length, 8);
  assert.equal((html.match(/aria-expanded="true"/g) || []).length, 8);
  assert.equal((html.match(/aria-hidden="false"/g) || []).length, 8);
  assert.equal((html.match(/<div class="project-stack side side-left is-open">[\s\S]*?<button class="expand-button"[\s\S]*?<i class="ph ph-caret-left"/g) || []).length, 2);
  assert.equal((html.match(/<div class="project-stack side side-right is-open">[\s\S]*?<button class="expand-button"[\s\S]*?<i class="ph ph-caret-right"/g) || []).length, 2);
  assert.equal((html.match(/<div class="project-stack below is-open">[\s\S]*?<button class="expand-button"[\s\S]*?<i class="ph ph-caret-down"/g) || []).length, 4);

  const panelIds = [...html.matchAll(/class="detail-panel" id="([^"]+)"/g)].map((match) => match[1]).sort();
  const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]).sort();
  assert.deepEqual(controls, panelIds);

  assert.match(html, /<i class="ph ph-globe"/);
  assert.match(html, /<i class="ph ph-lock-simple"/);
});

test("het responsieve breekpunt zet zijpanelen volledig om naar onderpanelen", () => {
  assert.match(html, /@media \(max-width: 96rem\)/);
  assert.match(html, /\.side \.detail-panel\s*\{[\s\S]*?position: relative;[\s\S]*?min-height: 0;[\s\S]*?max-height: 0;[\s\S]*?grid-template-rows: none;/);
  assert.match(html, /\.side \.detail-section \{ padding-inline: 1rem; \}/);
  assert.match(html, /\.side-left \.expand-button i \{ transform: rotate\(90deg\); \}/);
  assert.match(html, /\.side-right \.expand-button i \{ transform: rotate\(-90deg\); \}/);
  assert.match(html, /\.side-left\.is-open \.expand-button i \{ transform: rotate\(-90deg\); \}/);
  assert.match(html, /\.side-right\.is-open \.expand-button i \{ transform: rotate\(90deg\); \}/);
});

test("een uitklapknop houdt klasse en aria-attributen gelijk", () => {
  const panelAttributes = { "aria-hidden": "false" };
  const panel = {
    setAttribute(name, value) { panelAttributes[name] = value; },
  };
  const stack = {
    classList: classList(["is-open"]),
    querySelector(selector) {
      assert.equal(selector, "h3");
      return { textContent: "LexVind" };
    },
  };
  const buttonAttributes = {
    "aria-expanded": "true",
    "aria-controls": "detail-lexvind",
    "aria-label": "Details van LexVind sluiten",
  };
  let click;
  const button = {
    addEventListener(event, listener) {
      assert.equal(event, "click");
      click = listener;
    },
    closest(selector) {
      assert.equal(selector, ".project-stack");
      return stack;
    },
    getAttribute(name) { return buttonAttributes[name]; },
    setAttribute(name, value) { buttonAttributes[name] = value; },
  };

  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, {
    document: {
      querySelectorAll(selector) {
        assert.equal(selector, ".expand-button");
        return [button];
      },
      getElementById(id) {
        assert.equal(id, "detail-lexvind");
        return panel;
      },
    },
  });

  click();
  assert.equal(stack.classList.contains("is-open"), false);
  assert.equal(buttonAttributes["aria-expanded"], "false");
  assert.equal(buttonAttributes["aria-label"], "Details van LexVind openen");
  assert.equal(panelAttributes["aria-hidden"], "true");

  click();
  assert.equal(stack.classList.contains("is-open"), true);
  assert.equal(buttonAttributes["aria-expanded"], "true");
  assert.equal(buttonAttributes["aria-label"], "Details van LexVind sluiten");
  assert.equal(panelAttributes["aria-hidden"], "false");
});
