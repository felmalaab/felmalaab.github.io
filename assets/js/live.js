/* ==========================================================================
   في الملعب — طبقة النتائج الحية (مجانية بالكامل، بدون أي مفتاح API)
   المصدر: ESPN Public Scoreboard API (بيانات عامة ومتاحة للمتصفح مباشرة)
   - بتحدّث الماتشات اللي على الصفحة: «جاري الآن» + الدقيقة + النتيجة أول بأول
   - وبتضيف شريط «جاري الآن» فيه كل الماتشات الشغالة دلوقتي
   ========================================================================== */
(function () {
  'use strict';

  var ENDPOINT = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard';
  var REFRESH_MS = 60000;
  var TZ = 'Africa/Cairo';
  var CACHE_KEY = 'felLiveCacheV1';

  var TEAMS = {
    'النصر': ['Al Nassr', 'كأس السوبر السعودي'],
    'الخلود': ['Al Khaleej', 'كأس السوبر السعودي'],
    'الهلال': ['Al Hilal', 'الدوري السعودي'],
    'الأهلي السعودي': ['Al Ahli', 'الدوري السعودي'],
    'الاتحاد': ['Al Ittihad', 'الدوري السعودي'],
    'الأهلي': ['Al Ahly', 'كأس الكونفدرالية'],
    'الزمالك': ['Zamalek', 'الدوري المصري'],
    'بيراميدز': ['Pyramids', 'الدوري المصري'],
    'الرجاء البيضاوي': ['Raja Casablanca', 'كأس الكونفدرالية'],
    'الوداد': ['Wydad Casablanca', 'الدوري المغربي'],
    'اتحاد العاصمة': ['USM Alger', 'كأس الكونفدرالية'],
    'الصفاقسي': ['Club Sportif Sfaxien', 'كأس الكونفدرالية'],
    'الترجي': ['Esperance', 'الدوري التونسي'],
    'أورلاندو بايرتس': ['Orlando Pirates', 'دوري أبطال أفريقيا'],
    'ماميلودي صنداونز': ['Mamelodi Sundowns', 'دوري أبطال أفريقيا'],
    'ستيلينبوش': ['Stellenbosch', 'دوري أبطال أفريقيا'],
    'آرسنال': ['Arsenal', 'الدوري الإنجليزي الممتاز'],
    'مانشستر يونايتد': ['Manchester United', 'الدوري الإنجليزي الممتاز'],
    'مانشستر سيتي': ['Manchester City', 'الدوري الإنجليزي الممتاز'],
    'ليفربول': ['Liverpool', 'الدوري الإنجليزي الممتاز'],
    'تشيلسي': ['Chelsea', 'الدوري الإنجليزي الممتاز'],
    'توتنهام': ['Tottenham Hotspur', 'الدوري الإنجليزي الممتاز'],
    'نيوكاسل': ['Newcastle United', 'الدوري الإنجليزي الممتاز'],
    'أستون فيلا': ['Aston Villa', 'الدوري الإنجليزي الممتاز'],
    'برايتون': ['Brighton & Hove Albion', 'الدوري الإنجليزي الممتاز'],
    'إبسويتش تاون': ['Ipswich Town', 'الدوري الإنجليزي الممتاز'],
    'نوتنجهام فورست': ['Nottingham Forest', 'الدوري الإنجليزي الممتاز'],
    'إيفرتون': ['Everton', 'الدوري الإنجليزي الممتاز'],
    'سندرلاند': ['Sunderland', 'الدوري الإنجليزي الممتاز'],
    'كريستال بالاس': ['Crystal Palace', 'الدوري الإنجليزي الممتاز'],
    'وست هام': ['West Ham United', 'الدوري الإنجليزي الممتاز'],
    'بورنموث': ['Bournemouth', 'الدوري الإنجليزي الممتاز'],
    'فولهام': ['Fulham', 'الدوري الإنجليزي الممتاز'],
    'برينتفورد': ['Brentford', 'الدوري الإنجليزي الممتاز'],
    'وولفرهامبتون': ['Wolverhampton Wanderers', 'الدوري الإنجليزي الممتاز'],
    'ليدز': ['Leeds United', 'الدوري الإنجليزي الممتاز'],
    'بيرنلي': ['Burnley', 'الدوري الإنجليزي الممتاز'],
    'فيورنتينا': ['Fiorentina', 'الدوري الإيطالي'],
    'بولونيا': ['Bologna', 'الدوري الإيطالي'],
    'تورينو': ['Torino', 'الدوري الإيطالي'],
    'كالياري': ['Cagliari', 'الدوري الإيطالي'],
    'فينيسيا': ['Venezia', 'الدوري الإيطالي'],
    'مونزا': ['Monza', 'الدوري الإيطالي'],
    'جنوى': ['Genoa', 'الدوري الإيطالي'],
    'أودينيزي': ['Udinese', 'الدوري الإيطالي'],
    'أتالانتا': ['Atalanta', 'الدوري الإيطالي'],
    'نابولي': ['Napoli', 'الدوري الإيطالي'],
    'ميلان': ['AC Milan', 'الدوري الإيطالي'],
    'إنتر': ['Inter Milan', 'الدوري الإيطالي'],
    'يوفنتوس': ['Juventus', 'الدوري الإيطالي'],
    'روما': ['Roma', 'الدوري الإيطالي'],
    'لاتسيو': ['Lazio', 'الدوري الإيطالي'],
    'كومو': ['Como', 'الدوري الإيطالي'],
    'ليتشي': ['Lecce', 'الدوري الإيطالي'],
    'إمبولي': ['Empoli', 'الدوري الإيطالي'],
    'بارما': ['Parma', 'الدوري الإيطالي'],
    'هيلاس فيرونا': ['Hellas Verona', 'الدوري الإيطالي'],
    'سيلتا فيجو': ['Celta Vigo', 'الدوري الإسباني'],
    'أتلتيكو مدريد': ['Atlético Madrid', 'الدوري الإسباني'],
    'خيتافي': ['Getafe', 'الدوري الإسباني'],
    'ليفانتي': ['Levante', 'الدوري الإسباني'],
    'ألافيس': ['Alavés', 'الدوري الإسباني'],
    'إلتشي': ['Elche', 'الدوري الإسباني'],
    'ريال مدريد': ['Real Madrid', 'الدوري الإسباني'],
    'برشلونة': ['Barcelona', 'الدوري الإسباني'],
    'إشبيلية': ['Sevilla', 'الدوري الإسباني'],
    'فياريال': ['Villarreal', 'الدوري الإسباني'],
    'بلباو': ['Athletic Club', 'الدوري الإسباني'],
    'ريال سوسيداد': ['Real Sociedad', 'الدوري الإسباني'],
    'فالنسيا': ['Valencia', 'الدوري الإسباني'],
    'بيتيس': ['Real Betis', 'الدوري الإسباني'],
    'مايوركا': ['Mallorca', 'الدوري الإسباني'],
    'جيرونا': ['Girona', 'الدوري الإسباني'],
    'أوساسونا': ['Osasuna', 'الدوري الإسباني'],
    'إسبانيول': ['Espanyol', 'الدوري الإسباني'],
    'لاس بالماس': ['Las Palmas', 'الدوري الإسباني'],
    'بلد الوليد': ['Real Valladolid', 'الدوري الإسباني'],
    'ليجانيس': ['Leganés', 'الدوري الإسباني'],
    'سبورتينج خيخون': ['Sporting Gijón', 'الدوري الإسباني'],
    'قادش': ['Cádiz', 'الدوري الإسباني'],
    'أندورا': ['FC Andorra', 'الدوري الإسباني'],
    'إيبار': ['Eibar', 'الدوري الإسباني'],
    'تنريفي': ['Tenerife', 'الدوري الإسباني'],
    'غرناطة': ['Granada', 'الدوري الإسباني'],
    'مالقا': ['Málaga', 'الدوري الإسباني'],
    'ألباسيتي': ['Albacete', 'الدوري الإسباني'],
    'رايو فاييكانو': ['Rayo Vallecano', 'الدوري الإسباني'],
    'كاستيون': ['Castellón', 'الدوري الإسباني'],
    'ريال أوفييدو': ['Real Oviedo', 'الدوري الإسباني'],
    'ديبورتيفو': ['Deportivo', 'الدوري الإسباني'],
    'شالكه': ['Schalke 04', 'الدوري الألماني'],
    'بوروسيا مونشنغلادباخ': ['Borussia Mönchengladbach', 'الدوري الألماني'],
    'يونيون برلين': ['1. FC Union Berlin', 'الدوري الألماني'],
    'هوفنهايم': ['TSG Hoffenheim', 'الدوري الألماني'],
    'بايرن ميونخ': ['Bayern Munich', 'الدوري الألماني'],
    'دورتموند': ['Borussia Dortmund', 'الدوري الألماني'],
    'لايبزيغ': ['RB Leipzig', 'الدوري الألماني'],
    'ليفركوزن': ['Bayer Leverkusen', 'الدوري الألماني'],
    'فرانكفورت': ['Eintracht Frankfurt', 'الدوري الألماني'],
    'شتوتغارت': ['VfB Stuttgart', 'الدوري الألماني'],
    'فولفسبورغ': ['VfL Wolfsburg', 'الدوري الألماني'],
    'فيردر بريمن': ['Werder Bremen', 'الدوري الألماني'],
    'ماينز': ['Mainz', 'الدوري الألماني'],
    'أوغسبورغ': ['Augsburg', 'الدوري الألماني'],
    'هيدنهايم': ['1. FC Heidenheim 1846', 'الدوري الألماني'],
    'سانت باولي': ['St. Pauli', 'الدوري الألماني'],
    'هولشتاين كيل': ['Holstein Kiel', 'الدوري الألماني'],
    'بوخوم': ['VfL Bochum', 'الدوري الألماني'],
    'هانوفر': ['Hannover 96', 'الدوري الألماني'],
    'كايزرسلاوترن': ['Kaiserslautern', 'الدوري الألماني'],
    'دارمشتات': ['SV Darmstadt 98', 'الدوري الألماني'],
    'غرويتر فورت': ['SpVgg Greuther Fürth', 'الدوري الألماني'],
    'براونشفايغ': ['TSV Eintracht Braunschweig', 'الدوري الألماني'],
    'آيندهوفن': ['PSV Eindhoven', 'الدوري الهولندي'],
    'أياكس': ['Ajax Amsterdam', 'الدوري الهولندي'],
    'فينورد': ['Feyenoord Rotterdam', 'الدوري الهولندي'],
    'ألكمار': ['AZ Alkmaar', 'الدوري الهولندي'],
    'تفينتي': ['FC Twente', 'الدوري الهولندي'],
    'أوتريخت': ['FC Utrecht', 'الدوري الهولندي'],
    'غو أهيد إيغلز': ['Go Ahead Eagles', 'الدوري الهولندي'],
    'هيرينفين': ['Heerenveen', 'الدوري الهولندي'],
    'نيميغن': ['NEC Nijmegen', 'الدوري الهولندي'],
    'كامبور': ['SC Cambuur', 'الدوري الهولندي'],
    'غرونينغن': ['FC Groningen', 'الدوري الهولندي'],
    'دي غرافشاب': ['De Graafschap', 'الدوري الهولندي'],
    'أدو دين هاغ': ['ADO Den Haag', 'الدوري الهولندي'],
    'كلوب بروج': ['Club Brugge', 'الدوري البلجيكي'],
    'رويال يونيون سان جيلواز': ['Union St.-Gilloise', 'الدوري البلجيكي'],
    'أندرلخت': ['Anderlecht', 'الدوري البلجيكي'],
    'ستاندار لييج': ['Standard Liege', 'الدوري البلجيكي'],
    'جينت': ['KAA Gent', 'الدوري البلجيكي'],
    'فيسترلو': ['KVC Westerlo', 'الدوري البلجيكي'],
    'سينت ترويدن': ['Sint-Truidense', 'الدوري البلجيكي'],
    'كورتريك': ['KV Kortrijk', 'الدوري البلجيكي'],
    'ماريتيمو': ['Maritimo', 'الدوري البرتغالي'],
    'إشتريلا أمادورا': ['Estrela', 'الدوري البرتغالي'],
    'سبورتينج لشبونة': ['Sporting CP', 'الدوري البرتغالي'],
    'بنفيكا': ['Benfica', 'الدوري البرتغالي'],
    'بورتو': ['FC Porto', 'الدوري البرتغالي'],
    'براغا': ['Braga', 'الدوري البرتغالي'],
    'فيتوريا غيماريش': ['Vitória de Guimaraes', 'الدوري البرتغالي'],
    'سانتا كلارا': ['Santa Clara', 'الدوري البرتغالي'],
    'موريرينسي': ['Moreirense', 'الدوري البرتغالي'],
    'ناسيونال': ['C.D. Nacional', 'الدوري البرتغالي'],
    'أريس': ['Aris', 'الدوري اليوناني'],
    'أيك أثينا': ['AEK Athens', 'الدوري اليوناني'],
    'أولمبياكوس': ['Olympiacos', 'الدوري اليوناني'],
    'باناثينايكوس': ['Panathinaikos', 'الدوري اليوناني'],
    'باوك': ['PAOK', 'الدوري اليوناني'],
    'بشكتاش': ['Besiktas', 'الدوري التركي'],
    'غلطة سراي': ['Galatasaray', 'الدوري التركي'],
    'فنربخشة': ['Fenerbahce', 'الدوري التركي'],
    'ليون': ['Lyon', 'الدوري الفرنسي'],
    'مارسيليا': ['Marseille', 'الدوري الفرنسي'],
    'باريس سان جيرمان': ['Paris Saint-Germain', 'الدوري الفرنسي'],
    'ليل': ['Lille', 'الدوري الفرنسي'],
    'موناكو': ['AS Monaco', 'الدوري الفرنسي'],
    'رين': ['Stade Rennais', 'الدوري الفرنسي'],
    'سيلتيك': ['Celtic', 'الدوري الاسكتلندي'],
    'رينجرز': ['Rangers', 'الدوري الاسكتلندي']
  };

  function stripDiacritics(s) {
    return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
  }
  function norm(s) {
    if (!s) return '';
    return stripDiacritics(String(s))
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ئ/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N}]+/gu, '')
      .toLowerCase();
  }

  var AR2EN = {}, EN2AR = {}, EN2LG = {};
  Object.keys(TEAMS).forEach(function (ar) {
    var en = TEAMS[ar][0], lg = TEAMS[ar][1];
    AR2EN[norm(ar)] = en;
    EN2AR[norm(en)] = ar;
    EN2LG[norm(en)] = lg;
  });

  function pairKey(a, b) { return [norm(a), norm(b)].sort().join('|'); }

  var state = { events: {}, live: [], updated: null, failed: false, demo: false };

  function readBoard(json) {
    var map = {}, live = [];
    var events = (json && json.events) || [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      var comp = ev.competitions && ev.competitions[0];
      if (!comp || !comp.competitors || comp.competitors.length < 2) continue;
      var home = null, away = null;
      for (var c = 0; c < comp.competitors.length; c++) {
        if (comp.competitors[c].homeAway === 'home') home = comp.competitors[c];
        if (comp.competitors[c].homeAway === 'away') away = comp.competitors[c];
      }
      if (!home || !away) continue;
      var st = (comp.status && comp.status.type) || {};
      var rec = {
        state: st.state || 'pre',
        detail: st.shortDetail || st.detail || '',
        clock: (comp.status && comp.status.displayClock) || '',
        homeEn: home.team.displayName,
        awayEn: away.team.displayName,
        homeScore: home.score,
        awayScore: away.score,
        date: ev.date || ''
      };
      map[pairKey(rec.homeEn, rec.awayEn)] = rec;
      if (rec.state === 'in') live.push(rec);
    }
    return { map: map, live: live };
  }

  function cairoTime(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
    } catch (e) { return ''; }
  }
  function clockLabel(rec) { return rec.clock ? rec.clock.replace(/'/g, '′') : ''; }
  function arName(en) { return EN2AR[norm(en)] || en; }
  function lgName(en) { return EN2LG[norm(en)] || ''; }

  function pillHtml(rec) {
    if (rec.state === 'in') {
      return '<span class="live-pill"><span class="live-dot"></span>جاري الآن</span>' +
        (clockLabel(rec) ? '<small class="live-min">' + clockLabel(rec) + '</small>' : '');
    }
    if (rec.state === 'post') {
      return '<span class="fx-time-t">' + (rec.kickoff || '') + '</span><small>انتهت</small>';
    }
    return '<span class="fx-time-t">' + (rec.kickoff || '') + '</span>' + (rec.kickoff ? '<small>لم تبدأ</small>' : '');
  }

  function updateFixtureRows() {
    var rows = document.querySelectorAll('.fx-row');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var teams = row.querySelectorAll('.fx-team');
      if (teams.length < 2) continue;
      var names = [];
      for (var t = 0; t < 2; t++) {
        var spans = teams[t].querySelectorAll('span');
        var name = '';
        for (var s = 0; s < spans.length; s++) {
          if (spans[s].classList.contains('badge') || spans[s].classList.contains('fx-sc')) continue;
          name = spans[s].textContent.trim();
          break;
        }
        names.push(name);
      }
      var enA = AR2EN[norm(names[0])], enB = AR2EN[norm(names[1])];
      if (!enA || !enB) continue;
      var rec = state.events[pairKey(enA, enB)];
      var timeEl = row.querySelector('.fx-time');
      if (!rec) { row.classList.remove('is-live', 'is-post'); continue; }
      if (rec.kickoff === undefined) rec.kickoff = cairoTime(rec.date);
      if (timeEl) timeEl.innerHTML = pillHtml(rec);
      var scA = teams[0].querySelector('.fx-sc'), scB = teams[1].querySelector('.fx-sc');
      if (rec.state === 'in' || rec.state === 'post') {
        if (scA) { scA.textContent = rec.homeScore; scA.classList.remove('muted'); }
        if (scB) { scB.textContent = rec.awayScore; scB.classList.remove('muted'); }
        var hs = parseInt(rec.homeScore, 10), as = parseInt(rec.awayScore, 10);
        teams[0].classList.toggle('win', !isNaN(hs) && !isNaN(as) && hs > as);
        teams[1].classList.toggle('win', !isNaN(hs) && !isNaN(as) && as > hs);
      }
      row.classList.toggle('is-live', rec.state === 'in');
      row.classList.toggle('is-post', rec.state === 'post');
    }
  }

  function updateScoreRows() {
    var rows = document.querySelectorAll('.score-row');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var lines = row.querySelectorAll('.team-line');
      if (lines.length < 2) continue;
      var names = [];
      for (var l = 0; l < 2; l++) {
        var clone = lines[l].cloneNode(true);
        var cb = clone.querySelector('.badge'); if (cb) cb.remove();
        var cn = clone.querySelector('.score-num'); if (cn) cn.remove();
        names.push(clone.textContent.trim());
      }
      var enA = AR2EN[norm(names[0])], enB = AR2EN[norm(names[1])];
      if (!enA || !enB) continue;
      var rec = state.events[pairKey(enA, enB)];
      var stateEl = row.querySelector('.score-state');
      if (!rec || !stateEl) continue;
      if (rec.kickoff === undefined) rec.kickoff = cairoTime(rec.date);
      stateEl.innerHTML = pillHtml(rec);
      var scores = [rec.homeScore, rec.awayScore];
      for (var k = 0; k < 2; k++) {
        var num = lines[k].querySelector('.score-num');
        if (rec.state === 'in' || rec.state === 'post') {
          if (!num) { num = document.createElement('span'); num.className = 'score-num'; lines[k].appendChild(num); }
          num.textContent = scores[k];
        } else if (num) { num.remove(); }
      }
      var hs = parseInt(rec.homeScore, 10), as = parseInt(rec.awayScore, 10);
      if (rec.state !== 'pre') {
        lines[0].classList.toggle('win', !isNaN(hs) && !isNaN(as) && hs > as);
        lines[1].classList.toggle('win', !isNaN(hs) && !isNaN(as) && as > hs);
      }
      row.classList.toggle('is-live', rec.state === 'in');
    }
  }

  function updateMiniLeagues() {
    var rows = document.querySelectorAll('.mini-league');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var lg = row.querySelector('.lg'), val = row.querySelector('.val');
      if (!lg || !val) continue;
      var parts = lg.textContent.split('×');
      if (parts.length < 2) continue;
      var enA = AR2EN[norm(parts[0])], enB = AR2EN[norm(parts[1])];
      if (!enA || !enB) continue;
      var rec = state.events[pairKey(enA, enB)];
      if (!rec) continue;
      if (rec.state === 'in' || rec.state === 'post') {
        val.textContent = rec.homeScore + ' - ' + rec.awayScore;
        row.classList.toggle('is-live', rec.state === 'in');
      }
    }
  }

  function renderStrip() {
    var host = document.getElementById('live-strip');
    if (!host) return;
    var live = state.live.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var head = '<div class="live-strip-head">' +
      '<span class="live-pill"><span class="live-dot"></span>جاري الآن</span>' +
      '<span class="live-count">' + (live.length ? live.length + (live.length === 1 ? ' مباراة' : ' مباريات') : 'مفيش مباريات شغالة دلوقتي') + '</span>' +
      '</div>';
    var items = '';
    for (var i = 0; i < live.length; i++) {
      var rec = live[i];
      var lg = lgName(rec.homeEn) || lgName(rec.awayEn);
      items += '<a class="live-item" href="fixtures.html">' +
        (lg ? '<span class="live-item-lg">' + lg + '</span>' : '') +
        '<span class="live-item-teams">' +
        '<span class="live-item-team">' + arName(rec.homeEn) + '</span>' +
        '<span class="live-item-score" dir="ltr">' + rec.homeScore + ' - ' + rec.awayScore + '</span>' +
        '<span class="live-item-team">' + arName(rec.awayEn) + '</span>' +
        '</span>' +
        '<span class="live-item-min">' + (clockLabel(rec) || 'جاري') + '</span>' +
        '</a>';
    }
    if (!live.length) items = '<div class="live-empty">مفيش مباراة شغالة في اللحظة دي — الشريط بيتحدّث لوحده أول ما أي ماتش يبدأ.</div>';
    var stamp = '';
    if (state.failed) stamp = 'تعذّر التحديث — بنحاول تاني';
    else if (state.updated) {
      try {
        stamp = 'آخر تحديث ' + new Intl.DateTimeFormat('ar-EG', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(state.updated);
      } catch (e) { stamp = ''; }
    }
    host.innerHTML = head + '<div class="live-strip-list">' + items + '</div>' +
      '<div class="live-strip-foot"><span data-live-stamp>' + stamp + '</span></div>';
    host.hidden = false;
  }

  function render() { updateFixtureRows(); updateScoreRows(); updateMiniLeagues(); renderStrip(); }

  function applyDemo() {
    var demos = [
      { state: 'in', clock: "67'", homeEn: 'Atalanta', awayEn: 'Napoli', homeScore: '1', awayScore: '1', date: new Date().toISOString() },
      { state: 'in', clock: "55'", homeEn: 'Getafe', awayEn: 'Levante', homeScore: '2', awayScore: '0', date: new Date().toISOString() }
    ];
    demos.forEach(function (d) { state.events[pairKey(d.homeEn, d.awayEn)] = d; state.live.push(d); });
    state.updated = new Date();
    state.demo = true;
  }

  function fetchBoard() {
    return fetch(ENDPOINT, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (json) {
      var parsed = readBoard(json);
      state.events = parsed.map;
      state.live = parsed.live;
      state.updated = new Date();
      state.failed = false;
      if (state.demo) applyDemo();
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), map: state.events, live: state.live })); } catch (e) {}
      render();
    }).catch(function () { state.failed = true; render(); });
  }

  function boot() {
    if (!document.getElementById('live-strip') && !document.querySelector('.fx-row, .score-row')) return;
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        var c = JSON.parse(raw);
        if (c && c.at && Date.now() - c.at < REFRESH_MS) {
          state.events = c.map || {}; state.live = c.live || []; state.updated = new Date(c.at);
        }
      }
    } catch (e) {}
    if (/(?:\?|&)demo=1/.test(location.search)) applyDemo();
    render();
    fetchBoard();
    setInterval(function () { if (!document.hidden) fetchBoard(); }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && (!state.updated || Date.now() - state.updated.getTime() > REFRESH_MS)) fetchBoard();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
