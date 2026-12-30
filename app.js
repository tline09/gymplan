// Trainingsplan 2027: app logic.
// Data lives in localStorage and, when the page can use the database, in the viewer's private
// area data/users/<id>/ (lists/workouts, lists/kick, settings, prefs). Pure helpers are exposed
// on window.GYM for tests.
(() => {
const PLAN = window.PLAN || { a: [], b: [] };
const ART = window.ART || {};
const KEY = 'gymplan-kb-v2';
const SCHEMA = 4;
const VIEWS = ['heute', 'uebersicht', 'jahr', 'verlauf', 'a', 'b'];
const TABV = ['heute', 'uebersicht', 'jahr', 'verlauf']; // views with a tab; the exercise lists open from «Heute»
const YEAR = window.YEAR || { race: {}, phases: [], months: [], rules: [] };
// Leg exercises: in the half-marathon block one set fewer and the weight held, since running and kickboxing load the legs.
const LEGS = ['legpress', 'legcurl', 'legext', 'calf'];
const INFO = {
  a: ['Ganzkörper A', 'Beine, Brust, Rücken, Schultern, Bauch'],
  b: ['Ganzkörper B', 'Beine, Hüfte, Rücken, Brust, Arme, Waden']
};
const EXIDS = { a: PLAN.a.map(x => x.k), b: PLAN.b.map(x => x.k) };
// Exercises of earlier plans: no longer trained, but kept with their history.
const RETIRED = {
  box: ['Box Jumps', '4 × 3', 'Hocksprünge auf der Stelle'], trap: ['Trap-Bar-Kreuzheben', '4 × 4–5', 'Kreuzheben mit Kurzhanteln oder Kettlebell'],
  copen: ['Copenhagen Plank', '3 × 20–30 s', 'Copenhagen Plank mit Knie auf der Bank'],
  pallof: ['Pallof Press', '3 × 10', 'Pallof Press mit Widerstandsband'], slrdl: ['Einbeiniges Kreuzheben', '3 × 8', 'Rumänisches Kreuzheben beidbeinig'],
  // the free-weight plan of 23 Dec 2026
  squat: ['Kniebeuge', '4 × 6–10', 'Beinpresse'], dbbench: ['Kurzhantel-Bankdrücken', '3 × 8–12', 'Brustpresse'],
  rdl: ['Rumänisches Kreuzheben', '3 × 8–10', 'Kreuzheben mit Kurzhanteln'], lateral: ['Seitheben', '3 × 12–15', 'Seitheben am Kabelzug'],
  landmine: ['Landmine Rotation Press', '3 × 6 pro Seite', 'Kabelzug-Press mit Rotation'], bss: ['Bulgarian Split Squat', '3 × 8–12 pro Bein', 'Ausfallschritte'],
  pullup: ['Klimmzüge', '4 × 6–10', 'Latzug'], ohp: ['Schulterdrücken mit Kurzhanteln', '3 × 8–12', 'Schulterpresse'],
  hipthrust: ['Hip Thrust', '3 × 8–12', 'Glute Bridge'], facepull: ['Face Pulls', '3 × 12–15', 'Band Pull-Aparts']
};
// The plan of December 2026 (v1 data stored sets by position in it).
const LEGACY = { a: ['box', 'trap', 'bss', 'copen', 'calf', 'pallof'], b: ['medball', 'landmine', 'pullup', 'slrdl', 'facepull', 'neck'] };
const NAMES = {}, SETS = {};
for (const [k, r] of Object.entries(RETIRED)) { NAMES[k] = r[0]; SETS[k] = r[1]; }
for (const s of ['a', 'b']) for (const x of PLAN[s]) { NAMES[x.k] = x.name; SETS[x.k] = x.sets; }
const ALLEX = [...PLAN.a.map(x => ['a', x]), ...PLAN.b.map(x => ['b', x])];

// How each exercise progresses. dbl: double progression (reps to the top of the range, then more
// weight); kg: next weight; reps/time: reach a goal; note: a rule in words.
// feel: the weight follows the report after training (too easy: up one step; twice fine: up; twice
// too hard: down). note: a rule in words. Steps match the machines' weight stacks.
const PROG = {
  kbswing: { type: 'feel', step: 4, text: 'nächste Kettlebell' },
  legpress: { type: 'feel', step: 5 }, legcurl: { type: 'feel', step: 2.5 }, chestpress: { type: 'feel', step: 2.5 },
  latpull: { type: 'feel', step: 2.5 }, shoulderpress: { type: 'feel', step: 2.5 }, adductor: { type: 'feel', step: 2.5 },
  abcrunch: { type: 'feel', step: 2.5 }, legext: { type: 'feel', step: 2.5 }, abductor: { type: 'feel', step: 2.5 },
  row: { type: 'feel', step: 2.5 }, pecdeck: { type: 'feel', step: 2.5 }, revfly: { type: 'feel', step: 2.5 },
  arms: { type: 'feel', step: 2.5 }, backext: { type: 'feel', step: 2.5 }, calf: { type: 'feel', step: 5 },
  medball: { type: 'note', text: 'Ball nicht schwerer machen: Tempo zählt.' },
  neck: { type: 'note', text: 'Ohne Gewicht steigern: +2 Wdh. pro Satz, langsam.' }
};
// The exercise to do instead when a machine is taken or missing.
const ALT = {
  kbswing: 'Kreuzheben mit Kurzhanteln, explosiv hoch', legpress: 'Kniebeuge mit Kurzhantel (Goblet)', legcurl: 'Beinbeuger liegend',
  chestpress: 'Kurzhantel-Bankdrücken', latpull: 'Klimmzüge mit Band', shoulderpress: 'Schulterdrücken mit Kurzhanteln',
  adductor: 'Seitliche Ausfallschritte', abcrunch: 'Crunches am Kabelzug', neck: 'Nacken-Isometrie mit der Hand',
  medball: 'Rotations-Slam mit Slamball', legext: 'Ausfallschritte', abductor: 'Seitliches Gehen mit Miniband',
  row: 'Rudern am Kabelzug', pecdeck: 'Kurzhantel-Fliegende', revfly: 'Face Pulls am Kabelzug',
  arms: 'SZ-Curls und Trizepsdrücken am Kabel', backext: 'Rückenstrecken am Boden', calf: 'Wadenheben auf einer Stufe'
};
for (const [k, r] of Object.entries(RETIRED)) ALT[k] = ALT[k] || r[2];
// Week plan: Monday first. Kinds and their labels.
const KINDS = {
  kb: ['Kickboxen', 'Technik / Pads'], spar: ['Kickboxen', 'Sparring'], opt: ['Kickboxen', 'optional'],
  a: ['Gym A', 'Beine, Brust, Rücken'], b: ['Gym B', 'Rücken, Schultern, Arme'], run: ['Laufen', 'locker'], long: ['Laufen', 'langer Lauf'], rest: ['Erholung', 'Pause / Mobility']
};
const DEFAULT_WEEK = ['spar', 'a', 'kb', 'run', 'b', 'opt', 'long'];
// Standard weeks of earlier versions: a stored copy of one of them is replaced by the current standard.
const OLD_WEEKS = [['kb', 'a', 'spar', 'run', 'b', 'opt', 'long'], ['kb', 'a', 'spar', 'rest', 'b', 'opt', 'rest']].map(w => w.join());
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const KICK = { technik: 'Technik / Pads', leicht: 'Sparring leicht', hart: 'Sparring hart' };
const FEEL = ['', 'Platt', 'Müde', 'Okay', 'Gut', 'Stark'];

// ---------- pure helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dstr(new Date());
const shift = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const fmtD = s => { const d = parseD(s); return WD[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const fmtShort = s => { const d = parseD(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const weekIdx = s => (parseD(s).getDay() + 6) % 7; // Monday 0
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const nSets = s => { const m = String(s).match(/^(\d+)(?:–(\d+))?\s*×/); return m ? +(m[2] || m[1]) : 3; };
// What one set asks for: "4 × 5–8" → {text:"5–8", min:5, unit:"Wdh."}; "3 × 20–30 s pro Seite" → unit "s"
function target(s) {
  const m = String(s).match(/×\s*(\d+)(?:–(\d+))?\s*(s|m|min)?\b/);
  if (!m) return { text: '', min: null, max: null, unit: 'Wdh.' };
  return { text: m[2] ? m[1] + '–' + m[2] : m[1], min: +m[1], max: +(m[2] || m[1]), unit: m[3] === 's' ? 's' : m[3] === 'm' ? 'm' : 'Wdh.' };
}
const secs = p => { const m = String(p).match(/(\d+)(?:–(\d+))?\s*(s|min)/); if (!m) return 60; const v = m[2] ? (+m[1] + +m[2]) / 2 : +m[1]; return m[3] === 'min' ? Math.round(v * 60) : v; };
const fmtKg = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
const numKg = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 && n < 1000 ? n : null; };
const numReps = v => { const n = parseInt(String(v), 10); return isFinite(n) && n >= 0 && n < 1000 ? n : null; };
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
// The year plan's phase on a date ('' before the first and after the last phase).
const phaseAt = d => (YEAR.phases.find(p => d >= p.from && d <= p.to) || {}).id || '';
const legPhase = ph => ph === 'hm' || ph === 'taper';
// Sets shown: half in a deload week; one fewer for leg exercises in the half-marathon block.
const showN = (s, week, id, ph) => week === 7 ? Math.ceil(nSets(s) / 2) : (id && LEGS.includes(id) && legPhase(ph) ? Math.max(nSets(s) - 1, 1) : nSets(s));

// Bring any stored or synced workout into the current shape (v4); null for anything unusable.
// v1 keyed sets by position in the plan; v1 and v2 had no per-set time; v3 had no reps, feel, note, alt.
const RATES = ['leicht', 'passt', 'schwer', 'aus']; // the report after training; 'aus' = skipped
function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = isDate(raw.date) ? raw.date : null;
  const session = raw.session === 'a' || raw.session === 'b' ? raw.session : null;
  if (!date || !session) return null;
  const updated = num(raw.updated);
  const sets = {}, src = raw.sets && typeof raw.sets === 'object' ? raw.sets : {};
  for (const key of Object.keys(src)) {
    const id = (raw.v || 1) < 2 && /^\d+$/.test(key) ? LEGACY[session][+key] : key;
    if (!id || !NAMES[id] || !Array.isArray(src[key])) continue;
    sets[id] = src[key].slice(0, 12).map(x => ({
      kg: x && typeof x.kg === 'number' && isFinite(x.kg) && x.kg >= 0 && x.kg < 1000 ? x.kg : null,
      reps: x && Number.isInteger(x.reps) && x.reps >= 0 && x.reps < 1000 ? x.reps : null,
      done: !!(x && x.done === true),
      t: x && typeof x.t === 'number' && isFinite(x.t) ? x.t : updated,
      ...(x && RATES.includes(x.r) ? { r: x.r } : {})
    }));
  }
  const feel = Number.isInteger(raw.feel) && raw.feel >= 1 && raw.feel <= 5 ? raw.feel : null;
  const note = typeof raw.note === 'string' ? raw.note.slice(0, 500) : '';
  const alt = {};
  if (raw.alt && typeof raw.alt === 'object') for (const id of Object.keys(NAMES)) if (raw.alt[id] === true) alt[id] = true;
  return { v: SCHEMA, date, session, sets, feel, feelT: num(raw.feelT), note, noteT: num(raw.noteT), alt, altT: num(raw.altT), updated };
}

// Merge two versions of one workout: per set, and per field, the newer change wins, so edits made
// on two devices at once are both kept.
function merge(a, b) {
  if (!a) return b; if (!b) return a;
  const pick = (f, ft) => (num(b[ft]) > num(a[ft]) ? b : a);
  const fe = pick('feel', 'feelT'), no = pick('note', 'noteT'), al = pick('alt', 'altT');
  const out = { v: SCHEMA, date: a.date, session: a.session, sets: {},
    feel: fe.feel, feelT: num(fe.feelT), note: no.note, noteT: num(no.noteT), alt: Object.assign({}, al.alt), altT: num(al.altT),
    updated: Math.max(num(a.updated), num(b.updated)) };
  for (const id of new Set([...Object.keys(a.sets), ...Object.keys(b.sets)])) {
    const A = a.sets[id] || [], B = b.sets[id] || [];
    out.sets[id] = Array.from({ length: Math.max(A.length, B.length) }, (_, j) => {
      const x = A[j], y = B[j];
      if (!x) return y; if (!y) return x;
      return num(y.t) > num(x.t) ? y : x;
    });
  }
  return out;
}
// Order-independent form, to tell whether two versions differ.
const canon = w => w ? JSON.stringify([w.date, w.session, Object.keys(w.sets).sort().map(k => [k, w.sets[k].map(x => [x.kg, x.reps, x.done, x.t])]),
  w.feel, w.feelT, w.note, w.noteT, Object.keys(w.alt || {}).sort(), w.altT]) : '';

function normKick(raw) {
  if (!raw || !isDate(raw.date)) return null;
  return { v: 1, date: raw.date, kind: KICK[raw.kind] ? raw.kind : null, t: num(raw.t) };
}
function normPrefs(raw) {
  const p = { week: DEFAULT_WEEK.slice(), sound: true, swaps: {}, dev: {}, updated: 0 };
  if (!raw || typeof raw !== 'object') return p;
  if (Array.isArray(raw.week) && raw.week.length === 7 && raw.week.every(k => KINDS[k]) && !OLD_WEEKS.includes(raw.week.join())) p.week = raw.week.slice();
  if (typeof raw.sound === 'boolean') p.sound = raw.sound;
  if (raw.swaps && typeof raw.swaps === 'object') for (const id of Object.keys(NAMES)) if (raw.swaps[id] === true) p.swaps[id] = true;
  if (raw.dev && typeof raw.dev === 'object') for (const id of Object.keys(NAMES)) { const v = raw.dev[id]; if (typeof v === 'string' && v.trim()) p.dev[id] = v.trim().slice(0, 8); }
  p.updated = num(raw.updated);
  return p;
}

const doneCount = w => Object.values((w && w.sets) || {}).reduce((a, arr) => a + arr.filter(x => x && x.done).length, 0);
const hasData = w => !!w && (Object.values(w.sets || {}).some(arr => arr.some(x => x && (x.done || x.kg != null || x.reps != null))) || !!w.feel || !!w.note);
const setsFor = (w, id) => (w && w.sets && w.sets[id]) || [];
const setCount = w => Object.values(w.sets || {}).reduce((a, arr) => a + arr.length, 0);

// What to do next time, from the last training of this exercise.
function advice(s, i, past, week, ph) {
  const x = PLAN[s][i], rule = PROG[x.k] || { type: 'note', text: '' }, tg = target(x.sets);
  if (!past) return null;
  const n = nSets(x.sets), arr = setsFor(past, x.k).filter(y => y && y.done);
  const kgs = arr.map(y => y.kg).filter(v => v != null);
  const reps = arr.map(y => y.reps).filter(v => v != null);
  const all = arr.length >= n;
  const out = { date: past.date, done: arr.length, n, kgs, reps, unit: tg.unit, alt: !!(past.alt && past.alt[x.k]), tip: '' };
  const withText = t => t + (rule.text ? ' (' + rule.text + ').' : '.');
  if (week === 7) out.tip = 'Deload: gleiches Gewicht, halbe Sätze.';
  else if (week && week <= 2) out.tip = 'Einstieg: Gewicht halten, Technik sauber.';
  else if (LEGS.includes(x.k) && legPhase(ph)) out.tip = 'Laufphase: Gewicht halten' + (kgs.length ? ' (' + fmtKg(Math.max(...kgs)) + ' kg)' : '') + ', 1 Satz weniger.';
  else if (!all) out.tip = (kgs.length ? 'Gleiches Gewicht, ' : '') + 'Ziel: alle ' + n + ' Sätze.';
  else if (rule.type === 'dbl') {
    const top = tg.max;
    if (!reps.length) out.tip = kgs.length ? 'Trag auch die Wiederholungen ein, dann bekommst du einen Vorschlag.' : 'Trag Gewicht und Wiederholungen ein, dann bekommst du einen Vorschlag.';
    else if (reps.length === arr.length && reps.every(r => r >= top) && kgs.length) out.tip = withText('Alle Sätze mit ' + top + ' Wdh.: heute ' + fmtKg(Math.min(...kgs) + rule.step) + ' kg');
    else out.tip = (kgs.length ? 'Gleiches Gewicht (' + fmtKg(Math.min(...kgs)) + ' kg), ' : '') + 'Ziel: mehr Wiederholungen, bis alle Sätze ' + top + ' Wdh. haben.';
  } else if (rule.type === 'kg') {
    const repsOk = !reps.length || (tg.min == null || reps.every(r => r >= tg.min));
    if (kgs.length === arr.length && kgs.length && repsOk) out.tip = withText('Heute ' + fmtKg(Math.min(...kgs) + rule.step) + ' kg probieren');
    else if (!repsOk) out.tip = 'Gleiches Gewicht, Ziel: alle Sätze mit ' + tg.min + ' ' + tg.unit;
    else out.tip = 'Trag das Gewicht ein, dann bekommst du einen Vorschlag.';
  } else if (rule.type === 'reps' || rule.type === 'time') {
    if (reps.length === arr.length && reps.every(r => r >= rule.goal)) out.tip = rule.text;
    else if (reps.length) out.tip = 'Ziel: alle Sätze mit ' + rule.goal + ' ' + (rule.type === 'time' ? 's' : 'Wdh.') + '.';
    else out.tip = rule.text;
  } else out.tip = rule.text || '';
  return out;
}

// Weight for next time from the last two reports (a newest, b before): too easy, or twice fine at
// the same weight: one step up. Twice too hard: one step down. Deload and the running phase hold.
function suggestFrom(rule, a, b, week, legHold) {
  const step = rule && rule.step;
  if (!step) return { kg: a ? a.kg : null, up: 0, tip: (rule && rule.text) || '' };
  if (!a || a.kg == null) return { kg: null, up: 0, tip: 'Erstes Mal: Gewicht wählen, mit dem alle Wiederholungen sauber gehen und 1–2 übrig wären.' };
  const r2 = v => Math.round(v * 100) / 100, same = b && b.kg === a.kg;
  if (week === 7) return { kg: a.kg, up: 0, tip: 'Deload: gleiches Gewicht, halbe Sätze.' };
  if (legHold) return { kg: a.kg, up: 0, tip: 'Laufphase: Gewicht halten, 1 Satz weniger.' };
  if (a.r === 'leicht') return { kg: r2(a.kg + step), up: 1, tip: 'Letztes Mal zu leicht: heute ' + fmtKg(r2(a.kg + step)) + ' kg' + (rule.text ? ' (' + rule.text + ')' : '') + '.' };
  if (a.r === 'passt' && same && b.r === 'passt') return { kg: r2(a.kg + step), up: 1, tip: 'Zweimal gut geschafft: heute ' + fmtKg(r2(a.kg + step)) + ' kg' + (rule.text ? ' (' + rule.text + ')' : '') + '.' };
  if (a.r === 'schwer' && same && b.r === 'schwer') return { kg: r2(Math.max(a.kg - step, 0)), up: -1, tip: 'Zweimal zu schwer: heute etwas leichter.' };
  if (a.r === 'schwer') return { kg: a.kg, up: 0, tip: 'Letztes Mal schwer: gleiches Gewicht.' };
  return { kg: a.kg, up: 0, tip: 'Gleiches Gewicht. Läuft es wieder gut, geht es nächstes Mal hoch.' };
}

// Warnings from the week plan: heavy legs the day before hard sparring.
function warning(s, date, week) {
  const kind = k => week[weekIdx(k)];
  if (kind(date) === 'spar') return 'Heute ist Sparring geplant. Gym mit mind. 6 h Abstand, Beine nur leicht.';
  if (kind(shift(date, 1)) === 'long') return 'Morgen ist der lange Lauf: Beinübungen heute leichter, nicht bis ans Limit.';
  if (kind(shift(date, 1)) === 'spar') return 'Morgen ist hartes Sparring: Beinübungen heute nur mit halben Sätzen und weit weg vom Limit.';
  return '';
}

// One series per exercise for the progress chart: best weight per training, else best reps.
function series(days, id) {
  return Object.values(days).filter(w => w.sets[id] && w.sets[id].some(x => x.done))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map(w => {
      const arr = w.sets[id].filter(x => x.done);
      const kgs = arr.map(x => x.kg).filter(v => v != null), reps = arr.map(x => x.reps).filter(v => v != null);
      return { date: w.date, kg: kgs.length ? Math.max(...kgs) : null, reps: reps.length ? Math.max(...reps) : null, alt: !!w.alt[id] };
    });
}

// Exercise ids of a workout in plan order, then any others it holds.
const orderOf = w => [...EXIDS[w.session].filter(id => w.sets[id]), ...Object.keys(w.sets).filter(id => !EXIDS[w.session].includes(id))];

// The whole history as text (semicolon separated), for copying into a sheet.
function exportText(days, kicks) {
  const rows = [['Datum', 'Einheit', 'Übung', 'Satz', 'kg', 'Wdh./s', 'erledigt', 'Gefühl', 'Notiz'].join(';')];
  const q = v => /[;"\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  for (const w of Object.values(days).filter(hasData).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.session < b.session ? -1 : 1))) {
    orderOf(w).forEach(id => (w.sets[id] || []).forEach((st, j) => {
      if (!st.done && st.kg == null && st.reps == null) return;
      rows.push([w.date, w.session.toUpperCase(), (w.alt[id] ? ALT[id] : NAMES[id]), j + 1, st.kg == null ? '' : fmtKg(st.kg), st.reps == null ? '' : st.reps, st.done ? 'ja' : 'nein', '', ''].map(q).join(';'));
    }));
    if (w.feel || w.note) rows.push([w.date, w.session.toUpperCase(), 'Gefühl/Notiz', '', '', '', '', w.feel ? FEEL[w.feel] : '', w.note].map(q).join(';'));
  }
  for (const k of Object.values(kicks).filter(k => k.kind).sort((a, b) => (a.date < b.date ? -1 : 1))) rows.push([k.date, 'Kickboxen', KICK[k.kind], '', '', '', 'ja', '', ''].map(q).join(';'));
  return rows.join('\n');
}

// ---------- achievements (pure) ----------
const monday = d => shift(d, -weekIdx(d));
// Gym sessions per week (by Monday), from workouts with at least one finished set.
function gymWeeks(days) {
  const m = {};
  for (const w of Object.values(days)) if (doneCount(w) > 0) { const k = monday(w.date); m[k] = (m[k] || 0) + 1; }
  return m;
}
// Weeks in a row with 2 gym sessions; the running week counts once it has 2.
function gymStreak(days, d) {
  const m = gymWeeks(days); let k = monday(d), n = 0;
  if ((m[k] || 0) < 2) k = shift(k, -7);
  while ((m[k] || 0) >= 2) { n++; k = shift(k, -7); }
  return n;
}
function maxGymStreak(days) {
  const ks = Object.keys(gymWeeks(days)).sort(); let best = 0;
  for (const k of ks) { let n = 0, x = k; while ((gymWeeks(days)[x] || 0) >= 2) { n++; x = shift(x, 7); } best = Math.max(best, n); }
  return best;
}
const BADGES = [
  ['first', 'Erstes Training', 'Der erste abgehakte Satz.'],
  ['t10', '10 Trainings', 'Zehn Einheiten im Gym.'],
  ['s4', '4 Wochen Serie', '4 Wochen hintereinander 2× Gym.'],
  ['k20', '20× Kickboxen', 'Zwanzig Kickbox-Trainings eingetragen.'],
  ['cyc', 'Ein ganzer Zyklus', '7 Wochen Training durchgezogen.'],
  ['t25', '25 Trainings', '25 Einheiten im Gym.'],
  ['s8', '8 Wochen Serie', '8 Wochen hintereinander 2× Gym.'],
  ['t50', '50 Trainings', '50 Einheiten im Gym.']
];
function badgesFor(days, kicks, cycle) {
  const n = Object.values(days).filter(w => doneCount(w) > 0).length, ms = maxGymStreak(days);
  const k = Object.values(kicks).filter(x => x && x.kind).length;
  const lastD = Object.values(days).filter(w => doneCount(w) > 0).map(w => w.date).sort().pop();
  const got = { first: n >= 1, t10: n >= 10, t25: n >= 25, t50: n >= 50, s4: ms >= 4, s8: ms >= 8, k20: k >= 20,
    cyc: !!(cycle && lastD && daysBetween(cycle, lastD) >= 42 && n >= 10) };
  return BADGES.filter(b => got[b[0]]).map(b => b[0]);
}

// Merge two whole documents (this device and a backup or the GitHub file). Per set, per day and
// per setting the newer change wins, as in the database sync.
function mergeDocs(a, b) {
  const out = { v: 1, app: 'timo', days: {}, kicks: {}, cycle: null, cycleUpdated: 0, prefs: normPrefs(null) };
  for (const d of [a, b]) {
    if (!d || typeof d !== 'object') continue;
    for (const raw of Object.values(d.days || {})) {
      const w = normalize(raw); if (!w) continue;
      const k = w.date + '_' + w.session; out.days[k] = out.days[k] ? merge(out.days[k], w) : w;
    }
    for (const raw of Object.values(d.kicks || {})) {
      const k = normKick(raw); if (!k) continue;
      if (!out.kicks[k.date] || k.t > out.kicks[k.date].t) out.kicks[k.date] = k;
    }
    if (isDate(d.cycle) && num(d.cycleUpdated) >= out.cycleUpdated) { out.cycle = d.cycle; out.cycleUpdated = num(d.cycleUpdated); }
    const p = normPrefs(d.prefs); if (p.updated >= out.prefs.updated) out.prefs = p;
  }
  return out;
}
// Clear all entries from one date to another with fresh times, so the clearing wins everywhere.
function clearRange(days, kicks, from, to, now) {
  const touched = [];
  for (const [k, w] of Object.entries(days)) {
    if (w.date < from || w.date > to) continue;
    for (const id of Object.keys(w.sets)) w.sets[id] = w.sets[id].map(() => ({ kg: null, reps: null, done: false, t: now }));
    w.feel = null; w.feelT = now; w.note = ''; w.noteT = now; w.updated = now;
    touched.push('w:' + k);
  }
  for (const [d, k] of Object.entries(kicks)) if (d >= from && d <= to && k.kind) { kicks[d] = { v: 1, date: d, kind: null, t: now }; touched.push('k:' + d); }
  return touched;
}

window.GYM = { NAMES, RETIRED, phaseAt, LEGS, normalize, merge, canon, nSets, target, secs, numKg, numReps, fmtKg, advice, warning, series, exportText, normPrefs, normKick, showN, PROG, ALT, SCHEMA, DEFAULT_WEEK, suggestFrom, RATES, gymStreak, badgesFor, BADGES, mergeDocs, clearRange };
if (!document.getElementById('v-a')) return; // loaded by a test, not the page

// ---------- state ----------
let state = { view: 'heute', days: {}, kicks: {}, cycle: null, cycleUpdated: 0, prefs: normPrefs(null) };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s && typeof s === 'object') {
    if (VIEWS.includes(s.view)) state.view = s.view;
    if (isDate(s.cycle)) { state.cycle = s.cycle; state.cycleUpdated = +s.cycleUpdated || 0; }
    for (const raw of Object.values(s.days || {})) { const w = normalize(raw); if (w && hasData(w)) state.days[w.date + '_' + w.session] = w; }
    for (const raw of Object.values(s.kicks || {})) { const k = normKick(raw); if (k) state.kicks[k.date] = k; }
    state.prefs = normPrefs(s.prefs);
  }
} catch (e) {}
try { localStorage.removeItem('gymplan-kb-v1'); } catch (e) {}
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

const wKey = s => today() + '_' + s;
const blank = s => ({ v: SCHEMA, date: today(), session: s, sets: {}, feel: null, feelT: 0, note: '', noteT: 0, alt: Object.assign({}, state.prefs.swaps), altT: 0, updated: 0 });
const peek = s => state.days[wKey(s)] || blank(s); // reads without creating an entry
function workout(s) { const k = wKey(s); return state.days[k] || (state.days[k] = blank(s)); }
// The sets shown today; stored sets beyond that (e.g. in a deload week) are kept, not cut.
function setsOf(w, i) {
  const x = PLAN[w.session][i], c = cycleWeek(), n = Math.max(showN(x.sets, c && c.week, x.k, phaseAt(w.date)), 1);
  const arr = w.sets[x.k] || (w.sets[x.k] = []);
  while (arr.length < n) arr.push({ kg: null, reps: null, done: false, t: 0 });
  return arr.slice(0, n);
}
// Earlier trainings, newest first; an exercise's last training is found by its id in either session.
const pastAll = () => Object.values(state.days).filter(w => w.date < today() && doneCount(w) > 0).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const lastWith = id => pastAll().find(w => setsFor(w, id).some(x => x && x.done));

// ---------- sync ----------
let db = null, uid = null, busy = false, flushTimer = null, retryDelay = 2000;
const pending = new Set(); // 'w:<key>', 'k:<date>', 'p', 'c'
const SYNC = document.getElementById('sync');
// Silent while everything is in order; a line appears only while changes are not yet synced.
const syncLabel = (ok, text) => { SYNC.hidden = ok || !text; SYNC.textContent = ok ? '' : text; };
const base = () => 'data/users/' + uid;
const plain = o => JSON.parse(JSON.stringify(o));

function queue(item) {
  saveLocal(); ghSoon();
  pending.add(item);
  clearTimeout(flushTimer); flushTimer = setTimeout(flush, 700);
}
function persist(k) { const w = state.days[k]; if (!w) return; w.updated = Date.now(); queue('w:' + k); }

// Writes what is pending: read the stored version, merge, write the merge. On failure the rest stays
// pending and is retried with a growing delay (2 s up to 60 s), and at once when back online.
async function flush() {
  if (!db || !uid || busy || !pending.size) return;
  busy = true;
  let failed = false;
  for (const item of [...pending]) {
    try {
      if (item.startsWith('w:')) {
        const k = item.slice(2), ref = db.doc(base() + '/lists/workouts/' + k);
        const snap = await ref.get();
        const merged = merge(state.days[k], snap.exists ? normalize(snap.data()) : null);
        state.days[k] = merged;
        await ref.set(plain(merged));
      } else if (item.startsWith('k:')) {
        const d = item.slice(2), ref = db.doc(base() + '/lists/kick/' + d);
        const snap = await ref.get(), r = snap.exists ? normKick(snap.data()) : null;
        if (r && r.t > num(state.kicks[d] && state.kicks[d].t)) state.kicks[d] = r;
        else await ref.set(plain(state.kicks[d]));
      } else if (item === 'p') {
        await db.doc(base() + '/prefs').set(plain(state.prefs));
      } else if (item === 'c') {
        await db.doc(base() + '/settings').set({ cycle: state.cycle, updated: state.cycleUpdated });
      }
      pending.delete(item);
    } catch (e) { failed = true; break; }
  }
  busy = false;
  saveLocal();
  if (failed) {
    syncLabel(false, 'Änderungen noch nicht abgeglichen, neuer Versuch läuft …');
    clearTimeout(flushTimer); flushTimer = setTimeout(flush, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 60000);
  } else {
    retryDelay = 2000;
    syncLabel(true, '');
    if (pending.size) { clearTimeout(flushTimer); flushTimer = setTimeout(flush, 300); }
  }
}

let firstW = true, firstK = true;
function applyWorkouts(snap) {
  if (snap.metadata && snap.metadata.fromCache) return;
  let changed = false;
  const seen = new Set();
  for (const d of snap.docs) {
    const raw = d.data(), r = normalize(raw);
    if (!r) continue;
    const k = r.date + '_' + r.session;
    seen.add(k);
    const merged = merge(state.days[k], r);
    if (canon(merged) !== canon(state.days[k])) { state.days[k] = merged; changed = true; }
    if (canon(merged) !== canon(r) || (raw.v || 1) < SCHEMA) pending.add('w:' + k);
  }
  if (firstW) { firstW = false; for (const k of Object.keys(state.days)) if (!seen.has(k) && hasData(state.days[k])) pending.add('w:' + k); }
  syncLabel(true, '');
  if (changed) { saveLocal(); renderAll(); }
  if (pending.size) flush();
}
function applyKicks(snap) {
  if (snap.metadata && snap.metadata.fromCache) return;
  let changed = false;
  const seen = new Set();
  for (const d of snap.docs) {
    const r = normKick(d.data());
    if (!r) continue;
    seen.add(r.date);
    const l = state.kicks[r.date];
    if (!l || r.t > l.t) { state.kicks[r.date] = r; changed = true; }
    else if (l.t > r.t) pending.add('k:' + r.date);
  }
  if (firstK) { firstK = false; for (const d of Object.keys(state.kicks)) if (!seen.has(d)) pending.add('k:' + d); }
  if (changed) { saveLocal(); renderHistory(); renderKickToday(); }
  if (pending.size) flush();
}

async function connect() {
  try {
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d || !u) return;
    const id = await u.id();
    if (!id) return;
    db = d; uid = id;
    try {
      const [set, pref] = await Promise.all([db.doc(base() + '/settings').get(), db.doc(base() + '/prefs').get()]);
      if (set.exists) {
        const r = set.data();
        if (r && isDate(r.cycle) && num(r.updated) >= (state.cycleUpdated || 0)) { state.cycle = r.cycle; state.cycleUpdated = num(r.updated); }
        else if (state.cycle) pending.add('c');
      } else if (state.cycle) pending.add('c');
      if (pref.exists) {
        const r = normPrefs(pref.data());
        if (r.updated >= state.prefs.updated) state.prefs = r; else pending.add('p');
      } else if (state.prefs.updated) pending.add('p');
      saveLocal(); renderAll();
    } catch (e) {}
    for (const [path, fn] of [['/lists/workouts', applyWorkouts], ['/lists/kick', applyKicks]]) {
      const col = db.collection(base() + path);
      if (typeof col.onSnapshot === 'function') col.onSnapshot(fn, () => syncLabel(false, 'Abgleich mit deinen anderen Geräten unterbrochen'));
      else fn(await col.get());
    }
    if (pending.size) flush();
  } catch (e) {}
}
addEventListener('online', () => { retryDelay = 2000; flush(); });

// ---------- cycle ----------
function ensureCycle() {
  if (state.cycle) return;
  const dates = Object.values(state.days).filter(w => doneCount(w) > 0).map(w => w.date).sort();
  state.cycle = dates[0] || today();
  state.cycleUpdated = Date.now();
  queue('c');
}
function cycleWeek() {
  if (!state.cycle) return null;
  const d = Math.max(0, daysBetween(state.cycle, today()));
  return { week: Math.floor(d / 7) % 7 + 1, round: Math.floor(d / 49) + 1 };
}
const lastTraining = () => Object.values(state.days).filter(w => doneCount(w) > 0 && w.date < today()).map(w => w.date).sort().pop();
function renderCycle() {
  const c = cycleWeek(), el = document.getElementById('cyc'), info = document.getElementById('cycInfo');
  const last = lastTraining(), gap = last ? daysBetween(last, today()) : 0;
  if (!c) { el.hidden = true; info.textContent = 'Der Zyklus startet mit deinem ersten abgehakten Satz.'; return; }
  el.hidden = false;
  el.classList.toggle('deload', c.week === 7);
  el.textContent = gap >= 14 ? 'Lange Pause: Zyklus neu starten?' :
    c.week === 7 ? 'Woche 7 von 7 · Deload: halbe Sätze' : 'Woche ' + c.week + ' von 7' + (c.week <= 2 ? ' · Einstieg' : ' · Aufbau');
  info.textContent = 'Zyklus ' + c.round + ', Woche ' + c.week + ' von 7. Gestartet am ' + fmtD(state.cycle) + '.' +
    (gap >= 14 ? ' Dein letztes Training ist ' + gap + ' Tage her. Nach einer langen Pause lohnt es sich, wieder bei Woche 1 zu beginnen.' : '');
}

// ---------- week plan ----------
function renderWeek() {
  const el = document.getElementById('week'), t = weekIdx(today());
  el.innerHTML = state.prefs.week.map((k, i) => {
    const cls = k === 'a' || k === 'b' ? ' gym' : k === 'rest' ? ' off' : k === 'opt' ? ' opt' : k === 'spar' ? ' spar' : '';
    return '<div class="day' + cls + (i === t ? ' today' : '') + '"><span class="d">' + DAYS[i] + '</span><b>' + esc(KINDS[k][0]) + (i === t ? ' <small>heute</small>' : '') + '</b><span class="s">' + esc(KINDS[k][1]) + '</span></div>';
  }).join('');
  const ed = document.getElementById('weekEdit');
  if (ed && !ed.contains(document.activeElement)) {
    ed.innerHTML = state.prefs.week.map((k, i) => '<label class="wsel"><span>' + DAYS[i] + '</span><select id="wd-' + i + '" data-wd="' + i + '">' +
      Object.keys(KINDS).map(o => '<option value="' + o + '"' + (o === k ? ' selected' : '') + '>' + esc(KINDS[o][0] + (o === 'a' || o === 'b' || o === 'rest' ? '' : ' · ' + KINDS[o][1])) + '</option>').join('') + '</select></label>').join('');
  }
  const snd = document.getElementById('sound');
  if (snd) snd.checked = state.prefs.sound;
}
function setPrefs(fn) { fn(state.prefs); state.prefs.updated = Date.now(); queue('p'); }

// ---------- today: what is on, with one big button ----------
const SHORT = { kb: 'Kick', spar: 'Sparring', opt: 'Kick?', a: 'Gym A', b: 'Gym B', run: 'Lauf', long: 'Lang', rest: 'Pause' };
const KICKBTN = '<div class="kickrow">' + Object.entries(KICK).map(([k, l]) => '<button class="kb" data-kick="' + k + '" aria-pressed="false">' + esc(l) + '</button>').join('') + '</div>';
function counts(s) {
  const w = peek(s); let tot = 0, done = 0;
  PLAN[s].forEach((x, i) => { const a = setsOf(w, i); tot += a.length; done += a.filter(y => y.done).length; });
  return [done, tot];
}
// The session that is due: the one trained longer ago.
function dueSession() {
  const last = s => (pastAll().find(w => w.session === s) || {}).date || '';
  return last('a') <= last('b') ? 'a' : 'b';
}
function nextGym() {
  for (let n = 1; n <= 7; n++) { const d = shift(today(), n), k = state.prefs.week[weekIdx(d)]; if (k === 'a' || k === 'b') return [d, k]; }
  return null;
}
function renderToday() {
  const el = document.getElementById('v-heute');
  if (!el) return;
  const d = today(), k = state.prefs.week[weekIdx(d)], gym = k === 'a' || k === 'b', c = cycleWeek();
  const when = '<span class="when">Heute · ' + esc(fmtD(d)) + '</span>';
  let h;
  if (gym) {
    const [done, tot] = counts(k), warn = warning(k, d, state.prefs.week), other = k === 'a' ? 'b' : 'a';
    h = '<div class="hero">' + when + '<h2>' + esc(INFO[k][0]) + '</h2><p>' + esc(INFO[k][1]) + ' · ' + PLAN[k].length + ' Übungen · ca. 60 min</p>' +

      (c && c.week === 7 ? '<p class="warn">Deload-Woche: halbe Sätze, gleiches Gewicht.</p>' : '') +
      (warn ? '<p class="warn">' + esc(warn) + '</p>' : '') +
      '<button class="go" data-focus="' + k + '">' + (reported(peek(k)) ? 'Erledigt · ansehen' : 'Training starten') + '</button>' +
      '<div class="links"><button class="lnk" data-view="' + k + '">Übungen als Liste</button><button class="lnk" data-focus="' + other + '">Lieber ' + esc(INFO[other][0]) + '</button></div></div>';
  } else {
    const m = YEAR.months.find(x => x.m === d.slice(0, 7)), first = YEAR.phases[0];
    const type = k === 'run' || k === 'long' ? 'run' : k === 'rest' ? 'rest' : 'kick';
    let extra = '';
    if (type === 'kick') extra = '<div class="lab2">Nach dem Training antippen:</div>' + KICKBTN + (k === 'spar' ? '<p class="note">Heute kein schweres Beintraining.</p>' : '');
    if (type === 'run') extra = '<p class="runtxt">' + esc(m ? (k === 'run' ? m.thu : m.sun) : first && d < first.from ? 'Der Laufplan startet am ' + fmtD(first.from) + '. Bis dahin 20 min locker oder frei.' : 'Locker laufen, so wie es sich gut anfühlt.') + '</p>';
    if (type === 'rest') extra = '<p class="note">Erholung gehört zum Training. Ein Spaziergang oder Dehnen reicht.</p>';
    const due = dueSession();
    h = '<div class="hero ' + type + '">' + when + '<h2>' + esc(KINDS[k][0]) + '</h2><p>' + esc(KINDS[k][1]) + '</p>' + extra + '</div>' +
      '<div class="also"><span>Doch ins Gym?</span>' + ['a', 'b'].map(s => '<button class="' + (s === due ? 'sug' : '') + '" data-focus="' + s + '">' + esc(INFO[s][0]) + (s === due ? ' · dran' : '') + '</button>').join('') + '</div>';
  }
  const ng = nextGym(), st = gymStreak(state.days, d), nb = badgesFor(state.days, state.kicks, state.cycle).length;
  h += '<button class="pills" data-erfolge><span><b>' + st + '</b> ' + (st === 1 ? 'Woche' : 'Wochen') + ' in Serie</span><span><b>' + nb + '</b> von ' + BADGES.length + ' Abzeichen</span></button>';
  el.innerHTML = h +
    (ng && !gym ? '<p class="nextg">Nächstes Gym: <b>' + esc(fmtD(ng[0]) + ' · ' + INFO[ng[1]][0]) + '</b></p>' : '') +
    '<div class="sec"><div class="lab">Deine Woche</div><div class="wk">' + state.prefs.week.map((x, i) =>
      '<div class="' + (x === 'a' || x === 'b' ? 'gym' : '') + (i === weekIdx(d) ? ' now' : '') + '"><span>' + DAYS[i] + '</span><b>' + esc(SHORT[x]) + '</b></div>').join('') + '</div></div>';
  renderKickToday();
}

// ---------- session view ----------
function lastBlock(s, i) {
  const c = cycleWeek(), a = advice(s, i, lastWith(PLAN[s][i].k), c && c.week, phaseAt(today()));
  if (!a) return '';
  return '<div class="last">Letztes Mal (' + esc(fmtD(a.date)) + (a.alt ? ', Alternative' : '') + '): ' + a.done + '/' + a.n + ' Sätze' +
    (a.kgs.length ? ' · ' + esc(a.kgs.map(fmtKg).join(' / ')) + ' kg' : '') +
    (a.reps.length ? ' · ' + esc(a.reps.join(' / ')) + ' ' + esc(a.unit) : '') +
    (a.tip ? '<b>' + esc(a.tip) + '</b>' : '') + '</div>';
}
function lastVal(s, i, j, f) {
  const id = PLAN[s][i].k, past = lastWith(id), x = past && setsFor(past, id)[j];
  return x && x[f] != null ? (f === 'kg' ? fmtKg(x.kg) : String(x.reps)) : '';
}
function isEditing(el) { const a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && el.contains(a); }

function setsText(x, d) { const c = cycleWeek(); return Math.max(showN(x.sets, c && c.week, x.k, phaseAt(d)), 1) + x.sets.replace(/^\d+/, ''); }
// The weight to use today for an exercise, from its last two reports.
function suggestion(x, d) {
  const id = x.k, hist = Object.values(state.days).filter(w => w.date < d && setsFor(w, id).some(y => y && y.done)).sort((p, q) => (p.date < q.date ? 1 : -1));
  const rep = w => { if (!w) return null; const y = setsFor(w, id).find(z => z && z.done); return { kg: y.kg, r: y.r || 'passt' }; };
  const c = cycleWeek();
  return suggestFrom(PROG[id], rep(hist[0]), rep(hist[1]), c && c.week, LEGS.includes(id) && legPhase(phaseAt(d)));
}
const reported = w => PLAN[w.session].some(x => setsFor(w, x.k).some(y => y && y.r));
// The list for the gym: everything at a glance, nothing to tap during the training.
function renderSession(s) {
  const el = document.getElementById('v-' + s);
  if (!el) return;
  const d = today(), w = peek(s), c = cycleWeek(), warn = warning(s, d, state.prefs.week), done = reported(w);
  el.innerHTML = '<button class="back" data-view="heute">← Heute</button>' +
    '<div class="head"><h2>' + esc(INFO[s][0]) + '</h2><p class="sub">' + esc(INFO[s][1]) + ' · ca. 60 min · Pausen nach Gefühl</p></div>' +
    (c && c.week === 7 ? '<p class="warn">Deload-Woche: halbe Sätze, gleiches Gewicht.</p>' : '') +
    (warn ? '<p class="warn">' + esc(warn) + '</p>' : '') +
    (done ? '<p class="okline">✓ Heute erledigt. Die Gewichte unten gelten fürs nächste Mal.</p>' : '') +
    '<details class="gx warm"><summary><span class="gn">Aufwärmen · 10 min</span></summary><ol class="wl">' +
      ['5 min Velo oder Rudergerät', '10 Hüftkreise pro Seite', 'World’s Greatest Stretch, 5 pro Seite', 'An jedem Gerät 1 leichter Satz, wenn es sich steif anfühlt'].map(t => '<li>' + esc(t) + '</li>').join('') + '</ol></details>' +
    '<ol class="glist">' + PLAN[s].map((x, i) => {
      const sg = suggestion(x, done ? shift(d, 1) : d), alt = !!state.prefs.swaps[x.k], dev = state.prefs.dev[x.k];
      const kg = PROG[x.k] && PROG[x.k].step ? (sg.kg != null ? fmtKg(sg.kg) + ' kg' : 'Gewicht wählen') : 'ohne Gewicht';
      return '<li><details class="gx"><summary><span class="gimg" aria-hidden="true">' + (ART[x.k] || '') + '</span><span class="gtx">' +
        '<span class="gn">' + (i + 1) + '. ' + esc(alt ? ALT[x.k] : x.name) + '</span>' +
        '<span class="gm"><b>' + esc(kg) + '</b>' + (sg.up > 0 ? ' <em class="up">↑</em>' : sg.up < 0 ? ' <em class="dn">↓</em>' : '') + ' · ' + esc(setsText(x, d)) + '</span></span>' +
        (dev ? '<span class="gdev">' + esc(dev) + '</span>' : '') + '</summary><div class="gbody">' +
        (sg.tip ? '<p class="tip2">' + esc(sg.tip) + '</p>' : '') +
        '<p>' + esc(x.why) + '</p><ul>' + x.cues.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
        '<div class="grow"><button class="btn2 sm" data-swap2="' + x.k + '">' + (alt ? 'Zurück zu: ' + esc(x.name) : 'Gerät besetzt? ' + esc(ALT[x.k])) + '</button>' +
        '<label class="devl">Gerät-Nr.<input data-dev="' + x.k + '" value="' + esc(dev || '') + '" maxlength="8" placeholder="z. B. A4" autocomplete="off" autocapitalize="characters"></label></div>' +
        '</div></details></li>';
    }).join('') + '</ol>' +
    '<button class="go" data-report="' + s + '">' + (done ? 'Ergebnis ändern' : 'Training fertig') + '</button>' +
    '<p class="empty" style="text-align:center;margin-top:8px">Am Schluss kurz markieren, was zu leicht oder zu schwer war.</p>';
}
function progress() {}

// ---------- history ----------
function renderKickToday() {
  const k = state.kicks[today()], cur = k && k.kind;
  document.querySelectorAll('[data-kick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kick === cur));
}
function renderHistory() {
  const items = Object.values(state.days).filter(w => doneCount(w) > 0 || w.feel || w.note).map(w => ({ date: w.date, w }))
    .concat(Object.values(state.kicks).filter(k => k.kind).map(k => ({ date: k.date, k })))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.k ? 1 : -1));
  const el = document.getElementById('hist');
  if (!items.length) { el.innerHTML = '<p class="empty">Noch keine Trainings gespeichert. Hak in Einheit A oder B deine Sätze ab, dann erscheinen sie hier.</p>'; return; }
  el.innerHTML = items.slice(0, 80).map(({ w, k }) => {
    if (k) return '<div class="wo kick"><div class="kh"><b>' + esc(fmtD(k.date)) + ' · Kickboxen</b><span>' + esc(KICK[k.kind]) + '</span></div></div>';
    const tot = setCount(w);
    const lines = orderOf(w).map(id => {
      const arr = setsFor(w, id).filter(y => y && y.done);
      if (!arr.length) return '';
      const kgs = arr.map(y => y.kg).filter(v => v != null), reps = arr.map(y => y.reps).filter(v => v != null);
      return '<li><b>' + esc(w.alt[id] ? ALT[id] : NAMES[id]) + '</b>: ' + arr.length + ' Sätze' + (kgs.length ? ' · ' + esc(kgs.map(fmtKg).join(' / ')) + ' kg' : '') +
        (reps.length ? ' · ' + esc(reps.join(' / ')) + ' ' + esc(target(SETS[id]).unit) : '') + '</li>';
    }).join('');
    return '<details class="wo"><summary><b>' + esc(fmtD(w.date)) + ' · Einheit ' + (w.session === 'a' ? 'A' : 'B') + '</b><em>' + doneCount(w) + '/' + tot + '</em><span>' + esc(INFO[w.session][1]) +
      (w.feel ? ' · Gefühl: ' + esc(FEEL[w.feel]) : '') + '</span></summary><ul>' + lines + (w.note ? '<li class="nt">«' + esc(w.note) + '»</li>' : '') + '</ul></details>';
  }).join('');
  drawChart();
}

