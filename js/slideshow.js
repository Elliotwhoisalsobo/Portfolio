const scroller = document.body;
const slides = [...document.querySelectorAll("main > section")];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (document.documentElement.classList.contains("slideshow") && slides.length > 0) {
  let currentSlide = 0;
  let wheelLocked = false;
  let wheelTimer;

  const navigation = document.createElement("nav");
  navigation.className = "slide-nav";
  navigation.lang = "nl";
  navigation.setAttribute("aria-label", "Dianavigatie");

  const counter = document.createElement("p");
  counter.className = "slide-counter";
  counter.lang = "nl";
  counter.setAttribute("aria-live", "polite");

  const buttons = slides.map((slide, index) => {
    const heading = slide.querySelector("h1, h2")?.innerText.replace(/\s+/g, " ").trim() || `Dia ${index + 1}`;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `Ga naar dia ${index + 1}: ${heading}`);
    button.addEventListener("click", () => goToSlide(index));
    navigation.append(button);
    return button;
  });

  document.body.append(navigation, counter);

  function updateNavigation(index) {
    currentSlide = index;
    buttons.forEach((button, buttonIndex) => {
      if (buttonIndex === index) {
        button.setAttribute("aria-current", "true");
      } else {
        button.removeAttribute("aria-current");
      }
    });
    counter.textContent = `Dia ${index + 1} van ${slides.length}`;
  }

  function lockWheel() {
    wheelLocked = true;
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => {
      wheelLocked = false;
    }, 500);
  }

  function goToSlide(index) {
    const nextIndex = Math.max(0, Math.min(slides.length - 1, index));
    if (nextIndex === currentSlide) return;

    const direction = nextIndex > currentSlide ? 1 : -1;
    const nextSlide = slides[nextIndex];
    nextSlide.scrollTop = direction > 0 ? 0 : nextSlide.scrollHeight - nextSlide.clientHeight;
    nextSlide.scrollIntoView({
      behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      block: "start",
    });
    updateNavigation(nextIndex);
    lockWheel();
  }

  scroller.addEventListener("wheel", (event) => {
    if (event.ctrlKey) return;

    const deltaY = event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? event.deltaY * 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? event.deltaY * window.innerHeight
        : event.deltaY;

    if (Math.abs(deltaY) < 8) return;

    if (wheelLocked) {
      event.preventDefault();
      lockWheel();
      return;
    }

    const slide = slides[currentSlide];
    const maximumScroll = slide.scrollHeight - slide.clientHeight;
    const scrollsInsideSlide = slide.contains(event.target) && maximumScroll > 1;
    const canScrollDown = deltaY > 0 && slide.scrollTop < maximumScroll - 2;
    const canScrollUp = deltaY < 0 && slide.scrollTop > 2;

    if (scrollsInsideSlide && (canScrollDown || canScrollUp)) return;

    event.preventDefault();
    goToSlide(currentSlide + (deltaY > 0 ? 1 : -1));
  }, { passive: false });

  document.addEventListener("keydown", (event) => {
    if (event.target instanceof Element && event.target.closest("a, button, input, textarea, select, [contenteditable='true']")) return;

    const nextKeys = ["ArrowDown", "PageDown"];
    const previousKeys = ["ArrowUp", "PageUp"];
    const movesDown = nextKeys.includes(event.key) || (event.key === " " && !event.shiftKey);
    const movesUp = previousKeys.includes(event.key) || (event.key === " " && event.shiftKey);
    const slide = slides[currentSlide];
    const maximumScroll = slide.scrollHeight - slide.clientHeight;

    if (event.key === "Home" && slide.scrollTop > 2) {
      event.preventDefault();
      slide.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
      return;
    }

    if (event.key === "End" && slide.scrollTop < maximumScroll - 2) {
      event.preventDefault();
      slide.scrollTo({ top: maximumScroll, behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
      return;
    }

    const canScrollDown = movesDown && slide.scrollTop < maximumScroll - 2;
    const canScrollUp = movesUp && slide.scrollTop > 2;

    if (canScrollDown || canScrollUp) {
      const pageStep = event.key === "PageDown" || event.key === "PageUp" || event.key === " ";
      const distance = pageStep ? slide.clientHeight * 0.8 : 80;
      event.preventDefault();
      slide.scrollBy({
        top: (movesDown ? 1 : -1) * distance,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
      return;
    }

    let nextIndex = currentSlide;
    if (movesDown) nextIndex += 1;
    if (movesUp) nextIndex -= 1;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = slides.length - 1;
    if (nextIndex === currentSlide) return;

    event.preventDefault();
    goToSlide(nextIndex);
  });

  const observer = new IntersectionObserver((entries) => {
    if (wheelLocked) return;

    const visibleSlide = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (visibleSlide) updateNavigation(slides.indexOf(visibleSlide.target));
  }, { root: scroller, threshold: [0.55, 0.75] });

  slides.forEach((slide) => observer.observe(slide));
  updateNavigation(0);
}
