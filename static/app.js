document.addEventListener('DOMContentLoaded', () => {
  const THEME_STORAGE_KEY = 'dml-theme';
  const themeSwatches = Array.from(document.querySelectorAll('.swatch'));

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    themeSwatches.forEach((swatch) => {
      swatch.classList.toggle('active', swatch.dataset.theme === theme);
    });
  }

  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const initialTheme = savedTheme || 'signal';
  applyTheme(initialTheme);

  themeSwatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const selectedTheme = swatch.dataset.theme;
      applyTheme(selectedTheme);
    });
  });

  const revealElements = document.querySelectorAll('[data-reveal]');

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
    }
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
});
