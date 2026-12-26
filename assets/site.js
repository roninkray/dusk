/* Dusk website: one scrolling page, four playgrounds that behave like the app, and the tip sheet.
   No network calls, except the Ko-fi panel, once you reach it (last level, phone page) or the sheet opens. */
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
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function frag(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const later = (ms, f) => setTimeout(f, reduce ? Math.min(ms, 30) : ms);
const hhmm = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const root = document.documentElement;
// strings put together here (the rest are looked up by lang.js): same dictionary, from words.js
const tx = (s, key) => ((window.I18N || {})[root.lang] || {})[key || s] || s;
const nm = s => tx(s, "name:" + s);
// Hebrew mirrors the page and the road. The pretend desktops stay left to right; the words laid on them don't.
const RTL = root.dir === "rtl", DIR = RTL ? -1 : 1;
const uidir = el => { if (RTL) el.dir = "rtl"; return el; };
// a language switch reloads the page: each part adds what it wants carried over, and reads it back from `kept`
const kept = window.LangSwap || {}, keeps = [];
addEventListener("langswap", e => keeps.forEach(f => f(e.detail)));
// arriving from a switch, nothing plays its entrance again (site.css); transitions come back once the page is built
const settle_in = () => setTimeout(() => root.classList.add("settled"), 400);

/* ---------------- icons: the app's own Segoe Fluent glyphs when the visitor has the font (Windows), drawn ones otherwise ---------------- */
const GL = { copy: "E8C8", cut: "E8C6", paste: "E77F", undo: "E7A7", crop: "E7A8", palette: "E790", translate: "F2B7", more: "E712", moon: "E708", cup: "EC32",
  timer: "E916", calc: "E8EF", emoji: "E76E", lock: "E72E", mic: "E720", history: "E81C", phone: "E8EA", pin: "E718", trash: "E74D", link: "E71B", open: "E8A7",
  search: "E721", swap: "E8AB", folder: "E8B7", send: "E724", check: "E73E", x: "E711", plus: "E710", volume: "E767", mute: "E74F", sun: "E706",
  play: "E768", pause: "E769", prev: "E892", next: "E893" };
let FLUENT = false;
const ico = (n, c) => FLUENT && GL[n]
  ? '<svg class="ico fl' + (c ? " " + c : "") + '" viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="12.5" text-anchor="middle" dominant-baseline="central">&#x' + GL[n] + ";</text></svg>"
  : '<svg class="ico' + (c ? " " + c : "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
function loadFluent() {
  if (/[?&]icons=svg/.test(location.search) || !window.FontFace) return Promise.resolve(false);
  try {
    const f = new FontFace("DuskFluent", 'local("Segoe Fluent Icons"), local("Segoe MDL2 Assets")');
    return Promise.race([f.load().then(() => { document.fonts.add(f); return true; }), new Promise(r => setTimeout(() => r(false), 700))]).catch(() => false);
  } catch (e) { return Promise.resolve(false); }
}

// where a point is inside an element, in the element's own pixels (it may be scaled while it moves in)
function kOf(el) { const r = el.getBoundingClientRect(); return { r: r, k: (el.offsetWidth ? r.width / el.offsetWidth : 1) || 1 }; }
function rel(host, cx, cy) { const o = kOf(host); return [(cx - o.r.left) / o.k, (cy - o.r.top) / o.k]; }
// a word of feedback floating up from a point inside host
function chip(host, x, y, html, ms) {
  const c = frag('<div class="chip" dir="auto">' + html + "</div>"), w = host.clientWidth;
  if (RTL) c.dir = "rtl";
  c.style.left = (w > 200 ? clamp(x, 100, w - 100) : x) + "px"; c.style.top = Math.max(y, 50) + "px";
  host.appendChild(c); setTimeout(() => c.remove(), ms || 1800);
}
// something flies from one element to another, above everything
function fly(from, to, bg, done) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (reduce || !a.width || !b.width) { if (done) done(); return; }
  const f = frag('<div class="fly"></div>'); f.style.backgroundImage = bg;
  f.style.left = (a.left + a.width / 2 - 23) + "px"; f.style.top = (a.top + a.height / 2 - 23) + "px";
  document.body.appendChild(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const an = f.animate([{ transform: "translate(0,0) scale(1.15)", opacity: 1 }, { transform: "translate(" + dx * .5 + "px," + (dy * .5 - 80) + "px) scale(1)", opacity: 1, offset: .5 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.35)", opacity: .2 }],
    { duration: 820, easing: "cubic-bezier(.45,0,.2,1)" });
  an.onfinish = () => { f.remove(); if (done) done(); };
}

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
  edge: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#1a8ad8"/><path d="M8 22c2-9 13-12 20-7 3 2 3 7-2 7h-9c0 5 6 8 14 5-3 5-9 7-14 5-5-2-9-6-9-10z" fill="#4fd38a"/></svg>',
  search: '<svg viewBox="0 0 40 40"><circle cx="18" cy="18" r="8" fill="none" stroke="#e8e9f0" stroke-width="2.6"/><path d="M24 24l7 7" stroke="#e8e9f0" stroke-width="2.6" stroke-linecap="round"/></svg>'
};
const APPNAME = { calc: "Calculator", notepad: "Notepad", paint: "Paint", snip: "Snipping Tool", terminal: "Terminal", folder: "File Explorer", settings: "Settings", sticky: "Sticky Notes", clock: "Clock", edge: "Edge", search: "Search" };
const PDF = '<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M6 2h26l14 14v36a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#f4f5f7"/><path d="M32 2v12a2 2 0 0 0 2 2h12z" fill="#d5d8de"/><rect x="4" y="30" width="30" height="14" rx="2" fill="#d93a3a"/><text x="19" y="40.5" font-family="Segoe UI,Arial" font-size="9" font-weight="700" fill="#fff" text-anchor="middle">PDF</text></svg>';
const PIC = n => "url(assets/pic-" + n + ".jpg)";
const TILES = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="stroke-width:1.7"><rect x="4.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.8"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.8"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.8"/></svg>';

/* ================= the world: a dusk sky, stars, the planet, hills and a city; a camera that travels from level to level ================= */
const JOURNEY = root.classList.contains("journey");
const SKY = [["#2a2f6e", "#6d4a92", "#f08f7e"], ["#1d2160", "#4b3683", "#c8657f"], ["#12164a", "#2b2568", "#7a4683"], ["#080b26", "#141640", "#33285c"]];
const hex2 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
function mix(a, b, t) { const x = hex2(a), y = hex2(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
function skyAt(p) { const q = clamp(p, 0, 1) * (SKY.length - 1), k = Math.min(Math.floor(q), SKY.length - 2), t = q - k; return SKY[k].map((c, j) => mix(c, SKY[k + 1][j], t)); }
(function stars() {
  let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  $$(".stars").forEach((host, j) => { let h = ""; for (let i = 0; i < (j ? 70 : 90); i++) { const z = rnd(); h += '<i style="left:' + (rnd() * 100).toFixed(2) + "%;top:" + (rnd() * 100).toFixed(2) + "%;opacity:" + (0.25 + z * 0.75).toFixed(2) + ";transform:scale(" + (0.5 + z).toFixed(2) + ')"></i>'; } host.innerHTML = h; });
})();
// a title's words, each in its own mask (the DUSK wordmark rises as one word)
const split = h => {
  let i = 0; const parts = [];
  h.childNodes.forEach(n => {
    if (n.nodeType === 3) n.textContent.split(/( +)/).forEach(w => { if (!w) return; parts.push(/^ +$/.test(w) ? " " : '<span class="w"><span style="--i:' + (i++) + '">' + esc(w) + "</span></span>"); });
    else parts.push('<span class="w"><span style="--i:' + (i++) + '">' + n.outerHTML + "</span></span>");
  });
  h.innerHTML = parts.join("");
};
// the English is kept, so wording that arrives later (edits.json, the text editor) can be cut again
$$("[data-split]").forEach(h => {
  const S = window.SiteText, whole = h.hasAttribute("data-i18n"), en = h.cloneNode(!whole);
  if (whole) en.innerHTML = S ? S.ofAttr(h, "html") : h.innerHTML;
  else en.childNodes.forEach((n, k) => { if (n.nodeType === 3 && S) n.textContent = S.ofText(h.childNodes[k]); });
  h.__keys = (whole ? [en.innerHTML] : [...en.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent)).map(t => t.replace(/\s+/g, " ").trim()).filter(Boolean);
  const worded = () => { const c = en.cloneNode(true); c.removeAttribute("data-i18n"); if (whole) c.setAttribute("data-i18n", ""); if (S) S.walk(c); return c; };
  let last = worded().innerHTML; split(h);
  addEventListener("words", () => { const c = worded(); if (c.innerHTML === last) return; last = c.innerHTML; h.replaceChildren(...c.childNodes); split(h); });
});

const secs = $$(".levels > .sec"), N = secs.length, live = $("#live");
const enter = {}, leave = {};
let activeId = null, camP = 0; // camP: 0 at the start, 1 at Get Dusk (Pick a colour reads the sky there)
const nameHTML = s => s.id === "get" ? esc(nm("Get")) + ' <span class="dusk">Dusk</span>' : esc(nm(s.dataset.name));
const SVGU = n => '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>';

/* ---------- levels cleared: remembered on this browser, shown in the HUD ---------- */
const PLAY = ["wiggle", "ring", "taskbar", "pairo"];
const cleared = (function () { try { return JSON.parse(localStorage.getItem("dusk-levels") || "{}") || {}; } catch (e) { return {}; } })();
const steps = {}; // id -> [done, total], for the XP bar
function saveCleared() { try { localStorage.setItem("dusk-levels", JSON.stringify(cleared)); } catch (e) {} }

const J = JOURNEY ? Journey() : { measure() {}, go() {}, xp() {}, mark() {}, index: () => 0 };

function Journey() {
  const hudOl = $(".hud-lv"), xpFill = $(".hud-xp i");
  const layers = $$(".sky-l"), starsEl = $$(".stars"), planet = $(".planet"), comet = $(".comet"), pars = $$(".par");
  const track = document.createElement("div"); track.className = "track"; track.setAttribute("aria-hidden", "true"); document.body.appendChild(track);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  hudOl.innerHTML = secs.map((s, i) => '<li><a href="#' + s.id + '" data-lv="' + i + '" style="--tint:' + s.dataset.tint + '">' + SVGU(s.dataset.icon) +
    '<span class="hl-n" dir="auto">' + esc(tx(s.dataset.short, "hud:" + s.dataset.short)) + '</span><span class="sr-only">' + (i > 0 && i < N - 1 ? tx(", level {n}").replace("{n}", i) : "") + '</span><b class="hl-ok" aria-hidden="true">' + SVGU("check") + "</b></a></li>").join("");
  const pills = $$("a", hudOl);
  secs.forEach(s => s.classList.add("reveal"));
  const movers = secs.map(s => ({ s: s, copy: $(".copy", s), stage: $(".stage, .hero-media", s), last: {} }));
  const PL = .1; // a short plateau at each level, then the road to the next one
  let W = innerWidth, vh = innerHeight, slot = 360, L = 0, T = 0, vel = 0, raf = 0, lastT = 0, tw = null, idleT = 0, lastY = scrollY, dir = 1;

  function fromScroll(y) {
    const s = clamp(y / slot, 0, N - 1), i = Math.floor(s), f = s - i;
    if (i >= N - 1 || f <= PL) return i;
    if (f >= 1 - PL) return i + 1;
    const t = (f - PL) / (1 - 2 * PL); return i + t * t * (3 - 2 * t);
  }
  function measure() {
    W = innerWidth; vh = innerHeight; slot = Math.round(clamp(vh * .5, 300, 460));
    track.style.height = (vh + (N - 1) * slot) + "px";
    drawLands();
    kick();
  }
  // hills, a city and the near ground, wide enough for the whole road, each moving at its own depth
  let landsW = 0;
  function drawLands() {
    if (Math.abs(landsW - W) < 2 && pars[0].firstChild) return; landsW = W;
    let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    pars.forEach(p => {
      const k = +p.dataset.k, kind = p.dataset.kind, w = Math.ceil(W * (1.25 + k * (N - 1))), h = Math.round(vh * (kind === "far" ? .42 : kind === "city" ? .3 : .13));
      let svg = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none">';
      if (kind === "far") {
        [[.35, "rgba(70,48,130,.42)", 180], [.6, "rgba(44,30,96,.6)", 120]].forEach(r => {
          let d = "M0 " + h; for (let x = 0; x <= w + r[2]; x += r[2]) { const y = h * (1 - r[0] - rnd() * r[0] * .9); d += " L" + x + " " + y.toFixed(1); }
          svg += '<path d="' + d + " L" + (w + r[2]) + " " + h + 'z" fill="' + r[1] + '" stroke-linejoin="round"/>';
        });
      } else if (kind === "city") {
        let x = 0, b = "", win = "";
        while (x < w) {
          const bw = 26 + rnd() * 64, bh = h * (.25 + rnd() * .75), gap = rnd() < .25 ? 30 + rnd() * 120 : 2 + rnd() * 6;
          b += '<rect x="' + x.toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2"/>';
          if (rnd() < .2) b += '<rect x="' + (x + bw / 2 - 1).toFixed(1) + '" y="' + (h - bh - 14).toFixed(1) + '" width="2" height="14"/>';
          for (let wy = h - bh + 8; wy < h - 6; wy += 11) for (let wx = x + 5; wx < x + bw - 6; wx += 9) if (rnd() < .13) win += '<rect x="' + wx.toFixed(1) + '" y="' + wy.toFixed(1) + '" width="3" height="4"/>';
          x += bw + gap;
        }
        svg += '<g fill="#1a1540" opacity=".92">' + b + '</g><g fill="#FFD79A" opacity=".55">' + win + "</g>";
      } else {
        let d = "M0 " + h; for (let x = 0; x <= w + 240; x += 240) d += " Q" + (x + 120) + " " + (h * (.18 + rnd() * .3)).toFixed(1) + " " + (x + 240) + " " + (h * (.35 + rnd() * .2)).toFixed(1);
        svg += '<path d="' + d + " L" + (w + 240) + " " + h + 'z" fill="#120f31"/>';
      }
      p.innerHTML = svg + "</svg>";
      p.style.width = w + "px";
      if (kind === "near") secs.forEach((s, i) => { // a beacon at each stop on the road
        const b = document.createElement("i"); b.className = "beacon"; b.dataset.lv = i; b.style.left = (i * W * k + W * .4) + "px"; b.style.setProperty("--tint", s.dataset.tint); p.appendChild(b);
      });
    });
    beacons();
  }
  function beacons() { $$(".beacon").forEach(b => { const s = secs[+b.dataset.lv]; b.classList.toggle("done", !!cleared[s.id]); b.classList.toggle("now", s.id === activeId); }); }

  function jump() { T = L = fromScroll(scrollY); vel = 0; render(); }
  function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, Math.max(.001, (now - lastT) / 1000)); lastT = now;
    T = fromScroll(scrollY);
    const prev = L;
    if (reduce) L = Math.round(T);
    else { L += (T - L) * (1 - Math.exp(-dt * 9)); if (Math.abs(T - L) < .002) L = T; }
    vel = (L - prev) / dt;
    render();
    if (L !== T || Math.abs(vel) > .002) kick();
  }
  function put(m, key, el, tr, op, vis) {
    if (!el) return;
    if (m.last[key + "t"] !== tr) { el.style.transform = tr; m.last[key + "t"] = tr; }
    if (m.last[key + "o"] !== op) { el.style.opacity = op; m.last[key + "o"] = op; }
  }
  function render() {
    const P = L / (N - 1); camP = P;
    const q = P * 3;
    layers.forEach((l, i) => { l.style.opacity = clamp(q - i, 0, 1).toFixed(3); });
    const fr = L - Math.floor(L), hop = Math.sin(Math.PI * fr);
    starsEl[0].style.opacity = (.15 + P * .85).toFixed(3); starsEl[0].style.transform = "translate3d(" + (-L * W * .03).toFixed(1) + "px,0,0)";
    starsEl[1].style.opacity = (.1 + P * .7).toFixed(3); starsEl[1].style.transform = "translate3d(" + (-L * W * .015).toFixed(1) + "px,0,0)";
    planet.style.transform = "translate(" + (-50 - P * 60).toFixed(2) + "%," + (-62 + P * 40).toFixed(2) + "%) rotate(" + (P * -14).toFixed(2) + "deg)";
    pars.forEach(p => { const k = +p.dataset.k; p.style.transform = "translate3d(" + (-L * W * k).toFixed(1) + "px," + (hop * 26 * k).toFixed(1) + "px,0)"; });
    // a comet crosses the sky while you travel
    const sp = Math.min(1, Math.abs(vel) * .9);
    comet.style.opacity = (sp * hop).toFixed(3);
    comet.style.transform = "translate3d(" + ((vel >= 0 ? .92 - fr * .75 : .17 + (1 - fr) * .75) * W).toFixed(0) + "px," + (vh * (.16 + fr * .05)).toFixed(0) + "px,0) rotate(" + (vel >= 0 ? -8 : 188) + "deg) scaleX(" + (.4 + sp).toFixed(2) + ")";
    movers.forEach((m, i) => {
      const d = i - L, a = Math.abs(d), s = m.s;
      const vis = a < 1.02;
      if (m.last.vis !== vis) { s.style.visibility = vis ? "" : "hidden"; m.last.vis = vis; }
      const isIn = a < .35; if (isIn) s.classList.add("in"); else if (a > .75) s.classList.remove("in");
      const inert = a > .5; if (m.last.inert !== inert) { s.inert = inert; m.last.inert = inert; }
      if (!vis) return;
      if (reduce) s.style.opacity = a < .5 ? "" : "0"; // no travel: the levels share one spot, so only one may show
      if (reduce || a < .0006) { put(m, "c", m.copy, "", ""); put(m, "s", m.stage, "", ""); return; } // at rest: no transform at all (the playgrounds measure the pointer)
      const op = clamp(1 - a * 1.15, 0, 1).toFixed(3);
      put(m, "c", m.copy, "translate3d(" + (d * DIR * W * 1.05).toFixed(1) + "px," + (a * 30).toFixed(1) + "px,0)", op);
      put(m, "s", m.stage, "perspective(1600px) translate3d(" + (d * DIR * W * .8).toFixed(1) + "px," + (a * 60).toFixed(1) + "px,0) rotateY(" + (-d * DIR * 18).toFixed(2) + "deg) scale(" + (1 - a * .12).toFixed(4) + ")", op);
    });
    setActive(clamp(Math.round(L), 0, N - 1));
  }
  function setActive(i) {
    const s = secs[i], id = s.id; if (id === activeId) return;
    const old = activeId; activeId = id;
    pills.forEach((a, j) => { if (j === i) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); a.classList.toggle("past", j < i); });
    root.style.setProperty("--tint", s.dataset.tint || "#FFD2A6");
    root.classList.toggle("at-start", i === 0);
    if (old !== null) live.textContent = (i > 0 && i < N - 1 ? tx("Level {n} of 4: ").replace("{n}", i) : "") + nm(s.dataset.name);
    if (old !== null && history.replaceState) history.replaceState(null, "", i ? "#" + id : location.pathname + location.search);
    beacons();
    if (old && leave[old]) leave[old]();
    if (enter[id]) enter[id]();
  }

  /* ---------- the road: native scroll is the truth; after a pause it settles on a level ---------- */
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function stopTween() { if (tw) { cancelAnimationFrame(tw.raf); tw = null; } }
  function tweenTo(y, dur) {
    stopTween(); clearTimeout(idleT);
    const from = scrollY; if (Math.abs(y - from) < 1) return;
    if (reduce) { scrollTo(0, y); return; }
    tw = { from: from, to: y, t0: performance.now(), dur: dur };
    const st = now => { if (!tw) return; const t = clamp((now - tw.t0) / tw.dur, 0, 1); scrollTo(0, Math.round(tw.from + (tw.to - tw.from) * easeIO(t))); if (t < 1) tw.raf = requestAnimationFrame(st); else tw = null; };
    tw.raf = requestAnimationFrame(st);
  }
  function settle() {
    const s = scrollY / slot, i = Math.floor(s), f = s - i;
    if (i >= N - 1 || f < .003 || f > .997) return;
    tweenTo((dir >= 0 ? (f > PL ? i + 1 : i) : (f < 1 - PL ? i : i + 1)) * slot, 460);
  }
  addEventListener("scroll", () => {
    const y = scrollY;
    if (!tw) { if (y !== lastY) dir = y > lastY ? 1 : -1; clearTimeout(idleT); idleT = setTimeout(settle, 150); }
    lastY = y; kick();
  }, { passive: true });
  ["wheel", "touchstart", "pointerdown"].forEach(ev => addEventListener(ev, () => { if (tw) { stopTween(); } }, { passive: true }));
  function go(i, how) {
    i = clamp(i, 0, N - 1);
    const cur = Math.round(L);
    tweenTo(i * slot, 420 + 170 * Math.min(4, Math.abs(i - cur)));
    if (how === "focus") { const h = $("h1,h2", secs[i]); setTimeout(() => { h.tabIndex = -1; h.focus({ preventScroll: true }); }, reduce ? 0 : 500); }
  }
  hudOl.addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); go(+a.dataset.lv, e.detail === 0 ? "focus" : null); });
  $$('a[href^="#"]').forEach(a => { if (a.closest(".hud")) return; const i = secs.findIndex(s => "#" + s.id === a.getAttribute("href")); if (i < 0) return; a.addEventListener("click", e => { e.preventDefault(); go(i, e.detail === 0 || a.classList.contains("skip") ? "focus" : null); }); });
  const typing = t => t && t.closest && t.closest("input,textarea,select,video,[contenteditable],[role=slider],[data-nokeys],.ring");
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector("dialog[open]") || typing(e.target)) return;
    const k = e.key, cur = Math.round(T);
    if (k === " " && e.target.closest && e.target.closest("a,button,summary,label")) return;
    let to = null;
    const fwd = RTL ? "ArrowLeft" : "ArrowRight", bwd = RTL ? "ArrowRight" : "ArrowLeft";
    if (k === "ArrowDown" || k === fwd || k === "PageDown" || (k === " " && !e.shiftKey)) to = cur + 1;
    else if (k === "ArrowUp" || k === bwd || k === "PageUp" || (k === " " && e.shiftKey)) to = cur - 1;
    else if (k === "Home") to = 0; else if (k === "End") to = N - 1;
    if (to === null || e.shiftKey && k !== " ") return;
    e.preventDefault(); go(to);
  });
  addEventListener("resize", () => { const i = Math.round(L); measure(); scrollTo(0, i * slot); lastY = scrollY; jump(); });
  // start where the address says (#ring …), without travelling there; after a language switch, on the level you were on
  const want = secs.findIndex(s => s.id === kept.level);
  const h0 = want >= 0 ? want : secs.findIndex(s => "#" + s.id === location.hash);
  measure();
  if (h0 > 0) scrollTo(0, h0 * slot);
  if (want >= 0) {
    history.replaceState(null, "", want ? "#" + secs[want].id : location.pathname + location.search);
    dispatchEvent(new Event("wheel")); // lang.js restores by section tops, which a road doesn't have: this tells it to leave the scroll alone
  }
  keeps.push(d => { d.level = activeId; });
  lastY = scrollY; jump();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measure());
  addEventListener("load", () => measure());
  function xp() {
    let d = 0, t = 0; PLAY.forEach(id => { const s = steps[id]; if (s) { d += s[0]; t += s[1]; } });
    xpFill.style.transform = "scaleX(" + (t ? d / t : 0).toFixed(3) + ")";
    $(".hud-xp").title = tx("{d} of {t} steps").replace("{d}", d).replace("{t}", t);
  }
  function mark(id, fresh) {
    const a = pills[secs.findIndex(s => s.id === id)]; if (!a) return;
    a.classList.add("done"); if (fresh) { a.classList.remove("hl-pop"); void a.offsetWidth; a.classList.add("hl-pop"); }
    beacons();
    const n = PLAY.filter(x => cleared[x]).length, g = $(".get-score");
    g.hidden = false; g.dir = "auto"; g.textContent = n === 4 ? tx("You cleared all four levels. You already know your way around.") : tx("You cleared {n} of 4 levels.").replace("{n}", n);
  }
  PLAY.forEach(id => { if (cleared[id]) mark(id); });
  return { measure: measure, go: go, xp: xp, mark: mark, index: () => Math.round(T) };
}

