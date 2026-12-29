// Mias Weg nach Lausanne: app logic. Data stays on this device (localStorage).
(() => {
const P = window.PLAN || { weeks: [], phases: {}, race: {} };
const KEY = 'mia-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => dstr(new Date());
const shift = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const between = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const fmtD = s => { const d = parseD(s); return WD[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const fmtS = s => { const d = parseD(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const fmtT = s => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const KIND = { e: 'Locker', q: 'Zügig', l: 'Langer Lauf', x: 'Locker', race: 'Renntag' };
const SEG = { walk: 'Gehen', run: 'Laufen', fast: 'Zügig', yoga: 'Dehnen' };
const YART = window.YART || {};
// ---------- Mia's own settings: level, runs per week, length of the easy runs ----------
// Defaults fit Mia: she already runs about 30–34 min almost every day.
const CFG_DEF = { level: 'fit', per: 6, dur: 32 };
const ADV_LONG = [40, 40, 45, 40, 45, 50, 50, 45, 55, 55, 60, 50]; // long runs in the base phase for runners who manage 30 min
function contSeg(min, strides) {
  const seg = [['walk', 180, 'Zügig gehen zum Aufwärmen'], ['run', min * 60, 'Locker laufen']];
  for (let i = 0; i < strides; i++) seg.push(['fast', 20, 'Steigerung ' + (i + 1) + ' von ' + strides + ': schneller werden'], ['walk', 60, 'Gehen, durchatmen']);
  seg.push(['walk', 120, 'Gehen zum Auslaufen']);
  return seg;
}
const total = seg => Math.round(seg.reduce((a, x) => a + x[1], 0) / 60);
function easy(r, min) {
  const st = r.seg.filter(x => x[0] === 'fast').length, seg = contSeg(min, st);
  return Object.assign({}, r, { title: min + ' min locker' + (st ? ' + Steigerungen' : ''), detail: 'Am Stück, so langsam, dass du noch reden kannst.' + (st ? ' Am Schluss ' + st + ' kurze Steigerungen von 20 s.' : ''), seg, min: total(seg) });
}
// All runs of a week with the settings applied, plus up to four extra easy runs (ids -4 to -7).
function runsAll(w) {
  const c = state.cfg, last = w.n === P.weeks.length, out = [];
  for (const r of w.runs) {
    let x = r;
    if (!last && r.k === 'e') {
      if (c.dur) x = easy(r, c.dur);
      else if (c.level === 'fit' && w.phase === 'grund') x = easy(r, Math.max(30, r.min - 5));
    }
    if (!last && r.k === 'l' && c.level === 'fit' && w.phase === 'grund') {
      const m = ADV_LONG[w.n - 1] || 40, seg = contSeg(m, 0);
      x = Object.assign({}, r, { title: m + ' min locker', detail: 'Der längste Lauf der Woche, ganz ruhig. Gehpausen sind erlaubt.', seg, min: total(seg) });
    }
    out.push(x);
  }
  const d = c.dur || 30;
  for (let k = 4; k <= 7; k++) { const seg = contSeg(d, 0); out.push({ id: 'w' + w.n + '-' + k, k: 'x', title: d + ' min locker', detail: 'Zusätzlicher lockerer Lauf. Ganz ruhig, nur so lange es sich gut anfühlt.', seg, min: total(seg) }); }
  return out;
}
// The runs shown for a week: the long run last, extra easy runs before it.
function runsOf(w) {
  const all = runsAll(w), base = all.slice(0, 3), per = state.cfg.per;
  if (w.n === P.weeks.length) return base;
  const long = base.find(r => r.k === 'l'), rest = base.filter(r => r !== long);
  if (per <= 2) return [rest[0], long];
  return [...rest, ...all.slice(3, 3 + per - 3), long];
}
function groupRuns(list) {
  const out = [];
  for (const r of list) {
    const key = (r.k === 'x' ? 'e' : r.k) + '|' + r.title, g = out.find(x => x.key === key);
    if (g) g.runs.push(r); else out.push({ key, k: r.k === 'x' ? 'e' : r.k, title: r.title, runs: [r] });
  }
  const long = out.filter(g => g.k === 'l' || g.k === 'race');
  return [...out.filter(g => !long.includes(g)), ...long];
}
let ALLRUNS = {};
function rebuild() { ALLRUNS = {}; P.weeks.forEach(w => runsAll(w).forEach(r => { ALLRUNS[r.id] = r; })); }
const validId = id => { const m = /^w(\d{1,2})-([1-7])$/.exec(id); return !!m && +m[1] >= 1 && +m[1] <= P.weeks.length; };

// Stretching and yoga after the run: about 8 minutes.
const YOGA = [
  ['yoga', 30, 'Wade links', 'Hände an die Wand, linkes Bein gestreckt nach hinten, Ferse in den Boden.', 'calf', 1],
  ['yoga', 30, 'Wade rechts', 'Seite wechseln: rechtes Bein nach hinten, Ferse unten.', 'calf', 0],
  ['yoga', 30, 'Oberschenkel vorne links', 'Stehend die linke Ferse zum Po ziehen, Knie zeigt nach unten.', 'quad', 1],
  ['yoga', 30, 'Oberschenkel vorne rechts', 'Seite wechseln, ruhig atmen.', 'quad', 0],
  ['yoga', 40, 'Tiefer Ausfallschritt links', 'Linker Fuss vorne, rechtes Knie am Boden, Hüfte sanft nach vorne schieben.', 'lunge', 1],
  ['yoga', 40, 'Tiefer Ausfallschritt rechts', 'Seite wechseln: rechter Fuss vorne.', 'lunge', 0],
  ['yoga', 45, 'Herabschauender Hund', 'Hände und Füsse am Boden, Po nach oben, Fersen abwechselnd Richtung Boden.', 'dog', 0],
  ['yoga', 45, 'Taube links', 'Linkes Bein angewinkelt vor dir, rechtes nach hinten gestreckt. Oberkörper sinken lassen.', 'pigeon', 1],
  ['yoga', 45, 'Taube rechts', 'Seite wechseln: rechtes Bein vorne.', 'pigeon', 0],
  ['yoga', 40, 'Liegende Drehung links', 'Auf dem Rücken, beide Knie nach links, Blick nach rechts.', 'twist', 1],
  ['yoga', 40, 'Liegende Drehung rechts', 'Knie nach rechts, Blick nach links.', 'twist', 0],
  ['yoga', 60, 'Kind', 'Knie am Boden, Po auf die Fersen, Arme lang nach vorne. Einfach atmen.', 'child', 0]
];

let state = { done: {}, yoga: [], voice: true, sound: true, intro: false, cfg: Object.assign({}, CFG_DEF), view: 'heute' };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s && typeof s === 'object') {
    for (const [id, d] of Object.entries(s.done || {})) if (validId(id) && isDate(d)) state.done[id] = d;
    const c = s.cfg || {};
    if (c.level === 'start' || c.level === 'fit') state.cfg.level = c.level;
    if (Number.isInteger(c.per) && c.per >= 2 && c.per <= 7) state.cfg.per = c.per;
    if (Number.isInteger(c.dur) && (c.dur === 0 || (c.dur >= 15 && c.dur <= 75))) state.cfg.dur = c.dur;
    if (Array.isArray(s.yoga)) state.yoga = s.yoga.filter(isDate).slice(-400);
    if (typeof s.voice === 'boolean') state.voice = s.voice;
    if (typeof s.sound === 'boolean') state.sound = s.sound;
    state.intro = s.intro === true;
    state.updated = typeof s.updated === 'number' ? s.updated : 0;
  }
} catch (e) {}
// save(true) marks a change of the training data (synced); save(false) only device settings.
const save = (data = true) => {
  if (data) state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ done: state.done, yoga: state.yoga, voice: state.voice, sound: state.sound, intro: state.intro, cfg: state.cfg, updated: state.updated })); } catch (e) {}
  if (data) ghSoon();
};

