"use strict";

(() => {
  const select = document.querySelector("#background-choice");
  const pause = document.querySelector("#background-pause");
  const description = document.querySelector("#background-description");
  if (!select || !pause || !description) return;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;

  function update() {
    const option = select.selectedOptions[0];
    const animated = option.dataset.animated === "true";
    document.body.dataset.background = option.value;
    document.body.dataset.backgroundPaused = String(paused || reducedMotion.matches);
    description.textContent = option.dataset.description;
    pause.disabled = !animated || reducedMotion.matches;
    pause.setAttribute("aria-pressed", String(paused || reducedMotion.matches));
    pause.textContent = reducedMotion.matches ? "Minder beweging actief" : !animated ? "Statische achtergrond" : paused ? "Beweging hervatten" : "Beweging pauzeren";
  }
  select.addEventListener("change", update);
  pause.addEventListener("click", () => { paused = !paused; update(); });
  reducedMotion.addEventListener("change", update);
  select.disabled = false;
  update();
  document.body.dataset.backgroundReady = "true";
})();
