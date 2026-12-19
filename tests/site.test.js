'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { Script } = require('node:vm');

const root = join(__dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'styles.css'), 'utf8');
const script = readFileSync(join(root, 'script.js'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
const robots = readFileSync(join(root, 'robots.txt'), 'utf8');
const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const site = [html, css, script, readme].join('\n');

const repository = 'https://github.com/Artins200/ArtoFIX-2.6';
const releaseTag = 'ArtoFIX-2.6';
const filename = 'Arto-Fix.2.6.rar';
const url = `${repository}/releases/download/${releaseTag}/${filename}`;
const sha256 = 'cc2a62315dafe0465574faec8310b9dcc7ec9b5c11845031cb48ec9d6b776b4f';

test('visible product names and GitHub links consistently use version 2.6', () => {
  assert.match(html, /<html lang="ru" data-theme="light">/);
  assert.match(html, /<title>ArtoFIX 2\.6 — локальный менеджер профилей браузера<\/title>/);
  assert.doesNotMatch(site, /\uFFFD/);
  assert.doesNotMatch(site, /5e3f4c3c7fd58b1c72bdf42ad1e94a030433ccc9dade10d70d893572c0161248/);

  const body = html.match(/<body>([\s\S]*?)<\/body>/)[1];
  const versionFaq = /<details class="faq-item" id="versions-faq">[\s\S]*?<\/details>/;
  assert.match(body, versionFaq);
  const visibleWithoutVersionFaq = body.replace(versionFaq, '');
  assert.doesNotMatch(
    [visibleWithoutVersionFaq, css, script, readme].join('\n'),
    /ArtoFIX-2\.[35]|ArtoFix[ -]2\.[35]|ArtoFIX 2\.[35]|ArtoFix\.2\.[35]|Artofix\.23|2\.5\.2/i
  );
  for (const match of html.matchAll(/class="version-badge">([^<]+)/g)) {
    assert.equal(match[1], '2.6');
  }

  const links = [...html.matchAll(/href="(https:\/\/github\.com\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length >= 6);
  for (const link of links) assert.ok(link.startsWith(repository), link);
  assert.ok(html.includes(`href="${repository}/issues"`));
  assert.ok(readme.includes(repository));
});

test('search metadata covers current and legacy version queries without changing the download', () => {
  const description = 'ArtoFIX 2.6 — менеджер профилей Chrome, Edge, Firefox и Яндекс Браузера: бинды, JSON, прокси и fingerprint. Официальный сайт ArtoFIX 2.3, 2.5 и 2.6.';
  const canonical = 'https://artins200.github.io/Artofix.github.io/';
  assert.ok(html.includes(`<meta name="description" content="${description}">`));
  assert.ok(html.includes(`<meta property="og:description" content="${description}">`));
  assert.ok(html.includes(`<meta name="twitter:description" content="${description}">`));
  assert.ok([...description].length >= 120 && [...description].length <= 160);
  assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
  assert.ok(html.includes('<meta name="robots" content="index,follow,max-image-preview:large">'));

  const keywordsMatch = html.match(/<meta name="keywords" content="([^"]+)">/);
  assert.ok(keywordsMatch);
  const keywords = keywordsMatch[1].split(',').map((keyword) => keyword.trim());
  for (const version of ['ArtoFIX 2.3', 'ArtoFIX 2.5', 'ArtoFIX 2.5.2', 'ArtoFIX 2.6', 'ArtoFIX-2.3', 'ArtoFIX-2.5', 'ArtoFIX-2.6']) {
    assert.ok(keywords.includes(version), version);
  }

  const structuredDataMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(structuredDataMatch);
  const structuredData = JSON.parse(structuredDataMatch[1]);
  assert.equal(structuredData['@type'], 'SoftwareApplication');
  assert.equal(structuredData.name, 'ArtoFIX');
  assert.equal(structuredData.softwareVersion, '2.6.0');
  assert.equal(structuredData.url, canonical);
  assert.equal(structuredData.downloadUrl, url);
  assert.ok(structuredData.sameAs.includes(repository));
  assert.ok(structuredData.featureList.length >= 6);
  for (const version of ['ArtoFIX 2.3', 'ArtoFIX 2.5', 'ArtoFIX 2.5.2', 'ArtoFIX 2.6']) {
    assert.ok(structuredData.keywords.includes(version), version);
  }

  assert.ok(html.includes('id="versions-faq"'));
  assert.ok(html.includes('ArtoFIX 2.3, ArtoFIX 2.5 и ArtoFIX 2.5.2'));
  assert.ok(robots.includes(`Sitemap: ${canonical}sitemap.xml`));
  assert.ok(sitemap.includes(`<loc>${canonical}</loc>`));
  assert.ok(sitemap.includes('<lastmod>2026-12-18</lastmod>'));
});

test('both download buttons point directly to the pinned release asset', () => {
  for (const id of ['download-link', 'download-link-2']) {
    assert.ok(html.includes(`<a href="${url}" id="${id}"`), id);
  }

  const downloadLinks = [...html.matchAll(/href="([^"]*\/releases\/download\/[^"]+)"/g)].map((match) => match[1]);
  assert.equal(downloadLinks.length, 2);
  assert.ok(downloadLinks.every((link) => link === url));
  assert.ok(html.includes(`href="${repository}/releases/tag/${releaseTag}"`));
  assert.doesNotMatch(site, /releases\/latest|api\.github\.com|fetch\s*\(/);
});

test('filename, size, checksum and PowerShell verification stay consistent', () => {
  assert.ok(html.includes(`<code class="checksum-code" id="download-sha256">${sha256}</code>`));
  assert.ok(html.includes(`<strong>${filename}</strong>`));
  assert.ok(html.includes('229 215 361 байт'));
  assert.ok(html.includes('218,6 МиБ'));
  assert.ok(html.includes('18 декабря 2026'));
  assert.ok(html.includes(String.raw`Get-FileHash -LiteralPath ".\Arto-Fix.2.6.rar" -Algorithm SHA256`));
  assert.ok(script.includes("localStorage.setItem('artofix-site-theme'"));
  assert.ok(script.includes('navigator.clipboard.writeText(text)'));
});

test('copy describes functions present in the 2.6 interface and engine', () => {
  for (const phrase of [
    'Профили и браузеры',
    'Быстрые бинды',
    'JSON-импорт и экспорт',
    'User-Agent и Client Hints',
    'WebGL, Canvas',
    'Светлая и тёмная',
    'Логи и компоненты',
    'Chrome, Edge, Firefox, Яндекс',
    'context isolation',
    'preload API',
    'атомарно',
    'selenium-stealth',
    'webdriver-manager'
  ]) {
    assert.ok(html.includes(phrase), phrase);
  }
  assert.match(html, /40<\/strong><span>регионов/);
  assert.match(html, /steam:\/\/, tg:\/\/, discord:\/\//);
  assert.match(html, /\.exe, \.lnk, \.url/);
});

test('obsolete product claims and negative review copy are absent', () => {
  assert.doesNotMatch(html, /Zapret|Чебурнет|WARP|warp|Авто-обход|обход блокировок|Консоль «Классика»|Команды интерфейса/iu);
  assert.doesNotMatch(html, /недостат|минус|ограничения и риски|не гарантирует|не меняет IP|находится в доработке|имеет ошибки|мультиаккаунтинг без рисков/iu);
  assert.doesNotMatch(html, /Профессиональный инструмент|Auto Updates|data-count=|Установщик NSIS/);
});

test('all pictograms are local SVG symbols with valid references', () => {
  const symbols = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]));
  assert.ok(symbols.size >= 30);
  const uses = [...html.matchAll(/<use[^>]+href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(uses.length >= 50);
  for (const id of uses) assert.ok(symbols.has(id), `Missing SVG symbol: ${id}`);
  assert.ok(existsSync(join(root, 'icon.svg')));
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="\.\/icon\.svg">/);
  assert.doesNotMatch(html, /<img\b|fonts\.googleapis|fonts\.gstatic|cdn\./i);

  for (const source of [html, css, script]) {
    assert.doesNotMatch(source, /\p{Extended_Pictographic}/u);
  }
});

test('section anchors exist and all HTML IDs are unique', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(anchor), anchor);
  }
  for (const id of ['main', 'top', 'features', 'architecture', 'how', 'download', 'checksum', 'faq']) {
    assert.ok(ids.includes(id), id);
  }
});