rebuild();
const first = P.weeks.length ? P.weeks[0].mon : today();
const weekNo = d => Math.min(Math.max(Math.floor(between(first, d) / 7) + 1, 1), P.weeks.length);
const curWeek = () => P.weeks[weekNo(today()) - 1];
const nextRun = w => runsOf(w).find(r => !state.done[r.id]) || null;
// ---------- achievements ----------
const runOk = id => !!state.done[id];
const weekDone = w => runsAll(w).filter(r => runOk(r.id)).length;
// Weeks in a row with at least 2 runs, up to this week (this week counts once it has 2).
function streak(cur) {
  let n = 0, k = cur;
  if (weekDone(P.weeks[k - 1]) < 2) k--;
  for (; k >= 1 && weekDone(P.weeks[k - 1]) >= 2; k--) n++;
  return n;
}
const doneRuns = () => Object.keys(state.done).map(id => ALLRUNS[id]).filter(Boolean);
const longest = () => Math.max(0, ...doneRuns().map(r => r.km || 0));
const contMin = () => Math.max(0, ...doneRuns().map(r => Math.max(0, ...r.seg.filter(x => x[0] === 'run').map(x => x[1] / 60))));
function maxStreak() { let best = 0, n = 0; for (const w of P.weeks) { n = weekDone(w) >= 2 ? n + 1 : 0; best = Math.max(best, n); } return best; }
const BADGES = [
  ['first', 'Erster Lauf', 'Der Anfang ist gemacht.', () => Object.keys(state.done).length > 0],
  ['week', 'Erste ganze Woche', 'Alle Läufe einer Woche.', () => P.weeks.some(w => weekDone(w) >= runsOf(w).length)],
  ['c20', '20 min am Stück', 'Ohne Gehpause gelaufen.', () => contMin() >= 20],
  ['s4', '4 Wochen Serie', '4 Wochen hintereinander mind. 2 Läufe.', () => maxStreak() >= 4],
  ['k5', '5 km', 'Der erste lange Lauf in km.', () => longest() >= 5],
  ['y10', '10× gedehnt', 'Zehnmal Dehnen & Yoga.', () => state.yoga.length >= 10],
  ['k10', '10 km', 'Zum ersten Mal 10 km.', () => longest() >= 10],
  ['half', 'Halbzeit', 'Woche 21 erreicht.', () => P.weeks.slice(20).some(w => weekDone(w) > 0)],
  ['k15', '15 km', 'Die Ausdauer ist da.', () => longest() >= 15],
  ['k18', '18 km', 'Der längste Trainingslauf.', () => longest() >= 18],
  ['race', 'Im Ziel', 'Halbmarathon Lausanne.', () => doneRuns().some(r => r.k === 'race')]
];
const earned = () => BADGES.filter(b => b[3]()).map(b => b[0]);
function badgeGrid() {
  const got = earned();
  return '<div class="badges">' + BADGES.map(b => { const ok = got.includes(b[0]); return '<div class="badge' + (ok ? ' ok' : '') + '"><span class="medal" aria-hidden="true">' + (ok ? '✓' : '') + '</span><b>' + esc(b[1]) + '</b><span>' + esc(b[2]) + '</span>' + (ok ? '' : '<span class="sr"> (noch offen)</span>') + '</div>'; }).join('') + '</div>';
}

let picked = null; // the run chosen on «Heute», else the next open one

