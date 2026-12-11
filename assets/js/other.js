/* 爻镜 · 其他占法引擎（小六壬 / 灵棋经 / 掷筊 / 关帝灵签） */
(function (g) {
  'use strict';
  var D = { lqj: [], guandi: {}, xlr: null, zhibei: null };
  function boot() {
    var o = g.YJ_OTHER || {};
    D.lqj = o.lingqijing || [];
    D.guandi = o.guandi || {};
    var b = o.basic || {};
    D.xlr = b.xiaoliuren || null;
    D.zhibei = b.zhibei || null;
  }
  function rnd(n) { return (window.YJ_RNG ? window.YJ_RNG.int(n) : Math.floor(Math.random() * n)); }
  var CN = ['', '一', '二', '三', '四', '五'];

  /* ---------- 小六壬 ---------- */
  function castXLR(opts) {
    opts = opts || {};
    var seq = D.xlr.seq, pals = D.xlr.palaces, byKey = {};
    pals.forEach(function (p) { byKey[p.key] = p; });
    var m = opts.month, d = opts.day, h = opts.hour; // 1-based
    var i = ((m - 1) % 6 + 6) % 6;                 // 从大安起正月
    i = (i + (d - 1)) % 6;                          // 从月落宫起初一
    i = (i + (h - 1)) % 6;                          // 从日落宫起子时
    var palace = byKey[seq[i]];
    return { palace: palace, month: m, day: d, hour: h, step: i + 1, seq: seq.map(function (k) { return byKey[k].name; }) };
  }

  /* ---------- 灵棋经 ---------- */
  function castLQJ() {
    var up = rnd(5), mid = rnd(5), low = rnd(5); // 0..4 朝上枚数
    var lu = 5 - up, lm = 5 - mid, ll = 5 - low; // 一=4 枚，五=0 枚
    var idx = (lu - 1) * 25 + (lm - 1) * 5 + (ll - 1);
    var gua = D.lqj[idx] || null;
    return { up: up, mid: mid, low: low, labels: [CN[lu], CN[lm], CN[ll]], gua: gua, index: idx + 1 };
  }

  /* ---------- 掷筊 ---------- */
  function castZB() {
    var coins = [rnd(2) ? 1 : 0, rnd(2) ? 1 : 0, rnd(2) ? 1 : 0]; // 1=阳(凸) 0=阴(平)
    var n = coins.reduce(function (a, b) { return a + b; }, 0);
    var key = n === 3 ? '3yang' : (n === 2 ? '2yang1yin' : (n === 1 ? '1yang2yin' : '3yin'));
    var combo = null;
    D.zhibei.combos.forEach(function (c) { if (c.key === key) combo = c; });
    return { coins: coins, yang: n, combo: combo };
  }

  /* ---------- 关帝灵签 ---------- */
  function drawGuandi() {
    var keys = Object.keys(D.guandi);
    var k = keys[rnd(keys.length)];
    return D.guandi[k] || null;
  }

  g.YJ_OTHER_ENGINE = { boot: boot, castXLR: castXLR, castLQJ: castLQJ, castZB: castZB, drawGuandi: drawGuandi };
})(typeof window !== 'undefined' ? window : globalThis);