/* ---------------- the videos: muted loops that play on their own; if the phone refuses (Low Power Mode), the first touch or scroll starts them ---------------- */
const refused = new Set();
function playVid(v) { v.muted = true; v.loop = true; const p = v.play(); if (p && p.then) p.then(() => refused.delete(v), () => { refused.add(v); armRetry(); }); }
let armed = false;
function armRetry() {
  if (armed) return; armed = true;
  const evs = ["touchstart", "touchend", "click", "scroll", "keydown"];
  const retry = () => {
    if (!refused.size) { evs.forEach(e => removeEventListener(e, retry, true)); armed = false; return; }
    refused.forEach(v => { if (v.dataset.want !== "0" && v.dataset.seen !== "0") { const p = v.play(); if (p && p.then) p.then(() => { refused.delete(v); if (!refused.size) { evs.forEach(e => removeEventListener(e, retry, true)); armed = false; } }, () => {}); } });
  };
  evs.forEach(e => addEventListener(e, retry, { capture: true, passive: true }));
}
const heroVid = (function hero() {
  const v = $(".hero-vid"), b = $(".vid-btn"); if (!v) return { here() {} };
  let wantPlay = !kept.paused, here = true; // a short muted clip of the app: it always loops, the button pauses it
  keeps.push(d => { d.paused = !wantPlay; });
  if (!wantPlay) { v.autoplay = false; v.dataset.want = "0"; v.pause(); }
  const sync = () => { $("use", b).setAttribute("href", v.paused ? "#i-play" : "#i-pause"); b.setAttribute("aria-label", v.paused ? "Play the video" : "Pause the video"); };
  b.hidden = false;
  v.addEventListener("play", sync); v.addEventListener("pause", sync); sync();
  b.addEventListener("click", () => { wantPlay = v.paused; v.dataset.want = wantPlay ? "1" : "0"; if (wantPlay) playVid(v); else v.pause(); });
  if (wantPlay) playVid(v);
  new IntersectionObserver(es => es.forEach(e => { v.dataset.seen = e.isIntersecting && here ? "1" : "0"; if (!e.isIntersecting || !here) v.pause(); else if (wantPlay) playVid(v); })).observe(v);
  return { here(h) { here = h; v.dataset.seen = h ? "1" : "0"; if (!h) v.pause(); else if (wantPlay) playVid(v); } };
})();
enter.top = () => heroVid.here(true); leave.top = () => heroVid.here(false);
if (JOURNEY && activeId && activeId !== "top") heroVid.here(false);