// ---------- Heute ----------
function renderToday() {
  const el = document.getElementById('v-heute'), w = curWeek();
  if (!el || !w) return;
  const ph = P.phases[w.phase] || ['', ''], d = today(), left = between(d, P.race.date);
  const wr = runsOf(w), done = wr.filter(r => state.done[r.id]).length;
  if (picked && !wr.some(r => r.id === picked)) picked = null;
  const r = (picked && ALLRUNS[picked]) || nextRun(w);
  const prev = w.n > 1 ? P.weeks[w.n - 2] : null, prevDone = prev ? weekDone(prev) : 3;
  let h = '<div class="wkhead"><div><span class="eyebrow">Woche ' + w.n + ' von ' + P.weeks.length + ' · ' + esc(ph[0]) + '</span>' +
    '<span class="dates">' + esc(fmtS(w.mon) + ' – ' + fmtS(shift(w.mon, 6))) + (w.easy ? ' · <b>leichte Woche</b>' : '') + '</span></div>' +
    '<div class="cd"><b>' + Math.max(left, 0) + '</b><span>Tage bis<br>Lausanne</span></div></div>';
  if (d < first) h += '<p class="soft">Der Plan startet am ' + esc(fmtD(first)) + ' Du kannst Woche 1 aber schon ausprobieren.</p>';
  else if (prev && prevDone < 2 && done === 0) h += '<p class="soft">Letzte Woche war wenig Zeit? Kein Problem. Mach einfach hier weiter. Fühlt es sich zu streng an, lauf die Läufe etwas kürzer.</p>';
  // Same runs are shown once with a count ("32 min locker · 2 von 5"), the long run on its own line.
  h += '<div class="runs" role="group" aria-label="Läufe dieser Woche">' + groupRuns(wr).map(g => {
    const n = g.runs.length, d = g.runs.filter(x => state.done[x.id]).length, all = d === n;
    const next = g.runs.find(x => !state.done[x.id]) || g.runs[0], on = !!r && g.runs.some(x => x.id === r.id);
    const right = n > 1 ? d + ' von ' + n : g.k === 'l' ? 'Langer Lauf' : g.k === 'q' ? 'Zügig' : (all ? 'erledigt' : '');
    return '<button class="rchip' + (all ? ' ok' : '') + (on ? ' on' : '') + '" data-pick="' + next.id + '" aria-pressed="' + on + '"><span class="tick" aria-hidden="true">' + (all ? '✓' : '') + '</span>' +
      '<span class="rt">' + (n > 1 ? n + ' × ' : '') + esc(g.title) + '</span><span class="rk">' + esc(right) + '</span>' + (all ? '<span class="sr">, erledigt</span>' : '') + '</button>';
  }).join('') + '</div>';
  if (!r) {
    h += '<div class="card big done"><span class="eyebrow">Diese Woche</span><h2>Diese Woche ist erledigt</h2><p>Alle ' + wr.length + ' Läufe erledigt. Nächste Woche geht es weiter' + (w.n < P.weeks.length ? ' mit Woche ' + (w.n + 1) : '') + '.</p>' +
      '<button class="go alt" data-yoga>Dehnen · 8 min</button></div>';
  } else {
    const ok = state.done[r.id];
    h += '<div class="card big k-' + r.k + '"><span class="eyebrow">' + esc(KIND[r.k]) + '</span>' +
      '<h2>' + esc(r.title) + '</h2><p>' + esc(r.detail) + '</p><p class="meta">' + (r.km ? 'ca. ' : '') + r.min + ' min mit Aufwärmen</p>' +
      (ok ? '<p class="okline">✓ Erledigt am ' + esc(fmtD(ok)) + '</p><button class="lnk" data-undo="' + r.id + '">Doch nicht erledigt</button>'
        : '<button class="go" data-run="' + r.id + '">Lauf starten</button><button class="lnk" data-mark="' + r.id + '">Schon gelaufen, nur abhaken</button>') + '</div>';
  }
  const st = streak(w.n), nb = earned().length;
  h += '<button class="pills" data-goto="plan"><span><b>' + st + '</b> ' + (st === 1 ? 'Woche' : 'Wochen') + ' am Stück dran</span><span><b>' + nb + '</b> von ' + BADGES.length + ' Abzeichen</span></button>';
  h += '<button class="card yoga" data-yoga><span class="eyebrow">Nach dem Lauf</span><b>Dehnen &amp; Yoga · 8 min</b><span>12 Übungen mit Ansage, auch an Tagen ohne Lauf gut.</span></button>' +
    '<p class="soft small">Wenig Zeit diese Woche? Dann zuerst den langen Lauf. <button class="inl" data-goto="plan" data-top="1">Plan anpassen</button></p>';
  el.innerHTML = h;
}

// ---------- Plan ----------
function renderPlan() {
  const el = document.getElementById('v-plan');
  if (!el) return;
  const cur = weekNo(today());
  const groups = [];
  P.weeks.forEach(w => { if (!groups.length || groups[groups.length - 1].id !== w.phase) groups.push({ id: w.phase, weeks: [] }); groups[groups.length - 1].weeks.push(w); });
  const total = P.weeks.reduce((a, w) => a + Math.min(weekDone(w), runsOf(w).length), 0), all = P.weeks.reduce((a, w) => a + runsOf(w).length, 0);
  el.innerHTML = cfgCard() + '<div class="card"><span class="eyebrow">Dein Weg</span><div class="bar"><div style="width:' + (total / all * 100).toFixed(1) + '%"></div></div><p class="meta">' + total + ' von ' + all + ' Läufen erledigt · ' + state.yoga.length + '× gedehnt</p></div>' +
    fixCard() + '<h2 class="hh" id="erfolge">Abzeichen</h2>' + badgeGrid() + '<h2 class="hh">Alle Wochen</h2>' +
    groups.map(g => {
      const ph = P.phases[g.id] || ['', ''], open = g.weeks.some(w => w.n === cur);
      return '<details class="phase"' + (open ? ' open' : '') + '><summary><b>' + esc(ph[0]) + '</b><span>' + esc(fmtS(g.weeks[0].mon) + ' – ' + fmtS(shift(g.weeks[g.weeks.length - 1].mon, 6))) + '</span></summary><p class="soft">' + esc(ph[1]) + '</p>' +
        g.weeks.map(w => '<div class="wrow' + (w.n === cur ? ' now' : '') + '"><div class="wn"><b>W' + w.n + '</b><span>' + esc(fmtS(w.mon)) + '</span>' + (w.easy ? '<i>leicht</i>' : '') + '</div><ul>' +
          groupRuns(runsOf(w)).map(g => { const n = g.runs.length, d = g.runs.filter(x => state.done[x.id]).length, all = d === n;
            return '<li class="' + (all ? 'ok' : '') + '"><span aria-hidden="true">' + (all ? '✓' : '○') + '</span>' + (n > 1 ? n + ' × ' : '') + esc(g.title) + (n > 1 && d && !all ? ' <i>(' + d + ' erledigt)</i>' : '') + (all ? '<span class="sr"> (erledigt)</span>' : '') + '</li>'; }).join('') + '</ul></div>').join('') + '</details>';
    }).join('');
}
function cfgCard() {
  const c = state.cfg;
  const seg = (key, vals) => '<div class="segc" role="radiogroup" aria-label="' + (key === 'per' ? 'Läufe pro Woche' : 'Mein Stand') + '">' + vals.map(([v, l]) => '<button role="radio" data-cfg="' + key + '" data-v="' + v + '" aria-checked="' + (String(c[key]) === String(v)) + '">' + esc(l) + '</button>').join('') + '</div>';
  const hint = c.per === 7 ? 'Tipp: Ein Ruhetag pro Woche hilft dem Körper, stärker zu werden. Mach an dem Tag lieber Dehnen & Yoga.'
    : c.per >= 4 ? 'Die zusätzlichen Läufe sind locker. Am wichtigsten bleibt der lange Lauf.'
    : c.per === 2 ? 'Mit 2 Läufen: ein lockerer und der lange Lauf.' : 'So wie im Plan: 2 lockere Läufe und der lange Lauf.';
  return '<div class="card cfg" id="meinplan"><span class="eyebrow">Mein Plan</span><h2>So läufst du</h2>' +
    '<div class="lab3">Mein Stand</div>' + seg('level', [['start', 'Einstieg mit Gehpausen'], ['fit', 'Ich laufe schon 30 min']]) +
    '<div class="lab3">Läufe pro Woche</div>' + seg('per', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']]) +
    '<div class="lab3">Lockere Läufe</div><div class="durrow"><button class="pm" data-dur="-1" aria-label="1 Minute kürzer"' + (c.dur ? '' : ' disabled') + '>−</button>' +
    '<div class="durval" aria-live="polite"><b>' + (c.dur ? c.dur + ' min' : 'wie im Plan') + '</b></div><button class="pm" data-dur="1" aria-label="1 Minute länger">+</button></div>' +
    '<button class="inl" data-dur="plan">' + (c.dur ? 'Dauer wie im Plan' : 'Eigene Dauer: 32 min') + '</button>' +
    '<p class="soft" style="margin:4px 0 0">' + esc(hint) + ' Änderungen gelten sofort, erledigte Läufe bleiben abgehakt.</p></div>';
}
function setCfg(fn) { fn(state.cfg); rebuild(); picked = null; save(); renderAll(); }
function renderSettings() {
  const v = document.getElementById('voice'), s = document.getElementById('sound');
  if (v) v.checked = state.voice;
  if (s) s.checked = state.sound;
}
function renderAll() { renderToday(); renderPlan(); renderSettings(); renderGh(); }

// ---------- tabs ----------
const VIEWS = ['heute', 'plan', 'tipps'];
function show(v, focus) {
  if (!VIEWS.includes(v)) v = 'heute';
  state.view = v;
  VIEWS.forEach(id => {
    document.getElementById('v-' + id).hidden = id !== v;
    const t = document.getElementById('t-' + id); t.setAttribute('aria-selected', id === v); t.tabIndex = id === v ? 0 : -1;
    if (focus && id === v) t.focus();
  });
  if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
}
document.querySelector('[role=tablist]').addEventListener('keydown', e => {
  const n = VIEWS.indexOf(state.view), to = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: VIEWS.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); show(VIEWS[(to + VIEWS.length) % VIEWS.length], true);
});