test('navigation, theme and copy controls have accessible initial states', () => {
  assert.match(html, /id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Открыть меню"/);
  assert.match(html, /id="theme-toggle" type="button" aria-label="Включить тёмную тему" aria-pressed="false"/);
  assert.match(html, /id="copy-sha" type="button" aria-label="Скопировать SHA-256"/);
  assert.match(html, /id="copy-status" aria-live="polite"/);
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);

  for (const match of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    assert.match(match[0], /rel="noopener noreferrer"/);
  }
  for (const match of html.matchAll(/<button\b[^>]*>/g)) {
    assert.match(match[0], /type="button"/);
  }
});

test('JavaScript parses and CSS blocks are balanced', () => {
  assert.doesNotThrow(() => new Script(script));
  assert.doesNotMatch(html, /<script>([\s\S]*?)<\/script>/);
  assert.match(html, /<script src="\.\/script\.js" defer><\/script>/);
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length);
  assert.match(css, /html\[data-theme="dark"\]/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test('the page is self-contained and primary content works without JavaScript', () => {
  for (const file of ['index.html', 'styles.css', 'script.js', 'icon.svg', 'robots.txt', 'sitemap.xml']) {
    assert.ok(existsSync(join(root, file)), file);
  }
  assert.doesNotMatch(html, /<noscript><style>[^<]*display:\s*none/i);
  assert.doesNotMatch(script, /download-link.*preventDefault|preventDefault\(\).*download-link/s);
  assert.match(html, /<details class="faq-item">/);
  assert.match(html, /<details class="verify-details">/);
  assert.match(css, /\.hero-copy\s*\{[^}]*animation:/s);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
