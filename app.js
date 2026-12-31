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
// Επιπλέον πόντοι για γρήγορο πάτημα: αν το γράμμα πατηθεί στο πρώτο τρίτο
// της διαδρομής του +2, στο δεύτερο τρίτο +1, στο τελευταίο τρίτο τίποτα
const SPEED_BONUS = [2, 1, 0];

// Αυτόματη αλλαγή επιπέδου: πόσα δευτερόλεπτα κρατά κάθε επίπεδο
const AUTO_LEVEL_SECONDS = 80;
// Καρδιές σε κάθε επίπεδο: αν πέσουν τόσα γράμματα στο έδαφος, το παιχνίδι τελειώνει
const HEARTS = 5;
// Πολύ αργό παιχνίδι: αν κατά μέσο όρο τα γράμματα πατιούνται αφού έχουν
// κατέβει πάνω από το 60% της διαδρομής, το επίπεδο ξαναπαίζεται
const SLOW_LIMIT = 0.6;
// Τα σήματα που κερδίζει το παιδί σε κάθε επίπεδο
const BADGES = [
  { icon: '🐌', name: 'Σαλιγκάρι' },
  { icon: '🐢', name: 'Χελώνα' },
  { icon: '🐇', name: 'Λαγός' },
  { icon: '🐎', name: 'Άλογο' },
  { icon: '🚀', name: 'Πύραυλος' }
];

