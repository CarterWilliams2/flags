'use strict';

const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];

// Smaller groups that can be picked on top of (or instead of) continents. They may
// overlap: a flag is included when any ticked group holds it.
const REGIONS = {
  'Central America': 'bz cr sv gt hn ni pa',
  'Caribbean': 'ag bs bb cu dm do gd ht jm kn lc vc tt pr vi vg ai ms ky tc aw cw sx',
  'Nordic countries': 'dk fi is no se fo gl ax',
  'Baltic states': 'ee lv lt',
  'British Isles': 'gb ie im je gg',
  'Western Europe': 'at be fr de li lu mc nl ch',
  'Eastern Europe': 'by bg cz hu md pl ro ru sk ua',
  'Southern Europe': 'al ad ba hr cy gi gr it mt me mk pt sm rs si es va xk',
  'Balkans': 'al ba bg hr gr xk me mk rs si',
  'European Union': 'at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl pt ro sk si es se',
  'Middle East': 'bh cy eg ir iq il jo kw lb om ps qa sa sy tr ae ye',
  'Caucasus': 'am az ge',
  'Central Asia': 'kz kg tj tm uz',
  'South Asia': 'af bd bt in mv np pk lk',
  'Southeast Asia': 'bn kh id la my mm ph sg th tl vn',
  'East Asia': 'cn hk mo jp kp kr mn tw',
  'Former USSR': 'am az by ee ge kz kg lv lt md ru tj tm ua uz',
  'Arab League': 'dz bh km dj eg iq jo kw lb ly mr ma om ps qa sa so sd sy tn ae ye',
  'North Africa': 'dz eg ly ma sd tn',
  'West Africa': 'bj bf cv ci gm gh gn gw lr ml mr ne ng sn sl tg',
  'Central Africa': 'cm cf td cg cd gq ga st',
  'East Africa': 'bi dj er et ke rw so ss tz ug km sc mg mu',
  'Southern Africa': 'ao bw ls mw mz na za sz zm zw',
  'Pacific Islands': 'fj ki mh fm nr pw pg ws sb to tv vu as gu mp ck nu pn nf',
};
// Every group by name, as a test for whether a country is in it.
const GROUPS = new Map([
  ...CONTINENTS.map(name => [name, c => c.continent === name]),
  ...Object.entries(REGIONS).map(([name, codes]) => {
    const set = new Set(codes.split(' '));
    return [name, c => set.has(c.code)];
  }),
]);
const app = document.getElementById('app');

// ---------- helpers ----------

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

function flagImg(c, cls) {
  return el('img', { class: 'flag ' + (cls || ''), src: 'flags/' + c.code + '.svg', alt: 'Flag', width: 640, height: 480, draggable: 'false' });
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Lowercase, strip accents and punctuation, so "Côte d'Ivoire" == "cote divoire".
function norm(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/\bsaint\b/g, 'st').replace(/\bsainte\b/g, 'ste')
    .replace(/^the\s+/, '').replace(/\bthe\b/g, ' ').replace(/[^a-z0-9]/g, '');
}

for (const c of window.COUNTRIES) {
  c.answers = new Set([c.name, ...c.aliases].map(norm));
}
const isAnswer = (c, text) => text.trim() !== '' && c.answers.has(norm(text));

// ---------- settings ----------

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('flags-settings'));
    if (s && Array.isArray(s.continents) && !s.groups) { s.groups = s.continents; delete s.continents; } // older saves
    if (s && Array.isArray(s.groups)) { s.groups = s.groups.filter(g => GROUPS.has(g)); return s; }
  } catch (e) { /* ignore */ }
  return { groups: CONTINENTS.slice(), territories: true, geoguessr: false, matchSize: 6, rounds: 20 };
}
let settings = loadSettings();
if (settings.rounds == null) settings.rounds = 20; // 0 means all flags
const saveSettings = () => localStorage.setItem('flags-settings', JSON.stringify(settings));

const passesToggles = c => (settings.territories || !c.territory) && (!settings.geoguessr || c.geoguessr);
const inGroups = c => settings.groups.some(g => GROUPS.get(g)(c));