/* ---------------- a level cleared: a short celebration, then the camera moves on by itself ---------------- */
let buttonsDown = 0;
document.addEventListener("pointerdown", e => { buttonsDown = e.buttons; }, true);
document.addEventListener("pointerup", e => { buttonsDown = e.buttons; }, true);
function whenIdle(f) { if (!buttonsDown) { f(); return; } const h = e => { if (e.buttons) return; document.removeEventListener("pointerup", h, true); setTimeout(f, 250); }; document.addEventListener("pointerup", h, true); }
// a way on that stays, under the hints
function nextButton(i, was) {
  const s = secs[i], next = secs[i + 1], box = $(".hints", s);
  if (!$(".next-lv", s) && next) { const b = frag('<button type="button" class="btn btn-next next-lv"><span dir="auto">' + tx("Next: {x}").replace("{x}", nameHTML(next)) + "</span>" + SVGU("arrow") + "</button>"); b.onclick = () => J.go(i + 1); if (was) b.classList.add("kept"); box.after(b); }
}
function levelCleared(id, wait) {
  cleared[id] = 1; saveCleared(); J.mark(id, true);
  const i = secs.findIndex(s => s.id === id);
  nextButton(i);
  if (!JOURNEY) return;
  setTimeout(() => whenIdle(() => celebrate(i)), wait || 450);
}
function celebrate(i) {
  const s = secs[i], next = secs[i + 1]; if (activeId !== s.id || !next) return;
  const stage = $(".stage", s); $$(".lvl-win", s).forEach(x => x.remove());
  let parts = ""; for (let k = 0; k < 14; k++) parts += '<i style="--a:' + (k * 360 / 14 + (k % 2) * 9) + "deg;--r:" + (90 + (k % 3) * 34) + 'px"></i>';
  const w = frag('<div class="lvl-win" role="status"><div class="lw-burst" aria-hidden="true">' + parts + '</div><div class="lw-medal">' + SVGU("check") + "</div>" +
    '<b dir="auto">' + tx("Level {n} complete").replace("{n}", i) + '</b><span dir="auto">' + tx("Next: {x}").replace("{x}", nameHTML(next)) + '</span><div class="lw-bar" aria-hidden="true"><i></i></div><button type="button" class="lw-stay">Stay here</button></div>');
  stage.appendChild(w);
  const WAIT = reduce ? 1800 : 1500;
  let t = 0, armed = false;
  const off = () => { ["wheel", "keydown", "pointerdown"].forEach(ev => removeEventListener(ev, cancel, true)); };
  const close = () => { off(); clearTimeout(t); w.classList.add("bye"); setTimeout(() => w.remove(), 400); };
  function cancel(e) { if (!armed) return; if (e && e.type === "keydown" && e.key === "Enter" && document.activeElement === stay) return; close(); }
  const stay = $(".lw-stay", w);
  stay.addEventListener("click", close);
  setTimeout(() => { armed = true; ["wheel", "keydown", "pointerdown"].forEach(ev => addEventListener(ev, cancel, true)); }, 0);
  t = setTimeout(() => { off(); if (activeId === s.id) J.go(i + 1); setTimeout(close, 300); }, WAIT);
  live.textContent = tx("Level {n} complete. Next: {x}.").replace("{n}", i).replace("{x}", nm(next.dataset.name));
}

/* ---------------- hints: one step at a time, ticked off as you go ---------------- */
function Hints(id, stage) {
  const box = $('[data-hints="' + id + '"]'), items = $$("li", box), n = $(".hints-n", box), done = {};
  let allFired = false;
  const coach = frag('<div class="coach" aria-hidden="true">' + ico("hand") + '<span dir="auto"></span></div>');
  stage.appendChild(uidir(coach));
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
    const c = items.filter(li => done[li.dataset.step]).length;
    n.textContent = c + " / " + items.length;
    steps[id] = [c, items.length]; J.xp();
    box.classList.toggle("all", !now);
    return now;
  }
  function coachSay(text, ok) {
    coach.classList.add("swap");
    setTimeout(() => {
      $("span", coach).textContent = text; coach.classList.toggle("ok", !!ok);
      $("use", coach) && $("use", coach).setAttribute("href", ok ? "#i-check" : "#i-hand");
      coach.classList.remove("swap", "gone");
    }, reduce ? 0 : 160);
  }
  ((kept.hints || {})[id] || []).forEach(k => { done[k] = true; }); // ticked before a language switch: no cheering twice
  keeps.push(d => { (d.hints = d.hints || {})[id] = Object.keys(done); });
  const first = draw();
  if (first) coachSay(first.textContent); else { coach.classList.add("gone"); allFired = true; box.classList.add("kept"); nextButton(secs.findIndex(s => s.id === id), true); } // finished before the switch: no fading in again
  return {
    done(k, wait) {
      if (done[k] || !items.some(li => li.dataset.step === k)) return;
      done[k] = true;
      const now = draw(k), li = items.find(x => x.dataset.step === k);
      const cheers = ["Nice.", "That's it.", "Yes!", "Good.", "Lovely."];
      coachSay(cheers[Object.keys(done).length % cheers.length], true);
      clearTimeout(okT);
      okT = setTimeout(() => { if (now) coachSay(now.textContent); else { coachSay("Level cleared!", true); okT = setTimeout(() => coach.classList.add("gone"), 2400); } }, 1100);
      if (activeId === id) live.textContent = tx("Done: {x}").replace("{x}", li.textContent) + (now ? " " + tx("Next: {x}").replace("{x}", now.textContent) : "");
      if (!now && !allFired) { allFired = true; levelCleared(id, wait); }
    },
    reset() { Object.keys(done).forEach(k => delete done[k]); allFired = false; const f = draw(); coachSay(f ? f.textContent : ""); },
    is: k => !!done[k]
  };
}

/* ---------------- shared bits ---------------- */
const EMOJI = [
  ["😂", "laugh joy funny lol", "צחוק"], ["❤️", "heart love red", "לב אהבה"], ["👍", "thumbs up like yes ok", "לייק כן"], ["🙏", "pray please thanks", "תודה בבקשה"],
  ["😊", "smile happy blush", "חיוך שמח"], ["🔥", "fire hot lit", "אש"], ["😭", "cry sad tears", "בכי עצוב"], ["✨", "sparkles magic", "נצנצים"],
  ["🎉", "party celebrate tada", "מסיבה חגיגה"], ["👏", "clap applause bravo", "כפיים"], ["☕", "coffee tea cup morning", "קפה תה"], ["🌅", "sunset sunrise dusk", "שקיעה"],
  ["🌙", "moon night", "ירח לילה"], ["🪐", "planet space", "כוכב לכת"], ["👋", "wave hi hello bye", "שלום היי"], ["🍕", "pizza food", "פיצה אוכל"],
  ["🚀", "rocket launch fast", "טיל"], ["💡", "idea light bulb", "רעיון"], ["✅", "check done yes", "וי בוצע"], ["👀", "eyes look see", "עיניים"]
];
const SYMBOLS = ["→", "←", "✓", "•", "…", "—", "°", "×", "€", "₪", "♥", "★"];

