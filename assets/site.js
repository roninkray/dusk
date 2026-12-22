/* Dusk website: chapters, the sky, the live demos and the tip sheet.
   No network calls, except the Ko-fi panel, and only after "Buy me a coffee" is pressed. */
(function () {
"use strict";

// Tips (Ko-fi). The links in the page already point here, so they work without JavaScript too.
const TIP_URL = "https://ko-fi.com/dusktip";
const KOFI_EMBED = "https://ko-fi.com/dusktip/?hidefeed=true&widget=true&embed=true&preview=true";
// Real quotes only, with the person's OK: { text: "…", name: "First name" }. Empty = the row stays hidden.
const QUOTES = [];

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ico = (n, c) => '<svg class="ico' + (c ? " " + c : "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function frag(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function chipAt(host, x, y, html, ms) {
  const c = frag('<div class="chip">' + html + "</div>"); c.style.left = x + "px"; c.style.top = y + "px";
  host.appendChild(c); setTimeout(() => c.remove(), ms || 1650);
}

/* ---------------- app icons (drawn, simplified) ---------------- */
const APP = {
  calc: '<svg viewBox="0 0 40 40"><rect x="7" y="4" width="26" height="32" rx="4" fill="#5b6270"/><rect x="10" y="7" width="20" height="7" rx="1.5" fill="#57d3f5"/><g fill="#c9ced8"><rect x="10" y="17" width="5" height="4" rx="1"/><rect x="17.5" y="17" width="5" height="4" rx="1"/><rect x="10" y="23" width="5" height="4" rx="1"/><rect x="17.5" y="23" width="5" height="4" rx="1"/><rect x="10" y="29" width="5" height="4" rx="1"/><rect x="17.5" y="29" width="5" height="4" rx="1"/></g><rect x="25" y="17" width="5" height="16" rx="1" fill="#2a5bd8"/></svg>',
  notepad: '<svg viewBox="0 0 40 40"><rect x="8" y="6" width="24" height="30" rx="3" fill="#45b8f0"/><rect x="8" y="31" width="24" height="5" rx="2" fill="#c0703a"/><g stroke="#1f5f9a" stroke-width="2" stroke-linecap="round"><path d="M13 14h14M13 19h14M13 24h14"/></g><g fill="#2a62a8"><circle cx="13" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="23" cy="6" r="2"/><circle cx="28" cy="6" r="2"/></g></svg>',
  paint: '<svg viewBox="0 0 40 40"><path d="M20 6C11 6 5 12 5 20c0 7 6 13 13 13 3 0 3-2 2-4-1-1.5 0-3.5 2-3.5h4c5 0 9-3 9-8C35 11 28 6 20 6z" fill="#46a6ff"/><circle cx="12" cy="18" r="3" fill="#ffcf3a"/><circle cx="17" cy="11.5" r="3" fill="#ff5a5a"/><circle cx="25" cy="11.5" r="3" fill="#43d17a"/><path d="M31 14l-9 15" stroke="#9a6b3a" stroke-width="3" stroke-linecap="round"/><path d="M21 28l-2 5 4-3z" fill="#333"/></svg>',
  terminal: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="25" rx="3" fill="#2b2d33"/><rect x="4" y="8" width="32" height="5" rx="2" fill="#4a4d57"/><path d="M10 18l5 4-5 4" fill="none" stroke="#e8e8ee" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 27h10" stroke="#e8e8ee" stroke-width="2.4" stroke-linecap="round"/></svg>',
  folder: '<svg viewBox="0 0 40 40"><path d="M4 11a3 3 0 0 1 3-3h8l3 3h15a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f5b81f"/><rect x="4" y="15" width="32" height="18" rx="3" fill="#ffd257"/><rect x="13" y="26" width="14" height="4" rx="1.5" fill="#2a7de0"/></svg>',
  settings: '<svg viewBox="0 0 40 40"><g transform="translate(20 20)"><circle r="12" fill="#7b8696"/><g fill="#7b8696">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<rect x="-3" y="-16" width="6" height="8" rx="1.5" transform="rotate(' + a + ')"/>').join("") + '</g><circle r="6.5" fill="#2a7de0"/><circle r="3.5" fill="#e9eef6"/></g></svg>',
  sticky: '<svg viewBox="0 0 40 40"><path d="M7 7h26v18l-8 8H7z" fill="#ffd93b"/><path d="M33 25h-8v8z" fill="#4a4320"/></svg>',
  clock: '<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="14" fill="#e9ebf0" stroke="#606775" stroke-width="3"/><path d="M20 12v9l6 4" stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 21l-5 6" stroke="#e33" stroke-width="1.6"/></svg>',
  start: '<svg viewBox="0 0 40 40"><g fill="#3aa0ff"><rect x="7" y="7" width="12" height="12" rx="1.5"/><rect x="21" y="7" width="12" height="12" rx="1.5" fill="#56b4ff"/><rect x="7" y="21" width="12" height="12" rx="1.5" fill="#2a8af0"/><rect x="21" y="21" width="12" height="12" rx="1.5"/></g></svg>',
  edge: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#1a8ad8"/><path d="M8 22c2-9 13-12 20-7 3 2 3 7-2 7h-9c0 5 6 8 14 5-3 5-9 7-14 5-5-2-9-6-9-10z" fill="#4fd38a"/></svg>'
};

/* ---------------- the sky ---------------- */
const STOPS = [["#2a2f6e", "#6d4a92", "#f08f7e"], ["#1d2160", "#4b3683", "#c8657f"], ["#12164a", "#2b2568", "#7a4683"], ["#080b26", "#141640", "#33285c"]];
const hex2 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
function mix(a, b, t) { const x = hex2(a), y = hex2(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
function skyFor(i, n) {
  const p = i / (n - 1) * (STOPS.length - 1), k = Math.min(Math.floor(p), STOPS.length - 2), t = p - k;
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
function paintSky(i, n) {
  const c = skyFor(i, n);
  root.style.setProperty("--s1", c[0]); root.style.setProperty("--s2", c[1]); root.style.setProperty("--s3", c[2]);
  root.style.setProperty("--stars", (i / (n - 1)).toFixed(2));
  root.style.setProperty("--set", Math.round(i / (n - 1) * 58));
  const m = 17 * 60 + 40 + i * 15;
  $(".bar-clock b").textContent = Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
}

/* ---------------- chapters ---------------- */
const secs = $$(".ch"), N = secs.length, ids = secs.map(s => s.dataset.id);
const ICONS = { shake: "shake", clipboard: "copy", files: "files", actions: "apps", emoji: "emoji", translate: "translate", layout: "keyboard", ring: "ring", controls: "sliders", phone: "phone", taskbar: "taskbar", yours: "edit", private: "shield", get: "down" };
const barList = $(".bar-ch"), barNow = $(".bar-now");
if (!matchMedia("(max-width:860px)").matches) barNow.tabIndex = -1;
barList.innerHTML = secs.map((s, i) => '<li><a href="#' + s.dataset.id + '" data-go="' + i + '">' + ico(ICONS[s.dataset.id] || "apps") + "<span>" + esc(s.dataset.name) + "</span></a></li>").join("");
const barLinks = $$("a", barList);
let cur = -1, booted = {}, onLeave = {}, onEnter = {};
secs.forEach(s => { const h = $("h1,h2", s); if (h) h.tabIndex = -1; });

function go(i, how) {
  how = how || {};
  i = clamp(i, 0, N - 1);
  if (i === cur) return;
  const back = i < cur, old = secs[cur], nu = secs[i], prevId = cur >= 0 ? ids[cur] : null;
  if (old) {
    old.classList.remove("on", "in", "back"); old.inert = true;
    if (!reduce && !how.instant) { old.classList.add("out"); if (back) old.classList.add("back"); setTimeout(() => old.classList.remove("out", "back"), 320); }
    if (onLeave[prevId]) onLeave[prevId]();
  }
  cur = i;
  nu.inert = false; nu.scrollTop = 0;
  nu.classList.add("on"); nu.classList.toggle("back", back);
  if (!how.instant && !reduce) nu.classList.add("in");
  barLinks.forEach((a, j) => { if (j === i) { a.setAttribute("aria-current", "step"); a.classList.add("seen"); } else a.removeAttribute("aria-current"); });
  $(".bar-n").textContent = String(i + 1).padStart(2, "0") + " / " + N;
  $(".bar-t").textContent = nu.dataset.name;
  $("[data-prev]", $(".bar")).disabled = i === 0;
  $("[data-next]", $(".bar")).disabled = i === N - 1;
  paintSky(i, N);
  const id = ids[i];
  if (!booted[id] && DEMO[id]) { booted[id] = true; try { DEMO[id](nu); } catch (e) { console.error(e); } }
  if (onEnter[id]) onEnter[id]();
  const hash = "#" + id;
  if (how.push && location.hash !== hash) history.pushState({ i: i }, "", hash);
  else if (!how.keep) history.replaceState({ i: i }, "", hash);
  if (how.focus) { const h = $("h1,h2", nu); if (h) h.focus({ preventScroll: true }); }
  closeMenu();
}
function idxFromHash() {
  let h = decodeURIComponent(location.hash.replace(/^#/, "")).replace(/^ch-/, "");
  if (h === "trailer") h = "get";
  if (!h) return 0;
  const k = ids.indexOf(h); return k < 0 ? (cur < 0 ? 0 : cur) : k;
}
secs.forEach(s => { s.inert = true; s.removeAttribute("id"); s.dataset.anchor = "ch-" + s.dataset.id; });

document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]");
  if (g) { e.preventDefault(); go(+g.dataset.go, { push: true, focus: !g.classList.contains("brand") }); return; }
  if (e.target.closest("[data-next]")) { go(cur + 1, { push: true, focus: true }); return; }
  if (e.target.closest("[data-prev]")) { go(cur - 1, { push: true, focus: true }); return; }
});
window.addEventListener("popstate", () => go(idxFromHash(), { keep: true }));
window.addEventListener("hashchange", () => { const k = idxFromHash(); if (k !== cur) go(k, { keep: true }); });

function closeMenu() { barList.classList.remove("menu"); barNow.setAttribute("aria-expanded", "false"); }
barNow.addEventListener("click", () => { if (!matchMedia("(max-width:860px)").matches) return; const on = barList.classList.toggle("menu"); barNow.setAttribute("aria-expanded", on ? "true" : "false"); if (on) barLinks[cur].focus(); });
document.addEventListener("pointerdown", e => { if (barList.classList.contains("menu") && !e.target.closest(".bar")) closeMenu(); });

const typing = t => t && (t.closest("input,textarea,select,video,[contenteditable],[role=slider],.ring,[data-nokeys]"));
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if ($("#tip").open) return;
  if (e.key === "Escape" && barList.classList.contains("menu")) { closeMenu(); barNow.focus(); return; }
  if (typing(e.target)) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(cur + 1, { push: true, focus: true }); }
  else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(cur - 1, { push: true, focus: true }); }
});
// swipe between chapters (not on things you drag)
(function () {
  let sx = 0, sy = 0, st = 0, ok = false;
  const main = $("#stage");
  main.addEventListener("touchstart", e => {
    const t = e.target;
    ok = e.touches.length === 1 && !t.closest("input,textarea,.slider,.play-ring,.thumb,.play-yours .cell,.es-text,.tb-wrap,.play-shake .live-pop,.kbd,video,[data-noswipe]");
    if (ok) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }
  }, { passive: true });
  main.addEventListener("touchend", e => {
    if (!ok) return; ok = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st < 700 && Math.abs(dx) > 60 && Math.abs(dy) < 50) go(cur + (dx < 0 ? 1 : -1), { push: true });
  }, { passive: true });
})();

