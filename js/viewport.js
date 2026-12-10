(() => {
  const hud = document.querySelector('.weekly-hud');
  function fit() {
    const top = hud.getBoundingClientRect().height + 88;
    const width = Math.max(240, Math.min(innerWidth - 32, (innerHeight - top - 34) * 1671 / 941));
    document.documentElement.style.setProperty('--scene-width', `${width}px`);
    document.documentElement.style.setProperty('--scene-height', `${width * 941 / 1671}px`);
    document.documentElement.style.setProperty('--scene-top', `${top}px`);
  }
  new ResizeObserver(fit).observe(hud);
  addEventListener('resize', fit);
  fit();
  document.getElementById('calendarView').addEventListener('pointermove', () => {
    const art = document.querySelector('#calendarView .scene-art');
    if (!art || art.classList.contains('greeting')) return;
    art.classList.add('greeting');
    setTimeout(() => art.classList.remove('greeting'), 900);
  });
})();
