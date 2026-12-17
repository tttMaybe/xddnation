/*
  Тема сайта. Подключайте этот файл в <head> КАЖДОЙ страницы (главной и инструментов),
  до стилей, чтобы тема ставилась до первой отрисовки:
    <script src="../../assets/theme.js"></script>   (путь — относительно страницы)

  Выбор хранится в localStorage под ключом "ui-theme": "light" | "dark" | "contrast".
  Нет значения — тема следует системной (светлая или тёмная).
*/
(function () {
  var KEY = 'ui-theme';
  var THEMES = ['light', 'dark', 'contrast'];
  var root = document.documentElement;

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function apply(t) {
    if (THEMES.indexOf(t) !== -1) root.setAttribute('data-theme', t);
    else root.removeAttribute('data-theme');
  }

  apply(read());

  // Смена темы в другой вкладке сразу видна и здесь.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) {
      apply(e.newValue);
      document.dispatchEvent(new CustomEvent('themechange'));
    }
  });

  window.siteTheme = {
    key: KEY,
    themes: THEMES,
    // Сохранённая тема или null.
    stored: read,
    // Тема, которая видна сейчас (с учётом системной).
    current: function () {
      var t = read();
      if (THEMES.indexOf(t) !== -1) return t;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    set: function (t) {
      try { localStorage.setItem(KEY, t); } catch (e) {}
      apply(t);
      document.dispatchEvent(new CustomEvent('themechange'));
    }
  };
})();
