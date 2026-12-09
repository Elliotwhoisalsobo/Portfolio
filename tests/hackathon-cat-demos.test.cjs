const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const root = resolve(__dirname, "..");
const html = readFileSync(resolve(root, "hackathon-cat-demos.html"), "utf8");
const script = readFileSync(resolve(root, "js/hackathon-cat.js"), "utf8");

function setup(search = "?hackathon=rug", reduce = false) {
  const elements = [];
  const events = {};
  const frames = [];
  let top = 1000;
  let time = 0;
  const removed = [];
  const motion = { matches: reduce, addEventListener(_, callback) { this.change = callback; } };
  const list = { before() {}, querySelectorAll() { return [{ classList: { remove(name) { removed.push(name); } } }]; } };
  function createElement(tagName) {
    const element = {
      tagName, children: [], dataset: {}, values: {}, attributes: {},
      style: { setProperty(name, value) { element.values[name] = value; } },
      append(...children) { this.children.push(...children); },
      setAttribute(name, value) { this.attributes[name] = value; },
      getBoundingClientRect() { return { top, width: this.attributes.viewBox ? 168 : 720 }; },
    };
    elements.push(element);
    return element;
  }
  function tick() {
    assert.ok(frames.length, "Er moet een animatieframe klaarstaan.");
    time += 16;
    frames.shift()(time);
  }
  function settle() {
    let count = 0;
    while (frames.length && count++ < 100) tick();
    assert.equal(frames.length, 0, "De animatie moet na het uitlopen stoppen.");
  }
  runInNewContext(script, {
    URLSearchParams,
    location: { search },
    document: {
      body: {},
      fonts: { ready: { then() {} } },
      querySelector() { return { querySelector() { return list; } }; },
      createElement,
      createElementNS(_, tagName) { return createElement(tagName); },
    },
    innerHeight: 1000,
    performance: { now() { return time; } },
    matchMedia() { return motion; },
    addEventListener(name, callback) { events[name] = callback; },
    requestAnimationFrame(callback) { frames.push(callback); },
    ResizeObserver: class { observe() {} },
  });
  return { elements, list, removed, motion, events, frames, tick, settle, scroll(value) {
    top = value;
    events.scroll();
    tick();
  } };
}

test("Drie previews gebruiken de bestaande website en één bestaande lijst", () => {
  for (const variant of ["rug", "paper", "fold"]) {
    assert.ok(html.includes(`index.html?hackathon=${variant}#work`));
    const demo = setup(`?hackathon=${variant}`);
    assert.equal(demo.elements[0].className, `hackathon-cat ${variant}`);
    assert.equal(demo.elements[1].children[0], demo.list);
    assert.deepEqual(demo.removed, ["reveal"]);
  }
  assert.doesNotMatch(html, /<li>|type="range"/);
});

test("Zonder geldige previewparameter verandert de website niet", () => {
  for (const search of ["", "?hackathon=onbekend"]) assert.equal(setup(search).elements.length, 0);
});

test("Scrollen onthult de lijst vooruit en achteruit met begrensde voortgang", () => {
  const demo = setup();
  const scene = demo.elements[0];
  assert.equal(scene.dataset.progress, "0.000");
  demo.scroll(525);
  assert.ok(Number(scene.dataset.progress) > 0 && Number(scene.dataset.progress) < 0.5);
  demo.settle();
  assert.equal(scene.dataset.progress, "0.500");
  demo.scroll(100);
  demo.settle();
  assert.equal(scene.dataset.progress, "1.000");
  demo.scroll(525);
  demo.settle();
  assert.equal(scene.dataset.progress, "0.500");
  demo.scroll(1100);
  demo.settle();
  assert.equal(scene.dataset.progress, "0.000");
  demo.events.scroll();
  demo.events.resize();
  assert.equal(demo.frames.length, 1);
});

test("Vier poten hebben een gespreide stap; steunpoten glijden niet over het tapijt", () => {
  const demo = setup();
  const limbs = demo.elements.filter((element) => element.attributes.class?.split(" ").includes("walker-leg"));
  assert.equal(limbs.length, 4);
  const paws = demo.elements.filter((element) => element.attributes.class === "walker-paw");
  function pose(distance) {
    demo.scroll(850 - distance / 720 * 650);
    demo.settle();
    return paws.map((paw) => {
      const [, x, y] = paw.attributes.d.match(/^M([\d.e+-]+) ([\d.e+-]+)/);
      return { x: Number(x) + 4 + distance, y: Number(y) + 6 };
    });
  }
  const first = pose(200);
  const second = pose(202);
  assert.ok(Math.abs(first[2].y - 100) < 0.00001);
  assert.ok(Math.abs(second[2].y - 100) < 0.00001);
  assert.ok(Math.abs(first[2].x - second[2].x) < 0.00001);
  let lifted = false;
  for (let distance = 200; distance < 240; distance++) {
    const feet = pose(distance);
    assert.ok(feet.filter((foot) => Math.abs(foot.y - 100) < 0.00001).length >= 2);
    assert.ok(feet.every((foot) => foot.y >= 91 && foot.y <= 100));
    lifted ||= feet.some((foot) => foot.y < 99);
  }
  assert.ok(lifted);
  assert.ok(pose(720).every((foot) => foot.y === 100));
});

test("Kop, romp, ogen en staart worden zonder extern SVG bestand getekend", () => {
  const demo = setup();
  assert.ok(demo.elements.every((element) => element.tagName !== "use" && !element.attributes.href));
  for (const name of ["head", "body", "eyes", "tail"]) {
    const group = demo.elements.find((element) => element.attributes.class === `walker-${name}`);
    assert.ok(group, `Onderdeel ontbreekt: ${name}`);
    const paths = group.children.filter((element) => element.tagName === "path");
    assert.ok(paths.length > 0);
    assert.ok(paths.every((path) => path.attributes.d?.startsWith("M")));
  }
});

test("Minder beweging toont alle resultaten, ook na een gewijzigde voorkeur", () => {
  const demo = setup("?hackathon=paper", true);
  assert.equal(demo.elements[0].dataset.progress, "1.000");
  demo.motion.matches = false;
  demo.motion.change();
  demo.settle();
  assert.equal(demo.elements[0].dataset.progress, "0.000");
  demo.scroll(525);
  demo.motion.matches = true;
  demo.motion.change();
  demo.tick();
  assert.equal(demo.elements[0].dataset.progress, "1.000");
  assert.equal(demo.frames.length, 0);
});
