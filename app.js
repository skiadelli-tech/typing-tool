// app.js - Εξασκούμαι στο ελληνικό πληκτρολόγιο
// © 2026 Μαρία Σκιαδέλλη - CC BY-NC-SA 4.0

// ---------------------------------------------------------------
// Ποιο φυσικό πλήκτρο αντιστοιχεί σε κάθε ελληνικό γράμμα.
// Για τα γράμματα χρησιμοποιούμε τη θέση του πλήκτρου (event.code),
// οπότε δουλεύει είτε το πληκτρολόγιο είναι στα ελληνικά είτε στα αγγλικά.
// ---------------------------------------------------------------
const KEY_TO_LETTER = {
  KeyA: 'Α', KeyB: 'Β', KeyG: 'Γ', KeyD: 'Δ', KeyE: 'Ε', KeyZ: 'Ζ',
  KeyH: 'Η', KeyU: 'Θ', KeyI: 'Ι', KeyK: 'Κ', KeyL: 'Λ', KeyM: 'Μ',
  KeyN: 'Ν', KeyJ: 'Ξ', KeyO: 'Ο', KeyP: 'Π', KeyR: 'Ρ', KeyS: 'Σ',
  KeyT: 'Τ', KeyY: 'Υ', KeyF: 'Φ', KeyX: 'Χ', KeyC: 'Ψ', KeyV: 'Ω'
};
const LETTERS = Object.values(KEY_TO_LETTER);
const DIGITS  = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
// Σημεία στίξης: το ; είναι το ελληνικό ερωτηματικό
const SIGNS   = ['.', ',', ';', ':', '!', '-', '(', ')'];

// Για συσκευές που δεν δίνουν event.code: ο χαρακτήρας του πλήκτρου
const CHAR_TO_LETTER = {};
for (const [code, gr] of Object.entries(KEY_TO_LETTER)) {
  CHAR_TO_LETTER[code.slice(3)] = gr;      // λατινικό κεφαλαίο
  CHAR_TO_LETTER[gr] = gr;                 // ελληνικό κεφαλαίο
}
Object.assign(CHAR_TO_LETTER, { 'Ά':'Α', 'Έ':'Ε', 'Ή':'Η', 'Ί':'Ι', 'Ό':'Ο', 'Ύ':'Υ', 'Ώ':'Ω' });

const PRAISE = ['Πολύ καλά!', 'Συνέχισε έτσι!', 'Cool! Πολύ cool!', 'Μπράβο!', 'Τα πας τέλεια!'];
const OOPS   = ['Άουτς!', 'Μπορείς και καλύτερα!', 'Πρόσεχε!', 'Προσπάθησε λίγο ακόμα!', 'Έλα, το μπορείς!'];