// ---------- sound, voice, vibration ----------
// On iPhone, Web Audio is muted in silent mode; an <audio> element with a short WAV is not, and
// navigator.audioSession (Safari 17+) can ask for "playback". Beeps therefore use <audio>.
const VERSION = 'mia-v11';
function wavBeep(freq, ms) {
  const rate = 22050, n = Math.round(rate * ms / 1000), buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const env = Math.min(1, i / 200, (n - i) / 400); d.setInt16(44 + i * 2, Math.sin(2 * Math.PI * freq * i / rate) * 0.6 * env * 32767, true); }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
const SND = {};
let unlocked = false;
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (unlocked) return;
  unlocked = true;
  try {
    for (const f of [660, 880, 990]) { const a = new Audio(wavBeep(f, 220)); a.preload = 'auto'; SND[f] = a; }
    const a = SND[880]; a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }, () => { a.muted = false; });
  } catch (e) {}
}
addEventListener('pointerdown', unlock, { capture: true });
function beep(times, freq) {
  try { if (navigator.vibrate) navigator.vibrate(times > 1 ? [250, 120, 250] : 250); } catch (e) {}
  if (!state.sound) return;
  const a = SND[freq] || SND[880];
  if (!a) return;
  for (let n = 0; n < times; n++) setTimeout(() => { try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {} }, n * 320);
}
// iPhone Safari drops an utterance that follows cancel() at once, and some listed voices do not work
// in the browser. So: only cancel when something is speaking, speak a moment later, and prefer the
// system's default German voice.
const diag = { voice: '', voiceName: '', beep: '' };
function showDiag() {
  const m = document.getElementById('voiceMsg');
  if (!m || !m.dataset.on) return;
  let vs = []; try { vs = speechSynthesis.getVoices(); } catch (e) {}
  m.textContent = 'Version ' + VERSION + ' · Sprachausgabe: ' + (('speechSynthesis' in window) ? 'vorhanden' : 'fehlt') +
    ' · Stimmen: ' + vs.length + ' (deutsch: ' + vs.filter(v => /^de/i.test(v.lang)).length + ') · Stimme: ' + (diag.voiceName || '–') +
    ' · Ansage: ' + (diag.voice || '–') + ' · Ton: ' + (diag.beep || '–') + ' · Wiedergabe-Modus: ' + (navigator.audioSession ? navigator.audioSession.type : 'nicht verfügbar');
}
function deVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang));
    return vs.find(v => v.default) || vs.find(v => /^(Anna|Helena|Petra|Markus|Yannick|Martin)/.test(v.name)) || vs.find(v => v.localService) || null;
  } catch (e) { return null; }
}
function speak(text) {
  const live = document.getElementById('live');
  if (live) { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 50); }
  if (!state.voice || !('speechSynthesis' in window)) return;
  try {
    const ss = window.speechSynthesis;
    const go = () => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; u.rate = 1; u.volume = 1; u.pitch = 1;
      const v = deVoice(); if (v) u.voice = v;
      u.onstart = () => { diag.voice = 'gestartet'; showDiag(); };
      u.onend = () => { diag.voice = 'fertig gesprochen'; showDiag(); };
      u.onerror = e => { diag.voice = 'Fehler: ' + (e.error || 'unbekannt'); showDiag(); };
      diag.voice = 'gesendet, wartet…'; diag.voiceName = v ? v.name + ' (' + v.lang + ')' : 'Standard';
      ss.speak(u);
      if (ss.paused) ss.resume();
    };
    if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(go, 150); } else go();
  } catch (e) {}
}