/* ---------------- shared bits of the popup ---------------- */
const cell = (label, inner, cls, blkCls) => '<div class="cell ' + (cls || "") + '"><div class="blk ' + (blkCls || "") + '">' + inner + '</div><div class="lbl">' + label + "</div></div>";
const appsRow = keys => '<div class="apps">' + keys.map(k => '<button type="button" class="app" data-app="' + k + '" aria-label="' + k + '">' + APP[k] + "</button>").join("") + "</div>";
const THUMBS = [["th-aurora", "aurora.jpg"], ["th-nebula", "nebula.png"], ["th-desert", "dunes.jpg"], ["th-pastel", "gradient.png"], ["th-sea", "sea.jpg"], ["th-stripes", "palette.png"]];
const thumbs = () => '<div class="thumbs">' + THUMBS.map((t, i) => '<button type="button" class="thumb ' + t[0] + '" data-i="' + i + '" aria-label="' + t[1] + '"></button>').join("") + "</div>";

function clipList(host, clips, opts) {
  opts = opts || {};
  function draw(freshIdx) {
    const list = clips.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));
    host.innerHTML = list.slice(0, opts.max || 4).map(c => '<div class="pill' + (c.pin ? " pinned" : "") + (c === freshIdx ? " fresh" : "") + '" role="button" tabindex="0" data-k="' + clips.indexOf(c) + '">' +
      (/^https?:/.test(c.t) ? ico("link") : "") + '<span class="t">' + esc(c.t) + "</span>" +
      (opts.phone ? '<button type="button" class="pinb" data-phone aria-label="Send to phone">' + ico("phone") + "</button>" : '<button type="button" class="pinb" data-pin aria-label="' + (c.pin ? "Unpin" : "Pin") + '">' + ico("pin") + "</button>") + "</div>").join("") || '<div class="empty">Nothing yet</div>';
  }
  host.addEventListener("click", e => {
    const p = e.target.closest(".pill"); if (!p) return;
    const c = clips[+p.dataset.k];
    if (e.target.closest("[data-pin]")) { c.pin = !c.pin; draw(); return; }
    if (e.target.closest("[data-phone]")) { opts.onPhone && opts.onPhone(c, p); return; }
    opts.onPick && opts.onPick(c, p);
  });
  host.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("pill")) { e.preventDefault(); e.target.click(); } });
  draw();
  return { add(t) { let c = clips.find(x => x.t === t); if (c) clips.splice(clips.indexOf(c), 1); else c = { t: t }; clips.unshift(c); draw(c); }, draw: draw };
}

function makeSlider(el, v, onChange, opts) {
  opts = opts || {};
  el.setAttribute("role", "slider"); el.tabIndex = 0; el.setAttribute("aria-valuemin", "0"); el.setAttribute("aria-valuemax", "100");
  let lastSnap = -1;
  function set(nv, drag) {
    nv = clamp(Math.round(nv), 0, 100);
    if (drag) { const s = [0, 50, 100].find(p => Math.abs(nv - p) <= 3); if (s !== undefined) { if (lastSnap !== s) { el.classList.remove("snap"); void el.offsetWidth; el.classList.add("snap"); } nv = s; lastSnap = s; } else lastSnap = -1; }
    v = nv; el.style.setProperty("--v", "calc(" + v + "% )");
    $(".fill", el).style.width = "calc(50px + (100% - 50px) * " + (v / 100) + ")";
    el.setAttribute("aria-valuenow", v); el.setAttribute("aria-valuetext", v + "%");
    onChange(v);
  }
  function fromX(x) { const r = el.getBoundingClientRect(); return (x - r.left - 25) / (r.width - 50) * 100; }
  el.addEventListener("pointerdown", e => {
    if (e.button !== 0 || (opts.ignore && e.target.closest(opts.ignore))) return;
    el.setPointerCapture(e.pointerId); set(fromX(e.clientX), true);
    const mv = ev => set(fromX(ev.clientX), true), up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  });
  el.addEventListener("keydown", e => {
    const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); set(v + d); } else if (e.key === "Home") { e.preventDefault(); set(0); } else if (e.key === "End") { e.preventDefault(); set(100); }
  });
  el.addEventListener("wheel", e => { e.preventDefault(); set(v + (e.deltaY < 0 ? 2 : -2)); }, { passive: false });
  set(v);
  return { set: set, get: () => v };
}

// sound block: slider + output list + mute on the speaker
function soundBlock(host) {
  const el = $(".slider.vol", host); let muted = false, before = 60, timer = 0, list = null;
  const lvl = v => $("use", $(".ico", el)).setAttribute("href", v === 0 ? "#i-vol0" : v < 45 ? "#i-vol1" : "#i-speaker");
  const s = makeSlider(el, 60, v => { lvl(v); if (v > 0) muted = false; }, { ignore: ".ico" });
  $(".ico", el).addEventListener("pointerdown", e => { e.stopPropagation(); if (!muted) { before = s.get() || 60; s.set(0); muted = true; } else { s.set(before); muted = false; } });
  el.setAttribute("aria-label", "Sound");
  const OUT = [["Speakers", "speaker"], ["Headphones", "headphones"], ["Monitor", "monitor"]]; let on = 0;
  function show() {
    if (list) return;
    list = frag('<div class="outs" role="radiogroup" aria-label="Sound output"><h4>SOUND OUTPUT</h4>' + OUT.map((o, i) => '<button type="button" role="radio" aria-checked="' + (i === on) + '" data-o="' + i + '">' + ico(o[1]) + o[0] + ico("check", "ok") + "</button>").join("") + "</div>");
    const b = el.closest(".blk"); b.appendChild(list); list.style.left = "8px"; list.style.top = "calc(100% + 6px)";
    list.addEventListener("click", e => { const k = e.target.closest("[data-o]"); if (!k) return; on = +k.dataset.o; $$("[data-o]", list).forEach(x => x.setAttribute("aria-checked", x === k)); setTimeout(hide, 260); });
  }
  function hide() { if (list) { list.remove(); list = null; } }
  const blk = el.closest(".blk");
  blk.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") timer = setTimeout(show, 350); });
  blk.addEventListener("pointerleave", () => { clearTimeout(timer); setTimeout(() => { if (list && !list.matches(":hover")) hide(); }, 120); });
  el.addEventListener("keydown", e => { if (e.key === "Enter") show(); if (e.key === "Escape") hide(); });
  return s;
}