const COLORS = ['#9966FF', '#FF5252', '#2196F3', '#FF9800', '#E91E63', '#009688', '#7CB342'];
const TITLE_COLORS = ['#FF5252', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#00BCD4', '#E91E63', '#8BC34A', '#FFD700', '#FF4081', '#00E676', '#3D5AFE'];

// Πόσα δευτερόλεπτα κάνει ένα γράμμα να πέσει σε κάθε επίπεδο (1 έως 5)
const FALL_SECONDS = [15, 11, 8, 5.5, 3.3];
// Πόντοι ανά επίπεδο: όσο πιο γρήγορα πέφτουν τα γράμματα, τόσο περισσότερα
// κερδίζει το παιδί για κάθε σωστό και τόσο λιγότερα χάνει για κάθε γράμμα που πέφτει
const GAIN = [1, 2, 3, 4, 5];
const LOSS = [2, 2, 1, 1, 1];
// Αυτόματη αλλαγή επιπέδου: κάθε πόσα δευτερόλεπτα παιχνιδιού ανεβαίνει ένα επίπεδο
const AUTO_LEVEL_SECONDS = 120;

// ---------------------------------------------------------------
// Κατάσταση παιχνιδιού
// ---------------------------------------------------------------
const game = {
  running: false,
  paused: false,
  points: 0,
  level: 1,
  mode: 1,              // 1 γράμματα, 2 + αριθμοί, 3 + σημεία στίξης
  best: 0,
  current: null,        // { ch, el, x, y, done }
  lastChar: null,
  hitsSinceComment: 0,
  autoLevel: false,
  autoTime: 0           // δευτερόλεπτα παιχνιδιού από την τελευταία αλλαγή επιπέδου
};

const $ = id => document.getElementById(id);
const gameEl = $('game');
const lettersEl = $('letters');

// Τίτλος με πολύχρωμα γράμματα (οι γραμμές χωρίζονται με |)
(function colorTitle() {
  const t = $('app-title');
  let i = 0;
  t.innerHTML = t.textContent.split('|').map(line =>
    [...line].map(ch => ch === ' ' ? ' ' :
      '<span style="color:' + TITLE_COLORS[i++ % TITLE_COLORS.length] + '">' + ch + '</span>').join('')
  ).join('<br>');
})();

// ---------------------------------------------------------------
// Ρεκόρ (μένει στον browser του υπολογιστή)
// ---------------------------------------------------------------
try { game.best = parseInt(localStorage.getItem('plhktrologw-best')) || 0; } catch (e) {}
$('best').textContent = game.best;

function saveBest() {
  if (game.points > game.best) {
    game.best = game.points;
    $('best').textContent = game.best;
    try { localStorage.setItem('plhktrologw-best', game.best); } catch (e) {}
  }
}

function bump(el) {
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function setPoints(p) {
  game.points = Math.max(0, p);           // οι πόντοι δεν γίνονται ποτέ αρνητικοί
  $('points').textContent = game.points;
  bump($('points'));
  saveBest();
}

// ---------------------------------------------------------------
// Επίπεδο: το ορίζει το παιδί με τον μεταβολέα
// ---------------------------------------------------------------
function setLevel(l) {
  game.level = Math.max(1, Math.min(5, l));
  game.autoTime = 0;                    // ο χρόνος για το επόμενο επίπεδο μετράει από την αρχή
  $('levelPicker').value = game.level;
  $('level-label').textContent = game.level;
  $('level-points').textContent = 'Σωστό: +' + GAIN[game.level - 1] + ', Πέφτει: -' + LOSS[game.level - 1];
}
setLevel(1);

// Αυτόματη αλλαγή επιπέδου
$('btn-auto').addEventListener('click', e => {
  e.currentTarget.blur();
  game.autoLevel = !game.autoLevel;
  game.autoTime = 0;
  $('btn-auto').classList.toggle('selected', game.autoLevel);
  $('auto-check').textContent = game.autoLevel ? '✅' : '⬜';
  updateAutoInfo();
});

function updateAutoInfo() {
  const info = $('auto-info');
  if (!game.autoLevel) { info.textContent = ''; return; }
  if (game.level >= 5) { info.textContent = 'Είσαι στο πιο γρήγορο επίπεδο!'; return; }
  const left = Math.max(0, Math.ceil(AUTO_LEVEL_SECONDS - game.autoTime));
  const m = Math.floor(left / 60), s = left % 60;
  info.textContent = 'Επόμενο επίπεδο σε ' + m + ':' + String(s).padStart(2, '0');
}

function autoLevelTick(dt) {
  if (!game.autoLevel || game.level >= 5) return;
  const before = Math.ceil(AUTO_LEVEL_SECONDS - game.autoTime);
  game.autoTime += dt;
  if (game.autoTime >= AUTO_LEVEL_SECONDS) {
    setLevel(game.level + 1);
    bump($('level-label'));
    penguinSay('Επίπεδο ' + game.level + '! 🚀', 2200);
    updateAutoInfo();
  } else if (Math.ceil(AUTO_LEVEL_SECONDS - game.autoTime) !== before) {
    updateAutoInfo();
  }
}
$('levelPicker').addEventListener('input', e => setLevel(parseInt(e.target.value)));
$('levelPicker').addEventListener('change', e => e.target.blur());
$('level-down').addEventListener('click', e => { e.currentTarget.blur(); setLevel(game.level - 1); });
$('level-up').addEventListener('click', e => { e.currentTarget.blur(); setLevel(game.level + 1); });

// ---------------------------------------------------------------
// Τι θα πέφτει
// ---------------------------------------------------------------
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    game.mode = parseInt(btn.dataset.mode);
    btn.blur();
  });
});

function charPool() {
  if (game.mode === 3) return LETTERS.concat(DIGITS, SIGNS);
  if (game.mode === 2) return LETTERS.concat(DIGITS);
  return LETTERS;
}

// ---------------------------------------------------------------
// Γράμματα που πέφτουν
// ---------------------------------------------------------------
function spawnLetter() {
  if (!game.running || game.current) return;
  const pool = charPool();
  let ch;
  do { ch = pool[Math.floor(Math.random() * pool.length)]; }
  while (ch === game.lastChar);
  game.lastChar = ch;

  const el = document.createElement('div');
  el.className = 'letter' + (SIGNS.includes(ch) ? ' small-sign' : '');
  el.innerHTML = '<span class="inner"></span>';
  el.firstChild.textContent = ch;
  el.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const x = 12 + Math.random() * 76;                 // 12% - 88% του πλάτους
  el.style.left = x + '%';
  lettersEl.appendChild(el);

  game.current = { ch, el, x, y: 0, done: false };
  placeLetter(game.current);
}