// ---------- optional sync through a file in a private GitHub repo (test) ----------
// The key is the person's own fine-grained token, kept only on this device (never in the code).
const GHKEY = 'mia-gh';
let gh = null, ghTimer = null, ghBusy = false, ghAgain = false;
try { const g = JSON.parse(localStorage.getItem(GHKEY) || 'null'); if (g && g.repo && g.file && g.token) gh = g; } catch (e) {}
const saveGh = () => { try { if (gh) localStorage.setItem(GHKEY, JSON.stringify(gh)); else localStorage.removeItem(GHKEY); } catch (e) {} };
const b64e = t => btoa(unescape(encodeURIComponent(t)));
const b64d = t => decodeURIComponent(escape(atob(t.replace(/\s/g, ''))));
const localDoc = () => ({ v: 1, app: 'mia', updated: state.updated || 0, done: state.done, yoga: state.yoga, cfg: state.cfg });
const DOT = { off: 'nicht verbunden', busy: 'gleicht ab', ok: 'alles abgeglichen', err: 'Fehler, bitte prüfen' };
function setDot(st) {
  const d = document.getElementById('sdot');
  if (!d) return;
  if (typeof INCLAUDE !== 'undefined' && INCLAUDE) { d.hidden = true; return; }
  d.hidden = false; d.className = 'sdot ' + st;
  d.setAttribute('aria-label', 'Abgleich: ' + DOT[st]); d.title = 'Abgleich: ' + DOT[st];
  if (gh) { gh.dot = st; saveGh(); }
}
function ghStatus(t) { const el = document.getElementById('ghMsg'); if (el) el.textContent = t; if (gh) { gh.msg = t; saveGh(); } }
function ghSoon() { if (!gh) return; clearTimeout(ghTimer); ghTimer = setTimeout(ghSync, 4000); }
function ghErr(st) { return st === 401 ? 'Schlüssel ungültig oder abgelaufen.' : st === 403 ? 'Der Schlüssel darf in diesem Repo nicht schreiben.' : st === 404 ? 'Repo nicht gefunden, oder der Schlüssel hat keinen Zugriff darauf.' : 'GitHub meldet Fehler ' + st + '.'; }

