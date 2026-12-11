(() => {
  const rail = document.getElementById('risultati-foto');
  const previous = document.getElementById('risultati-indietro');
  const next = document.getElementById('risultati-avanti');
  function updateButtons() {
    previous.disabled = rail.scrollLeft <= 1;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
  }
  function step(direction) {
    const distance = rail.querySelector('.risultati-card').getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({left: direction * distance, behavior: reducedMotion ? 'auto' : 'smooth'});
  }
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  rail.addEventListener('scroll', updateButtons, {passive:true});
  window.addEventListener('resize', updateButtons);
  updateButtons();
})();
