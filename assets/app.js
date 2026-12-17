/* Главная страница: тема, вкладки, карточки из tools.json и scripts.json. */
(function () {
  'use strict';

  var ICONS = {
    light: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    dark: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    contrast: '<span class="glyph-c" aria-hidden="true">C</span>'
  };
  var THEME_NAMES = { light: 'светлая', dark: 'тёмная', contrast: 'контрастная' };

  // ---------- Склонения ----------
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  function count(n, one, few, many) { return n + ' ' + plural(n, one, few, many); }

  // ---------- DOM-помощник ----------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  // ---------- Тема ----------
  var themeBtn = document.getElementById('theme-btn');
  var themeMenu = document.getElementById('theme-menu');
  var themeOptions = Array.prototype.slice.call(themeMenu.querySelectorAll('.theme-option'));

  themeOptions.forEach(function (b) { b.innerHTML = ICONS[b.dataset.themeValue]; });

  function renderTheme() {
    var cur = window.siteTheme.current();
    themeBtn.innerHTML = ICONS[cur];
    var label = 'Тема: ' + THEME_NAMES[cur];
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
    var stored = window.siteTheme.stored();
    themeOptions.forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.themeValue === (stored || cur)));
    });
  }
  function openMenu() {
    themeMenu.hidden = false;
    themeBtn.setAttribute('aria-expanded', 'true');
    var checked = themeMenu.querySelector('[aria-checked="true"]') || themeOptions[0];
    checked.focus();
  }
  function closeMenu(returnFocus) {
    if (themeMenu.hidden) return;
    themeMenu.hidden = true;
    themeBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) themeBtn.focus();
  }
  themeBtn.addEventListener('click', function () {
    themeMenu.hidden ? openMenu() : closeMenu(false);
  });
  themeOptions.forEach(function (b, i) {
    b.addEventListener('click', function () {
      window.siteTheme.set(b.dataset.themeValue);
      closeMenu(true);
    });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var next = (i + (e.key === 'ArrowRight' ? 1 : -1) + themeOptions.length) % themeOptions.length;
        themeOptions[next].focus();
      }
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  document.addEventListener('click', function (e) {
    if (!themeMenu.hidden && !themeMenu.contains(e.target) && !themeBtn.contains(e.target)) closeMenu(false);
  });
  document.addEventListener('themechange', renderTheme);
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(renderTheme);
  }
  renderTheme();

  // ---------- Вкладки ----------
  var tabs = [
    { tab: document.getElementById('tab-tools'), panel: document.getElementById('panel-tools'), hash: '' },
    { tab: document.getElementById('tab-scripts'), panel: document.getElementById('panel-scripts'), hash: '#scripts' }
  ];
  function selectTab(index, focus) {
    tabs.forEach(function (t, i) {
      var on = i === index;
      t.tab.setAttribute('aria-selected', String(on));
      t.tab.tabIndex = on ? 0 : -1;
      t.panel.hidden = !on;
    });
    if (focus) tabs[index].tab.focus();
    var want = tabs[index].hash;
    if (location.hash !== want) history.replaceState(null, '', want || location.pathname + location.search);
  }
  tabs.forEach(function (t, i) {
    t.tab.addEventListener('click', function () { selectTab(i, false); });
    t.tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        selectTab((i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length, true);
      }
    });
  });
  selectTab(location.hash === '#scripts' ? 1 : 0, false);

  // ---------- Загрузка JSON с понятными ошибками ----------
  function lineOf(text, pos) { return text.slice(0, pos).split('\n').length; }

  function loadList(file) {
    return fetch(file, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw { problems: [{ where: file, line: '—', what: 'Файл не найден (' + r.status + '). Проверьте, что он лежит в корне сайта.' }] };
      return r.text();
    }, function () {
      var what = location.protocol === 'file:'
        ? 'Страница открыта как файл с диска. Откройте сайт по адресу GitHub Pages.'
        : 'Нет связи с сервером. Обновите страницу.';
      throw { problems: [{ where: file, line: '—', what: what }] };
    }).then(function (text) {
      try {
        var data = JSON.parse(text);
      } catch (err) {
        var m = /line (\d+)/.exec(err.message) || null;
        var p = /position (\d+)/.exec(err.message);
        var line = m ? m[1] : (p ? lineOf(text, +p[1]) : '—');
        if (line === '—') {
          var tc = /,\s*[\]}]/.exec(text);
          if (tc) line = lineOf(text, tc.index);
        }
        throw { problems: [{ where: file, line: line, what: 'Некорректный JSON. Частые причины: лишняя запятая в конце, нет запятой между записями, кавычки « » вместо " ".' }] };
      }
      if (!Array.isArray(data)) {
        throw { problems: [{ where: file, line: '1', what: 'Файл должен начинаться с [ и заканчиваться ] — это список записей.' }] };
      }
      return { data: data, text: text };
    });
  }

  // Номер строки, где начинается запись № i (для сообщений об ошибках).
  function entryLines(text) {
    var lines = [], depth = 0, inStr = false, esc = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{') { if (depth === 1) lines.push(lineOf(text, i)); depth++; }
      else if (c === '}') depth--;
      else if (c === '[') depth++;
      else if (c === ']') depth--;
    }
    return lines;
  }

  function isHttp(u) { return typeof u === 'string' && /^https?:\/\//i.test(u); }
  function str(v) { return typeof v === 'string' ? v.trim() : ''; }

  function renderProblems(container, problems) {
    var n = problems.length;
    var rows = problems.map(function (p) {
      return el('tr', null, [
        el('td', { class: 'code', text: p.where }),
        el('td', { class: 'code num', text: String(p.line) }),
        el('td', { text: p.what })
      ]);
    });
    var box = el('div', { class: 'problems', role: 'alert' }, [
      el('div', { class: 'problems-head' }, [
        el('span', { class: 'status status--err', text: count(n, 'ошибка', 'ошибки', 'ошибок') + ' в списке' })
      ]),
      el('table', null, [
        el('thead', null, [el('tr', null, [
          el('th', { text: 'Где', scope: 'col' }),
          el('th', { text: 'Строка', scope: 'col' }),
          el('th', { text: 'Что не так', scope: 'col' })
        ])]),
        el('tbody', null, rows)
      ])
    ]);
    container.appendChild(box);
  }

  function renderEmpty(container, title, html) {
    container.appendChild(el('div', { class: 'empty' }, [
      el('h2', { class: 'empty-title', text: title }),
      el('p', { class: 'empty-text', html: html }),
      el('button', { class: 'btn btn--primary', type: 'button', text: 'Обновить' })
    ]));
    container.querySelector('.empty .btn').addEventListener('click', function () { location.reload(); });
  }

  function setCount(id, n) { document.getElementById(id).textContent = n == null ? '' : String(n); }

  // ---------- Инструменты ----------
  function toolCard(t) {
    var links = [el('a', { class: 'link-action', href: t.path, text: 'Открыть' })];
    if (t.video) links.push(el('a', { class: 'link-action', href: t.video, target: '_blank', rel: 'noopener', text: 'Видео-демо' }));
    return el('article', { class: 'card' }, [
      el('div', { class: 'card-head' }, [
        el('div', { class: 'card-heading' }, [
          el('h2', { class: 'card-title', text: t.title }),
          el('span', { class: 'card-meta', text: t.path })
        ])
      ]),
      el('div', { class: 'card-body' }, [
        t.description ? el('p', { class: 'card-desc', text: t.description }) : null,
        el('div', { class: 'card-links' }, links)
      ])
    ]);
  }

  function renderTools() {
    var panel = tabs[0].panel;
    loadList('tools.json').then(function (res) {
      var lines = entryLines(res.text), problems = [], items = [];
      res.data.forEach(function (raw, i) {
        var where = 'tools.json · запись ' + (i + 1);
        var line = lines[i] || '—';
        if (!raw || typeof raw !== 'object') { problems.push({ where: where, line: line, what: 'Запись должна быть в фигурных скобках { }.' }); return; }
        var t = { title: str(raw.title), description: str(raw.description), path: str(raw.path), video: str(raw.video) };
        if (!t.title) problems.push({ where: where, line: line, what: 'Нет поля "title" — название инструмента.' });
        if (!t.path) problems.push({ where: where, line: line, what: 'Нет поля "path" — папка, например "tools/advent-maker/".' });
        if (t.path && /^\//.test(t.path)) problems.push({ where: where, line: line, what: 'Путь "path" начните без «/»: "tools/…", а не "/tools/…".' });
        if (t.video && !isHttp(t.video)) problems.push({ where: where, line: line, what: 'Ссылка "video" должна начинаться с https://' });
        if (t.title && t.path && !/^\//.test(t.path)) {
          if (t.video && !isHttp(t.video)) t.video = '';
          items.push(t);
        }
      });
      setCount('count-tools', items.length);
      if (problems.length) renderProblems(panel, problems);
      if (!items.length) {
        renderEmpty(panel, 'Инструментов пока нет',
          'Положите папку инструмента в <code>tools/</code> и добавьте запись в <code>tools.json</code>.');
        return;
      }
      var grid = el('div', { class: 'grid' }, items.map(toolCard));
      panel.appendChild(grid);
    }).catch(function (e) {
      setCount('count-tools', null);
      renderProblems(panel, e.problems || [{ where: 'tools.json', line: '—', what: String(e) }]);
    });
  }

  // ---------- Скрипты ----------
  function parseMeta(code) {
    var block = /\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/.exec(code);
    var meta = {};
    if (!block) return meta;
    block[1].split('\n').forEach(function (l) {
      var m = /^\s*\/\/\s*@([\w:-]+)\s+(.+?)\s*$/.exec(l);
      if (m && !(m[1] in meta)) meta[m[1]] = m[2];
    });
    return meta;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = el('textarea', { readonly: '', style: 'position:fixed;top:-1000px;opacity:0' });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      ok ? resolve() : reject();
    });
  }

  function scriptCard(s) {
    var btn = el('button', { class: 'btn btn--sm btn-copy', type: 'button', text: 'Копировать', disabled: '' });
    var meta = el('span', { class: 'card-meta', text: s.file });
    var desc = el('p', { class: 'card-desc', text: s.description || '' });
    var status = el('span', { class: 'status', hidden: '' });
    var body = el('div', { class: 'card-body' }, [desc, status]);
    var card = el('article', { class: 'card' }, [
      el('div', { class: 'card-head' }, [
        el('div', { class: 'card-heading' }, [
          el('h2', { class: 'card-title', text: s.title || s.file }),
          meta
        ]),
        btn
      ]),
      body
    ]);

    var code = null, timer = null;
    // Текст скрипта загружаем заранее: так копирование срабатывает сразу по клику.
    fetch('scripts/' + s.file, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (text) {
      code = text;
      var m = parseMeta(text);
      if (!s.title && m.name) card.querySelector('.card-title').textContent = m.name;
      if (!s.description && m.description) desc.textContent = m.description;
      if (m.version) meta.textContent = s.file + ' · v' + m.version;
      desc.hidden = !desc.textContent;
      btn.removeAttribute('disabled');
    }).catch(function () {
      desc.hidden = !desc.textContent;
      status.className = 'status status--err';
      status.textContent = 'Файл не найден: scripts/' + s.file + '. Проверьте имя в scripts.json.';
      status.hidden = false;
    });

    btn.addEventListener('click', function () {
      if (code == null) return;
      copyText(code).then(function () {
        btn.textContent = 'Скопировано';
        btn.classList.add('is-done');
        status.hidden = true;
      }, function () {
        status.className = 'status status--err';
        status.textContent = 'Браузер не дал скопировать. Нажмите ещё раз.';
        status.hidden = false;
      }).then(function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = 'Копировать';
          btn.classList.remove('is-done');
        }, 1400);
      });
    });
    return card;
  }

  function renderScripts() {
    var panel = tabs[1].panel;
    loadList('scripts.json').then(function (res) {
      var lines = entryLines(res.text), problems = [], items = [];
      res.data.forEach(function (raw, i) {
        var where = 'scripts.json · запись ' + (i + 1);
        var line = lines[i] || '—';
        if (!raw || typeof raw !== 'object') { problems.push({ where: where, line: line, what: 'Запись должна быть в фигурных скобках { }.' }); return; }
        var s = { file: str(raw.file), title: str(raw.title), description: str(raw.description) };
        if (!s.file) problems.push({ where: where, line: line, what: 'Нет поля "file" — имя файла в папке scripts/, например "tab-renamer.user.js".' });
        else if (/[\/\\]/.test(s.file)) problems.push({ where: where, line: line, what: 'В "file" укажите только имя файла, без папки.' });
        else items.push(s);
      });
      setCount('count-scripts', items.length);
      if (problems.length) renderProblems(panel, problems);
      if (!items.length) {
        renderEmpty(panel, 'Скриптов пока нет',
          'Положите файл скрипта в <code>scripts/</code> и добавьте запись в <code>scripts.json</code>.');
        return;
      }
      panel.appendChild(el('div', { class: 'grid' }, items.map(scriptCard)));
    }).catch(function (e) {
      setCount('count-scripts', null);
      renderProblems(panel, e.problems || [{ where: 'scripts.json', line: '—', what: String(e) }]);
    });
  }

  renderTools();
  renderScripts();
})();
