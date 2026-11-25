/* 离线包的运行时代码。
   静态构建产物里的页面是预渲染好的完整 HTML，这里只补齐少数原本依赖
   SPA 运行时的交互：图表、搜索、代码复制、侧栏折叠、主题切换。
   全部使用 DOM API，不依赖打包器，也不需要本地服务器。 */
(function () {
  'use strict';

  var ROOT = document.documentElement.getAttribute('data-offline-root') || '';
  var LANG = (document.documentElement.getAttribute('lang') || 'zh').toLowerCase();
  var TEXT = LANG.indexOf('en') === 0
    ? {
        search: 'Search documentation',
        noResult: 'No matching pages',
        loading: 'Loading index…',
        loadingFailed: 'Search index failed to load',
        hint: 'Type to search titles and body text',
        nav: 'navigate',
        open: 'open',
        close: 'close',
        copy: 'Copy code',
        copied: 'Copied',
        selectCopy: 'Code selected — press Ctrl/Cmd + C',
        wrap: 'Toggle line wrap',
        expand: 'Expand',
        collapse: 'Collapse',
        diagramFailed: 'Diagram failed to render. Source:',
      }
    : {
        search: '搜索文档',
        noResult: '没有匹配的页面',
        loading: '正在加载索引…',
        loadingFailed: '搜索索引加载失败',
        hint: '输入关键词搜索标题与正文',
        nav: '选择',
        open: '打开',
        close: '关闭',
        copy: '复制代码',
        copied: '已复制',
        selectCopy: '已选中代码，按 Ctrl/Cmd + C 复制',
        wrap: '切换代码换行',
        expand: '展开',
        collapse: '折叠',
        diagramFailed: '图表渲染失败，源码如下：',
      };

  // ---------- 通用工具 ----------

  function toArray(nodes) {
    return Array.prototype.slice.call(nodes || []);
  }

  function closest(node, selector) {
    while (node && node.nodeType === 1) {
      if (node.matches(selector)) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      var ok = false;
      try {
        area.select();
        area.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
      } catch (error) {
        ok = false;
      }
      document.body.removeChild(area);
      ok ? resolve() : reject(new Error('copy rejected'));
    });
  }

  // 复制失败时退化为「选中代码」：用户按下 Ctrl/Cmd + C 即可，
  // 比静默失败或弹出报错更接近可用。
  function selectNodeText(node) {
    var selection = window.getSelection && window.getSelection();
    if (!selection) {
      return false;
    }
    var range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  }

  function flash(callback) {
    callback();
    window.setTimeout(function () {
      callback(null);
    }, 1600);
  }

  // ---------- 主题 ----------

  var THEME_KEY = 'rspress-theme-appearance';

  function currentTheme() {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }

  function storedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('rp-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      /* file:// 下可能不可用，忽略 */
    }
  }

  function setupTheme() {
    // 离线包里每次翻页都是整页加载，主题要在页面绘制前从上一页恢复
    var saved = storedTheme();
    if (saved) {
      applyTheme(saved);
    }

    var buttons = toArray(document.querySelectorAll('.rp-switch-appearance, .rp-nav-screen-appearance'));
    buttons.forEach(function (button) {
      button.setAttribute('role', 'button');
      button.setAttribute('tabindex', '0');
      button.style.cursor = 'pointer';
      button.setAttribute('aria-label', LANG.indexOf('en') === 0 ? 'Toggle theme' : '切换主题');
      button.setAttribute('title', currentTheme() === 'dark'
        ? (LANG.indexOf('en') === 0 ? 'Switch to light theme' : '切换到浅色主题')
        : (LANG.indexOf('en') === 0 ? 'Switch to dark theme' : '切换到深色主题'));
      button.addEventListener('click', function () {
        applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
        renderDiagrams();
      });
      button.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') {
          return;
        }
        event.preventDefault();
        button.click();
      });
    });
  }

  // ---------- 侧栏分组折叠 ----------

  function setupSidebarGroups() {
    toArray(document.querySelectorAll('.rp-sidebar-group')).forEach(function (group) {
      var panel = group.nextElementSibling;
      if (!panel || !panel.style || typeof panel.style.gridTemplateRows !== 'string') {
        return;
      }
      var arrow = group.querySelector('.rp-sidebar-item__right > div');
      var open = /1fr/.test(panel.style.gridTemplateRows);
      group.setAttribute('role', 'button');
      group.setAttribute('tabindex', '0');
      group.style.cursor = 'pointer';
      group.setAttribute('aria-expanded', open ? 'true' : 'false');

      function toggle() {
        open = !open;
        panel.style.gridTemplateRows = open ? '1fr' : '0fr';
        if (arrow) {
          arrow.style.transform = open ? 'rotate(90deg)' : 'rotate(0deg)';
        }
        group.setAttribute('aria-expanded', open ? 'true' : 'false');
      }

      group.addEventListener('click', toggle);
      group.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') {
          return;
        }
        event.preventDefault();
        toggle();
      });
    });
  }

  // ---------- 移动端抽屉 ----------

  var overlay = null;

  function getOverlay() {
    if (overlay) {
      return overlay;
    }
    overlay = document.createElement('div');
    overlay.className = 'rp-sidebar-menu__mask offline-mask';
    overlay.addEventListener('click', closeDrawers);
    document.body.appendChild(overlay);
    return overlay;
  }

  function closeDrawers() {
    var sidebar = document.querySelector('.rp-doc-layout__sidebar');
    var outline = document.querySelector('.rp-doc-layout__outline');
    if (sidebar) {
      sidebar.classList.remove('rp-doc-layout__sidebar--open');
    }
    if (outline) {
      outline.classList.remove('rp-doc-layout__outline--open');
    }
    if (overlay) {
      overlay.style.display = 'none';
    }
  }

  function openDrawer(element, className) {
    var other = element.classList.contains('rp-doc-layout__sidebar')
      ? document.querySelector('.rp-doc-layout__outline')
      : document.querySelector('.rp-doc-layout__sidebar');
    if (other) {
      other.classList.remove('rp-doc-layout__sidebar--open', 'rp-doc-layout__outline--open');
    }
    element.classList.add(className);
    getOverlay().style.display = 'block';
  }

  function setupDrawers() {
    var menuLeft = document.querySelector('.rp-sidebar-menu__left');
    var menuRight = document.querySelector('.rp-sidebar-menu__right');
    var sidebar = document.querySelector('.rp-doc-layout__sidebar');
    var outline = document.querySelector('.rp-doc-layout__outline');

    if (menuLeft && sidebar) {
      menuLeft.addEventListener('click', function () {
        if (sidebar.classList.contains('rp-doc-layout__sidebar--open')) {
          closeDrawers();
        } else {
          openDrawer(sidebar, 'rp-doc-layout__sidebar--open');
        }
      });
    }

    if (menuRight && outline) {
      menuRight.addEventListener('click', function () {
        if (outline.classList.contains('rp-doc-layout__outline--open')) {
          closeDrawers();
        } else {
          openDrawer(outline, 'rp-doc-layout__outline--open');
        }
      });
    }

    document.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('.rp-doc-layout__sidebar a, .rp-doc-layout__outline a')) {
        closeDrawers();
      }
    });

    window.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeDrawers();
      }
    });
  }

  // ---------- 代码块：复制与换行 ----------

  function setupCodeBlocks() {
    toArray(document.querySelectorAll('.rp-codeblock')).forEach(function (block) {
      var content = block.querySelector('.rp-codeblock__content');
      var copyButton = block.querySelector('.rp-code-copy-button');
      var wrapButton = block.querySelector('.rp-code-wrap-button');

      if (copyButton && content) {
        copyButton.setAttribute('title', TEXT.copy);
        copyButton.setAttribute('aria-label', TEXT.copy);
        copyButton.addEventListener('click', function () {
          var code = content.querySelector('pre');
          var text = code ? code.innerText.replace(/\n$/, '') : '';
          copyText(text).then(function () {
            flash(function (state) {
              copyButton.classList.toggle('rp-code-copy-button--copied', state !== null);
              if (state !== null) {
                copyButton.setAttribute('title', TEXT.copied);
              } else {
                copyButton.setAttribute('title', TEXT.copy);
              }
            });
          }).catch(function () {
            // 浏览器拒绝写剪贴板（常见于 file://）：退化为选中代码，
            // 用户按一次 Ctrl/Cmd + C 即可，不弹错误提示。
            if (code) {
              selectNodeText(code);
              copyButton.setAttribute('title', TEXT.selectCopy);
            }
          });
        });
      }

      if (wrapButton && content) {
        wrapButton.setAttribute('title', TEXT.wrap);
        wrapButton.setAttribute('aria-label', TEXT.wrap);
        wrapButton.addEventListener('click', function () {
          var wrapped = content.classList.toggle('rp-codeblock__content--wrap-code');
          wrapButton.classList.toggle('rp-code-wrap-button--wrapped', wrapped);
        });
      }
    });
  }

  // ---------- 首页提示词卡片 ----------

  function setupPromptCards() {
    toArray(document.querySelectorAll('.rp-prompt')).forEach(function (card) {
      var toggle = card.querySelector('.rp-prompt__action-toggle');
      var content = card.querySelector('.rp-prompt__content');
      var copyButton = card.querySelector('.rp-prompt__action-copy');
      var body = card.querySelector('.rp-prompt__content-body');

      if (toggle && content) {
        var expanded = !content.classList.contains('rp-prompt__content--collapsed');
        var icon = toggle.querySelector('.rp-prompt__action-toggle-icon');
        function apply() {
          content.classList.toggle('rp-prompt__content--collapsed', !expanded);
          content.setAttribute('aria-hidden', expanded ? 'false' : 'true');
          toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
          toggle.setAttribute('title', expanded ? TEXT.collapse : TEXT.expand);
          if (icon) {
            icon.classList.toggle('rp-prompt__action-toggle-icon--expanded', expanded);
          }
        }
        apply();
        toggle.addEventListener('click', function (event) {
          event.stopPropagation();
          expanded = !expanded;
          apply();
        });
      }

      if (copyButton && body) {
        copyButton.addEventListener('click', function (event) {
          event.stopPropagation();
          copyText(body.textContent.trim()).then(function () {
            flash(function (state) {
              copyButton.classList.toggle('rp-prompt__action-copy--copied', state !== null);
              var meta = card.querySelector('.rp-prompt__meta');
              if (meta) {
                meta.classList.toggle('rp-prompt__meta--copied', state !== null);
              }
            });
          });
        });
      }

      // 整卡点击时展开，与站点在线版本的行为接近
      card.addEventListener('click', function (event) {
        if (event.target.closest('a, button')) {
          return;
        }
        if (toggle) {
          toggle.click();
        }
      });
    });
  }

  // ---------- 目录高亮 ----------

  function setupScrollSpy() {
    var links = toArray(document.querySelectorAll('.rp-outline__toc .rp-toc-item'));
    if (!links.length) {
      return;
    }
    var targets = links
      .map(function (link) {
        var id = (link.getAttribute('href') || '').replace(/^#/, '');
        var heading = null;
        try {
          heading = id ? document.getElementById(decodeURIComponent(id)) : null;
        } catch (error) {
          heading = null;
        }
        return heading ? { link: link, heading: heading } : null;
      })
      .filter(Boolean);

    if (!targets.length) {
      return;
    }

    function update() {
      var offset = 120;
      var active = targets[0];
      targets.forEach(function (item) {
        if (item.heading.getBoundingClientRect().top - offset <= 0) {
          active = item;
        }
      });
      var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        active = targets[targets.length - 1];
      }
      links.forEach(function (link) {
        link.classList.toggle('rp-toc-item--active', link === active.link);
      });
    }

    // 有 IntersectionObserver 时让它驱动，滚动事件只作兜底；
    // 两者都发出同一个轻量的 update。
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // ---------- 图表 ----------

  var MERMAID_READY = false;
  var MERMAID_LOADING = null;
  var diagramSources = [];

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = function () {
        reject(new Error('failed to load ' + src));
      };
      document.head.appendChild(script);
    });
  }

  function ensureMermaid() {
    if (MERMAID_READY) {
      return Promise.resolve();
    }
    if (!MERMAID_LOADING) {
      MERMAID_LOADING = loadScript(ROOT + 'static/offline/mermaid.min.js').then(function () {
        MERMAID_READY = true;
      });
    }
    return MERMAID_LOADING;
  }

  function revealSource(container) {
    var source = container.querySelector('.offline-mermaid__source');
    if (!source) {
      return;
    }
    var note = document.createElement('p');
    note.className = 'offline-mermaid__error';
    note.textContent = TEXT.diagramFailed;
    container.insertBefore(note, source);
    source.style.display = 'block';
  }

  var diagramSeq = 0;

  function renderDiagrams() {
    if (!diagramSources.length) {
      return;
    }
    ensureMermaid().then(function () {
      var theme = currentTheme() === 'dark' ? 'dark' : 'default';
      window.mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        theme: theme,
      });
      return Promise.all(diagramSources.map(function (item) {
        diagramSeq += 1;
        var id = 'offline-mermaid-' + diagramSeq;
        return window.mermaid.render(id, item.source).then(function (result) {
          item.container.classList.add('offline-mermaid--rendered');
          item.container.innerHTML = result.svg;
        }).catch(function () {
          item.container.classList.remove('offline-mermaid--rendered');
          if (!item.container.querySelector('.offline-mermaid__error')) {
            revealSource(item.container);
          }
        });
      }));
    }).catch(function () {
      diagramSources.forEach(function (item) {
        if (!item.container.querySelector('.offline-mermaid__error')) {
          revealSource(item.container);
        }
      });
    });
  }

  function setupDiagrams() {
    var containers = toArray(document.querySelectorAll('.offline-mermaid'));
    if (!containers.length) {
      return;
    }
    diagramSources = containers.map(function (container) {
      var source = container.querySelector('.offline-mermaid__source');
      return {
        container: container,
        source: source ? source.textContent : '',
      };
    }).filter(function (item) {
      return item.source.trim().length > 0;
    });
    if (diagramSources.length) {
      renderDiagrams();
    }
  }

  // ---------- 搜索 ----------

  var searchIndex = null;
  var searchIndexPromise = null;
  var searchModal = null;
  var searchInput = null;
  var searchResults = null;
  var searchActive = -1;
  var searchHits = [];

  function indexUrl() {
    return ROOT + 'static/offline/search-' + (LANG.indexOf('en') === 0 ? 'en' : 'zh') + '.js';
  }

  function ensureSearchIndex() {
    if (searchIndex) {
      return Promise.resolve(searchIndex);
    }
    if (window.__OFFLINE_SEARCH_INDEX__) {
      searchIndex = window.__OFFLINE_SEARCH_INDEX__;
      return Promise.resolve(searchIndex);
    }
    if (!searchIndexPromise) {
      searchIndexPromise = loadScript(indexUrl()).then(function () {
        searchIndex = window.__OFFLINE_SEARCH_INDEX__ || [];
        return searchIndex;
      });
    }
    return searchIndexPromise;
  }

  function pageUrl(routePath) {
    var path = String(routePath || '/').replace(/^\//, '');
    if (!path) {
      return ROOT + 'index.html';
    }
    if (/\/$/.test(path)) {
      return ROOT + path + 'index.html';
    }
    return ROOT + path + '.html';
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(text, terms) {
    var html = escapeHtml(text);
    terms.forEach(function (term) {
      if (!term) {
        return;
      }
      var safe = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
    });
    return html;
  }

  function snippet(content, terms) {
    var lower = content.toLowerCase();
    var at = -1;
    terms.forEach(function (term) {
      var found = lower.indexOf(term.toLowerCase());
      if (found >= 0 && (at < 0 || found < at)) {
        at = found;
      }
    });
    if (at < 0) {
      at = 0;
    }
    var start = Math.max(0, at - 60);
    var text = content.slice(start, start + 220);
    return (start > 0 ? '…' : '') + text + (content.length > start + 220 ? '…' : '');
  }

  function countOccurrences(haystack, needle) {
    if (!needle) {
      return 0;
    }
    var count = 0;
    var at = haystack.indexOf(needle);
    while (at >= 0 && count < 40) {
      count += 1;
      at = haystack.indexOf(needle, at + needle.length);
    }
    return count;
  }

  function runSearch(query) {
    var normalized = query.toLowerCase().trim();
    var terms = normalized.split(/\s+/).filter(Boolean);
    if (!terms.length) {
      return [];
    }
    // 形如 Robot.connect / robot.chassis.move_joint 的查询多半是在找 API，
    // API 参考页优先于示例页。
    var looksLikeApi = /[._]/.test(normalized) && /\.[a-z_]/i.test(normalized);

    var hits = [];
    (searchIndex || []).forEach(function (entry) {
      var title = String(entry.title || '');
      var content = String(entry.content || '');
      var lowerTitle = title.toLowerCase();
      var lowerContent = content.toLowerCase();
      var score = 0;
      var matchedAll = terms.every(function (term) {
        var inTitle = lowerTitle.indexOf(term) >= 0;
        var inContent = lowerContent.indexOf(term) >= 0;
        if (!inTitle && !inContent) {
          return false;
        }
        if (inTitle) {
          score += 60;
        }
        if (inContent) {
          // 出现次数有上限，避免长页面仅靠重复命中占满首屏
          score += Math.min(countOccurrences(lowerContent, term), 12) * 3;
          // 越早出现越相关
          var at = lowerContent.indexOf(term);
          if (at >= 0 && at < 600) {
            score += 6;
          }
        }
        return true;
      });
      if (!matchedAll) {
        return;
      }
      if (lowerTitle === normalized) {
        score += 400;
      } else if (lowerTitle.indexOf(normalized) >= 0) {
        score += 160;
      } else if (lowerTitle.indexOf(terms[0]) === 0) {
        score += 80;
      }
      if (lowerContent.indexOf(normalized) >= 0) {
        score += 40;
      }
      var route = String(entry.routePath || '');
      if (looksLikeApi) {
        if (route.indexOf('/reference/') >= 0) {
          score += 120;
        } else if (route.indexOf('/examples/') >= 0) {
          score += 20;
        }
        if (lowerContent.indexOf('[' + normalized + ']') >= 0) {
          score += 60;
        }
      }
      hits.push({ entry: entry, score: score });
    });
    hits.sort(function (a, b) {
      return b.score - a.score;
    });
    return hits.slice(0, 20);
  }

  function renderSearchResults(query) {
    if (!searchResults) {
      return;
    }
    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    searchHits = runSearch(query);
    searchActive = searchHits.length ? 0 : -1;

    if (!query.trim()) {
      searchResults.innerHTML = '<li class="offline-search__empty">' + escapeHtml(TEXT.hint) + '</li>';
      return;
    }

    if (!searchHits.length) {
      searchResults.innerHTML = '<li class="offline-search__empty">' + escapeHtml(TEXT.noResult) + '</li>';
      return;
    }

    searchResults.innerHTML = searchHits.map(function (hit, index) {
      var entry = hit.entry;
      return '' +
        '<li>' +
        '<a class="offline-search__result' + (index === 0 ? ' offline-search__result--active' : '') + '"' +
        ' href="' + escapeHtml(pageUrl(entry.routePath)) + '">' +
        '<span class="offline-search__title">' + highlight(entry.title || '', terms) + '</span>' +
        '<span class="offline-search__path">' + escapeHtml(entry.routePath || '') + '</span>' +
        '<span class="offline-search__snippet">' + highlight(snippet(String(entry.content || ''), terms), terms) + '</span>' +
        '</a>' +
        '</li>';
    }).join('');
  }

  function moveSearchActive(delta) {
    var items = toArray(searchResults.querySelectorAll('.offline-search__result'));
    if (!items.length) {
      return;
    }
    searchActive = (searchActive + delta + items.length) % items.length;
    items.forEach(function (item, index) {
      item.classList.toggle('offline-search__result--active', index === searchActive);
    });
    var active = items[searchActive];
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: 'nearest' });
    }
  }

  function closeSearch() {
    if (searchModal) {
      searchModal.hidden = true;
    }
    document.documentElement.style.overflow = '';
  }

  function openSearch() {
    if (!searchModal) {
      buildSearchModal();
    }
    searchModal.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    searchInput.value = '';
    searchResults.innerHTML = '<li class="offline-search__loading">' + escapeHtml(TEXT.loading) + '</li>';
    searchInput.focus();
    ensureSearchIndex().then(function () {
      if (!searchModal.hidden && !searchInput.value) {
        searchResults.innerHTML = '<li class="offline-search__empty">' + escapeHtml(TEXT.hint) + '</li>';
      }
    }).catch(function () {
      searchResults.innerHTML = '<li class="offline-search__empty">' + escapeHtml(TEXT.loadingFailed) + '</li>';
    });
  }

  function buildSearchModal() {
    searchModal = document.createElement('div');
    searchModal.className = 'offline-search';
    searchModal.hidden = true;
    searchModal.innerHTML = '' +
      '<div class="offline-search__overlay" data-search-close></div>' +
      '<div class="offline-search__panel" role="dialog" aria-modal="true">' +
      '<div class="offline-search__inputwrap">' +
      '<svg class="offline-search__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 21" fill="none">' +
      '<path fill="currentColor" d="M8.333 1.913A6.667 6.667 0 0 1 15 8.58c0 1.54-.525 2.957-1.402 4.085l4.49 4.492a.834.834 0 0 1-1.177 1.178l-4.491-4.49a6.64 6.64 0 0 1-4.087 1.402 6.667 6.667 0 0 1 0-13.334m0 1.667a5 5 0 1 0 0 10 5 5 0 0 0 0-10"/>' +
      '</svg>' +
      '<input class="offline-search__input" type="search" autocomplete="off" spellcheck="false" placeholder="' +
      escapeHtml(TEXT.search) + '">' +
      '<span class="offline-search__kbd">Esc</span>' +
      '</div>' +
      '<ul class="offline-search__results" role="listbox"></ul>' +
      '<div class="offline-search__footer">' +
      '<span>↑ ↓ ' + escapeHtml(TEXT.nav) + '</span>' +
      '<span>↵ ' + escapeHtml(TEXT.open) + '</span>' +
      '<span>Esc ' + escapeHtml(TEXT.close) + '</span>' +
      '</div>' +
      '</div>';

    searchInput = searchModal.querySelector('.offline-search__input');
    searchResults = searchModal.querySelector('.offline-search__results');

    searchInput.addEventListener('input', function () {
      ensureSearchIndex().then(function () {
        renderSearchResults(searchInput.value);
      }).catch(function () {
        searchResults.innerHTML = '<li class="offline-search__empty">' + escapeHtml(TEXT.loadingFailed) + '</li>';
      });
    });

    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveSearchActive(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveSearchActive(-1);
      } else if (event.key === 'Enter') {
        var link = searchResults.querySelector('.offline-search__result--active') ||
          searchResults.querySelector('.offline-search__result');
        if (link) {
          event.preventDefault();
          window.location.href = link.getAttribute('href');
        }
      }
    });

    searchModal.addEventListener('click', function (event) {
      if (event.target.closest('[data-search-close]')) {
        closeSearch();
      }
    });

    document.body.appendChild(searchModal);
  }

  function setupSearch() {
    toArray(document.querySelectorAll('.rp-search-button, .rp-search-button--mobile')).forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        openSearch();
      });
    });

    window.addEventListener('keydown', function (event) {
      var key = (event.key || '').toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        if (searchModal && !searchModal.hidden) {
          closeSearch();
        } else {
          openSearch();
        }
        return;
      }
      if (event.key === 'Escape' && searchModal && !searchModal.hidden) {
        closeSearch();
      }
    });
  }

  // ---------- 版本下拉（离线包只有当前版） ----------

  function setupVersionSelect() {
    toArray(document.querySelectorAll('.doc-version-select__control')).forEach(function (select) {
      select.disabled = true;
      // 站点上的 :disabled 样式带 cursor: progress，看着像在加载；
      // 离线包里它只是「只有这一版」，换成not-allowed 更贴切
      select.style.cursor = 'not-allowed';
      select.setAttribute('title', LANG.indexOf('en') === 0
        ? 'This offline bundle contains one version only'
        : '离线包仅包含当前版本');
      var label = select.closest('.doc-version-select');
      if (label) {
        var hint = document.createElement('span');
        hint.className = 'doc-version-select__hint offline-version-hint';
        hint.style.color = 'var(--rp-c-text-3)';
        hint.style.fontSize = '0.75rem';
        hint.textContent = LANG.indexOf('en') === 0 ? 'offline' : '离线版';
        label.appendChild(hint);
      }
    });
  }

  // ---------- 启动 ----------

  function boot() {
    setupTheme();
    setupSidebarGroups();
    setupDrawers();
    setupCodeBlocks();
    setupPromptCards();
    setupScrollSpy();
    setupSearch();
    setupVersionSelect();
    setupDiagrams();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
