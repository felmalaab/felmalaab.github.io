/* تحدي المعرفة — منطق اللعبة */
(function () {
  'use strict';

  var ROUND = 12;          // عدد الأسئلة في الجولة
  var TIME = 20;           // ثواني لكل سؤال
  var BEST_KEY = 'tahaddi-marifa-best-v1';
  var SOUND_KEY = 'tahaddi-marifa-sound-v1';
  var C = 2 * Math.PI * 19; // محيط حلقة المؤقت

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- أيقونات SVG (بدون صور أو خطوط خارجية) ---------- */
  function ico(paths, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '" ' +
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + paths + '</svg>';
  }
  var ICONS = {
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5.5A2.5 2.5 0 0 0 8 9.5"/><path d="M16 5h2.5A2.5 2.5 0 0 1 16 9.5"/><path d="M12 13v3"/><path d="M10 16h4l.7 4H9.3L10 16Z"/><path d="M8.5 20h7"/>',
    football: '<circle cx="12" cy="12" r="9"/><path d="m12 7 3 2.2-1.1 3.6H10L9 9.2 12 7Z"/><path d="M12 3v4"/><path d="m4.3 9.6 4.7-.4"/><path d="m19.7 9.6-4.7-.4"/><path d="m6.6 19 2.4-3.2"/><path d="m17.4 19-2.4-3.2"/>',
    clapper: '<rect x="3" y="4.5" width="18" height="15" rx="2.2"/><path d="M7.6 4.5v15"/><path d="M16.4 4.5v15"/><path d="M3 9.2h4.6"/><path d="M3 14.8h4.6"/><path d="M16.4 9.2H21"/><path d="M16.4 14.8H21"/>',
    temple: '<path d="M3 9 12 3l9 6"/><path d="M5 9v9"/><path d="M9.5 9v9"/><path d="M14.5 9v9"/><path d="M19 9v9"/><path d="M3 18h18"/><path d="M2.5 21h19"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.4 3 14.6 0 18"/><path d="M12 3c-3 3.4-3 14.6 0 18"/>',
    bulb: '<path d="M9.5 18h5"/><path d="M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6V18h5.4v-2.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3Z"/>',
    star: '<path d="m12 3.6 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.6l-5.4 2.9 1-6.1L3.2 10.1l6.1-.9L12 3.6Z"/>',
    thumbsUp: '<path d="M7 21V10l4-7 1.4.7c.5.3.8.9.6 1.5L12 9h5.5a2 2 0 0 1 2 2.4l-1.3 6.2A2 2 0 0 1 16.2 19H7"/><path d="M7 10H4v11h3"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19h14"/>',
    scissors: '<circle cx="6.5" cy="6.5" r="2.2"/><circle cx="6.5" cy="17.5" r="2.2"/><path d="M8.3 8.2 20 18"/><path d="M8.3 15.8 20 6"/>',
    soundOn: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4H4Z"/><path d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18.5 7a7 7 0 0 1 0 10"/>',
    soundOff: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4H4Z"/><path d="m16.5 9.5 4 5"/><path d="m20.5 9.5-4 5"/>'
  };

  var CAT_ICON = { football: 'football', art: 'clapper', history: 'temple', geo: 'globe', general: 'bulb' };

  var state = {
    cat: null,
    pools: null,
    idx: 0,
    level: 0,
    score: 0,
    correct: 0,
    helpLeft: 1,
    timeLeft: TIME,
    locked: true,
    timerId: null,
    current: null,
    soundOn: true
  };

  /* ---------- أدوات ---------- */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function show(id) {
    ['screen-home', 'screen-quiz', 'screen-result'].forEach(function (s) {
      $(s).classList.toggle('active', s === id);
    });
    window.scrollTo(0, 0);
  }
  function bests() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveBest(catId, score) {
    var b = bests();
    var prev = b[catId] || 0;
    if (score > prev) { b[catId] = score; try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {} }
    return Math.max(prev, score);
  }

  /* ---------- صوت ---------- */
  var actx = null;
  function audio() {
    if (!state.soundOn) return null;
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, delay, vol) {
    var ctx = audio(); if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function sfxCorrect() { tone(660, 0.12, 'sine', 0, 0.18); tone(990, 0.16, 'sine', 0.10, 0.16); }
  function sfxWrong() { tone(220, 0.22, 'sawtooth', 0, 0.12); tone(160, 0.26, 'sawtooth', 0.10, 0.10); }
  function sfxTick() { tone(1200, 0.05, 'square', 0, 0.05); }
  function sfxClick() { tone(520, 0.05, 'triangle', 0, 0.07); }
  function sfxEnd() { tone(520, 0.12, 'sine', 0, 0.15); tone(660, 0.12, 'sine', 0.12, 0.15); tone(880, 0.2, 'sine', 0.24, 0.16); }

  function vibrate(pattern) {
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
  }

  /* ---------- الشاشة الرئيسية ---------- */
  function renderCats() {
    var wrap = $('cats');
    wrap.innerHTML = '';
    var b = bests();
    window.QUIZ_CATS.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat';
      btn.style.setProperty('--accent', cat.color);
      var best = b[cat.id] || 0;
      btn.innerHTML =
        '<span class="cat-ico" aria-hidden="true">' + ico(ICONS[CAT_ICON[cat.id]] || ICONS.bulb, 26) + '</span>' +
        '<span class="cat-name">' + cat.name + '</span>' +
        '<span class="cat-desc">' + cat.desc + '</span>' +
        (best ? '<span class="cat-best">' + ico(ICONS.trophy, 12) + ' أفضل نتيجة ' + best + '</span>'
              : '<span class="cat-best empty">لسه مالعبتش</span>');
      btn.addEventListener('click', function () { sfxClick(); startGame(cat); });
      wrap.appendChild(btn);
    });
  }

  /* ---------- بناء الجولة ---------- */
  function makePools(cat) {
    var pools = { 0: [], 1: [], 2: [] };
    cat.qs.forEach(function (q) { pools[q.d || 0].push(q); });
    pools[0] = shuffle(pools[0].slice());
    pools[1] = shuffle(pools[1].slice());
    pools[2] = shuffle(pools[2].slice());
    return pools;
  }
  function pick(level) {
    var order = [level, level - 1, level + 1, 0, 1, 2];
    for (var i = 0; i < order.length; i++) {
      var p = state.pools[order[i]];
      if (p && p.length) return p.shift();
    }
    return null;
  }

  function startGame(cat) {
    state.cat = cat;
    state.pools = makePools(cat);
    state.idx = 0;
    state.level = 0;
    state.score = 0;
    state.correct = 0;
    state.helpLeft = 1;
    state.locked = true;
    $('quiz-cat').textContent = cat.name;
    $('quiz-foot-cat').textContent = 'تحدي المعرفة · ' + cat.name + ' · جولة من ' + ROUND + ' أسئلة';
    $('quiz-score').textContent = '0';
    $('help-count').textContent = '1';
    $('btn-help').disabled = false;
    $('feedback').textContent = '';
    $('feedback').className = 'feedback';
    show('screen-quiz');
    nextQuestion();
  }

  function levelName(l) { return l === 0 ? 'سهل' : (l === 1 ? 'متوسط' : 'صعب'); }

  function nextQuestion() {
    if (state.idx >= ROUND) { finish(); return; }
    var raw = pick(state.level);
    if (!raw) { finish(); return; }

    var opts = shuffle([raw.c].concat(raw.w));
    state.current = {
      q: raw.q,
      options: opts,
      correctIdx: opts.indexOf(raw.c),
      d: raw.d || 0
    };

    $('quiz-count').textContent = 'سؤال ' + (state.idx + 1) + ' من ' + ROUND;
    $('level-chip').textContent = levelName(state.current.d);
    $('progress').style.width = ((state.idx / ROUND) * 100) + '%';
    $('question').textContent = state.current.q;
    $('feedback').textContent = '';
    $('feedback').className = 'feedback';

    var box = $('options');
    box.innerHTML = '';
    var letters = ['أ', 'ب', 'ج', 'د'];
    state.current.options.forEach(function (text, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.dataset.i = i;
      b.innerHTML = '<span class="idx">' + letters[i] + '</span><span class="txt">' + text + '</span>';
      b.addEventListener('click', function () { answer(i); });
      box.appendChild(b);
    });

    state.locked = false;
    startTimer();
  }

  function startTimer() {
    clearInterval(state.timerId);
    state.timeLeft = TIME;
    paintTimer();
    state.timerId = setInterval(function () {
      state.timeLeft -= 0.1;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        paintTimer();
        clearInterval(state.timerId);
        if (!state.locked) answer(-1);
        return;
      }
      paintTimer();
      var s = Math.ceil(state.timeLeft);
      if (s <= 5 && Math.abs(state.timeLeft - s) < 0.06) sfxTick();
    }, 100);
  }

  function paintTimer() {
    var ratio = clamp(state.timeLeft / TIME, 0, 1);
    $('ring-fg').style.strokeDashoffset = String(C * (1 - ratio));
    $('timer-num').textContent = String(Math.ceil(state.timeLeft));
    $('timer-ring').classList.toggle('low', state.timeLeft <= 5);
  }

  function answer(choice) {
    if (state.locked) return;
    state.locked = true;
    clearInterval(state.timerId);

    var cur = state.current;
    var isCorrect = choice === cur.correctIdx;
    var buttons = $('options').querySelectorAll('.opt');

    buttons.forEach(function (b) {
      b.disabled = true;
      var i = Number(b.dataset.i);
      if (i === cur.correctIdx) b.classList.add('correct');
      else if (i === choice) b.classList.add('wrong');
    });

    var fb = $('feedback');
    if (isCorrect) {
      var gain = 100 + Math.round(state.timeLeft * 5);
      state.score += gain;
      state.correct += 1;
      $('quiz-score').textContent = String(state.score);
      $('quiz-score').classList.add('bump');
      setTimeout(function () { $('quiz-score').classList.remove('bump'); }, 180);
      fb.textContent = 'صح ✔  +' + gain + ' نقطة';
      fb.className = 'feedback ok';
      sfxCorrect();
      vibrate(35);
    } else {
      fb.textContent = choice === -1 ? 'الوقت خلص ⏱' : 'غلط ✖  الإجابة الصح: ' + cur.options[cur.correctIdx];
      fb.className = 'feedback no';
      sfxWrong();
      vibrate([0, 45, 60, 45]);
    }

    var i2 = state.idx;
    if (i2 < 4) state.level = 0;
    else if (i2 === 4) state.level = 1;
    else state.level = isCorrect ? clamp(state.level + 1, 0, 2) : clamp(state.level - 1, 0, 2);

    state.idx += 1;
    setTimeout(function () {
      if (state.idx >= ROUND) finish();
      else nextQuestion();
    }, isCorrect ? 850 : 1500);
  }

  function useHelp() {
    if (state.helpLeft <= 0 || state.locked) return;
    var cur = state.current;
    var wrong = [];
    cur.options.forEach(function (_, i) { if (i !== cur.correctIdx) wrong.push(i); });
    shuffle(wrong);
    var kill = wrong.slice(0, 2);
    $('options').querySelectorAll('.opt').forEach(function (b) {
      if (kill.indexOf(Number(b.dataset.i)) >= 0) b.classList.add('removed');
    });
    state.helpLeft = 0;
    $('help-count').textContent = '0';
    $('btn-help').disabled = true;
    sfxClick();
    vibrate(20);
  }

  /* ---------- النتيجة ---------- */
  function finish() {
    clearInterval(state.timerId);
    var total = state.idx || ROUND;
    var best = saveBest(state.cat.id, state.score);
    var pct = Math.round((state.correct / total) * 100);
    var icon = 'book', title = 'محتاج تدريب', sub = 'جرب تاني، الأسئلة بتتكرر بشكل مختلف.';
    if (pct >= 90) { icon = 'trophy'; title = 'أسطورة!'; sub = 'نتيجة نادرة، شكلك متابع كل حاجة.'; }
    else if (pct >= 70) { icon = 'star'; title = 'شغل عالي!'; sub = 'قريب جدًا من الكمال، كمّل.'; }
    else if (pct >= 50) { icon = 'thumbsUp'; title = 'كويس، تقدر أحسن'; sub = 'نص الطريق، جرّب جولة تانية.'; }

    $('result-emoji').innerHTML = ico(ICONS[icon], 64);
    $('result-title').textContent = title;
    $('result-sub').textContent = sub;
    $('result-line').textContent = 'قسم ' + state.cat.name + ' · ' + state.correct + ' إجابة صح من ' + total + ' · ' + pct + '٪';
    $('result-score').textContent = String(state.score);
    $('result-correct').textContent = String(state.correct);
    $('result-best').textContent = String(best);
    show('screen-result');
    sfxEnd();
    vibrate([0, 30, 50, 30, 50, 60]);
  }

  function share() {
    var total = state.idx || ROUND;
    var text = 'تحدي المعرفة 🏆\nقسم: ' + state.cat.name +
      '\nالنتيجة: ' + state.score + ' نقطة' +
      '\nإجابات صح: ' + state.correct + ' من ' + total +
      '\nتعالى اكسبني 👇\n' + location.href;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  /* ---------- ربط الأزرار ---------- */
  $('btn-help').innerHTML = '<span class="ico" aria-hidden="true">' + ico(ICONS.scissors, 15) + '</span> حذف إجابتين <b id="help-count">1</b>';
  $('btn-help').addEventListener('click', useHelp);
  $('btn-quit').addEventListener('click', function () {
    clearInterval(state.timerId);
    state.locked = true;
    show('screen-home');
    renderCats();
  });
  $('btn-share').addEventListener('click', share);
  $('btn-again').addEventListener('click', function () { sfxClick(); startGame(state.cat); });
  $('btn-home').addEventListener('click', function () {
    sfxClick();
    show('screen-home');
    renderCats();
  });

  var soundBtn = $('sound-toggle');
  function paintSound() {
    soundBtn.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
    $('sound-icon').innerHTML = ico(state.soundOn ? ICONS.soundOn : ICONS.soundOff, 16);
    $('sound-label').textContent = state.soundOn ? 'الصوت شغال' : 'الصوت مقفول';
  }
  try { state.soundOn = localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) {}
  paintSound();
  soundBtn.addEventListener('click', function () {
    state.soundOn = !state.soundOn;
    try { localStorage.setItem(SOUND_KEY, state.soundOn ? '1' : '0'); } catch (e) {}
    paintSound();
    if (state.soundOn) sfxClick();
  });

  // تسجيل service worker للتشغيل أوفلاين
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  renderCats();
})();
