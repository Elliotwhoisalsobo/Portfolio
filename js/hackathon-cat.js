"use strict";

(() => {
  const variant = new URLSearchParams(location.search).get("hackathon");
  if (!["rug", "paper", "fold"].includes(variant)) return;
  const section = document.querySelector("#hackathons");
  const list = section?.querySelector(".award-list");
  if (!list) return;

  const scene = document.createElement("div");
  scene.className = `hackathon-cat ${variant}`;
  const track = document.createElement("div");
  track.className = "hackathon-track";
  list.before(scene);
  scene.append(track);
  track.append(list);
  // De tapijtrand onthult de lijst; de bestaande fade zou de tekst dubbel verbergen.
  list.querySelectorAll(".reveal").forEach((item) => item.classList.remove("reveal"));
  const runner = document.createElement("div");
  runner.className = "hackathon-runner";
  runner.setAttribute("aria-hidden", "true");
  const roller = document.createElement("div");
  roller.className = "hackathon-roller";
  const svgNS = "http://www.w3.org/2000/svg";
  const cat = document.createElementNS(svgNS, "svg");
  cat.setAttribute("viewBox", "0 0 168 104");
  cat.setAttribute("class", "hackathon-walker");
  cat.setAttribute("focusable", "false");
  // Directe paden voorkomen dat een geblokkeerd extern SVG alleen de poten overlaat.
  const shapes = {
    tail: [{ d: "M43 58H29V50H21V25H13V17H5V25H10", fill: "none", "stroke-width": 6 }],
    body: [{ d: "M38 52H48V47H95L109 43H119V66H109V75H56L38 71H32V59Z" }],
    head: [
      { d: "M104 55V33H108V14H115V22H120V17H125V29H136V36H144V42H153V50H148V58H133V65H111V59Z" },
      { d: "M111 22h4v10h-4ZM149 43h6v5h-6Z", fill: "#b3a0ea", stroke: "none" },
      { d: "M139 50L162 46M139 54H164M139 58L160 62", fill: "none", "stroke-width": 2 },
    ],
    eyes: [{ d: "M132 37h5v7h-5Z", fill: "#f0f2f5" }],
  };
  function part(id, parent = cat) {
    const group = document.createElementNS(svgNS, "g");
    group.setAttribute("class", `walker-${id}`);
    for (const attributes of shapes[id]) {
      const shape = document.createElementNS(svgNS, "path");
      for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, String(value));
      group.append(shape);
    }
    parent.append(group);
    return group;
  }
  function leg(name, hip, offset, far) {
    const group = document.createElementNS(svgNS, "g");
    group.setAttribute("class", `walker-leg walker-${name}${far ? " walker-leg-far" : ""}`);
    const edge = document.createElementNS(svgNS, "path");
    const inside = document.createElementNS(svgNS, "path");
    const paw = document.createElementNS(svgNS, "path");
    edge.setAttribute("class", "walker-leg-edge");
    inside.setAttribute("class", "walker-leg-inside");
    paw.setAttribute("class", "walker-paw");
    group.append(edge, inside, paw);
    cat.append(group);
    return { hip, offset, edge, inside, paw };
  }
  const tail = part("tail");
  const farHind = leg("hind-far", 47, 0.5, true);
  const farFront = leg("front-far", 105, 0.25, true);
  const body = part("body");
  const nearHind = leg("hind-near", 43, 0, false);
  const nearFront = leg("front-near", 109, 0.75, false);
  const legs = [farHind, farFront, nearHind, nearFront];
  const head = part("head");
  part("eyes", head);
  runner.append(roller, cat);
  track.append(runner);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let queued = false;
  let progress;
  let previousTime;
  function update(time) {
    queued = false;
    const top = scene.getBoundingClientRect().top;
    const scale = cat.getBoundingClientRect().width / 168;
    const travel = track.getBoundingClientRect().width / Math.max(scale, 0.01);
    const target = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.85 - top) / (innerHeight * 0.65)));
    // Kort naloopje dempt losse wielstappen, zonder een blijvende animatielus.
    const elapsed = previousTime === undefined ? 16 : Math.max(0, time - previousTime);
    previousTime = time;
    progress = progress === undefined || reducedMotion.matches ? target : progress + (target - progress) * (1 - Math.exp(-elapsed / 85));
    if (Math.abs(target - progress) < 0.0001) progress = target;
    scene.style.setProperty("--reveal", `${progress * 100}%`);
    scene.dataset.progress = progress.toFixed(3);

    const distance = progress * travel;
    const gait = distance / 40;
    const energy = reducedMotion.matches ? 0 : Math.min(1, distance / 20, (travel - distance) / 20);
    const bob = Math.sin(gait * Math.PI * 4) * energy;
    body.setAttribute("transform", `translate(0 ${bob})`);
    head.setAttribute("transform", `translate(0 ${bob * 0.5}) rotate(${Math.sin(gait * Math.PI * 2) * 1.5 * energy} 115 56)`);
    tail.setAttribute("transform", `translate(0 ${bob}) rotate(${Math.sin(gait * Math.PI) * 7 * energy} 43 58)`);
    for (const limb of legs) {
      const phase = (gait + limb.offset) % 1;
      // 70% steunfase: de poot schuift even ver terug als de kat vooruitgaat.
      const swing = Math.max(0, (phase - 0.7) / 0.3);
      const stride = phase < 0.7 ? 14 - phase * 40 : -14 * Math.cos(swing * Math.PI);
      const footX = limb.hip + stride * energy;
      const footY = 100 - Math.sin(swing * Math.PI) * 9 * energy;
      const hipY = 65 + bob;
      const kneeX = limb.hip + (footX - limb.hip) * 0.45 + (limb.hip < 70 ? 6 : -3);
      const d = `M${limb.hip} ${hipY}L${kneeX} ${hipY + (footY - hipY) * 0.52}L${footX} ${footY - 5}`;
      limb.edge.setAttribute("d", d);
      limb.inside.setAttribute("d", d);
      limb.paw.setAttribute("d", `M${footX - 4} ${footY - 6}h12v6h-12Z`);
    }
    if (progress !== target) schedule();
    else previousTime = undefined;
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  reducedMotion.addEventListener("change", schedule);
  new ResizeObserver(schedule).observe(document.body);
  document.fonts.ready.then(schedule);
  update(performance.now());
})();