// ---------- progress chart ----------
function fillChartSelect() {
  const sel = document.getElementById('chartEx');
  if (!sel || sel.options.length) return;
  const old = Object.keys(RETIRED).filter(id => Object.values(state.days).some(w => w.sets[id] && w.sets[id].some(x => x.done)));
  sel.innerHTML = ['a', 'b'].map(s => '<optgroup label="Einheit ' + s.toUpperCase() + '">' + PLAN[s].map(x => '<option value="' + x.k + '">' + esc(x.name) + '</option>').join('') + '</optgroup>').join('') +
    (old.length ? '<optgroup label="Frühere Übungen">' + old.map(id => '<option value="' + id + '">' + esc(NAMES[id]) + '</option>').join('') + '</optgroup>' : '');
  sel.value = 'squat';
}
function drawChart() {
  const svg = document.getElementById('chart'), sel = document.getElementById('chartEx'), cap = document.getElementById('chartCap');
  if (!svg || !sel || !sel.value) return;
  const id = sel.value;
  const pts = series(state.days, id);
  const useKg = pts.some(p => p.kg != null), key = useKg ? 'kg' : 'reps';
  const data = pts.filter(p => p[key] != null);
  const W = Math.max(svg.clientWidth, 260), H = 200, L = 40, R = 14, T = 14, B = 30;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  const unit = useKg ? 'kg' : target(SETS[id]).unit;
  if (data.length < 1) {
    svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle" class="ct">Noch keine Werte für diese Übung</text>';
    cap.textContent = 'Trag Gewicht oder Wiederholungen ein, dann entsteht hier deine Kurve.';
    return;
  }
  const vals = data.map(p => p[key]);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (lo === hi) { lo = Math.max(0, lo - 5); hi = hi + 5; }
  const x = i => data.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (data.length - 1);
  const y = v => T + (hi - v) * (H - T - B) / (hi - lo);
  const fmt = v => useKg ? fmtKg(v) : String(v);
  let g = '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" class="ax"></line>';
  g += '<text x="' + (L - 6) + '" y="' + (y(hi) + 4) + '" text-anchor="end" class="ct">' + esc(fmt(hi)) + '</text><text x="' + (L - 6) + '" y="' + (y(lo) + 4) + '" text-anchor="end" class="ct">' + esc(fmt(lo)) + '</text>';
  g += '<text x="' + x(0) + '" y="' + (H - 8) + '" text-anchor="' + (data.length === 1 ? 'middle' : 'start') + '" class="ct">' + esc(fmtShort(data[0].date)) + '</text>';
  if (data.length > 1) g += '<text x="' + x(data.length - 1) + '" y="' + (H - 8) + '" text-anchor="end" class="ct">' + esc(fmtShort(data[data.length - 1].date)) + '</text>';
  if (data.length > 1) g += '<polyline points="' + data.map((p, i) => x(i) + ',' + y(p[key])).join(' ') + '" class="ln"></polyline>';
  g += data.map((p, i) => '<circle cx="' + x(i) + '" cy="' + y(p[key]) + '" r="5" class="' + (p.alt ? 'pa' : 'pt') + '"><title>' + esc(fmtD(p.date) + ': ' + fmt(p[key]) + ' ' + unit + (p.alt ? ' (Alternative)' : '')) + '</title></circle>').join('');
  svg.innerHTML = g;
  const first = data[0][key], last = data[data.length - 1][key], diff = last - first;
  cap.textContent = data.length === 1 ? 'Erster Wert: ' + fmt(last) + ' ' + unit + '.' :
    (diff > 0 ? '+' + fmt(diff) + ' ' + unit + ' seit ' + fmtD(data[0].date) : diff < 0 ? fmt(diff) + ' ' + unit + ' seit ' + fmtD(data[0].date) : 'Gleich wie am ' + fmtD(data[0].date)) +
    ' · bester Wert pro Training' + (data.some(p => p.alt) ? ' · hohle Punkte = Alternative' : '');
}