const TRACKS = [
  { t: "Night Drive", a: "The Paper Moons", c: "th-aurora", len: 214 },
  { t: "Blue Hour", a: "Lina Ostrova", c: "th-sea", len: 187 },
  { t: "Orange, Then Pink", a: "Harbour Lights", c: "th-desert", len: 242 }
];
function musicBlock(host) {
  let k = 0, playing = true, pos = 41, timer = 0;
  const cov = $(".cover", host), tt = $(".m-t b", host), ta = $(".m-t span", host), pp = $(".pp", host), bar = $(".m-prog i", host);
  function draw() { const t = TRACKS[k]; cov.className = "cover " + t.c; tt.textContent = t.t; ta.textContent = t.a + " · Media Player"; pp.innerHTML = ico(playing ? "pause" : "play"); pp.setAttribute("aria-label", playing ? "Pause" : "Play"); bar.style.width = (pos / t.len * 100) + "%"; }
  function tick() { if (!playing) return; pos++; if (pos >= TRACKS[k].len) { k = (k + 1) % TRACKS.length; pos = 0; } draw(); }
  clearInterval(timer); timer = setInterval(tick, 1000);
  $("[data-m=prev]", host).onclick = () => { k = (k + TRACKS.length - 1) % TRACKS.length; pos = 0; draw(); };
  $("[data-m=next]", host).onclick = () => { k = (k + 1) % TRACKS.length; pos = 0; draw(); };
  pp.onclick = () => { playing = !playing; draw(); };
  draw();
}
const musicHTML = () => '<div class="music"><div class="cover"></div><div class="m-t"><b></b><span></span></div><div class="m-prog"><i></i></div><div class="m-ctl"><button type="button" data-m="prev" aria-label="Previous">' + ico("prev") + '</button><button type="button" class="pp"></button><button type="button" data-m="next" aria-label="Next">' + ico("next") + "</button></div></div>";
const volHTML = () => '<div class="slider vol"><div class="fill"></div>' + ico("speaker") + "</div>";
const briHTML = () => '<div class="slider bri" aria-label="Brightness"><div class="fill"></div>' + ico("sun") + "</div>";

/* ---------------- emoji data ---------------- */
const EMOJI = [
  ["😂", "laugh joy funny lol tears", "צחוק מצחיק"], ["❤️", "heart love red", "לב אהבה"], ["👍", "thumbs up like yes ok good", "לייק אגודל כן", 1], ["🙏", "pray please thanks thank you", "תודה בבקשה", 1],
  ["😊", "smile happy blush", "חיוך שמח"], ["🔥", "fire hot lit", "אש חם"], ["😭", "cry sad tears", "בכי עצוב"], ["✨", "sparkles magic", "נצנצים"],
  ["🎉", "party celebrate tada", "מסיבה חגיגה"], ["👏", "clap applause bravo", "כפיים בראבו", 1], ["😍", "love eyes heart", "מאוהב"], ["🤔", "think hmm", "חושב"],
  ["😎", "cool sunglasses", "מגניב"], ["👋", "wave hi hello bye", "שלום היי ביי", 1], ["💪", "strong muscle", "חזק כוח", 1], ["🙌", "hands yay", "הידד", 1],
  ["☕", "coffee tea cup morning", "קפה תה בוקר"], ["🍕", "pizza food", "פיצה אוכל"], ["🌙", "moon night", "ירח לילה"], ["⭐", "star", "כוכב"],
  ["🌅", "sunset sunrise dusk", "שקיעה זריחה"], ["🪐", "planet saturn space", "כוכב לכת חלל"], ["🎵", "music note song", "מוזיקה שיר"], ["✅", "check done yes", "סיום וי בוצע"],
  ["👀", "eyes look see", "עיניים מסתכל"], ["💡", "idea light bulb", "רעיון נורה"], ["🚀", "rocket launch fast", "טיל שיגור"], ["🐱", "cat kitty", "חתול"],
  ["🐶", "dog puppy", "כלב"], ["🌧️", "rain cloud", "גשם ענן"], ["☀️", "sun sunny", "שמש"], ["🎂", "cake birthday", "עוגה יום הולדת"],
  ["💤", "sleep tired zzz", "שינה עייף"], ["🤝", "handshake deal", "עסקה לחיצת יד"], ["💯", "hundred perfect", "מאה מושלם"], ["🏁", "chequered flag finish", "דגל סיום"]
];
const SYMBOLS = ["→", "←", "↑", "↓", "✓", "✗", "•", "…", "—", "©", "®", "™", "°", "±", "×", "÷", "€", "₪", "£", "$", "♥", "★", "☆", "✦"];
const TONES = ["", "🏻", "🏼", "🏽", "🏾", "🏿"];

/* ---------------- the demos ---------------- */
const DEMO = {};

/* 1. Shake */
DEMO.shake = function (sec) {
  const zone = $(".play-shake", sec), meter = $(".meter-fg", sec), note = $(".note-shake span", sec);
  if (matchMedia("(hover: none)").matches) note.textContent = "on a PC you'd shake the mouse here";
  const len = meter.getTotalLength(); meter.style.setProperty("--len", len);
  meter.style.strokeDasharray = len; meter.style.strokeDashoffset = len;
  let lastX = null, dir = 0, travel = 0, flips = [], pop = null, entered = false, decay = 0;
  const clips = [{ t: "Meeting moved to Thursday, 10:00" }, { t: "https://example.com/q4-launch" }, { t: "Thanks! I'll send the final files tonight." }];
  function setMeter(p) { meter.style.strokeDashoffset = len * (1 - clamp(p, 0, 1)); }
  function open(x, y) {
    if (pop) return;
    const r = sec.getBoundingClientRect();
    pop = frag('<div class="live-pop" role="dialog" aria-label="Dusk popup"><div class="pop">' +
      cell("Text", '<div class="clips"></div>', "", "") + cell("Files &amp; images", thumbs()) +
      cell("Apps", appsRow(["calc", "notepad", "paint", "terminal"])) + cell("Sound", volHTML()) +
      cell("Emoji", '<div class="emo-grid" style="grid-template-columns:repeat(8,1fr)">' + EMOJI.slice(0, 8).map(e => '<button type="button" class="emo">' + e[0] + "</button>").join("") + "</div>", "wide") +
      "</div></div>");
    sec.appendChild(pop);
    clipList($(".clips", pop), clips, { max: 3, onPick: (c, p) => { const b = p.getBoundingClientRect(), sr = sec.getBoundingClientRect(); chipAt(sec, b.left - sr.left + b.width / 2, b.top - sr.top + sec.scrollTop, "Pasted where you were typing"); } });
    soundBlock(pop);
    $$(".emo", pop).forEach(b => b.onclick = () => { const q = b.getBoundingClientRect(), sr = sec.getBoundingClientRect(); chipAt(sec, q.left - sr.left + q.width / 2, q.top - sr.top + sec.scrollTop, b.textContent + " pasted"); });
    const w = pop.offsetWidth, h = pop.offsetHeight;
    const lx = clamp(x - r.left - w / 2, 8, sec.clientWidth - w - 8), ly = clamp(y - r.top + 14 + sec.scrollTop, 8 + sec.scrollTop, sec.scrollTop + sec.clientHeight - h - 8);
    pop.style.left = lx + "px"; pop.style.top = ly + "px";
    pop.style.setProperty("--ox", (x - r.left - lx) + "px"); pop.style.setProperty("--oy", (y - r.top + sec.scrollTop - ly) + "px");
    zone.classList.add("opened"); entered = false;
    note.textContent = "that's it. move away and it closes";
  }
  function close() {
    if (!pop) return; const p = pop; pop = null; flips = []; setMeter(0);
    $$(".outs", p).forEach(o => o.remove());
    if (reduce) p.remove(); else { p.classList.add("closing"); setTimeout(() => p.remove(), 170); }
    zone.classList.remove("opened");
  }
  sec.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    if (pop) {
      const b = pop.getBoundingClientRect(), dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right), dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
      if (dx === 0 && dy === 0) entered = true;
      if (Math.hypot(dx, dy) > (entered ? 60 : 160)) close();
      return;
    }
    if (e.buttons || e.target.closest("a,button,input,.cta")) { lastX = e.clientX; return; }
    if (lastX === null) { lastX = e.clientX; return; }
    const d = e.clientX - lastX; lastX = e.clientX;
    if (!d) return;
    const s = d > 0 ? 1 : -1;
    if (s !== dir) { if (travel > 22) flips.push(Date.now()); dir = s; travel = 0; }
    travel += Math.abs(d);
    const now = Date.now(); flips = flips.filter(t => now - t < 750);
    setMeter(flips.length / 4);
    clearTimeout(decay); decay = setTimeout(() => { flips = []; setMeter(0); }, 800);
    if (flips.length >= 4) open(e.clientX, e.clientY);
  });
  sec.addEventListener("pointerleave", () => close());
  sec.addEventListener("pointerdown", e => { if (pop && !pop.contains(e.target)) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && pop) close(); });
  $("[data-open-pop]", sec).addEventListener("click", e => {
    e.stopPropagation();
    const b = zone.getBoundingClientRect(); open(b.left + b.width / 2, b.top + 30); entered = true;
    note.textContent = "tap outside to close";
  });
  onLeave.shake = close;
};