// y = 0 μόλις μπαίνει από πάνω, y = 1 πάνω στο έδαφος
function placeLetter(c) {
  const groundTop = gameEl.clientHeight * 0.91;
  const lh = c.el.offsetHeight;
  c.el.style.top = (-lh + c.y * groundTop) + 'px';
}

function floatText(text, cls, c) {
  const f = document.createElement('div');
  f.className = 'float-score ' + cls;
  f.textContent = text;
  f.style.left = c.x + '%';
  f.style.top = Math.max(10, c.el.offsetTop) + 'px';
  lettersEl.appendChild(f);
  setTimeout(() => f.remove(), 900);
}

function hitLetter() {
  const c = game.current;
  c.done = true;
  game.current = null;
  c.el.classList.add('popped');
  setTimeout(() => c.el.remove(), 350);
  sound.pop();
  const gain = GAIN[game.level - 1];
  floatText('+' + gain, 'plus', c);
  setPoints(game.points + gain);

  // Ο πιγκουίνος επαινεί κάθε 4 σωστά
  game.hitsSinceComment++;
  if (game.hitsSinceComment >= 4) {
    penguinSay(pick(PRAISE));
    game.hitsSinceComment = 0;
  }
  setTimeout(spawnLetter, 350);
}

function missLetter() {
  const c = game.current;
  c.done = true;
  game.current = null;
  c.y = 1; placeLetter(c);
  c.el.classList.add('missed');
  setTimeout(() => c.el.remove(), 700);
  sound.miss();
  const loss = LOSS[game.level - 1];
  const hadPoints = game.points > 0;
  floatText('-' + loss, 'minus', c);
  setPoints(game.points - loss);
  game.hitsSinceComment = 0;

  // Αν οι πόντοι έπεσαν στο 0, το παιχνίδι μπαίνει σε παύση
  if (hadPoints && game.points === 0) {
    penguinSay('Ωχ! 0 πόντοι!', 2500);
    setTimeout(() => { if (game.running && !game.paused) togglePause(true); }, 700);
    return;
  }
  penguinSay(pick(OOPS));
  setTimeout(spawnLetter, 700);
}

function wrongKey() {
  const el = game.current.el;
  el.classList.remove('wrong');
  void el.offsetWidth;
  el.classList.add('wrong');
}

