(() => {
  const filters = document.querySelector('#filters');
  const projects = [...document.querySelectorAll('.project')];
  const status = document.querySelector('#count');
  const buttons = [...filters.querySelectorAll('button')];

  function select(category) {
    if (!buttons.some(b => b.value === category)) category = 'all';
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.value === category));
    let count = 0;
    for (const project of projects) {
      project.hidden = category !== 'all' && category !== project.dataset.category;
      if (!project.hidden) count++;
    }
    status.textContent = count + ' projects shown';
    // Keep filters when coming back from a project, without changing shared links.
    try { history.replaceState({ category }, ''); } catch {}
  }
  filters.hidden = false;
  select(history.state?.category);
  for (const button of buttons) button.addEventListener('click', () => select(button.value));
})();