// A notepad window: a real text box, with a layer behind it that can glow a range of text.
function Notepad(title, text, cls) {
  const el = frag('<div data-no-i18n class="win np ' + (cls || "") + '"><div class="win-bar">' + APP.notepad + "<span>" + esc(title) + '</span><span class="wb"><i>&#8212;</i><i>&#9634;</i><i>&#10005;</i></span></div>' +
    '<div class="np-body"><div class="np-hl" aria-hidden="true"></div><textarea spellcheck="false" aria-label="' + esc(title) + '"></textarea></div></div>');
  const ta = $("textarea", el), hl = $(".np-hl", el);
  ta.value = text;
  let sel = { s: text.length, e: text.length }, mark = null, markT = 0, keep = false;
  const remember = () => { sel = { s: ta.selectionStart, e: ta.selectionEnd }; if (keep && document.activeElement === ta) { keep = false; mark = null; sync(); } };
  ["select", "keyup", "mouseup", "input", "focus", "blur"].forEach(ev => ta.addEventListener(ev, remember));
  document.addEventListener("selectionchange", () => { if (document.activeElement === ta) remember(); });
  const body = $(".np-body", el); let minH = 0;
  function fit() {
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
  function putText(s, e, t) {
    const v = ta.value; ta.value = v.slice(0, s) + t + v.slice(e);
    const c = s + t.length; sel = { s: c, e: c };
    ta.setSelectionRange(c, c); glow(s, c);
    const lines = ta.value.slice(0, c).split("\n").length, lh = parseFloat(getComputedStyle(ta).lineHeight) || 23;
    if (lines * lh > ta.scrollTop + ta.clientHeight - 10) ta.scrollTop = lines * lh - ta.clientHeight + 30;
    hl.scrollTop = ta.scrollTop;
  }
  const was = (kept.notes || {})[title];
  if (was) { ta.value = was.v; sel = { s: was.s, e: was.e }; }
  keeps.push(d => { (d.notes = d.notes || {})[title] = { v: ta.value, s: sel.s, e: sel.e }; });
  sync();
  requestAnimationFrame(sync); addEventListener("resize", () => { minH = 0; body.style.height = ""; sync(); });
  return {
    el: el, ta: ta,
    sel: () => ({ s: sel.s, e: sel.e, text: ta.value.slice(sel.s, sel.e) }),
    insert(t) { putText(sel.s, sel.e, t); },
    replace(s, e, t) { putText(s, e, t); },
    select(s, e) { ta.focus({ preventScroll: true }); ta.setSelectionRange(s, e); sel = { s: s, e: e }; },
    snap: () => ({ v: ta.value, s: sel.s, e: sel.e }),
    restore(sn) { ta.value = sn.v; sel = { s: sn.s, e: sn.e }; ta.setSelectionRange(sn.s, sn.e); mark = null; keep = false; sync(); },
    preselect(s, e) { ta.setSelectionRange(s, e); sel = { s: s, e: e }; keep = true; mark = [s, e]; clearTimeout(markT); sync(); },
    glow: glow
  };
}

// a small app window on a desk
function openApp(desk, k, at) {
  $$(".appwin", desk).slice(0, -1).forEach(w => w.remove());
  const body = k === "calc" ? '<div style="font:300 40px/1 var(--ui);align-self:end;justify-self:end;padding:0 16px 10px">0</div>' : APP[k];
  const w = frag('<div data-no-i18n class="win appwin opening"><div class="win-bar">' + APP[k] + "<span>" + APPNAME[k] + '</span><span class="wb"><button type="button" aria-label="Close ' + APPNAME[k] + '">&#10005;</button></span></div><div class="aw-body">' + body + "</div></div>");
  const W = desk.clientWidth, H = desk.clientHeight;
  w.style.left = clamp((at ? at[0] : W * .55) - 115, 10, W - 240) + "px";
  w.style.top = clamp((at ? at[1] : H * .2) - 20, 10, H - 220) + "px";
  $("button", w).onclick = () => w.remove();
  desk.appendChild(w);
  return w;
}

// One list shared by the phone, the PC's Pairo block and the taskbar's Pairo button
const PAIRO = { items: [], subs: [] };
PAIRO.emit = (it) => PAIRO.subs.forEach(f => f(it));
PAIRO.add = (it) => { it.id = Math.random().toString(36).slice(2); it.at = it.at || new Date(); PAIRO.items.unshift(it); PAIRO.emit(it); return it; };
(function seed() {
  const y = new Date(Date.now() - 864e5); y.setHours(19, 12);
  const t = new Date(); t.setMinutes(t.getMinutes() - 25);
  PAIRO.items = [{ id: "a", kind: "text", t: "Gate B14, boarding at 18:40", from: "phone", at: t }, { id: "b", kind: "text", t: "Parking: level 3, row F", from: "phone", at: y }];
})();

/* ================= the playgrounds, once we know which icons we have ================= */
if (JOURNEY) loadFluent().then(ok => { FLUENT = ok; root.classList.toggle("fluent", ok); wiggle(); ring(); taskbar(); pairo(); J.measure(); settle_in(); });
else settle_in();

/* ================= 1. The wiggle menu ================= */
function wiggle() {
  const stage = $('[data-stage="wiggle"]');
  const desk = frag('<div class="desk" data-no-i18n dir="ltr"><div class="dim"></div></div>');
  stage.prepend(desk);
  const dim = $(".dim", desk);
  const hints = Hints("wiggle", desk);
  const NOTE = "Thursday\n- call the printer about the posters\n- bring the hard drive\n\nLucía wrote: ¿Nos vemos el jueves a las diez? Llevo los archivos finales.\n\nMy reply: ";
  const note = Notepad("Notes.txt - Notepad", NOTE);
  note.el.style.left = "4%"; note.el.style.top = "max(9%, 62px)"; note.el.style.width = "min(380px,46%)";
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
  desk.append(cursor, meter, uidir(tag), uidir(alt));
  const mfg = $(".meter-fg", meter), mlen = 260; mfg.style.strokeDasharray = mlen; mfg.style.strokeDashoffset = mlen;
  const setMeter = p => { mfg.style.strokeDashoffset = mlen * (1 - clamp(p, 0, 1)); };

  const clips = [{ t: "Meeting moved to Thursday, 10:00" }, { t: "https://example.com/q4-launch" }, { t: "Thanks! I'll send the final files tonight." }];
  const files = [["aurora", "Aurora.jpg"], ["city", "City lights.jpg"], ["dunes", "Dunes.jpg"], ["glow", "Glow.png"], ["ocean", "Ocean.jpg"], ["palette", "Palette.png"]];
  const TRACKS = [["Night Drive", "The Paper Moons", "aurora"], ["Low Tide", "Harbor Lights", "ocean"], ["Neon Rain", "City Static", "city"]];
  let pop = null, entered = false, px = 0, py = 0, cool = 0, lastX = null, dir = 0, travel = 0, flips = [], decay = 0, fromBtn = false, darkOn = false, holdPop = false;
  let vol = 56, muted = false, bright = 100, track = 0, playing = true;

  function trFind(s, e) {
    const v = note.ta.value, out = [];
    SENT.forEach(o => Object.keys(LANG).forEach(l => { const t = o[l]; if (!t) return; const i = v.indexOf(t); if (i >= 0 && i < e && i + t.length > s && s !== e) out.push({ o: o, l: l, i: i, j: i + t.length }); }));
    return out.sort((a, b) => a.i - b.i);
  }
  function clipHTML(c) {
    const isUrl = /^https?:/.test(c.t), isCol = /^#[0-9a-f]{6}$/i.test(c.t);
    return '<button type="button" class="bub' + (c.fresh ? " fresh" : "") + '" data-clip="' + esc(c.t) + '">' + (isUrl ? ico("link") : isCol ? '<i class="sw" style="background:' + c.t + '"></i>' : "") + '<span class="t">' + esc(c.t) + "</span>" + (isUrl ? '<span class="go" aria-hidden="true">' + ico("open") + "</span>" : "") + "</button>";
  }
  // a block at its place on the app's grid: x, y, w, h in cells
  const cell = (x, y, w, h, label, inner, cls, d) => '<div class="cell ' + (cls || "") + '" style="left:' + x * 44 + "px;top:" + y * 44 + "px;width:" + (w * 44 - 14) + "px;height:" + (h * 44 - 4) + "px;--d:" + (d || 0) + '"><div class="blk">' + inner + '</div><div class="lbl">' + label + "</div></div>";
  const act = (x, k, g, name, d) => '<button type="button" class="cell act" data-act="' + k + '"' + (k === "dark" ? ' aria-pressed="' + darkOn + '"' : "") + ' style="left:' + x * 44 + "px;top:" + 6 * 44 + "px;width:74px;height:84px;--d:" + d + '"><b>' + ico(g) + '</b><span class="lbl">' + name + "</span></button>";
  const slim = (k, g, v, off, label) => '<div class="slim' + (off ? " off" : "") + '" role="slider" tabindex="0" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + v + '" data-slim="' + k + '" style="--v:' + v + '%"><i></i>' + ico(g) + "</div>";
  function nowHTML() {
    const t = TRACKS[track];
    return '<div class="np-blk"><i class="np-art" style="background-image:' + PIC(t[2]) + '"></i><div class="np-txt"><b>' + t[0] + "</b><span>" + t[1] + '</span><span>Media Player</span></div>' +
      '<div class="np-ctl"><button type="button" data-np="prev" aria-label="Previous">' + ico("prev") + '</button><button type="button" class="pp" data-np="pp" aria-label="' + (playing ? "Pause" : "Play") + '">' + ico(playing ? "pause" : "play") + '</button><button type="button" data-np="next" aria-label="Next">' + ico("next") + "</button></div></div>";
  }
  function build() {
    const sel = note.sel(), found = trFind(sel.s, sel.e);
    const src = found.length ? found[0].l : null, to = src === "en" ? "es" : "en";
    const trSrc = found.length ? found.map(f => f.o[f.l]).join(" ") : "";
    const opts = Object.keys(LANG).filter(l => l !== src).map(l => '<option value="' + l + '"' + (l === to ? " selected" : "") + ">" + LANG[l] + "</option>").join("");
    const tr = '<div class="tr"><div class="tr-col"><div class="tr-h">' + (src ? LANG[src] : "Detect") + '</div><div class="tr-txt' + (src ? "" : " wait") + '">' + (src ? esc(trSrc) : "Select text in the note, then shake.") + "</div></div>" +
      '<div class="tr-mid"><span class="swap">' + ico("swap") + '</span><i></i></div><div class="tr-col"><div class="tr-h"><select aria-label="Translate to">' + opts + '</select></div><div class="tr-txt out" aria-live="polite"></div></div></div>' +
      '<div class="tr-foot"><button type="button" class="btn-small" data-replace' + (src ? "" : " disabled") + ">Replace</button></div>" + '<span class="corner" style="right:-8px">' + ico("history") + "</span>";
    const emo = '<div class="emo-grid"><button type="button" class="emo tool" data-esearch aria-label="Search emoji">' + ico("search") + '</button><button type="button" class="emo tool" data-esym aria-pressed="false" aria-label="Symbols">Ω</button>' +
      '<span class="emo-items" style="display:contents"></span></div>';
    const html = '<div class="live-pop" data-no-i18n role="dialog" aria-label="Dusk popup"><div class="pop">' +
      cell(0, 0, 6, 4, "Text", '<div class="clips" style="padding-top:8px">' + clips.slice(0, 3).map(clipHTML).join("") + '</div><span class="corner" style="right:20px">' + ico("trash") + '</span><span class="corner" style="right:-8px">' + ico("pin") + "</span>", "", 0) +
      cell(6, 0, 4, 4, "Files &amp; images", '<div class="thumbs">' + files.slice(0, 6).map((f, i) => '<button type="button" class="thumb" style="background-image:' + PIC(f[0]) + '" data-f="' + i + '" aria-label="' + f[1] + '"></button>').join("") + '</div><span class="corner" style="right:-8px">' + ico("trash") + "</span>", "", 1) +
      cell(0, 4, 6, 2, "Apps", '<div class="apps">' + ["calc", "notepad", "paint", "snip", "terminal"].map(k => '<button type="button" class="app" data-app="' + k + '" aria-label="' + APPNAME[k] + '">' + APP[k] + "</button>").join("") + "</div>", "", 2) +
      cell(6, 4, 4, 2, "Sound", slim("vol", muted ? "mute" : "volume", muted ? 0 : vol, muted, "Sound"), "", 3) +
      act(0, "snip", "crop", "Snip", 4) + act(2, "dark", "moon", "Dark mode", 5) + act(4, "colour", "palette", "Pick colour", 6) +
      cell(6, 6, 4, 2, "Brightness", slim("bright", "sun", bright, false, "Brightness"), "", 6) +
      cell(0, 8, 6, 3, "Emoji", emo, "", 7) + cell(6, 8, 4, 3, "Now playing", nowHTML(), "", 8) +
      cell(0, 11, 10, 3, "Translate", tr, "", 9) + "</div></div>";
    const p = frag(html);
    clips.forEach(c => { c.fresh = false; });
    return { p: p, found: found };
  }
  let emoQuery = "", emoSym = false;
  function drawEmoji(p) {
    const host = $(".emo-items", p), q = emoQuery.trim().toLowerCase(), searching = $("[data-esearch]", p).classList.contains("on");
    const items = emoSym ? SYMBOLS.map(s => [s]) : EMOJI.filter(e => !q || e[1].indexOf(q) >= 0 || e[2].indexOf(q) >= 0);
    host.innerHTML = (searching ? '<label class="emo-q">' + ico("search") + '<input type="text" placeholder="' + (emoSym ? "Search symbols" : "Search emoji") + '" aria-label="Search emoji" spellcheck="false" value="' + esc(emoQuery) + '"></label>' : "") +
      (items.length ? items.slice(0, searching ? 6 : 10).map(e => '<button type="button" class="emo" data-e="' + e[0] + '">' + e[0] + "</button>").join("") : '<span class="emo-none">Nothing for that</span>');
  }
  function place(p) {
    const W = desk.clientWidth, H = desk.clientHeight;
    p.style.visibility = "hidden"; p.style.animation = "none"; p.style.setProperty("--s", 1); desk.appendChild(p);
    const w = p.offsetWidth, h = p.offsetHeight, s = Math.min(1, (W - 20) / w, (H - 20) / h);
    const sw = w * s, sh = h * s;
    let left = clamp(px - sw / 2, 10, W - sw - 10), top;
    if (py + 16 + sh <= H - 10) top = py + 16; else if (py - 16 - sh >= 10) top = py - 16 - sh; else top = clamp(py - sh / 2, 10, H - sh - 10);
    const ex = (left - px * (1 - s)) / s, ey = (top - py * (1 - s)) / s;
    p.__box = [left, top, left + sw, top + sh]; // where it ends up, in the desk's pixels (it grows out of the pointer first)
    p.style.left = ex + "px"; p.style.top = ey + "px"; p.style.setProperty("--s", s.toFixed(3));
    p.style.setProperty("--ox", (px - ex) + "px"); p.style.setProperty("--oy", (py - ey) + "px");
    // each block comes out of the pointer
    $$(".cell", p).forEach(c => { const cx = left + (c.offsetLeft + c.offsetWidth / 2) * s, cy = top + (c.offsetTop + c.offsetHeight / 2) * s; c.style.setProperty("--cx", (px - cx) / s * .35 + "px"); c.style.setProperty("--cy", (py - cy) / s * .35 + "px"); });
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
    if (byBtn) { const f = $(".bub", pop); if (f) f.focus({ preventScroll: true }); }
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
    const p = pop; pop = null; cool = Date.now() + 500; flips = []; setMeter(0); holdPop = false;
    $$(".preview", desk).forEach(x => x.remove());
    if (how && how.at) { // shrink into the pointer: move the origin there without the box jumping
      const s = parseFloat(p.style.getPropertyValue("--s")) || 1, l = parseFloat(p.style.left), t = parseFloat(p.style.top);
      const ox = parseFloat(p.style.getPropertyValue("--ox")), oy = parseFloat(p.style.getPropertyValue("--oy"));
      const vx = l + ox * (1 - s), vy = t + oy * (1 - s);
      const nl = (vx - how.at[0] * (1 - s)) / s, nt = (vy - how.at[1] * (1 - s)) / s;
      p.style.left = nl + "px"; p.style.top = nt + "px"; p.style.setProperty("--ox", (how.at[0] - nl) + "px"); p.style.setProperty("--oy", (how.at[1] - nt) + "px");
    }
    if (reduce) p.remove(); else { p.classList.add("closing"); setTimeout(() => p.remove(), 170); }
    if (how && how.left) hints.done("leave");
    if (fromBtn && how && how.refocus !== false) alt.focus({ preventScroll: true });
  }
  function pasteText(t, at) { close({ at: at, refocus: false }); later(120, () => { note.insert(t); }); }
  // the sliders: drag, click, wheel (2%), arrow keys; a gentle snap at 0, 50 and 100% while dragging
  function setSlim(el, v, snap) {
    v = clamp(Math.round(v), 0, 100);
    if (snap) [0, 50, 100].forEach(s => { if (Math.abs(v - s) <= 3) v = s; });
    el.style.setProperty("--v", v + "%"); el.setAttribute("aria-valuenow", v);
    if (el.dataset.slim === "vol") { vol = v; if (muted && v > 0) { muted = false; el.classList.remove("off"); $(".ico", el).outerHTML = ico("volume"); } }
    else { bright = v; dim.style.opacity = ((100 - v) / 100 * .62).toFixed(3); }
  }
  function wireSlim(el) {
    const val = ev => { const o = kOf(el); return (ev.clientX - o.r.left) / o.r.width * 100; };
    el.addEventListener("pointerdown", ev => {
      if (ev.button !== 0) return; ev.preventDefault(); ev.stopPropagation();
      if (el.dataset.slim === "vol" && (ev.clientX - el.getBoundingClientRect().left) < 46 * kOf(el).k && ev.pointerType === "mouse") { // the speaker mutes
        muted = !muted; el.classList.toggle("off", muted); $(".ico", el).outerHTML = ico(muted ? "mute" : "volume"); el.style.setProperty("--v", (muted ? 0 : vol) + "%"); return;
      }
      holdPop = true; el.classList.add("drag"); setSlim(el, val(ev), true);
      const mv = m => setSlim(el, val(m), true);
      const up = () => { holdPop = false; el.classList.remove("drag"); document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); };
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
    });
    el.addEventListener("keydown", ev => { const d = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }[ev.key]; if (d) { ev.preventDefault(); setSlim(el, (+el.getAttribute("aria-valuenow")) + d, false); } });
  }
  function wire(p) {
    p.addEventListener("mousedown", e => { if (!e.target.closest("select,input")) e.preventDefault(); });
    $$("[data-slim]", p).forEach(wireSlim);
    p.addEventListener("click", e => {
      const at = rel(desk, e.clientX || 0, e.clientY || 0);
      const cl = e.target.closest("[data-clip]");
      if (cl) { if (e.target.closest(".go")) { chip(desk, at[0], at[1], "Opens in your browser"); return; } pasteText(cl.dataset.clip, at); hints.done("paste"); return; }
      const em = e.target.closest("[data-e]");
      if (em) { pasteText(em.dataset.e, at); if (!emoSym) { hints.done("emoji"); later(420, readyTranslate); } return; }
      if (e.target.closest("[data-esearch]")) { const b = e.target.closest("[data-esearch]"); b.classList.toggle("on"); if (!b.classList.contains("on")) emoQuery = ""; drawEmoji(p); const i = $(".emo-q input", p); if (i) i.focus(); return; }
      if (e.target.closest("[data-esym]")) { emoSym = !emoSym; e.target.closest("[data-esym]").setAttribute("aria-pressed", emoSym); drawEmoji(p); return; }
      const ap = e.target.closest("[data-app]");
      if (ap) { const k = ap.dataset.app; close({ at: at }); later(150, () => openApp(desk, k, at)); return; }
      const npb = e.target.closest("[data-np]");
      if (npb) {
        const k = npb.dataset.np;
        if (k === "pp") playing = !playing; else { track = (track + (k === "next" ? 1 : TRACKS.length - 1)) % TRACKS.length; playing = true; }
        const host = $(".np-blk", p); host.outerHTML = nowHTML(); return;
      }
      const ac = e.target.closest("[data-act]");
      if (ac) {
        const k = ac.dataset.act;
        if (k === "dark") { darkOn = !darkOn; desk.classList.toggle("dark", darkOn); ac.setAttribute("aria-pressed", darkOn); return; }
        if (k === "snip") { close({ at: at }); later(200, () => snip()); return; }
        if (k === "colour") { const c = ["#F08F7E", "#6D4A92", "#2D2F78", "#D07C8F"][Math.floor(Math.random() * 4)]; close({ at: at }); later(150, () => { chip(desk, at[0], at[1], '<i style="background:' + c + '"></i>' + tx("{c} copied").replace("{c}", "\u2068" + c + "\u2069")); clips.unshift({ t: c, fresh: true }); }); return; }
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
          if (!ghost && Math.hypot(m.clientX - sx, m.clientY - sy) > 6) { holdPop = true; clearTimeout(hov); $$(".preview", desk).forEach(x => x.remove()); ghost = frag('<div class="ghost"></div>'); ghost.style.backgroundImage = PIC(files[i][0]); document.body.appendChild(ghost); }
          if (ghost) { ghost.style.left = m.clientX + "px"; ghost.style.top = m.clientY + "px"; }
        };
        const up = u => {
          document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); holdPop = false;
          if (ghost) { ghost.remove(); const pr = pop && pop.getBoundingClientRect(); if (!pr || u.clientX < pr.left || u.clientX > pr.right || u.clientY < pr.top || u.clientY > pr.bottom) dropFile(i, rel(desk, u.clientX, u.clientY)); }
          else if (ev.pointerType !== "mouse") { if ($(".preview", desk)) $$(".preview", desk).forEach(x => x.remove()); else preview(b); }
        };
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
      });
    });
  }
  function preview(b) {
    $$(".preview", desk).forEach(x => x.remove());
    const i = +b.dataset.f, r = b.getBoundingClientRect(), o = kOf(desk), dr = o.r, k = o.k, W = desk.clientWidth, H = desk.clientHeight;
    const v = frag('<div data-no-i18n class="preview"><div class="pv-img" style="background-image:' + PIC(files[i][0]) + '"></div><div class="pv-name">' + files[i][1] + " · 2.4 MB</div></div>");
    let x = (r.right - dr.left) / k + 12, y = (r.top - dr.top) / k - 40;
    if (x + 260 > W) x = (r.left - dr.left) / k - 262;
    v.style.left = clamp(x, 6, W - 256) + "px"; v.style.top = clamp(y, 6, H - 230) + "px";
    desk.appendChild(v);
  }
  function dropFile(i, at) {
    if (pop && at) close({ at: at });
    const d = frag('<div data-no-i18n class="dfile"><i style="background-image:' + PIC(files[i][0]) + '"></i>' + files[i][1] + "</div>"), W = desk.clientWidth, H = desk.clientHeight;
    at = at || [W - 110, H - 130];
    d.style.left = clamp(at[0] - 38, 6, W - 84) + "px"; d.style.top = clamp(at[1] - 30, 6, H - 90) + "px";
    desk.appendChild(d); $$(".dfile", desk).slice(0, -3).forEach(x => x.remove());
  }
  function snip() {
    const f = frag('<div class="flash"></div>'), W = desk.clientWidth, H = desk.clientHeight;
    const b = frag('<div class="snipbox"></div>'); b.style.left = W * .08 + "px"; b.style.top = H * .12 + "px"; b.style.width = W * .42 + "px"; b.style.height = H * .34 + "px";
    desk.append(b); setTimeout(() => { desk.append(f); f.classList.add("go"); }, reduce ? 0 : 500);
    setTimeout(() => { b.remove(); f.remove(); files.unshift(["sunset", "Snip.png"]); files.pop(); chip(desk, W * .29, H * .12, "Snipped. It's in Files &amp; images."); }, reduce ? 60 : 1100);
  }
  // shaking: quick left-right swings, like the app (4 swings within 0.65 s)
  desk.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const at = rel(desk, e.clientX, e.clientY);
    if (pop) {
      if (holdPop || e.buttons) return;
      const b = pop.__box, dx = Math.max(b[0] - at[0], 0, at[0] - b[2]), dy = Math.max(b[1] - at[1], 0, at[1] - b[3]);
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
  desk.addEventListener("pointerleave", e => { if (pop && e.pointerType === "mouse" && !holdPop) close({ left: entered, refocus: false }); lastX = null; });
  document.addEventListener("pointerdown", e => { if (pop && !pop.contains(e.target) && !e.target.closest(".preview,.alt-btn")) { const inDesk = desk.contains(e.target); close({ at: inDesk ? rel(desk, e.clientX, e.clientY) : null, left: true, refocus: false }); } }, true);
  alt.addEventListener("click", e => { if (pop) { close({}); return; } open(desk.clientWidth * .66, desk.clientHeight * .06, e.detail === 0 || touchy); });
  note.ta.addEventListener("copy", () => { const t = note.sel().text.trim(); if (t) { const i = clips.findIndex(c => c.t === t); if (i >= 0) clips.splice(i, 1); clips.unshift({ t: t, fresh: true }); } });
  // the next step is ready before you get there: Lucía's Spanish line is selected for Translate
  function readyTranslate() { if (hints.is("translate") || pop) return; const t = SENT[0].es + " " + SENT[1].es, i = note.ta.value.indexOf(t); if (i >= 0) note.preselect(i, i + t.length); }
  leave.wiggle = () => close({ refocus: false });
  if (hints.is("emoji")) readyTranslate();
}