function pool() {
  return window.COUNTRIES.filter(c => inGroups(c) && passesToggles(c));
}

// A fresh random game: `per` flags for each round, or every flag when rounds is All.
function deal(per) {
  const all = shuffle(pool());
  return settings.rounds ? all.slice(0, settings.rounds * per) : all;
}

function filterSummary() {
  const g = settings.groups;
  const cs = CONTINENTS.every(n => g.includes(n)) ? ['All continents', ...g.filter(n => !CONTINENTS.includes(n))].join(', ') : g.join(', ');
  return cs + (settings.territories ? ', with territories' : ', no territories') +
    (settings.geoguessr ? ', GeoGuessr only' : '') + ' (' + pool().length + ' flags)';
}

// ---------- home ----------

function home() {
  const count = el('span', { class: 'muted' });
  const modes = el('ul', { class: 'modes' },
    el('li', {}, el('a', { href: '#type' }, 'Type it'), ' : see a flag, type the country'),
    el('li', {}, el('a', { href: '#choice' }, 'Multiple choice'), ' : see a flag, pick from four countries'),
    el('li', {}, el('a', { href: '#match' }, 'Match'), ' : pair N flags with N countries per round'),
    el('li', {}, el('a', { href: '#master' }, 'Master quiz'), ' : every flag at once, name them all'));

  function refresh() {
    count.textContent = pool().length + ' flags selected';
    modes.style.opacity = pool().length ? '' : '.4';
  }

  const box = name => el('label', {},
    el('input', { type: 'checkbox', 'data-group': name, checked: settings.groups.includes(name), onchange: e => {
      let list = [...GROUPS.keys()].filter(n => n === name ? e.target.checked : settings.groups.includes(n));
      // Ticking a region while every continent is ticked would change nothing, so
      // take it to mean "just this region" and untick the continents.
      if (e.target.checked && !CONTINENTS.includes(name) && CONTINENTS.every(n => settings.groups.includes(n)))
        list = list.filter(n => !CONTINENTS.includes(n));
      setGroups(list);
    } }), ' ' + name);
  const groups = el('div', {},
    el('div', { class: 'groups' }, CONTINENTS.map(box)),
    el('div', { class: 'muted small' }, 'Regions'),
    el('div', { class: 'groups' }, Object.keys(REGIONS).map(box)));
  const setGroups = list => {
    settings.groups = list;
    for (const b of groups.querySelectorAll('input')) b.checked = list.includes(b.dataset.group);
    saveSettings(); refresh();
  };

  const rounds = el('select', { onchange: e => { settings.rounds = +e.target.value; saveSettings(); } },
    [5, 10, 20, 50, 0].map(n => el('option', { value: n, selected: n === settings.rounds }, n ? String(n) : 'All flags')));

  const size = el('select', { onchange: e => { settings.matchSize = +e.target.value; saveSettings(); } },
    [4, 5, 6, 8, 10].map(n => el('option', { value: n, selected: n === settings.matchSize }, String(n))));

  app.replaceChildren(
    el('h2', {}, 'Flags to include'),
    el('fieldset', {},
      groups,
      el('p', { class: 'muted small' }, 'A flag is included if it is in any ticked group. ',
        el('button', { class: 'small', onclick: () => setGroups(CONTINENTS.slice()) }, 'All continents'), ' ',
        el('button', { class: 'small', onclick: () => setGroups([]) }, 'Clear')),
      el('div', {}, el('label', {},
        el('input', { type: 'checkbox', checked: settings.territories, onchange: e => { settings.territories = e.target.checked; saveSettings(); refresh(); } }),
        ' Include territories and partially recognised states (Greenland, Hong Kong, Kosovo, Taiwan...)')),
      el('div', {}, el('label', {},
        el('input', { type: 'checkbox', checked: settings.geoguessr, onchange: e => { settings.geoguessr = e.target.checked; saveSettings(); refresh(); } }),
        ' Only places with official GeoGuessr coverage')),
      el('div', {}, el('label', {}, 'Rounds per game ', rounds), el('label', {}, 'Flags per match round ', size)),
      count),
    el('h2', {}, 'Modes'),
    modes);
  refresh();
}

