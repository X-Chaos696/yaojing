/* 爻镜 · 奇门遁甲（时家奇门 · 转盘 · 拆补法定局）分步输出 */
(function (g) {
  'use strict';
  var C = g.YJ_CORE;
  var ZHI = C.ZHI;
  /* 洛书九宫：1坎 2坤 3震 4巽 5中 6乾 7兑 8艮 9离 */
  var GONG = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
  var GONG_DIR = { 1: '正北', 2: '西南', 3: '正东', 4: '东南', 5: '中央', 6: '西北', 7: '正西', 8: '东北', 9: '正南' };
  /* 八门固定宫位（5 中无门） */
  var MEN_FIX = { 1: '休门', 2: '死门', 3: '伤门', 4: '杜门', 6: '开门', 7: '惊门', 8: '生门', 9: '景门' };
  var MEN_ORDER = ['休门', '死门', '伤门', '杜门', '开门', '惊门', '生门', '景门'];
  /* 九星固定宫位（天禽寄 2 宫） */
  var XING_FIX = { 1: '天蓬', 2: '天芮', 3: '天冲', 4: '天辅', 5: '天禽', 6: '天心', 7: '天柱', 8: '天任', 9: '天英' };
  var XING_ORDER = ['天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'];
  var SHEN_ORDER = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
  /* 三奇六仪顺布序 */
  var YIQI = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
  var XUNSHOU = { 甲子: '戊', 甲戌: '己', 甲申: '庚', 甲午: '辛', 甲辰: '壬', 甲寅: '癸' };
  /* 二十四节气 三元局数 [上元, 中元, 下元] */
  var JU = {
    冬至: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6],
    立春: [8, 5, 2], 雨水: [9, 6, 3], 惊蛰: [1, 7, 4],
    春分: [3, 9, 6], 清明: [4, 1, 7], 谷雨: [5, 2, 8],
    立夏: [4, 1, 7], 小满: [5, 2, 8], 芒种: [6, 3, 9],
    夏至: [9, 3, 6], 小暑: [8, 2, 5], 大暑: [7, 1, 4],
    立秋: [2, 5, 8], 处暑: [1, 4, 7], 白露: [9, 3, 6],
    秋分: [7, 1, 4], 寒露: [6, 9, 3], 霜降: [5, 8, 2],
    立冬: [6, 9, 3], 小雪: [5, 8, 2], 大雪: [4, 7, 1]
  };
  var YIN_TERMS = ['夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪'];
  /* 12 支 -> 宫位（时支用来定值使门宫） */
  var ZHI_GONG = { 子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6 };
  var MEN_JIXIONG = { 开门: '吉', 休门: '吉', 生门: '吉', 伤门: '凶', 死门: '凶', 惊门: '凶', 杜门: '平', 景门: '平' };
  var XING_JIXIONG = { 天辅: '吉', 天禽: '吉', 天心: '吉', 天冲: '吉', 天英: '吉', 天蓬: '凶', 天芮: '凶', 天柱: '凶', 天任: '凶' };
  var SHEN_JIXIONG = { 值符: '吉', 太阴: '吉', 六合: '吉', 九天: '吉', 九地: '吉', 螣蛇: '凶', 白虎: '凶', 玄武: '凶' };
  var WX = { '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水', '丁': '火', '丙': '火', '乙': '木' };

  function zi(i) { return ZHI[((i % 12) + 12) % 12]; }
  function step(gong, n) { return ((gong - 1 + n) % 9 + 9) % 9 + 1; }
  function gzIndex(gz) { return C.GAN.indexOf(gz.charAt(0)) * 6 + 0; } // placeholder

  function build(info, opts) {
    opts = opts || {};
    var qiju = opts.qiju === 'zhirun' ? 'zhirun' : 'chaibu';
    /* 1. 节气 · 元 · 阴阳遁 · 局数（拆补法：按距节气交接的日数每 5 日一元） */
    var jq = info.jieqi || { name: '冬至', time: '' };
    var term = JU[jq.name] ? jq.name : '冬至';
    var yin = YIN_TERMS.indexOf(term) >= 0;
    var days = 0;
    try {
      if (jq.time) {
        var t0 = new Date(jq.time.replace(/-/g, '/')).getTime();
        var t1 = new Date(info.solarText.replace(/-/g, '/')).getTime();
        days = Math.max(0, Math.floor((t1 - t0) / 86400000));
      }
    } catch (e) { days = 0; }
    var yuanI = Math.min(2, Math.floor(days / 5));
    var futou = '';
    if (qiju === 'zhirun') {
      /* 置闰（符头法·简式）：三元各有符头，取今日之前最近的一个符头定元
         上元符头：甲子、己卯、甲午、己酉；中元：甲寅、己巳、甲申、己亥；下元：甲辰、己丑、甲戌、己未 */
      var UP = ['甲子', '己卯', '甲午', '己酉'];
      var MID = ['甲寅', '己巳', '甲申', '己亥'];
      var LOW = ['甲辰', '己丑', '甲戌', '己未'];
      var gz = info.dayGz;
      var gi = C.GAN.indexOf(gz.charAt(0)), ziI = ZHI.indexOf(gz.charAt(1));
      for (var back = 0; back < 10; back++) {
        var g2 = (gi - back % 10 + 20) % 10;
        var z2 = (ziI - back + 24) % 12;
        var cand = C.GAN[g2] + ZHI[z2];
        var yy = UP.indexOf(cand) >= 0 ? 0 : (MID.indexOf(cand) >= 0 ? 1 : (LOW.indexOf(cand) >= 0 ? 2 : -1));
        if (yy >= 0) { yuanI = yy; futou = cand + '日（符头）'; break; }
      }
    }
    var yuan = ['上元', '中元', '下元'][yuanI];
    var ju = JU[term][yuanI];
    var dun = yin ? '阴遁' : '阳遁';

    /* 2. 地盘三奇六仪 */
    var dipan = {}; // 宫 -> 干
    var gongOfGan = {}; // 干 -> 宫
    for (var i = 0; i < 9; i++) {
      var gg = yin ? step(ju, -i) : step(ju, i);
      dipan[gg] = YIQI[i];
      gongOfGan[YIQI[i]] = gg;
    }
    var dipanList = [];
    for (var g2 = 1; g2 <= 9; g2++) dipanList.push({ gong: g2, gan: dipan[g2] });

    /* 3. 值符 / 值使 */
    var timeGz = info.timeGz || '甲子';
    var tg = timeGz.charAt(0), tz = timeGz.charAt(1);
    /* 旬首：由时干支推所属旬的甲 */
    var ganI = C.GAN.indexOf(tg), zhiI = ZHI.indexOf(tz);
    var xunStartZhi = ((zhiI - ganI) % 12 + 12) % 12; // 旬首地支索引
    var xunShou = '甲' + ZHI[xunStartZhi];
    var xunGan = XUNSHOU[xunShou] || '戊';
    var xunGong = gongOfGan[xunGan];
    var zhifuXing = XING_FIX[xunGong];
    var qinNote = '';
    if (zhifuXing === '天禽') { zhifuXing = '天芮'; qinNote = '天禽星寄坤二宫，随天芮同宫起用'; }
    var zhishiMen = MEN_FIX[xunGong] || '休门';
    /* 时干落宫（时干为甲时用旬首仪） */
    var shigan = (tg === '甲') ? xunGan : tg;
    var shiGanGong = gongOfGan[shigan] || 1;

    /* 4. 天盘九星：值符星加时干宫，其余按星序顺布 */
    var tianxing = {};
    var startX = XING_ORDER.indexOf(zhifuXing);
    for (var k = 0; k < 9; k++) {
      var xg = step(shiGanGong, k);
      tianxing[xg] = XING_ORDER[(startX + k) % 9];
    }
    /* 5. 八门：值使门加时支宫，其余按门序顺布（中宫无门） */
    var men = {};
    var zhiGong = ZHI_GONG[tz] || 1;
    var startM = MEN_ORDER.indexOf(zhishiMen);
    var placed = 0, kk = 0;
    while (placed < 8 && kk < 24) {
      var mg = step(zhiGong, kk);
      kk++;
      if (mg === 5) continue; // 中宫不布门
      men[mg] = MEN_ORDER[(startM + placed) % 8];
      placed++;
    }
    /* 6. 八神：值符神落值符星所在宫，阳遁顺行、阴遁逆行 */
    var shen = {};
    var shenStart = 0, sc = 0;
    while (shenStart < 8 && sc < 20) {
      var sg = yin ? step(shiGanGong, -sc) : step(shiGanGong, sc);
      sc++;
      if (sg === 5) continue;
      shen[sg] = SHEN_ORDER[shenStart++];
    }

    /* 7. 日干、时干落宫与生克 */
    var rigan = info.dayGan;
    var riGong = gongOfGan[rigan === '甲' ? xunGan : rigan] || 0;
    var riEl = rigan === '甲' ? null : WX[rigan];
    var shiEl = WX[shigan] || null;
    var rel = '', score = 0, pts = [];
    if (riEl && shiEl) {
      if (C.SHENG[riEl] === shiEl) { rel = '日干生时干｜我生事，费力而有出'; score += 0; }
      else if (C.SHENG[shiEl] === riEl) { rel = '时干生日干｜事来助我，吉'; score += 2; }
      else if (C.KE[shiEl] === riEl) { rel = '时干克日干｜事来压我，阻力'; score -= 2; }
      else if (C.KE[riEl] === shiEl) { rel = '日干克时干｜我能制事，可争'; score += 1; }
      else if (riEl === shiEl) { rel = '日时同气｜比和，平顺'; score += 1; }
      else { rel = '日时不相涉'; }
      pts.push('日干 ' + rigan + '（' + riEl + '）落' + GONG[riGong] + '宫；时干 ' + shigan + '（' + shiEl + '）落' + GONG[shiGanGong] + '宫；' + rel);
    }
    /* 时干宫的门/星/神 */
    var menOfShi = men[shiGanGong], xingOfShi = tianxing[shiGanGong], shenOfShi = shen[shiGanGong];
    if (menOfShi) { var mj = MEN_JIXIONG[menOfShi]; score += (mj === '吉' ? 1 : (mj === '凶' ? -1 : 0)); pts.push('时干宫乘' + menOfShi + '（' + mj + '）'); }
    if (xingOfShi) { var xj = XING_JIXIONG[xingOfShi]; score += (xj === '吉' ? 1 : -1); pts.push('时干宫临' + xingOfShi + '（' + xj + '）'); }
    if (shenOfShi) { var sj = SHEN_JIXIONG[shenOfShi]; score += (sj === '吉' ? 1 : -1); pts.push('时干宫得' + shenOfShi + '（' + sj + '）'); }
    /* 伏吟 / 反吟：天盘星与地盘星同位 / 相冲 */
    var fuyin = true, count = 0;
    for (var cg = 1; cg <= 9; cg++) { if (tianxing[cg] !== XING_FIX[cg]) fuyin = false; }
    if (fuyin) { pts.push('天盘星与地盘星同位 → 伏吟，主停滞、原地打转'); score -= 1; }
    var level = score >= 3 ? '偏吉' : (score >= 1 ? '小吉' : (score === 0 ? '平' : (score >= -2 ? '小滞' : '偏阻')));

    return {
      time: { solarText: info.solarText, lunarText: info.lunarText, dayGz: info.dayGz, timeGz: timeGz },
      qi: { term: term, jqTime: jq.time || '', days: days, yuan: yuan, dun: dun, ju: ju, qiju: qiju, futou: futou },
      dipan: dipanList, gong: GONG, dir: GONG_DIR,
      zf: { xunShou: xunShou, xunGan: xunGan, xunGong: xunGong, zhifuXing: zhifuXing, zhishiMen: zhishiMen, shigan: shigan, shiGanGong: shiGanGong, tz: tz, zhiGong: zhiGong, qinNote: qinNote },
      tianxing: tianxing, men: men, shen: shen,
      answer: { level: level, score: score, points: pts, riGong: riGong, riGan: rigan, riEl: riEl, shiEl: shiEl, rel: rel,
        menOfShi: menOfShi, xingOfShi: xingOfShi, shenOfShi: shenOfShi, fuyin: fuyin }
    };
  }

  g.YJ_QIMEN = { build: build, GONG: GONG, GONG_DIR: GONG_DIR, MEN_FIX: MEN_FIX, XING_FIX: XING_FIX };
})(typeof window !== 'undefined' ? window : globalThis);