// ---------- year plan ----------
function renderYear() {
  const el = document.getElementById('v-jahr');
  if (!el || !YEAR.race.date) return;
  const d = today(), left = daysBetween(d, YEAR.race.date), ph = phaseAt(d);
  const cur = YEAR.phases.find(p => p.id === ph), first = YEAR.phases[0];
  const month = YEAR.months.find(m => m.m === d.slice(0, 7)) || (d < YEAR.months[0].m ? YEAR.months[0] : null);
  const total = daysBetween(first.from, YEAR.race.date) || 1;
  const bar = YEAR.phases.map(p => {
    const w = (daysBetween(p.from, p.to) + 1) / (total + 1) * 100;
    return '<div class="ph' + (p.id === ph ? ' on' : '') + '" style="width:' + w.toFixed(2) + '%"><span>' + esc(p.name) + '</span></div>';
  }).join('');
  const pos = Math.min(Math.max(daysBetween(first.from, d) / total * 100, 0), 100);
  el.innerHTML = '<div class="head"><h2>Halbmarathon</h2><p>' + esc(YEAR.race.name + ' · So 24.10.2027 · ' + YEAR.race.goal) + '</p></div>' +
    '<div class="sec yr"><div class="cd"><b>' + (left > 0 ? left : 0) + '</b><span>' + (left > 0 ? 'Tage bis zum Lauf' : left === 0 ? 'Heute ist Renntag!' : 'Geschafft') + '</span></div>' +
    '<div class="tl" aria-hidden="true">' + bar + (d >= first.from && left >= 0 ? '<i style="left:' + pos.toFixed(1) + '%"></i>' : '') + '</div>' +
    '<p class="note">' + (cur ? 'Jetzt: <b>' + esc(cur.name) + '</b> bis ' + esc(fmtD(cur.to)) : d < first.from ? 'Start der Grundlage am ' + esc(fmtD(first.from)) : 'Nach dem Lauf: 2 Wochen locker, dann wieder voll ins Gym.') + '</p></div>' +
    (month ? '<div class="sec"><div class="lab">Laufen im ' + esc(month.label) + '</div><div class="runs"><div><span>Donnerstag</span><b>' + esc(month.thu) + '</b></div><div><span>Sonntag</span><b>' + esc(month.sun) + '</b></div></div>' +
      '<p class="note">Jede 4. Woche etwa ein Drittel kürzer. Locker heisst: Du kannst noch ganze Sätze reden.</p></div>' : '') +
    (cur ? '<div class="sec"><div class="lab">Diese Phase</div><ul class="list"><li><b>Laufen:</b> ' + esc(cur.run) + '</li><li><b>Gym:</b> ' + esc(cur.gym) + '</li><li><b>Kickboxen:</b> ' + esc(cur.kick) + '</li></ul></div>' : '') +
    '<div class="sec"><div class="lab">Alle Phasen</div>' + YEAR.phases.map(p => '<details class="pd"' + (p.id === ph ? ' open' : '') + '><summary><b>' + esc(p.name) + '</b><span>' + esc(fmtShort(p.from) + ' – ' + fmtShort(p.to)) + '</span></summary><ul class="list"><li><b>Laufen:</b> ' + esc(p.run) + '</li><li><b>Gym:</b> ' + esc(p.gym) + '</li><li><b>Kickboxen:</b> ' + esc(p.kick) + '</li></ul></details>').join('') + '</div>' +
    '<div class="sec"><div class="lab">Lauf-Plan pro Monat</div><div class="mt">' + YEAR.months.map(m => '<div class="mr' + (month && m.m === month.m ? ' on' : '') + '"><b>' + esc(m.label) + '</b><span><i>Do</i> ' + esc(m.thu) + '</span><span><i>So</i> ' + esc(m.sun) + '</span></div>').join('') + '</div></div>' +
    '<div class="sec"><div class="lab">Regeln fürs Laufen</div><ul class="list">' + YEAR.rules.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
    '<p class="note">Läufe zeichnest du am besten mit einer Lauf-App oder Uhr auf. Hier im Plan steht, was dran ist.</p></div>';
}

