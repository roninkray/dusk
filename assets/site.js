/* Dusk website: one scrolling page, four playgrounds that behave like the app, and the tip sheet.
   No network calls, except the Ko-fi panel, and only after "Buy me a coffee" is pressed. */
(function () {
"use strict";

// Tips (Ko-fi). The links in the page already point here, so they work without JavaScript too.
const TIP_URL = "https://ko-fi.com/RoninKr";
const KOFI_EMBED = "https://ko-fi.com/roninkr/?hidefeed=true&widget=true&embed=true&preview=true";
// Real quotes only, with the person's OK: { text: "…", name: "First name" }. Empty = the row stays hidden.
const QUOTES = [];

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touchy = matchMedia("(hover: none)").matches;
const ico = (n, c) => '<svg class="ico' + (c ? " " + c : "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function frag(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const later = (ms, f) => setTimeout(f, reduce ? Math.min(ms, 30) : ms);
// a word of feedback floating up from a point inside host
function chip(host, x, y, html, ms) {
  const c = frag('<div class="chip">' + html + "</div>"), w = host.clientWidth;
  c.style.left = (w > 200 ? clamp(x, 100, w - 100) : x) + "px"; c.style.top = Math.max(y, 50) + "px";
  host.appendChild(c); setTimeout(() => c.remove(), ms || 1800);
}
function rel(host, cx, cy) { const r = host.getBoundingClientRect(); return [cx - r.left, cy - r.top]; }
const hhmm = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");

/* ---------------- app icons (drawn, simplified) ---------------- */
const APP = {
  calc: '<svg viewBox="0 0 40 40"><rect x="7" y="4" width="26" height="32" rx="4" fill="#5b6270"/><rect x="10" y="7" width="20" height="7" rx="1.5" fill="#57d3f5"/><g fill="#c9ced8"><rect x="10" y="17" width="5" height="4" rx="1"/><rect x="17.5" y="17" width="5" height="4" rx="1"/><rect x="10" y="23" width="5" height="4" rx="1"/><rect x="17.5" y="23" width="5" height="4" rx="1"/><rect x="10" y="29" width="5" height="4" rx="1"/><rect x="17.5" y="29" width="5" height="4" rx="1"/></g><rect x="25" y="17" width="5" height="16" rx="1" fill="#2a5bd8"/></svg>',
  notepad: '<svg viewBox="0 0 40 40"><rect x="8" y="6" width="24" height="30" rx="3" fill="#45b8f0"/><rect x="8" y="31" width="24" height="5" rx="2" fill="#c0703a"/><g stroke="#1f5f9a" stroke-width="2" stroke-linecap="round"><path d="M13 14h14M13 19h14M13 24h14"/></g><g fill="#2a62a8"><circle cx="13" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="23" cy="6" r="2"/><circle cx="28" cy="6" r="2"/></g></svg>',
  paint: '<svg viewBox="0 0 40 40"><path d="M20 6C11 6 5 12 5 20c0 7 6 13 13 13 3 0 3-2 2-4-1-1.5 0-3.5 2-3.5h4c5 0 9-3 9-8C35 11 28 6 20 6z" fill="#46a6ff"/><circle cx="12" cy="18" r="3" fill="#ffcf3a"/><circle cx="17" cy="11.5" r="3" fill="#ff5a5a"/><circle cx="25" cy="11.5" r="3" fill="#43d17a"/><path d="M31 14l-9 15" stroke="#9a6b3a" stroke-width="3" stroke-linecap="round"/><path d="M21 28l-2 5 4-3z" fill="#333"/></svg>',
  snip: '<svg viewBox="0 0 40 40"><rect x="6" y="6" width="22" height="22" rx="3" fill="#fff" stroke="#d9dde6" stroke-width="1.5"/><path d="M6 13h22M13 6v22" stroke="#e8505b" stroke-width="2.4" stroke-dasharray="3 2.4"/><circle cx="26" cy="29" r="4" fill="none" stroke="#2a6fe0" stroke-width="2.4"/><circle cx="33" cy="22" r="4" fill="none" stroke="#2a6fe0" stroke-width="2.4"/><path d="M28.5 26l6-9M30 32l-9-7" stroke="#2a6fe0" stroke-width="2"/></svg>',
  terminal: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="25" rx="3" fill="#2b2d33"/><rect x="4" y="8" width="32" height="5" rx="2" fill="#4a4d57"/><path d="M10 18l5 4-5 4" fill="none" stroke="#e8e8ee" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 27h10" stroke="#e8e8ee" stroke-width="2.4" stroke-linecap="round"/></svg>',
  folder: '<svg viewBox="0 0 40 40"><path d="M4 11a3 3 0 0 1 3-3h8l3 3h15a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f5b81f"/><rect x="4" y="15" width="32" height="18" rx="3" fill="#ffd257"/><rect x="13" y="26" width="14" height="4" rx="1.5" fill="#2a7de0"/></svg>',
  settings: '<svg viewBox="0 0 40 40"><g transform="translate(20 20)"><circle r="12" fill="#7b8696"/><g fill="#7b8696">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<rect x="-3" y="-16" width="6" height="8" rx="1.5" transform="rotate(' + a + ')"/>').join("") + '</g><circle r="6.5" fill="#2a7de0"/><circle r="3.5" fill="#e9eef6"/></g></svg>',
  sticky: '<svg viewBox="0 0 40 40"><path d="M7 7h26v18l-8 8H7z" fill="#ffd93b"/><path d="M33 25h-8v8z" fill="#4a4320"/></svg>',
  clock: '<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="14" fill="#e9ebf0" stroke="#606775" stroke-width="3"/><path d="M20 12v9l6 4" stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 21l-5 6" stroke="#e33" stroke-width="1.6"/></svg>',
  start: '<svg viewBox="0 0 40 40"><rect x="7" y="7" width="12" height="12" rx="1.5" fill="#3aa0ff"/><rect x="21" y="7" width="12" height="12" rx="1.5" fill="#56b4ff"/><rect x="7" y="21" width="12" height="12" rx="1.5" fill="#2a8af0"/><rect x="21" y="21" width="12" height="12" rx="1.5" fill="#3aa0ff"/></svg>',
  edge: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#1a8ad8"/><path d="M8 22c2-9 13-12 20-7 3 2 3 7-2 7h-9c0 5 6 8 14 5-3 5-9 7-14 5-5-2-9-6-9-10z" fill="#4fd38a"/></svg>'
};
const APPNAME = { calc: "Calculator", notepad: "Notepad", paint: "Paint", snip: "Snipping Tool", terminal: "Terminal", folder: "File Explorer", settings: "Settings", sticky: "Sticky Notes", clock: "Clock", edge: "Edge" };

/* ---------------- the sky, painted from the scroll ---------------- */
const STOPS = [["#2a2f6e", "#6d4a92", "#f08f7e"], ["#1d2160", "#4b3683", "#c8657f"], ["#12164a", "#2b2568", "#7a4683"], ["#080b26", "#141640", "#33285c"]];
const hex2 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
function mix(a, b, t) { const x = hex2(a), y = hex2(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
function skyAt(p) {
  const q = clamp(p, 0, 1) * (STOPS.length - 1), k = Math.min(Math.floor(q), STOPS.length - 2), t = q - k;
  return STOPS[k].map((c, j) => mix(c, STOPS[k + 1][j], t));
}
(function stars() {
  const host = $(".stars"); let s = 7;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let h = "";
  for (let i = 0; i < 110; i++) { const z = rnd(); h += '<i style="left:' + (rnd() * 100).toFixed(2) + "%;top:" + (rnd() * 100).toFixed(2) + "%;opacity:" + (0.25 + z * 0.75).toFixed(2) + ";transform:scale(" + (0.5 + z).toFixed(2) + ')"></i>'; }
  host.innerHTML = h;
})();
const root = document.documentElement;
let skyQueued = false;
function paintSky() {
  skyQueued = false;
  const max = Math.max(1, root.scrollHeight - innerHeight), p = clamp(scrollY / max, 0, 1), c = skyAt(p);
  root.style.setProperty("--s1", c[0]); root.style.setProperty("--s2", c[1]); root.style.setProperty("--s3", c[2]);
  root.style.setProperty("--stars", p.toFixed(3));
  root.style.setProperty("--set", (p * 58).toFixed(2));
}
addEventListener("scroll", () => { if (!skyQueued) { skyQueued = true; requestAnimationFrame(paintSky); } }, { passive: true });
addEventListener("resize", paintSky);
paintSky();

/* ---------------- sections, the dots, the keys ---------------- */
const secs = $$(".sec"), dotsOl = $(".dots ol");
dotsOl.innerHTML = secs.map((s, i) => '<li><a href="#' + s.id + '" data-i="' + i + '"><span>' + esc(s.dataset.name) + "</span><i></i></a></li>").join("");
const dots = $$("a", dotsOl);
let activeId = null;
const enter = {}, leave = {};
function setActive(id) {
  if (id === activeId) return;
  const old = activeId; activeId = id;
  dots.forEach(a => { if (a.hash === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  if (old && leave[old]) leave[old]();
  if (enter[id]) enter[id]();
}
const io = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
}, { rootMargin: "-45% 0px -50% 0px" });
secs.forEach(s => io.observe(s));
function goTo(i) {
  i = clamp(i, 0, secs.length - 1);
  secs[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", "#" + secs[i].id);
}
dotsOl.addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); goTo(+a.dataset.i); const h = $("h1,h2", secs[+a.dataset.i]); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
const typing = t => t && t.closest && t.closest("input,textarea,select,video,[contenteditable],[role=slider],[data-nokeys]");
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (document.querySelector("dialog[open]") || typing(e.target)) return;
  const k = e.key; if (["ArrowDown", "PageDown", "ArrowUp", "PageUp"].indexOf(k) < 0) return;
  const cur = Math.max(0, secs.findIndex(s => s.id === activeId)), s = secs[cur], r = s.getBoundingClientRect();
  if (r.height > innerHeight + 4) return; // a tall section scrolls normally
  e.preventDefault();
  goTo(cur + (k === "ArrowDown" || k === "PageDown" ? 1 : -1));
});

/* ---------------- hints: one step at a time, ticked off as you go ---------------- */
const live = $("#live");
function Hints(id, stage) {
  const box = $('[data-hints="' + id + '"]'), items = $$("li", box), n = $(".hints-n", box), done = {};
  let items0 = items.slice();
  if (touchy) items0 = items.filter(li => { if (li.hasAttribute("data-mouse-only")) { li.remove(); return false; } if (li.dataset.touch) li.textContent = li.dataset.touch; return true; });
  items.length = 0; items0.forEach(li => items.push(li));
  const coach = frag('<div class="coach" aria-hidden="true">' + ico("hand") + "<span></span></div>");
  stage.appendChild(coach);
  let okT = 0;
  function draw(justKey) {
    const now = items.find(li => !done[li.dataset.step]);
    let seenNow = false, nextSet = false;
    items.forEach(li => {
      const k = li.dataset.step;
      li.classList.remove("now", "later", "next", "just");
      if (done[k]) { li.classList.add("done"); if (k === justKey) li.classList.add("just"); return; }
      li.classList.remove("done");
      if (li === now) { li.classList.add("now"); seenNow = true; }
      else { li.classList.add("later"); if (seenNow && !nextSet) { li.classList.add("next"); nextSet = true; } }
    });
    const count = items.filter(li => done[li.dataset.step]).length;
    n.textContent = count + " / " + items.length;
    box.classList.toggle("all", !now);
    return now;
  }
  function coachSay(text, ok) {
    coach.classList.add("swap");
    setTimeout(() => {
      $("span", coach).textContent = text; coach.classList.toggle("ok", !!ok);
      $("use", coach).setAttribute("href", ok ? "#i-check" : "#i-hand");
      coach.classList.remove("swap", "gone");
    }, reduce ? 0 : 160);
  }
  const first = draw(); coachSay(first ? first.textContent : "");
  return {
    done(k) {
      if (done[k] || !items.some(li => li.dataset.step === k)) return;
      done[k] = true;
      const now = draw(k), li = items.find(x => x.dataset.step === k);
      const cheers = ["Nice.", "That's it.", "Yes!", "Good.", "Lovely."];
      coachSay(cheers[Object.keys(done).length % cheers.length], true);
      clearTimeout(okT);
      okT = setTimeout(() => { if (now) coachSay(now.textContent); else { coachSay("You've got it. Keep playing.", true); okT = setTimeout(() => coach.classList.add("gone"), 2600); } }, 1300);
      if (activeId === id) live.textContent = "Done: " + li.textContent + (now ? " Next: " + now.textContent : " All done here.");
    },
    is: k => !!done[k]
  };
}

/* ---------------- shared bits ---------------- */
const cell = (label, inner, cls, attrs) => '<div class="cell ' + (cls || "") + '"' + (attrs || "") + '><div class="blk">' + inner + '</div><div class="lbl">' + label + "</div></div>";
const THUMBS = [["th-aurora", "aurora.jpg"], ["th-nebula", "nebula.png"], ["th-desert", "dunes.jpg"], ["th-pastel", "gradient.png"], ["th-sea", "sea.jpg"], ["th-stripes", "palette.png"]];
const EMOJI = [
  ["😂", "laugh joy funny lol", "צחוק"], ["❤️", "heart love red", "לב אהבה"], ["👍", "thumbs up like yes ok", "לייק כן"], ["🙏", "pray please thanks", "תודה בבקשה"],
  ["😊", "smile happy blush", "חיוך שמח"], ["🔥", "fire hot lit", "אש"], ["😭", "cry sad tears", "בכי עצוב"], ["✨", "sparkles magic", "נצנצים"],
  ["🎉", "party celebrate tada", "מסיבה חגיגה"], ["👏", "clap applause bravo", "כפיים"], ["☕", "coffee tea cup morning", "קפה תה"], ["🌅", "sunset sunrise dusk", "שקיעה"],
  ["🌙", "moon night", "ירח לילה"], ["🪐", "planet space", "כוכב לכת"], ["👋", "wave hi hello bye", "שלום היי"], ["🍕", "pizza food", "פיצה אוכל"],
  ["🚀", "rocket launch fast", "טיל"], ["💡", "idea light bulb", "רעיון"], ["✅", "check done yes", "וי בוצע"], ["👀", "eyes look see", "עיניים"]
];
const SYMBOLS = ["→", "←", "✓", "•", "…", "—", "°", "×", "€", "₪", "♥", "★", "☆", "©"];

// A notepad window: a real text box, with a layer behind it that can glow a range of text.
function Notepad(title, text, cls) {
  const el = frag('<div class="win np ' + (cls || "") + '"><div class="win-bar">' + APP.notepad + "<span>" + esc(title) + '</span><span class="wb"><i>&#8212;</i><i>&#9634;</i><i>&#10005;</i></span></div>' +
    '<div class="np-body"><div class="np-hl" aria-hidden="true"></div><textarea spellcheck="false" aria-label="' + esc(title) + '"></textarea></div></div>');
  const ta = $("textarea", el), hl = $(".np-hl", el);
  ta.value = text;
  let sel = { s: text.length, e: text.length }, mark = null, markT = 0, keep = false;
  const remember = () => { sel = { s: ta.selectionStart, e: ta.selectionEnd }; if (keep && document.activeElement === ta) { keep = false; mark = null; sync(); } };
  ["select", "keyup", "mouseup", "input", "focus", "blur"].forEach(ev => ta.addEventListener(ev, remember));
  document.addEventListener("selectionchange", () => { if (document.activeElement === ta) remember(); });
  const body = $(".np-body", el); let minH = 0;
  function fit() { // grow with the text (up to a point), so a swipe over it scrolls the page, not the note
    if (!el.isConnected) return;
    if (!minH) minH = body.offsetHeight;
    body.style.height = minH + "px";
    if (ta.scrollHeight > ta.clientHeight + 1) body.style.height = Math.min(ta.scrollHeight + 2, 360) + "px";
  }
  function sync() {
    fit();
    const v = ta.value;
    hl.innerHTML = mark ? esc(v.slice(0, mark[0])) + (keep ? '<mark class="keep">' : "<mark>") + esc(v.slice(mark[0], mark[1])) + "</mark>" + esc(v.slice(mark[1])) + "\n" : esc(v) + "\n";
    hl.scrollTop = ta.scrollTop;
  }
  ta.addEventListener("scroll", () => { hl.scrollTop = ta.scrollTop; });
  ta.addEventListener("input", () => { mark = null; sync(); });
  function glow(s, e) { keep = false; mark = [s, e]; sync(); clearTimeout(markT); markT = setTimeout(() => { mark = null; sync(); }, 1900); }
  function put(s, e, t) {
    const v = ta.value; ta.value = v.slice(0, s) + t + v.slice(e);
    const c = s + t.length; sel = { s: c, e: c };
    ta.setSelectionRange(c, c); glow(s, c);
    // keep the new text in view
    const lines = ta.value.slice(0, c).split("\n").length;
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 23;
    if (lines * lh > ta.scrollTop + ta.clientHeight - 10) ta.scrollTop = lines * lh - ta.clientHeight + 30;
    hl.scrollTop = ta.scrollTop;
  }
  sync();
  requestAnimationFrame(sync); addEventListener("resize", () => { minH = 0; body.style.height = ""; sync(); });
  return {
    el: el, ta: ta,
    sel: () => ({ s: sel.s, e: sel.e, text: ta.value.slice(sel.s, sel.e) }),
    insert(t) { put(sel.s, sel.e, t); },
    replace(s, e, t) { put(s, e, t); },
    select(s, e) { ta.focus({ preventScroll: true }); ta.setSelectionRange(s, e); sel = { s: s, e: e }; },
    snap: () => ({ v: ta.value, s: sel.s, e: sel.e }),
    restore(sn) { ta.value = sn.v; sel = { s: sn.s, e: sn.e }; ta.setSelectionRange(sn.s, sn.e); mark = null; keep = false; sync(); },
    preselect(s, e) { ta.setSelectionRange(s, e); sel = { s: s, e: e }; keep = true; mark = [s, e]; clearTimeout(markT); sync(); }, // shown as selected without taking the focus
    glow: glow
  };
}

// a small app window on a desk
function openApp(desk, k, at) {
  $$(".appwin", desk).slice(0, -1).forEach(w => w.remove());
  const body = k === "calc" ? '<div style="font:300 40px/1 var(--ui);align-self:end;justify-self:end;padding:0 16px 10px">0</div>' : APP[k];
  const w = frag('<div class="win appwin opening"><div class="win-bar">' + APP[k] + "<span>" + APPNAME[k] + '</span><span class="wb"><button type="button" aria-label="Close ' + APPNAME[k] + '">&#10005;</button></span></div><div class="aw-body">' + body + "</div></div>");
  const r = desk.getBoundingClientRect();
  w.style.left = clamp((at ? at[0] : r.width * .55) - 115, 10, r.width - 240) + "px";
  w.style.top = clamp((at ? at[1] : r.height * .2) - 20, 10, r.height - 220) + "px";
  $("button", w).onclick = () => w.remove();
  desk.appendChild(w);
  return w;
}

// The same Pairo list on the phone, the PC's Pairo block and the taskbar's Pairo button
const PAIRO = { items: [], subs: [] };
PAIRO.emit = (it) => PAIRO.subs.forEach(f => f(it));
PAIRO.add = (it) => { it.id = Math.random().toString(36).slice(2); it.at = it.at || new Date(); PAIRO.items.unshift(it); PAIRO.emit(it); return it; };
(function seed() {
  const y = new Date(Date.now() - 864e5); y.setHours(19, 12);
  const t = new Date(); t.setMinutes(t.getMinutes() - 25);
  PAIRO.items = [
    { id: "a", kind: "text", t: "Gate B14, boarding at 18:40", from: "phone", at: t, pin: false },
    { id: "b", kind: "text", t: "Parking: level 3, row F", from: "phone", at: y, pin: false }
  ];
})();

/* ================= 1. The wiggle menu ================= */
(function wiggle() {
  const stage = $('[data-stage="wiggle"]');
  const desk = frag('<div class="desk"></div>');
  stage.prepend(desk);
  const hints = Hints("wiggle", desk);
  const NOTE = "Thursday\n- call the printer about the posters\n- bring the hard drive\n\nLucía wrote: ¿Nos vemos el jueves a las diez? Llevo los archivos finales.\n\nMy reply: ";
  const note = Notepad("Notes.txt - Notepad", NOTE);
  note.el.style.left = "4%"; note.el.style.top = "9%"; note.el.style.width = "min(380px,46%)";
  desk.appendChild(note.el);
  const SENT = [
    { es: "¿Nos vemos el jueves a las diez?", en: "Shall we meet on Thursday at ten?", he: "נתראה ביום חמישי בעשר?", de: "Sehen wir uns am Donnerstag um zehn?" },
    { es: "Llevo los archivos finales.", en: "I'll bring the final files.", he: "אני אביא את הקבצים הסופיים.", de: "Ich bringe die finalen Dateien mit." },
    { en: "call the printer about the posters", es: "llamar a la imprenta por los pósters", he: "להתקשר לבית הדפוס בעניין הפוסטרים", de: "die Druckerei wegen der Poster anrufen" },
    { en: "bring the hard drive", es: "traer el disco duro", he: "להביא את הדיסק הקשיח", de: "die Festplatte mitbringen" }
  ];
  const LANG = { en: "English", es: "Spanish", he: "Hebrew", de: "German" };
  const cursor = frag('<svg class="cursor-g" viewBox="0 0 24 34" aria-hidden="true"><path d="M2 2l19 18.5-8.4 1 4.8 9.6-3.6 1.7-4.6-9.7L2 28.5z"/></svg>');
  const meter = frag('<div class="meter idle" aria-hidden="true"><svg viewBox="0 0 200 30"><path class="meter-bg" d="M4 15c12-12 20 12 32 0s20 12 32 0 20 12 32 0 20 12 32 0 20 12 32 0 20 12 28 0"/><path class="meter-fg" d="M4 15c12-12 20 12 32 0s20 12 32 0 20 12 32 0 20 12 32 0 20 12 32 0 20 12 28 0"/></svg></div>');
  const tag = frag('<div class="dtag" style="right:8%;top:30%">shake it anywhere<br>over here</div>');
  const alt = frag('<button type="button" class="alt-btn">' + ico(touchy ? "hand" : "shake") + (touchy ? "Tap to shake" : "Open it without shaking") + "</button>");
  desk.append(cursor, meter, tag, alt);
  const mfg = $(".meter-fg", meter), mlen = 260; mfg.style.strokeDasharray = mlen; mfg.style.strokeDashoffset = mlen;
  const setMeter = p => { mfg.style.strokeDashoffset = mlen * (1 - clamp(p, 0, 1)); };

  const clips = [{ t: "Thanks! I'll send the final files tonight." }, { t: "https://example.com/q4-launch" }, { t: "Meeting moved to Thursday, 10:00" }];
  const files = THUMBS.slice();
  let pop = null, entered = false, px = 0, py = 0, cool = 0, lastX = null, dir = 0, travel = 0, flips = [], decay = 0, fromBtn = false, darkOn = false;

  function trFind(s, e) { // the known sentences that overlap the selection
    const v = note.ta.value, out = [];
    SENT.forEach(o => Object.keys(LANG).forEach(l => { const t = o[l]; if (!t) return; const i = v.indexOf(t); if (i >= 0 && i < e && i + t.length > s && s !== e) out.push({ o: o, l: l, i: i, j: i + t.length }); }));
    return out.sort((a, b) => a.i - b.i);
  }
  function clipHTML(c) {
    const isUrl = /^https?:/.test(c.t), isCol = /^#[0-9a-f]{6}$/i.test(c.t);
    return '<button type="button" class="pill' + (c.fresh ? " fresh" : "") + '" data-clip="' + esc(c.t) + '">' + (isUrl ? ico("link") : isCol ? '<i class="sw" style="background:' + c.t + '"></i>' : "") + '<span class="t">' + esc(c.t.replace(/^https?:\/\//, "")) + "</span>" + (isUrl ? '<span class="pb" aria-hidden="true">' + ico("open") + "</span>" : "") + "</button>";
  }
  function build() {
    const sel = note.sel(), found = trFind(sel.s, sel.e);
    const src = found.length ? found[0].l : null;
    const to = src === "en" ? "es" : "en";
    const trSrc = found.length ? found.map(f => f.o[f.l]).join(" ") : "";
    const opts = Object.keys(LANG).filter(l => l !== src).map(l => '<option value="' + l + '"' + (l === to ? " selected" : "") + ">" + LANG[l] + "</option>").join("");
    const tr = '<div class="tr"><div class="tr-col"><div class="tr-h">' + (src ? LANG[src] : "Detect") + '</div><div class="tr-txt' + (src ? "" : " wait") + '">' + (src ? esc(trSrc) : "Select text in the note, then shake.") + "</div></div>" +
      '<div class="tr-mid"><span class="swap">' + ico("swap") + '</span><i></i></div><div class="tr-col"><div class="tr-h"><select aria-label="Translate to">' + opts + '</select></div><div class="tr-txt out" aria-live="polite"></div></div></div>' +
      '<div class="tr-foot"><button type="button" class="btn-small" data-replace' + (src ? "" : " disabled") + ">Replace</button></div>" + '<span class="corner" style="right:-6px">' + ico("history") + "</span>";
    const emo = '<div class="emo-grid"><button type="button" class="emo tool" data-esearch aria-label="Search emoji">' + ico("search") + '</button><button type="button" class="emo tool" data-esym aria-pressed="false" aria-label="Symbols">' + ico("omega") + "</button>" +
      '<span class="emo-items" style="display:contents"></span></div>';
    const acts = [["snip", "crop", "Snip"], ["dark", "moon", "Dark mode"], ["colour", "palette", "Pick colour"]];
    const html = '<div class="live-pop" role="dialog" aria-label="Dusk popup"><div class="pop">' +
      cell("Text", '<div class="clips">' + clips.slice(0, 3).map(clipHTML).join("") + '</div><span class="corner" style="right:34px">' + ico("trash") + '</span><span class="corner" style="right:2px">' + ico("pin") + "</span>") +
      cell("Files &amp; images", '<div class="thumbs">' + files.slice(0, 6).map((f, i) => '<button type="button" class="thumb ' + f[0] + '" data-f="' + i + '" aria-label="' + f[1] + '"></button>').join("") + '</div><span class="corner" style="right:2px">' + ico("trash") + "</span>") +
      cell("Apps", '<div class="apps">' + ["calc", "notepad", "paint", "snip", "terminal"].map(k => '<button type="button" class="app" data-app="' + k + '" aria-label="' + APPNAME[k] + '">' + APP[k] + "</button>").join("") + "</div>") +
      '<div class="cell"><div class="acts">' + acts.map(a => '<button type="button" class="act" data-act="' + a[0] + '"' + (a[0] === "dark" ? ' aria-pressed="' + darkOn + '"' : "") + "><b>" + ico(a[1]) + "</b><span>" + a[2] + "</span></button>").join("") + "</div></div>" +
      cell("Emoji", emo, "wide") + cell("Translate", tr, "wide") + "</div></div>";
    const p = frag(html);
    clips.forEach(c => { c.fresh = false; });
    return { p: p, found: found };
  }
  let emoQuery = "", emoSym = false;
  function drawEmoji(p) {
    const host = $(".emo-items", p), q = emoQuery.trim().toLowerCase();
    let items = emoSym ? SYMBOLS.map(s => [s]) : EMOJI.filter(e => !q || e[1].indexOf(q) >= 0 || e[2].indexOf(q) >= 0);
    host.innerHTML = (emoQuery !== null && $("[data-esearch]", p).classList.contains("on") ? '<label class="emo-q">' + ico("search") + '<input type="text" placeholder="Search" aria-label="Search emoji" spellcheck="false" value="' + esc(emoQuery) + '"></label>' : "") +
      (items.length ? items.slice(0, $("[data-esearch]", p).classList.contains("on") ? 12 : 16).map(e => '<button type="button" class="emo" data-e="' + e[0] + '">' + e[0] + "</button>").join("") : '<span class="emo-none">Nothing for that</span>');
  }
  function place(p) {
    const W = desk.clientWidth, H = desk.clientHeight;
    p.style.visibility = "hidden"; p.style.animation = "none"; p.style.setProperty("--s", 1); desk.appendChild(p);
    const w = p.offsetWidth, h = p.offsetHeight, s = Math.min(1, (W - 20) / w, (H - 20) / h);
    const sw = w * s, sh = h * s;
    let left = clamp(px - sw / 2, 10, W - sw - 10), top;
    if (py + 16 + sh <= H - 10) top = py + 16; else if (py - 16 - sh >= 10) top = py - 16 - sh; else top = clamp(py - sh / 2, 10, H - sh - 10);
    // scaled around the pointer: place it so the scaled box lands at (left, top)
    const ex = (left - px * (1 - s)) / s, ey = (top - py * (1 - s)) / s;
    p.style.left = ex + "px"; p.style.top = ey + "px"; p.style.setProperty("--s", s.toFixed(3));
    p.style.setProperty("--ox", (px - ex) + "px"); p.style.setProperty("--oy", (py - ey) + "px");
    // each block comes out of the pointer
    const pr = p.getBoundingClientRect();
    $$(".cell", p).forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty("--cx", ((pr.left + (px - left)) - (r.left + r.width / 2)) / s * .35 + "px"); c.style.setProperty("--cy", ((pr.top + (py - top)) - (r.top + r.height / 2)) / s * .35 + "px"); });
    p.style.visibility = ""; p.style.animation = "";
  }
  function open(x, y, byBtn) {
    if (pop) return;
    px = x; py = y; fromBtn = !!byBtn;
    const b = build(); pop = b.p; entered = !!byBtn;
    place(pop);
    drawEmoji(pop);
    if (b.found.length) translate();
    stage.classList.add("tried"); tag.style.opacity = 0; setMeter(0);
    hints.done("open");
    if (byBtn) { const f = $(".pill", pop); if (f) f.focus({ preventScroll: true }); }
    wire(pop);
  }
  function translate() {
    const sel = note.sel(), found = trFind(sel.s, sel.e), out = $(".out", pop), to = $("select", pop).value;
    if (!found.length) return;
    out.textContent = found.map(f => f.o[to] || f.o.en).join(" ");
    out.dir = to === "he" ? "rtl" : "ltr"; out.lang = to;
    out.classList.remove("new"); void out.offsetWidth; out.classList.add("new");
  }
  function close(how) {
    if (!pop) return;
    const p = pop; pop = null; cool = Date.now() + 500; flips = []; setMeter(0);
    $$(".preview", desk).forEach(x => x.remove());
    if (how && how.at) { // shrink into the pointer: move the origin there without the box jumping
      const s = parseFloat(p.style.getPropertyValue("--s")) || 1, l = parseFloat(p.style.left), t = parseFloat(p.style.top);
      const ox = parseFloat(p.style.getPropertyValue("--ox")), oy = parseFloat(p.style.getPropertyValue("--oy"));
      const vx = l + ox * (1 - s), vy = t + oy * (1 - s); // the scaled box's corner
      const nl = (vx - how.at[0] * (1 - s)) / s, nt = (vy - how.at[1] * (1 - s)) / s;
      p.style.left = nl + "px"; p.style.top = nt + "px"; p.style.setProperty("--ox", (how.at[0] - nl) + "px"); p.style.setProperty("--oy", (how.at[1] - nt) + "px");
    }
    if (reduce) p.remove(); else { p.classList.add("closing"); setTimeout(() => p.remove(), 170); }
    if (how && how.left) hints.done("leave");
    if (fromBtn && how && how.refocus !== false) alt.focus({ preventScroll: true });
  }
  function pasteText(t, at) {
    close({ at: at, refocus: false });
    later(120, () => { note.insert(t); });
  }
  function wire(p) {
    // clicks inside the popup don't take the focus (or the selection) away from the note
    p.addEventListener("mousedown", e => { if (!e.target.closest("select,input")) e.preventDefault(); });
    p.addEventListener("click", e => {
      const at = rel(desk, e.clientX || 0, e.clientY || 0);
      const cl = e.target.closest("[data-clip]");
      if (cl) { pasteText(cl.dataset.clip, at); hints.done("paste"); return; }
      const em = e.target.closest("[data-e]");
      if (em) { pasteText(em.dataset.e, at); if (!emoSym) hints.done("emoji"); return; }
      if (e.target.closest("[data-esearch]")) { const b = e.target.closest("[data-esearch]"); b.classList.toggle("on"); if (!b.classList.contains("on")) emoQuery = ""; drawEmoji(p); const i = $(".emo-q input", p); if (i) i.focus(); return; }
      if (e.target.closest("[data-esym]")) { emoSym = !emoSym; e.target.closest("[data-esym]").setAttribute("aria-pressed", emoSym); drawEmoji(p); return; }
      const ap = e.target.closest("[data-app]");
      if (ap) { const k = ap.dataset.app; close({ at: at }); later(150, () => openApp(desk, k, at)); return; }
      const ac = e.target.closest("[data-act]");
      if (ac) {
        const k = ac.dataset.act;
        if (k === "dark") { darkOn = !darkOn; desk.classList.toggle("dark", darkOn); ac.setAttribute("aria-pressed", darkOn); return; }
        if (k === "snip") { close({ at: at }); later(200, () => snip()); return; }
        if (k === "colour") { const c = ["#F08F7E", "#6D4A92", "#2D2F78", "#D07C8F"][Math.floor(Math.random() * 4)]; close({ at: at }); later(150, () => { chip(desk, at[0], at[1], '<i style="background:' + c + '"></i>' + c + " copied"); clips.unshift({ t: c, fresh: true }); }); return; }
      }
      if (e.target.closest("[data-replace]")) {
        const sel = note.sel(), found = trFind(sel.s, sel.e), to = $("select", p).value; if (!found.length) return;
        const a = found[0].i, b = found[found.length - 1].j, text = found.map(f => f.o[to] || f.o.en).join(" ");
        close({ at: at, refocus: false }); later(140, () => note.replace(a, b, text)); hints.done("translate"); return;
      }
      const th = e.target.closest("[data-f]");
      if (th && e.detail === 0) dropFile(+th.dataset.f, null);
    });
    p.addEventListener("input", e => { if (e.target.matches(".emo-q input")) { emoQuery = e.target.value; const pos = e.target.selectionStart; drawEmoji(p); const i = $(".emo-q input", p); i.focus(); i.setSelectionRange(pos, pos); } });
    p.addEventListener("change", e => { if (e.target.matches("select")) translate(); });
    p.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); close({}); } });
    // big preview when resting on a picture; drag one out onto the desktop
    let hov = 0;
    $$("[data-f]", p).forEach(b => {
      b.addEventListener("pointerenter", ev => { if (ev.pointerType === "mouse") { clearTimeout(hov); hov = setTimeout(() => preview(b), 300); } });
      b.addEventListener("pointerleave", () => { clearTimeout(hov); $$(".preview", desk).forEach(x => x.remove()); });
      b.addEventListener("pointerdown", ev => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        const sx = ev.clientX, sy = ev.clientY, i = +b.dataset.f; let ghost = null;
        const mv = m => {
          if (!ghost && Math.hypot(m.clientX - sx, m.clientY - sy) > 6) { clearTimeout(hov); $$(".preview", desk).forEach(x => x.remove()); ghost = frag('<div class="ghost ' + files[i][0] + '"></div>'); document.body.appendChild(ghost); }
          if (ghost) { ghost.style.left = m.clientX + "px"; ghost.style.top = m.clientY + "px"; }
        };
        const up = u => {
          document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
          if (ghost) { ghost.remove(); const pr = pop && pop.getBoundingClientRect(); if (!pr || u.clientX < pr.left || u.clientX > pr.right || u.clientY < pr.top || u.clientY > pr.bottom) dropFile(i, rel(desk, u.clientX, u.clientY)); }
          else if (ev.pointerType !== "mouse") { if ($(".preview", desk)) $$(".preview", desk).forEach(x => x.remove()); else preview(b); }
        };
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
      });
    });
  }
  function preview(b) {
    $$(".preview", desk).forEach(x => x.remove());
    const i = +b.dataset.f, r = b.getBoundingClientRect(), dr = desk.getBoundingClientRect();
    const v = frag('<div class="preview"><div class="pv-img ' + files[i][0] + '"></div><div class="pv-name">' + files[i][1] + " · 2.4 MB</div></div>");
    let x = r.right - dr.left + 12, y = r.top - dr.top - 40;
    if (x + 260 > dr.width) x = r.left - dr.left - 262;
    v.style.left = clamp(x, 6, dr.width - 256) + "px"; v.style.top = clamp(y, 6, dr.height - 230) + "px";
    desk.appendChild(v);
  }
  function dropFile(i, at) {
    if (pop && at) close({ at: at });
    const d = frag('<div class="dfile"><i class="' + files[i][0] + '"></i>' + files[i][1] + "</div>"), r = desk.getBoundingClientRect();
    at = at || [r.width - 110, r.height - 130];
    d.style.left = clamp(at[0] - 38, 6, r.width - 84) + "px"; d.style.top = clamp(at[1] - 30, 6, r.height - 90) + "px";
    desk.appendChild(d); $$(".dfile", desk).slice(0, -3).forEach(x => x.remove());
  }
  function snip() {
    const f = frag('<div class="flash"></div>'), r = desk.getBoundingClientRect();
    const b = frag('<div class="snipbox"></div>'); b.style.left = r.width * .08 + "px"; b.style.top = r.height * .12 + "px"; b.style.width = r.width * .42 + "px"; b.style.height = r.height * .34 + "px";
    desk.append(b); setTimeout(() => { desk.append(f); f.classList.add("go"); }, reduce ? 0 : 500);
    setTimeout(() => { b.remove(); f.remove(); files.unshift(["th-snip", "snip.png"]); files.pop(); chip(desk, r.width * .29, r.height * .12, "Snipped. It's in Files &amp; images."); }, reduce ? 60 : 1100);
  }
  // shaking: quick left-right swings, like the app (4 swings within 0.65 s)
  desk.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const at = rel(desk, e.clientX, e.clientY);
    if (pop) {
      const b = pop.getBoundingClientRect(), dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right), dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
      if (dx === 0 && dy === 0) { if (!flips.length) entered = true; return; }
      if (Math.hypot(dx, dy) > (entered ? 26 : 170)) close({ at: at, left: entered, refocus: false });
      return;
    }
    if (e.buttons || Date.now() < cool) { lastX = e.clientX; return; }
    if (lastX === null) { lastX = e.clientX; return; }
    const d = e.clientX - lastX; lastX = e.clientX;
    if (!d) return;
    const s = d > 0 ? 1 : -1;
    if (s !== dir) { if (travel > 30) flips.push(Date.now()); dir = s; travel = 0; }
    travel += Math.abs(d);
    const now = Date.now(); flips = flips.filter(t => now - t < 650);
    setMeter(flips.length / 4); meter.classList.toggle("idle", !flips.length);
    clearTimeout(decay); decay = setTimeout(() => { flips = []; setMeter(0); meter.classList.add("idle"); }, 700);
    if (flips.length >= 4) { flips = []; open(at[0], at[1]); later(400, () => { flips = []; }); }
  });
  desk.addEventListener("pointerleave", e => { if (pop && e.pointerType === "mouse") close({ left: entered, refocus: false }); lastX = null; });
  document.addEventListener("pointerdown", e => { if (pop && !pop.contains(e.target) && !e.target.closest(".preview,.alt-btn")) { const inDesk = desk.contains(e.target); close({ at: inDesk ? rel(desk, e.clientX, e.clientY) : null, left: true, refocus: false }); } }, true);
  alt.addEventListener("click", e => {
    if (pop) { close({}); return; }
    const r = desk.getBoundingClientRect(); open(r.width * .66, r.height * .1, e.detail === 0 || touchy);
  });
  note.ta.addEventListener("copy", () => { const t = note.sel().text.trim(); if (t) { const i = clips.findIndex(c => c.t === t); if (i >= 0) clips.splice(i, 1); clips.unshift({ t: t, fresh: true }); } });
  leave.wiggle = () => close({ refocus: false });
})();