/* ================= 2. The radial menu (Wheel.cs: 134 px out, 54 px in, 40 px of room for the glow) ================= */
function ring() {
  const stage = $('[data-stage="ring"]'); stage.classList.add("ring-stage");
  const desk = frag('<div class="desk" data-no-i18n dir="ltr"></div>');
  stage.prepend(desk);
  const hints = Hints("ring", desk);
  const DOC = "Field notes, 22 Dec\n\nThe light goes orange first, then pink, then that blue that only lasts ten minutes. I keep meaning to photograph it and never do.\n\nTomorrow: leave at four, take the small camera.";
  const note = Notepad("Field notes.txt - Notepad", DOC, "ring-np");
  note.el.style.left = "6%"; note.el.style.top = "max(9%, 62px)"; note.el.style.width = "min(440px,60%)";
  desk.appendChild(note.el);
  (function () { const ph = "that blue that only lasts ten minutes", i = DOC.indexOf(ph); if (note.ta.value === DOC) requestAnimationFrame(() => note.preselect(i, i + ph.length)); })();
  const ES = { "The light goes orange first, then pink, then that blue that only lasts ten minutes.": "La luz se vuelve naranja primero, luego rosa, luego ese azul que solo dura diez minutos.",
    "I keep meaning to photograph it and never do.": "Siempre quiero fotografiarlo y nunca lo hago.", "Tomorrow: leave at four, take the small camera.": "Mañana: salir a las cuatro, llevar la cámara pequeña." };
  const alt = frag('<button type="button" class="alt-btn">' + ico(touchy ? "hand" : "ring") + (touchy ? "Or tap here for the ring" : "Show the ring with a click") + "</button>");
  const tag = frag('<div class="dtag" style="right:9%;top:52%">hold the right<br>button anywhere</div>');
  desk.append(uidir(alt), uidir(tag));
  const R1 = [["copy", "Copy"], ["paste", "Paste"], ["undo", "Undo"], ["crop", "Snip an area"], ["palette", "Pick a colour"], ["translate", "Translate selection"], ["more", "Second ring"], ["cut", "Cut"]];
  const R2 = [["moon", "Dark / light mode"], ["cup", "Keep PC awake"], ["timer", "Timer"], ["calc", "Calculator"], ["emoji", "Emoji panel"], ["lock", "Lock"], ["mic", "Mute microphone"], ["history", "Clipboard history"]];
  const RO = 134, RI = 54, C = 174, RS = 450;
  let ring = null, set = R1, hot = -1, cx = 0, cy = 0, tapMode = false, restT = 0, holding = false, recentHold = 0, clip = "", undo = [], micOff = false, awake = false, tmrI = 0;
  const P = (r, a) => (C + r * Math.cos(a)).toFixed(2) + " " + (C + r * Math.sin(a)).toFixed(2);
  const ang = (i, n) => i / n * 2 * Math.PI - Math.PI / 2;
  function wedge(r1, r0, a0, a1) { return "M" + P(r0, a0) + " L" + P(r1, a0) + " A" + r1 + " " + r1 + " 0 0 1 " + P(r1, a1) + " L" + P(r0, a1) + " A" + r0 + " " + r0 + " 0 0 0 " + P(r0, a0) + "z"; }
  // an icon inside the ring's svg, centred on (x, y)
  const gIcon = (n, x, y, s, cls) => FLUENT && GL[n]
    ? '<text class="' + cls + '" x="' + x.toFixed(1) + '" y="' + (y + 1).toFixed(1) + '" font-family="DuskFluent" font-size="' + s + '" fill="currentColor" text-anchor="middle" dominant-baseline="central">&#x' + GL[n] + ";</text>"
    : '<use class="' + cls + '" href="#i-' + n + '" x="' + (x - s / 2 - 2).toFixed(1) + '" y="' + (y - s / 2 - 2).toFixed(1) + '" width="' + (s + 4) + '" height="' + (s + 4) + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
  function svg(items, second) {
    const n = items.length, st = Math.PI / n;
    let s = '<svg viewBox="0 0 348 348" role="menu" aria-label="' + (second ? "Second ring" : "Radial menu") + '"><defs>' +
      '<radialGradient id="ringglass" cx="174" cy="174" r="' + RO + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0D0E12" stop-opacity="0"/><stop offset="' + (RI / RO).toFixed(3) + '" stop-color="#0D0E12" stop-opacity="0"/><stop offset="1" stop-color="#121318"/></radialGradient>' +
      '<linearGradient id="ringedge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8E9F0" stop-opacity=".25"/><stop offset="1" stop-color="#E8E9F0" stop-opacity=".06"/></linearGradient>' +
      '<radialGradient id="ringhot" cx="174" cy="174" r="' + RO + '" gradientUnits="userSpaceOnUse"><stop offset="' + (RI / RO).toFixed(3) + '" stop-color="#6B86F5" stop-opacity=".06"/><stop offset="1" stop-color="#7F97F7" stop-opacity=".35"/></radialGradient></defs>' +
      '<circle class="disc" cx="174" cy="174" r="' + RO + '"/>';
    for (let i = 0; i < n; i++) {
      const m = ang(i, n), a0 = m - st, a1 = m + st, ir = (RO + RI) / 2, push = RO * .045;
      s += '<line class="div" x1="' + (C + (RI + 7) * Math.cos(a0)).toFixed(1) + '" y1="' + (C + (RI + 7) * Math.sin(a0)).toFixed(1) + '" x2="' + (C + (RO - 7) * Math.cos(a0)).toFixed(1) + '" y2="' + (C + (RO - 7) * Math.sin(a0)).toFixed(1) + '"/>';
      s += '<g class="slot" data-i="' + i + '"><path class="sl" data-i="' + i + '" role="menuitem" aria-label="' + items[i][1] + '" d="' + wedge(RO, RI, a0, a1) + '"/>' +
        '<path class="edge" d="' + wedge(RO + 1, RO - 2.5, a0 + .052, a1 - .052) + '"/>' +
        '<g class="ri" style="--px:' + (Math.cos(m) * push).toFixed(1) + "px;--py:" + (Math.sin(m) * push).toFixed(1) + 'px">' + gIcon(items[i][0], C + ir * Math.cos(m), C + ir * Math.sin(m), 20, "") + "</g></g>";
    }
    s += '<circle class="rim" cx="174" cy="174" r="' + RO + '"/><circle class="rimin" cx="174" cy="174" r="' + RI + '"/><circle class="trace" cx="174" cy="174" r="' + (RO + 7) + '"/>';
    s += '<g class="ptrg"><path class="ptr" d="' + wedge(RI - 6, RI - 8, -Math.PI / 2 - .28, -Math.PI / 2 + .28) + '"/></g>';
    s += '<g class="hub-ico">' + gIcon("x", 174, 167, 15, "") + '</g><text class="rl" x="174" y="186">' + (second ? "More" : "") + "</text>";
    s += '<circle class="rest" cx="174" cy="174" r="' + (RO + 7) + '" stroke-dasharray="0 2000" transform="rotate(-90 174 174)"/></svg>';
    return s;
  }
  function openRing(x, y, opts) {
    opts = opts || {};
    if (ring) ring.remove();
    const W = desk.clientWidth, H = desk.clientHeight;
    cx = clamp(x, RO + 8, W - RO - 8); cy = clamp(y, RO + 8, H - RO - 8);
    if (W < 2 * RO + 16) cx = W / 2;
    set = opts.second ? R2 : R1; hot = -1; tapMode = !!opts.tap;
    ring = frag('<div data-no-i18n class="ring' + (opts.second ? " second" : "") + '">' + svg(set, opts.second) + "</div>");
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
    $$(".slot", ring).forEach(p => p.classList.toggle("hot", +p.dataset.i === i));
    const hubText = i >= 0 ? (set === R1 && set[i][0] === "more" && !tapMode ? "Hold still or push out" : set[i][1]) : (set === R2 ? "More" : "");
    $(".rl", ring).textContent = hubText;
    const hub = $(".hub-ico", ring); hub.innerHTML = gIcon(i >= 0 ? set[i][0] : "x", 174, 167, 15, ""); hub.classList.toggle("on", i >= 0);
    $(".ptr", ring).classList.toggle("on", i >= 0);
    if (i >= 0) $(".ptrg", ring).setAttribute("transform", "rotate(" + (i / set.length * 360) + " 174 174)");
    clearTimeout(restT);
    const rest = $(".rest", ring); rest.style.transition = "none"; rest.setAttribute("stroke-dasharray", "0 2000");
    if (i >= 0 && set === R1 && set[i][0] === "more" && !tapMode) {
      const len = 2 * Math.PI * (RO + 7) / set.length;
      rest.setAttribute("transform", "rotate(" + (i / set.length * 360 - 90 - 180 / set.length) + " 174 174)");
      void rest.getBBox(); rest.style.transition = reduce ? "none" : "stroke-dasharray " + RS + "ms linear";
      rest.setAttribute("stroke-dasharray", len.toFixed(1) + " 2000");
      restT = setTimeout(() => { if (ring && hot === i && set === R1) openSecond(); }, RS);
    }
  }
  function track(x, y) {
    if (!ring) return;
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d < RI - 8) { setHot(-1); return; }
    const n = set.length; let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
    const i = Math.round(a / (2 * Math.PI) * n) % n;
    setHot(i);
    if (set === R1 && set[i][0] === "more" && d > RO + 8) openSecond(x, y);
  }
  let lastPt = [0, 0];
  function openSecond(x, y) { if (x === undefined) { x = lastPt[0]; y = lastPt[1]; } clearTimeout(restT); openRing(x, y, { second: true, tap: tapMode }); }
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
    if (items === R1 && items[i][0] === "more") { openSecond(at[0], at[1]); return; }
    closeRing(true);
    hints.done("fire");
    run(items[i][1], at);
  }
  function run(k, at) {
    const say = (t, sw) => chip(desk, at[0], at[1], (sw ? '<i style="background:' + sw + '"></i>' : "") + t);
    const sel = note.sel();
    const push = () => { undo.push(note.snap()); if (undo.length > 20) undo.shift(); };
    switch (k) {
      case "Copy": if (sel.text) { clip = sel.text; say("Copied"); } else say("Select some words first"); break;
      case "Cut": if (sel.text) { push(); clip = sel.text; note.replace(sel.s, sel.e, ""); say(tx("Cut", "chip:Cut")); } else say("Select some words first"); break;
      case "Paste": if (clip) { push(); note.insert(clip); say("Pasted"); } else say("Copy something first"); break;
      case "Undo": { const s = undo.pop(); if (!s) { say("Nothing to undo"); break; } note.restore(s); say("Undone"); hints.done("undo"); break; }
      case "Snip an area": { const f = frag('<div class="flash"></div>'), W = desk.clientWidth, H = desk.clientHeight, b = frag('<div class="snipbox"></div>');
        b.style.left = clamp(at[0] - 140, 8, W - 290) + "px"; b.style.top = clamp(at[1] - 90, 8, H - 190) + "px"; b.style.width = "280px"; b.style.height = "180px";
        desk.append(b); setTimeout(() => { desk.append(f); f.classList.add("go"); }, reduce ? 0 : 450); setTimeout(() => { b.remove(); f.remove(); say("Snipped. It's on your clipboard"); }, reduce ? 60 : 1000); break; }
      case "Pick a colour": { const c = skyAt(camP)[1].toUpperCase(); say(tx("{c} copied").replace("{c}", "\u2068" + c + "\u2069"), c); break; }
      case "Translate selection": {
        push(); let v = note.ta.value, did = false;
        const s = sel.s, e = sel.e, any = s === e;
        Object.keys(ES).forEach(en => { const es = ES[en]; [[en, es], [es, en]].forEach(pair => { const i = v.indexOf(pair[0]); if (i >= 0 && (any || (i < e && i + pair[0].length > s))) { v = v.slice(0, i) + pair[1] + v.slice(i + pair[0].length); did = true; } }); });
        if (did) { note.restore({ v: v, s: 0, e: 0 }); note.glow(0, v.length); say("Translated in place"); } else { undo.pop(); say("Nothing to translate there"); }
        break;
      }
      case "Dark / light mode": desk.classList.toggle("dark"); say(desk.classList.contains("dark") ? "Dark mode on" : "Light again"); break;
      case "Keep PC awake": awake = !awake; say(awake ? "Your PC stays awake" : "It can sleep again"); break;
      case "Timer": { clearInterval(tmrI); $$(".tmr", desk).forEach(x => x.remove()); let left = 15; const t = frag('<div class="tmr">0:15</div>'); desk.appendChild(t);
        tmrI = setInterval(() => { left--; t.textContent = "0:" + String(left).padStart(2, "0"); if (left <= 0) { clearInterval(tmrI); t.textContent = "Time's up"; setTimeout(() => t.remove(), 2200); } }, 1000); say("Timer started"); break; }
      case "Calculator": openApp(desk, "calc", at); break;
      case "Emoji panel": say("Windows' emoji panel opens 😊"); break;
      case "Lock": { const l = frag('<div class="lockscr"><b>' + hhmm(new Date()) + "</b><span>Locked. Click to come back.</span></div>"); desk.appendChild(uidir(l)); const off = () => l.remove(); l.addEventListener("click", off); setTimeout(off, 2600); break; }
      case "Mute microphone": micOff = !micOff; say(micOff ? "Microphone muted, in every app" : "Microphone on"); break;
      case "Clipboard history": say("Opens your copied text"); break;
    }
  }
  function quickMenu(at) {
    $$(".ctx", desk).forEach(c => c.remove());
    const m = frag('<div class="ctx"><div dir="auto">The usual menu</div><div data-no-i18n>Cut</div><div data-no-i18n>Copy</div><div data-no-i18n>Paste</div><div data-no-i18n>Select all</div></div>'), W = desk.clientWidth, H = desk.clientHeight;
    m.style.left = clamp(at[0], 0, W - 205) + "px"; m.style.top = clamp(at[1], 0, H - 160) + "px";
    desk.appendChild(m); setTimeout(() => m.remove(), 1800);
    hints.done("quick");
  }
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
  desk.addEventListener("touchmove", e => { if (ring && !tapMode) e.preventDefault(); }, { passive: false });
  desk.addEventListener("click", e => {
    if (!tapMode || !ring) return;
    const p = e.target.closest(".sl");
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
  alt.addEventListener("click", e => { e.stopPropagation(); if (ring) { closeRing(); return; } openRing(desk.clientWidth * .62, desk.clientHeight * .55, { tap: true }); if (e.detail === 0) setHot(0); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ring && !tapMode) closeRing(); });
  leave.ring = () => closeRing();
}

