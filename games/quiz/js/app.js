/* سؤال وجواب — منطق اللعبة (نظام مستويات) */
(function () {
  'use strict';

  var LEVELS = 8;          // عدد المستويات في كل قسم
  var PER_LEVEL = 10;      // أسئلة المستوى
  var PASS = 7;            // إجابات صح لفتح المستوى اللي بعده
  var PROG_KEY = 'soal-wagawab-progress-v1';
  var SOUND_KEY = 'soal-wagawab-sound-v1';
  var C = 2 * Math.PI * 19; // محيط حلقة المؤقت

  /* إعداد المستويات: توزيع الأسئلة (سهل / متوسط / صعب) ووقت السؤال */
  var CFG = [
    { mix: [10, 0, 0], time: 20, label: 'سهل' },
    { mix: [8, 2, 0], time: 20, label: 'سهل' },
    { mix: [5, 5, 0], time: 20, label: 'سهل ومتوسط' },
    { mix: [2, 8, 0], time: 20, label: 'متوسط' },
    { mix: [0, 8, 2], time: 18, label: 'متوسط' },
    { mix: [0, 5, 5], time: 18, label: 'متوسط وصعب' },
    { mix: [0, 2, 8], time: 15, label: 'صعب' },
    { mix: [0, 0, 10], time: 15, label: 'صعب' }
  ];

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(Number(d)); }); }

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
    star: '<path d="m12 3.4 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.7 6.4 20.6l1.1-6.2L3 10l6.2-.9L12 3.4Z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/>',
    scissors: '<circle cx="6.5" cy="6.5" r="2.2"/><circle cx="6.5" cy="17.5" r="2.2"/><path d="M8.3 8.2 20 18"/><path d="M8.3 15.8 20 6"/>',
    soundOn: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4H4Z"/><path d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18.5 7a7 7 0 0 1 0 10"/>',
    soundOff: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4H4Z"/><path d="m16.5 9.5 4 5"/><path d="m20.5 9.5-4 5"/>'
  };

  /* نجمة مفرغة أو مليانة */
  function starIcon(size, filled) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" ' +
      (filled ? 'fill="currentColor" stroke="currentColor" stroke-width="1.2"' : 'fill="none" stroke="currentColor" stroke-width="1.6"') +
      ' stroke-linejoin="round" aria-hidden="true">' +
      '<path d="m12 3.4 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.7 6.4 20.6l1.1-6.2L3 10l6.2-.9L12 3.4Z"/></svg>';
  }

  var CAT_ICON = { football: 'football', art: 'clapper', history: 'temple', geo: 'globe', general: 'bulb' };

  var state = {
    cat: null,
    lvl: 1,
    set: [],
    idx: 0,
    score: 0,
    correct: 0,
    helpLeft: 1,
    skipLeft: 1,
    awaitingAd: false,
    timeLeft: 20,
    timeMax: 20,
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
    ['screen-home', 'screen-levels', 'screen-quiz', 'screen-result'].forEach(function (s) {
      $(s).classList.toggle('active', s === id);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- التقدم المحفوظ ---------- */
  function allProg() {
    try { return JSON.parse(localStorage.getItem(PROG_KEY)) || {}; } catch (e) { return {}; }
  }
  function catProg(id) {
    var p = allProg()[id];
    return (p && typeof p === 'object') ? p : {};
  }
  function lvlRec(id, lvl) {
    var r = catProg(id)[lvl];
    return (r && typeof r === 'object') ? r : null;
  }
  function isUnlocked(id, lvl) {
    if (lvl <= 1) return true;
    var prev = lvlRec(id, lvl - 1);
    return !!(prev && prev.s > 0);
  }
  function catStars(id) {
    var p = catProg(id), t = 0;
    for (var k in p) { if (Object.prototype.hasOwnProperty.call(p, k)) t += (p[k].s || 0); }
    return t;
  }
  function topLevel(id) {
    var top = 1;
    for (var i = 1; i <= LEVELS; i++) { if (isUnlocked(id, i)) top = i; }
    return top;
  }
  function saveResult(id, lvl, stars, correct, score) {
    var p = allProg();
    if (!p[id] || typeof p[id] !== 'object') p[id] = {};
    var prev = p[id][lvl] || { s: 0, best: 0 };
    p[id][lvl] = {
      s: Math.max(prev.s || 0, stars),
      best: Math.max(prev.best || 0, score),
      c: Math.max(prev.c || 0, correct)
    };
    try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch (e) {}
    return p[id][lvl].best;
  }
  function starsFor(correct) {
    if (correct >= 9) return 3;
    if (correct >= 8) return 2;
    if (correct >= PASS) return 1;
    return 0;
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
  function sfxStar() { tone(880, 0.1, 'sine', 0, 0.14); tone(1180, 0.14, 'sine', 0.08, 0.13); }

  function vibrate(pattern) {
    if (navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
  }

  /* ---------- الشاشة الرئيسية ---------- */
  function renderCats() {
    var wrap = $('cats');
    wrap.innerHTML = '';
    window.QUIZ_CATS.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat';
      btn.style.setProperty('--accent', cat.color);
      var stars = catStars(cat.id);
      var top = topLevel(cat.id);
      var chip = stars > 0
        ? '<span class="cat-best">' + starIcon(12, true) + ' ' + ar(stars) + ' / ' + ar(LEVELS * 3) + ' نجمة</span>'
        : '<span class="cat-best empty">' + starIcon(12, false) + ' لسه مالعبتش</span>';
      btn.innerHTML =
        '<span class="cat-ico" aria-hidden="true">' + ico(ICONS[CAT_ICON[cat.id]] || ICONS.bulb, 26) + '</span>' +
        '<span class="cat-name">' + cat.name + '</span>' +
        '<span class="cat-desc">' + cat.desc + '</span>' +
        chip;
      btn.addEventListener('click', function () { sfxClick(); openLevels(cat); });
      wrap.appendChild(btn);
    });
  }

  /* ---------- شاشة المستويات ---------- */
  function openLevels(cat) {
    state.cat = cat;
    renderLevels();
    show('screen-levels');
  }

  function renderLevels() {
    var cat = state.cat;
    var stars = catStars(cat.id);
    var total = LEVELS * 3;
    var top = topLevel(cat.id);

    $('lv-cat-name').textContent = cat.name;
    $('lv-cat-sub').textContent = ar(LEVELS) + ' مستويات · ' + ar(PER_LEVEL) + ' أسئلة لكل مستوى';
    $('lv-sum-ico').innerHTML = starIcon(13, true);
    $('lv-sum-stars').textContent = ar(stars) + ' / ' + ar(total);
    $('lv-bar-fill').style.width = ((stars / total) * 100) + '%';

    var nextLvl = 0;
    for (var n = 1; n <= LEVELS; n++) {
      var rec0 = lvlRec(cat.id, n);
      if (!rec0 || !rec0.s) { nextLvl = n; break; }
    }
    $('lv-sum-next').textContent = nextLvl
      ? 'المستوى ' + ar(nextLvl) + ' · جاوب ' + ar(PASS) + ' صح من ' + ar(PER_LEVEL) + ' تفتح اللي بعده'
      : 'خلصت كل مستويات القسم ده 👏 جرّب قسم تاني';

    var playBtn = $('btn-play-next');
    playBtn.textContent = 'العب المستوى ' + ar(nextLvl || LEVELS);
    playBtn.onclick = function () {
      sfxClick();
      startLevel(cat, nextLvl || LEVELS);
    };

    var wrap = $('levels');
    wrap.innerHTML = '';

    for (var lvl = 1; lvl <= LEVELS; lvl++) {
      var open = isUnlocked(cat.id, lvl);
      var rec = lvlRec(cat.id, lvl);
      var lvlStars = rec ? (rec.s || 0) : 0;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lv' + (open ? '' : ' locked') + (open && lvl === top && !lvlStars ? ' cur' : '');
      if (!open) b.disabled = true;
      b.setAttribute('aria-label', 'المستوى ' + ar(lvl) + (open ? (' · ' + ar(lvlStars) + ' نجوم') : ' · مقفول'));

      var body = '<span class="lv-title">المستوى ' + ar(lvl) + '</span>' +
                 '<span class="lv-diff">' + CFG[lvl - 1].label + '</span>';
      if (open) {
        body += '<span class="lv-stars" aria-hidden="true">';
        for (var s2 = 1; s2 <= 3; s2++) {
          body += '<span class="' + (s2 <= lvlStars ? '' : 'off') + '">' + starIcon(10, s2 <= lvlStars) + '</span>';
        }
        body += '</span>';
      } else {
        body += '<span class="lv-lock-row">' + ico(ICONS.lock, 11) + ' مقفول</span>';
      }

      b.innerHTML = '<span class="lv-badge">' + ar(lvl) + '</span><span class="lv-body">' + body + '</span>';

      (function (l) {
        b.addEventListener('click', function () {
          if (!isUnlocked(cat.id, l)) return;
          sfxClick();
          startLevel(cat, l);
        });
      })(lvl);

      wrap.appendChild(b);
    }
  }

  /* ---------- بناء مجموعة أسئلة المستوى ---------- */
  /* نطاقات الصعوبة: ١ سهل · ٢ متوسط · ٣ صعب · ٤ خبير */
  var BAND_OF_LEVEL = [1, 1, 2, 2, 3, 3, 4, 4];
  var lastSet = {};

  function bandOf(q) {
    if (q.lv) return q.lv <= 1 ? 1 : (q.lv === 2 ? 2 : (q.lv === 3 ? 3 : 4));
    var d = q.d || 0;
    return d === 0 ? 1 : (d === 1 ? 2 : 3);
  }

  function buildSet(cat, lvl) {
    var band = BAND_OF_LEVEL[lvl - 1];
    var prev = lastSet[cat.id] || [];
    var pool = cat.qs.filter(function (q) { return bandOf(q) === band; });
    var out = [], used = {};

    function pull(list) {
      for (var i = 0; i < list.length && out.length < PER_LEVEL; i++) {
        var q = list[i];
        if (used[q.q]) continue;
        used[q.q] = 1; out.push(q);
      }
    }

    // ١) البول النضيف: أسئلة نفس النطاق اللي مجاتش في المستوى اللي قبله
    pull(shuffle(pool.filter(function (q) { return prev.indexOf(q.q) < 0; })));
    // ٢) لو مش كفاية، نكمل من نفس النطاق كله
    if (out.length < PER_LEVEL) pull(shuffle(pool));
    // ٣) آخر حل، نكمل من باقي أسئلة القسم
    if (out.length < PER_LEVEL) pull(shuffle(cat.qs));

    lastSet[cat.id] = out.map(function (q) { return q.q; });
    return shuffle(out).slice(0, PER_LEVEL);
  }

  /* ---------- اللعب ---------- */
  function startLevel(cat, lvl) {
    if (!isUnlocked(cat.id, lvl)) return;
    state.cat = cat;
    state.lvl = lvl;
    state.set = buildSet(cat, lvl);
    state.idx = 0;
    state.score = 0;
    state.correct = 0;
    state.helpLeft = 1;
    state.skipLeft = 1;
    state.awaitingAd = false;
    state.timeMax = CFG[lvl - 1].time;
    state.locked = true;

    $('quiz-cat').textContent = cat.name;
    $('quiz-foot-cat').textContent = 'سؤال وجواب · ' + cat.name + ' · المستوى ' + ar(lvl);
    $('quiz-score').textContent = ar(0);
    $('help-count').textContent = ar(1);
    $('btn-help').disabled = false;
    if ($('btn-skip')) { $('btn-skip').disabled = false; $('skip-count').textContent = ar(1); }
    $('feedback').textContent = '';
    $('feedback').className = 'feedback';
    $('progress').style.width = '0%';
    show('screen-quiz');
    nextQuestion();
  }

  function diffName(d) { return d === 0 ? 'سهل' : (d === 1 ? 'متوسط' : 'صعب'); }

  function nextQuestion() {
    if (state.idx >= PER_LEVEL) { finish(); return; }
    var raw = state.set[state.idx];
    if (!raw) { finish(); return; }

    var opts = shuffle([raw.c].concat(raw.w));
    state.current = {
      q: raw.q,
      options: opts,
      correctIdx: opts.indexOf(raw.c),
      d: raw.d || 0
    };

    $('quiz-count').textContent = 'المستوى ' + ar(state.lvl) + ' · سؤال ' + ar(state.idx + 1) + ' من ' + ar(PER_LEVEL);
    $('level-chip').textContent = diffName(state.current.d);
    $('progress').style.width = ((state.idx / PER_LEVEL) * 100) + '%';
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
    state.timeLeft = state.timeMax;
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
    var ratio = clamp(state.timeLeft / state.timeMax, 0, 1);
    $('ring-fg').style.strokeDashoffset = String(C * (1 - ratio));
    $('timer-num').textContent = ar(Math.ceil(state.timeLeft));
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
      $('quiz-score').textContent = ar(state.score);
      $('quiz-score').classList.add('bump');
      setTimeout(function () { $('quiz-score').classList.remove('bump'); }, 180);
      fb.textContent = 'صح ✔  +' + ar(gain) + ' نقطة';
      fb.className = 'feedback ok';
      sfxCorrect();
      vibrate(35);
    } else {
      fb.textContent = choice === -1 ? 'الوقت خلص ⏱' : 'غلط ✖  الإجابة الصح: ' + cur.options[cur.correctIdx];
      fb.className = 'feedback no';
      sfxWrong();
      vibrate([0, 45, 60, 45]);
    }

    state.idx += 1;
    setTimeout(function () {
      if (state.idx >= PER_LEVEL) finish();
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
    $('help-count').textContent = ar(0);
    $('btn-help').disabled = true;
    sfxClick();
    vibrate(20);
  }

  /* ---------- تخطي سؤال مقابل إعلان مكافأة (داخل تطبيق أندرويد فقط) ---------- */
  function hasAds() {
    return !!(window.AndroidAds && window.AndroidAds.showRewarded);
  }

  function useSkip() {
    if (!hasAds() || state.skipLeft <= 0 || state.locked || state.awaitingAd) return;
    state.awaitingAd = true;
    sfxClick();
    try { window.AndroidAds.showRewarded(); } catch (e) { state.awaitingAd = false; }
  }

  window.quizSkipReward = function () {
    if (!state.awaitingAd) return;
    state.awaitingAd = false;
    if (state.skipLeft <= 0 || state.locked) return;
    state.skipLeft -= 1;
    if ($('skip-count')) $('skip-count').textContent = ar(state.skipLeft);
    if ($('btn-skip')) $('btn-skip').disabled = state.skipLeft <= 0;
    clearInterval(state.timerId);
    state.locked = true;
    state.idx += 1;
    var fb = $('feedback');
    fb.textContent = 'اتخطى السؤال ➡';
    fb.className = 'feedback ok';
    vibrate(20);
    setTimeout(function () {
      if (state.idx >= PER_LEVEL) finish();
      else nextQuestion();
    }, 650);
  };

  window.quizSkipFailed = function () {
    state.awaitingAd = false;
    var fb = $('feedback');
    fb.textContent = 'لازم تشوف الإعلان كامل عشان تاخد التخطي';
    fb.className = 'feedback no';
  };

  /* ---------- النتيجة ---------- */
  function finish() {
    clearInterval(state.timerId);
    var stars = starsFor(state.correct);
    var passed = state.correct >= PASS;
    var best = saveResult(state.cat.id, state.lvl, stars, state.correct, state.score);
    var isLast = state.lvl >= LEVELS;

    var box = $('result-stars');
    box.innerHTML = '';
    for (var i = 1; i <= 3; i++) {
      box.innerHTML += '<span class="' + (i <= stars ? '' : 'off') + '">' + starIcon(34, i <= stars) + '</span>';
    }

    var title, sub;
    if (passed && isLast) {
      title = 'خلّصت القسم!';
      sub = 'كل مستويات ' + state.cat.name + ' خلصت. جرّب قسم تاني أو كسّر رقمك في نفس المستوى.';
    } else if (passed) {
      title = stars === 3 ? 'ممتاز!' : 'عدّيت!';
      sub = 'اتفتح لك المستوى ' + ar(state.lvl + 1) + ' في قسم ' + state.cat.name + '. كمّل وأثبت نفسك.';
    } else {
      title = 'لسه محتاج شوية';
      sub = 'المستوى اللي بعده بيتفتح بـ' + ar(PASS) + ' إجابات صح من ' + ar(PER_LEVEL) + '. جرّب تاني، إنت قريب.';
    }

    $('result-title').textContent = title;
    $('result-sub').textContent = sub;
    $('result-line').textContent = 'قسم ' + state.cat.name + ' · المستوى ' + ar(state.lvl) + ' · ' + ar(state.correct) + ' من ' + ar(PER_LEVEL) + ' صح';
    $('result-score').textContent = ar(state.score);
    $('result-correct').textContent = ar(state.correct);
    $('result-best').textContent = ar(best);

    var nextBtn = $('btn-next');
    if (passed && !isLast) {
      nextBtn.style.display = 'block';
      nextBtn.textContent = 'المستوى ' + ar(state.lvl + 1);
    } else {
      nextBtn.style.display = 'none';
    }

    show('screen-result');
    sfxEnd();
    if (stars > 0) setTimeout(sfxStar, 420);
    vibrate([0, 30, 50, 30, 50, 60]);
  }

  function share() {
    var stars = starsFor(state.correct);
    var starLine = stars ? '\n' + new Array(stars + 1).join('⭐') : '';
    var text = 'سؤال وجواب 🏆\nقسم ' + state.cat.name + ' · المستوى ' + ar(state.lvl) +
      starLine +
      '\n' + ar(state.correct) + ' من ' + ar(PER_LEVEL) + ' صح' +
      '\n' + ar(state.score) + ' نقطة' +
      '\nتعالى اكسبني 👇\n' + location.href;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  /* ---------- ربط الأزرار ---------- */
  $('btn-help').innerHTML = '<span class="ico" aria-hidden="true">' + ico(ICONS.scissors, 15) + '</span> حذف إجابتين <b id="help-count">' + ar(1) + '</b>';
  $('btn-help').addEventListener('click', useHelp);

  if (hasAds() && $('btn-skip') && $('skip-row')) {
    $('btn-skip').innerHTML = 'تخطي سؤال <b id="skip-count">' + ar(1) + '</b>';
    $('btn-skip').addEventListener('click', useSkip);
    $('skip-row').hidden = false;
  }

  $('btn-quit').addEventListener('click', function () {
    clearInterval(state.timerId);
    state.locked = true;
    renderLevels();
    show('screen-levels');
  });

  $('lv-back').addEventListener('click', function () {
    sfxClick();
    renderCats();
    show('screen-home');
  });

  $('btn-share').addEventListener('click', share);

  $('btn-next').addEventListener('click', function () {
    sfxClick();
    if (state.lvl < LEVELS && isUnlocked(state.cat.id, state.lvl + 1)) startLevel(state.cat, state.lvl + 1);
  });

  $('btn-again').addEventListener('click', function () { sfxClick(); startLevel(state.cat, state.lvl); });

  $('btn-levels').addEventListener('click', function () {
    sfxClick();
    renderLevels();
    show('screen-levels');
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

  /* زر الرجوع في الهاتف: يتنقّل جوه اللعبة بدل ما يقفل التطبيق */
  window.quizBack = function () {
    var active = document.querySelector('.screen.active');
    var id = active ? active.id : 'screen-home';
    if (id === 'screen-quiz') {
      clearInterval(state.timerId);
      state.locked = true;
      state.awaitingAd = false;
      renderLevels();
      show('screen-levels');
      return true;
    }
    if (id === 'screen-result') {
      renderLevels();
      show('screen-levels');
      return true;
    }
    if (id === 'screen-levels') {
      renderCats();
      show('screen-home');
      return true;
    }
    return false;
  };

  /* تثبيت التطبيق (PWA) — في نسخة الويب بس، مش جوه الأبلكيشن */
  var installEvt = null;
  var installBtn = document.getElementById('install-btn');
  var insideApp = !!(window.AndroidAds && window.AndroidAds.showRewarded);
  if (insideApp && installBtn) { installBtn.hidden = true; installBtn.style.display = 'none'; }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    if (insideApp) return;
    installEvt = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!installEvt) return;
      installEvt.prompt();
      installEvt.userChoice.then(function () {
        installEvt = null;
        installBtn.hidden = true;
      });
    });
  }
  window.addEventListener('appinstalled', function () {
    if (installBtn) installBtn.hidden = true;
  });

  renderCats();
})();