/* ================= 2. The radial menu ================= */
(function ring() {
  const stage = $('[data-stage="ring"]'); stage.classList.add("ring-stage");
  const desk = frag('<div class="desk"></div>');
  stage.prepend(desk);
  const hints = Hints("ring", desk);
  const DOC = "Field notes, 22 Dec\n\nThe light goes orange first, then pink, then that blue that only lasts ten minutes. I keep meaning to photograph it and never do.\n\nTomorrow: leave at four, take the small camera.";
  const note = Notepad("Field notes.txt - Notepad", DOC, "ring-np");
  note.el.style.left = "6%"; note.el.style.top = "9%"; note.el.style.width = "min(440px,60%)";
  desk.appendChild(note.el);
  (function () { const ph = "that blue that only lasts ten minutes", i = DOC.indexOf(ph); requestAnimationFrame(() => note.preselect(i, i + ph.length)); })();
  const ES = { "The light goes orange first, then pink, then that blue that only lasts ten minutes.": "La luz se vuelve naranja primero, luego rosa, luego ese azul que solo dura diez minutos.",
    "I keep meaning to photograph it and never do.": "Siempre quiero fotografiarlo y nunca lo hago.", "Tomorrow: leave at four, take the small camera.": "Mañana: salir a las cuatro, llevar la cámara pequeña." };
  const alt = frag('<button type="button" class="alt-btn">' + ico(touchy ? "hand" : "ring") + (touchy ? "Or tap here for the ring" : "Show the ring with a click") + "</button>");
  const tag = frag('<div class="dtag" style="right:9%;top:52%">hold the right<br>button anywhere</div>');
  desk.append(alt, tag);
  const R1 = [["copy", "Copy"], ["paste", "Paste"], ["undo", "Undo"], ["crop", "Snip an area"], ["palette", "Pick a colour"], ["translate", "Translate"], ["more", "Second ring"], ["cut", "Cut"]];
  const R2 = [["moon", "Dark mode"], ["cup", "Keep PC awake"], ["timer", "Timer"], ["calc", "Calculator"], ["emoji", "Emoji panel"], ["lock", "Lock"], ["mic", "Mute microphone"], ["history", "Clipboard history"]];
  const RO = 150, RI = 56, C = 160;
  let ring = null, set = R1, hot = -1, cx = 0, cy = 0, tapMode = false, restT = 0, holding = false, recentHold = 0, clip = "", undo = [], micOff = false, awake = false, tmrI = 0;
  const P = (r, a) => (C + r * Math.cos(a)).toFixed(2) + " " + (C + r * Math.sin(a)).toFixed(2);
  const ang = (i, n) => i / n * 2 * Math.PI - Math.PI / 2;
  function wedge(r1, r0, a0, a1) { return "M" + P(r0, a0) + " L" + P(r1, a0) + " A" + r1 + " " + r1 + " 0 0 1 " + P(r1, a1) + " L" + P(r0, a1) + " A" + r0 + " " + r0 + " 0 0 0 " + P(r0, a0) + "z"; }
  function svg(items, second) {
    const n = items.length, st = Math.PI / n;
    let s = '<svg viewBox="0 0 320 320" role="menu" aria-label="' + (second ? "Second ring" : "Radial menu") + '"><defs>' +
      '<radialGradient id="ringglass" cx="160" cy="160" r="' + RO + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b1c24" stop-opacity=".95"/><stop offset=".4" stop-color="#16171e" stop-opacity=".95"/><stop offset="1" stop-color="#101116" stop-opacity=".98"/></radialGradient>' +
      '<linearGradient id="ringedge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity=".07"/></linearGradient>' +
      '<radialGradient id="ringhot" cx="160" cy="160" r="' + RO + '" gradientUnits="userSpaceOnUse"><stop offset="' + (RI / RO).toFixed(2) + '" stop-color="#6B86F5" stop-opacity="0"/><stop offset="1" stop-color="#6B86F5" stop-opacity=".62"/></radialGradient></defs>' +
      '<circle class="disc" cx="160" cy="160" r="' + RO + '"/>';
    for (let i = 0; i < n; i++) {
      const m = ang(i, n), a0 = m - st, a1 = m + st;
      s += '<path class="sl" data-i="' + i + '" role="menuitem" aria-label="' + items[i][1] + '" d="' + wedge(RO, RI, a0, a1) + '"/>';
      s += '<path class="edge" data-i="' + i + '" d="' + wedge(RO + 1, RO - 2.5, a0 + .05, a1 - .05) + '"/>';
      s += '<line class="div" x1="' + (C + (RI + 7) * Math.cos(a0)).toFixed(1) + '" y1="' + (C + (RI + 7) * Math.sin(a0)).toFixed(1) + '" x2="' + (C + (RO - 7) * Math.cos(a0)).toFixed(1) + '" y2="' + (C + (RO - 7) * Math.sin(a0)).toFixed(1) + '"/>';
      const ir = (RO + RI) / 2;
      s += '<use href="#i-' + items[i][0] + '" class="ri" data-i="' + i + '" x="' + (C + ir * Math.cos(m) - 13).toFixed(1) + '" y="' + (C + ir * Math.sin(m) - 13).toFixed(1) + '" width="26" height="26"/>';
    }
    s += '<circle class="rim" cx="160" cy="160" r="' + RO + '"/><circle class="rimin" cx="160" cy="160" r="' + RI + '"/>';
    s += '<circle class="hub" cx="160" cy="160" r="' + (RI - 6) + '"/><g class="ptrg"><path class="ptr" d="' + wedge(RI - 5, RI - 7.5, -Math.PI / 2 - .28, -Math.PI / 2 + .28) + '"/></g>';
    s += '<use class="hub-ico" href="#i-ring" x="150" y="134" width="20" height="20"/><text class="rl" x="160" y="171">' + (second ? "Second ring" : "") + "</text>";
    s += '<circle class="rest" cx="160" cy="160" r="' + (RO + 5) + '" stroke-dasharray="0 2000" transform="rotate(-90 160 160)"/></svg>';
    return s;
  }
  function openRing(x, y, opts) {
    opts = opts || {};
    if (ring) ring.remove();
    const W = desk.clientWidth, H = desk.clientHeight;
    cx = clamp(x, RO + 6, W - RO - 6); cy = clamp(y, RO + 6, H - RO - 6);
    if (W < 2 * RO + 12) cx = W / 2;
    set = opts.second ? R2 : R1; hot = -1; tapMode = !!opts.tap;
    ring = frag('<div class="ring' + (opts.second ? " second" : "") + '">' + svg(set, opts.second) + "</div>");
    ring.style.left = cx + "px"; ring.style.top = cy + "px";
    if (tapMode) { ring.style.pointerEvents = "auto"; ring.tabIndex = -1; }
    desk.appendChild(ring);
    if (tapMode) ring.focus({ preventScroll: true });
    stage.classList.add("tried"); tag.style.opacity = 0;
    hints.done("open");
    if (opts.second) hints.done("second");
  }
  function setHot(i) {
    if (!ring || i === hot) return;
    hot = i;
    $$(".sl,.edge,.ri", ring).forEach(p => p.classList.toggle("hot", +p.dataset.i === i));
    $(".rl", ring).textContent = i >= 0 ? set[i][1] : (set === R2 ? "Second ring" : "");
    $(".hub-ico", ring).setAttribute("href", "#i-" + (i >= 0 ? set[i][0] : "ring"));
    $(".ptr", ring).classList.toggle("on", i >= 0);
    if (i >= 0) $(".ptrg", ring).setAttribute("transform", "rotate(" + (i / set.length * 360) + " 160 160)");
    clearTimeout(restT);
    const rest = $(".rest", ring); rest.style.transition = "none"; rest.setAttribute("stroke-dasharray", "0 2000");
    if (i >= 0 && set === R1 && set[i][0] === "more" && !tapMode) {
      const len = 2 * Math.PI * (RO + 5) / set.length;
      rest.setAttribute("transform", "rotate(" + (i / set.length * 360 - 90 - 180 / set.length) + " 160 160)");
      void rest.getBBox(); rest.style.transition = reduce ? "none" : "stroke-dasharray .6s linear";
      rest.setAttribute("stroke-dasharray", len.toFixed(1) + " 2000");
      restT = setTimeout(() => { if (ring && hot === i && set === R1) openSecond(); }, 600);
    }
  }
  function track(x, y) {
    if (!ring) return;
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d < RI - 6) { setHot(-1); return; }
    const n = set.length; let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
    const i = Math.round(a / (2 * Math.PI) * n) % n;
    setHot(i);
    if (set === R1 && set[i][0] === "more" && d > RO + 8) openSecond(x, y);
  }
  let lastPt = [0, 0];
  function openSecond(x, y) {
    if (x === undefined) { x = lastPt[0]; y = lastPt[1]; }
    clearTimeout(restT); openRing(x, y, { second: true, tap: tapMode });
  }
  function closeRing(chosen) {
    clearTimeout(restT);
    if (!ring) return; const r = ring; ring = null;
    if (reduce) { r.remove(); return; }
    r.classList.add(chosen ? "chosen" : "closing"); setTimeout(() => r.remove(), chosen ? 420 : 180);
  }
  function fire(at) {
    if (!ring) return;
    const i = hot, items = set;
    if (i < 0) { closeRing(); return; }
    const k = items[i][1];
    if (items === R1 && items[i][0] === "more") { openSecond(at[0], at[1]); return; }
    closeRing(true);
    hints.done("fire");
    run(k, at);
  }
  function run(k, at) {
    const say = (t, sw) => chip(desk, at[0], at[1], (sw ? '<i style="background:' + sw + '"></i>' : "") + t);
    const sel = note.sel();
    const push = () => { undo.push(note.snap()); if (undo.length > 20) undo.shift(); };
    switch (k) {
      case "Copy": if (sel.text) { clip = sel.text; say("Copied"); } else say("Select some words first"); break;
      case "Cut": if (sel.text) { push(); clip = sel.text; note.replace(sel.s, sel.e, ""); say("Cut"); note.el.dataset.cut = "1"; } else say("Select some words first"); break;
      case "Paste": if (clip) { push(); note.insert(clip); say("Pasted"); } else say("Copy something first"); break;
      case "Undo": { const s = undo.pop(); if (!s) { say("Nothing to undo"); break; } note.restore(s); say("Undone"); hints.done("undo"); break; }
      case "Snip an area": { const f = frag('<div class="flash"></div>'), r = desk.getBoundingClientRect(), b = frag('<div class="snipbox"></div>');
        b.style.left = clamp(at[0] - 140, 8, r.width - 290) + "px"; b.style.top = clamp(at[1] - 90, 8, r.height - 190) + "px"; b.style.width = "280px"; b.style.height = "180px";
        desk.append(b); setTimeout(() => { desk.append(f); f.classList.add("go"); }, reduce ? 0 : 450); setTimeout(() => { b.remove(); f.remove(); say("Snipped. It's on your clipboard"); }, reduce ? 60 : 1000); break; }
      case "Pick a colour": { const c = getComputedStyle(root).getPropertyValue("--s2").trim().toUpperCase() || "#6D4A92"; say(c + " copied", c); break; }
      case "Translate": {
        push(); let v = note.ta.value, did = false;
        const keys = Object.keys(ES), s = sel.s, e = sel.e, any = s === e;
        keys.forEach(en => { const es = ES[en]; [[en, es], [es, en]].forEach(pair => { const i = v.indexOf(pair[0]); if (i >= 0 && (any || (i < e && i + pair[0].length > s))) { v = v.slice(0, i) + pair[1] + v.slice(i + pair[0].length); did = true; } }); });
        if (did) { note.restore({ v: v, s: 0, e: 0 }); note.glow(0, v.length); say("Translated in place"); } else { undo.pop(); say("Nothing to translate there"); }
        break;
      }
      case "Dark mode": desk.classList.toggle("dark"); say(desk.classList.contains("dark") ? "Dark mode on" : "Light again"); break;
      case "Keep PC awake": awake = !awake; say(awake ? "Your PC stays awake" : "It can sleep again"); break;
      case "Timer": { clearInterval(tmrI); $$(".tmr", desk).forEach(x => x.remove()); let left = 15; const t = frag('<div class="tmr">0:15</div>'); desk.appendChild(t);
        tmrI = setInterval(() => { left--; t.textContent = "0:" + String(left).padStart(2, "0"); if (left <= 0) { clearInterval(tmrI); t.textContent = "Time's up"; setTimeout(() => t.remove(), 2200); } }, 1000); say("Timer started"); break; }
      case "Calculator": openApp(desk, "calc", at); break;
      case "Emoji panel": say("Windows' emoji panel opens 😊"); break;
      case "Lock": { const l = frag('<div class="lockscr"><b>' + hhmm(new Date()) + "</b><span>Locked. Click to come back.</span></div>"); desk.appendChild(l); const off = () => l.remove(); l.addEventListener("click", off); setTimeout(off, 2600); break; }
      case "Mute microphone": micOff = !micOff; say(micOff ? "Microphone muted, in every app" : "Microphone on"); break;
      case "Clipboard history": say("Opens your copied text"); break;
    }
  }
  function quickMenu(at) {
    $$(".ctx", desk).forEach(c => c.remove());
    const m = frag('<div class="ctx"><div>The usual menu</div><div>Cut</div><div>Copy</div><div>Paste</div><div>Select all</div></div>'), r = desk.getBoundingClientRect();
    m.style.left = clamp(at[0], 0, r.width - 205) + "px"; m.style.top = clamp(at[1], 0, r.height - 160) + "px";
    desk.appendChild(m); setTimeout(() => m.remove(), 1800);
    hints.done("quick");
  }
  // a hold that starts here also owns the menu Windows would show on release
  document.addEventListener("contextmenu", e => { if (desk.contains(e.target) || Date.now() - recentHold < 1500) e.preventDefault(); });
  desk.addEventListener("mousedown", e => { if (e.button === 2) e.preventDefault(); });
  let holdT = 0;
  desk.addEventListener("pointerdown", e => {
    if (tapMode && ring) return;
    if (e.target.closest(".alt-btn,.appwin button,.lockscr")) return;
    const touch = e.pointerType !== "mouse";
    if (!touch && e.button !== 2) return;
    if (!touch) e.preventDefault();
    const at = rel(desk, e.clientX, e.clientY), down = Date.now();
    holding = true; recentHold = Date.now(); lastPt = at;
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (holding) openRing(at[0], at[1]); }, touch ? 400 : 170);
    const mv = ev => {
      const p = rel(desk, ev.clientX, ev.clientY); lastPt = p;
      if (!ring) { if (Math.hypot(p[0] - at[0], p[1] - at[1]) > 10) { clearTimeout(holdT); if (!touch) openRing(at[0], at[1]); else { end(); return; } } }
      track(p[0], p[1]);
    };
    const end = () => { holding = false; document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", cancel); clearTimeout(holdT); recentHold = Date.now(); };
    const up = ev => {
      end();
      const p = rel(desk, ev.clientX, ev.clientY);
      if (!ring) { if (!touch && Date.now() - down < 200) quickMenu(p); return; }
      track(p[0], p[1]); fire(p);
    };
    const cancel = () => { end(); closeRing(); };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", cancel);
  });
  // while the ring is open under a finger, the page doesn't scroll
  desk.addEventListener("touchmove", e => { if (ring && !tapMode) e.preventDefault(); }, { passive: false });
  // tap / keyboard version
  desk.addEventListener("click", e => {
    if (!tapMode || !ring) return;
    const p = e.target.closest(".sl"), at = rel(desk, e.clientX, e.clientY);
    if (!p) { if (!e.target.closest(".ring")) closeRing(); return; }
    setHot(+p.dataset.i); lastPt = [cx, cy]; fire([cx, cy - 20]);
  });
  desk.addEventListener("keydown", e => {
    if (!ring || !tapMode) return;
    const n = set.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); setHot((hot + 1 + n) % n); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); setHot((hot - 1 + n) % n); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (hot >= 0) { lastPt = [cx, cy]; const wasSecond = set === R1 && set[hot][0] === "more"; fire([cx, cy - 20]); if (!wasSecond) alt.focus(); } }
    else if (e.key === "Escape") { e.preventDefault(); closeRing(); alt.focus(); }
  });
  alt.addEventListener("click", e => { e.stopPropagation(); if (ring) { closeRing(); return; } const r = desk.getBoundingClientRect(); openRing(r.width * .62, r.height * .55, { tap: true }); if (e.detail === 0) setHot(0); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ring && !tapMode) closeRing(); });
  leave.ring = () => closeRing();
})();

