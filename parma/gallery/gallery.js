(() => {
  function setupCarousel(id) {
    const rail = document.getElementById(id + '-foto');
    const firstCard = rail?.firstElementChild;
    if (!firstCard) return;

    const previous = document.getElementById(id + '-indietro');
    const next = document.getElementById(id + '-avanti');
    const section = document.getElementById(id);
    if (section) section.hidden = false;

    function updateButtons() {
      previous.disabled = rail.scrollLeft <= 1;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    }
    function step(direction) {
      const current = rail.scrollLeft;
      const start = firstCard.offsetLeft;
      const positions = Array.from(rail.children, card => card.offsetLeft - start);
      const target = direction > 0
        ? positions.find(position => position > current + 2) ?? rail.scrollWidth - rail.clientWidth
        : positions.findLast(position => position < current - 2) ?? 0;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      rail.scrollTo({left: target, behavior: reducedMotion ? 'auto' : 'smooth'});
    }
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    rail.addEventListener('scroll', updateButtons, {passive:true});
    window.addEventListener('resize', updateButtons);
    updateButtons();
  }

  setupCarousel('risultati');
  setupCarousel('esperienze');
})();
