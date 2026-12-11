/* 爻镜 · 界面逻辑 */
(function () {
  'use strict';
  var C = window.YJ_CORE, P = window.YJ_PAIPAN, D = window.YJ_DATE;
  var HEX = window.YJ_HEXAGRAMS, TERMS = window.YJ_TERMS;
  P.setDb(HEX);

  var $ = function (id) { return document.getElementById(id); };
  var KIN7 = ['父母', '兄弟', '子孙', '妻财', '官鬼', '世', '应'];
  var POS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  var LS_CLASS = { 青龙: 'q', 朱雀: 'z', 勾陈: 'g', 螣蛇: 't', 白虎: 'b', 玄武: 'x' };
  var LS_GLYPH = { 青龙: '青', 朱雀: '朱', 勾陈: '勾', 螣蛇: '蛇', 白虎: '虎', 玄武: '玄' };
  var MODE_TITLE = { coin: '摇卦起卦', dayan: '大衍筮法', time: '时间起卦', number: '数字起卦', char: '汉字起卦', manual: '自定组合' };

  var S = {
    view: 'home',
    mode: 'coin',
    lines: [],
    useGod: '',
    question: '',
    result: null,
    viewBin: null,   // 结果页当前展示的卦
    records: [],
    busy: false
  };

  /* ---------------- 工具 ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function rnd(n) { return (window.YJ_RNG ? window.YJ_RNG.int(n) : Math.floor(Math.random() * n)); }
  function emptyLines() { return [0, 1, 2, 3, 4, 5].map(function () { return { yang: true, moving: false, set: false }; }); }
  function setAll(lines, bin, movingArr) {
    var out = [];
    for (var i = 0; i < 6; i++) {
      out.push({ yang: bin.charAt(i) === '1', moving: movingArr.indexOf(i + 1) >= 0, set: true });
    }
    return out;
  }
  function binOf(lines) {
    var b = '';
    for (var i = 0; i < 6; i++) b += lines[i].yang ? '1' : '0';
    return b;
  }
  function lsClass(name) { return 'ls ls-' + (LS_CLASS[name] || 'g'); }
  function vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

  /* ---------------- 视图切换 ---------------- */
  function go(v) {
    ['home', 'cast', 'result'].forEach(function (k) {
      var el = $('view-' + k);
      if (el) el.classList.toggle('active', k === v);
    });
    S.view = v;
    var el = $('view-' + v);
    if (el) el.scrollTop = 0;
  }

  /* ---------------- 首页记录 ---------------- */
  function loadRecords() {
    try { S.records = JSON.parse(localStorage.getItem('yaojing_records') || '[]'); } catch (e) { S.records = []; }
    if (!Array.isArray(S.records)) S.records = [];
  }
  function saveRecords() {
    try { localStorage.setItem('yaojing_records', JSON.stringify(S.records.slice(0, 20))); } catch (e) { }
  }
  function renderRecords() {
    var box = $('records');
    if (!S.records.length) {
      box.innerHTML = '<div class="empty">还没有记录，先摇一卦试试</div>';
      return;
    }
    box.innerHTML = S.records.slice(0, 5).map(function (r, i) {
      var bian = r.bian ? ' → ' + esc(r.bian) : '';
      return '<div class="rec" data-i="' + i + '"><div><b>' + esc(r.ben) + '</b>' + bian +
        '<div class="meta">' + esc(r.time) + (r.useGod ? ' · 用神 ' + esc(r.useGod) : '') + '</div></div>' +
        '<div class="tiny dim">›</div></div>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.rec'), function (el) {
      el.onclick = function () { openRecord(+el.getAttribute('data-i')); };
    });
  }
  function openRecord(i) {
    var r = S.records[i];
    if (!r || !r.cast) return;
    var t = r.date || {};
    try {
      var sd = D.info(t.y, t.m, t.d, t.h, t.mi);
      S.mode = r.mode || 'manual';
      S.lines = r.cast.map(function (c) { return { yang: !!c.yang, moving: !!c.moving, set: true }; });
      S.useGod = r.useGod || '';
      S.question = r.question || '';
      var res = P.paipan({ lines: S.lines, useGod: S.useGod, question: S.question, date: sd });
      showResult(res);
    } catch (e) { }
  }

  /* ---------------- 起卦页 ---------------- */
  function openCast(mode) {
    S.mode = mode;
    S.lines = emptyLines();
    S.useGod = '';
    S.question = '';
    S.busy = false;
    $('cast-title').textContent = MODE_TITLE[mode] || '起卦';
    $('cast-mode-tip').textContent = '';
    $('cast-stage').style.display = (mode === 'coin') ? 'flex' : 'none';
    if ($('dayan-stage')) {
      $('dayan-stage').style.display = (mode === 'dayan') ? 'flex' : 'none';
      if (mode === 'dayan' && typeof dayanBuild === 'function') dayanBuild();
    }
    $('sec-time').style.display = mode === 'time' ? 'block' : 'none';
    $('sec-num').style.display = mode === 'number' ? 'block' : 'none';
    $('sec-char').style.display = mode === 'char' ? 'block' : 'none';
    $('char-hint').style.display = mode === 'char' ? 'none' : 'none';
    if (mode === 'char') {
      $('char-in').value = '';
      $('char-strokes').textContent = '—';
      $('char-shift').classList.add('on');
    }
    $('question').value = '';
    // 用神
    $('use-god').innerHTML = ['不选'].concat(KIN7).map(function (k) {
      return '<div class="chip" data-k="' + (k === '不选' ? '' : k) + '">' + k + '</div>';
    }).join('');
    Array.prototype.forEach.call($('use-god').children, function (el) {
      el.onclick = function () {
        S.useGod = el.getAttribute('data-k');
        Array.prototype.forEach.call($('use-god').children, function (x) { x.classList.toggle('on', x === el); });
      };
    });
    $('use-god').children[0].classList.add('on');

    // 按钮
    var acts = $('cast-actions');
    if (mode === 'coin') {
      acts.innerHTML = '<div class="btn" id="a-one">摇一爻</div><div class="btn" id="a-all">摇满六爻</div><div class="btn ghost" id="a-reset">重来</div>';
    } else if (mode === 'dayan') {
      acts.innerHTML = '<div class="btn" id="a-one">揲一爻</div><div class="btn" id="a-all">一键成卦</div><div class="btn ghost" id="a-reset">重来</div>';
    } else if (mode === 'manual') {
      acts.innerHTML = '<div class="btn" id="a-rand">随机成卦</div><div class="btn ghost" id="a-reset">全阳重置</div>';
    } else if (mode === 'time') {
      acts.innerHTML = '<div class="btn" id="a-refresh">按此刻起卦</div>';
    } else if (mode === 'char') {
      acts.innerHTML = '<div class="btn" id="a-refresh">按笔画起卦</div>';
    } else {
      acts.innerHTML = '<div class="btn" id="a-refresh">按数字起卦</div>';
    }
    bindActs();
    if (mode === 'time') { refreshTimeCast(); }
    else if (mode === 'number') { numberCast(); }
    else if (mode === 'char') { charCast(); }
    else if (mode === 'manual') { S.lines = setAll([], '111111', []); }
    renderRows();
    go('cast');
  }

  function bindActs() {
    var one = $('a-one'), all = $('a-all'), reset = $('a-reset'), rand = $('a-rand'), rf = $('a-refresh');
    if (one) one.onclick = function () { shakeOne(S.mode === 'dayan'); };
    if (all) all.onclick = function () { shakeAll(); };
    if (reset) reset.onclick = function () { S.lines = emptyLines(); renderRows(); resetCoins(); };
    if (rand) rand.onclick = function () {
      S.lines = setAll([], randomBin(), randomMoving());
      renderRows();
    };
    if (rf) rf.onclick = function () {
      if (S.mode === 'time') refreshTimeCast();
      else if (S.mode === 'char') charCast();
      else numberCast();
    };
  }

  function randomBin() {
    var b = '';
    for (var i = 0; i < 6; i++) b += rnd(2) ? '1' : '0';
    return b;
  }
  function randomMoving() {
    var arr = [];
    for (var i = 1; i <= 6; i++) if (rnd(100) < 28) arr.push(i);
    return arr;
  }

  function resetCoins() {
    ['coin1', 'coin2', 'coin3'].forEach(function (id) {
      var el = $(id); el.classList.remove('spin'); el.textContent = id === 'coin2' ? '坤' : '乾';
    });
    $('coin-hint').textContent = S.mode === 'dayan' ? '点「揲一爻」，共揲六次' : '点下方「摇一爻」，共摇六次';
  }

  // 大衍筮法：三变成一爻（带每一变的余数，供动画展示）
  function dayanOne() {
    var total = 49, phases = [];
    for (var v = 0; v < 3; v++) {
      // 左右两边各取一个真随机数：左 = 总数 × (A ÷ (A+B))，右 = 总数 − 左（相减）
      var a = 1 + rnd(total - 1);
      var b = 1 + rnd(total - 1);
      var left = Math.round(total * a / (a + b));
      if (left < 1) left = 1;
      if (left > total - 1) left = total - 1;
      var right = total - left;
      right -= 1;                             // 挂一
      var lrem = left % 4; if (lrem === 0) lrem = 4;
      var rrem = right % 4; if (rrem === 0) rrem = 4;
      var before = total;
      total = total - 1 - lrem - rrem;
      phases.push({ before: before, aside: 1, lrem: lrem, rrem: rrem, after: total });
    }
    return { value: total / 4, phases: phases };
  }

  /* ---- 大衍：五十蓍草的独立视觉与动画 ---- */
  var DY = { stalks: [], left: 25, right: 25, aside: 0 };
  function dayanBuild() {
    var wrap = $('dayan-stage');
    if (!wrap) return;
    var L = $('dayan-left'), R = $('dayan-right'), A = $('dayan-aside');
    L.innerHTML = ''; R.innerHTML = ''; A.innerHTML = '';
    DY.left = 25; DY.right = 25; DY.aside = 0;
    function add(box, n, side) {
      for (var i = 0; i < n; i++) {
        var d = document.createElement('div');
        d.className = 'stalk ' + side;
        // 左右镜像的弧线高度，视觉对称
        var t = side === 'l' ? i : (n - 1 - i);
        var hgt = Math.round(50 + 30 * Math.sin((t / Math.max(1, n - 1)) * Math.PI));
        d.style.height = hgt + 'px';
        d.style.animationDelay = (i * 9) + 'ms';
        box.appendChild(d);
      }
    }
    add(L, DY.left, 'l');
    add(R, DY.right, 'r');
    // 太极那一根单独放
    var t = document.createElement('div');
    t.className = 'stalk tai';
    A.appendChild(t);
    var lab = document.createElement('div');
    lab.className = 'tiny dim';
    lab.id = 'dayan-label';
    lab.textContent = '太极 1 · 左右各 25（共 50）';
    A.appendChild(lab);
  }

  function animateDayan(res, cb, speed) {
    var sp = speed || 1;
    var L = $('dayan-left'), R = $('dayan-right'), A = $('dayan-aside');
    var hint = $('dayan-hint');
    if (!L || !R) { cb(); return; }
    dayanBuild();
    var ph = res.phases;
    var steps = [
      { text: '第一变：分二、挂一、揲四', n: ph[0] },
      { text: '第二变：再分二、挂一、揲四', n: ph[1] },
      { text: '第三变：三变而成一爻', n: ph[2] }
    ];
    var i = 0;
    function nextStep() {
      if (i >= steps.length) {
        hint.textContent = '得爻 ' + res.value + '（' + (res.value % 2 ? '阳' : '阴') + '）';
        if (cb) cb();
        return;
      }
      var st = steps[i];
      hint.textContent = st.text;
      L.classList.add('shuffling');
      R.classList.add('shuffling');
      setTimeout(function () {
        L.classList.remove('shuffling');
        R.classList.remove('shuffling');
        // 按余数移除：挂一 + 左右各余
        var drop = st.n.aside + st.n.lrem + st.n.rrem;
        var dropL = Math.min(Math.ceil(drop / 2), L.children.length);
        for (var k = 0; k < dropL; k++) if (L.lastChild) L.removeChild(L.lastChild);
        for (var k2 = 0; k2 < drop - dropL; k2++) if (R.lastChild) R.removeChild(R.lastChild);
        var lab = $('dayan-label');
        if (lab) lab.textContent = '变后余 ' + st.n.after + ' 策';
        i++;
        setTimeout(nextStep, Math.round(180 / sp));
      }, Math.round(520 / sp));
    }
    nextStep();
  }

  function applyYao(value, silent) {
    // value: 6 老阴 7 少阳 8 少阴 9 老阳
    var idx = 0;
    while (idx < 6 && S.lines[idx].set) idx++;
    if (idx > 5) return false;
    var yang = (value === 7 || value === 9);
    var moving = (value === 6 || value === 9);
    S.lines[idx] = { yang: yang, moving: moving, set: true };
    return idx;
  }

  function animateCoins(value, cb, speed) {
    var d = Math.round(780 / (speed || 1));
    var els = ['coin1', 'coin2', 'coin3'].map(function (id) { return $(id); });
    els.forEach(function (e) { e.classList.add('spin'); });
    var faces;
    if (value === 9) faces = [1, 1, 1];
    else if (value === 6) faces = [0, 0, 0];
    else if (value === 7) faces = [1, 0, 0];
    else faces = [1, 1, 0];
    setTimeout(function () {
      els.forEach(function (e, i) {
        e.classList.remove('spin');
        e.textContent = faces[i] ? '乾' : '坤';
      });
      if (cb) cb();
    }, d);
  }

  function shakeOne(isDayan) {
    if (S.busy) return;
    var idx = 0;
    while (idx < 6 && S.lines[idx].set) idx++;
    if (idx > 5) { flashHint('六爻已满，可以起盘了'); return; }
    S.busy = true;
    var dy = isDayan ? dayanOne() : null;
    var value = isDayan ? dy.value : coinValue();
    var done = function () {
      applyYao(value);
      renderRows(true);
      vibrate(12);
      var allDone = S.lines.every(function (l) { return l.set; });
      var hintText = allDone ? '六爻已成，点「起盘」' : '已得 ' + POS[idx] + '：' + yaoName(value);
      if ($('coin-hint')) $('coin-hint').textContent = hintText;
      if ($('dayan-hint') && isDayan) $('dayan-hint').textContent = allDone ? '六爻已成，点「起盘」' : '已得 ' + POS[idx] + '：' + yaoName(value);
      S.busy = false;
    };
    if (isDayan) animateDayan(dy, done);
    else animateCoins(value, done);
  }

  function coinValue() {
    var heads = 0;
    for (var i = 0; i < 3; i++) if (rnd(2)) heads++;
    if (heads === 3) return 9;
    if (heads === 2) return 7;
    if (heads === 1) return 8;
    return 6;
  }
  function yaoName(v) {
    return { 6: '老阴（动）', 7: '少阳', 8: '少阴', 9: '老阳（动）' }[v];
  }
  function flashHint(t) {
    var h = $('coin-hint'); if (!h) return;
    var old = h.textContent;
    h.textContent = t;
    setTimeout(function () { h.textContent = old; }, 1600);
  }

  function shakeAll() {
    if (S.busy) return;
    S.busy = true;
    S.lines = emptyLines();
    var isDayan = S.mode === 'dayan';
    var SPEED = 1.25;                 // 一键成卦：完整动画，1.25 倍速
    var i = 0;
    function step() {
      if (i >= 6) {
        S.busy = false;
        if ($('coin-hint')) $('coin-hint').textContent = '六爻已成，点「起盘」';
        if ($('dayan-hint') && isDayan) $('dayan-hint').textContent = '六爻已成，点「起盘」';
        return;
      }
      if (isDayan) {
        var dy = dayanOne();
        animateDayan(dy, function () {
          applyYao(dy.value); renderRows(true); i++;
          setTimeout(step, Math.round(90 / SPEED));
        }, SPEED);
      } else {
        var v = coinValue();
        animateCoins(v, function () {
          applyYao(v); renderRows(true); i++;
          setTimeout(step, Math.round(90 / SPEED));
        }, SPEED);
      }
    }
    step();
  }

  // 时间起卦（梅花易数）
  function refreshTimeCast() {
    var t = new Date();
    var sd;
    try { sd = D.info(t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes()); }
    catch (e) { return; }
    S.sizhuReal = sd;
    $('t-solar').textContent = sd.solarText;
    $('t-lunar').textContent = sd.lunarText;
    $('t-sizhu').textContent = sd.yearGz + '年 ' + sd.monthGz + '月 ' + sd.dayGz + '日 ' + sd.timeGz + '时';
    var yearNum = C.ZHI.indexOf(sd.yearZhi) + 1;
    var monthNum = Math.abs(sd.lunarMonth);
    var dayNum = sd.lunarDay;
    var hourNum = C.ZHI.indexOf(sd.timeZhi) + 1;
    var upperNum = (yearNum + monthNum + dayNum) % 8;
    var lowerNum = (yearNum + monthNum + dayNum + hourNum) % 8;
    if (upperNum === 0) upperNum = 8;
    if (lowerNum === 0) lowerNum = 8;
    var moving = (yearNum + monthNum + dayNum + hourNum) % 6;
    if (moving === 0) moving = 6;
    var bin = TRIG_NUM[upperNum].bin + TRIG_NUM[lowerNum].bin;
    S.lines = setAll([], bin, [moving]);
    $('t-desc').textContent = '上' + TRIG_NUM[upperNum].cn + ' 下' + TRIG_NUM[lowerNum].cn + ' · ' + POS[moving - 1] + '动';
    renderRows();
  }

  var TRIG_NUM = {
    1: { cn: '乾', bin: '111' }, 2: { cn: '兑', bin: '110' }, 3: { cn: '离', bin: '101' }, 4: { cn: '震', bin: '100' },
    5: { cn: '巽', bin: '011' }, 6: { cn: '坎', bin: '010' }, 7: { cn: '艮', bin: '001' }, 8: { cn: '坤', bin: '000' }
  };

  function numberCast() {
    var a = parseInt($('num1').value, 10), b = parseInt($('num2').value, 10);
    var m = parseInt($('num3').value, 10);
    if (!a || a < 1) a = 1; if (!b || b < 1) b = 1;
    var un = a % 8 || 8, ln = b % 8 || 8;
    if (!m || m < 1 || m > 6) m = ((a + b) % 6) || 6;
    var bin = TRIG_NUM[un].bin + TRIG_NUM[ln].bin;
    S.lines = setAll([], bin, [m]);
    renderRows();
    $('cast-mode-tip').textContent = '上' + TRIG_NUM[un].cn + ' 下' + TRIG_NUM[ln].cn + ' · ' + POS[m - 1] + '动';
  }

  // ---------- 汉字起卦 ----------
  var STROKE_DB = window.YJ_STROKES || { base: 0x4E00, map: '' };
  function strokesOf(ch) {
    var c = ch.charCodeAt(0);
    var idx = c - STROKE_DB.base;
    if (idx < 0 || idx >= STROKE_DB.map.length) return 0;
    var v = STROKE_DB.map.charCodeAt(idx) - 48;
    return v > 0 ? v : 0;
  }
  function isHanzi(ch) {
    var c = ch.charCodeAt(0);
    return (c >= 0x3400 && c <= 0x9FFF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0x20000 && c <= 0x2FFFF);
  }
  function charHour() {
    var t = new Date();
    var sd;
    try { sd = D.info(t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes()); }
    catch (e) { return 6; }
    return C.ZHI.indexOf(sd.timeZhi) + 1;
  }
  function charCast() {
    var raw = ($('char-in').value || '').replace(/\s+/g, '');
    var chars = [];
    for (var i = 0; i < raw.length; i++) if (isHanzi(raw[i])) chars.push(raw[i]);
    if (!chars.length) {
      $('char-strokes').textContent = '请输入汉字';
      $('cast-mode-tip').textContent = '';
      return;
    }
    var list = chars.map(function (ch) { return { ch: ch, s: strokesOf(ch) }; });
    var miss = list.filter(function (x) { return !x.s; });
    var total = list.reduce(function (a, x) { return a + (x.s || 0); }, 0);
    var hour = charHour();
    var withHour = $('char-shift').classList.contains('on');
    var addH = withHour ? hour : 0;
    var n = list.length, upper, lower, moving, firstSum, secondSum;

    if (n === 1) {
      // 单字：笔画起上卦，笔画加时辰起下卦
      upper = (list[0].s || 1) % 8 || 8;
      lower = ((list[0].s || 1) + hour) % 8 || 8;
      moving = (((list[0].s || 1) + addH) % 6) || 6;
      firstSum = list[0].s; secondSum = 0;
    } else {
      var cut = Math.ceil(n / 2);        // 奇数字前多后少
      firstSum = list.slice(0, cut).reduce(function (a, x) { return a + (x.s || 0); }, 0);
      secondSum = list.slice(cut).reduce(function (a, x) { return a + (x.s || 0); }, 0);
      upper = firstSum % 8 || 8;
      lower = secondSum % 8 || 8;
      moving = ((firstSum + secondSum + addH) % 6) || 6;
    }
    var bin = TRIG_NUM[upper].bin + TRIG_NUM[lower].bin;
    S.lines = setAll([], bin, [moving]);
    renderRows();

    $('char-strokes').textContent = list.map(function (x) { return x.ch + (x.s || '?'); }).join(' · ') +
      '（共 ' + total + ' 画' + (miss.length ? '，' + miss.length + ' 字未收录' : '') + '）';
    $('cast-mode-tip').textContent = '上' + TRIG_NUM[upper].cn + ' 下' + TRIG_NUM[lower].cn + ' · ' + POS[moving - 1] + '动';
    setCharPreviewText(n, firstSum, secondSum, hour, addH, moving);
  }
  function setCharPreviewText(n, firstSum, secondSum, hour, addH, moving) {
    var hint = $('char-hint');
    if (!hint) return;
    var t = [];
    if (n === 1) t.push('单字起卦：用笔画数起上卦，加时辰数（' + hour + '）起下卦');
    else t.push('前半 ' + firstSum + ' 画起上卦，后半 ' + secondSum + ' 画起下卦');
    t.push((addH ? '笔画和加时辰（' + hour + '）' : '仅用笔画和') + '取' + POS[moving - 1] + '为动爻');
    hint.textContent = t.join('；');
    hint.style.display = 'block';
  }

  /* ---------------- 六爻渲染 ---------------- */
  function renderRows(animateLast) {
    var box = $('yao-rows');
    var html = '';
    for (var i = 5; i >= 0; i--) {
      var l = S.lines[i];
      var mv = l.moving ? ' moving' : '';
      var glyph;
      if (!l.set) glyph = '<div class="yang" style="opacity:.18"></div>';
      else if (l.yang) glyph = '<div class="yang"></div>';
      else glyph = '<div class="yin"><i></i><i></i></div>';
      var interactive = S.mode === 'manual';
      html += '<div class="yao-row' + mv + '" data-pos="' + (i + 1) + '">' +
        '<div class="pos" data-yao="' + (i + 1) + '">' + POS[i] + '</div>' +
        '<div class="glyph">' + glyph + '</div>' +
        (interactive ? '<div class="switch"><span class="chip' + (l.yang ? ' on' : '') + '" data-t="yang">阳</span>' +
          '<span class="chip mv' + (l.moving ? ' on' : '') + '" data-t="mv">动</span></div>'
          : (l.set ? '<div class="tag' + (l.moving ? ' mv' : '') + '">' + (l.moving ? '动' : '静') + '</div>' : '<div class="tag">—</div>')) +
        '</div>';
    }
    box.innerHTML = html;
    if (S.mode === 'manual') {
      Array.prototype.forEach.call(box.querySelectorAll('.yao-row'), function (row) {
        var pos = +row.getAttribute('data-pos') - 1;
        row.onclick = function (ev) {
          var t = ev.target.getAttribute && ev.target.getAttribute('data-t');
          if (t === 'yang') S.lines[pos].yang = !S.lines[pos].yang;
          else if (t === 'mv') S.lines[pos].moving = !S.lines[pos].moving;
          else S.lines[pos].yang = !S.lines[pos].yang;
          renderRows();
        };
      });
    }
  }

  /* ---------------- 起盘 ---------------- */
  function doPaipan() {
    var unset = S.lines.filter(function (l) { return !l.set; }).length;
    if (unset > 0) { flashHint('还有 ' + unset + ' 爻未摇，先摇满六爻'); return; }
    var t = new Date();
    var sd;
    try { sd = D.info(t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes()); }
    catch (e) { alert('历法计算失败：' + e.message); return; }
    var q = $('question').value.trim();
    S.question = q;
    if (!S.useGod && q) {
      var guess = guessUseGod(q);
      if (guess) {
        S.useGod = guess;
        Array.prototype.forEach.call($('use-god').children, function (x) {
          x.classList.toggle('on', x.getAttribute('data-k') === guess);
        });
      }
    }
    var res = P.paipan({ lines: S.lines, useGod: S.useGod, question: q, date: sd });
    showResult(res);
  }

  function guessUseGod(q) {
    var rules = [
      [/财运|钱|收入|工资|赚|投资|生意|买卖|货款/, '妻财'],
      [/工作|职业|面试|升职|官司|诉讼|考|领导|升迁|判决|竞争/, '官鬼'],
      [/房|宅|文书|合同|证|车|学业|考试|消息|长辈|父母/, '父母'],
      [/孩子|子女|怀孕|健康|病|医药|手术|宠物/, '子孙'],
      [/兄弟|朋友|合伙|同事|借钱|合作/, '兄弟']
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(q)) return rules[i][1];
    return '';
  }

  /* ---------------- 结果页 ---------------- */
  function showResult(res) {
    S.result = res;
    S.viewBin = res.ben.bin;
    renderSizhu(res);
    renderGuaHead(res);
    renderTabs(res);
    renderPan(res);
    renderShensha(res);
    renderUseGodChips(res);
    renderTiyong(res);
    renderDuan(res);
    renderExplain(res);
    go('result');
  }

  function renderSizhu(r) {
    var sd = r.sizhu;
    var items = [
      { k: '年', z: sd.yearGz, k2: '年空亡', z2: sd.yearKong },
      { k: '月', z: sd.monthGz, k2: '月空亡', z2: sd.monthKong },
      { k: '日', z: sd.dayGz, k2: '日空亡', z2: sd.xunKong },
      { k: '时', z: sd.timeGz, k2: '时空亡', z2: sd.timeKong }
    ];
    var html = items.map(function (it) {
      return '<div class="item"><div class="k">' + it.k + '</div><div class="z">' + esc(it.z) + '</div>' +
        '<div class="k2">' + it.k2 + '</div><div class="z2">' + esc(it.z2 || '—') + '</div></div>';
    }).join('');
    html += '<div class="item" style="flex-basis:100%;text-align:left;margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.05)">' +
      '<span class="tiny dim">月建 ' + sd.monthZhi + sd.monthEl + ' · 日辰 ' + sd.dayZhi + sd.dayEl +
      (sd.jieqi ? ' · 节气 ' + sd.jieqi.name : '') +
      (r.guaShen ? ' · 卦身 ' + r.guaShen : '') + '</span></div>';
    $('sizhu').innerHTML = html;
    $('result-time').textContent = sd.lunarText;
  }

  function lineDrawHtml(bin, movingList, small) {
    var html = '';
    for (var i = 0; i < 6; i++) {
      var yang = bin.charAt(i) === '1';
      var mv = movingList && movingList.indexOf(i + 1) >= 0;
      html += '<div class="l">' + (yang ? '<i class="' + (mv ? 'mv' : '') + '"></i>' :
        '<i class="' + (mv ? 'mv' : '') + '"></i><i class="' + (mv ? 'mv' : '') + '"></i>') + '</div>';
    }
    return html;
  }

  function renderGuaHead(r) {
    var cur = r.viewGua || P.guaByBin(S.viewBin);
    var bin = S.viewBin;
    var mv = (bin === r.ben.bin) ? r.movings.map(function (i) { return i + 1; }) : [];
    $('gua-draw').innerHTML = lineDrawHtml(bin, mv);
    var isBian = r.bian && bin === r.bian.bin;
    var g = P.guaByBin(bin);
    $('gua-name').textContent = g ? g.name : '';
    $('gua-name2').textContent = '';
    $('gua-arrow').textContent = '';
    if (bin === r.ben.bin && r.bian) {
      $('gua-arrow').textContent = '→';
      $('gua-name2').textContent = r.bian.name;
    }
    var info = P.palaceInfo(bin);
    var meta = (g ? ('上' + g.upperCn + ' 下' + g.lowerCn + ' · ' + (g.image || '')) : '') +
      (info ? (' · ' + info.cn + '宫 ' + info.gen) : '') +
      (g && g.chonghe ? ' · ' + g.chonghe : '');
    // 六冲六合按纳甲判定
    var rl = P.rawLines(bin, C.PALACES.filter(function (p) { return p.key === info.key; })[0].el);
    var ch = C.chongHeOf(rl.map(function (l) { return l.zhi; }));
    if (ch) meta += ' · ' + ch;
    $('gua-meta').textContent = meta;
  }

  function renderTabs(r) {
    var list = [
      { k: 'ben', n: '本卦', bin: r.ben.bin },
      { k: 'bian', n: '变卦', bin: r.bian ? r.bian.bin : null },
      { k: 'hu', n: '互卦', bin: r.huInfo.bin },
      { k: 'cuo', n: '错卦', bin: r.cuoInfo.bin },
      { k: 'zong', n: '综卦', bin: r.zongInfo.bin }
    ].filter(function (x) { return x.bin; });
    $('gua-tabs').innerHTML = list.map(function (x) {
      return '<div class="tab' + (x.bin === S.viewBin ? ' on' : '') + '" data-bin="' + x.bin + '">' + x.n + '</div>';
    }).join('');
    Array.prototype.forEach.call($('gua-tabs').children, function (el) {
      el.onclick = function () {
        S.viewBin = el.getAttribute('data-bin');
        renderGuaHead(r); renderTabs(r); renderDuan(r); renderExplain(r);
      };
    });
  }

  function renderPan(r) {
    var head = '<div class="head"><div>六神</div><div>伏神 / 六亲 纳甲</div><div class="r">世应 · 变爻</div></div>';
    var rows = '';
    for (var i = 5; i >= 0; i--) {
      var L = r.lines[i];
      var isYong = r.yong && !r.yong.hidden && r.yong.pos === L.pos;
      var cls = 'row' + (L.moving ? ' moving' : '') + (isYong ? ' ys' : '');
      var badges = '';
      if (L.kong) badges += '<span class="badge kong">空</span>';
      if (L.st.marks.indexOf('月破') >= 0) badges += '<span class="badge po">月破</span>';
      if (L.st.marks.indexOf('日破') >= 0) badges += '<span class="badge po">日破</span>';
      if (L.st.marks.indexOf('暗动') >= 0) badges += '<span class="badge an">暗动</span>';
      if (L.st.marks.indexOf('日合') >= 0) badges += '<span class="badge">合</span>';
      var fu = L.fu ? '<div class="sub fu"><span data-kin="' + L.fu.kin + '">伏 ' + L.fu.kin + '</span> ' + L.fu.gz + L.fu.el + '</div>' : '';
      var shenBadge = (r.guaShen && L.zhi === r.guaShen) ? '<span class="badge">卦身</span>' : '';
      var bian = L.moving && L.bian
        ? '<div class="bian">→ <b>' + L.bian.kin + '</b> ' + L.bian.gz + L.bian.el +
        (L.bian.jt ? '<span class="badge">' + L.bian.jt + '</span>' : '') +
        (L.bian.mark ? '<span class="badge">' + L.bian.mark + '</span>' : '') + '</div>'
        : '';
      rows += '<div class="' + cls + '" style="animation-delay:' + (5 - i) * 0.035 + 's">' +
        '<div class="' + lsClass(L.liushen) + '" data-ls="' + L.liushen + '">' + LS_GLYPH[L.liushen] + '</div>' +
        '<div class="main"><div class="kin"><span data-kin="' + L.kin + '">' + L.kin + '</span>' +
        '<span class="el"><span data-zhi="' + L.zhi + '">' + L.gz + '</span> ' + L.el + '</span>' + badges + shenBadge + '</div>' + fu + '</div>' +
        '<div class="right">' + (L.shi ? '<span class="shi">世</span>' : (L.ying ? '<span class="ying">应</span>' : ' ')) +
        (bian ? '<div style="margin-top:5px">' + bian + '</div>' : '') + '</div>' +
        '</div>';
    }
    $('pan').innerHTML = head + rows;
    Array.prototype.forEach.call($('pan').querySelectorAll('[data-yao]'), function (el) {
      el.onclick = function () { showYaowei(+el.getAttribute('data-yao')); };
    });
    Array.prototype.forEach.call($('pan').querySelectorAll('[data-ls]'), function (el) {
      el.onclick = function () { showLiushen(el.getAttribute('data-ls')); };
    });
    Array.prototype.forEach.call($('pan').querySelectorAll('[data-kin]'), function (el) {
      el.onclick = function () { showLiqin(el.getAttribute('data-kin')); };
    });
    Array.prototype.forEach.call($('pan').querySelectorAll('[data-zhi]'), function (el) {
      el.onclick = function () {
        var gz = el.textContent.trim();
        if (gz.length >= 2) showDizhi(gz.charAt(gz.length - 1));
      };
    });
  }

  // ---------- 神煞 ----------
  function renderShensha(r) {
    var zhis = r.lines.map(function (l) { return l.zhi; });
    $('ss-row').innerHTML = (r.shensha || []).map(function (x) {
      var hot = false;
      for (var i = 0; i < x.zhi.length; i++) if (zhis.indexOf(x.zhi.charAt(i)) >= 0) hot = true;
      return '<span class="ss' + (hot ? ' hot' : '') + '">' + x.name + '<b>' + x.zhi + '</b></span>';
    }).join('');
  }

  // ---------- 体用 ----------
  function renderTiyong(r) {
    if (!r.tiyong) { $('tiyong').innerHTML = ''; return; }
    $('tiyong').innerHTML = r.tiyong.items.map(function (x) {
      var v = x.gua + x.el + (x.label && x.label !== '—' ? ' · ' + x.label : '');
      return '<div class="ty ' + (x.tone || '') + '"><div class="n">' + x.name + '</div>' +
        '<div class="g">' + x.gua + '</div><div class="v">' + v + '</div></div>';
    }).join('');
  }

  // ---------- 占断参考 ----------
  var SHILEI = ['征战', '功名', '经商', '家宅', '婚嫁', '胎孕', '疾病', '时运', '讼事'];
  function renderDuan(r) {
    var g = P.guaByBin(S.viewBin);
    var d = g && g.duan ? g.duan : null;
    if (!d || !SHILEI.some(function (k) { return d[k]; })) { $('duan').innerHTML = '<div class="d">占断内容整理中</div>'; return; }
    $('duan').innerHTML = SHILEI.map(function (k) {
      if (!d[k]) return '';
      return '<div class="drow"><div class="lbl">问' + k + '</div><div class="txt">' + esc(d[k]) + '</div></div>';
    }).join('');
  }

  function renderUseGodChips(r) {
    var box = $('result-use-god');
    box.innerHTML = ['不选'].concat(KIN7).map(function (k) {
      var on = (k === '不选' && !r.useGod) || (k === r.useGod);
      return '<div class="chip' + (on ? ' on' : '') + '" data-k="' + (k === '不选' ? '' : k) + '">' + k + '</div>';
    }).join('');
    Array.prototype.forEach.call(box.children, function (el) {
      el.onclick = function () {
        var k = el.getAttribute('data-k');
        var res = P.paipan({ lines: S.lines, useGod: k, question: S.question, date: r.sizhu });
        S.result = res; S.useGod = k;
        renderPan(res); renderUseGodChips(res); renderExplain(res);
      };
    });
    if (r.yong && r.yong.name) {
      box.innerHTML += '<div class="tiny dim" style="width:100%;margin-top:6px">' +
        (r.yong.hidden ? '用神伏藏：' + r.yong.name + ' 伏于 ' + POS[r.yong.pos - 1] + ' ' + r.yong.fu.gz : '') + '</div>';
    }
  }

  /* ---------------- 解释 ---------------- */
  function termify(text) {
    var keys = Object.keys(TERM_MAP).sort(function (a, b) { return b.length - a.length; });
    var out = esc(text);
    keys.forEach(function (k) {
      out = out.split(esc(k)).join('<span class="term" data-t="' + esc(k) + '">' + esc(k) + '</span>');
    });
    return out;
  }

  var TERM_MAP = (function () {
    var m = {};
    (TERMS.groups || []).forEach(function (g) { g.items.forEach(function (it) { m[it.t] = it.d; }); });
    return m;
  })();

  function renderExplain(r) {
    var g = P.guaByBin(S.viewBin);
    var html = '';
    if (!g) { $('explain').innerHTML = ''; return; }
    // 卦辞
    html += '<div class="block"><div class="bt">' + (g.name === r.ben.name ? '本卦卦辞' : g.name + '卦辞') + '</div>' +
      '<div class="text-card"><div class="src">' + esc(g.gua_ci) + '</div>' +
      (g.tr ? '<div class="tr">' + esc(g.tr.gua) + '</div>' : '') +
      (g.da_xiang ? '<div class="tr" style="color:#8b8578">象曰：' + esc(g.da_xiang) + '</div>' : '') +
      '</div>';
    if (g.tr && (g.tr.summary || g.tr.advice)) {
      html += '<div class="text-card" style="margin-top:10px"><div class="tagline">卦意</div>' +
        '<div class="tr" style="margin-top:0;color:#c8c2b2">' + esc(g.tr.summary || '') +
        (g.tr.advice ? '<br><span style="color:#8b8578">建议：' + esc(g.tr.advice) + '</span>' : '') + '</div></div>';
    }
    html += '</div>';

    if (g.desc) {
      html += '<div class="text-card" style="margin-top:10px"><div class="tagline">卦象描述</div>' +
        '<div class="tr" style="margin-top:0;color:#c8c2b2">' + esc(g.desc) + '</div></div>';
    }

    // 动爻爻辞
    var mv = r.movings;
    if (mv.length && g === P.guaByBin(r.ben.bin)) {
      html += '<div class="block"><div class="bt">动爻爻辞</div>';
      mv.forEach(function (i) {
        var yc = (g.yao_ci || [])[i];
        var tr = g.tr && g.tr.yao ? g.tr.yao[i] : '';
        var xx = (g.xiao_xiang || [])[i];
        html += '<div class="text-card"><div class="tagline">' + POS[i] + '动</div>' +
          '<div class="src">' + esc(yc || '') + '</div>' +
          (tr ? '<div class="tr">' + esc(tr) + '</div>' : '') +
          (xx ? '<div class="tr" style="color:#6a655b">小象：' + esc(xx) + '</div>' : '') + '</div>';
      });
      html += '</div>';
    }

    // 断卦依据
    html += '<div class="block"><div class="bt">断卦依据</div>';
    r.analysis.forEach(function (sec) {
      html += '<div class="text-card" style="margin-bottom:10px"><div class="tagline">' + esc(sec.title) + '</div>' +
        '<div class="base-items">' + sec.items.map(function (it) {
          return '<div class="item ' + esc(it.tone || '') + '"><div class="dot"></div><div>' + termify(it.text) + '</div></div>';
        }).join('') + '</div></div>';
    });
    html += '</div>';
    $('explain').innerHTML = html;
    Array.prototype.forEach.call($('explain').querySelectorAll('.term'), function (el) {
      el.onclick = function () { showTerm(el.getAttribute('data-t')); };
    });
    $('result-disclaimer').textContent = r.question ? ('所问：' + r.question) : '';
  }

  /* ---------------- 术语弹层 ---------------- */
  function openSheet(html) {
    closeExport();
    $('sheet-body').innerHTML = html;
    $('sheet').classList.add('on');
    $('mask').classList.add('on');
  }
  function closeSheet() {
    $('sheet').classList.remove('on');
    $('mask').classList.remove('on');
  }
  function showTerm(name) {
    var d = TERM_MAP[name];
    if (!d) return;
    openSheet('<h3>' + esc(name) + '</h3><div class="d">' + esc(d) + '</div>');
  }
  function showLeiList() {
    var html = '<h3>类象速查</h3>';
    function group(title, keys, fn, tag) {
      if (!keys || !keys.length) return '';
      return '<div class="tagline" style="margin:12px 2px 8px">' + title + '</div>' +
        '<div class="chips">' + keys.map(function (k) {
          return '<div class="chip" data-lei="' + tag + ':' + k + '">' + k + '</div>';
        }).join('') + '</div>';
    }
    html += group('六神', Object.keys(LEI.liushen || {}), null, 'ls');
    html += group('六亲', Object.keys(LEI.liuqin || {}), null, 'lq');
    html += group('地支', Object.keys(LEI.dizhi || {}), null, 'dz');
    html += group('爻位', Object.keys(LEI.yaowei || {}), null, 'yw');
    html += group('八卦', Object.keys(LEI.bagua || {}), null, 'bg');
    openSheet(html);
    Array.prototype.forEach.call($('sheet-body').querySelectorAll('[data-lei]'), function (el) {
      el.onclick = function () {
        var v = el.getAttribute('data-lei').split(':');
        var k = v[1];
        if (v[0] === 'ls') showLiushen(k);
        else if (v[0] === 'lq') showLiqin(k);
        else if (v[0] === 'dz') showDizhi(k);
        else if (v[0] === 'yw') showYaowei(POS.indexOf(k) + 1);
        else if (v[0] === 'bg') showBagua(k);
      };
    });
  }
  function showBagua(name) {
    var d = (LEI.bagua || {})[name];
    var html = '<h3>' + name + '卦</h3>';
    if (d) {
      html += '<div class="d">象：' + esc(d['象'] || '') + '　五行：' + esc(d['五行'] || '') + '</div>';
      html += ['类象', '人物', '事物'].map(function (k) {
        return d[k] ? '<div class="text-card" style="margin-top:8px"><div class="tagline">' + k + '</div><div class="d" style="margin-top:2px">' + esc(d[k]) + '</div></div>' : '';
      }).join('');
    } else {
      html += '<div class="d">暂无该卦类象。</div>';
    }
    openSheet(html);
  }

  function showTermList() {
    var html = '<div class="chips" style="margin-bottom:10px"><div class="chip on" id="lei-entry">类象速查</div></div>';
    (TERMS.groups || []).forEach(function (g) {
      html += '<div class="bt" style="margin:14px 2px 8px">' + esc(g.title) + '</div>';
      g.items.forEach(function (it) {
        html += '<div class="text-card" style="margin-bottom:8px"><div class="sortname" style="font-size:14px;color:#c9a961">' +
          esc(it.t) + '</div><div class="d" style="margin-top:6px">' + esc(it.d) + '</div></div>';
      });
    });
    openSheet('<h3>六爻术语</h3>' + html);
    var entry = $('lei-entry');
    if (entry) entry.onclick = showLeiList;
  }
  function showAbout() {
    openSheet('<h3>关于爻镜</h3><div class="d">' +
      '爻镜是一款完全免费的六爻排盘工具：无广告、无内购、无会员，任何功能都不需要付费解锁。<br><br>' +
      '<b>完全离线</b>：本应用不申请任何权限、没有任何联网代码、也没有远程更新与检查更新功能，' +
      '所有排盘与内容都在本机完成，不采集、不上传任何数据。<br><br>' +
      '起卦方式：摇卦、大衍筮法、时间起卦、数字起卦、汉字起卦（按笔画，可加时辰）、自定组合。<br><br>' +       '<b>其他占法（共八种）</b>：小六壬、灵棋经、掷筊、关帝灵签、小成图、大六壬、奇门遁甲、太乙神数；' +       '其中大六壬 / 奇门 / 太乙为分步排盘，每步都有规则提示，最后给出结论并可导出 AI 文本。' +       '大六壬可选九宗门或贼克简法、贵人昼夜；奇门可选拆补法或置闰（符头法·简）。<br><br>' +
      '排盘之外还给出：四空亡、卦身、神煞（驿马桃花禄神贵人羊刃太极劫煞华盖）、伏神飞神、梅花体用（体/用/互/变吉凶）、卦象描述、九类占断参考，以及可一键复制的「适配 AI 分析」文本。<br><br>' +
      '点盘面上的六神、六亲、地支、爻位可以直接看类象解释。<br><br>' +
      '排盘规则：京房纳甲、八宫世应、六亲以本卦宫五行为准、六神依日干起、伏神取本宫八纯卦、旬空依日柱、旺衰依月建日辰。<br><br>' +
      '卦爻辞为《周易》原文，白话为自撰译文。<br><br>' +
      '占卜结果仅供参考，请勿用于医疗、投资、法律等重大决策。</div>');
  }

  /* ---------------- 类象库 ---------------- */
  var LEI = window.YJ_LEIXIANG || {};
  function leiSection(title, body) {
    if (!body) return '';
    return '<div class="text-card" style="margin-bottom:8px"><div class="tagline">' + esc(title) + '</div>' +
      '<div class="d" style="margin-top:2px">' + esc(body) + '</div></div>';
  }
  function showLiushen(name) {
    var d = (LEI.liushen || {})[name];
    if (!d) return showTerm(name);
    var html = '<h3>' + esc(name) + '</h3>';
    html += leiSection('持世', d['持世']);
    if (d['入五行']) {
      var w = ['土', '水', '木', '火', '金'].map(function (k) {
        return d['入五行'][k] ? '<div class="drow"><div class="lbl">临' + k + '</div><div class="txt">' + esc(d['入五行'][k]) + '</div></div>' : '';
      }).join('');
      if (w) html += '<div class="text-card" style="margin-bottom:8px"><div class="tagline">入五行</div>' + w + '</div>';
    }
    var lx = d['类象'] || {};
    var keys = Object.keys(lx);
    if (keys.length) {
      html += '<div class="text-card"><div class="tagline">类象</div>' + keys.map(function (k) {
        return '<div class="drow"><div class="lbl">' + esc(k) + '</div><div class="txt">' + esc(lx[k]) + '</div></div>';
      }).join('') + '</div>';
    }
    openSheet(html);
  }
  function showLiqin(name) {
    var d = (LEI.liuqin || {})[name];
    if (!d) return showTerm(name);
    var html = '<h3>' + esc(name) + '</h3>' + ['概述', '人物', '事物'].map(function (k) {
      return d[k] ? '<div class="text-card" style="margin-bottom:8px"><div class="tagline">' + k + '</div><div class="d" style="margin-top:2px">' + esc(d[k]) + '</div></div>' : '';
    }).join('');
    openSheet(html);
  }
  function showYaowei(pos) {
    var name = POS[pos - 1];
    var d = (LEI.yaowei || {})[name];
    var html = '<h3>' + name + '</h3>';
    if (d) {
      html += ['概述', '象征', '占断'].map(function (k) {
        return d[k] ? '<div class="text-card" style="margin-bottom:8px"><div class="tagline">' + k + '</div><div class="d" style="margin-top:2px">' + esc(d[k]) + '</div></div>' : '';
      }).join('');
    } else {
      html += '<div class="d">第 ' + pos + ' 爻（自下而上数）。用神临此爻时，按爻位看事情的阶段与位置。</div>';
    }
    openSheet(html);
  }
  function showDizhi(zhi) {
    var d = (LEI.dizhi || {})[zhi];
    if (!d) {
      var el = C.ZHI_EL[zhi] || '';
      var he = C.HE[zhi] || '', chong = C.CHONG[zhi] || '';
      var yang = ['子', '寅', '辰', '午', '申', '戌'].indexOf(zhi) >= 0 ? '阳' : '阴';
      openSheet('<h3>' + zhi + '支</h3><div class="d">' + zhi + '，五行属' + el + '，' + yang + '支。' +
        (he ? '<br>六合：' + zhi + '与' + he + '合。' : '') +
        (chong ? '<br>六冲：' + zhi + '与' + chong + '冲。' : '') +
        '<br>此处可看作事情落在「' + zhi + el + '」这一点上，再结合所在爻位、六亲、旺衰判断。</div>');
      return;
    }
    var html = '<h3>' + esc(zhi) + '支</h3>' + ['象', '方位', '人物', '事物'].map(function (k) {
      return d[k] ? '<div class="text-card" style="margin-bottom:8px"><div class="tagline">' + k + '</div><div class="d" style="margin-top:2px">' + esc(d[k]) + '</div></div>' : '';
    }).join('');
    openSheet(html);
  }

  /* ---------------- 导出（适配 AI 分析） ---------------- */
  var exportMode = 'liuyao';

  function trigramLine(t) { return t ? t.cn + t.nat + '(' + t.el + ')' : ''; }

  function buildExport(mode) {
    var r = S.result;
    if (!r) return '';
    var sd = r.sizhu;
    var out = [];
    out.push(mode === 'meihua' ? '【爻镜 · 梅花排盘】' : '【爻镜 · 六爻排盘】');
    out.push('');
    out.push('西历：' + sd.solarText);
    out.push('农历：' + sd.lunarText + ' ' + sd.timeZhi + '时');
    out.push('干支：' + sd.yearGz + '年 ' + sd.monthGz + '月 ' + sd.dayGz + '日 ' + sd.timeGz + '时');
    out.push('空亡：年 ' + (sd.yearKong || '—') + '｜月 ' + (sd.monthKong || '—') + '｜日 ' + (sd.xunKong || '—') + '｜时 ' + (sd.timeKong || '—'));
    out.push('月建：' + sd.monthZhi + sd.monthEl + '；日辰：' + sd.dayZhi + sd.dayEl +
      (sd.jieqi ? '；节气：' + sd.jieqi.name + ' ' + sd.jieqi.time.slice(0, 16) : ''));
    out.push('');
    if (mode === 'liuyao') {
      out.push('本卦：' + r.ben.name + '（' + r.ben.upper.cn + '上 ' + r.ben.lower.cn + '下，' + r.ben.palace + '宫 · ' + r.ben.gen + '，' + r.ben.palaceEl + '）' + (r.ben.chonghe ? '，' + r.ben.chonghe : ''));
      out.push('变卦：' + (r.bian ? r.bian.name + '（' + r.bian.upper.cn + '上 ' + r.bian.lower.cn + '下）' + (r.bian.chonghe ? '，' + r.bian.chonghe : '') : '无（六爻安静）'));
      out.push('互卦：' + (r.huInfo.name || '—') + '；错卦：' + (r.cuoInfo.name || '—') + '；综卦：' + (r.zongInfo.name || '—'));
      out.push('卦身：' + (r.guaShen || '—') + '；世应：世' + POS[r.ben.shi - 1] + '，应' + POS[r.ben.ying - 1]);
      out.push('');
      out.push('六爻（上→初）：');
      r.lines.slice().reverse().forEach(function (L) {
        var seg = [];
        seg.push(POS[L.pos - 1] + '：' + L.kin + ' ' + L.gz + ' ' + L.el + ' ' + (L.yang ? '阳' : '阴'));
        seg.push('六神 ' + L.liushen);
        if (L.shi) seg.push('世');
        if (L.ying) seg.push('应');
        if (L.fu) seg.push('伏神 ' + L.fu.kin + ' ' + L.fu.gz + L.fu.el);
        if (L.moving && L.bian) {
          seg.push('动变 ' + L.bian.kin + ' ' + L.bian.gz + L.bian.el +
            (L.bian.jt ? '（' + L.bian.jt + '）' : '') + (L.bian.mark ? '（' + L.bian.mark + '）' : ''));
        }
        if (L.st && L.st.marks && L.st.marks.length) seg.push(L.st.marks.join('/'));
        seg.push('旺衰 ' + L.st.state);
        out.push('  ' + seg.join('｜'));
      });
      out.push('');
      out.push('动爻：' + (r.movings.length ? r.movings.map(function (i) { return POS[i]; }).join('、') : '无'));
      if (r.fu && r.fu.length) {
        out.push('伏神：' + r.fu.map(function (f) { return POS[f.pos - 1] + ' 伏 ' + f.kin + ' ' + f.gz + f.el + '（飞神 ' + f.feiKin + '）'; }).join('；'));
      }
      out.push('神煞：' + (r.shensha || []).map(function (x) { return x.name + x.zhi; }).join(' '));
      out.push('用神：' + (S.useGod || '未选') + (r.yong && r.yong.hidden ? '（伏藏于' + POS[r.yong.pos - 1] + '）' : ''));
      if (r.tiyong) {
        out.push('体用：' + r.tiyong.items.map(function (x) {
          return x.name + ' ' + x.gua + x.el + (x.label && x.label !== '—' ? '→' + x.label : '');
        }).join('；'));
      }
      var g0 = P.guaByBin(S.viewBin);
      if (g0) {
        out.push('');
        out.push('卦辞：' + (g0.gua_ci || ''));
        if (g0.desc) out.push('卦象描述：' + g0.desc);
        if (g0.tr) out.push('卦辞白话：' + g0.tr.gua);
      }
      out.push('');
      out.push('断卦依据：');
      r.analysis.forEach(function (sec) {
        sec.items.forEach(function (it) { out.push('  · ' + it.text); });
      });
      if (g0 && g0.duan) {
        out.push('');
        out.push('占断参考（自撰）：');
        SHILEI.forEach(function (k) { if (g0.duan[k]) out.push('  问' + k + '：' + g0.duan[k]); });
      }
    } else {
      // 梅花排盘
      var benG = P.guaByBin(r.ben.bin);
      var upper = r.ben.upper, lower = r.ben.lower;
      out.push('本卦：' + r.ben.name + '（' + upper.nat + '上 ' + lower.nat + '下）');
      out.push('  上卦：' + trigramLine(upper) + '；下卦：' + trigramLine(lower));
      var bits = [];
      if (r.tiyong) {
        r.tiyong.items.forEach(function (x) {
          bits.push(x.name + '：' + x.gua + x.el + (x.label && x.label !== '—' ? '，' + x.label + '（' + x.why + '）' : ''));
        });
      }
      if (bits.length) out.push('  体用：' + bits.join('；'));
      if (benG && benG.desc) out.push('  卦象描述：' + benG.desc);
      out.push('');
      var others = [['互卦', r.huInfo.bin], ['变卦', r.bian ? r.bian.bin : null], ['错卦', r.cuoInfo.bin], ['综卦', r.zongInfo.bin]];
      others.forEach(function (pair) {
        if (!pair[1]) return;
        var g = P.guaByBin(pair[1]);
        if (!g) return;
        out.push(pair[0] + '：' + g.name + '（' + g.upperCn + '上 ' + g.lowerCn + '下）');
        if (g.desc) out.push('  卦象描述：' + g.desc);
      });
      if (benG) {
        out.push('');
        out.push('卦辞：' + (benG.gua_ci || ''));
        if (benG.tr) out.push('卦辞白话：' + benG.tr.gua);
        if (benG.duan) {
          out.push('');
          out.push('占断参考（自撰）：');
          SHILEI.forEach(function (k) { if (benG.duan[k]) out.push('  问' + k + '：' + benG.duan[k]); });
        }
      }
    }
    out.push('');
    out.push('用神：' + (S.useGod || '未选'));
    if (S.question) out.push('所问：' + S.question);
    out.push('（以上由爻镜生成，排盘规则：京房纳甲 · 八宫世应 · 月建日辰旺衰 · 梅花体用）');
    return out.join('\n');
  }

  function copyText(t) {
    if (window.YJNative && window.YJNative.copy) {
      window.YJNative.copy(t);
      return;
    }
    var ta = $('export-text');
    ta.value = t;
    ta.removeAttribute('readonly');
    ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    ta.setAttribute('readonly', 'readonly');
    if (window.YJNative && window.YJNative.toast) window.YJNative.toast('已复制');
  }

  function openExport() {
    closeSheet();
    var t = buildExport(exportMode);
    $('export-text').value = t;
    $('export-sheet').classList.add('on');
    $('export-mask').classList.add('on');
    Array.prototype.forEach.call($('export-tabs').children, function (el) {
      el.classList.toggle('on', el.getAttribute('data-m') === exportMode);
    });
  }
  function closeExport() {
    $('export-sheet').classList.remove('on');
    $('export-mask').classList.remove('on');
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('go-coin').onclick = function () { openCast('coin'); };
    $('go-dayan').onclick = function () { openCast('dayan'); };
    $('go-time').onclick = function () { openCast('time'); };
    $('go-number').onclick = function () { openCast('number'); };
    $('go-char').onclick = function () { openCast('char'); };
    $('go-manual').onclick = function () { openCast('manual'); };
    $('go-terms').onclick = showTermList;
    $('go-about').onclick = showAbout;
    $('cast-back').onclick = function () { go('home'); };
    $('result-back').onclick = function () { go('home'); renderRecords(); };
    $('do-paipan').onclick = doPaipan;
    $('save-record').onclick = function () {
      if (!S.result) return;
      var r = S.result;
      var t = new Date();
      S.records.unshift({
        ben: r.ben.name, bian: r.bian ? r.bian.name : '', useGod: S.useGod, question: S.question,
        mode: S.mode, time: r.sizhu.solarText.slice(0, 16),
        date: { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), h: t.getHours(), mi: t.getMinutes() },
        cast: r.cast.map(function (c) { return { yang: c.yang, moving: c.moving }; })
      });
      saveRecords();
      $('save-record').textContent = '已保存';
      setTimeout(function () { $('save-record').textContent = '保存记录'; }, 1200);
    };
    $('again').onclick = function () { openCast(S.mode || 'coin'); };
    $('clear-records').onclick = function () {
      S.records = []; saveRecords(); renderRecords();
    };
    $('sheet-close').onclick = closeSheet;
    $('mask').onclick = closeSheet;
    $('export-btn').onclick = openExport;
    $('export-close').onclick = closeExport;
    $('export-mask').onclick = closeExport;
    $('export-copy').onclick = function () {
      copyText(buildExport(exportMode));
      this.textContent = '已复制';
      var self = this;
      setTimeout(function () { self.textContent = '复制'; }, 1200);
    };
    $('export-share').onclick = function () {
      var t = buildExport(exportMode);
      if (window.YJNative && window.YJNative.share) window.YJNative.share(t);
      else if (navigator.share) navigator.share({ text: t }).catch(function () { });
      else copyText(t);
    };
    Array.prototype.forEach.call($('export-tabs').children, function (el) {
      el.onclick = function () {
        exportMode = el.getAttribute('data-m');
        Array.prototype.forEach.call($('export-tabs').children, function (x) { x.classList.toggle('on', x === el); });
        $('export-text').value = buildExport(exportMode);
      };
    });
    // 汉字起卦：输入与加时开关
    $('char-in').addEventListener('input', function () { if (S.mode === 'char') charCast(); });
    $('char-shift').onclick = function () {
      this.classList.toggle('on');
      if (S.mode === 'char') charCast();
    };
    // 数字输入变化即时预览
    ['num1', 'num2', 'num3'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () { if (S.mode === 'number') numberCast(); });
    });
    // 返回键
    window.__yjBack = function () {
      if ($('export-sheet').classList.contains('on')) { closeExport(); return true; }
      if ($('sheet').classList.contains('on')) { closeSheet(); return true; }
      var om = $('view-om');
      if (om && om.classList.contains('active')) {
        om.classList.remove('active');
        $('view-home').classList.add('active');
        return true;
      }
      if (S.view !== 'home') { go('home'); if (S.view === 'home') renderRecords(); return true; }
      return false;
    };
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    loadRecords();
    renderRecords();
    bind();
    S.lines = emptyLines();
    renderRows();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