/* ================= the taskbar (used twice) ================= */
function Taskbar(desk, o) {
  o = o || {};
  const tb = frag('<div class="tb" role="toolbar" aria-label="Taskbar"></div>'), plate = frag('<div class="tb-plate" role="region" aria-label="Dusk list"></div>');
  desk.append(plate, tb); desk.classList.add("desk-bar-pad"); plate.inert = true;
  const APPS = o.apps || ["start", "folder", "edge", "notepad", "terminal", "paint", "settings"];
  const DUSK = [["tray", "apps", "App tray"], ["pins", "pin", "Pinned clips"], ["pairo", "phone", "Pairo"]];
  const CLIPS = o.clips || [];
  let where = o.where || "corner", openK = null, hideT = 0, glides = 0;
  const appEl = k => '<span class="tbi' + (k === "notepad" && o.notepadRun ? " run" : "") + (/edge|paint|settings/.test(k) ? " opt" : "") + '" data-key="a-' + k + '" title="' + (k === "start" ? "Start" : APPNAME[k]) + '">' + APP[k] + "</span>" + (k === "start" && !o.noSearch ? '<span class="tb-search" data-key="search">' + ico("search") + "Search</span>" : "");
  const duskEl = d => '<button type="button" class="tbd" data-key="d-' + d[0] + '" data-list="' + d[0] + '" aria-label="' + d[2] + '" aria-expanded="false">' + ico(d[1]) + "</button>";
  const clipEl = (c, i) => '<button type="button" class="tbc" data-key="c-' + i + '" data-paste="' + esc(c) + '">' + (/^https?:/.test(c) ? ico("link") : "") + "<span>" + esc(c.replace(/^https?:\/\//, "")) + "</span></button>";
  function layout() {
    const d = DUSK.map(duskEl).join(""), c = CLIPS.map(clipEl).join(""), a = APPS.map(appEl).join("");
    const time = '<span class="tb-time" data-key="time">' + hhmm(new Date()) + "<br>" + new Date().toLocaleDateString("en-GB") + "</span>";
    if (where === "corner") return d + c + '<span class="grow"></span>' + a + '<span class="grow"></span>' + time;
    return '<span class="grow"></span>' + a + d + c + '<span class="grow"></span>' + time;
  }
  function render() {
    const before = {}; $$("[data-key]", tb).forEach(e => { before[e.dataset.key] = e.getBoundingClientRect(); });
    tb.innerHTML = layout();
    if (reduce) return;
    $$("[data-key]", tb).forEach(e => {
      const b = before[e.dataset.key]; if (!b) return; const a = e.getBoundingClientRect(), dx = b.left - a.left; if (!dx) return;
      e.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }
  const PINS = ["Order no. 4471-B", "Studio address, 3rd floor", "#6B86F5", "Thanks, talk soon!"];
  function pairoPane() {
    const it = PAIRO.items.slice(0, 4);
    return '<div class="list"><h4>Pairo</h4>' + (it.length ? it.map(x => '<button type="button" class="pill" data-pcopy="' + esc(x.t) + '">' + (x.kind === "photo" ? '<i class="mini ' + x.c + '"></i>' : ico("phone", "ph")) + '<span class="t">' + esc(x.t) + "</span></button>").join("") : '<div class="empty">Nothing yet</div>') + "</div>";
  }
  const LISTS = {
    tray: () => '<div class="apps">' + ["calc", "notepad", "paint", "snip", "terminal", "clock", "folder", "sticky"].map(k => '<button type="button" class="app" data-open="' + k + '" aria-label="' + APPNAME[k] + '">' + APP[k] + '</button>').join("") + "</div>",
    pins: () => '<div class="list"><h4>Pinned clips</h4>' + PINS.map(s => '<button type="button" class="pill" data-paste="' + esc(s) + '">' + (/^#/.test(s) ? '<i class="sw" style="background:' + s + '"></i>' : ico("pin")) + '<span class="t">' + esc(s) + "</span></button>").join("") + "</div>",
    pairo: pairoPane
  };
  function size(el) { el.style.visibility = "hidden"; plate.appendChild(el); const w = el.offsetWidth, h = el.offsetHeight; el.style.visibility = ""; return [w, h]; }
  function show(btn) {
    const k = btn.dataset.list; clearTimeout(hideT);
    const was = plate.classList.contains("on") ? openK : null;
    $$(".tbd", tb).forEach(b => { b.classList.toggle("open", b === btn); b.setAttribute("aria-expanded", b === btn); });
    const br = btn.getBoundingClientRect(), dr = desk.getBoundingClientRect();
    if (was === k) return;
    const pane = frag('<div class="tb-pane">' + LISTS[k]() + "</div>"), sz = size(pane);
    const left = clamp(br.left - dr.left + br.width / 2 - sz[0] / 2, 6, dr.width - sz[0] - 6);
    const olds = $$(".tb-pane", plate).filter(p => p !== pane);
    if (!was) { // rise out of the taskbar
      olds.forEach(p => p.remove());
      plate.classList.add("instant"); plate.style.left = left + "px"; plate.style.width = sz[0] + "px"; plate.style.height = sz[1] + "px"; void plate.offsetWidth; plate.classList.remove("instant", "sink");
      plate.classList.add("on"); plate.inert = false;
    } else { // glide over and crossfade
      olds.forEach(p => { p.classList.add("out"); setTimeout(() => p.remove(), 220); });
      pane.classList.add("in");
      plate.style.left = left + "px"; plate.style.width = sz[0] + "px"; plate.style.height = sz[1] + "px";
      glides++; if (o.onGlide) o.onGlide();
    }
    openK = k;
    if (o.onOpen) o.onOpen(k);
  }
  function hide(now) {
    clearTimeout(hideT);
    hideT = setTimeout(() => { plate.classList.add("sink"); plate.classList.remove("on"); plate.inert = true; openK = null; $$(".tbd", tb).forEach(b => { b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); }); }, now ? 0 : 280);
  }
  tb.addEventListener("pointerover", e => { const b = e.target.closest(".tbd"); if (b && e.pointerType === "mouse") show(b); });
  tb.addEventListener("pointerout", e => { if (e.target.closest(".tbd") && e.pointerType === "mouse") hide(); });
  plate.addEventListener("pointerenter", () => clearTimeout(hideT));
  plate.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hide(); });
  tb.addEventListener("click", e => {
    const b = e.target.closest(".tbd");
    if (b) { if (openK === b.dataset.list && plate.classList.contains("on") && (e.pointerType !== "mouse" || e.detail === 0)) hide(true); else show(b); return; }
    const c = e.target.closest("[data-paste]"); if (c && o.onPaste) o.onPaste(c.dataset.paste, rel(desk, e.clientX || 0, e.clientY || 0));
  });
  tb.addEventListener("keydown", e => { if (e.key === "Escape") hide(true); });
  plate.addEventListener("keydown", e => { if (e.key === "Escape") { hide(true); const b = $(".tbd.open", tb); if (b) b.focus(); } });
  plate.addEventListener("click", e => {
    const at = rel(desk, e.clientX || 0, e.clientY || 0);
    const a = e.target.closest("[data-open]"); if (a) { hide(true); openApp(desk, a.dataset.open, [at[0], Math.max(40, at[1] - 200)]); return; }
    const p = e.target.closest("[data-paste]"); if (p && o.onPaste) { hide(true); o.onPaste(p.dataset.paste, at); return; }
    const q = e.target.closest("[data-pcopy]"); if (q) { chip(desk, at[0], at[1], "Copied. Ready to paste"); }
  });
  document.addEventListener("pointerdown", e => { if (openK && !plate.contains(e.target) && !tb.contains(e.target)) hide(true); });
  PAIRO.subs.push(() => { if (openK === "pairo") { const p = $(".tb-pane", plate); if (p) { p.innerHTML = pairoPane(); const s = [p.offsetWidth, p.offsetHeight]; plate.style.height = s[1] + "px"; } } });
  render();
  return {
    tb: tb,
    setWhere(w) { where = w; hide(true); render(); },
    hide: () => hide(true),
    badge(k, n) { const b = $('.tbd[data-list="' + k + '"]', tb); if (!b) return; $$(".badge", b).forEach(x => x.remove()); if (n) b.insertAdjacentHTML("beforeend", '<span class="badge">' + n + "</span>"); },
    open(k) { const b = $('.tbd[data-list="' + k + '"]', tb); if (b) show(b); }
  };
}

/* ================= 3. Taskbar buttons ================= */
(function taskbar() {
  const stage = $('[data-stage="taskbar"]');
  const desk = frag('<div class="desk"></div>');
  stage.prepend(desk);
  const hints = Hints("taskbar", desk);
  const note = Notepad("Reply.txt - Notepad", "Hi Noa,\n\nHere's the link for tomorrow: ", "tb-np");
  note.el.style.left = "5%"; note.el.style.top = "12%"; note.el.style.width = "min(360px,48%)"; $(".np-body", note.el).style.height = "160px";
  const card = frag('<div class="setcard"><h4><img src="assets/dusk-icon.svg" alt="">Dusk · Taskbar</h4><p style="margin-top:0">Where they sit</p><div class="seg" role="group" aria-label="Where the buttons sit"><button type="button" aria-pressed="false" data-where="corner">Corner</button><button type="button" aria-pressed="true" data-where="next">Next to apps</button></div><p>' + "Your copies wait beside them." + "</p></div>");
  desk.append(note.el, card);
  let seen = {};
  const bar = Taskbar(desk, {
    clips: ["Meeting moved to Thursday", "https://example.com/q4-launch"], notepadRun: true, where: "next", apps: ["start", "folder", "edge", "notepad", "terminal"],
    onOpen: k => { hints.done("open"); seen[k] = 1; },
    onGlide: () => hints.done("glide"),
    onPaste: (t, at) => { note.insert(t); chip(desk, at[0], at[1] - 10, "Pasted"); hints.done("paste"); }
  });
  $$("[data-where]", card).forEach(b => b.onclick = () => {
    $$("[data-where]", card).forEach(x => x.setAttribute("aria-pressed", x === b));
    bar.setWhere(b.dataset.where); if (b.dataset.where === "corner") hints.done("where");
  });
  leave.taskbar = () => bar.hide();
})();

/* ================= 4. Pairo ================= */
(function pairo() {
  const stage = $('[data-stage="pairo"]'); stage.classList.add("pairo-stage");
  const phone = frag('<div class="phone" role="region" aria-label="A phone with the Pairo page"><span class="ph-island"></span><div class="ph-scr">' +
    '<div class="ph-status"><span class="ph-clock">' + hhmm(new Date()) + '</span><span>&#9679;&#9679;&#9679; 5G</span></div>' +
    '<div class="ph-head">' + ico("menu") + '<b>Pairo</b><span class="sp"></span>' + ico("search") + '<span class="ph-clear">Clear all</span></div>' +
    '<div class="ph-tabs" role="group" aria-label="Show"><button type="button" aria-pressed="true" data-tab="all">All</button><button type="button" aria-pressed="false" data-tab="text">Text</button><button type="button" aria-pressed="false" data-tab="photo">Files</button><button type="button" aria-pressed="false" data-tab="pin" aria-label="Pinned">' + ico("pin") + "</button></div>" +
    '<div class="ph-list"></div>' +
    '<div class="ph-bottom"><button type="button" class="ph-plus" aria-label="Send a photo or file">' + ico("plus") + '</button><label class="ph-in"><input type="text" placeholder="Paste or type" aria-label="Text to send to the PC" spellcheck="false" enterkeyhint="send"><button type="button" aria-label="Send to PC" disabled>' + ico("send") + "</button></label></div>" +
    '<div class="ph-sheet" aria-hidden="true"><h5>Recent photos <button type="button" data-cancel>Cancel</button></h5><div class="pics">' +
    [["th-sea", "sea.jpg"], ["th-hills", "sunset.jpg"], ["th-desert", "dunes.jpg"]].map(p => '<button type="button" class="' + p[0] + '" data-pic="' + p[0] + '" data-name="' + p[1] + '" aria-label="Send ' + p[1] + '"></button>').join("") + "</div></div>" +
    '<div class="ph-banner" aria-live="polite"><img src="assets/dusk-icon.svg" alt=""><div><b>Dusk</b><span></span></div></div>' +
    "</div></div>");
  const pc = frag('<div class="pairo-pc"><div class="desk"></div></div>');
  stage.prepend(phone, pc);
  const desk = $(".desk", pc);
  const hints = Hints("pairo", desk);
  const CLIPS = [{ t: "Call Dana back" }, { t: "https://example.com/q4-launch" }, { t: "Wi-Fi: dusk-guest / sunset42" }];
  const mini = frag('<div class="mini-pop"><div class="pop">' +
    cell("Copied text", '<div class="pc-clips">' + CLIPS.map((c, i) => '<div class="pill" draggable="false" data-c="' + i + '">' + (/^https?:/.test(c.t) ? ico("link") : "") + '<span class="t">' + esc(c.t.replace(/^https?:\/\//, "")) + '</span><button type="button" class="pb" data-tophone="' + i + '" aria-label="Send ' + esc(c.t) + ' to phone" title="Send to phone">' + ico("phone") + "</button></div>").join("") + "</div>") +
    cell("Pairo", '<div class="pairo-row" aria-live="polite"></div><span class="corner" style="right:40px">' + ico("folder") + '</span><span class="corner">' + ico("phone") + "</span>", "", ' data-pairo-blk') +
    "</div></div>");
  desk.appendChild(mini);
  const pblk = $("[data-pairo-blk] .blk", mini); pblk.classList.add("pairo-blk");
  const toast = frag('<div class="toast" aria-live="polite"><div class="t-app"><img src="assets/dusk-icon.svg" alt="">Pairo</div><i class="t-img"></i><b></b><span></span></div>');
  desk.appendChild(toast);
  const bar = Taskbar(desk, { apps: ["start", "folder", "edge", "notepad"], noSearch: true, onOpen: k => { if (k === "pairo") { hints.done("bar"); bar.badge("pairo", 0); unseen = 0; } } });
  let unseen = 0, tab = "all", toastT = 0, banT = 0;
  const list = $(".ph-list", phone), input = $(".ph-in input", phone), sendB = $(".ph-in button", phone), sheet = $(".ph-sheet", phone), banner = $(".ph-banner", phone);
  sheet.inert = true;

  function dayOf(d) { const t = new Date(); t.setHours(0, 0, 0, 0); return d >= t ? "Today" : "Yesterday"; }
  function drawPhone(freshId) {
    let it = PAIRO.items.filter(x => tab === "all" || (tab === "pin" ? x.pin : x.kind === tab));
    it = it.filter(x => x.pin).concat(it.filter(x => !x.pin));
    let h = "", day = "";
    if (it.some(x => x.pin) && tab !== "pin") h += '<div class="ph-day">Pinned</div>';
    let inPinned = true;
    it.forEach(x => {
      if (inPinned && !x.pin) { inPinned = false; day = ""; }
      if (!x.pin && dayOf(x.at) !== day) { day = dayOf(x.at); h += '<div class="ph-day">' + day + "</div>"; }
      const who = (x.from === "phone" ? "Sent " : "From PC ") + hhmm(x.at);
      if (x.kind === "photo") h += '<div class="ph-pics" data-id="' + x.id + '"><i class="' + x.c + '"></i></div><small>' + who + " · " + esc(x.t) + "</small>";
      else h += '<div class="ph-item' + (x.id === freshId ? " flash-new" : "") + '" data-id="' + x.id + '"><div class="tx"><div>' + esc(x.t) + "</div><small>" + who + '</small></div><button type="button" data-copy aria-label="Copy">' + ico("copy") + '</button><button type="button" data-pin aria-pressed="' + !!x.pin + '" aria-label="' + (x.pin ? "Unpin" : "Pin") + '" class="' + (x.pin ? "pinned" : "") + '">' + ico("pin") + '</button><button type="button" data-del aria-label="Remove">' + ico("x") + "</button></div>";
    });
    list.innerHTML = h || '<div class="ph-day">Nothing here yet</div>';
  }
  function drawPC() {
    const row = $(".pairo-row", mini);
    row.innerHTML = PAIRO.items.slice(0, 4).map(x => x.kind === "photo" ? '<span class="pic ' + x.c + '" title="' + esc(x.t) + '"></span>' : '<button type="button" class="pill" data-pcopy>' + (x.from === "pc" ? ico("send") : "") + '<span class="t">' + esc(x.t) + "</span></button>").join("");
  }
  PAIRO.subs.push(it => { drawPhone(it && it.id); drawPC(); });
  drawPhone(); drawPC();

  function toPC(it) {
    PAIRO.add(it);
    const photo = it.kind === "photo";
    $(".t-img", toast).className = "t-img " + (photo ? it.c : ""); $(".t-img", toast).style.display = photo ? "" : "none";
    $("b", toast).textContent = photo ? "A photo from your phone" : it.t; $("span", toast).textContent = photo ? it.t + " · Click to copy it" : "From your phone · ready to paste";
    toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("on"), 3200);
    unseen++; bar.badge("pairo", unseen);
    hints.done("fromphone");
  }
  function toPhone(t) {
    PAIRO.add({ kind: "text", t: t, from: "pc" });
    $("span", banner).textContent = t + " · from your PC";
    banner.classList.add("on"); clearTimeout(banT); banT = setTimeout(() => banner.classList.remove("on"), 2800);
    hints.done("tophone");
  }
  // phone side
  input.addEventListener("input", () => { sendB.disabled = !input.value.trim(); });
  function sendText() { const t = input.value.trim(); if (!t) return; input.value = ""; sendB.disabled = true; toPC({ kind: "text", t: t, from: "phone" }); }
  sendB.onclick = sendText;
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); sendText(); } });
  $(".ph-plus", phone).onclick = () => { sheet.inert = false; sheet.classList.add("on"); sheet.setAttribute("aria-hidden", "false"); $(".pics button", sheet).focus({ preventScroll: true }); };
  sheet.addEventListener("click", e => {
    const b = e.target.closest("[data-pic]");
    if (b || e.target.closest("[data-cancel]")) { sheet.inert = true; sheet.classList.remove("on"); sheet.setAttribute("aria-hidden", "true"); $(".ph-plus", phone).focus({ preventScroll: true }); }
    if (b) later(250, () => toPC({ kind: "photo", t: b.dataset.name, c: b.dataset.pic, from: "phone" }));
  });
  $(".ph-tabs", phone).addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (!b) return; tab = b.dataset.tab; $$("[data-tab]", phone).forEach(x => x.setAttribute("aria-pressed", x === b)); drawPhone(); });
  list.addEventListener("click", e => {
    const row = e.target.closest("[data-id]"); if (!row) return;
    const it = PAIRO.items.find(x => x.id === row.dataset.id); if (!it) return;
    if (e.target.closest("[data-pin]")) { it.pin = !it.pin; if (it.pin) hints.done("pin"); drawPhone(); return; }
    if (e.target.closest("[data-del]")) { PAIRO.items.splice(PAIRO.items.indexOf(it), 1); PAIRO.emit(null); return; }
    if (e.target.closest("[data-copy]")) { const b = e.target.closest("[data-copy]"); b.innerHTML = ico("check"); setTimeout(() => { b.innerHTML = ico("copy"); }, 1200); }
  });
  // PC side: the phone button on a clip, or drag the clip onto the Pairo block
  mini.addEventListener("click", e => {
    const b = e.target.closest("[data-tophone]");
    if (b) { const at = rel(desk, e.clientX || 0, e.clientY || 0); chip(desk, at[0], at[1], "Sent to your phone"); toPhone(CLIPS[+b.dataset.tophone].t); return; }
    if (e.target.closest("[data-pcopy]")) { const at = rel(desk, e.clientX || 0, e.clientY || 0); chip(desk, at[0], at[1], "Copied. Ready to paste"); }
  });
  $$(".pc-clips .pill", mini).forEach(p => {
    p.tabIndex = 0; p.setAttribute("role", "button"); p.setAttribute("aria-label", "Copied: " + CLIPS[+p.dataset.c].t);
    p.addEventListener("pointerdown", ev => {
      if (ev.button !== 0 || ev.target.closest("[data-tophone]")) return;
      if (ev.pointerType !== "mouse") return; // touch keeps scrolling; it has the phone button
      ev.preventDefault();
      const sx = ev.clientX, sy = ev.clientY; let ghost = null;
      const over = (x, y) => { const r = pblk.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };
      const mv = m => {
        if (!ghost && Math.hypot(m.clientX - sx, m.clientY - sy) > 6) { ghost = p.cloneNode(true); ghost.classList.add("drag-pill"); ghost.querySelector(".pb").remove(); const w = frag('<div class="pop" style="display:block"></div>'); w.appendChild(ghost); document.body.appendChild(w); ghost = w; }
        if (ghost) { const g = ghost.firstChild; g.style.left = m.clientX + "px"; g.style.top = m.clientY + "px"; pblk.classList.toggle("over", over(m.clientX, m.clientY)); }
      };
      const up = u => {
        document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
        if (ghost) { ghost.remove(); pblk.classList.remove("over"); if (over(u.clientX, u.clientY)) { toPhone(CLIPS[+p.dataset.c].t); const at = rel(desk, u.clientX, u.clientY); chip(desk, at[0], at[1], "Sent to your phone"); } }
        else { const at = rel(desk, u.clientX, u.clientY); chip(desk, at[0], at[1], "Pasted"); }
      };
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
    });
    p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const r = p.getBoundingClientRect(), at = rel(desk, r.left + r.width / 2, r.top); chip(desk, at[0], at[1], "Pasted"); } });
  });
  setInterval(() => { $(".ph-clock", phone).textContent = hhmm(new Date()); }, 30000);
  leave.pairo = () => { bar.hide(); sheet.classList.remove("on"); sheet.inert = true; };
})();