/* ================= the taskbar (used twice) ================= */
function Taskbar(desk, o) {
  o = o || {};
  const tb = frag('<div class="tb" role="toolbar" aria-label="Taskbar"></div>'), plate = frag('<div class="tb-plate" role="region" aria-label="Dusk list"></div>');
  desk.append(plate, tb); desk.classList.add("desk-bar-pad"); plate.inert = true;
  const APPS = o.apps || ["start", "search", "folder", "edge", "notepad", "terminal", "paint", "settings"];
  const DUSK = [["tray", "", "App tray"], ["pins", "pin", "Pinned clips"], ["pairo", "phone", "Pairo"]];
  const CLIPS = o.clips || [];
  let where = o.where || "corner", openK = null, hideT = 0;
  const appEl = k => '<span data-no-i18n class="tbi' + (k === "notepad" && o.notepadRun ? " run" : "") + (/edge|paint|settings|search/.test(k) ? " opt" : "") + '" data-key="a-' + k + '" title="' + (k === "start" ? "Start" : APPNAME[k]) + '">' + APP[k] + "</span>";
  const duskEl = d => '<button data-no-i18n type="button" class="tbd" data-key="d-' + d[0] + '" data-list="' + d[0] + '" aria-label="' + d[2] + '" aria-expanded="false">' + (d[0] === "tray" ? TILES : ico(d[1])) + "</button>";
  const clipEl = (c, i) => '<button data-no-i18n type="button" class="tbc" data-key="c-' + i + '" data-paste="' + esc(c) + '">' + (/^https?:/.test(c) ? ico("link") : "") + "<span>" + esc(c.replace(/^https?:\/\//, "")) + "</span></button>";
  function layout() {
    const d = DUSK.map(duskEl).join(""), c = CLIPS.map(clipEl).join(""), a = APPS.map(appEl).join("");
    const time = '<span data-no-i18n class="tb-time" data-key="time">' + hhmm(new Date()) + "<br>" + new Date().toLocaleDateString("en-GB") + "</span>";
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
    return '<div data-no-i18n class="list"><h4>Pairo</h4>' + (it.length ? it.map(x => '<button type="button" class="bub" data-pcopy="' + esc(x.t) + '">' + (x.kind === "photo" ? '<i class="mini" style="background-image:' + PIC(x.c) + '"></i>' : x.kind === "file" ? ico("send", "ph") : ico("phone", "ph")) + '<span class="t">' + esc(x.t) + "</span></button>").join("") : '<div class="empty">Nothing yet</div>') + "</div>";
  }
  const LISTS = {
    tray: () => '<div class="apps">' + ["calc", "notepad", "paint", "snip", "terminal", "clock", "folder", "sticky", "settings"].map(k => '<button type="button" class="app" data-open="' + k + '" aria-label="' + APPNAME[k] + '">' + APP[k] + '</button>').join("") + "</div>",
    pins: () => '<div class="list"><h4>Pinned clips</h4>' + PINS.map(s => '<button type="button" class="bub" data-paste="' + esc(s) + '">' + (/^#/.test(s) ? '<i class="sw" style="background:' + s + '"></i>' : "") + '<span class="t">' + esc(s) + "</span></button>").join("") + "</div>",
    pairo: pairoPane
  };
  function size(el) { el.style.visibility = "hidden"; plate.appendChild(el); const w = el.offsetWidth, h = el.offsetHeight; el.style.visibility = ""; return [w, h]; }
  function show(btn) {
    const k = btn.dataset.list; clearTimeout(hideT);
    const was = plate.classList.contains("on") ? openK : null;
    $$(".tbd", tb).forEach(b => { b.classList.toggle("open", b === btn); b.setAttribute("aria-expanded", b === btn); });
    if (was === k) return;
    const W = desk.clientWidth, bx = btn.offsetLeft + tb.offsetLeft + btn.offsetWidth / 2;
    const pane = frag('<div data-no-i18n class="tb-pane">' + LISTS[k]() + "</div>"), sz = size(pane);
    const left = clamp(bx - sz[0] / 2, 6, W - sz[0] - 6);
    const olds = $$(".tb-pane", plate).filter(p => p !== pane);
    if (!was) {
      olds.forEach(p => p.remove());
      plate.classList.add("instant"); plate.style.left = left + "px"; plate.style.width = sz[0] + "px"; plate.style.height = sz[1] + "px"; void plate.offsetWidth; plate.classList.remove("instant", "sink");
      plate.classList.add("on"); plate.inert = false;
    } else {
      olds.forEach(p => { p.classList.add("out"); setTimeout(() => p.remove(), 220); });
      pane.classList.add("in");
      plate.style.left = left + "px"; plate.style.width = sz[0] + "px"; plate.style.height = sz[1] + "px";
      if (o.onGlide) o.onGlide();
    }
    openK = k;
    if (o.onOpen) o.onOpen(k);
  }
  function hide(now) {
    clearTimeout(hideT);
    hideT = setTimeout(() => { plate.classList.add("sink"); plate.classList.remove("on"); plate.inert = true; openK = null; $$(".tbd", tb).forEach(b => { b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); }); }, now ? 0 : 280);
  }
  tb.addEventListener("pointerover", e => { const b = e.target.closest(".tbd"); if (b && e.pointerType === "mouse" && !e.buttons) show(b); });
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
  PAIRO.subs.push(() => { if (openK === "pairo") { const p = $(".tb-pane", plate); if (p) { p.innerHTML = pairoPane(); plate.style.height = p.offsetHeight + "px"; } } });
  render();
  return {
    tb: tb,
    btn: k => $('.tbd[data-list="' + k + '"]', tb),
    setWhere(w) { where = w; hide(true); render(); },
    hide: () => hide(true),
    badge(k, n) { const b = $('.tbd[data-list="' + k + '"]', tb); if (!b) return; $$(".badge", b).forEach(x => x.remove()); if (n) b.insertAdjacentHTML("beforeend", '<span class="badge">' + n + "</span>"); },
    open(k) { const b = $('.tbd[data-list="' + k + '"]', tb); if (b) show(b); }
  };
}

/* ================= 3. Taskbar buttons ================= */
function taskbar() {
  const stage = $('[data-stage="taskbar"]');
  const desk = frag('<div class="desk" data-no-i18n dir="ltr"></div>');
  stage.prepend(desk);
  const hints = Hints("taskbar", desk);
  const note = Notepad("Reply.txt - Notepad", "Hi Noa,\n\nHere's the link for tomorrow: ", "tb-np");
  note.el.style.left = "5%"; note.el.style.top = "max(12%, 62px)"; note.el.style.width = "min(360px,48%)"; $(".np-body", note.el).style.height = "160px";
  const card = frag('<div data-no-i18n class="setcard"><p>Where they sit</p><div class="seg" role="group" aria-label="Where the buttons sit"><button type="button" aria-pressed="false" data-where="corner">Corner</button><button type="button" aria-pressed="true" data-where="next">Next to apps</button></div><p>Your latest copies wait beside them.</p></div>');
  desk.append(note.el, card);
  let where = kept.where || "next";
  const mark = () => $$("[data-where]", card).forEach(x => x.setAttribute("aria-pressed", x.dataset.where === where));
  mark(); keeps.push(d => { d.where = where; });
  const bar = Taskbar(desk, {
    clips: ["Meeting moved to Thursday", "https://example.com/q4-launch"], notepadRun: true, where: where, apps: ["start", "search", "folder", "edge", "notepad", "terminal"],
    onOpen: () => hints.done("open"),
    onGlide: () => hints.done("glide"),
    onPaste: (t, at) => { note.insert(t); chip(desk, at[0], at[1] - 10, "Pasted"); hints.done("paste"); }
  });
  $$("[data-where]", card).forEach(b => b.onclick = () => {
    where = b.dataset.where; mark();
    bar.setWhere(where); if (where === "corner") hints.done("where");
  });
  leave.taskbar = () => bar.hide();
}

/* ================= 4. Pairo: share from the phone, it's on the PC; send a file back, it's on the phone ================= */
function pairo() {
  const stage = $('[data-stage="pairo"]'); stage.classList.add("pairo-stage");
  const now = new Date(), t0 = hhmm(now);
  const phoneWrap = frag('<div class="phone-wrap"><div class="phone" role="region" aria-label="A phone"><span class="ph-island"></span><div class="ph-scr" data-no-i18n dir="ltr">' +
    '<div class="ph-status"><span class="ph-clock">' + t0 + "</span><span>5G ▮</span></div>" +
    // Photos, with the share button
    '<div class="ph-view ph-photos"><div class="ph-top"><b>Today</b><span>Edit</span></div><div class="ph-pic" role="img" aria-label="A sunset photo"></div>' +
    '<div class="ph-tools"><button type="button" class="share glow" aria-label="Share">' + ico("share") + "</button><span>" + ico("heart") + "</span><span>" + ico("info") + "</span><span>" + ico("trash") + "</span></div>" +
    '<div class="ph-sheet" aria-hidden="true"><div class="sh-head"><i></i><div><b>Sunset.jpg</b><span>Photo · 2.1 MB</span></div><button type="button" class="sh-x" aria-label="Close">' + ico("x") + "</button></div>" +
    '<div class="sh-list"><button type="button" class="cpy">Copy ' + ico("copy") + '</button><button type="button" class="send glow">Send To PC <span class="sc">' + ico("send") + '</span></button><button type="button" class="sav">Save to Files ' + ico("folder") + "</button></div></div></div>" +
    // the Pairo page
    '<div class="ph-view ph-pairo away" aria-hidden="true"><div class="pp-head"><span class="bg"><i></i></span><h5>Pairo</h5><span class="dot"></span><span class="note">Connected</span></div>' +
    '<div class="pp-tabs"><span class="on">All</span><span>Text</span><span>Files</span><span>' + ico("pin") + '</span></div><div class="pp-list"></div>' +
    '<div class="pp-send"><span>' + ico("plus") + "</span><em>Paste or type</em></div></div>" +
    '<div class="ph-done">' + ico("check") + "Sent to your PC</div>" +
    '<div class="ph-banner" role="status"><img src="assets/dusk-icon.svg" alt=""><div><b>File from your PC</b><span>Brief.pdf</span></div><small>now</small></div>' +
    "</div></div></div>");
  const pc = frag('<div class="pairo-pc"><div class="desk" data-no-i18n dir="ltr"></div></div>');
  const steps = frag('<div class="pairo-steps" aria-hidden="true"><span class="on">1 · Phone</span><span>2 · PC</span><span>3 · Back</span></div>');
  stage.prepend(phoneWrap, pc);
  stage.parentNode.insertBefore(steps, stage);
  const desk = $(".desk", pc);
  const hints = Hints("pairo", desk);
  const file = frag('<button type="button" class="dicon" aria-label="Brief.pdf, a file on the desktop" aria-haspopup="menu">' + PDF + "<span>Brief.pdf</span></button>");
  file.style.left = "24px"; file.style.top = "64px";
  const toast = frag('<div data-no-i18n class="toast" aria-live="polite"><div class="t-app"><img src="assets/dusk-icon.svg" alt="">Dusk</div><b>Photo from your phone</b><i class="t-img"></i><span>Sunset.jpg\nCtrl+V to paste</span></div>');
  $(".t-img", toast).style.backgroundImage = PIC("sunset");
  const again = frag('<button type="button" class="alt-btn" hidden>' + ico("undo") + "Play it again</button>");
  desk.append(file, toast, uidir(again));
  const bar = Taskbar(desk, { apps: ["start", "folder", "edge", "notepad"], where: "next", onOpen: k => { if (k === "pairo" && step === 2) toStep(3); if (k === "pairo") bar.badge("pairo", 0); } });
  const pbtn = () => bar.btn("pairo");
  const sheet = $(".ph-sheet", phoneWrap), shareB = $(".share", phoneWrap), sendB = $(".send", sheet), photos = $(".ph-photos", phoneWrap), pp = $(".ph-pairo", phoneWrap);
  const list = $(".pp-list", phoneWrap), done = $(".ph-done", phoneWrap), banner = $(".ph-banner", phoneWrap);
  sheet.inert = true; pp.inert = true;
  let step = 1, toastT = 0, sentAt = null;
  const solo = () => innerWidth <= 900;
  function show(which) { // on a phone-sized screen, one device at a time
    stage.classList.toggle("solo", solo());
    stage.classList.toggle("on-pc", which === "pc"); stage.classList.toggle("on-phone", which === "phone");
  }
  function toStep(n) {
    step = n;
    $$("span", steps).forEach((s, i) => s.classList.toggle("on", i === n - 1 || (n > 3 && i === 2)));
    shareB.classList.toggle("glow", n === 1);
    const b = pbtn(); if (b) b.classList.toggle("glow", n === 2);
    file.classList.toggle("glow", n === 3);
    if (n === 2) hints.done("share");
    if (n === 3) hints.done("bar");
    if (n === 4) { hints.done("back", 1900); again.hidden = false; }
  }
  function drawList(fresh) {
    const at = sentAt || now;
    list.innerHTML = '<div class="pp-day">Today</div><div class="pp-row media"><div class="shot" style="background-image:' + PIC("sunset") + '"></div><div class="ft">Sent ' + hhmm(at) + "</div></div>" +
      '<div class="pp-row' + (fresh ? " new" : "") + '"><span class="th">PDF</span><div class="bd"><div class="mn">Brief.pdf</div><div class="mt hot">From PC ' + hhmm(new Date()) + " · 1.2 MB</div></div><span class=\"bt\">" + ico("save") + "</span></div>";
  }
  function phonePage() { drawList(true); photos.classList.add("away"); photos.inert = true; pp.classList.remove("away"); pp.inert = false; pp.setAttribute("aria-hidden", "false"); }
  // 1. on the phone: Share, then Send To PC
  shareB.addEventListener("click", () => { if (step !== 1) return; sheet.inert = false; sheet.classList.add("on"); sheet.setAttribute("aria-hidden", "false"); sendB.focus({ preventScroll: true }); });
  $(".sh-x", sheet).addEventListener("click", () => closeSheet());
  $$(".cpy,.sav", sheet).forEach(b => b.addEventListener("click", () => { closeSheet(); }));
  function closeSheet() { sheet.inert = true; sheet.classList.remove("on"); sheet.setAttribute("aria-hidden", "true"); }
  sendB.addEventListener("click", () => {
    closeSheet(); sentAt = new Date();
    done.classList.add("on"); setTimeout(() => done.classList.remove("on"), 1600);
    const go = () => fly($(".ph-pic", phoneWrap), pbtn(), PIC("sunset"), arrive);
    if (solo()) { later(500, () => { show("pc"); later(420, go); }); } else later(250, go);
  });
  function arrive() {
    PAIRO.add({ kind: "photo", t: "Sunset.jpg", c: "sunset", from: "phone" });
    toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("on"), 3600);
    bar.badge("pairo", 1);
    toStep(2);
  }
  // 3. on the PC: drag the file onto Pairo, or right-click it > Send to phone (tap: the same menu)
  function sendBack() {
    if (step < 3) { chip(desk, 60, 60, "Open Pairo on the taskbar first"); return; }
    if (step > 3) { chip(desk, 60, 60, "Already on your phone"); return; }
    $$(".ctx", desk).forEach(c => c.remove());
    PAIRO.add({ kind: "file", t: "Brief.pdf", from: "pc" });
    const finish = () => {
      banner.classList.add("on"); setTimeout(() => banner.classList.remove("on"), 2600);
      later(900, phonePage);
      toStep(4);
    };
    if (solo()) { show("phone"); later(450, finish); } else fly(file, $(".phone", phoneWrap), "linear-gradient(180deg,#f4f5f7 58%,#d93a3a 58%)", finish);
  }
  function menu(at) {
    $$(".ctx", desk).forEach(c => c.remove());
    const m = frag('<div data-no-i18n class="ctx" role="menu"><button type="button" role="menuitem">Open</button><button type="button" role="menuitem" data-send><img src="assets/dusk-icon.svg" alt="">Send to phone</button><button type="button" role="menuitem">Copy as path</button></div>');
    m.style.left = clamp(at[0], 6, desk.clientWidth - 206) + "px"; m.style.top = clamp(at[1], 6, desk.clientHeight - 170) + "px";
    desk.appendChild(m);
    m.addEventListener("click", e => { if (e.target.closest("[data-send]")) sendBack(); else m.remove(); });
    $("[data-send]", m).focus({ preventScroll: true });
  }
  file.addEventListener("contextmenu", e => { e.preventDefault(); menu(rel(desk, e.clientX, e.clientY)); });
  file.addEventListener("click", e => { if (dragged) { dragged = false; return; } menu(e.detail === 0 ? [file.offsetLeft + 70, file.offsetTop + 40] : rel(desk, e.clientX || 0, e.clientY || 0)); });
  let dragged = false;
  file.addEventListener("pointerdown", ev => {
    if (ev.button !== 0 || ev.pointerType !== "mouse") return;
    ev.preventDefault(); dragged = false;
    const sx = ev.clientX, sy = ev.clientY; let ghost = null;
    const over = (x, y) => { const b = pbtn(); if (!b) return false; const r = b.getBoundingClientRect(); return x > r.left - 10 && x < r.right + 10 && y > r.top - 12 && y < r.bottom + 12; };
    const mv = m => {
      if (!ghost && Math.hypot(m.clientX - sx, m.clientY - sy) > 6) { dragged = true; file.classList.add("sel"); ghost = frag('<div class="ghost" style="border-radius:8px;background:#f4f5f7">' + PDF + "</div>"); document.body.appendChild(ghost); }
      if (ghost) { ghost.style.left = m.clientX + "px"; ghost.style.top = m.clientY + "px"; const b = pbtn(); if (b) b.classList.toggle("drop", over(m.clientX, m.clientY)); }
    };
    const up = u => {
      document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); file.classList.remove("sel");
      const b = pbtn(); if (b) b.classList.remove("drop");
      if (ghost) { ghost.remove(); if (over(u.clientX, u.clientY)) sendBack(); else chip(desk, ...rel(desk, u.clientX, u.clientY), "Drop it on the Pairo button"); }
    };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
  });
  document.addEventListener("pointerdown", e => { if (!e.target.closest(".ctx")) $$(".ctx", desk).forEach(c => c.remove()); });
  again.addEventListener("click", () => {
    again.hidden = true; PAIRO.items = PAIRO.items.filter(x => x.t !== "Sunset.jpg" && x.t !== "Brief.pdf"); PAIRO.emit(null);
    pp.classList.add("away"); pp.inert = true; photos.classList.remove("away"); photos.inert = false;
    hints.reset(); toStep(1); show("phone");
  });
  addEventListener("resize", () => show(step === 1 || step === 4 ? "phone" : "pc"));
  setInterval(() => { $(".ph-clock", phoneWrap).textContent = hhmm(new Date()); }, 30000);
  keeps.push(d => { d.pairo = step; });
  const at = kept.pairo || 1; // where you were before a language switch
  if (at > 1) {
    PAIRO.add({ kind: "photo", t: "Sunset.jpg", c: "sunset", from: "phone" });
    if (at === 4) { PAIRO.add({ kind: "file", t: "Brief.pdf", from: "pc" }); phonePage(); }
    if (at === 2) bar.badge("pairo", 1);
  }
  show(at > 1 && at < 4 ? "pc" : "phone"); toStep(at);
  leave.pairo = () => { bar.hide(); closeSheet(); $$(".ctx", desk).forEach(c => c.remove()); };
}


/* ================= phones and small screens: send the link to a PC, swipe the cards ================= */
(function simple() {
  const SITE = "https://roninkray.github.io/dusk/";
  // the planet rises behind the video (a fixed planet floated behind the buttons and read as a blotch)
  if (!JOURNEY) { const pl = $(".world .planet"), hm = $(".hero-media"); if (pl && hm) hm.insertBefore(pl, hm.firstChild); }
  const toast = $(".m-toast"); let toastT = 0;
  function say(t) { toast.textContent = t; toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("on"), 2600); }
  function copy() {
    const done = () => say("Link copied. Open it on your PC.");
    const old = () => { const t = document.createElement("textarea"); t.value = SITE; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); if (ok) done(); else say(SITE); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SITE).then(done, old); else old();
  }
  $$("[data-share]").forEach(b => b.addEventListener("click", () => {
    if (navigator.share) {
      navigator.share({ title: "Dusk", text: tx("Dusk, a free widget for Windows 11. Open this on your PC:"), url: SITE }).catch(e => { if (!e || e.name !== "AbortError") copy(); });
    } else copy();
  }));
  const mail = $('a[href^="mailto:?subject="]');
  if (mail && root.lang !== "en") mail.href = "mailto:?subject=" + encodeURIComponent(tx("Dusk for my PC")) + "&body=" + encodeURIComponent(tx("Dusk, a free widget for Windows 11:") + " " + SITE);
  // the cards: play the clip that's in view, dots follow the swipe
  const cards = $(".cards"); if (!cards) return;
  const dots = $$(".dots i"), list = $$(".card", cards);
  const step = () => Math.max(1, list[0].offsetWidth + 14), card = () => clamp(Math.round(Math.abs(cards.scrollLeft) / step()), 0, dots.length - 1);
  function dot() { const i = card(); dots.forEach((d, j) => d.classList.toggle("on", j === i)); }
  if (kept.card) cards.scrollLeft = DIR * kept.card * step();
  keeps.push(d => { d.card = card(); });
  cards.addEventListener("scroll", () => requestAnimationFrame(dot), { passive: true }); dot();
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = $("video", e.target); if (!v) return; const on = e.isIntersecting && e.intersectionRatio > .5; v.dataset.seen = on ? "1" : "0"; if (on) playVid(v); else v.pause(); }), { threshold: [0, .5, 1] });
    list.forEach(c => io.observe(c));
  }
})();