// ---------------------------------------------------------------
// Κατάσταση παιχνιδιού
// ---------------------------------------------------------------
const game = {
  running: false,
  paused: false,
  interlude: false,     // δείχνει μήνυμα ανάμεσα σε επίπεδα: το παιχνίδι περιμένει
  points: 0,
  level: 1,
  mode: 1,              // 1 γράμματα, 2 + αριθμοί, 3 + σημεία στίξης
  best: 0,
  current: null,        // { ch, el, x, y, done }
  lastChar: null,
  hitsSinceComment: 0,
  autoLevel: true,      // η αυτόματη αλλαγή επιπέδου είναι ενεργή από την αρχή
  autoTime: 0,          // δευτερόλεπτα παιχνιδιού στο τρέχον επίπεδο
  misses: 0,            // γράμματα που έπεσαν στο τρέχον επίπεδο
  hitYs: [],            // πόσο είχε κατέβει κάθε γράμμα όταν πατήθηκε (0 έως 1)
  badges: new Set()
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
// Επίπεδο
// ---------------------------------------------------------------
function setLevel(l) {
  game.level = Math.max(1, Math.min(5, l));
  $('levelPicker').value = game.level;
  $('level-label').textContent = game.level;
  const g = GAIN[game.level - 1];
  $('level-points').textContent = 'Σωστό: +' + g + ' έως +' + (g + SPEED_BONUS[0]) +
                                  ', Πέφτει: -' + LOSS[game.level - 1];
}
setLevel(1);

// Το παιδί αλλάζει επίπεδο με τον μεταβολέα. Με την αυτόματη αλλαγή, όσο
// παίζει, ο μεταβολέας κλειδώνει: τα επίπεδα τα περνά μόνο του.
function levelLocked() { return game.autoLevel && game.running; }

function userSetLevel(l) {
  if (levelLocked()) return;
  setLevel(l);
}
$('levelPicker').addEventListener('input', e => {
  if (levelLocked()) { e.target.value = game.level; return; }
  userSetLevel(parseInt(e.target.value));
});
$('levelPicker').addEventListener('change', e => e.target.blur());
$('level-down').addEventListener('click', e => { e.currentTarget.blur(); userSetLevel(game.level - 1); });
$('level-up').addEventListener('click', e => { e.currentTarget.blur(); userSetLevel(game.level + 1); });

function updateLock() {
  document.querySelector('.slider-container').classList.toggle('locked', levelLocked());
}

// Αυτόματη αλλαγή επιπέδου
$('btn-auto').addEventListener('click', e => {
  e.currentTarget.blur();
  game.autoLevel = !game.autoLevel;
  $('btn-auto').classList.toggle('selected', game.autoLevel);
  $('auto-check').textContent = game.autoLevel ? '✅' : '⬜';
  if (game.autoLevel) resetLevelRun();
  updateLock();
  updateTopbar();
});

// ---------------------------------------------------------------
// Σήματα, καρδιές και χρόνος επιπέδου
// ---------------------------------------------------------------
function renderBadges(newLevel) {
  $('badges').innerHTML = BADGES.map((b, i) =>
    '<span class="badge' + (game.badges.has(i + 1) ? ' earned' : '') +
    '" title="Επίπεδο ' + (i + 1) + ': ' + b.name + '">' + b.icon + '</span>').join('');
  // μόνο το καινούργιο σήμα κάνει την κίνηση
  [...$('badges').children].forEach((el, i) => { if (i + 1 !== newLevel) el.style.animation = 'none'; });
}
renderBadges();

function renderHearts(justLost) {
  let html = '';
  for (let i = 0; i < HEARTS; i++) {
    const lost = i >= HEARTS - game.misses;
    html += '<span class="' + (lost ? 'lost' : '') + (lost && i === HEARTS - game.misses ? ' just-lost' : '') + '">❤️</span>';
  }
  $('hearts').innerHTML = html;
}

function updateTopbar() {
  $('topbar').classList.toggle('hidden', !(game.autoLevel && game.running));
  const left = Math.max(0, Math.ceil(AUTO_LEVEL_SECONDS - game.autoTime));
  $('timer-text').textContent = 'Επίπεδο ' + game.level + '  ⏱ ' +
    Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  $('timer-fill').style.width = Math.min(100, 100 * game.autoTime / AUTO_LEVEL_SECONDS) + '%';
}

function resetLevelRun() {
  game.autoTime = 0;
  game.misses = 0;
  game.hitYs = [];
  renderHearts();
  updateTopbar();
}

function autoLevelTick(dt) {
  if (!game.autoLevel) return;
  game.autoTime += dt;
  updateTopbar();
  if (game.autoTime >= AUTO_LEVEL_SECONDS) endLevel();
}

// Τέλος επιπέδου: ή το ξαναπαίζει (αν ήταν πολύ αργό) ή κερδίζει σήμα
function endLevel() {
  game.interlude = true;
  clearLetter();
  penguinHide();

  const avg = game.hitYs.length
    ? game.hitYs.reduce((a, b) => a + b, 0) / game.hitYs.length
    : 1;

  if (avg > SLOW_LIMIT) {
    showMessage({
      picture: '🔁',
      title: 'Ας ξαναπαίξουμε το επίπεδο ' + game.level + '!',
      text: 'Προσπάθησε να πατάς τα γράμματα πιο γρήγορα,<br>πριν φτάσουν κοντά στο έδαφος.',
      ms: 3500,
      then: () => { game.interlude = false; resetLevelRun(); spawnLetter(); }
    });
    return;
  }

  const b = BADGES[game.level - 1];
  game.badges.add(game.level);
  renderBadges(game.level);

  if (game.level === 5) { winGame(); return; }

  sound.levelup();
  showMessage({
    picture: b.icon,
    title: 'Μπράβο! Πέρασες το επίπεδο ' + game.level + '!',
    text: 'Κέρδισες το σήμα <b>' + b.name + '</b>.<br>Τώρα τα γράμματα θα πέφτουν πιο γρήγορα!',
    ms: 3500,
    then: () => {
      setLevel(game.level + 1);
      game.interlude = false;
      resetLevelRun();
      penguinSay('Επίπεδο ' + game.level + '! 🚀', 2000);
      spawnLetter();
    }
  });
}

// ---------------------------------------------------------------
// Μηνύματα (ανάμεσα σε επίπεδα, νίκη, τέλος παιχνιδιού)
// ---------------------------------------------------------------
let messageTimer = null;
function showMessage({ picture, title, text, ms, then, button, happy, badges }) {
  const pic = $('msg-picture');
  pic.innerHTML = picture;
  pic.className = happy ? 'happy' : '';
  void pic.offsetWidth;
  pic.classList.add('pop');
  $('msg-title').innerHTML = title;
  $('msg-text').innerHTML = text;
  $('msg-badges').innerHTML = badges ? BADGES.map((b, i) =>
    '<span class="badge' + (game.badges.has(i + 1) ? ' earned' : '') + '" style="animation:none">' + b.icon + '</span>').join(' ') : '';
  $('msg-btn').classList.toggle('hidden', !button);
  if (button) $('msg-btn').textContent = button;
  $('message-screen').classList.remove('hidden');
  clearTimeout(messageTimer);
  if (ms) messageTimer = setTimeout(() => { hideMessage(); if (then) then(); }, ms);
}

function hideMessage() {
  clearTimeout(messageTimer);
  $('message-screen').classList.add('hidden');
}

$('msg-btn').addEventListener('click', e => { e.currentTarget.blur(); hideMessage(); showStartScreen(); });

function winGame() {
  game.running = false;
  updateLock();
  updateTopbar();
  sound.stopMusic();
  sound.win();
  confetti();
  showMessage({
    picture: penguinSVG('happy'),
    happy: true,
    title: '🎉 Ζήτω! Τα κατάφερες! 🎉',
    text: (game.badges.size === BADGES.length
            ? 'Πέρασες όλα τα επίπεδα και μάζεψες όλα τα σήματα!'
            : 'Πέρασες και το πιο γρήγορο επίπεδο!<br>Για να μαζέψεις όλα τα σήματα, ξεκίνα από το επίπεδο 1.') +
          '<br>Οι πόντοι σου: <b>' + game.points + '</b>',
    badges: true,
    button: '🔄 Παίξε ξανά'
  });
}

function gameOver() {
  game.running = false;
  game.interlude = true;
  clearLetter();
  penguinHide();
  updateLock();
  updateTopbar();
  sound.stopMusic();
  sound.gameover();
  showMessage({
    picture: penguinSVG('sad'),
    title: 'Game over',
    text: 'Έπεσαν ' + HEARTS + ' γράμματα στο έδαφος στο επίπεδο ' + game.level + '.<br>' +
          'Οι πόντοι σου: <b>' + game.points + '</b>',
    button: '🔄 Δοκίμασε ξανά'
  });
}

function confetti() {
  const box = $('confetti');
  const colors = ['#FF5252', '#FFEB3B', '#4CAF50', '#2196F3', '#FF9800', '#E91E63', '#00BCD4', '#9C27B0'];
  for (let i = 0; i < 150; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = Math.random() * 100 + '%';
    p.style.background = pick(colors);
    p.style.animationDuration = (2.5 + Math.random() * 2.5) + 's';
    p.style.animationDelay = (Math.random() * 1.5) + 's';
    p.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
    box.appendChild(p);
  }
  setTimeout(() => { box.innerHTML = ''; }, 6500);
}

// Πιγκουίνος για τα μηνύματα: χαρούμενος ή λυπημένος
function penguinSVG(mood) {
  const sad = mood === 'sad';
  const eyes = sad
    ? '<circle cx="40" cy="40" r="5" fill="#000"/><circle cx="60" cy="40" r="5" fill="#000"/>' +
      '<path d="M28,29 L45,21" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M72,29 L55,21" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M34,46 C30,54 30,58 34,60 C38,58 38,54 34,46 Z" fill="#4FC3F7"/>'
    : '<path d="M32,34 Q40,26 48,34" stroke="#000" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M52,34 Q60,26 68,34" stroke="#000" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="30" cy="48" r="5" fill="#FF8A80" opacity="0.8"/><circle cx="70" cy="48" r="5" fill="#FF8A80" opacity="0.8"/>';
  const wings = sad
    ? '<ellipse cx="16" cy="66" rx="10" ry="26" fill="#333" stroke="#000" stroke-width="3" transform="rotate(8 16 66)"/>' +
      '<ellipse cx="84" cy="66" rx="10" ry="26" fill="#333" stroke="#000" stroke-width="3" transform="rotate(-8 84 66)"/>'
    : '<ellipse cx="12" cy="40" rx="10" ry="26" fill="#333" stroke="#000" stroke-width="3" transform="rotate(-35 12 40)"/>' +
      '<ellipse cx="88" cy="40" rx="10" ry="26" fill="#333" stroke="#000" stroke-width="3" transform="rotate(35 88 40)"/>';
  return '<svg viewBox="0 0 100 110">' + wings +
    '<ellipse cx="50" cy="56" rx="38" ry="48" fill="#111" stroke="#000" stroke-width="3"/>' +
    '<ellipse cx="50" cy="70" rx="26" ry="30" fill="#fff"/>' +
    (sad ? '' : '<ellipse cx="38" cy="32" rx="10" ry="12" fill="#fff"/><ellipse cx="62" cy="32" rx="10" ry="12" fill="#fff"/>') +
    (sad ? '<ellipse cx="38" cy="36" rx="10" ry="10" fill="#fff"/><ellipse cx="62" cy="36" rx="10" ry="10" fill="#fff"/>' : '') +
    eyes +
    '<path d="M40,' + (sad ? 50 : 46) + ' L60,' + (sad ? 50 : 46) + ' L50,' + (sad ? 62 : 60) +
    ' Z" fill="#FF6D00" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<ellipse cx="36" cy="104" rx="13" ry="5" fill="#FF6D00" stroke="#000" stroke-width="2.5"/>' +
    '<ellipse cx="64" cy="104" rx="13" ry="5" fill="#FF6D00" stroke="#000" stroke-width="2.5"/></svg>';
}

// ---------------------------------------------------------------
// Τι θα πέφτει
// ---------------------------------------------------------------
document.querySelectorAll('.mode-btn[data-mode]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn[data-mode]').forEach(b => b.classList.remove('selected'));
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
  if (!game.running || game.interlude || game.current) return;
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

function clearLetter() {
  if (game.current) game.current.el.remove();
  game.current = null;
}

// y = 0 μόλις μπαίνει από πάνω, y = 1 πάνω στο έδαφος
function placeLetter(c) {
  const groundTop = gameEl.clientHeight * 0.91;
  const lh = c.el.offsetHeight;
  c.el.style.top = (-lh + c.y * groundTop) + 'px';
}

// Οι πόντοι εμφανίζονται στη θέση του γράμματος (ποτέ πολύ ψηλά, για να φαίνονται)
function floatText(html, cls, c) {
  const f = document.createElement('div');
  f.className = 'float-score ' + cls;
  f.innerHTML = html;
  f.style.left = c.x + '%';
  const h = gameEl.clientHeight;
  const middle = c.el.offsetTop + c.el.offsetHeight / 2 - 25;
  f.style.top = Math.min(h * 0.75, Math.max(h * 0.25, middle)) + 'px';
  gameEl.appendChild(f);
  setTimeout(() => f.remove(), 900);
}

function hitLetter() {
  const c = game.current;
  c.done = true;
  game.current = null;
  c.el.classList.add('popped');
  setTimeout(() => c.el.remove(), 350);
  sound.pop();

  // πόντοι = πόντοι επιπέδου + επιπλέον για γρήγορο πάτημα
  const bonus = SPEED_BONUS[Math.min(2, Math.floor(c.y * 3))];
  const gain = GAIN[game.level - 1] + bonus;
  floatText('+' + gain + (bonus === 2 ? '<span class="bonus">⚡ Αστραπή!</span>' :
                          bonus === 1 ? '<span class="bonus">⚡ Γρήγορα!</span>' : ''), 'plus', c);
  setPoints(game.points + gain);
  game.hitYs.push(c.y);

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

  if (game.autoLevel) {
    // Με την αυτόματη αλλαγή επιπέδου: χάνεται μία καρδιά
    game.misses++;
    renderHearts();
    if (game.misses >= HEARTS) {
      game.interlude = true;
      setTimeout(gameOver, 800);
      return;
    }
  } else if (hadPoints && game.points === 0) {
    // Ελεύθερη εξάσκηση: αν οι πόντοι έπεσαν στο 0, το παιχνίδι μπαίνει σε παύση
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
// Κύριος βρόχος: κατεβάζει το γράμμα και μετράει τον χρόνο του επιπέδου
// ---------------------------------------------------------------
let lastTime = null;
function tick(t) {
  if (lastTime === null) lastTime = t;
  const dt = Math.min(100, t - lastTime) / 1000;
  lastTime = t;

  if (game.running && !game.paused && !game.interlude) {
    autoLevelTick(dt);
    const c = game.current;
    if (!game.interlude && c && !c.done) {
      c.y += dt / FALL_SECONDS[game.level - 1];
      if (c.y >= 1) missLetter();
      else placeLetter(c);
    }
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
  // Space: ξεκινά το παιχνίδι από την αρχική οθόνη, αλλιώς παύση / συνέχεια
  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    if (e.repeat) return;
    if (!$('start-screen').classList.contains('hidden')) startGame();
    else if (game.running && !game.interlude) togglePause();
    return;
  }
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (!game.running || game.paused || game.interlude || !game.current || game.current.done) return;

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
$('btn-pause').addEventListener('click', e => {
  e.currentTarget.blur();
  if (game.running && !game.interlude) togglePause();
});
$('btn-restart').addEventListener('click', e => { e.currentTarget.blur(); showStartScreen(); });
$('btn-music').addEventListener('click', e => { e.currentTarget.blur(); toggleMusic(); });

function startGame() {
  $('start-screen').classList.add('hidden');
  hideMessage();
  lettersEl.innerHTML = '';
  game.running = true;
  game.paused = false;
  game.interlude = false;
  game.current = null;
  game.points = 0;
  $('points').textContent = 0;
  game.hitsSinceComment = 0;
  game.lastChar = null;
  game.badges = new Set();
  renderBadges();
  resetLevelRun();
  updateLock();
  updateTopbar();
  sound.start();
  setTimeout(() => penguinSay('Πάμε! 🐧'), 300);
  setTimeout(spawnLetter, 900);
}

function showStartScreen() {
  game.running = false;
  game.paused = false;
  game.interlude = false;
  game.current = null;
  lettersEl.innerHTML = '';
  document.querySelectorAll('.float-score').forEach(f => f.remove());
  $('confetti').innerHTML = '';
  penguinHide();
  hideMessage();
  $('pause-screen').classList.add('hidden');
  $('btn-pause').textContent = '⏸️ Παύση';
  $('start-screen').classList.remove('hidden');
  updateLock();
  updateTopbar();
  sound.stopMusic();
}

function togglePause(zeroPoints = false) {
  game.paused = !game.paused;
  if (game.paused) {
    $('pause-title').textContent = zeroPoints ? '😮 Οι πόντοι σου έγιναν 0!' : '⏸️ Παύση';
    $('pause-text').innerHTML = zeroPoints
      ? 'Μήπως να δοκιμάσεις ένα πιο αργό επίπεδο;<br>Πάτησε <span class="key">Space</span> ή <b>▶️ Συνέχεια</b> για να συνεχίσεις.'
      : 'Πάτησε <span class="key">Space</span> ή <b>▶️ Συνέχεια</b> για να συνεχίσεις.';
  } else if (!game.current) {
    setTimeout(spawnLetter, 300);
  }
  $('pause-screen').classList.toggle('hidden', !game.paused);
  $('btn-pause').textContent = game.paused ? '▶️ Συνέχεια' : '⏸️ Παύση';
  if (game.paused) sound.stopMusic(); else sound.startMusic();
}

function toggleMusic() {
  sound.musicOn = !sound.musicOn;
  $('btn-music').textContent = sound.musicOn ? '🔊' : '🔇';
  $('btn-music').title = sound.musicOn ? 'Κλείσε τη μουσική' : 'Άνοιξε τη μουσική';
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
  levelupAudio: new Audio('levelup.wav'),
  winAudio: new Audio('win.wav'),
  gameoverAudio: new Audio('gameover.wav'),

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

  pop()      { this.play(this.popAudio); },
  miss()     { this.play(this.missAudio); },
  levelup()  { this.play(this.levelupAudio); },
  win()      { this.play(this.winAudio); },
  gameover() { this.play(this.gameoverAudio); },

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

// Αρχική εικόνα: καρδιές και πάνω μπάρα (κρυφή μέχρι να ξεκινήσει το παιχνίδι)
renderHearts();
updateTopbar();