function noFlags() {
  app.replaceChildren(el('p', {}, 'No flags selected. ', el('a', { href: '#' }, 'Pick some continents or regions.')));
}

function topBar(title, right) {
  return el('div', { class: 'bar' },
    el('div', {}, el('strong', {}, title), el('div', { class: 'muted' }, filterSummary())),
    right);
}

// Results screen shared by the one-flag-at-a-time modes.
function results(title, deck, missed, again) {
  const right = deck.length - missed.length;
  const kids = [
    topBar(title),
    el('p', {}, el('strong', {}, right + ' / ' + deck.length), ' correct on the first try.'),
  ];
  const buttons = el('p', {}, el('button', { onclick: () => again() }, 'Play again'));
  if (missed.length) {
    buttons.append(' ', el('button', { onclick: () => again(shuffle(missed)) }, 'Practice the ' + missed.length + ' missed'));
    kids.push(buttons, el('h2', {}, 'Missed'),
      el('ul', { class: 'missed' }, missed.map(c => el('li', {}, flagImg(c), c.name))));
  } else {
    kids.push(buttons);
  }
  app.replaceChildren(...kids);
  buttons.querySelector('button').focus();
}

// ---------- type it ----------

function typeMode(deck) {
  deck = deck || deal(1);
  if (!deck.length) return noFlags();
  let i = 0;
  const missed = [];
  let correct = 0;
  const progress = el('span', { class: 'muted' });
  const img = el('div');
  const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'Country name' });
  const feedback = el('div', { class: 'feedback' });
  let state = 'asking'; // or 'shown'

  function show() {
    const c = deck[i];
    progress.textContent = (i + 1) + ' / ' + deck.length + ' · ' + correct + ' correct';
    img.replaceChildren(flagImg(c, 'big'));
    input.value = ''; input.readOnly = false; input.focus();
    feedback.replaceChildren(el('span', { class: 'muted' }, 'Press Enter with an empty box to reveal.'));
    state = 'asking';
  }
  function next() {
    i++;
    if (i >= deck.length) return results('Type it', deck, missed, typeMode);
    show();
  }
  function submit() {
    const c = deck[i];
    if (state === 'shown') return next();
    if (isAnswer(c, input.value)) {
      if (!missed.includes(c)) correct++;
      feedback.replaceChildren(el('span', { class: 'good' }, 'Correct: ' + c.name));
      state = 'shown';
      input.readOnly = true; // not disabled, so a phone keyboard stays open
      setTimeout(() => { if (deck[i] === c && state === 'shown') next(); }, 700);
    } else if (input.value.trim() === '') {
      if (!missed.includes(c)) missed.push(c);
      feedback.replaceChildren(el('span', { class: 'bad' }, 'It was ' + c.name + '. '), el('span', { class: 'muted' }, 'Press Enter to continue.'));
      state = 'shown';
    } else {
      // Wrong guesses can be retried; it still counts as missed.
      if (!missed.includes(c)) missed.push(c);
      feedback.replaceChildren(el('span', { class: 'bad' }, 'Not "' + input.value.trim() + '". Try again, or clear the box and press Enter to reveal.'));
      input.select();
    }
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  document.onkeydown = e => { if (e.key === 'Enter' && state === 'shown' && document.activeElement !== input) next(); };

  app.replaceChildren(topBar('Type it', progress), img, el('div', { class: 'answer' }, input, el('button', { onclick: submit }, 'Enter')), feedback);
  show();
}

// ---------- multiple choice ----------