/* ================= Get Dusk ================= */
if (QUOTES.length) {
  const g = $("#quote-grid");
  QUOTES.forEach(q => { const t = document.createElement("div"); t.className = "quote"; const sp = document.createElement("span"); sp.textContent = "\u201C" + q.text + "\u201D"; const b = document.createElement("b"); b.textContent = "\u2014 " + q.name; t.appendChild(sp); t.appendChild(b); g.appendChild(t); });
  $("#quotes").hidden = false;
}

/* ---------------- Ko-fi's own panel, cropped to its middle and dressed in Dusk's dark glass: in the last level, on the phone page and in the sheet ---------------- */
(function () {
  const dlg = $("#tip"), panels = [];
  let opener = null;
  $$("[data-support]").forEach(a => { a.href = TIP_URL; });
  // the crop is 324 px of Ko-fi's panel, drawn at the crop's width
  const fit = () => panels.forEach(p => { const w = p.crop.clientWidth; if (w) p.crop.style.setProperty("--k", Math.min(1, w / 324).toFixed(4)); });
  function panel(kofi) {
    const crop = $(".kofi-crop", kofi), p = { crop: crop, frame: null };
    let loads = 0;
    // phones get a light button: the panel alone costs hundreds of MB, enough for an iPhone to kill the page
    if (matchMedia("(max-width: 899px), (pointer: coarse)").matches) {
      crop.classList.add("lite"); kofi.classList.add("lite");
      crop.innerHTML = '<a class="kofi-go" href="' + TIP_URL + '" target="_blank" rel="noopener">Buy me a coffee</a>';
      p.show = function () {}; return p;
    }
    p.show = function () {
      fit();
      if (p.frame) return;
      const f = p.frame = document.createElement("iframe");
      f.title = "Tip Dusk on Ko-fi"; f.setAttribute("scrolling", "no");
      // a second load means the panel moved on (to paying): show it whole and in its own colours
      f.addEventListener("load", () => { loads++; const w = $(".kofi-wait", crop); if (w) w.remove(); if (loads > 1) { crop.classList.add("full"); f.removeAttribute("scrolling"); } });
      f.src = KOFI_EMBED;
      crop.appendChild(f);
    };
    panels.push(p);
    return p;
  }
  const inSheet = panel($(".kofi", dlg));
  // the ones in the page load only when they are nearly on screen
  $$(".kofi.here").forEach(k => { const p = panel(k), io = new IntersectionObserver(e => { if (e[e.length - 1].isIntersecting) { io.disconnect(); p.show(); } }, { rootMargin: "300px" }); io.observe(k); });
  addEventListener("resize", fit);
  function open(mode, from) {
    opener = from || document.activeElement;
    dlg.classList.remove("mode-dl", "mode-support"); dlg.classList.add("mode-" + mode);
    if (!dlg.open) dlg.showModal();
    inSheet.show();
    $("[data-close]", dlg).focus({ preventScroll: true });
  }
  function close() { if (dlg.open) dlg.close(); }
  dlg.addEventListener("close", () => { if (opener && opener.focus) opener.focus({ preventScroll: true }); });
  $("[data-close]", dlg).addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
  // The link itself starts the download; the sheet only opens beside it.
  $$("[data-download]").forEach(a => a.addEventListener("click", function () { open("dl", this); }));
  $$("[data-support]").forEach(a => a.addEventListener("click", function (e) { e.preventDefault(); open("support", this); }));
  window.__tipSheet = { open: open, close: close };
})();
})();