// A 404 from GitHub can mean "file not there yet" or "key cannot see the repo": ask the repo itself.
async function ghWhy(st) {
  if (st !== 404 && st !== 403) return ghErr(st);
  try {
    const r = await fetch('https://api.github.com/repos/' + gh.repo, { cache: 'no-store', headers: { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' } });
    if (r.status === 401) return ghErr(401);
    if (r.status === 404) return 'Der Schlüssel sieht das Repo nicht. Auf GitHub beim Schlüssel «Repository access» auf «Only select repositories» stellen und ' + gh.repo.split('/')[1] + ' wählen.';
    if (r.ok) return 'Der Schlüssel darf keine Dateien schreiben. Auf GitHub beim Schlüssel «Permissions → Contents» auf «Read and write» stellen.';
  } catch (e) {}
  return ghErr(st);
}async function ghReq(method, body) {
  return fetch('https://api.github.com/repos/' + gh.repo + '/contents/' + encodeURIComponent(gh.file), {
    method, cache: 'no-store',
    headers: Object.assign({ Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined
  });
}
function applyRemote(d) {
  const done = {};
  for (const [id, x] of Object.entries(d.done || {})) if (validId(id) && isDate(x)) done[id] = x;
  state.done = done;
  state.yoga = Array.isArray(d.yoga) ? d.yoga.filter(isDate).slice(-400) : [];
  const c = d.cfg || {};
  if (c.level === 'start' || c.level === 'fit') state.cfg.level = c.level;
  if (Number.isInteger(c.per) && c.per >= 2 && c.per <= 7) state.cfg.per = c.per;
  if (Number.isInteger(c.dur) && (c.dur === 0 || (c.dur >= 15 && c.dur <= 75))) state.cfg.dur = c.dur;
  state.updated = d.updated || 0;
  rebuild(); save(false); picked = null; renderAll();
}
// Newer document wins; an empty device always takes the stored data first.
async function ghSync() {
  if (!gh) return;
  if (ghBusy) { ghAgain = true; return; }
  ghBusy = true; ghStatus('Gleiche ab …'); setDot('busy'); let ok = false;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const r = await ghReq('GET');
      let remote = null, sha;
      if (r.ok) { const j = await r.json(); sha = j.sha; try { remote = JSON.parse(b64d(j.content || '')); } catch (e) { remote = null; } }
      else if (r.status !== 404) throw new Error(await ghWhy(r.status));
      const empty = !Object.keys(state.done).length && !state.yoga.length;
      if (remote && remote.app === 'mia' && ((remote.updated || 0) > (state.updated || 0) || (empty && (remote.updated || 0) > 0))) {
        applyRemote(remote);
        ghStatus('Daten geladen · ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }));
        ok = true; break;
      }
      if (remote && (remote.updated || 0) === (state.updated || 0)) { ghStatus('Alles abgeglichen · ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })); ok = true; break; }
      const p = await ghReq('PUT', Object.assign({ message: 'Mia: Abgleich', content: b64e(JSON.stringify(localDoc(), null, 1)) }, sha ? { sha } : {}));
      if (p.ok) { ghStatus('Gespeichert · ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })); ok = true; break; }
      if (p.status === 409 || p.status === 422) continue; // changed in the meantime: load again
      throw new Error(await ghWhy(p.status));
    }
  } catch (e) {
    ghStatus(e instanceof TypeError ? 'Kein Internet. Ich versuche es später nochmals.' : e.message);
  }
  setDot(ok ? 'ok' : 'err');
  ghBusy = false;
  if (ghAgain) { ghAgain = false; ghSoon(); }
}
function ghCard() {
  return '<div class="tip" id="ghsync"><h2>Abgleich zwischen Geräten (Test)</h2>' +
    (gh ? '<p class="soft">Verbunden mit <b>' + esc(gh.repo) + '</b>, Datei <b>' + esc(gh.file) + '</b>.</p><p class="soft" id="ghMsg" role="status">' + esc(gh.msg || '') + '</p>' +
      '<button class="sec2" data-gh="sync" style="width:100%">Jetzt abgleichen</button><button class="inl" data-gh="off">Abgleich auf diesem Gerät trennen</button>'
    : '<p class="soft">Speichert deine Läufe in einer Datei in einem privaten GitHub-Repo. So sind sie auf jedem Gerät gleich. Den Schlüssel gibst du einmal pro Gerät ein, er bleibt auf dem Gerät.</p>' +
      '<label class="fl">Repo<input id="ghRepo" value="tline09/gymplan-daten" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="fl">Datei<input id="ghFile" value="mia.json" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="fl">Schlüssel (Fine-grained Token)<input id="ghToken" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>' +
      '<button class="sec2" data-gh="on" style="width:100%">Verbinden</button><p class="soft" id="ghMsg" role="status"></p>') + '</div>';
}
function renderGh() { const el = document.getElementById('ghsync'); if (el) el.outerHTML = ghCard(); }
function ghAction(a) {
  if (a === 'on') {
    const repo = document.getElementById('ghRepo').value.trim(), file = document.getElementById('ghFile').value.trim(), token = document.getElementById('ghToken').value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+\.json$/.test(file) || token.length < 20) { const m = document.getElementById('ghMsg'); if (m) m.textContent = 'Bitte Repo (name/repo), Datei (….json) und Schlüssel prüfen.'; return; }
    gh = { repo, file, token, msg: '' }; saveGh(); renderGh(); ghSync();
  } else if (a === 'sync') ghSync();
  else if (a === 'off') { gh = null; saveGh(); renderGh(); setDot('off'); }
}

// ---------- backup file: export and import ----------
async function exportData() {
  const name = 'mia-lauf-sicherung-' + today() + '.json';
  const text = JSON.stringify(Object.assign(localDoc(), { exported: new Date().toISOString() }), null, 1);
  const file = new File([text], name, { type: 'application/json' });
  const msg = document.getElementById('bkMsg');
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Mias Lauf: Sicherung' }); if (msg) msg.textContent = 'Sicherung geteilt.'; return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  if (msg) msg.textContent = 'Sicherung «' + name + '» gespeichert (Downloads bzw. Dateien-App).';
}
let pendingImport = null;
function importFile(f) {
  const msg = document.getElementById('bkMsg');
  if (!f) return;
  if (f.size > 2e6) { msg.textContent = 'Die Datei ist zu gross für eine Sicherung.'; return; }
  const r = new FileReader();
  r.onload = () => {
    let d = null; try { d = JSON.parse(r.result); } catch (e) {}
    if (!d || d.app !== 'mia' || typeof d.done !== 'object') { msg.textContent = 'Das ist keine Sicherung von Mias Lauf-App.'; return; }
    pendingImport = d;
    document.getElementById('bkText').textContent = 'Sicherung mit ' + Object.keys(d.done).length + ' Läufen laden? Die Einträge auf diesem Gerät werden dadurch ersetzt.';
    document.getElementById('bkConfirm').hidden = false; document.querySelector('[data-bk-no]').focus();
  };
  r.readAsText(f);
}

// ---------- correcting mistakes: reset today or this week ----------
function resetDays(from, to) {
  for (const [id, d] of Object.entries(state.done)) if (d >= from && d <= to) delete state.done[id];
  state.yoga = state.yoga.filter(d => d < from || d > to);
}
function resetWeek(w) {
  for (const r of runsAll(w)) delete state.done[r.id];
  state.yoga = state.yoga.filter(d => d < w.mon || d > shift(w.mon, 6));
}
function fixCard() {
  return '<div class="card" id="fix"><span class="eyebrow">Vertippt?</span><h2 style="font-size:24px">Zurücksetzen</h2>' +
    '<p class="soft" style="margin:0">Einzelne Läufe kannst du auf «Heute» mit «Doch nicht erledigt» zurücknehmen.</p>' +
    '<div class="fixrow"><button class="sec2" data-fix="day">Heute zurücksetzen</button><button class="sec2" data-fix="week">Diese Woche zurücksetzen</button></div>' +
    '<div class="confirm" id="fixConfirm" hidden><span id="fixText"></span><div class="fixrow"><button class="go" data-fix-yes>Zurücksetzen</button><button class="sec2" data-fix-no>Abbrechen</button></div></div></div>';
}
let fixWhat = '';

// ---------- player: a guided run or the stretching ----------
const PL = document.getElementById('player');
const BG = [...document.querySelectorAll('body > header, body > nav, body > main')];
let G = null, gTick = null, wake = null;
function openPlayer(kind, id) {
  const segs = kind === 'yoga' ? YOGA : (ALLRUNS[id] || {}).seg;
  if (!PL || !segs || !segs.length) return;
  G = { kind, id, segs, i: 0, end: 0, left: segs[0][1], paused: false, finished: false, opener: document.activeElement, half: false, pocket: false, before: earned() };
  PL.hidden = false; document.body.classList.add('pl-open'); BG.forEach(el => { el.inert = true; });
  try {
    const pol = document.permissionsPolicy || document.featurePolicy;
    if (navigator.wakeLock && !(pol && pol.allowsFeature && !pol.allowsFeature('screen-wake-lock'))) navigator.wakeLock.request('screen').then(l => { wake = l; }, () => {});
  } catch (e) {}
  unlock();
  startSeg(0);
}
function closePlayer() {
  if (!G) return;
  const op = G.opener;
  clearInterval(gTick); gTick = null; G = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  try { if (wake) wake.release(); } catch (e) {} wake = null;
  PL.hidden = true; PL.innerHTML = ''; document.body.classList.remove('pl-open'); BG.forEach(el => { el.inert = false; });
  renderAll();
  if (op && document.contains(op)) op.focus();
}
function startSeg(i) {
  G.i = i; G.left = G.segs[i][1]; G.end = Date.now() + G.left * 1000; G.paused = false; G.half = false;
  const s = G.segs[i];
  renderPlayer();
  speak(G.kind === 'yoga' ? s[2] + '. ' + s[3] : s[2]);
  if (i > 0) beep(s[0] === 'walk' ? 1 : 2, s[0] === 'walk' ? 660 : 990);
  clearInterval(gTick); gTick = setInterval(tick, 250); tick();
}
function finish() {
  clearInterval(gTick); gTick = null;
  G.finished = true;
  if (G.kind === 'run' && !state.done[G.id]) { state.done[G.id] = today(); }
  if (G.kind === 'yoga') state.yoga.push(today());
  save(); beep(3, 880);
  G.pocket = false;
  G.fresh = earned().filter(b => !G.before.includes(b));
  speak(G.kind === 'yoga' ? 'Fertig. Gut gemacht.' : 'Geschafft. Gut gemacht.');
  renderPlayer();
}
function tick() {
  if (!G || G.paused || G.finished) return;
  const left = Math.max(0, (G.end - Date.now()) / 1000), s = G.segs[G.i];
  const t = document.getElementById('plT'), b = document.getElementById('plBar'), pt = document.getElementById('pkT');
  if (t) t.textContent = fmtT(Math.ceil(left));
  if (pt) pt.textContent = fmtT(Math.ceil(left));
  if (b) b.style.width = (100 * (1 - left / s[1])).toFixed(1) + '%';
  if (!G.half && s[1] >= 600 && left <= s[1] / 2) { G.half = true; speak('Halbzeit. Noch ' + Math.round(left / 60) + ' Minuten.'); }
  if (left > 0) return;
  if (G.i + 1 < G.segs.length) startSeg(G.i + 1); else finish();
}
function renderPlayer() {
  if (!G) return;
  const s = G.segs[G.i], nx = G.segs[G.i + 1], run = G.kind === 'run' ? ALLRUNS[G.id] : null;
  const totalLeft = G.segs.slice(G.i + 1).reduce((a, x) => a + x[1], 0);
  let body;
  if (G.finished) {
    body = '<div class="pl-fin"><div class="pl-big">' + (G.kind === 'yoga' ? 'Fertig' : 'Gut gemacht') + '</div>' +
      '<p>' + (G.kind === 'yoga' ? 'Gut gedehnt.' : esc(run.title) + ' ist abgehakt.') + '</p>' +
      (G.fresh && G.fresh.length ? '<div class="newb">' + G.fresh.map(id => { const b = BADGES.find(x => x[0] === id); return '<div><span aria-hidden="true">✓</span><b>Neues Abzeichen: ' + esc(b[1]) + '</b><span>' + esc(b[2]) + '</span></div>'; }).join('') + '</div>' : '') +
      (G.kind === 'run' ? '<button class="go alt" data-pl="yoga">Jetzt dehnen · 8 min</button>' : '') +
      '<button class="go" data-pl="close" data-autofocus>Fertig</button></div>';
  } else {
    const art = G.kind === 'yoga' && YART[s[4]] ? '<div class="pl-art' + (s[5] ? ' mir' : '') + '">' + YART[s[4]] + '</div>' : '';
    body = '<div class="pl-main t-' + s[0] + '">' + art + '<div class="pl-type">' + esc(SEG[s[0]]) + '</div><div class="pl-label">' + esc(s[2]) + '</div>' +
      (G.kind === 'yoga' ? '<p class="pl-cue">' + esc(s[3]) + '</p>' : '') +
      '<div class="pl-time" id="plT" role="timer">' + fmtT(Math.ceil(G.left)) + '</div><div class="pl-bar"><div id="plBar"></div></div>' +
      (run && run.km && s[0] === 'run' ? '<p class="pl-cue">Die Zeit ist ein Richtwert. Hast du die km früher, tippe auf «Weiter».</p>' : '') +
      (nx ? '<p class="pl-next">Danach: <b>' + esc(nx[2]) + '</b> · ' + fmtT(nx[1]) + '</p>' : '<p class="pl-next">Danach: <b>fertig</b></p>') +
      '<p class="pl-rest">Abschnitt ' + (G.i + 1) + ' von ' + G.segs.length + ' · danach noch ' + fmtT(totalLeft) + '</p></div>' +
      '<div class="pl-ctrl"><button class="pl-b" data-pl="pause" data-autofocus>' + (G.paused ? 'Weiter laufen' : 'Pause') + '</button>' +
      '<button class="pl-b" data-pl="next">' + (nx ? 'Weiter ›' : 'Fertig ✓') + '</button></div>' +
      (G.kind === 'run' ? '<button class="pl-pocket" data-pl="pocket">Taschen-Modus<span>Bildschirm schwarz, Tippen gesperrt</span></button>' : '') +
      '<button class="pl-x" data-pl="stop">Beenden</button>' +
      (G.pocket ? '<div class="pocket" id="pocket"><div class="pk-type">' + esc(SEG[s[0]]) + '</div><div class="pk-time" id="pkT">' + fmtT(Math.ceil(G.left)) + '</div>' +
        '<div class="pk-next">' + (nx ? 'Danach: ' + esc(nx[2]) : 'Danach: fertig') + '</div>' +
        '<button class="pk-hold" id="pkHold" aria-label="Zum Entsperren 2 Sekunden halten"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" id="pkRing"/></svg><span>Halten</span></button>' +
        '<div class="pk-hint">Zum Entsperren 2 Sekunden halten</div></div>' : '');
  }
  PL.innerHTML = '<div class="pl-in' + (G.finished ? ' fin' : '') + '"><div class="pl-top"><span>' + esc(G.kind === 'yoga' ? 'Dehnen & Yoga' : run.title) + '</span>' +
    '<button class="pl-close" data-pl="stop" aria-label="Schliessen">✕</button></div>' + body + '</div>';
  const a = G.pocket ? document.getElementById('pkHold') : PL.querySelector('[data-autofocus]');
  if (a) a.focus({ preventScroll: true });
}
// Pocket mode: everything is locked except holding the unlock button for 2 seconds.
let holdT = null, holdStart = 0;
function holdBegin(e) {
  if (!G || !G.pocket || holdT) return;
  if (e) e.preventDefault();
  holdStart = Date.now();
  holdT = setInterval(() => {
    const p = Math.min((Date.now() - holdStart) / 2000, 1), ring = document.getElementById('pkRing');
    if (ring) ring.style.strokeDashoffset = (276.5 * (1 - p)).toFixed(1);
    if (p >= 1) { holdEnd(); G.pocket = false; speak('Entsperrt'); renderPlayer(); }
  }, 40);
}
function holdEnd() {
  clearInterval(holdT); holdT = null;
  const ring = document.getElementById('pkRing'); if (ring) ring.style.strokeDashoffset = '276.5';
}
PL.addEventListener('pointerdown', e => { if (G && G.pocket) { if (e.target.closest('#pkHold')) holdBegin(e); else e.preventDefault(); } });
PL.addEventListener('pointerup', holdEnd); PL.addEventListener('pointercancel', holdEnd); PL.addEventListener('pointerleave', holdEnd);
PL.addEventListener('contextmenu', e => { if (G && G.pocket) e.preventDefault(); });
function plAction(b) {
  const a = b.dataset.pl;
  if (G.pocket) return; // locked
  if (a === 'pocket') { G.pocket = true; speak('Taschen-Modus. Zum Entsperren halten.'); return renderPlayer(); }
  if (a === 'close') return closePlayer();
  if (a === 'yoga') { closePlayer(); return openPlayer('yoga'); }
  if (a === 'stop') {
    if (G.finished) return closePlayer();
    if (!G.confirm) { G.confirm = true; b.textContent = 'Wirklich beenden? Nochmals tippen'; return; }
    return closePlayer();
  }
  if (a === 'pause') {
    if (G.paused) { G.paused = false; G.end = Date.now() + G.left * 1000; speak('Weiter'); }
    else { G.left = Math.max(0, (G.end - Date.now()) / 1000); G.paused = true; speak('Pause'); }
    return renderPlayer();
  }
  if (a === 'next') { if (G.i + 1 < G.segs.length) startSeg(G.i + 1); else finish(); }
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target;
  if (G && G.pocket) { e.preventDefault(); return; }
  const pb = t.closest('[data-pl]');
  if (pb && G) { plAction(pb); return; }
  if (t.closest('[data-intro-ok]')) { state.intro = true; save(false); document.getElementById('intro').hidden = true; BG.forEach(el => { el.inert = false; }); const g = document.querySelector('.go'); if (g) g.focus(); return; }
  if (t.closest('[data-voicetest]')) {
    unlock();
    document.querySelectorAll('#voiceMsg').forEach(m => { m.dataset.on = '1'; });
    const was = state.voice; state.voice = true;
    speak('Laufen. So klingt die Ansage.'); // first utterance must start inside the tap on iPhone
    state.voice = was;
    setTimeout(() => { const a = SND[990]; if (a) { a.currentTime = 0; a.play().then(() => { diag.beep = 'abgespielt'; showDiag(); }, err => { diag.beep = 'blockiert (' + (err && err.name) + ')'; showDiag(); }); } }, 2200);
    showDiag(); setTimeout(showDiag, 3000);
    return;
  }
  if (t.closest('[data-bk="export"]')) { exportData(); return; }
  if (t.closest('[data-bk="import"]')) { document.getElementById('bkFile').click(); return; }
  if (t.closest('[data-bk-no]')) { pendingImport = null; document.getElementById('bkConfirm').hidden = true; return; }
  if (t.closest('[data-bk-yes]')) {
    if (pendingImport) { applyRemote(pendingImport); save(); pendingImport = null; }
    document.getElementById('bkConfirm').hidden = true; document.getElementById('bkMsg').textContent = 'Sicherung geladen.'; return;
  }
  const ga = t.closest('[data-gh]');
  if (ga) { ghAction(ga.dataset.gh); return; }
  const fx = t.closest('[data-fix]');
  if (fx) {
    fixWhat = fx.dataset.fix;
    const w = curWeek();
    document.getElementById('fixText').textContent = fixWhat === 'day' ? 'Alle Läufe und das Dehnen von heute (' + fmtD(today()) + ') wieder auf offen setzen?' : 'Alle Läufe und das Dehnen von Woche ' + w.n + ' (' + fmtS(w.mon) + ' – ' + fmtS(shift(w.mon, 6)) + ') wieder auf offen setzen?';
    document.getElementById('fixConfirm').hidden = false; document.querySelector('[data-fix-no]').focus(); return;
  }
  if (t.closest('[data-fix-no]')) { document.getElementById('fixConfirm').hidden = true; return; }
  if (t.closest('[data-fix-yes]')) {
    if (fixWhat === 'day') resetDays(today(), today()); else resetWeek(curWeek());
    picked = null; save(); renderAll();
    const f = document.getElementById('fix'); if (f) { f.querySelector('p').textContent = 'Zurückgesetzt.'; f.scrollIntoView({ block: 'nearest' }); }
    return;
  }
  const gt = t.closest('[data-goto]');
  if (gt) { show(gt.dataset.goto); const er = document.getElementById(gt.dataset.top ? 'meinplan' : 'erfolge'); if (er) er.scrollIntoView(); return; }
  const cf = t.closest('[data-cfg]');
  if (cf) { const k = cf.dataset.cfg, v = cf.dataset.v; setCfg(c => { c[k] = k === 'per' ? +v : v; }); const again = document.querySelector('[data-cfg="' + k + '"][data-v="' + v + '"]'); if (again) again.focus(); return; }
  const du = t.closest('[data-dur]');
  if (du) { const v = du.dataset.dur; setCfg(c => { c.dur = v === 'plan' ? (c.dur ? 0 : 32) : Math.min(75, Math.max(15, (c.dur || 30) + +v)); }); const again = document.querySelector('[data-dur="' + v + '"]'); if (again) again.focus(); return; }
  if (t.closest('#sdot')) { show('tipps'); const g = document.getElementById('ghsync'); if (g) g.scrollIntoView(); return; }
  if (t.closest('a.home')) { e.preventDefault(); show('heute'); scrollTo(0, 0); return; }
  const tab = t.closest('[role=tab]');
  if (tab) { show(tab.dataset.v); scrollTo(0, 0); return; }
  const pk = t.closest('[data-pick]');
  if (pk) { picked = pk.dataset.pick; renderToday(); const again = document.querySelector('[data-pick="' + picked + '"]'); if (again) again.focus(); return; }
  const rn = t.closest('[data-run]');
  if (rn) { openPlayer('run', rn.dataset.run); return; }
  if (t.closest('[data-yoga]')) { openPlayer('yoga'); return; }
  const mk = t.closest('[data-mark]');
  if (mk) { state.done[mk.dataset.mark] = today(); picked = null; save(); renderAll(); return; }
  const un = t.closest('[data-undo]');
  if (un) { delete state.done[un.dataset.undo]; picked = un.dataset.undo; save(); renderAll(); return; }
});
document.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
document.addEventListener('change', e => {
  if (e.target.id === 'bkFile') { importFile(e.target.files[0]); e.target.value = ''; return; }
  if (e.target.id === 'voice') { state.voice = e.target.checked; save(false); if (state.voice) speak('Sprachansage ist an.'); }
  if (e.target.id === 'sound') { state.sound = e.target.checked; save(false); if (state.sound) { unlock(); beep(1, 880); } }
});
document.addEventListener('keydown', e => {
  if (!G) return;
  if (G.pocket) {
    if ((e.key === ' ' || e.key === 'Enter') && e.target.id === 'pkHold') { if (!e.repeat) holdBegin(e); else e.preventDefault(); return; }
    if (e.key !== 'Tab') { e.preventDefault(); return; }
  }
  if (e.key === 'Escape') { e.preventDefault(); if (G.finished) closePlayer(); return; }
  if (e.key === 'Tab') {
    const f = [...PL.querySelectorAll('button')];
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});
let shown = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (today() !== shown) { shown = today(); picked = null; renderAll(); }
  ghSync();
});
if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) {} }

window.MIA = { resetDays, resetWeek, localDoc, applyRemote, weekNo, get ALLRUNS() { return ALLRUNS; }, YOGA, nextRun, streak, earned, BADGES, state, runsOf, runsAll, rebuild };
renderAll();
setDot(gh ? (gh.dot === 'ok' ? 'ok' : 'busy') : 'off');
if (gh) ghSync();
if (!state.intro && !Object.keys(state.done).length && !gh) {
  const it = document.getElementById('intro');
  if (it) { it.hidden = false; BG.forEach(el => { el.inert = true; }); const b = it.querySelector('[data-intro-ok]'); if (b) b.focus(); }
}
show(location.hash.slice(1) || 'heute');
addEventListener('hashchange', () => show(location.hash.slice(1)));
})();