/* 2. Copied text */
DEMO.clipboard = function (sec) {
  const slot = $("[data-pop=clip]", sec), ta = $(".reply", sec);
  slot.innerHTML = '<div class="pop">' + cell("Copied text", '<div class="clips"></div><span class="corner" aria-hidden="true">' + ico("pin") + "</span>") + "</div>";
  let pos = ta.value.length;
  const remember = () => { pos = ta.selectionStart; };
  ["keyup", "click", "select", "blur", "input"].forEach(ev => ta.addEventListener(ev, remember));
  const list = clipList($(".clips", slot), [{ t: "See you at 8, usual place" }, { t: "#6B86F5" }], {
    max: 5,
    onPick: c => {
      const v = ta.value; ta.value = v.slice(0, pos) + c.t + v.slice(pos); pos += c.t.length;
      ta.classList.remove("glow"); void ta.offsetWidth; ta.classList.add("glow");
      ta.focus({ preventScroll: true }); ta.setSelectionRange(pos, pos);
    }
  });
  $$(".line", sec).forEach(l => l.addEventListener("click", () => {
    $$(".line", sec).forEach(x => x.classList.remove("copied")); l.classList.add("copied");
    list.add(l.textContent.trim());
  }));
};

/* 3. Files */
DEMO.files = function (sec) {
  const slot = $("[data-pop=files]", sec), mail = $(".mail-win", sec), att = $(".mail-att", sec), dropTxt = $(".mail-drop", sec), pv = $(".preview", sec);
  slot.innerHTML = '<div class="pop">' + cell("Files &amp; images", thumbs() + '<span class="corner" aria-hidden="true">' + ico("trash") + "</span>") + "</div>";
  const added = {};
  function attach(i) {
    if (added[i]) return; added[i] = 1;
    att.appendChild(frag('<span class="att"><i class="' + THUMBS[i][0] + '"></i>' + THUMBS[i][1] + "</span>"));
    const n = Object.keys(added).length; dropTxt.textContent = n + (n === 1 ? " file attached" : " files attached");
  }
  let hov = 0;
  function showPv(b) {
    const i = +b.dataset.i, r = b.getBoundingClientRect(), sr = sec.getBoundingClientRect(), pr = $(".play-files", sec).getBoundingClientRect();
    $(".pv-img", pv).className = "pv-img " + THUMBS[i][0]; $(".pv-name", pv).textContent = THUMBS[i][1] + " · 2.4 MB";
    let x = r.right - pr.left + 14, y = r.top - pr.top - 40;
    if (x + 260 > pr.width) x = r.left - pr.left - 274;
    if (x < 0) { x = clamp(r.left - pr.left - 100, 0, pr.width - 260); y = r.bottom - pr.top + 10; }
    pv.style.left = x + "px"; pv.style.top = Math.max(0, y) + "px"; pv.classList.add("on");
  }
  const hidePv = () => { clearTimeout(hov); pv.classList.remove("on"); };
  $$(".thumb", slot).forEach(b => {
    b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { clearTimeout(hov); hov = setTimeout(() => showPv(b), 300); } });
    b.addEventListener("pointerleave", hidePv);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); attach(+b.dataset.i); } });
    b.addEventListener("focus", () => showPv(b)); b.addEventListener("blur", hidePv);
    b.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY; let ghost = null;
      b.setPointerCapture(e.pointerId);
      const over = (x, y) => { const m = mail.getBoundingClientRect(); return x > m.left && x < m.right && y > m.top && y < m.bottom; };
      const mv = ev => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { hidePv(); ghost = frag('<div class="ghost ' + THUMBS[+b.dataset.i][0] + '"></div>'); document.body.appendChild(ghost); }
        if (ghost) { ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px"; mail.classList.toggle("over", over(ev.clientX, ev.clientY)); }
      };
      const up = ev => {
        b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); b.removeEventListener("pointercancel", up);
        if (ghost) { if (over(ev.clientX, ev.clientY)) attach(+b.dataset.i); ghost.remove(); mail.classList.remove("over"); }
        else if (e.pointerType !== "mouse") { pv.classList.contains("on") ? hidePv() : showPv(b); }
      };
      b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
    });
  });
};

/* 4. Apps and quick actions */
DEMO.actions = function (sec) {
  const slot = $("[data-pop=actions]", sec), desk = $("[data-desk]", sec), wins = $(".md-wins", desk), tray = $(".md-tray", desk), flash = $(".md-flash", desk);
  const ACTS = [["snip", "crop", "Snip"], ["dark", "moon", "Dark mode"], ["timer", "timer", "Timer"], ["awake", "cup", "Keep awake"], ["mic", "mic", "Mute mic"], ["sleep", "sleep", "Sleep"]];
  slot.innerHTML = '<div class="pop">' + cell("Apps", appsRow(["calc", "notepad", "paint", "terminal", "folder"])) +
    '<div class="acts">' + ACTS.map(a => '<button type="button" class="act" data-act="' + a[0] + '" aria-pressed="false"><b>' + ico(a[1]) + "</b><span>" + a[2] + "</span></button>").join("") + "</div>" +
    '<p class="act-note" aria-live="polite"></p></div>';
  const note = $(".act-note", slot); let nWin = 0, tmr = 0, tLeft = 0;
  const say = t => { note.textContent = t; };
  const NAMES = { calc: "Calculator", notepad: "Notepad", paint: "Paint", terminal: "Terminal", folder: "File Explorer" };
  $$(".app", slot).forEach(a => a.onclick = () => {
    const w = frag('<div class="md-win"><i></i><b>' + NAMES[a.dataset.app] + "</b></div>");
    w.style.left = (8 + (nWin % 4) * 12) + "%"; w.style.top = (8 + (nWin % 4) * 9) + "%"; nWin++;
    wins.appendChild(w); if (wins.children.length > 4) wins.firstElementChild.remove();
    say(NAMES[a.dataset.app] + " opened.");
  });
  function trayIcon(k, html) { let t = $('[data-t="' + k + '"]', tray); if (html === null) { if (t) t.remove(); return; } if (!t) { t = document.createElement("span"); t.dataset.t = k; tray.prepend(t); } t.innerHTML = html; }
  $$(".act", slot).forEach(b => b.onclick = () => {
    const k = b.dataset.act, on = b.classList.contains("on");
    const set = v => { b.classList.toggle("on", v); b.setAttribute("aria-pressed", v); };
    if (k === "snip") {
      flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
      const s = frag('<div class="md-snip" style="left:18%;top:14%;right:30%;bottom:38%"></div>'); desk.appendChild(s); setTimeout(() => s.remove(), 1300);
      say("Snipped. It's on your clipboard.");
    } else if (k === "dark") { set(!on); desk.classList.toggle("dark", !on); say(!on ? "Dark mode on, for Windows and your apps." : "Back to light."); }
    else if (k === "timer") {
      if (on) { clearInterval(tmr); set(false); trayIcon("tmr", null); say("Timer stopped."); return; }
      set(true); tLeft = 10;
      const draw = () => trayIcon("tmr", '<span class="tmr">0:' + String(tLeft).padStart(2, "0") + "</span>");
      draw(); say("Ten seconds. (Pick any time in the real one.)");
      tmr = setInterval(() => { tLeft--; draw(); if (tLeft <= 0) { clearInterval(tmr); set(false); trayIcon("tmr", '<span class="tmr">Done</span>'); say("Time's up."); setTimeout(() => trayIcon("tmr", null), 2500); } }, 1000);
    } else if (k === "awake") { set(!on); trayIcon("awake", !on ? ico("cup") : null); say(!on ? "The PC won't sleep until you turn this off." : "It can sleep again."); }
    else if (k === "mic") { set(!on); $("use", b).setAttribute("href", !on ? "#i-micoff" : "#i-mic"); trayIcon("mic", !on ? ico("micoff") : null); say(!on ? "Microphone muted in every app." : "Microphone on."); }
    else if (k === "sleep") { desk.classList.add("dim-out"); say("Good night. Move the mouse over it to wake it."); const wake = () => { desk.classList.remove("dim-out"); desk.removeEventListener("pointermove", wake); say("Morning."); }; setTimeout(() => desk.addEventListener("pointermove", wake), 400); setTimeout(wake, 4000); }
  });
};

