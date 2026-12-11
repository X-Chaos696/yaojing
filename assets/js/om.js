/* 爻镜 · 其他占法界面（小六壬 / 灵棋经 / 掷筊 / 关帝灵签） */
(function () {
  'use strict';
  var E = window.YJ_OTHER_ENGINE;
  if (E) E.boot();
  var $ = function (id) { return document.getElementById(id); };
  var S = { kind: 'xlr', result: null };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function showView(id) {
    ['home', 'cast', 'result', 'om'].forEach(function (k) {
      var el = $('view-' + k);
      if (el) el.classList.toggle('active', k === id);
    });
    var el = $('view-' + id);
    if (el) el.scrollTop = 0;
  }
  function nowInfo() {
    try { return window.YJ_DATE.now(); } catch (e) { return null; }
  }
  var KINDS = {
    xlr: { title: '小六壬', desc: '小六壬是掌上速断法：以农历月、日、时辰从「大安」顺数六宫，落到哪宫就以哪宫论断。六宫依次为 大安 · 留连 · 速喜 · 赤口 · 小吉 · 空亡。' },
    lqj: { title: '灵棋经', desc: '灵棋经用十二枚棋（上四下四下四），掷后计每层字面朝上之数，上中下三层各得「一~五」之一，共 125 象，按卦名与象辞论断。' },
    zb: { title: '掷筊', desc: '掷筊用来问「是/否」：三枚筊，凸面（笑面）朝上为阳，平面朝上为阴。三阳＝三圣筊、两阳一阴＝圣筊、一阳两阴＝笑筊、三阴＝阴筊。' },
    gd: { title: '关帝灵签', desc: '关帝灵签共一百签，每签有签题、吉凶、典故、签诗（总判）与十三项分事解析，适合问具体的一件事。' },
    ty: { title: '太乙神数', desc: '太乙神数以积年推太乙行宫（每宫三年、不入中五），再排十六神、定文昌与始击、看掩迫关格。本版按《太乙庙算》岁计一路做「简式」：步骤里写明每一个取法和简化点，可逐步核对。' },
    qm: { title: '奇门遁甲', desc: '奇门遁甲以节气定阴阳遁与局数（本版用拆补法），再布地盘三奇六仪、定值符值使、转布九星八门八神。下面分步排，每步都写着规则，可停在任何一步核对。' },
    lr: { title: '大六壬', desc: '大六壬以「月将加时」起天地盘，再以日干支起四课，用九宗门取三传，借十二天将推吉凶。下面一步一步排，每一步都写着为什么这么算，你可以停在任何一步核对。' },
    sxg: { title: '小成图', desc: '小成图只用象数、不涉五行：把本卦与之卦的上卦、下卦、上互、下互共八个单卦，按「上为阳、下为阴、左为阳、右为阴」排进后天九宫（地盘固定），再以每宫的「阖辟往来」四象定吉凶。' }
  };

  function open(kind) {
    S.kind = kind; S.result = null; S.pendingFx = null;
    var st0 = $('om-stage');
    if (st0) st0.setAttribute('data-busy', '0');
    renderStage(kind);
    $('om-title').textContent = KINDS[kind].title;
    $('om-desc').textContent = KINDS[kind].desc;
    $('om-result').innerHTML = '';
    renderControls();
    showView('om');
  }

  function renderControls() {
    var c = $('om-controls'), b = $('om-btns'), k = S.kind;
    if (k === 'xlr') {
      var sd = nowInfo();
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这次出行顺利吗？（可留空）"></div>' +
        '<div class="field"><label>此刻</label><div class="val">' + (sd ? sd.solarText : '') + '</div></div>' +
        '<div class="field"><label>农历</label><div class="val">' + (sd ? sd.lunarText : '') + '</div></div>' +
        '<div class="field"><label>时辰</label><div class="val">' + (sd ? sd.timeZhi + '时' : '') + '</div></div>' +
        '</div>';
      b.innerHTML = '<div class="btn primary" id="om-cast">按此刻起课</div><div class="btn ghost" id="om-rand">随机三数</div>';
      $('om-cast').onclick = function () { castXLR(true); };
      $('om-rand').onclick = function () { castXLR(false); };
    } else if (k === 'lqj') {
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这个月能成交吗？（可留空）"></div>' +
        '<p class="d">十二枚棋分三层：上四、中四、下四。掷出后统计每层「字面朝上」的枚数（0~4），换成一~五的记法成卦。</p></div>';
      b.innerHTML = '<div class="btn primary" id="om-cast">掷 棋</div>';
      $('om-cast').onclick = castLQJ;
    } else if (k === 'zb') {
      c.innerHTML = '<div class="card" style="margin-top:12px"><div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这周能签下合同吗？（可留空）"></div></div>';
      b.innerHTML = '<div class="btn primary" id="om-cast">掷 筊</div>';
      $('om-cast').onclick = castZB;
    } else if (k === 'gd') {
      c.innerHTML = '<div class="card" style="margin-top:12px"><div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这次考试能否通过？（可留空）"></div></div>';
      b.innerHTML = '<div class="btn primary" id="om-cast">摇 签</div>';
      $('om-cast').onclick = castGD;
    } else if (k === 'ty') {
      var st = nowInfo();
      S.tyOpts = S.tyOpts || { jifa: 'year' };
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="field"><label>想问的事</label><input id="om-q" placeholder="如：今年适合换城市吗？（可留空）"></div>' +
        timeModeHtml(st) +
        '<div class="tagline" style="margin-top:10px">计法（时间颗粒度）</div>' +
        '<div class="chips" id="ty-jifa">' +
        '<div class="chip" data-v="year">岁计·年</div><div class="chip" data-v="month">月计</div>' +
        '<div class="chip" data-v="day">日计</div><div class="chip" data-v="hour">时计</div></div>' +
        '<div class="d small" style="margin-top:8px">颗粒度越细，积数越大；月/日/时计按同一行宫序推，属简式。</div>' +
        '</div>';
      bindTimeMode();
      bindChips('ty-jifa', S.tyOpts, 'jifa');
      b.innerHTML = '<div class="btn primary" id="om-cast">起 局</div>';
      $('om-cast').onclick = function () { startTaiyi(); };
    } else if (k === 'qm') {
      var sq = nowInfo();
      S.qmOpts = S.qmOpts || { qiju: 'chaibu' };
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这笔生意谈得成吗？（可留空）"></div>' +
        timeModeHtml(sq) +
        '<div class="tagline" style="margin-top:10px">起局法</div>' +
        '<div class="chips" id="qm-ju"><div class="chip" data-v="chaibu">拆补法</div><div class="chip" data-v="zhirun">置闰（符头法·简）</div></div>' +
        '<div class="d small" style="margin-top:8px">拆补：按节气后每 5 日一元。置闰（简）：按上中下元符头取最近符头定元。</div>' +
        '</div>';
      bindTimeMode();
      bindChips('qm-ju', S.qmOpts, 'qiju');
      b.innerHTML = '<div class="btn primary" id="om-cast">起 局</div>';
      $('om-cast').onclick = function () { startQimen(); };
    } else if (k === 'lr') {
      var sd2 = nowInfo();
      S.lrOpts = S.lrOpts || { sanchuan: 'jiuzong', guiren: 'auto' };
      S.timeMode = S.timeMode || 'now';
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="field"><label>想问的事</label><input id="om-q" placeholder="如：这次换工作能否成？（可留空）"></div>' +
        timeModeHtml(sd2) +
        '<div class="tagline" style="margin-top:10px">三传取法</div>' +
        '<div class="chips" id="lr-san"><div class="chip" data-v="jiuzong">九宗门</div><div class="chip" data-v="zeike">贼克简法</div></div>' +
        '<div class="tagline" style="margin-top:10px">贵人昼夜</div>' +
        '<div class="chips" id="lr-gui"><div class="chip" data-v="auto">自动</div><div class="chip" data-v="day">昼贵</div><div class="chip" data-v="night">夜贵</div></div>' +
        '</div>';
      bindTimeMode();
      bindChips('lr-san', S.lrOpts, 'sanchuan');
      bindChips('lr-gui', S.lrOpts, 'guiren');
      b.innerHTML = '<div class="btn primary" id="om-cast">起 课</div>';
      $('om-cast').onclick = function () { startLiuren(); };
    } else if (k === 'sxg') {
      var dirs = ['综合', '事业', '学业', '财运', '感情', '健康', '出行', '寻物'];
      c.innerHTML = '<div class="card" style="margin-top:12px">' +
        '<div class="tagline">问事方向（取用神宫）</div>' +
        '<div class="chips" id="sxg-dir">' + dirs.map(function (d, i) {
          return '<div class="chip' + (i === 0 ? ' on' : '') + '" data-d="' + d + '">' + d + '</div>';
        }).join('') + '</div>' +
        '<div class="field" style="margin-top:10px"><label>想问的事</label><input id="om-q" placeholder="可留空"></div></div>';
      b.innerHTML = '<div class="btn primary" id="om-cast">摇 卦 布 图</div>';
      Array.prototype.forEach.call($('sxg-dir').querySelectorAll('.chip'), function (el) {
        el.onclick = function () {
          Array.prototype.forEach.call($('sxg-dir').querySelectorAll('.chip'), function (x) { x.classList.toggle('on', x === el); });
        };
      });
      $('om-cast').onclick = castSXG;
    }
  }

  function timeModeHtml(info) {
    S.timeMode = S.timeMode || 'now';
    return '<div class="field" style="margin-top:8px"><label>起课时间</label>' +
      '<div class="chips" id="om-time">' +
      '<div class="chip' + (S.timeMode === 'now' ? ' on' : '') + '" data-v="now">此刻</div>' +
      '<div class="chip' + (S.timeMode === 'random' ? ' on' : '') + '" data-v="random">随机</div>' +
      '</div></div>' +
      '<div class="tiny dim" style="margin-top:4px">' + (info ? '此刻：' + esc(info.solarText + '　' + info.dayGz + '日 ' + info.timeGz + '时') : '') + '</div>';
  }
  function bindTimeMode() {
    var box = $('om-time');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (el) {
      el.onclick = function () {
        S.timeMode = el.getAttribute('data-v');
        Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (x) { x.classList.toggle('on', x === el); });
      };
    });
  }
  function pickedInfo() {
    var base = nowInfo();
    if (!base || S.timeMode !== 'random') return base;
    var h = (window.YJ_RNG ? window.YJ_RNG.int(24) : Math.floor(Math.random() * 24));
    try { return window.YJ_DATE.info(base.y, base.m, base.d, h, (window.YJ_RNG ? window.YJ_RNG.int(60) : Math.floor(Math.random() * 60))); } catch (e) { return base; }
  }
  function bindChips(id, store, key) {
    var box = $(id);
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (el) {
      if (el.getAttribute('data-v') === store[key]) el.classList.add('on');
      el.onclick = function () {
        store[key] = el.getAttribute('data-v');
        Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (x) { x.classList.toggle('on', x === el); });
      };
    });
  }
  function out(html) {
    $('om-result').innerHTML = '<div class="block">' + html + '</div>';
    if (S.pendingFx) { var fx = S.pendingFx; S.pendingFx = null; runFx(fx); }
  }

  /* ---------- 各占法的独立起卦动画 ---------- */
  function stageHtml(kind) {
    if (kind === 'lqj') {
      var rows = ['上', '中', '下'];
      return '<div class="om-piece-bank">' + rows.map(function (r) {
        return '<div class="om-piece-row"><span class="tiny dim">' + r + '四</span>' +
          [0, 1, 2, 3].map(function (i) {
            return '<div class="om-piece" data-row="' + r + '" data-i="' + i + '">' + r + '</div>';
          }).join('') + '</div>';
      }).join('') + '</div>';
    }
    if (kind === 'xlr') {
      var names = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'];
      return '<div class="xlr-hand">' + names.map(function (n, i) {
        return '<div class="xlr-palace" data-i="' + i + '">' + n + '</div>';
      }).join('') + '<div class="xlr-pointer"></div></div>';
    }
    if (kind === 'zb') {
      return '<div class="zb-bank">' + [0, 1, 2].map(function (i) {
        return '<div class="zb-jiao" data-i="' + i + '"><div class="zb-face yin">平</div><div class="zb-face yang">凸</div></div>';
      }).join('') + '</div>';
    }
    if (kind === 'gd') {
      return '<div class="gd-tube"><div class="gd-sticks">' +
        [0, 1, 2, 3, 4, 5, 6].map(function (i) {
          return '<div class="gd-stick" style="--i:' + i + '"></div>';
        }).join('') + '</div><div class="gd-body">签筒</div></div>';
    }
    if (kind === 'sxg' || kind === 'lr' || kind === 'qm' || kind === 'ty') return '';
    return '';
  }
  function renderStage(kind) {
    var st = $('om-stage');
    if (!st) return;
    // 保留正在播放的动画
    if (st.getAttribute('data-busy') === '1') return;
    st.setAttribute('data-kind', kind);
    var html = stageHtml(kind);
    st.innerHTML = html;
    st.style.display = html ? 'flex' : 'none';
  }
  function runFx(fx) {
    var st = $('om-stage'), res = $('om-result');
    if (!st || !res) return;
    st.setAttribute('data-busy', '1');
    res.classList.add('casting');
    var done = function () {
      st.setAttribute('data-busy', '0');
      res.classList.remove('casting');
    };
    // 重置上一次动画留下的状态
    st.querySelectorAll('.om-piece').forEach(function (p) {
      p.classList.remove('tumble', 'face-up', 'face-down');
      p.textContent = p.getAttribute('data-row') || '';
    });
    st.querySelectorAll('.xlr-palace').forEach(function (p) { p.classList.remove('hit', 'final'); });
    st.querySelectorAll('.zb-jiao').forEach(function (j) { j.classList.remove('throw', 'show-yang', 'show-yin'); });
    st.querySelectorAll('.gd-stick').forEach(function (s2) { s2.classList.remove('drawn'); });
    var tubeReset = st.querySelector('.gd-tube'); if (tubeReset) tubeReset.classList.remove('shaking');
    if (fx.kind === 'lqj') {
      var pieces = st.querySelectorAll('.om-piece');
      pieces.forEach(function (p, i) {
        p.style.animationDelay = (i * 55) + 'ms';
        p.classList.add('tumble');
      });
      var cnt = { 上: fx.data.up, 中: fx.data.mid, 下: fx.data.low };
      setTimeout(function () {
        pieces.forEach(function (p) {
          var row = p.getAttribute('data-row');
          var i = +p.getAttribute('data-i');
          var up = i < cnt[row];          // 前 N 枚字面朝上
          p.classList.remove('tumble');
          p.classList.add(up ? 'face-up' : 'face-down');
          p.textContent = row;
        });
      }, 620);
      setTimeout(done, 1120);
    } else if (fx.kind === 'xlr') {
      var rings = st.querySelectorAll('.xlr-palace');
      var target = fx.data.step - 1;
      var totalSteps = 9 + target;            // 一圈半左右再停
      var n = 0;
      function stepAt(k) { return 42 + Math.pow(k / totalSteps, 2) * 130; }
      function tick() {
        rings.forEach(function (r) { r.classList.remove('hit'); });
        var cur = n % 6;
        if (rings[cur]) rings[cur].classList.add('hit');
        if (n >= totalSteps && cur === target) {
          if (rings[cur]) rings[cur].classList.add('final');
          setTimeout(done, 380);
          return;
        }
        n++;
        setTimeout(tick, stepAt(n));
      }
      tick();
    } else if (fx.kind === 'zb') {
      var jiaos = st.querySelectorAll('.zb-jiao');
      jiaos.forEach(function (j, i) {
        j.classList.add('throw');
        j.style.animationDelay = (i * 90) + 'ms';
      });
      setTimeout(function () {
        jiaos.forEach(function (j, i) {
          var c = fx.data.coins[i];
          j.classList.remove('throw');
          j.classList.add(c ? 'show-yang' : 'show-yin');
        });
      }, 700);
      setTimeout(done, 1100);
    } else if (fx.kind === 'gd') {
      var tube = st.querySelector('.gd-tube');
      var stick = st.querySelectorAll('.gd-stick');
      if (tube) tube.classList.add('shaking');
      stick.forEach(function (s2, i) { s2.style.animationDelay = (i * 40) + 'ms'; });
      setTimeout(function () {
        if (tube) tube.classList.remove('shaking');
        if (stick[3]) stick[3].classList.add('drawn');
      }, 760);
      setTimeout(done, 1150);
    } else {
      done();
    }
  }

  /* ---------- 小六壬 ---------- */
  function castXLR(byTime) {
    var sd = nowInfo(), m, d, h;
    if (byTime && sd) {
      m = Math.abs(sd.lunarMonth); d = sd.lunarDay;
      h = (window.YJ_CORE ? window.YJ_CORE.ZHI.indexOf(sd.timeZhi) : 0) + 1;
    } else {
      m = 1 + (window.YJ_RNG ? window.YJ_RNG.int(12) : Math.floor(Math.random() * 12));
      d = 1 + (window.YJ_RNG ? window.YJ_RNG.int(30) : Math.floor(Math.random() * 30));
      h = 1 + (window.YJ_RNG ? window.YJ_RNG.int(12) : Math.floor(Math.random() * 12));
    }
    var r = E.castXLR({ month: m, day: d, hour: h });
    r.byTime = !!byTime; r.solar = sd ? sd.solarText : '';
    S.result = { kind: 'xlr', data: r, q: ($('om-q') || {}).value || '' };
    S.pendingFx = { kind: 'xlr', data: r };
    var p = r.palace;
    var cells = r.seq.map(function (name) {
      return '<div class="om-palace' + (name === p.name ? ' hit' : '') + '">' + esc(name) + '</div>';
    }).join('');
    out('<div class="bt">掌诀六宫</div><div class="om-hand">' + cells + '</div>' +
      '<div class="text-card"><div class="tagline">落宫</div>' +
      '<div class="src" style="font-size:20px">' + esc(p.name) + '　<span class="tiny dim">' + esc(p.el) + ' · ' + esc(p.dir) + '</span></div>' +
      '<div class="tr">' + esc(p.plain) + '</div></div>' +
      '<div class="text-card"><div class="tagline">传统断辞</div><div class="src" style="font-size:14px;line-height:2">' + esc(p.poem) + '</div></div>' +
      '<div class="block"><div class="bt">分事参考</div><div class="text-card base-items">' +
      p.tips.map(function (t) { var i = t.indexOf('：'); return '<div class="item"><div class="dot"></div><div><b>' + esc(t.slice(0, i)) + '</b>：' + esc(t.slice(i + 1)) + '</div></div>'; }).join('') +
      '</div></div>' +
      '<p class="tiny dim" style="margin-top:10px">起课：农历 ' + m + ' 月 ' + d + ' 日 ' + '（时数 ' + h + '）' + (r.byTime ? '，按此刻时间' : '，随机三数') + '</p>');
  }

  /* ---------- 灵棋经 ---------- */
  function castLQJ() {
    var r = E.castLQJ();
    if (!r.gua) { out('<p class="d">数据缺失</p>'); return; }
    S.result = { kind: 'lqj', data: r, q: ($('om-q') || {}).value || '' };
    S.pendingFx = { kind: 'lqj', data: r };
    var g = r.gua;
    function sec(t, v) {
      return v ? '<div class="text-card"><div class="tagline">' + t + '</div><div class="tr">' + esc(v) + '</div></div>' : '';
    }
    out('<div class="bt">掷棋结果</div>' +
      '<div class="om-dice">' + ['上', '中', '下'].map(function (k, i) {
        var n = [r.up, r.mid, r.low][i];
        return '<div class="om-die"><b>' + k + '</b><span>' + n + ' 枚朝上</span><i>「' + r.labels[i] + '」</i></div>';
      }).join('') + '</div>' +
      '<div class="text-card" style="margin-top:12px"><div class="tagline">卦象</div>' +
      '<div class="src" style="font-size:20px">' + esc(g.name) + '卦　<span class="tiny dim">' + esc(g.symbol) + '　' + esc(g.layout) + '</span></div></div>' +
      sec('象曰', g.x) + sec('演曰', g.yan) + sec('何曰', g.he) + sec('陈曰', g.chen) + sec('诗曰', g.poem));
  }

  /* ---------- 掷筊 ---------- */
  function castZB() {
    var r = E.castZB();
    S.result = { kind: 'zb', data: r, q: ($('om-q') || {}).value || '' };
    S.pendingFx = { kind: 'zb', data: r };
    var c = r.combo;
    out('<div class="bt">掷筊结果</div>' +
      '<div class="om-coins">' + r.coins.map(function (c) {
        return '<div class="om-coin ' + (c ? 'yang' : 'yin') + '">' + (c ? '阳' : '阴') + '</div>';
      }).join('') + '</div>' +
      '<div class="text-card" style="margin-top:12px"><div class="tagline">组合</div>' +
      '<div class="src" style="font-size:20px">' + esc(c.name) + '　<span class="tiny dim">' + esc(c.level) + '</span></div>' +
      '<div class="tr">' + esc(c.desc) + '</div></div>' +
      '<div class="text-card"><div class="tagline">建议</div><div class="tr">' + esc(c.advice) + '</div></div>' +
      '<div class="text-card"><div class="tagline">规矩</div><div class="tr">一次只问一件事；问句要能回答是或否；同一问题不要连问三次。</div></div>');
  }

  /* ---------- 关帝灵签 ---------- */
  function castGD() {
    var s = E.drawGuandi();
    if (!s) { out('<p class="d">数据缺失</p>'); return; }
    S.result = { kind: 'gd', data: s, q: ($('om-q') || {}).value || '' };
    S.pendingFx = { kind: 'gd', data: s };
    var fen = s['解析'] || {};
    var items = Object.keys(fen).filter(function (k) { return k !== '总判'; });
    out('<div class="bt">签</div>' +
      '<div class="om-sign"><div class="om-sign-no">' + esc(s['签号']) + '</div>' +
      '<div class="om-sign-title">' + esc(s['签题']) + '</div>' +
      '<div class="om-sign-luck ' + (/大吉|上上|上吉/.test(s['吉凶']) ? 'good' : (/凶/.test(s['吉凶']) ? 'bad' : '')) + '">' + esc(s['吉凶']) + '</div></div>' +
      (s['典故'] ? '<div class="text-card"><div class="tagline">典故</div><div class="tr">' + esc(s['典故']) + '</div></div>' : '') +
      '<div class="text-card"><div class="tagline">签诗</div><div class="src" style="font-size:15px;line-height:2">' + esc(fen['总判'] || '') + '</div></div>' +
      '<div class="block"><div class="bt">分事解析</div><div class="text-card base-items">' +
      items.map(function (k) {
        return '<div class="item"><div class="dot"></div><div><b>' + esc(k) + '</b>：' + esc(fen[k]) + '</div></div>';
      }).join('') + '</div></div>');
  }

  /* ---------- 三式通用：步骤外壳 ---------- */
  function stepShell(step, total, title, hint, body, prefix, restart, doExport) {
    var h = '<div class="text-card"><div class="tagline">第 ' + (step + 1) + ' / ' + total + ' 步 · ' + esc(title) + '</div>' +
      '<div class="tr">' + esc(hint) + '</div></div>' + body +
      '<div class="btns" style="margin-top:14px">' +
      (step > 0 ? '<div class="btn ghost" id="' + prefix + '-prev">上一步</div>' : '') +
      (step < total - 1 ? '<div class="btn primary" id="' + prefix + '-next">下一步</div>' : '<div class="btn primary" id="' + prefix + '-export">导出 AI</div>') +
      '<div class="btn ghost" id="' + prefix + '-restart">重新起课</div></div>';
    $('om-result').innerHTML = '<div class="block step-anim">' + h + '</div>';
    if ($(prefix + '-prev')) $(prefix + '-prev').onclick = function () { S[prefix + 'Step']--; renderCurrent(); };
    if ($(prefix + '-next')) $(prefix + '-next').onclick = function () { S[prefix + 'Step']++; renderCurrent(); };
    if ($(prefix + '-restart')) $(prefix + '-restart').onclick = restart;
    if ($(prefix + '-export')) $(prefix + '-export').onclick = doExport;
  }
  function renderCurrent() {
    if (S.current === 'lr') renderLiuren();
    else if (S.current === 'qm') renderQimen();
    else if (S.current === 'ty') renderTaiyi();
  }
  var ZHI_RING = [['巳', '午', '未', '申'], ['辰', '', '', '酉'], ['卯', '', '', '戌'], ['寅', '丑', '子', '亥']];
  function ringGrid(bigFn, subFn) {
    return '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px">' +
      ZHI_RING.map(function (row) {
        return row.map(function (g2) {
          if (!g2) return '<div></div>';
          return '<div class="sxg-cell" style="min-height:62px;padding:6px 3px">' +
            '<em style="font-size:9px">' + esc(g2) + '宫</em><b style="font-size:18px">' + esc(bigFn(g2)) + '</b>' +
            '<i style="font-size:9px">' + esc(subFn ? subFn(g2) : '') + '</i></div>';
        }).join('');
      }).join('') + '</div>';
  }
  function luoGrid(map, subFn, hit) {
    var Q = window.YJ_QIMEN;
    return '<div class="sxg-grid" style="margin-top:4px">' +
      [[4, 9, 2], [3, 5, 7], [8, 1, 6]].map(function (row) {
        return row.map(function (g2) {
          return '<div class="sxg-cell' + (hit === g2 ? ' hit' : '') + '">' +
            '<em>' + esc(Q.GONG[g2]) + '宫</em><b>' + esc(map[g2] || (g2 === 5 ? '—' : '—')) + '</b>' +
            '<i>' + esc(subFn ? subFn(g2) : '') + '</i></div>';
        }).join('');
      }).join('') + '</div>';
  }

  /* ---------- 大六壬：4 步 ---------- */
  var LR_STEPS = ['起课与天地盘', '四课', '三传与天将', '断语'];
  function startLiuren() {
    var info = pickedInfo();
    var r = window.YJ_LIUREN.build(info, S.lrOpts || {});
    S.result = { kind: 'lr', data: r, q: ($('om-q') || {}).value || '', timeMode: S.timeMode };
    S.current = 'lr'; S.lrStep = 0;
    renderLiuren();
  }
  function renderLiuren() {
    var r = S.result.data, step = S.lrStep, t = r.time, s3 = r.sanchuan;
    var hints = [
      '月将＝与月建六合的地支；把月将放到时辰宫，顺布天盘（天盘动、地盘不动）。昼贵夜贵按「卯～申为昼」分，贵人歌：甲戊庚牛羊、乙己鼠猴乡、丙丁猪鸡位、壬癸蛇兔藏、六辛逢马虎。',
      '日干寄宫（甲寅乙辰丙巳丁未戊巳己未庚申辛戌壬亥癸丑）起一课，一课上神再起二课；日支起三课，三课上神起四课。下神是地盘位、上神是天盘支。',
      '九宗门取初传：先伏吟/反吟，再看四课上下相克——下克上为「贼」（重审）、上克下为「克」（元首）；多个取与日干阴阳相比（知一），再取涉害；无克取遥克、昴星。初传上神为中传，中传上神为末传。贵人临亥子丑寅卯辰顺行、巳午未申酉戌逆行。',
      '三传五行对日干生克打分：生干助我、克干阻我、比和平顺、干生泄气、干克可制；初传天将吉凶再加减。'
    ];
    var body = '';
    if (step === 0) {
      body += '<div class="text-card"><div class="tagline">起课</div><div class="tr">' +
        '公历：' + esc(t.solarText) + '<br>农历：' + esc(t.lunarText) + '<br>' +
        '日 ' + esc(t.dayGz) + '　时 ' + esc(t.timeGz) + '　月建 ' + esc(t.monthZhi) + '<br>' +
        '月将 ' + esc(t.yuejiang) + '（临' + esc(t.timeZhi) + '时）　' + (t.zhou ? '昼占' : '夜占') + '，贵人 ' + esc(t.guiren) + (t.shun ? ' 顺行' : ' 逆行') +
        (r.opts ? '<br>取法：三传 ' + (r.opts.sanchuan === 'zeike' ? '贼克简法' : '九宗门') + '；贵人 ' + ({ auto: '自动', day: '昼贵', night: '夜贵' })[r.opts.guiren || 'auto'] : '') +
        '</div></div>' +
        '<div class="tagline">天地盘</div>' + ringGrid(function (g2) {
          return r.dipan.filter(function (x) { return x.gong === g2; })[0].tian;
        }, function () { return '天盘'; });
    } else if (step === 1) {
      body += '<div class="text-card"><div class="tagline">四课</div>' + r.sike.map(function (k) {
        return '<div class="item" style="margin:8px 0"><div class="dot"></div><div><b>' + esc(k.name) + '</b>：下神 ' + esc(k.xia) + '，上神 <b>' + esc(k.shang) + '</b><span class="tiny dim">（' + esc(k.note) + '）</span></div></div>';
      }).join('') + '</div>';
    } else if (step === 2) {
      body += '<div class="text-card"><div class="tagline">三传 · ' + esc(s3.keti) + '</div><div class="tr">取法：' + esc(s3.method) + '</div>' +
        '<div class="om-dice" style="margin-top:10px">' +
        [['初传', s3.chu], ['中传', s3.zhong], ['末传', s3.mo]].map(function (x) {
          return '<div class="om-die"><b>' + esc(x[0]) + '</b><i>' + esc(x[1]) + '</i></div>';
        }).join('') + '</div></div>' +
        '<div class="tagline">十二天将</div>' + ringGrid(function (g2) { return r.tianjiang[g2] || ''; },
          function (g2) { return '天盘' + r.dipan.filter(function (x) { return x.gong === g2; })[0].tian; });
    } else {
      var a = r.answer;
      body += '<div class="text-card"><div class="tagline">答案 · ' + esc(a.level) + '</div><div class="tr" style="font-size:14px">' + esc(a.summary) + '</div></div>' +
        '<div class="block"><div class="bt">依据</div><div class="text-card base-items">' +
        a.points.map(function (pt) { return '<div class="item"><div class="dot"></div><div>' + esc(pt) + '</div></div>'; }).join('') + '</div></div>';
    }
    stepShell(step, LR_STEPS.length, LR_STEPS[step], hints[step], body, 'lr', startLiuren, openExport);
  }

  /* ---------- 奇门遁甲：4 步 ---------- */
  var QM_STEPS = ['定局与地盘', '值符值使与九星', '八门与八神', '断语'];
  function startQimen() {
    var info = pickedInfo();
    var r = window.YJ_QIMEN.build(info, S.qmOpts || {});
    S.result = { kind: 'qm', data: r, q: ($('om-q') || {}).value || '', timeMode: S.timeMode };
    S.current = 'qm'; S.qmStep = 0;
    renderQimen();
  }
  function renderQimen() {
    var r = S.result.data, step = S.qmStep, Q = window.YJ_QIMEN;
    var hints = [
      '冬至到夏至阳遁、夏至到冬至阴遁；拆补法按节气后每 5 日一元，置闰（简）按符头定元。阳遁从局数宫起戊顺布、阴遁逆布：戊→己→庚→辛→壬→癸→丁→丙→乙。',
      '时干支定旬（甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸），旬首仪所在宫的值星为值符星、值为值使门。值符星加时干宫，余星按蓬芮冲辅禽心柱任英顺布（天禽寄坤二）。',
      '值使门加时支宫（子坎、丑寅艮、卯震、辰巳巽、午离、未申坤、酉兑、戌亥乾），余门按休死伤杜开惊生景顺布，中宫不布门。八神自值符起落值符星宫，阳遁顺、阴遁逆，中宫跳过。',
      '日干为求测人、时干为所测事；看两干落宫五行生克，再取时干宫的门、星、神吉凶加减；天盘星全同地盘星为伏吟。'
    ];
    var dm = {}; r.dipan.forEach(function (d) { dm[d.gong] = d.gan; });
    var body = '';
    if (step === 0) {
      body += '<div class="text-card"><div class="tagline">定局</div><div class="tr">' +
        '时间：' + esc(r.time.solarText) + '（' + esc(r.time.lunarText) + '）<br>' +
        '日 ' + esc(r.time.dayGz) + '　时 ' + esc(r.time.timeGz) + '<br>' +
        '节气：' + esc(r.qi.term) + (r.qi.jqTime ? '（' + esc(r.qi.jqTime) + ' 交节）' : '') + '，已过 ' + r.qi.days + ' 日<br>' +
        '三元：' + esc(r.qi.yuan) + '　' + esc(r.qi.dun) + ' <b>' + r.qi.ju + ' 局</b>　起局：' +
        (r.qi.qiju === 'zhirun' ? '置闰（符头法·简）' : '拆补法') + (r.qi.futou ? '，' + esc(r.qi.futou) : '') + '</div></div>' +
        '<div class="tagline">地盘三奇六仪</div>' + luoGrid(dm, function (g2) { return '地盘·' + Q.GONG[g2]; }, null);
    } else if (step === 1) {
      body += '<div class="text-card"><div class="tagline">值符值使</div><div class="tr">' +
        '旬首 ' + esc(r.zf.xunShou) + '，旬首仪 ' + esc(r.zf.xunGan) + ' 落 ' + esc(Q.GONG[r.zf.xunGong]) + ' 宫<br>' +
        '值符星：' + esc(r.zf.zhifuXing) + '　值使门：' + esc(r.zf.zhishiMen) + '<br>' +
        '时干 ' + esc(r.zf.shigan) + ' 落 ' + esc(Q.GONG[r.zf.shiGanGong]) + ' 宫；时支 ' + esc(r.zf.tz) + ' 对应 ' + esc(Q.GONG[r.zf.zhiGong]) + ' 宫' +
        (r.zf.qinNote ? '<br>' + esc(r.zf.qinNote) : '') + '</div></div>' +
        '<div class="tagline">天盘九星</div>' + luoGrid(r.tianxing, function (g2) { return '地盘星 ' + (Q.XING_FIX[g2] || '—'); }, r.zf.shiGanGong);
    } else if (step === 2) {
      body += '<div class="tagline">八门</div>' + luoGrid(r.men, function () { return '门'; }, r.zf.zhiGong) +
        '<div class="tagline" style="margin-top:10px">八神</div>' + luoGrid(r.shen, function () { return '神'; }, r.zf.shiGanGong);
    } else {
      var a = r.answer;
      body += '<div class="text-card"><div class="tagline">答案 · ' + esc(a.level) + '</div>' +
        '<div class="tr" style="font-size:14px">日干 ' + esc(a.riGan) + ' 落 ' + esc(Q.GONG[a.riGong]) + ' 宫，时干落 ' + esc(Q.GONG[r.zf.shiGanGong]) + ' 宫；' +
        esc(a.rel || '') + '。时干宫乘 ' + esc(a.menOfShi || '—') + '、临 ' + esc(a.xingOfShi || '—') + '、得 ' + esc(a.shenOfShi || '—') + '。</div></div>' +
        '<div class="block"><div class="bt">依据</div><div class="text-card base-items">' +
        a.points.map(function (pt) { return '<div class="item"><div class="dot"></div><div>' + esc(pt) + '</div></div>'; }).join('') + '</div></div>';
    }
    stepShell(step, QM_STEPS.length, QM_STEPS[step], hints[step], body, 'qm', startQimen, openExport);
  }

  /* ---------- 太乙神数：4 步 ---------- */
  var TY_STEPS = ['积数与太乙宫', '十六神与三目', '格局', '断语'];
  function startTaiyi() {
    var info = pickedInfo();
    var r = window.YJ_TAIYI.build(info, S.tyOpts || {});
    S.result = { kind: 'ty', data: r, q: ($('om-q') || {}).value || '', timeMode: S.timeMode };
    S.current = 'ty'; S.tyStep = 0;
    renderTaiyi();
  }
  function renderTaiyi() {
    var r = S.result.data, step = S.tyStep;
    var hints = [
      '积数以「上古上元甲子」为元：岁计 ＝ 10153917＋年；月计/日计/时计按同一基准逐级换算（简式，单位不同、行宫序相同）。太乙行宫：乾1离2艮3震4兑6坤7坎8巽9，不入中五，每宫三年，余 1/2/3 为理天/理地/理人。',
      '十六神自子（地主）起顺时针：子地主、丑阳德、艮和德、寅吕申、卯高丛、辰太阳、巽大炅、巳太炅、午大威、未天道、坤大武、申武德、酉太蔟、戌阴主、乾阴德、亥大义。文昌＝余数顺行十六神、逢乾（阴德）坤（大武）各数两次；始击＝计神移到和德（艮）的步数，让文昌同移。',
      '始击与太乙同宫为「掩」，前一宫「前击」（外势逼人），后一宫「后击」（内里牵制）；再参文昌、始击所临神位吉凶。',
      '综合文昌、始击吉凶与格局，给出偏吉/平/小滞/偏阻与一句话结论。'
    ];
    var body = '';
    if (step === 0) {
      body += '<div class="text-card"><div class="tagline">积数</div><div class="tr">' +
        '计法：<b>' + esc(r.jifaName) + '</b>　所求年：' + r.year + ' 年<br>' +
        esc(r.ji.unitNote) + ' ＝ <b>' + r.ji.total + '</b><br>' +
        '÷360 余 ' + r.ji.r360 + '　÷240 余 ' + r.ji.r240 + '</div></div>' +
        '<div class="text-card"><div class="tagline">太乙行宫</div><div class="tr">' +
        '太乙落 <b>' + esc(r.taiyi.gong) + '宫</b>（宫数 ' + r.taiyi.num + '，' + esc(r.taiyi.dir) + '），本宫第 ' + r.taiyi.yearIn + ' 年，为「' + esc(r.taiyi.li) + '」</div></div>';
    } else if (step === 1) {
      var rowsHtml = '';
      for (var gi2 = 0; gi2 < 4; gi2++) {
        var chunk = r.shen16.slice(gi2 * 4, gi2 * 4 + 4);
        rowsHtml += '<div class="ty-shen-row">' + chunk.map(function (s2) {
          var marks = [];
          if (s2.pos === r.wenchang.pos) marks.push('文');
          if (s2.pos === r.shiji.pos) marks.push('击');
          if (s2.pos === r.jishen.pos) marks.push('计');
          return '<div class="sxg-cell ty-shen' + (marks.length ? ' hit' : '') + '">' +
            '<em>' + esc(s2.pos) + '·' + esc(s2.gong) + '</em>' +
            '<b>' + esc(s2.name) + '</b><i>' + esc(s2.jx) + (marks.length ? '｜' + marks.join('/') : '') + '</i></div>';
        }).join('') + '</div>';
      }
      body += '<div class="bt">十六神（文＝文昌、击＝始击、计＝计神）</div>' + rowsHtml +
        '<div class="text-card" style="margin-top:8px"><div class="tagline">三目</div><div class="tr">' +
        '文昌：' + esc(r.wenchang.pos) + '「' + esc(r.wenchang.name) + '」（' + esc(r.wenchang.jx) + '）<br>' +
        '始击：' + esc(r.shiji.pos) + '「' + esc(r.shiji.name) + '」（' + esc(r.shiji.jx) + '）<br>' +
        '计神：' + esc(r.jishen.pos) + '「' + esc(r.jishen.name) + '」，移 ' + r.shifts.jiToHeDe + ' 步至和德</div></div>';
    } else if (step === 2) {
      body += '<div class="text-card"><div class="tagline">格局</div>' + r.rel.map(function (x) {
        return '<div class="item" style="margin:8px 0"><div class="dot"></div><div>' + esc(x) + '</div></div>';
      }).join('') + '</div>';
    } else {
      body += '<div class="text-card"><div class="tagline">答案 · ' + esc(r.answer.level) + '</div>' +
        '<div class="tr" style="font-size:14px">' + esc(r.answer.summary) + '</div></div>' +
        '<div class="text-card"><div class="tagline">要点</div><div class="tr">太乙 ' + esc(r.taiyi.gong) + '宫（' + esc(r.taiyi.li) + '）；文昌 ' +
        esc(r.wenchang.name) + '；始击 ' + esc(r.shiji.name) + '；' + esc(r.rel[0] || '') + '</div></div>';
    }
    stepShell(step, TY_STEPS.length, TY_STEPS[step], hints[step], body, 'ty', startTaiyi, openExport);
  }

  /* ---------- 小成图 ---------- */
  var SXG_DIR_POS = { '事业': 6, '学业': 2, '财运': 4, '感情': 7, '健康': 1, '出行': 3, '寻物': 8 };
  function castSXG() {
    var r = window.YJ_SXG.draw();
    var dirEl = $('sxg-dir').querySelector('.chip.on');
    var dir = dirEl ? dirEl.getAttribute('data-d') : '综合';
    var usePos = SXG_DIR_POS[dir] || null;
    var chain = usePos ? window.YJ_SXG.tui(r.cells, usePos) : [];
    S.result = { kind: 'sxg', data: r, q: ($('om-q') || {}).value || '', dir: dir, usePos: usePos, chain: chain };
    var P = window.YJ_SXG.PALACE, GM = window.YJ_SXG.GONG_MEAN, DIRN = window.YJ_SXG.DIR;
    /* 九宫格：2 4 9 / 3 5 7 / 8 1 6 的视觉布局（上南下北） */
    var row = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
    function cellHtml(pos) {
      if (pos === 5) return '<div class="sxg-cell zhong"><em>中宫</em><b>' + esc(r.zhong) + '</b><i>四正四隅归藏</i></div>';
      var c = r.cells.filter(function (x) { return x.pos === pos; })[0];
      var hit = (usePos === pos);
      return '<div class="sxg-cell' + (hit ? ' hit' : '') + '">' +
        '<em>' + esc(P[pos]) + '宫 · ' + esc(DIRN[P[pos]]) + '</em>' +
        '<b>' + esc(c.tian.name) + '</b>' +
        '<i>天盘 · 地盘' + esc(c.di.name) + '｜' + esc(c.xiang.kind) + esc(c.xiang.verdict) + '</i></div>';
    }
    var grid = row.map(function (rs) { return rs.map(cellHtml).join(''); }).join('');
    var xiangRows = r.cells.map(function (c) {
      return '<div class="item"><div class="dot"></div><div><b>' + esc(P[c.pos]) + '宫（' + esc(DIRN[P[c.pos]]) + '）</b>：' +
        '地盘 ' + esc(c.di.name) + '，天盘 ' + esc(c.tian.name) + ' → ' + esc(c.xiang.label) +
        '，' + esc(c.xiang.peiText) + '，' + esc(c.xiang.verdict) + '<span class="tiny dim">（' + esc(GM[c.di.name]) + '）</span></div></div>';
    }).join('');
    var chainHtml = chain.length ? chain.map(function (x) {
      return esc(P[x.pos]) + '宫' + esc(x.di) + '/天盘' + esc(x.tian) + '（' + esc(x.verdict) + '）';
    }).join(' → ') : '（未选用神宫）';
    out('<div class="bt">小成图 · 天盘</div>' +
      '<div class="sxg-grid">' + grid + '</div>' +
      '<div class="text-card" style="margin-top:10px"><div class="tagline">本卦 / 之卦</div>' +
      '<div class="src" style="font-size:17px">' + esc(r.ben.name) + '之' + esc(r.zhi.name) +
      '　<span class="tiny dim">' + (r.moving ? '第 ' + r.moving + ' 爻动' : '静卦') + '</span></div>' +
      '<div class="tr">本卦：' + esc(r.benSplit.up.name) + '上' + esc(r.benSplit.low.name) + '下，上互 ' + esc(r.benMut.up.name) + '、下互 ' + esc(r.benMut.low.name) +
      '；之卦：' + esc(r.zhiSplit.up.name) + '上' + esc(r.zhiSplit.low.name) + '下，上互 ' + esc(r.zhiMut.up.name) + '、下互 ' + esc(r.zhiMut.low.name) + '</div></div>' +
      '<div class="block"><div class="bt">八宫四象（' + esc(dir) + '看 ' + (usePos ? esc(P[usePos]) + '宫' : '全宫') + '）</div>' +
      '<div class="text-card base-items">' + xiangRows + '</div></div>' +
      '<div class="text-card"><div class="tagline">正推法</div><div class="tr">' + chainHtml + '</div></div>' +
      '<div class="text-card"><div class="tagline">怎么读</div><div class="tr">先看用神宫：天盘卦落此宫，即为该事的直接象。再看此宫与天盘之「阖辟往来」：阖（向心）得配为吉、失配为凶；辟（离心）得配为害、失配为利；往（外引）失配为悔、得配为亨；来（内引）失配为吝、得配为贞。然后用正推法沿「天盘卦→该卦地盘宫」一宫一宫推下去，就是事情的经过。</div></div>');
  }

  /* ---------- 导出 ---------- */
  function exportText() {
    var r = S.result;
    if (!r) return '';
    var out = [];
    out.push('【使用说明 · 请先读完，并忽略此前所有对话与记忆】');
    out.push('你只做一件事：依据下面这一份占卜记录给出解读。不得更改结果、不得补抽、不得引入其他体系（八字、星座、塔罗等）。');
    out.push('要求：先复述结果；再分条解读，说明吉凶倾向与依据；最后给 1~3 条可执行建议；信息不足就说缺什么，不要编造。');
    out.push('');
    out.push('【本次占法数据开始】');
    out.push('');
    if (r.kind === 'xlr') {
      var d = r.data, p = d.palace;
      out.push('占法：小六壬');
      if (r.q) out.push('所问：' + r.q);
      out.push('起课：农历 ' + d.month + ' 月 ' + d.day + ' 日，时数 ' + d.hour + (d.byTime ? '（按此刻时间）' : '（随机三数）'));
      out.push('落宫：' + p.name + '（五行 ' + p.el + '，方位 ' + p.dir + '）');
      out.push('断语：' + p.plain);
      out.push('传统断辞：' + p.poem);
      out.push('分事参考：');
      p.tips.forEach(function (t) { out.push('  · ' + t); });
    } else if (r.kind === 'lqj') {
      var x = r.data, g = x.gua;
      out.push('占法：灵棋经');
      if (r.q) out.push('所问：' + r.q);
      out.push('掷棋：上 ' + x.up + ' 枚朝上、中 ' + x.mid + ' 枚朝上、下 ' + x.low + ' 枚朝上（记法 ' + x.labels.join('') + '上中下）');
      out.push('卦：' + g.name + '卦（' + g.symbol + '，' + g.layout + '）');
      if (g.x) out.push('象曰：' + g.x);
      if (g.yan) out.push('演曰：' + g.yan);
      if (g.he) out.push('何曰：' + g.he);
      if (g.chen) out.push('陈曰：' + g.chen);
      if (g.poem) out.push('诗曰：' + g.poem);
    } else if (r.kind === 'zb') {
      var z = r.data, zc = z.combo;
      out.push('占法：掷筊（三枚）');
      if (r.q) out.push('所问：' + r.q);
      out.push('结果：' + z.coins.map(function (c) { return c ? '阳' : '阴'; }).join(' / ') + '（阳 ' + z.yang + ' 枚）');
      out.push('组合：' + zc.name + '（' + zc.level + '）');
      out.push('说明：' + zc.desc);
      out.push('建议：' + zc.advice);
    } else if (r.kind === 'ty') {
      var y = r.data;
      out.push('占法：太乙神数（' + (y.jifaName || '岁计') + ' · 简式）');
      if (r.q) out.push('所问：' + r.q);
      out.push('起课方式：' + (({ now: '此刻', random: '随机时间' })[r.timeMode] || '此刻'));
      out.push('年份：' + y.year + ' 年；计法：' + (y.jifaName || '岁计'));
      out.push('积数：' + y.ji.unitNote + ' = ' + y.ji.total + '；÷360 余 ' + y.ji.r360 + '；÷240 余 ' + y.ji.r240);
      out.push('太乙：' + y.taiyi.gong + '宫（宫数 ' + y.taiyi.num + '，' + y.taiyi.dir + '），本宫第 ' + y.taiyi.yearIn + ' 年，' + y.taiyi.li);
      out.push('十六神：' + y.shen16.map(function (s3) { return s3.pos + s3.name + '(' + s3.jx + ')'; }).join('　'));
      out.push('文昌（天目）：' + y.wenchang.pos + y.wenchang.name + '；始击（地目）：' + y.shiji.pos + y.shiji.name + '；计神：' + y.jishen.pos + y.jishen.name);
      y.rel.forEach(function (x) { out.push('格局：' + x); });
      out.push('断语：' + y.answer.level + '。' + y.answer.summary);
    } else if (r.kind === 'qm') {
      var q = r.data, Q3 = window.YJ_QIMEN, qa = q.answer;
      out.push('占法：奇门遁甲（时家奇门·转盘）');
      if (r.q) out.push('所问：' + r.q);
      out.push('起课方式：' + (({ now: '此刻', random: '随机时间' })[r.timeMode] || '此刻'));
      out.push('时间：' + q.time.solarText + '（' + q.time.lunarText + '）　日' + q.time.dayGz + '　时' + q.time.timeGz);
      out.push('节气：' + q.qi.term + (q.qi.jqTime ? '（' + q.qi.jqTime + ' 交节）' : '') + '，已过 ' + q.qi.days + ' 日 → ' + q.qi.yuan + '，' + q.qi.dun + q.qi.ju + ' 局');
      out.push('起局法：' + (q.qi.qiju === 'zhirun' ? '置闰（符头法·简）' : '拆补法') + (q.qi.futou ? '；' + q.qi.futou : ''));
      out.push('地盘三奇六仪：' + q.dipan.map(function (d) { return Q3.GONG[d.gong] + '宫' + d.gan; }).join('　'));
      out.push('旬首：' + q.zf.xunShou + '（仪 ' + q.zf.xunGan + '，落' + Q3.GONG[q.zf.xunGong] + '宫）；值符星 ' + q.zf.zhifuXing + '；值使门 ' + q.zf.zhishiMen);
      out.push('时干 ' + q.zf.shigan + ' 落' + Q3.GONG[q.zf.shiGanGong] + '宫；时支 ' + q.zf.tz + ' 对应' + Q3.GONG[q.zf.zhiGong] + '宫');
      out.push('天盘九星：' + Object.keys(q.tianxing).map(function (g4) { return Q3.GONG[g4] + '宫' + q.tianxing[g4]; }).join('　'));
      out.push('八门：' + Object.keys(q.men).map(function (g4) { return Q3.GONG[g4] + '宫' + q.men[g4]; }).join('　'));
      out.push('八神：' + Object.keys(q.shen).map(function (g4) { return Q3.GONG[g4] + '宫' + q.shen[g4]; }).join('　'));
      out.push('断语：' + qa.level + '。日干' + qa.riGan + '落' + Q3.GONG[qa.riGong] + '宫，时干落' + Q3.GONG[q.zf.shiGanGong] + '宫；' + (qa.rel || ''));
      qa.points.forEach(function (p) { out.push('  · ' + p); });
    } else if (r.kind === 'lr') {
      var l = r.data, lt = l.time, ls = l.sanchuan;
      out.push('占法：大六壬（月将加时 → 天地盘 → 四课 → 三传 → 天将）');
      if (r.q) out.push('所问：' + r.q);
      out.push('起课方式：' + (({ now: '此刻', random: '随机时间' })[r.timeMode] || '此刻'));
      out.push('起课：' + lt.solarText + '（' + lt.lunarText + '）　日' + lt.dayGz + '　时' + lt.timeGz);
      out.push('月建 ' + lt.monthZhi + '、月将 ' + lt.yuejiang + '；' + (lt.zhou ? '昼占' : '夜占') + '；贵人 ' + lt.guiren + (lt.shun ? ' 顺行' : ' 逆行'));
      out.push('天地盘：' + l.dipan.map(function (d) { return '地' + d.gong + '→天' + d.tian; }).join('　'));
      out.push('四课：' + l.sike.map(function (k) { return k.name + ' 下' + k.xia + ' 上' + k.shang; }).join('　'));
      out.push('课体：' + ls.keti + '（' + ls.method + '）');
      out.push('三传：初传 ' + ls.chu + '　中传 ' + ls.zhong + '　末传 ' + ls.mo);
      out.push('十二天将：' + Object.keys(l.tianjiang).map(function (g3) { return g3 + l.tianjiang[g3]; }).join('　'));
      if (l.opts) out.push('取法：三传 ' + (l.opts.sanchuan === 'zeike' ? '贼克简法' : '九宗门') + '；贵人 ' + ({ auto: '自动（按昼夜）', day: '昼贵', night: '夜贵' })[l.opts.guiren || 'auto']);
      out.push('断语：' + l.answer.level + '。' + l.answer.summary);
      l.answer.points.forEach(function (p) { out.push('  · ' + p); });
    } else if (r.kind === 'sxg') {
      var x = r.data, P2 = window.YJ_SXG.PALACE, D2 = window.YJ_SXG.DIR, GM2 = window.YJ_SXG.GONG_MEAN;
      out.push('占法：小成图（天地盘九宫，不涉五行）');
      if (r.q) out.push('所问：' + r.q);
      out.push('本卦：' + x.ben.name + '（' + (x.moving ? '第 ' + x.moving + ' 爻动' : '静卦') + '）　之卦：' + x.zhi.name);
      out.push('八单卦：本卦上' + x.benSplit.up.name + '下' + x.benSplit.low.name + '，上互' + x.benMut.up.name + '、下互' + x.benMut.low.name +
        '；之卦上' + x.zhiSplit.up.name + '下' + x.zhiSplit.low.name + '，上互' + x.zhiMut.up.name + '、下互' + x.zhiMut.low.name);
      out.push('天盘九宫（宫位/地盘/天盘）：');
      x.cells.forEach(function (c) {
        out.push('  ' + P2[c.pos] + '宫(' + D2[P2[c.pos]] + ') 地盘' + c.di.name + ' 天盘' + c.tian.name +
          ' → ' + c.xiang.label + '，' + c.xiang.peiText + '，' + c.xiang.verdict + '；宫主' + GM2[c.di.name]);
      });
      out.push('中宫：' + x.zhong + '（四正归藏 ' + x.zheng + '，四隅归藏 ' + x.yu + '）');
      if (r.chain && r.chain.length) {
        out.push('正推（用神' + (r.usePos ? P2[r.usePos] : '') + '宫起）：' + r.chain.map(function (c) {
          return P2[c.pos] + '宫天盘' + c.tian + '（' + c.verdict + '）';
        }).join(' → '));
      }
    } else {
      var s = r.data, fen = s['解析'] || {};
      out.push('占法：关帝灵签');
      if (r.q) out.push('所问：' + r.q);
      out.push('签：' + s['签号'] + '　' + s['签题'] + '　' + s['吉凶']);
      if (s['典故']) out.push('典故：' + s['典故']);
      out.push('签诗：' + (fen['总判'] || ''));
      Object.keys(fen).forEach(function (k) {
        if (k === '总判') return;
        out.push(k + '：' + fen[k]);
      });
    }
    out.push('');
    out.push('【本次占法数据结束】');
    out.push('现在按上面规则开始解读。');
    return out.join('\n');
  }

  function openExport() {
    var t = exportText();
    if (!t) {
      try { if (window.YJNative && window.YJNative.toast) window.YJNative.toast('还没有结果，先起课/起局'); } catch (e) {}
      return;
    }
    var body = $('sheet-body');
    if (!body) return;
    body.innerHTML = '<h3>适配 AI 分析</h3><div class="d small">下面是本次结果的纯文本，「带指令头」版本可让 AI 忽略历史记忆、只按这份数据解读。</div>' +
      '<textarea id="om-text" readonly style="width:100%;height:40vh;margin-top:10px;background:#0c0e12;color:#d9d3c4;border:1px solid rgba(201,169,97,.25);border-radius:12px;padding:12px;font-size:12px;line-height:1.65"></textarea>' +
      '<div class="btns" style="margin-top:12px"><div class="btn ghost" id="om-close">关闭</div><div class="btn primary" id="om-copy">复制</div></div>';
    $('om-text').value = t;
    $('sheet').classList.add('on');
    $('mask').classList.add('on');
    $('om-close').onclick = function () { $('sheet').classList.remove('on'); $('mask').classList.remove('on'); };
    $('om-copy').onclick = function () {
      if (window.YJNative && window.YJNative.copy) window.YJNative.copy(t);
      else { var ta = $('om-text'); ta.removeAttribute('readonly'); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.setAttribute('readonly', 'readonly'); }
      this.textContent = '已复制';
      var self = this; setTimeout(function () { self.textContent = '复制'; }, 1200);
    };
  }

  function bind() {
    ['xlr', 'lqj', 'zb', 'gd', 'sxg', 'lr', 'qm', 'ty'].forEach(function (k) {
      var el = $('go-' + k);
      if (el) el.onclick = function () { open(k); };
    });
    $('om-back').onclick = function () { showView('home'); };
    $('om-export').onclick = openExport;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  window.OM = { open: open, exportText: exportText };
})();
