(function () {
  try {
    document.documentElement.dataset.theme =
      localStorage.getItem('usta_theme') === 'dark' ? 'dark' : 'light';
  } catch (_) {
    document.documentElement.dataset.theme = 'light';
  }
})();
