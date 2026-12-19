(() => {
  // Apply the explicit choice before the page paints.
  const root = document.documentElement;
  try {
    if (localStorage.getItem('portfolio-theme') === 'dark') root.dataset.theme = 'dark';
  } catch { /* Storage may be unavailable, including in local previews. */ }
  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('#theme');
    if (!button) return;
    function sync() {
      button.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    }
    button.hidden = false;
    sync();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
      sync();
      document.dispatchEvent(new Event('themechange'));
    });
  });
})();