function choiceMode(deck) {
  deck = deck || deal(1);
  if (!deck.length) return noFlags();
  let i = 0;
  const missed = [];
  const progress = el('span', { class: 'muted' });
  const img = el('div');
  const choices = el('div', { class: 'choices' });
  const feedback = el('div', { class: 'feedback' });
  let answered = false;

  function options(c) {
    // Prefer distractors from a ticked group that holds this flag (its region or
    // continent), then its continent, so the choice isn't trivial.
    const mine = settings.groups.map(g => GROUPS.get(g)).filter(t => t(c));
    const near = shuffle(window.COUNTRIES.filter(x => x !== c && passesToggles(x) && mine.some(t => t(x))));
    const same = shuffle(window.COUNTRIES.filter(x => x !== c && !near.includes(x) && x.continent === c.continent && passesToggles(x)));
    const other = shuffle(window.COUNTRIES.filter(x => x !== c && x.continent !== c.continent));
    return shuffle([c, ...near.concat(same, other).slice(0, 3)]);
  }
  function show() {
    const c = deck[i];
    answered = false;
    progress.textContent = (i + 1) + ' / ' + deck.length + ' · ' + (i - missed.length) + ' correct';
    img.replaceChildren(flagImg(c, 'big'));
    feedback.replaceChildren(el('span', { class: 'muted keys' }, 'Keys 1-4 pick an answer.'));
    choices.replaceChildren(...options(c).map((o, n) =>
      el('button', { 'data-code': o.code, onclick: () => pick(o) }, (n + 1) + '. ' + o.name)));
  }
  function pick(o) {
    if (answered) return;
    answered = true;
    const c = deck[i];
    for (const b of choices.children) {
      b.disabled = true;
      if (b.dataset.code === c.code) b.className = 'right';
      else if (b.dataset.code === o.code) b.className = 'bad';
    }
    if (o === c) {
      feedback.replaceChildren(el('span', { class: 'good' }, 'Correct'));
      setTimeout(next, 600);
    } else {
      missed.push(c);
      feedback.replaceChildren(el('span', { class: 'bad' }, 'It was ' + c.name + '. '),
        el('button', { onclick: next }, 'Next'), el('span', { class: 'muted keys' }, ' (Enter)'));
      feedback.querySelector('button').focus();
    }
  }
  function next() {
    if (!answered) return;
    answered = false;
    i++;
    if (i >= deck.length) return results('Multiple choice', deck, missed, choiceMode);
    show();
  }
  document.onkeydown = e => {
    const n = +e.key;
    if (n >= 1 && n <= 4 && !answered) { const b = choices.children[n - 1]; if (b) b.click(); }
    else if (e.key === 'Enter' && answered && document.activeElement.tagName !== 'BUTTON') next();
  };

  app.replaceChildren(topBar('Multiple choice', progress), img, choices, feedback);
  show();
}

// ---------- match ----------

function matchMode(deck) {
  const size = settings.matchSize || 6;
  deck = deck || deal(size);
  if (!deck.length) return noFlags();
  let start = 0, mistakes = 0;
  const missed = [];
  const progress = el('span', { class: 'muted' });
  const board = el('div', { class: 'match' });
  const feedback = el('div', { class: 'feedback' });
  let sel = null; // { kind: 'flag'|'name', c, btn }

  function round() {
    const group = deck.slice(start, start + size);
    progress.textContent = 'Round ' + (start / size + 1) + ' / ' + Math.ceil(deck.length / size) + ' · ' + mistakes + ' mistakes';
    feedback.replaceChildren(el('span', { class: 'muted' }, 'Tap a flag, then its country (or the other way round).'));
    const flags = el('div', { class: 'flags' },
      shuffle(group).map(c => el('button', { class: 'tile', onclick: e => choose('flag', c, e.currentTarget) }, flagImg(c))));
    const names = el('div', { class: 'col' },
      shuffle(group).map(c => el('button', { class: 'name', onclick: e => choose('name', c, e.currentTarget) }, c.name)));
    board.replaceChildren(flags, names);
    sel = null;
  }
  function choose(kind, c, btn) {
    if (btn.disabled) return;
    if (!sel || sel.kind === kind) {
      if (sel) sel.btn.classList.remove('sel');
      sel = sel && sel.btn === btn ? null : { kind, c, btn };
      if (sel) btn.classList.add('sel');
      return;
    }
    const other = sel;
    other.btn.classList.remove('sel');
    sel = null;
    if (other.c === c) {
      for (const b of [btn, other.btn]) { b.disabled = true; b.classList.add('done'); }
      feedback.replaceChildren(el('span', { class: 'good' }, 'Correct: ' + c.name));
      if (![...board.querySelectorAll('button')].some(b => !b.disabled)) {
        start += size;
        if (start >= deck.length) return setTimeout(() => results('Match', deck, missed, matchMode), 500);
        setTimeout(round, 500);
      }
    } else {
      mistakes++;
      const flagC = kind === 'flag' ? c : other.c;
      if (!missed.includes(flagC)) missed.push(flagC);
      progress.textContent = progress.textContent.replace(/\d+ mistakes$/, mistakes + ' mistakes');
      feedback.replaceChildren(el('span', { class: 'bad' }, 'No, that flag is not ' + (kind === 'name' ? c.name : other.c.name) + '.'));
    }
  }
  document.onkeydown = null;
  app.replaceChildren(topBar('Match', progress), board, feedback);
  round();
}