function renderBadges() {
  const el = document.getElementById('badges');
  if (!el) return;
  const got = badgesFor(state.days, state.kicks, state.cycle);
  el.innerHTML = BADGES.map(b => { const ok = got.includes(b[0]); return '<div class="badge' + (ok ? ' ok' : '') + '"><span class="medal" aria-hidden="true">' + (ok ? '✓' : '') + '</span><b>' + esc(b[1]) + '</b><span>' + esc(b[2]) + '</span>' + (ok ? '' : '<span class="sr"> (noch offen)</span>') + '</div>'; }).join('');
}
function renderAll() { const cs = document.getElementById('chartEx'); if (cs && !cs.contains(document.activeElement)) { const v = cs.value; cs.innerHTML = ''; fillChartSelect(); if (v && [...cs.options].some(o => o.value === v)) cs.value = v; } renderWeek(); renderSession('a'); renderSession('b'); renderHistory(); renderCycle(); renderKickToday(); renderYear(); renderToday(); renderBadges(); renderGh(); }

// ---------- tabs ----------
const TABS = TABV.map(v => document.getElementById('t-' + v));
function show(v, focus) {
  if (!VIEWS.includes(v)) v = 'heute';
  state.view = v; saveLocal();
  const tv = TABV.includes(v) ? v : 'heute';
  VIEWS.forEach(id => { document.getElementById('v-' + id).hidden = id !== v; });
  TABV.forEach((id, n) => { TABS[n].setAttribute('aria-selected', id === tv); TABS[n].tabIndex = id === tv ? 0 : -1; });
  if (focus) TABS[TABV.indexOf(tv)].focus();
  if (v === 'verlauf') { renderHistory(); }
  if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
}
document.querySelector('[role=tablist]').addEventListener('keydown', e => {
  const n = Math.max(TABV.indexOf(state.view), 0);
  const to = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: TABV.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  show(TABV[(to + TABV.length) % TABV.length], true);
});

