// English is in the page. Hebrew and Russian come from the page's own dictionary (window.I18N = { he: {...}, ru: {...} },
// keyed by the exact English text). The choice is saved, so it follows the visitor to every page of the site.
(function () {
  var NAMES = { en: 'English', he: 'עברית', ru: 'Русский' };
  var COMMON = {
    he: { 'Made by Rōnin': 'נבנה על ידי Rōnin', 'Portfolio': 'תיק עבודות', 'Email': 'מייל', 'Back to the top': 'חזרה למעלה', 'Doesn’t load?': 'לא נטען?', 'Open Ko-fi': 'לפתוח את Ko-fi', 'Buy me a coffee': 'להזמין אותי לקפה', 'Buy Rōnin a coffee on Ko-fi': 'להזמין את Rōnin לקפה ב-Ko-fi', 'Language': 'שפה' },
    ru: { 'Made by Rōnin': 'Проект Rōnin', 'Portfolio': 'Портфолио', 'Email': 'Почта', 'Back to the top': 'Наверх', 'Doesn’t load?': 'Не загружается?', 'Open Ko-fi': 'Открыть Ko-fi', 'Buy me a coffee': 'Угостить меня кофе', 'Buy Rōnin a coffee on Ko-fi': 'Угостить Rōnin кофе на Ko-fi', 'Language': 'Язык' }
  };
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'data-tip'];
  var q = new URLSearchParams(location.search).get('lang'), lang = 'en';
  try { if (NAMES[q]) localStorage.setItem('lang', q); lang = localStorage.getItem('lang') || 'en'; } catch (e) { if (NAMES[q]) lang = q; }
  if (!NAMES[lang]) lang = 'en';
  // your own wording lives in edits.json beside this file: { page: { en: { original: new }, he: {...}, ru: {...} } }
  var page = location.pathname.replace(/[^\/]*$/, '').split('/').filter(Boolean).pop() || '';
  var words = (window.I18N || {})[lang] || {}, dict = {}, edits = {}, has = Object.prototype.hasOwnProperty;
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function build() {
    var mine = edits[page] || {};
    dict = {};
    [lang === 'en' ? {} : mine.en, COMMON[lang], words, mine[lang]].forEach(function (d) { for (var k in d || {}) dict[norm(k)] = d[k]; });
  }
  function find(s) { var k = norm(s); return k && has.call(dict, k) ? dict[k] : null; }
  // what each text was before it was swapped, so it can be swapped again
  var texts = new WeakMap(), tags = new WeakMap();
  function source(map, key, part, now) { var m = map.get(key), r = m && m[part]; return r && r.out === now ? r.src : now; }
  function keep(map, key, part, src, out) { var m = map.get(key); if (!m) map.set(key, m = {}); m[part] = { src: src, out: out }; }
  function text(n) {
    var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    var now = n.nodeValue; if (!norm(now)) return;
    var src = source(texts, n, 't', now), v = find(src), out = v === null || v === norm(src) ? src : src.match(/^\s*/)[0] + v + src.match(/\s*$/)[0];
    if (out !== now) n.nodeValue = out;
    keep(texts, n, 't', src, out);
  }
  function attrs(el) {
    ATTRS.forEach(function (a) {
      var now = el.getAttribute(a); if (!now) return;
      var src = source(tags, el, a, now), v = find(src), out = v === null ? src : v;
      if (out !== now) el.setAttribute(a, out);
      keep(tags, el, a, src, out);
    });
    // a whole sentence with tags inside it: <p data-i18n> is looked up by its inner HTML
    if (el.hasAttribute('data-i18n')) {
      var now = el.innerHTML, src = source(tags, el, 'html', now), v = find(src), out = v === null ? src : v;
      if (out !== now) el.innerHTML = out;
      keep(tags, el, 'html', src, el.innerHTML);
    }
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 || n.hasAttribute('data-no-i18n')) return;
    attrs(n); for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  var doc = document.documentElement, title = document.title, watching = false;
  function apply() {
    build();
    document.title = find(title) || title;
    walk(document.body);
    dispatchEvent(new Event('words'));   // for text a page's script has cut into pieces
    if (watching) return;
    watching = true;
    new MutationObserver(function (all) {
      all.forEach(function (m) {
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else [].forEach.call(m.addedNodes, walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (lang !== 'en') { doc.lang = lang; doc.classList.add('lang-' + lang); if (lang === 'he') doc.dir = 'rtl'; apply(); }
  var mineUrl = new URL('edits.json', document.currentScript.src).href;
  fetch(mineUrl, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    edits = d || {}; if (edits[page]) apply();
  }).catch(function () {});
  // for the text editor that runs on your own computer
  window.SiteText = {
    page: page, lang: lang, norm: norm, words: words, common: COMMON,
    edits: function () { return edits; }, walk: walk, set: function (d) { edits = d; apply(); },
    ofText: function (n) { return source(texts, n, 't', n.nodeValue); },
    ofAttr: function (el, a) { return source(tags, el, a, a === 'html' ? el.innerHTML : el.getAttribute(a)); }
  };
  var box = document.createElement('nav'); box.className = 'langs'; box.setAttribute('data-no-i18n', ''); box.setAttribute('aria-label', (COMMON[lang] || {}).Language || 'Language'); box.dir = 'ltr';
  Object.keys(NAMES).forEach(function (k) {
    var a = document.createElement('a'), u = new URL(location.href); u.searchParams.set('lang', k);
    a.href = u.pathname + u.search + u.hash; a.textContent = NAMES[k]; a.lang = k; if (k === lang) a.setAttribute('aria-current', 'true'); box.appendChild(a);
  });
  var css = document.createElement('style');
  css.textContent = '.langs{position:absolute;z-index:60;top:var(--lang-top,10px);right:var(--lang-right,12px);display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(18,14,28,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font:650 13px/1.2 system-ui,"Segoe UI",sans-serif}.langs a{display:block;padding:7px 10px 8px;border-radius:999px;color:#fff;text-decoration:none}html[dir=rtl] .langs{right:auto;left:var(--lang-right,12px)}.langs a:hover{background:rgba(255,255,255,.16)}.langs a[aria-current]{background:#fff;color:#17121F}@media (max-width:899px){.langs{background:rgba(18,14,28,.34);padding:2px;font-size:11px}.langs a{display:none;padding:4px 9px 5px}.langs a[aria-current]{display:block;background:none;color:#fff}.langs a[aria-current]::after{content:" ▾"}.langs.open a{display:block}.langs.open{background:rgba(18,14,28,.9)}.langs.open a[aria-current]{background:#fff;color:#17121F}.langs.open a[aria-current]::after{content:none}}';
  document.head.appendChild(css); document.body.appendChild(box);
  // Changing language: the page loads again underneath a cross-fade, at the same place.
  // A page can keep what the visitor did: add it to event.detail on 'langswap', read window.LangSwap on arrival.
  var swap = null;
  try { swap = JSON.parse(sessionStorage.getItem('swap')); sessionStorage.removeItem('swap'); } catch (e) {}
  if (swap && Date.now() - swap.t > 15000) swap = null;
  window.LangSwap = swap && swap.state;
  // places are measured with nothing stuck to the screen, so they mean the same before and after
  function tops() {
    doc.classList.add('measure');
    var all = [].map.call(document.querySelectorAll('section'), function (el) { var r = el.getBoundingClientRect(); return r.height ? { top: r.top + scrollY, height: r.height } : null; });
    var max = doc.scrollHeight - innerHeight;
    doc.classList.remove('measure');
    return { all: all, max: max };
  }
  function place() {
    var y = scrollY, m = tops(), at = { i: -1, f: m.max > 0 ? y / m.max : 0 };
    m.all.forEach(function (s, i) { if (s && s.top <= y + 2) { at.i = i; at.part = (y - s.top) / s.height; } });
    return at;
  }
  function back(at) {
    var m = tops(), s = m.all[at.i];
    window.scrollTo({ top: s ? s.top + at.part * s.height : at.f * m.max, behavior: 'instant' });
  }
  if (swap) {
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    var moved = false, mine = function () { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { addEventListener(n, mine, { once: true, passive: true }); });
    var again = function () { if (!moved) back(swap.at); };
    // once now (before the first picture), again when the page's own scripts have built their parts
    again(); document.addEventListener('DOMContentLoaded', again); addEventListener('load', function () { again(); setTimeout(again, 120); });
  }
  function go(to, url) {
    var keep = { t: Date.now(), at: place(), state: {} };
    dispatchEvent(new CustomEvent('langswap', { detail: keep.state }));
    try { sessionStorage.setItem('swap', JSON.stringify(keep)); localStorage.setItem('lang', to); } catch (e) {}
    if ('onpagereveal' in window || matchMedia('(prefers-reduced-motion: reduce)').matches) return location.replace(url);
    doc.classList.add('leaving'); setTimeout(function () { location.replace(url); }, 170);
  }
  addEventListener('pageshow', function (e) { if (e.persisted) doc.classList.remove('leaving'); });
  addEventListener('pageswap', function (e) { var on; try { on = sessionStorage.getItem('swap'); } catch (x) {} if (e.viewTransition && !on) e.viewTransition.skipTransition(); });
  box.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (a.getAttribute('aria-current')) { e.preventDefault(); if (matchMedia('(max-width: 899px)').matches) box.classList.toggle('open'); return; }
    e.preventDefault(); go(a.lang, a.href);
  });
  // phones: one quiet word in the corner; touch it to see the others
  document.addEventListener('click', function (e) { if (!box.contains(e.target)) box.classList.remove('open'); });
})();