// ---------- master quiz ----------

function masterMode() {
  const list = shuffle(pool());
  if (!list.length) return noFlags();
  let found = 0, startTime = null, timer = null, over = false;
  const score = el('strong', {});
  const clock = el('span', { class: 'muted' }, '0:00');
  const giveUp = el('button', { onclick: () => finish(false) }, 'Give up');
  const inputs = [];

  function tick() {
    const s = Math.floor((Date.now() - startTime) / 1000);
    clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function updateScore() { score.textContent = found + ' / ' + list.length; }
  function finish(won) {
    over = true;
    clearInterval(timer);
    if (startTime) tick();
    giveUp.disabled = true;
    for (const { c, input } of inputs) {
      if (input.readOnly) continue;
      input.readOnly = true;
      input.value = c.name;
      input.classList.add('bad');
    }
    status.replaceChildren(won ? el('span', { class: 'good' }, 'All ' + list.length + ' named! ') :
      el('span', {}, 'You named ' + found + ' of ' + list.length + '. Missed ones are in red. '),
      el('button', { onclick: masterMode }, 'Play again'));
  }
  const status = el('span', {});

  const grid = el('div', { class: 'grid' }, list.map((c, idx) => {
    const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Country ' + (idx + 1) });
    input.addEventListener('input', () => {
      if (over) return;
      if (!startTime) { startTime = Date.now(); timer = setInterval(tick, 1000); }
      if (isAnswer(c, input.value)) {
        input.value = c.name;
        input.readOnly = true;
        input.classList.add('good');
        found++;
        updateScore();
        if (found === list.length) return finish(true);
        // Jump to the next unanswered flag.
        const rest = inputs.slice(idx + 1).concat(inputs.slice(0, idx)).find(x => !x.input.readOnly);
        if (rest) rest.input.focus();
      }
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        const rest = inputs.slice(idx + 1).concat(inputs.slice(0, idx)).find(x => !x.input.readOnly);
        if (rest) rest.input.focus();
      }
    });
    inputs.push({ c, input });
    return el('div', { class: 'cell' }, flagImg(c), input);
  }));

  document.onkeydown = null;
  updateScore();
  app.replaceChildren(
    topBar('Master quiz', el('span', {})),
    el('div', { class: 'sticky' }, score, ' named · ', clock, ' · ', giveUp, ' ', status),
    el('p', { class: 'muted' }, 'Type in any box; a right answer locks in and moves on. Enter or Tab skips to the next empty box. The timer starts on your first keystroke.'),
    grid);
  inputs[0].input.focus();
}

// ---------- routing ----------

function route() {
  document.onkeydown = null;
  const r = location.hash.slice(1);
  window.scrollTo(0, 0);
  if (r === 'type') typeMode();
  else if (r === 'choice') choiceMode();
  else if (r === 'match') matchMode();
  else if (r === 'master') masterMode();
  else home();
}
window.addEventListener('hashchange', route);
route();