// ---------- sound ----------
let ac = null;
function unlockAudio() {
  try {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}
addEventListener('pointerdown', unlockAudio, { capture: true });
function beep(times, freq) {
  try { navigator.vibrate && navigator.vibrate(times === 1 ? 200 : [200, 100, 200, 100, 200].slice(0, times * 2 - 1)); } catch (e) {}
  if (!state.prefs.sound || !ac) return;
  try {
    for (let n = 0; n < times; n++) {
      const t0 = ac.currentTime + n * 0.28, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = freq || 880;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.22);
    }
  } catch (e) {}
}

// ---------- timer: rest pauses and the round finisher ----------
// A timer is a list of phases; each phase has a length and a label. A rest pause is one phase.
let phases = [], ph = 0, end = 0, tick = null;
const T = document.getElementById('timer'), TT = document.getElementById('tt'), TL = document.getElementById('tl'), TR = document.getElementById('tr'), LIVE = document.getElementById('tlive');
const fmtT = s => Math.floor(s / 60) + ':' + pad(s % 60);
const say = t => { LIVE.textContent = ''; setTimeout(() => { LIVE.textContent = t; }, 50); }; // start, changes and end only
function setPhase(i) {
  ph = i; const p = phases[i];
  end = Date.now() + p.len * 1000;
  T.classList.remove('end'); T.classList.toggle('work', !!p.work);
  TL.textContent = p.label; TR.textContent = p.round || '';
  say(p.label + (p.round ? ', ' + p.round : ''));
}
function draw() {
  const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  TT.textContent = fmtT(left);
  if (left > 0) return;
  if (ph + 1 < phases.length) { setPhase(ph + 1); beep(phases[ph].work ? 2 : 1, phases[ph].work ? 1040 : 660); draw(); return; }
  clearInterval(tick); tick = null;
  T.classList.remove('work'); T.classList.add('end');
  const fin = phases.length > 1;
  TL.textContent = fin ? 'Finisher geschafft!' : 'Weiter mit dem nächsten Satz'; TR.textContent = '';
  say(fin ? 'Finisher geschafft.' : 'Pause vorbei. Weiter mit dem nächsten Satz.');
  beep(3, 880);
}
function run(list) {
  phases = list; T.hidden = false;
  setPhase(0);
  clearInterval(tick); tick = setInterval(draw, 200); draw();
}
const startRest = (s, name) => run([{ len: s, label: 'Pause · ' + name }]);
function startFinisher() {
  const list = [{ len: 10, label: 'Gleich gehts los' }];
  for (let r = 1; r <= 6; r++) {
    list.push({ len: 30, label: 'Vollgas!', work: true, round: 'Runde ' + r + ' / 6' });
    if (r < 6) list.push({ len: 30, label: 'Locker', round: 'Runde ' + r + ' / 6' });
  }
  run(list);
}
document.getElementById('tplus').onclick = () => {
  if (!tick) { run([{ len: 15, label: 'Pause' }]); return; }
  end += 15000; draw();
};
document.getElementById('tstop').onclick = () => { clearInterval(tick); tick = null; T.hidden = true; T.classList.remove('work'); say('Timer gestoppt.'); };