/* ================= Get Dusk ================= */
if (QUOTES.length) {
  const g = $("#quote-grid");
  QUOTES.forEach(q => { const t = document.createElement("div"); t.className = "quote"; const sp = document.createElement("span"); sp.textContent = "\u201C" + q.text + "\u201D"; const b = document.createElement("b"); b.textContent = "\u2014 " + q.name; t.appendChild(sp); t.appendChild(b); g.appendChild(t); });
  $("#quotes").hidden = false;
}
(function film() {
  const dlg = $("#film"), btn = $("[data-trailer]"), v = $("video", dlg);
  btn.hidden = false;
  btn.addEventListener("click", () => { dlg.showModal(); v.play().catch(() => {}); });
  $("[data-close]", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { v.pause(); btn.focus({ preventScroll: true }); });
})();

/* ---------------- the tip sheet ---------------- */
(function () {
  const dlg = $("#tip"), receipt = $(".receipt", dlg), frameBox = $(".receipt-frame", dlg), reveal = $("[data-reveal]", dlg);
  let opener = null, frame = null;
  $$("[data-support]").forEach(a => { a.href = TIP_URL; });
  function showKofi() {
    receipt.hidden = false; reveal.hidden = true;
    if (!frame) {
      frame = document.createElement("iframe");
      frame.id = "kofiframe"; frame.title = "Tip Dusk on Ko-fi"; frame.height = "712"; frame.style.padding = "4px";
      frame.addEventListener("load", () => { const w = $(".receipt-wait", frameBox); if (w) w.remove(); });
      frame.src = KOFI_EMBED;
      frameBox.appendChild(frame);
    }
  }
  function open(mode, from) {
    opener = from || document.activeElement;
    dlg.classList.remove("mode-dl", "mode-support"); dlg.classList.add("mode-" + mode);
    if (mode === "support") showKofi(); else if (!frame) { receipt.hidden = true; reveal.hidden = false; }
    if (!dlg.open) dlg.showModal();
    const f = mode === "support" ? $("[data-close]", dlg) : (reveal.hidden ? $("[data-close]", dlg) : reveal);
    f.focus({ preventScroll: true });
    $(".sheet-scroll", dlg).scrollTop = 0;
  }
  function close() { if (!dlg.open) return; dlg.close(); }
  dlg.addEventListener("close", () => { if (opener && opener.focus) opener.focus({ preventScroll: true }); });
  reveal.addEventListener("click", () => { showKofi(); setTimeout(() => receipt.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }), 50); });
  $("[data-close]", dlg).addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
  // The link itself starts the download; the sheet only opens beside it.
  $$("[data-download]").forEach(a => a.addEventListener("click", function () { open("dl", this); }));
  $$("[data-support]").forEach(a => a.addEventListener("click", function (e) { e.preventDefault(); open("support", this); }));
  window.__tipSheet = { open: open, close: close };
})();
})();
