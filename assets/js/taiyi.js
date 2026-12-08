/* 爻镜 · 太乙神数（岁计简式：积年 → 太乙行宫 → 十六神 → 文昌/始击/计神 → 掩迫关格 → 断语）
   规则依据《太乙金镜式经》《太乙庙算》岁计一路；本版把十六神与格局做「简式」呈现，步骤里写明取法与简化点。 */
(function (g) {
  'use strict';
  /* 太乙行宫序（不入中五）：乾1 离2 艮3 震4 兑6 坤7 坎8 巽9，每宫三年 */
  var GONG_SEQ = ['乾', '离', '艮', '震', '兑', '坤', '坎', '巽'];
  var GONG_NUM = { 乾: 1, 离: 2, 艮: 3, 震: 4, 兑: 6, 坤: 7, 坎: 8, 巽: 9 };
  var GONG_DIR = { 乾: '西北', 离: '正南', 艮: '东北', 震: '正东', 兑: '正西', 坤: '西南', 坎: '正北', 巽: '东南' };
  /* 十六神（顺时针，自子起） */
  var SHEN16 = [
    { pos: '子', name: '地主', gong: '坎', jx: '平' },
    { pos: '丑', name: '阳德', gong: '艮', jx: '吉' },
    { pos: '艮', name: '和德', gong: '艮', jx: '吉' },
    { pos: '寅', name: '吕申', gong: '艮', jx: '平' },
    { pos: '卯', name: '高丛', gong: '震', jx: '平' },
    { pos: '辰', name: '太阳', gong: '巽', jx: '吉' },
    { pos: '巽', name: '大炅', gong: '巽', jx: '吉' },
    { pos: '巳', name: '太炅', gong: '巽', jx: '平' },
    { pos: '午', name: '大威', gong: '离', jx: '凶' },
    { pos: '未', name: '天道', gong: '坤', jx: '吉' },
    { pos: '坤', name: '大武', gong: '坤', jx: '凶' },
    { pos: '申', name: '武德', gong: '坤', jx: '平' },
    { pos: '酉', name: '太蔟', gong: '兑', jx: '平' },
    { pos: '戌', name: '阴主', gong: '乾', jx: '凶' },
    { pos: '乾', name: '阴德', gong: '乾', jx: '吉' },
    { pos: '亥', name: '大义', gong: '乾', jx: '平' }
  ];
  var POS_IDX = {};
  SHEN16.forEach(function (s, i) { POS_IDX[s.pos] = i; });

  var JIFA_NAME = { year: '岁计（年）', month: '月计', day: '日计', hour: '时计' };
  function build(info, opts) {
    opts = opts || {};
    var jifa = ['year', 'month', 'day', 'hour'].indexOf(opts.jifa) >= 0 ? opts.jifa : 'year';
    var y = info.y || new Date().getFullYear();
    var mo = info.m || 1, da = info.d || 1;
    var hz = info.timeZhi || '子';
    var hzi = (g.YJ_CORE && g.YJ_CORE.ZHI) ? Math.max(0, g.YJ_CORE.ZHI.indexOf(hz)) : 0;
    /* 积数（简式）：以「上古上元甲子」为元，岁计＝10153917＋年；月/日/时计按同一基准逐级换算，
       单位不同、行宫序相同（这一点在步骤提示里说明） */
    var BASE = 10153917;
    var JI, unitNote;
    if (jifa === 'year') { JI = BASE + y; unitNote = '积年 ＝ 10153917 ＋ ' + y; }
    else if (jifa === 'month') { JI = (BASE + y) * 12 + (mo - 1); unitNote = '积月 ＝ (10153917 ＋ ' + y + ') × 12 ＋ ' + (mo - 1); }
    else if (jifa === 'day') { JI = ((BASE + y) * 12 + (mo - 1)) * 30 + (da - 1); unitNote = '积日 ＝ 积月 × 30 ＋ ' + (da - 1) + '（每月按 30 日简算）'; }
    else { JI = (((BASE + y) * 12 + (mo - 1)) * 30 + (da - 1)) * 12 + hzi; unitNote = '积时 ＝ 积日 × 12 ＋ 时辰序'; }
    var r360 = JI % 360;
    var r240 = r360 % 240;
    /* 2. 太乙行宫：八宫各三年 */
    var n240 = (r240 === 0) ? 240 : r240;          // 整除时取满 240
    var gongIdx = Math.floor((n240 - 1) / 3) % 8;   // 第 1 年即本宫第一年
    var yearIn = (n240 - 1) % 3;                    // 0理天 1理地 2理人
    var taiyiGong = GONG_SEQ[gongIdx];
    var liName = ['理天', '理地', '理人'][yearIn];
    /* 3. 文昌：余数顺行十六神，遇乾（阴德）、坤（大武）各数两次 */
    var step = r360 % 18; // 十六神 + 乾坤各重 = 18 步循环
    if (step === 0) step = 18;
    var wcIdx = 0, count = 0;
    for (var i = 0; i < 64 && count < step; i++) {
      var idx = i % 16;
      var s = SHEN16[idx];
      var weight = (s.pos === '乾' || s.pos === '坤') ? 2 : 1;
      count += weight;
      wcIdx = idx;
    }
    var wenchang = SHEN16[wcIdx];
    /* 4. 计神（岁计起寅）与始击：计神移至和德（艮），文昌同移 */
    var jiIdx = POS_IDX['寅'];
    var heDe = POS_IDX['艮'];
    var shift = ((heDe - jiIdx) % 16 + 16) % 16;
    var sjiIdx = (wcIdx + shift) % 16;
    var shiji = SHEN16[sjiIdx];
    /* 5. 掩迫关格 简判 */
    var rel = [];
    if (shiji.gong === taiyiGong) rel.push('始击与太乙同宫 → 「掩」，主事有被袭、计划被截断之象');
    /* 以宫位比较前后 */
    var toGongNum = function (name) { return GONG_NUM[name] || 0; };
    if (rel.length === 0) {
      var d = (toGongNum(shiji.gong) - toGongNum(taiyiGong) + 9) % 9;
      if (d === 1) rel.push('始击在太乙前一宫 → 「前击」，外势逼人之象');
      else if (d === 8) rel.push('始击在太乙后一宫 → 「后击」，内里有牵制');
      else rel.push('始击与太乙不同宫、不相击，格局平稳');
    }
    if (wenchang.jx === '凶' || shiji.jx === '凶') rel.push('文昌或始击临凶神位，事多反复');
    /* 6. 断语 */
    var good = 0;
    if (['吉'].indexOf(wenchang.jx) >= 0) good++;
    if (['吉'].indexOf(shiji.jx) >= 0) good++;
    if (rel.some(function (x) { return x.indexOf('平稳') >= 0; })) good++;
    if (rel.some(function (x) { return x.indexOf('掩') >= 0; })) good -= 2;
    var level = good >= 2 ? '偏吉' : (good === 1 ? '平' : (good === 0 ? '小滞' : '偏阻'));
    var summary = '太乙落' + taiyiGong + '宫（' + liName + '），文昌在' + wenchang.pos + '「' + wenchang.name + '」，始击在' + shiji.pos + '「' + shiji.name + '」。' +
      (level === '偏吉' ? '主客神位多吉，格局顺，可进。' : level === '平' ? '吉凶参半，看具体事类取用。' : level === '小滞' ? '格局偏滞，宜守、宜缓。' : '多有掩迫之象，宜止不宜进。');
    return {
      year: y, jifa: jifa, jifaName: JIFA_NAME[jifa],
      ji: { total: JI, r360: r360, r240: r240, unitNote: unitNote },
      taiyi: { gong: taiyiGong, num: GONG_NUM[taiyiGong], yearIn: yearIn + 1, li: liName, dir: GONG_DIR[taiyiGong] },
      shen16: SHEN16, wenchang: wenchang, shiji: shiji, jishen: SHEN16[jiIdx],
      shifts: { jiToHeDe: shift, fromWc: wcIdx },
      rel: rel,
      answer: { level: level, summary: summary, good: good }
    };
  }

  g.YJ_TAIYI = { build: build, SHEN16: SHEN16, GONG_SEQ: GONG_SEQ };
})(typeof window !== 'undefined' ? window : globalThis);