/* 5. Emoji */
DEMO.emoji = function (sec) {
  const slot = $("[data-pop=emoji]", sec), msg = $(".msg", sec);
  slot.innerHTML = '<div class="pop">' + cell("Emoji", '<div class="emo-top"><label class="emo-search">' + ico("search") + '<input type="text" placeholder="Search emoji" aria-label="Search emoji" spellcheck="false"></label><button type="button" class="emo-sym" aria-pressed="false" aria-label="Symbols">' + ico("omega") + '</button></div><div class="emo-grid"></div>') + "</div>";
  const grid = $(".emo-grid", slot), q = $("input", slot), sym = $(".emo-sym", slot);
  let symbols = false, pos = msg.value.length; const tone = {};
  ["keyup", "click", "blur", "input"].forEach(ev => msg.addEventListener(ev, () => { pos = msg.selectionStart; }));
  function draw() {
    const s = q.value.trim().toLowerCase();
    let items;
    if (symbols) items = SYMBOLS.filter(x => !s || x === s).map(x => [x]);
    else items = EMOJI.filter(e => !s || e[1].indexOf(s) >= 0 || e[2].indexOf(s) >= 0);
    grid.innerHTML = items.slice(0, 18).map(e => '<button type="button" class="emo' + (e[3] ? " has-tone" : "") + '" data-e="' + e[0] + '" ' + (e[3] ? 'aria-label="' + e[0] + ', right-click for skin tones"' : "") + ">" + e[0] + (e[3] && tone[e[0]] ? "" : "") + "</button>").join("") ||
      '<div class="emo-none">Nothing for "' + esc(q.value) + '"</div>';
    $$(".emo", grid).forEach(b => { if (tone[b.dataset.e]) b.textContent = b.dataset.e + tone[b.dataset.e]; });
  }
  function put(t) { const v = msg.value; msg.value = v.slice(0, pos) + t + v.slice(pos); pos += t.length; msg.focus({ preventScroll: true }); msg.setSelectionRange(pos, pos); }
  q.addEventListener("input", draw);
  sym.onclick = () => { symbols = !symbols; sym.setAttribute("aria-pressed", symbols); q.placeholder = symbols ? "Search symbols" : "Search emoji"; draw(); };
  let pressT = 0, toneBox = null;
  function tones(b) {
    closeTones();
    const base = b.dataset.e, r = b.getBoundingClientRect(), br = slot.getBoundingClientRect();
    toneBox = frag('<div class="tones" role="menu">' + TONES.map(t => '<button type="button" class="emo" role="menuitem" data-t="' + t + '">' + base + t + "</button>").join("") + "</div>");
    $(".blk", slot).appendChild(toneBox);
    const bb = $(".blk", slot).getBoundingClientRect();
    toneBox.style.left = clamp(r.left - bb.left - 100, -10, bb.width - 240) + "px"; toneBox.style.top = (r.top - bb.top - 50) + "px";
    toneBox.onclick = e => { const t = e.target.closest("[data-t]"); if (!t) return; tone[base] = t.dataset.t; put(base + t.dataset.t); closeTones(); draw(); };
    $("button", toneBox).focus();
  }
  function closeTones() { if (toneBox) { toneBox.remove(); toneBox = null; } }
  grid.addEventListener("click", e => { const b = e.target.closest(".emo"); if (b) put(b.textContent); });
  grid.addEventListener("contextmenu", e => { const b = e.target.closest(".has-tone"); if (b) { e.preventDefault(); tones(b); } });
  grid.addEventListener("pointerdown", e => { const b = e.target.closest(".has-tone"); if (b && e.pointerType === "touch") pressT = setTimeout(() => tones(b), 450); });
  grid.addEventListener("pointerup", () => clearTimeout(pressT));
  document.addEventListener("pointerdown", e => { if (toneBox && !toneBox.contains(e.target)) closeTones(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeTones(); });
  draw();
};

/* 6. Translate */
DEMO.translate = function (sec) {
  const SENT = [
    { es: "¡Hola! ¿Nos vemos el jueves a las diez?", en: "Hi! Shall we meet on Thursday at ten?", he: "היי! נתראה ביום חמישי בעשר?", de: "Hallo! Sehen wir uns am Donnerstag um zehn?" },
    { es: "Llevo los archivos finales y un poco de café.", en: "I'll bring the final files and some coffee.", he: "אני אביא את הקבצים הסופיים וקצת קפה.", de: "Ich bringe die finalen Dateien und etwas Kaffee mit." },
    { es: "Si llueve, mejor por videollamada.", en: "If it rains, better by video call.", he: "אם יירד גשם, עדיף בשיחת וידאו.", de: "Wenn es regnet, lieber per Videoanruf." }
  ];
  const LANG = { en: "English", he: "עברית", de: "Deutsch" };
  const box = $(".es-text", sec), slot = $("[data-pop=translate]", sec);
  box.innerHTML = SENT.map((s, i) => '<span class="s" data-i="' + i + '">' + s.es + "</span>").join(" ");
  slot.innerHTML = '<div class="pop">' + cell("Translate", '<div class="tr"><div class="tr-col"><div class="tr-h">Spanish</div><div class="tr-txt wait src">Select text in the email</div></div>' +
    '<div class="tr-mid"><span class="swap">' + ico("swap") + '</span><i></i></div><div class="tr-col"><div class="tr-h"><select aria-label="Translate to">' + Object.keys(LANG).map(k => '<option value="' + k + '">' + LANG[k] + "</option>").join("") + '</select></div><div class="tr-txt out" aria-live="polite"></div></div></div>' +
    '<div class="tr-foot"><button type="button" class="btn-small" disabled>Replace</button></div><span class="corner" aria-hidden="true">' + ico("history") + "</span>") + "</div>";
  const src = $(".src", slot), out = $(".out", slot), sel = $("select", slot), rep = $(".btn-small", slot);
  let picked = [], replaced = null;
  function show() {
    if (!picked.length) return;
    const lang = sel.value;
    src.classList.remove("wait"); src.textContent = picked.map(i => SENT[i].es).join(" ");
    out.textContent = picked.map(i => SENT[i][lang]).join(" ");
    out.dir = lang === "he" ? "rtl" : "ltr"; out.lang = lang;
    out.classList.remove("new"); void out.offsetWidth; out.classList.add("new");
    rep.disabled = false; rep.textContent = "Replace";
  }
  function pick(list) {
    picked = list; replaced = null;
    $$(".s", box).forEach(s => s.classList.toggle("sel", list.indexOf(+s.dataset.i) >= 0));
    show();
  }
  function fromSelection() {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return false;
    const r = s.getRangeAt(0), list = $$(".s", box).filter(sp => r.intersectsNode(sp)).map(sp => +sp.dataset.i);
    if (!list.length) return false;
    pick(list); return true;
  }
  box.addEventListener("mouseup", () => setTimeout(fromSelection, 0));
  box.addEventListener("keyup", fromSelection);
  box.addEventListener("click", e => {
    const sp = e.target.closest(".s"); if (!sp) return;
    if (!getSelection().isCollapsed) return;
    const range = document.createRange(); range.selectNodeContents(sp); const s = getSelection(); s.removeAllRanges(); s.addRange(range);
    pick([+sp.dataset.i]);
  });
  sel.onchange = show;
  rep.onclick = () => {
    if (replaced) { // undo
      replaced.forEach(i => { const sp = $('.s[data-i="' + i + '"]', box); sp.textContent = SENT[i].es; sp.removeAttribute("dir"); sp.lang = "es"; });
      replaced = null; rep.textContent = "Replace"; return;
    }
    const lang = sel.value;
    picked.forEach(i => { const sp = $('.s[data-i="' + i + '"]', box); sp.textContent = SENT[i][lang]; sp.lang = lang; if (lang === "he") sp.dir = "rtl"; sp.classList.remove("replaced", "sel"); void sp.offsetWidth; sp.classList.add("replaced"); });
    getSelection().removeAllRanges();
    replaced = picked.slice(); rep.textContent = "Undo";
  };
};

/* 7. Fix keyboard layout */
// Standard Hebrew keyboard (SI-1452): the key on an English keyboard -> what it types in Hebrew, every key both ways
const EN2HE = { q: "/", w: "'", e: "ק", r: "ר", t: "א", y: "ט", u: "ו", i: "ן", o: "ם", p: "פ", a: "ש", s: "ד", d: "ג", f: "כ", g: "ע", h: "י", j: "ח", k: "ל", l: "ך", ";": "ף", "'": ",", z: "ז", x: "ס", c: "ב", v: "ה", b: "נ", n: "מ", m: "צ", ",": "ת", ".": "ץ", "/": "." };
const HE2EN = {}; Object.keys(EN2HE).forEach(k => { HE2EN[EN2HE[k]] = k; });
function fixLayout(s) {
  const he = (s.match(/[\u05D0-\u05EA]/g) || []).length, en = (s.match(/[a-z]/gi) || []).length;
  if (he > en) return { text: s.split("").map(c => HE2EN[c] || c).join(""), from: "HEB", to: "ENG" };
  return { text: s.split("").map(c => EN2HE[c.toLowerCase()] || c).join(""), from: "ENG", to: "HEB" };
}
DEMO.layout = function (sec) {
  const inp = $(".fix-in", sec), btn = $(".btn-fix", sec), pill = $(".fix-pill", sec), kb = $(".kbd", sec), chips = $(".fix-chips", sec);
  const ROWS = ["qwertyuiop", "asdfghjkl;", "zxcvbnm,."];
  kb.innerHTML = ROWS.map(r => '<div class="krow">' + r.split("").map(k => '<span class="key" data-k="' + k + '"><b>' + k.toUpperCase() + "</b><i>" + EN2HE[k] + "</i></span>").join("") + "</div>").join("");
  const toHe = t => t.split("").map(c => EN2HE[c] || c).join("");
  // "akuo" is שלום and ",usv" is תודה, typed with the keyboard on English
  const SAMPLES = [toHe("see you at ten"), "akuo", ",usv"];
  chips.insertAdjacentHTML("beforeend", SAMPLES.map(s => '<button type="button" dir="auto">' + esc(s) + "</button>").join(""));
  inp.value = SAMPLES[0];
  chips.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { inp.value = b.textContent; pill.innerHTML = ""; inp.focus(); } });
  function hit(c) {
    const k = /[a-z]/i.test(c) ? c.toLowerCase() : (HE2EN[c] || c), el = $('.key[data-k="' + CSS.escape(k) + '"]', kb);
    if (!el) return; el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 260);
  }
  inp.addEventListener("input", e => { if (e.data) hit(e.data.slice(-1)); });
  btn.onclick = () => {
    const v = inp.value; if (!v.trim()) { inp.focus(); return; }
    const r = fixLayout(v);
    v.split("").forEach((c, i) => setTimeout(() => hit(c), reduce ? 0 : i * 45));
    inp.value = r.text; inp.classList.remove("glow"); void inp.offsetWidth; inp.classList.add("glow");
    pill.innerHTML = "<span>" + r.from + " → " + r.to + "</span> keyboard switched to " + (r.to === "ENG" ? "English" : "Hebrew");
  };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") btn.click(); });
};