// ---------- the report after training: one screen, defaults to «passt» ----------
const FX = document.getElementById('focus');
const BG = [...document.querySelectorAll('body > header, body > nav, body > main, #timer')]; // inert while the report is open
const RLAB = { aus: 'Ausgelassen', leicht: 'Zu leicht', passt: 'Passt', schwer: 'Zu schwer' };
let F = null;
function openReport(s) {
  if (!FX || !PLAN[s]) return;
  const d = today(), w = peek(s);
  const rows = PLAN[s].map(x => {
    const y = setsFor(w, x.k).find(z => z && z.r);
    const sg = suggestion(x, d);
    return { id: x.k, kg: y ? y.kg : sg.kg, r: y ? y.r : 'passt' };
  });
  F = { s, rows, saved: false, opener: document.activeElement, before: badgesFor(state.days, state.kicks, state.cycle) };
  FX.hidden = false; document.body.classList.add('fx-open'); BG.forEach(el => { el.inert = true; });
  renderReport();
}
function closeFocus() {
  if (!F) return;
  const op = F.opener;
  F = null; FX.hidden = true; FX.innerHTML = ''; document.body.classList.remove('fx-open'); BG.forEach(el => { el.inert = false; });
  renderAll();
  if (op && document.contains(op)) op.focus();
}
function renderReport(keep) {
  if (!F) return;
  const s = F.s;
  let body;
  if (!F.saved) {
    body = '<div class="fx-main rpt"><h2 id="fxName">Wie lief’s?</h2><p class="sub">Alles steht auf «Passt». Tippe nur an, was anders war.</p>' +
      F.rows.map((r, i) => {
        const x = PLAN[s].find(e => e.k === r.id), step = PROG[r.id] && PROG[r.id].step;
        return '<div class="rrow' + (r.r === 'aus' ? ' off' : '') + '"><div class="rhead"><b>' + esc(state.prefs.swaps[r.id] ? ALT[r.id] : x.name) + '</b>' +
          (step && r.r !== 'aus' ? '<span class="rkg"><button class="rpm" data-f="minus" data-i="' + i + '" aria-label="Gewicht weniger">−</button><label class="rkgl"><input class="rkgin" data-ki="' + i + '" inputmode="decimal" autocomplete="off" value="' + (r.kg != null ? fmtKg(r.kg) : '') + '" placeholder="–" aria-label="Gewicht in kg für ' + esc(x.name) + '"> kg</label><button class="rpm" data-f="plus" data-i="' + i + '" aria-label="Gewicht mehr">+</button></span>' : '') +
          '</div><div class="rseg" role="radiogroup" aria-label="' + esc(x.name) + '">' +
          ['aus', 'leicht', 'passt', 'schwer'].map(v => '<button role="radio" aria-checked="' + (r.r === v) + '" data-f="rate" data-i="' + i + '" data-v="' + v + '">' + RLAB[v] + '</button>').join('') + '</div></div>';
      }).join('') +
      '<button class="fx-go" data-f="save" data-autofocus>Speichern</button><button class="fx-link" data-f="close">Abbrechen</button></div>';
  } else {
    const d = shift(today(), 1), ups = PLAN[s].filter(x => suggestion(x, d).up > 0);
    const fresh = badgesFor(state.days, state.kicks, state.cycle).filter(b => !F.before.includes(b)), st = gymStreak(state.days, today());
    body = '<div class="fx-main fx-fin"><div class="fx-big">Gespeichert</div><p>' + esc(INFO[s][0]) + (st ? ' · ' + st + ' ' + (st === 1 ? 'Woche' : 'Wochen') + ' in Serie' : '') + '</p>' +
      (ups.length ? '<div class="ups"><b>Nächstes Mal schwerer:</b><ul>' + ups.map(x => '<li>' + esc(x.name) + ': ' + fmtKg(suggestion(x, d).kg) + ' kg</li>').join('') + '</ul></div>' : '<p>Nächstes Mal gleiche Gewichte.</p>') +
      fresh.map(id => { const b = BADGES.find(z => z[0] === id); return '<div class="newb"><span aria-hidden="true">✓</span><b>Neues Abzeichen: ' + esc(b[1]) + '</b><span>' + esc(b[2]) + '</span></div>'; }).join('') +
      '<button class="fx-go" data-f="close" data-autofocus>Fertig</button></div>';
  }
  FX.innerHTML = '<div class="fx-in"><div class="fx-top"><button class="fx-x" data-f="close" aria-label="Schliessen">✕</button><span class="fx-cnt" style="flex:1;text-align:center;max-width:none">' + esc(INFO[s][0]) + '</span><span style="width:48px"></span></div>' + body + '</div>';
  const el = (keep && FX.querySelector(keep)) || FX.querySelector('[data-autofocus]');
  if (el) el.focus({ preventScroll: true });
}
function saveReport() {
  const s = F.s, d = today(), w = workout(s), now = Date.now(), c = cycleWeek();
  for (const r of F.rows) {
    const x = PLAN[s].find(e => e.k === r.id), n = Math.max(showN(x.sets, c && c.week, x.k, phaseAt(d)), 1);
    w.sets[r.id] = Array.from({ length: n }, () => r.r === 'aus' ? { kg: null, reps: null, done: false, t: now, r: 'aus' } : { kg: r.kg, reps: null, done: true, t: now, r: r.r });
  }
  w.updated = now;
  ensureCycle(); persist(wKey(s)); renderCycle();
  F.saved = true; renderReport();
}
function focusAction(b) {
  const a = b.dataset.f, i = +b.dataset.i;
  if (a === 'close') return closeFocus();
  if (a === 'save') return saveReport();
  const r = F.rows[i];
  if (!r) return;
  if (a === 'rate') { r.r = b.dataset.v; return renderReport('[data-f="rate"][data-i="' + i + '"][data-v="' + r.r + '"]'); }
  if (a === 'plus' || a === 'minus') {
    const step = PROG[r.id].step, v = r.kg;
    r.kg = a === 'plus' ? (v == null ? step : Math.round((v + step) * 100) / 100) : (v == null || v - step <= 0 ? null : Math.round((v - step) * 100) / 100);
    return renderReport('[data-f="' + a + '"][data-i="' + i + '"]');
  }
}
document.addEventListener('keydown', e => {
  if (!F) return;
  if (e.key === 'Escape') { e.preventDefault(); closeFocus(); return; }
  if (e.key === 'Tab') {
    const f = [...FX.querySelectorAll('button,input')];
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

// ---------- backup file, optional GitHub sync, and resetting today or this week ----------
const docNow = () => ({ v: 1, app: 'timo', days: state.days, kicks: state.kicks, cycle: state.cycle, cycleUpdated: state.cycleUpdated, prefs: state.prefs });
function takeDoc(m) {
  state.days = {}; for (const [k, w] of Object.entries(m.days)) if (hasData(w)) state.days[k] = w;
  state.kicks = m.kicks; state.cycle = m.cycle; state.cycleUpdated = m.cycleUpdated; state.prefs = m.prefs;
  saveLocal(); renderAll();
}
async function exportData() {
  const name = 'trainingsplan-sicherung-' + today() + '.json', msg = document.getElementById('bkMsg');
  const file = new File([JSON.stringify(Object.assign(docNow(), { exported: new Date().toISOString() }))], name, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Trainingsplan: Sicherung' }); msg.textContent = 'Sicherung geteilt.'; return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  msg.textContent = 'Sicherung «' + name + '» gespeichert.';
}
function importFile(f) {
  const msg = document.getElementById('bkMsg');
  if (!f) return;
  if (f.size > 5e6) { msg.textContent = 'Die Datei ist zu gross.'; return; }
  const r = new FileReader();
  r.onload = () => {
    let d = null; try { d = JSON.parse(r.result); } catch (e) {}
    if (!d || d.app !== 'timo') { msg.textContent = 'Das ist keine Sicherung dieser App.'; return; }
    const before = Object.keys(state.days).length;
    takeDoc(mergeDocs(docNow(), d));
    for (const k of Object.keys(state.days)) pending.add('w:' + k);
    for (const k of Object.keys(state.kicks)) pending.add('k:' + k);
    pending.add('p'); pending.add('c'); if (db) flush(); ghSoon();
    msg.textContent = 'Sicherung übernommen: ' + (Object.keys(state.days).length - before) + ' neue Trainings, bestehende zusammengeführt.';
  };
  r.readAsText(f);
}
// GitHub: a file in a private repo, with the person's own key kept only on this device.
const GHKEY = 'gymplan-gh', INCLAUDE = !!(window.claude && window.claude.use);
let gh = null, ghTimer = null, ghBusy = false, ghAgain = false;
try { const g = JSON.parse(localStorage.getItem(GHKEY) || 'null'); if (g && g.repo && g.file && g.token) gh = g; } catch (e) {}
const saveGh = () => { try { if (gh) localStorage.setItem(GHKEY, JSON.stringify(gh)); else localStorage.removeItem(GHKEY); } catch (e) {} };
const b64e = t => btoa(unescape(encodeURIComponent(t)));
const b64d = t => decodeURIComponent(escape(atob(t.replace(/\s/g, ''))));
const hhmm = () => new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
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
function ghSoon() { if (!gh || INCLAUDE) return; clearTimeout(ghTimer); ghTimer = setTimeout(ghSync, 4000); }
function ghErr(st) { return st === 401 ? 'Schlüssel ungültig oder abgelaufen.' : st === 403 ? 'Der Schlüssel darf in diesem Repo nicht schreiben.' : st === 404 ? 'Repo nicht gefunden, oder der Schlüssel hat keinen Zugriff.' : 'GitHub meldet Fehler ' + st + '.'; }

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
}const ghReq = (method, body) => fetch('https://api.github.com/repos/' + gh.repo + '/contents/' + encodeURIComponent(gh.file), {
  method, cache: 'no-store', body: body ? JSON.stringify(body) : undefined,
  headers: Object.assign({ Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' }, body ? { 'Content-Type': 'application/json' } : {}) });
async function ghSync() {
  if (!gh || INCLAUDE) return;
  if (ghBusy) { ghAgain = true; return; }
  ghBusy = true; ghStatus('Gleiche ab …'); setDot('busy'); let ok = false;
  try {
    for (let n = 0; n < 3; n++) {
      const r = await ghReq('GET');
      let remote = null, sha;
      if (r.ok) { const j = await r.json(); sha = j.sha; try { remote = JSON.parse(b64d(j.content || '')); } catch (e) {} }
      else if (r.status !== 404) throw new Error(await ghWhy(r.status));
      const m = mergeDocs(docNow(), remote && remote.app === 'timo' ? remote : null);
      const same = remote && JSON.stringify(mergeDocs(remote, null)) === JSON.stringify(m);
      takeDoc(m);
      if (same) { ghStatus('Alles abgeglichen · ' + hhmm()); ok = true; break; }
      const p = await ghReq('PUT', Object.assign({ message: 'Timo: Abgleich', content: b64e(JSON.stringify(m)) }, sha ? { sha } : {}));
      if (p.ok) { ghStatus('Gespeichert · ' + hhmm()); ok = true; break; }
      if (p.status === 409 || p.status === 422) continue;
      throw new Error(await ghWhy(p.status));
    }
  } catch (e) { ghStatus(e instanceof TypeError ? 'Kein Internet. Ich versuche es später nochmals.' : e.message); }
  setDot(ok ? 'ok' : 'err');
  ghBusy = false;
  if (ghAgain) { ghAgain = false; ghSoon(); }
}
function renderGh() {
  const el = document.getElementById('ghsync');
  if (!el) return;
  if (INCLAUDE) { el.hidden = true; return; }
  el.innerHTML = '<h2>Abgleich über GitHub (Test)</h2>' + (gh
    ? '<p class="empty">Verbunden mit <b>' + esc(gh.repo) + '</b>, Datei <b>' + esc(gh.file) + '</b>.</p><p class="empty" id="ghMsg" role="status" style="font-size:14px;margin-top:6px">' + esc(gh.msg || '') + '</p><button class="btn2" data-gh="sync">Jetzt abgleichen</button> <button class="lnk" data-gh="off">Trennen</button>'
    : '<p class="empty">Speichert deine Trainings in einer Datei in einem privaten GitHub-Repo, damit sie auf jedem Gerät gleich sind. Den Schlüssel gibst du einmal pro Gerät ein, er bleibt auf dem Gerät.</p>' +
      '<label class="fl">Repo<input id="ghRepo" value="tline09/gymplan-daten" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="fl">Datei<input id="ghFile" value="timo.json" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="fl">Schlüssel (Fine-grained Token)<input id="ghToken" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label>' +
      '<button class="btn2" data-gh="on">Verbinden</button><p class="empty" id="ghMsg" role="status" style="font-size:14px;margin-top:8px"></p>');
}
function ghAction(a) {
  if (a === 'on') {
    const repo = document.getElementById('ghRepo').value.trim(), file = document.getElementById('ghFile').value.trim(), token = document.getElementById('ghToken').value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+\.json$/.test(file) || token.length < 20) { document.getElementById('ghMsg').textContent = 'Bitte Repo (name/repo), Datei (….json) und Schlüssel prüfen.'; return; }
    gh = { repo, file, token, msg: '' }; saveGh(); renderGh(); ghSync();
  } else if (a === 'sync') ghSync();
  else if (a === 'off') { gh = null; saveGh(); renderGh(); setDot('off'); }
}
let fixWhat = '';
function doReset() {
  const d = today(), from = fixWhat === 'day' ? d : shift(d, -weekIdx(d));
  const touched = clearRange(state.days, state.kicks, from, d, Date.now());
  touched.forEach(x => pending.add(x));
  saveLocal(); if (db) { clearTimeout(flushTimer); flushTimer = setTimeout(flush, 300); } ghSoon();
  renderAll();
  document.getElementById('fixMsg').textContent = touched.length ? 'Zurückgesetzt.' : 'Da war nichts eingetragen.';
}

// ---------- copy history ----------
async function copyHistory() {
  const text = exportText(state.days, state.kicks), msg = document.getElementById('copyMsg'), box = document.getElementById('copyBox');
  try {
    await navigator.clipboard.writeText(text);
    msg.textContent = 'Kopiert. In Excel oder Google Sheets einfügen, Trennzeichen: Semikolon.';
    box.hidden = true;
  } catch (e) {
    box.hidden = false; box.value = text; box.focus(); box.select();
    msg.textContent = 'Automatisches Kopieren ist hier gesperrt. Der Text ist markiert: jetzt kopieren.';
  }
}

// ---------- events ----------
document.addEventListener('click', e => {
  const t = e.target;
  const rpb = t.closest('[data-report]');
  if (rpb) { openReport(rpb.dataset.report); return; }
  const sw2 = t.closest('[data-swap2]');
  if (sw2) { const id = sw2.dataset.swap2; setPrefs(p => { if (p.swaps[id]) delete p.swaps[id]; else p.swaps[id] = true; }); renderAll(); return; }
  const fa = t.closest('[data-f]');
  if (fa && F) { focusAction(fa); return; }
  const fo = t.closest('[data-focus]');
  if (fo) { show(fo.dataset.focus); scrollTo(0, 0); return; }
  if (t.closest('[data-bk="export"]')) { exportData(); return; }
  if (t.closest('[data-bk="import"]')) { document.getElementById('bkFile').click(); return; }
  const ga = t.closest('[data-gh]'); if (ga) { ghAction(ga.dataset.gh); return; }
  const fx = t.closest('[data-fix]');
  if (fx) {
    fixWhat = fx.dataset.fix; const d = today();
    document.getElementById('fixText').textContent = fixWhat === 'day' ? 'Alle Einträge von heute (' + fmtD(d) + ') löschen: Sätze, Gefühl, Notiz und Kickboxen?' : 'Alle Einträge dieser Woche (ab ' + fmtD(shift(d, -weekIdx(d))) + ') löschen?';
    document.getElementById('fixConfirm').hidden = false; document.getElementById('fixNo').focus(); return;
  }
  if (t.closest('#fixNo')) { document.getElementById('fixConfirm').hidden = true; return; }
  if (t.closest('#fixYes')) { document.getElementById('fixConfirm').hidden = true; doReset(); return; }
  if (t.closest('[data-erfolge]')) { show('verlauf'); const b = document.getElementById('erfolge'); if (b) b.scrollIntoView(); return; }
  if (t.closest('[data-intro-ok]')) { try { localStorage.setItem('gymplan-intro', '1'); } catch (err) {} document.getElementById('intro').hidden = true; BG0.forEach(el => { el.inert = false; }); const g = document.querySelector('#v-heute .go'); if (g) g.focus(); return; }
  const vw = t.closest('[data-view]');
  if (vw) { show(vw.dataset.view); scrollTo(0, 0); return; }
  if (t.closest('[data-gl]')) { show('uebersicht'); const g = document.getElementById('begriffe'), h = g.querySelector('h2'); g.scrollIntoView(); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); return; }
  if (t.closest('#sdot')) { show('verlauf'); const g = document.getElementById('ghsync'); if (g) g.scrollIntoView(); return; }
  if (t.closest('a.home')) { e.preventDefault(); show('heute'); scrollTo(0, 0); return; }
  const tab = t.closest('[role=tab]');
  if (tab) { show(tab.dataset.v); scrollTo(0, 0); return; }
  const btn = t.closest('.set');
  if (btn) {
    const s = btn.dataset.s, i = +btn.dataset.i, j = +btn.dataset.j, w = workout(s);
    setsOf(w, i);
    const st = w.sets[PLAN[s][i].k][j];
    st.done = !st.done; st.t = Date.now();
    if (st.done) {
      const id = s + '-' + i + '-' + j, kg = document.getElementById('kg-' + id), rp = document.getElementById('rp-' + id);
      const pk = kg && numKg(kg.placeholder), pr = rp && numReps(rp.placeholder);
      if (st.kg == null && pk != null && !kg.value) { st.kg = pk; kg.value = fmtKg(pk); }
      if (st.reps == null && pr != null && !rp.value && /^\d+$/.test(rp.placeholder)) { st.reps = pr; rp.value = String(pr); }
    }
    btn.setAttribute('aria-pressed', st.done);
    if (st.done) ensureCycle();
    persist(wKey(s)); progress(s); renderCycle();
    if (st.done) { const r = btn.closest('.sets').querySelector('.rest'); startRest(+r.dataset.p, r.dataset.name); }
    return;
  }
  const rest = t.closest('.rest');
  if (rest) { startRest(+rest.dataset.p, rest.dataset.name); return; }
  const sw = t.closest('[data-swap]');
  if (sw) {
    const s = sw.dataset.swap, x = PLAN[s][+sw.dataset.i], w = workout(s), on = !w.alt[x.k];
    if (on) w.alt[x.k] = true; else delete w.alt[x.k];
    w.altT = Date.now();
    setPrefs(p => { if (on) p.swaps[x.k] = true; else delete p.swaps[x.k]; });
    persist(wKey(s)); renderSession(s);
    const again = document.querySelector('[data-swap="' + s + '"][data-i="' + sw.dataset.i + '"]'); if (again) again.focus();
    return;
  }
  const fb = t.closest('[data-feel]');
  if (fb) {
    const s = fb.dataset.feel, w = workout(s), f = +fb.dataset.fv;
    w.feel = w.feel === f ? null : f; w.feelT = Date.now();
    document.querySelectorAll('[data-feel="' + s + '"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.fv === w.feel));
    persist(wKey(s)); return;
  }
  if (t.closest('[data-fin]')) { startFinisher(); return; }
  const kk = t.closest('[data-kick]');
  if (kk) {
    const d = today(), cur = state.kicks[d] && state.kicks[d].kind, kind = cur === kk.dataset.kick ? null : kk.dataset.kick;
    state.kicks[d] = { v: 1, date: d, kind, t: Date.now() };
    queue('k:' + d); renderKickToday(); renderHistory(); return;
  }
  if (t.closest('#copyBtn')) { copyHistory(); return; }
  const reset = t.closest('[data-reset]');
  if (reset) { const box = document.getElementById('rc-' + reset.dataset.reset); box.hidden = false; box.querySelector('.no').focus(); return; }
  const no = t.closest('[data-reset-no]');
  if (no) { document.getElementById('rc-' + no.dataset.resetNo).hidden = true; return; }
  const yes = t.closest('[data-reset-yes]');
  if (yes) {
    const s = yes.dataset.resetYes, k = wKey(s), w = state.days[k];
    if (w) { // clear with fresh times, so the merge keeps the clearing on every device
      const now = Date.now();
      for (const id of Object.keys(w.sets)) w.sets[id] = w.sets[id].map(() => ({ kg: null, reps: null, done: false, t: now }));
      w.feel = null; w.feelT = now; w.note = ''; w.noteT = now;
      persist(k);
    }
    renderSession(s); return;
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('kg') || t.classList.contains('rp')) {
    const s = t.dataset.s, i = +t.dataset.i, j = +t.dataset.j, w = workout(s);
    setsOf(w, i);
    const st = w.sets[PLAN[s][i].k][j];
    if (t.classList.contains('kg')) st.kg = t.value.trim() === '' ? null : numKg(t.value);
    else st.reps = t.value.trim() === '' ? null : numReps(t.value);
    st.t = Date.now();
    persist(wKey(s));
  } else if (t.dataset.note) {
    const w = workout(t.dataset.note);
    w.note = t.value.slice(0, 500); w.noteT = Date.now();
    persist(wKey(t.dataset.note));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'bkFile') { importFile(t.files[0]); t.value = ''; return; }
  if (F && t.dataset && t.dataset.ki != null) { const r = F.rows[+t.dataset.ki]; if (r) r.kg = t.value.trim() === '' ? null : (numKg(t.value) ?? r.kg); return; }
  if (t.dataset && t.dataset.dev) { const id = t.dataset.dev, v = t.value.trim().slice(0, 8); setPrefs(p => { if (v) p.dev[id] = v; else delete p.dev[id]; }); const sum = t.closest('details') && t.closest('details').querySelector('summary'); renderAll(); return; }
  if (t.dataset.wd) { setPrefs(p => { p.week[+t.dataset.wd] = t.value; }); renderWeek(); renderSession('a'); renderSession('b'); }
  else if (t.id === 'sound') { setPrefs(p => { p.sound = t.checked; }); if (t.checked) { unlockAudio(); beep(1, 880); } }
  else if (t.id === 'chartEx') drawChart();
});
document.getElementById('cycReset').onclick = () => { document.getElementById('cycConfirm').hidden = false; document.getElementById('cycNo').focus(); };
document.getElementById('cycNo').onclick = () => { document.getElementById('cycConfirm').hidden = true; };
document.getElementById('cycYes').onclick = () => {
  state.cycle = today(); state.cycleUpdated = Date.now();
  document.getElementById('cycConfirm').hidden = true;
  queue('c'); renderAll();
};
document.getElementById('cyc').addEventListener('click', () => show('verlauf'));
const finTop = document.getElementById('finTop');
if (finTop) finTop.addEventListener('click', startFinisher);

// back to the page: new day, pending sync
let shownDay = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (today() !== shownDay) { shownDay = today(); renderAll(); }
  if (pending.size) { retryDelay = 2000; flush(); }
  ghSync();
});
const chartEl = document.getElementById('chart');
if (chartEl && window.ResizeObserver) { const ro = new ResizeObserver(() => drawChart()); ro.observe(chartEl); }

fillChartSelect();
renderAll();
show(location.hash.slice(1) || 'heute');
addEventListener('hashchange', () => show(location.hash.slice(1)));
// First start: a short introduction.
const BG0 = [...document.querySelectorAll('body > header, body > nav, body > main')];
try {
  const it = document.getElementById('intro');
  if (it && !localStorage.getItem('gymplan-intro') && !Object.values(state.days).some(w => doneCount(w) > 0)) {
    it.hidden = false; BG0.forEach(el => { el.inert = true; });
    const b = it.querySelector('[data-intro-ok]'); if (b) b.focus();
  }
} catch (e) {}
connect();
setDot(gh ? (gh.dot === 'ok' ? 'ok' : 'busy') : 'off');
if (gh) ghSync();
})();
