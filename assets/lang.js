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
  var dict = {}, page = (window.I18N || {})[lang] || {};
  [COMMON[lang] || {}, page].forEach(function (d) { for (var k in d) dict[norm(k)] = d[k]; });
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function find(s) { var k = norm(s); return k && Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : null; }
  // In Hebrew only the translated words turn right-to-left; the page's layout stays as it is.
  function turn(el) { if (lang === 'he' && el && el.nodeType === 1 && !/^(OPTION|TITLE|svg|text|textPath)$/i.test(el.tagName)) el.setAttribute('dir', 'rtl'); }
  function text(n) {
    var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    var v = find(n.nodeValue); if (v === null || v === norm(n.nodeValue)) return;
    n.nodeValue = n.nodeValue.match(/^\s*/)[0] + v + n.nodeValue.match(/\s*$/)[0]; turn(p);
  }
  function attrs(el) {
    ATTRS.forEach(function (a) { var s = el.getAttribute(a); if (s) { var v = find(s); if (v !== null && v !== s) el.setAttribute(a, v); } });
    if (el.hasAttribute('placeholder')) turn(el);
    // a whole sentence with tags inside it: <p data-i18n> is looked up by its inner HTML
    if (el.hasAttribute('data-i18n')) { var v = find(el.innerHTML); if (v !== null && v !== el.innerHTML) { el.innerHTML = v; turn(el); } }
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 || n.hasAttribute('data-no-i18n')) return;
    attrs(n); for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  var doc = document.documentElement;
  if (lang !== 'en') {
    doc.lang = lang; doc.classList.add('lang-' + lang);
    var t = find(document.title); if (t) document.title = t;
    walk(document.body);
    new MutationObserver(function (all) {
      all.forEach(function (m) {
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else [].forEach.call(m.addedNodes, walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  var box = document.createElement('nav'); box.className = 'langs'; box.setAttribute('data-no-i18n', ''); box.setAttribute('aria-label', (COMMON[lang] || {}).Language || 'Language'); box.dir = 'ltr';
  Object.keys(NAMES).forEach(function (k) {
    var a = document.createElement('a'), u = new URL(location.href); u.searchParams.set('lang', k);
    a.href = u.pathname + u.search + u.hash; a.textContent = NAMES[k]; a.lang = k; if (k === lang) a.setAttribute('aria-current', 'true'); box.appendChild(a);
  });
  var css = document.createElement('style');
  css.textContent = '.langs{position:absolute;z-index:60;top:var(--lang-top,10px);right:var(--lang-right,12px);display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(18,14,28,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font:650 13px/1.2 system-ui,"Segoe UI",sans-serif}.langs a{display:block;padding:7px 10px 8px;border-radius:999px;color:#fff;text-decoration:none}.langs a:hover{background:rgba(255,255,255,.16)}.langs a[aria-current]{background:#fff;color:#17121F}';
  document.head.appendChild(css); document.body.appendChild(box);
})();