/* 8. Radial menu */
DEMO.ring = function (sec) {
  const zone = $(".play-ring", sec), out = $(".ring-out", sec), doc = $(".ring-doc", sec), docP = $(".ring-doc p", sec);
  const R1 = [["copy", "Copy"], ["paste", "Paste"], ["crop", "Snip"], ["translate", "Translate"], ["more", "Second ring"], ["palette", "Pick colour"], ["undo", "Undo"], ["textsize", "Text size"]];
  const R2 = [["lock", "Lock"], ["moon", "Dark mode"], ["timer", "Timer"], ["cup", "Keep awake"], ["sleep", "Sleep"], ["mic", "Mute mic"], ["crop", "Screenshot"], ["apps", "Desktop"]];
  const RO = 150, RI = 46, flash = frag('<div class="flash"></div>'); zone.appendChild(flash);
  const ORIG = docP.textContent, ES = "La luz se vuelve naranja primero, luego rosa, luego ese azul que solo dura diez minutos. Siempre quiero fotografiarlo y nunca lo hago.";
  let ring = null, cx = 0, cy = 0, hot = -1, second = false, tapMode = false, holdT = 0, downAt = 0, sx = 0, sy = 0, size = 0, history = [];
  function slicePath(i, n) {
    const a0 = (i - .5) / n * 2 * Math.PI - Math.PI / 2, a1 = (i + .5) / n * 2 * Math.PI - Math.PI / 2, P = (r, a) => (150 + r * Math.cos(a)).toFixed(1) + " " + (150 + r * Math.sin(a)).toFixed(1);
    return "M" + P(RI, a0) + " L" + P(RO - 2, a0) + " A" + (RO - 2) + " " + (RO - 2) + " 0 0 1 " + P(RO - 2, a1) + " L" + P(RI, a1) + " A" + RI + " " + RI + " 0 0 0 " + P(RI, a0) + "z";
  }
  function build(set) {
    const n = set.length;
    let s = '<svg viewBox="0 0 300 300" role="menu" aria-label="' + (second ? "Second ring" : "Radial menu") + '"><defs><radialGradient id="ringgrad"><stop offset=".3" stop-color="#2a2b33"/><stop offset="1" stop-color="#17181d"/></radialGradient></defs><circle class="disc" cx="150" cy="150" r="' + RO + '"/>';
    for (let i = 0; i < n; i++) {
      const a = (i - .5) / n * 2 * Math.PI - Math.PI / 2;
      s += '<line class="div" x1="' + (150 + RI * Math.cos(a)) + '" y1="' + (150 + RI * Math.sin(a)) + '" x2="' + (150 + RO * Math.cos(a)) + '" y2="' + (150 + RO * Math.sin(a)) + '"/>';
      s += '<path class="sl" data-i="' + i + '" role="menuitem" aria-label="' + set[i][1] + '" d="' + slicePath(i, n) + '"/>';
      const m = i / n * 2 * Math.PI - Math.PI / 2, rx = 150 + 98 * Math.cos(m), ry = 150 + 98 * Math.sin(m);
      s += '<use href="#i-' + set[i][0] + '" class="ri" x="' + (rx - 13) + '" y="' + (ry - 13) + '" width="26" height="26"/>';
    }
    s += '<circle class="hub" cx="150" cy="150" r="' + (RI - 4) + '"/><text class="rl" x="150" y="154"></text></svg>';
    return s;
  }
  function open(x, y, tap) {
    closeRing(true); second = false; tapMode = !!tap; hot = -1;
    const zr = zone.getBoundingClientRect();
    cx = clamp(x - zr.left, RO + 4, zr.width - RO - 4); cy = clamp(y - zr.top, RO + 4, zr.height - RO - 4);
    if (zr.width < 2 * RO + 8) cx = zr.width / 2;
    ring = frag('<div class="ring">' + build(R1) + "</div>"); ring.style.left = cx + "px"; ring.style.top = cy + "px";
    if (tap) { ring.style.pointerEvents = "auto"; ring.addEventListener("click", tapPick); }
    zone.appendChild(ring);
  }
  function swapSecond() {
    second = true; hot = -1;
    ring.innerHTML = build(R2); ring.classList.add("second");
    ring.style.animation = "none"; void ring.offsetWidth; ring.style.animation = "";
  }
  function setHot(i) {
    hot = i; $$(".sl", ring).forEach((p, j) => p.classList.toggle("hot", j === i));
    $(".rl", ring).textContent = i >= 0 ? (second ? R2 : R1)[i][1] : "";
  }
  function track(x, y) {
    if (!ring) return;
    const zr = zone.getBoundingClientRect(), dx = x - zr.left - cx, dy = y - zr.top - cy, d = Math.hypot(dx, dy);
    if (d < RI - 4) { setHot(-1); return; }
    const n = 8; let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
    const i = Math.round(a / (2 * Math.PI) * n) % n;
    setHot(i);
    if (!second && R1[i][0] === "more" && d > RO + 12) swapSecond();
  }
  function fire(x, y) {
    if (!ring) return;
    const zr = zone.getBoundingClientRect(), px = x - zr.left, py = y - zr.top, set = second ? R2 : R1, i = hot;
    closeRing();
    if (i < 0) return;
    const k = set[i][1];
    const say = (t, sw) => chipAt(out, px, py, (sw ? '<i style="background:' + sw + '"></i>' : "") + t);
    if (!second) {
      if (k === "Copy") say("Copied");
      else if (k === "Paste") say("Pasted");
      else if (k === "Snip") { flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go"); say("Snipped to the clipboard"); }
      else if (k === "Translate") { history.push(["t", docP.textContent]); docP.textContent = docP.textContent === ORIG ? ES : ORIG; say("Translated in place"); }
      else if (k === "Pick colour") { const c = getComputedStyle(root).getPropertyValue("--s2").trim() || "#6d4a92"; say(c.toUpperCase() + " copied", c); }
      else if (k === "Undo") { const h = history.pop(); if (!h) say("Nothing to undo"); else { if (h[0] === "t") docP.textContent = h[1]; else { size = h[1]; doc.style.fontSize = (15.5 + size * 2.5) + "px"; } say("Undone"); } }
      else if (k === "Text size") { history.push(["s", size]); size = (size + 1) % 3; doc.style.fontSize = (15.5 + size * 2.5) + "px"; say("Text size " + ["100", "116", "132"][size] + "%"); }
      else if (k === "Second ring") say("Push past the edge to open it");
    } else {
      const T = { "Lock": "Would lock the PC", "Dark mode": "Dark mode for Windows", "Timer": "Timer started", "Keep awake": "PC stays awake", "Sleep": "Would put the PC to sleep", "Mute mic": "Mic muted", "Screenshot": "Screenshot saved", "Desktop": "Shows the desktop" };
      if (k === "Dark mode") doc.classList.toggle("dk");
      say(T[k]);
    }
  }
  function closeRing(now) {
    if (!ring) return; const r = ring; ring = null;
    if (now || reduce) r.remove(); else { r.classList.add("closing"); setTimeout(() => r.remove(), 150); }
  }
  function tapPick(e) {
    const p = e.target.closest(".sl");
    if (!p) { closeRing(); return; }
    const i = +p.dataset.i; setHot(i);
    if (!second && R1[i][0] === "more") { swapSecond(); return; }
    const b = p.getBoundingClientRect(); fire(b.left + b.width / 2, b.top + b.height / 2);
  }
  function quickMenu(x, y) {
    $$(".ctx", zone).forEach(c => c.remove());
    const zr = zone.getBoundingClientRect();
    const m = frag('<div class="ctx"><div>The usual menu</div><div>Cut</div><div>Copy</div><div>Paste</div><div>Select all</div></div>');
    m.style.left = clamp(x - zr.left, 0, zr.width - 205) + "px"; m.style.top = clamp(y - zr.top, 0, zr.height - 160) + "px";
    zone.appendChild(m); setTimeout(() => m.remove(), 1800);
  }
  zone.addEventListener("contextmenu", e => e.preventDefault());
  zone.addEventListener("pointerdown", e => {
    if (tapMode && ring) return;
    if (e.target.closest(".tap-alt")) return;
    const touch = e.pointerType !== "mouse";
    if (!touch && e.button !== 2) return;
    e.preventDefault();
    downAt = Date.now(); sx = e.clientX; sy = e.clientY;
    clearTimeout(holdT);
    holdT = setTimeout(() => { open(sx, sy); }, touch ? 380 : 170);
    const mv = ev => { if (!ring && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 12) { if (touch) { clearTimeout(holdT); } else { clearTimeout(holdT); open(sx, sy); } } track(ev.clientX, ev.clientY); };
    const up = ev => {
      document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
      clearTimeout(holdT);
      if (!ring) { if (!touch && Date.now() - downAt < 200) quickMenu(ev.clientX, ev.clientY); return; }
      track(ev.clientX, ev.clientY); fire(ev.clientX, ev.clientY);
    };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  });
  $("[data-open-ring]", sec).addEventListener("click", e => { e.stopPropagation(); const zr = zone.getBoundingClientRect(); open(zr.left + zr.width / 2, zr.top + zr.height / 2, true); $("[data-open-ring]", sec).blur(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ring) closeRing(); });
  onLeave.ring = () => closeRing(true);
};

/* 9. Sound, brightness, music */
const dimmer = frag('<div aria-hidden="true" style="position:fixed;inset:0;z-index:19;background:#05040f;opacity:0;pointer-events:none;transition:opacity .25s"></div>');
document.body.appendChild(dimmer);
let bright = 100;
DEMO.controls = function (sec) {
  const slot = $("[data-pop=controls]", sec);
  slot.innerHTML = '<div class="pop">' + cell("Sound", volHTML()) + cell("Brightness", briHTML()) + cell("Now playing", musicHTML(), "wide") + "</div>";
  soundBlock(slot); musicBlock(slot);
  makeSlider($(".bri", slot), 100, v => { bright = v; dimmer.style.opacity = ((100 - v) / 100 * .72).toFixed(3); });
};
onEnter.controls = () => { dimmer.style.opacity = ((100 - bright) / 100 * .72).toFixed(3); };
onLeave.controls = () => { dimmer.style.opacity = 0; };

/* 10. Phone */
DEMO.phone = function (sec) {
  const slot = $("[data-pop=phone]", sec), toast = $(".toast", sec), photo = $(".ph-photo", sec), sendPc = $("[data-send-pc]", sec), got = $(".ph-got", sec);
  slot.innerHTML = '<div class="pop">' + cell("Pairo", '<div class="pairo-list"></div>') + cell("Copied text", '<div class="clips"></div>') + "</div>";
  const recv = clipList($(".pairo-list", slot), [{ t: "Parking: level 3, row F" }], { max: 3, onPick: () => {} });
  let tt = 0;
  function pop(title, body) { toast.innerHTML = "<b>" + title + "</b>" + body; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("on"), 2600); }
  sendPc.innerHTML = ico("phone") + "Send To PC";
  sendPc.onclick = () => {
    sendPc.disabled = true; photo.classList.add("gone");
    setTimeout(() => { recv.add("Photo from your iPhone · sunset.heic"); pop("Pairo", '<span class="thumb-sm"></span>A photo from your phone. Click to open.'); }, reduce ? 0 : 450);
    setTimeout(() => { photo.classList.remove("gone"); sendPc.disabled = false; }, 2400);
  };
  clipList($(".clips", slot), [{ t: "Pick up the bike after 6" }, { t: "https://example.com/q4-launch" }], {
    max: 2, phone: true,
    onPick: () => {},
    onPhone: c => { got.prepend(frag("<div>" + esc(c.t) + "<small>From your PC, just now</small></div>")); while (got.children.length > 3) got.lastElementChild.remove(); }
  });
};