// ---------------------------------------------------------------
// Κύριος βρόχος: κατεβάζει το γράμμα
// ---------------------------------------------------------------
let lastTime = null;
function tick(t) {
  if (lastTime === null) lastTime = t;
  const dt = Math.min(100, t - lastTime) / 1000;
  lastTime = t;

  const c = game.current;
  if (game.running && !game.paused) autoLevelTick(dt);
  if (game.running && !game.paused && c && !c.done) {
    c.y += dt / FALL_SECONDS[game.level - 1];
    if (c.y >= 1) missLetter();
    else placeLetter(c);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------------------------------------------------------------
// Πιγκουίνος: εμφανίζεται για λίγο, κάθε φορά από άλλο σημείο
// ---------------------------------------------------------------
const SPOTS = ['bush', 'left', 'right', 'top'];
let penguinTimer = null;
let lastSpot = null;

function penguinSay(text, ms = 1800) {
  const p = $('penguin');
  $('bubble').textContent = text;

  // Αν φαίνεται ήδη, αλλάζει μόνο αυτό που λέει
  if (p.classList.contains('show')) {
    clearTimeout(penguinTimer);
    penguinTimer = setTimeout(penguinHide, ms);
    return;
  }

  let spot;
  do { spot = pick(SPOTS); } while (spot === lastSpot);
  lastSpot = spot;

  // Θέση χωρίς κίνηση (κρυμμένος), μετά ξεπροβάλλει
  p.className = 'no-anim spot-' + spot;
  p.style.left = '';
  if (spot === 'bush' || spot === 'top') {
    const x = freeX();
    p.style.left = x + '%';
    if (x > 60) p.classList.add('bubble-left');
  }
  if (spot === 'right') p.classList.add('bubble-left');
  p.style.visibility = 'visible';
  void p.offsetWidth;
  p.classList.remove('no-anim');
  p.classList.add('show');

  clearTimeout(penguinTimer);
  penguinTimer = setTimeout(penguinHide, ms);
}

function penguinHide() {
  $('penguin').classList.remove('show');
}

// Μια θέση που να μην είναι πάνω στο γράμμα που πέφτει
function freeX() {
  const lx = game.current ? game.current.x : -100;
  let x, tries = 0;
  do { x = 10 + Math.random() * 80; tries++; } while (Math.abs(x - lx) < 22 && tries < 30);
  return x;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ---------------------------------------------------------------
// Πληκτρολόγιο
// ---------------------------------------------------------------
window.addEventListener('keydown', e => {
  if (e.code === 'Space') e.preventDefault();          // να μη «πατιούνται» κουμπιά με το Space
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (!game.running || game.paused || !game.current || game.current.done) return;

  const target = game.current.ch;
  let pressed = null;

  if (LETTERS.includes(target)) {
    pressed = KEY_TO_LETTER[e.code] ||
              (e.key && e.key.length === 1 ? CHAR_TO_LETTER[e.key.toUpperCase()] : null);
  }
  if (!pressed && e.key && e.key.length === 1 && e.key !== ' ') pressed = e.key;
  if (!pressed) return;              // Shift, Enter, βελάκια κ.λπ.: τα αγνοούμε

  if (pressed === target) hitLetter();
  else wrongKey();
});

// ---------------------------------------------------------------
// Κουμπιά
// ---------------------------------------------------------------
$('btn-start').addEventListener('click', e => { e.currentTarget.blur(); startGame(); });
$('btn-pause').addEventListener('click', e => { e.currentTarget.blur(); if (game.running) togglePause(); });
$('btn-restart').addEventListener('click', e => { e.currentTarget.blur(); showStartScreen(); });
$('btn-music').addEventListener('click', e => { e.currentTarget.blur(); toggleMusic(); });

function startGame() {
  $('start-screen').classList.add('hidden');
  lettersEl.innerHTML = '';
  game.running = true;
  game.paused = false;
  game.current = null;
  game.points = 0;
  $('points').textContent = 0;
  game.hitsSinceComment = 0;
  game.autoTime = 0;
  updateAutoInfo();
  game.lastChar = null;
  sound.start();
  setTimeout(() => penguinSay('Πάμε! 🐧'), 300);
  setTimeout(spawnLetter, 900);
}

function showStartScreen() {
  game.running = false;
  game.paused = false;
  game.current = null;
  lettersEl.innerHTML = '';
  penguinHide();
  $('pause-screen').classList.add('hidden');
  $('btn-pause').textContent = '⏸️ Παύση';
  $('start-screen').classList.remove('hidden');
  sound.stopMusic();
}

function togglePause(zeroPoints = false) {
  game.paused = !game.paused;
  if (game.paused) {
    $('pause-title').textContent = zeroPoints ? '😮 Οι πόντοι σου έγιναν 0!' : '⏸️ Παύση';
    $('pause-text').innerHTML = zeroPoints
      ? 'Μήπως να δοκιμάσεις ένα πιο αργό επίπεδο;<br>Πάτησε <b>▶️ Συνέχεια</b> για να συνεχίσεις.'
      : 'Πάτησε <b>▶️ Συνέχεια</b> για να συνεχίσεις.';
  } else if (!game.current) {
    setTimeout(spawnLetter, 300);
  }
  $('pause-screen').classList.toggle('hidden', !game.paused);
  $('btn-pause').textContent = game.paused ? '▶️ Συνέχεια' : '⏸️ Παύση';
  if (game.paused) sound.stopMusic(); else sound.startMusic();
}

function toggleMusic() {
  sound.musicOn = !sound.musicOn;
  $('btn-music').textContent = sound.musicOn ? '🔊 Μουσική' : '🔇 Μουσική';
  $('btn-music').classList.toggle('off', !sound.musicOn);
  if (sound.musicOn && game.running && !game.paused) sound.startMusic();
  else sound.stopMusic();
}

// ---------------------------------------------------------------
// Ήχοι: αρχεία ήχου στον ίδιο φάκελο. Για άλλη μουσική, αρκεί να
// αντικατασταθεί το music.wav (ή να αλλάξει το όνομα παρακάτω).
// ---------------------------------------------------------------
const sound = {
  musicOn: true,
  music: new Audio('music.wav'),
  popAudio: new Audio('pop.wav'),
  missAudio: new Audio('miss.wav'),

  init() {
    this.music.loop = true;
    this.music.volume = 0.5;
  },

  play(a) {
    const c = a.cloneNode();          // αντίγραφο, για να παίζουν και δύο μαζί
    c.volume = 0.8;
    c.play().catch(() => {});
  },

  start() {
    this.music.currentTime = 0;
    if (this.musicOn) this.startMusic();
  },

  pop()  { this.play(this.popAudio); },
  miss() { this.play(this.missAudio); },

  startMusic() {
    if (this.musicOn) this.music.play().catch(() => {});
  },

  stopMusic() {
    this.music.pause();
  }
};
sound.init();

// Αν αλλάξει το μέγεθος του παραθύρου, το γράμμα ξαναμπαίνει στη σωστή θέση
window.addEventListener('resize', () => { if (game.current) placeLetter(game.current); });
