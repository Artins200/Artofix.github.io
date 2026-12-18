(() => {
  'use strict';

  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const themeLabel = document.getElementById('theme-label');
  const themeColor = document.getElementById('theme-color');
  const menuToggle = document.getElementById('menu-toggle');
  const menuIcon = document.getElementById('menu-icon');
  const siteNav = document.getElementById('site-nav');

  function storedTheme() {
    try {
      const value = localStorage.getItem('artofix-site-theme');
      return value === 'dark' || value === 'light' ? value : null;
    } catch (_) {
      return null;
    }
  }

  function setTheme(theme, persist) {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    themeIcon.setAttribute('href', dark ? '#i-sun' : '#i-moon');
    themeLabel.textContent = dark ? 'Светлая' : 'Тёмная';
    themeToggle.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
    themeToggle.setAttribute('aria-pressed', String(dark));
    themeColor.setAttribute('content', dark ? '#202526' : '#f2f3f0');

    if (persist) {
      try {
        localStorage.setItem('artofix-site-theme', dark ? 'dark' : 'light');
      } catch (_) {
        // Тема продолжает работать для текущей страницы.
      }
    }
  }

  const systemTheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  setTheme(storedTheme() || systemTheme, false);

  themeToggle.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });

  function setMenu(open, returnFocus) {
    siteNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menuIcon.setAttribute('href', open ? '#i-close' : '#i-menu');
    if (!open && returnFocus) menuToggle.focus();
  }

  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true', false);
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false, false));
  });

  document.addEventListener('click', (event) => {
    if (menuToggle.getAttribute('aria-expanded') === 'true' && !event.target.closest('.titlebar')) {
      setMenu(false, false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false, true);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 960 && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false, false);
    }
  });

  const copyButton = document.getElementById('copy-sha');
  const copyIcon = document.getElementById('copy-icon');
  const copyLabel = document.getElementById('copy-label');
  const copyStatus = document.getElementById('copy-status');
  const checksum = document.getElementById('download-sha256');
  let copyResetTimer = null;

  function fallbackCopy(text) {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '-1000px';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }
    field.remove();
    return copied;
  }

  function selectChecksum() {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(checksum);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function resetCopyButton() {
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      copyButton.classList.remove('is-copied');
      copyIcon.setAttribute('href', '#i-copy');
      copyLabel.textContent = 'Копировать';
      copyButton.setAttribute('aria-label', 'Скопировать SHA-256');
      copyStatus.textContent = 'Сумма относится к файлу Arto-Fix.2.6.rar из релиза ArtoFIX-2.6.';
    }, 2600);
  }

  copyButton.addEventListener('click', async () => {
    const text = checksum.textContent.trim();
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }

    if (!copied) copied = fallbackCopy(text);
    window.clearTimeout(copyResetTimer);

    if (copied) {
      copyButton.classList.add('is-copied');
      copyIcon.setAttribute('href', '#i-check');
      copyLabel.textContent = 'Скопировано';
      copyButton.setAttribute('aria-label', 'SHA-256 скопирован');
      copyStatus.textContent = 'SHA-256 скопирован в буфер обмена.';
    } else {
      selectChecksum();
      copyIcon.setAttribute('href', '#i-check');
      copyLabel.textContent = 'Выделено';
      copyStatus.textContent = 'Хеш выделен. Используйте копирование из контекстного меню.';
    }

    resetCopyButton();
  });
})();