/* 11. Taskbar */
DEMO.taskbar = function (sec) {
  const tb = $(".tb", sec), list = $(".tb-list", sec), wrap = $(".tb-wrap", sec);
  const APPS = ["start", "folder", "edge", "notepad", "terminal", "paint", "settings"];
  const DUSK = [["tray", "apps", "App tray"], ["pins", "pin", "Pinned clips"], ["pairo", "phone", "Pairo"]];
  const CLIPS = ["Meeting moved to…", "example.com/q4…"];
  let where = "corner", openK = null, t = 0;
  const appEl = k => '<span class="tbi' + (/edge|paint|settings/.test(k) ? " opt" : "") + '" data-key="a-' + k + '">' + APP[k] + "</span>";
  const duskEl = d => '<button type="button" class="tbd" data-key="d-' + d[0] + '" data-list="' + d[0] + '" aria-label="' + d[2] + '">' + ico(d[1]) + "</button>";
  const clipEl = (c, i) => '<button type="button" class="tbc" data-key="c-' + i + '">' + esc(c) + "</button>";
  function layout() {
    const d = DUSK.map(duskEl).join(""), c = CLIPS.map(clipEl).join(""), a = APPS.map(appEl).join("");
    const time = '<span class="tb-time" data-key="time">18:55<br>22/12/2026</span>';
    if (where === "corner") return d + c + '<span class="grow"></span>' + a + '<span class="grow"></span>' + time;
    if (where === "next") return '<span class="grow"></span>' + a + d + c + '<span class="grow"></span>' + time;
    return '<span class="grow"></span>' + appEl("start") + appEl("folder") + duskEl(DUSK[0]) + appEl("edge") + appEl("notepad") + duskEl(DUSK[1]) + appEl("terminal") + duskEl(DUSK[2]) + appEl("paint") + appEl("settings") + '<span class="grow"></span>' + c + time;
  }
  function render() {
    const before = {}; $$("[data-key]", tb).forEach(e => before[e.dataset.key] = e.getBoundingClientRect());
    tb.innerHTML = layout();
    if (reduce) return;
    $$("[data-key]", tb).forEach(e => {
      const b = before[e.dataset.key]; if (!b) return; const a = e.getBoundingClientRect();
      const dx = b.left - a.left; if (!dx) return;
      e.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }
  const LISTS = {
    tray: () => '<div class="apps">' + ["calc", "notepad", "paint", "terminal", "clock", "folder", "sticky", "settings"].map(k => '<button type="button" class="app" aria-label="' + k + '">' + APP[k] + "</button>").join("") + "</div>",
    pins: () => '<div class="pop">' + ["Order no. 4471-B", "Studio address, 3rd floor", "#6B86F5"].map(s => '<div class="pill pinned"><span class="t">' + s + "</span></div>").join("") + "</div>",
    pairo: () => '<div class="pop">' + ["Photo from your iPhone", "Parking: level 3, row F", "boarding-pass.pdf"].map(s => '<div class="pill"><svg class="ico" style="color:#FF9A84"><use href="#i-phone"/></svg><span class="t">' + s + "</span></div>").join("") + "</div>"
  };
  function showList(btn) {
    const k = btn.dataset.list; clearTimeout(t);
    $$(".tbd", tb).forEach(b => b.classList.toggle("open", b === btn));
    if (openK !== k) { list.innerHTML = LISTS[k](); openK = k; }
    const wr = wrap.getBoundingClientRect(), br = btn.getBoundingClientRect();
    list.style.left = clamp(br.left - wr.left + br.width / 2 - list.offsetWidth / 2, 0, wr.width - list.offsetWidth) + "px";
    list.classList.add("on");
  }
  function hideSoon() { clearTimeout(t); t = setTimeout(() => { list.classList.remove("on"); $$(".tbd", tb).forEach(b => b.classList.remove("open")); openK = null; }, 260); }
  tb.addEventListener("pointerover", e => { const b = e.target.closest(".tbd"); if (b && e.pointerType === "mouse") showList(b); });
  tb.addEventListener("pointerout", e => { if (e.target.closest(".tbd")) hideSoon(); });
  tb.addEventListener("click", e => {
    const b = e.target.closest(".tbd"); if (b) { if (openK === b.dataset.list && list.classList.contains("on") && e.pointerType !== "mouse") hideSoon(); else showList(b); return; }
    const c = e.target.closest(".tbc"); if (c) { const wr = wrap.getBoundingClientRect(), cr = c.getBoundingClientRect(); chipAt(wrap, cr.left - wr.left + cr.width / 2, cr.top - wr.top, "Pasted"); }
  });
  tb.addEventListener("focusin", e => { const b = e.target.closest(".tbd"); if (b) showList(b); });
  tb.addEventListener("focusout", hideSoon);
  list.addEventListener("pointerenter", () => clearTimeout(t));
  list.addEventListener("pointerleave", hideSoon);
  $$("[data-where]", sec).forEach(b => b.onclick = () => {
    where = b.dataset.where; $$("[data-where]", sec).forEach(x => x.setAttribute("aria-pressed", x === b));
    list.classList.remove("on"); openK = null; render();
  });
  render();
  function hideSoonLater() { clearTimeout(t); t = setTimeout(() => { if (!list.matches(":hover") && !tb.matches(":hover")) hideSoon(); }, 2600); }
  onEnter.taskbar = () => setTimeout(() => { const b = $('.tbd[data-list="tray"]', tb); if (b && !list.classList.contains("on")) { showList(b); hideSoonLater(); } }, 500);
  onEnter.taskbar();
};

/* 12. Make it yours */
DEMO.yours = function (sec) {
  const slot = $("[data-pop=yours]", sec);
  const BLOCKS = {
    text: cell("Text", '<div class="pill"><span class="t">Meeting moved to Thursday</span></div><div class="pill"><span class="t">See you at 8, usual place</span></div>'),
    files: cell("Files &amp; images", '<div class="thumbs">' + THUMBS.slice(0, 3).map(t => '<span class="thumb ' + t[0] + '"></span>').join("") + "</div>"),
    apps: cell("Apps", appsRow(["calc", "notepad", "paint", "terminal"])),
    sound: cell("Sound", '<div class="slider" style="--v:60%"><div class="fill" style="width:62%"></div>' + ico("speaker") + "</div>"),
    emoji: cell("Emoji", '<div class="emo-grid">' + EMOJI.slice(0, 6).map(e => '<span class="emo">' + e[0] + "</span>").join("") + "</div>"),
    music: cell("Now playing", '<div class="music" style="grid-template-columns:52px 1fr"><div class="cover th-aurora" style="width:52px;height:52px;border-radius:10px"></div><div class="m-t"><b>Night Drive</b><span>The Paper Moons</span></div></div>')
  };
  const ORDER = ["text", "files", "apps", "sound", "emoji", "music"];
  slot.innerHTML = '<div class="pop"></div><div class="edit-bar"><button type="button" data-e="labels" aria-pressed="false">Hide labels</button><button type="button" data-e="reset">Reset</button><button type="button" class="done" data-e="done">Done</button></div>';
  const pop = $(".pop", slot);
  function fill(order) {
    pop.innerHTML = order.map(k => BLOCKS[k].replace('class="cell ', 'class="cell" tabindex="0" role="button" aria-label="' + k + ' block, press Enter to pick up" data-b="' + k + '" data-x="')).join("");
  }
  fill(ORDER);
  let editing = true, picked = null;
  function flip(fn) {
    const before = new Map(); $$(".cell", pop).forEach(c => before.set(c.dataset.b, c.getBoundingClientRect()));
    fn();
    if (reduce) return;
    $$(".cell", pop).forEach(c => { const b = before.get(c.dataset.b), a = c.getBoundingClientRect(); if (!b) return; const dx = b.left - a.left, dy = b.top - a.top; if (dx || dy) c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }); });
  }
  function swap(a, b) {
    if (a === b) return;
    flip(() => { const ph = document.createElement("i"); a.before(ph); b.before(a); ph.replaceWith(b); });
  }
  pop.addEventListener("pointerdown", e => {
    const c = e.target.closest(".cell"); if (!c || !editing || e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, r = c.getBoundingClientRect(); let ghost = null, tgt = null;
    const mv = ev => {
      if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
        ghost = c.cloneNode(true); ghost.className = "cell drag-ghost " + (pop.classList.contains("light") ? "" : ""); ghost.style.width = r.width + "px";
        const wrapG = document.createElement("div"); wrapG.className = pop.className; wrapG.style.cssText = "position:fixed;z-index:60;pointer-events:none;left:0;top:0;display:block"; wrapG.appendChild(ghost); document.body.appendChild(wrapG); ghost = wrapG;
        c.classList.add("lift");
      }
      if (ghost) {
        ghost.style.transform = "translate(" + (ev.clientX - sx + r.left) + "px," + (ev.clientY - sy + r.top) + "px)";
        const under = document.elementFromPoint(ev.clientX, ev.clientY), t2 = under && under.closest(".play-yours .cell");
        if (tgt && tgt !== t2) tgt.classList.remove("target");
        tgt = t2 && t2 !== c ? t2 : null; if (tgt) tgt.classList.add("target");
      }
    };
    const up = () => {
      document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
      if (ghost) { ghost.remove(); c.classList.remove("lift"); if (tgt) { tgt.classList.remove("target"); swap(c, tgt); } }
    };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  });
  // keyboard and tap: pick one, then the other
  pop.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const c = e.target.closest(".cell"); if (!c || !editing) return; e.preventDefault();
    if (!picked) { picked = c; c.classList.add("target"); }
    else { picked.classList.remove("target"); const p = picked; picked = null; swap(p, c); c.focus(); }
  });
  $$("[data-e]", slot).forEach(b => b.onclick = () => {
    const k = b.dataset.e;
    if (k === "labels") { const on = pop.classList.toggle("nolabels"); b.setAttribute("aria-pressed", on); b.textContent = on ? "Show labels" : "Hide labels"; }
    else if (k === "reset") flip(() => { const cells = {}; $$(".cell", pop).forEach(c => cells[c.dataset.b] = c); ORDER.forEach(o => pop.appendChild(cells[o])); });
    else { editing = !editing; b.textContent = editing ? "Done" : "Edit"; $$(".blk", pop).forEach(x => x.style.animation = editing ? "" : "none"); $$(".play-yours .cell", sec).forEach(x => x.style.cursor = editing ? "" : "default"); }
  });
  $$("[data-look]", sec).forEach(b => b.onclick = () => {
    $$("[data-look]", sec).forEach(x => x.setAttribute("aria-pressed", x === b));
    pop.classList.toggle("light", b.dataset.look === "light");
  });
};

/* 13. Private */
DEMO.private = function (sec) {
  const sum = $(".flow-sum", sec);
  function upd() {
    const tr = $('[data-flow="tr"]', sec).checked, pa = $('[data-flow="pa"]', sec).checked;
    $('[data-lane="tr"]', sec).classList.toggle("off", !tr); $('[data-lane="pa"]', sec).classList.toggle("off", !pa);
    sum.textContent = tr && pa ? "Two arrows. That's the whole list." : tr || pa ? "One arrow left. Turn it off too, if you like." : "Nothing leaves your PC.";
  }
  $$("[data-flow]", sec).forEach(i => i.onchange = upd); upd();
};

/* 14. Get */
onLeave.get = () => { const v = $("#trailer video"); if (v && !v.paused) v.pause(); };
DEMO.get = function (sec) {
  if (QUOTES.length) {
    const g = $("#quote-grid");
    QUOTES.forEach(q => { const t = document.createElement("div"); t.className = "quote"; const sp = document.createElement("span"); sp.textContent = "\u201C" + q.text + "\u201D"; const b = document.createElement("b"); b.textContent = "\u2014 " + q.name; t.appendChild(sp); t.appendChild(b); g.appendChild(t); });
    $("#quotes").hidden = false;
  }
};

/* ---------------- the tip sheet ---------------- */
(function () {
  const dlg = $("#tip"), receipt = $(".receipt", dlg), frameBox = $(".receipt-frame", dlg), reveal = $("[data-reveal]", dlg);
  let opener = null, frame = null;
  $$("[data-support]").forEach(a => a.href = TIP_URL);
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
  window.__duskTip = { open: open, close: close };
})();

/* touch screens get touch wording in the "try" notes */
if (matchMedia("(hover: none)").matches) $$(".try[data-touch]").forEach(t => { t.textContent = t.dataset.touch; });

/* ---------------- start ---------------- */
// screen readers and the no-JS layout get every section; here only one is on stage
go(idxFromHash(), { instant: true, keep: !location.hash });
if (location.hash === "#trailer") setTimeout(() => { const v = $("#trailer video"); if (v) v.focus(); }, 300);
})();
