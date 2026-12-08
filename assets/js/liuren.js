/* 爻镜 · 大六壬（月将加时 → 天地盘 → 四课 → 三传 → 天将 → 断语），分步输出 */
(function (g) {
  'use strict';
  var C = g.YJ_CORE;
  var ZHI = C.ZHI, GAN = C.GAN, ZHI_EL = C.ZHI_EL, GAN_EL = C.GAN_EL;
  var JIGONG = { 甲: '寅', 乙: '辰', 丙: '巳', 丁: '未', 戊: '巳', 己: '未', 庚: '申', 辛: '戌', 壬: '亥', 癸: '丑' };
  var GUIREN = {
    甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
    乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'],
    壬: ['巳', '卯'], 癸: ['巳', '卯'],
    辛: ['午', '寅']
  };
  var JIANG = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
  var JI_JIANG = ['贵人', '六合', '青龙', '太常', '太阴', '天后'];
  var XIONG_JIANG = ['螣蛇', '朱雀', '勾陈', '天空', '白虎', '玄武'];

  function zi(i) { return ZHI[((i % 12) + 12) % 12]; }
  function idx(z) { return ZHI.indexOf(z); }
  function yuejiangOf(monthZhi) { // 月将 = 六合月建（月建与月将六合：(i+j)%12==1）
    return zi(1 - idx(monthZhi));
  }
  function isZhou(zhi) { return ['卯', '辰', '巳', '午', '未', '申'].indexOf(zhi) >= 0; }
  function sheng(a, b) { return C.SHENG[a] === b; }
  function ke(a, b) { return C.KE[a] === b; }

  function build(info, opts) {
    opts = opts || {};
    var sanchuanMode = opts.sanchuan === 'zeike' ? 'zeike' : 'jiuzong';
    var guirenMode = opts.guiren === 'day' ? 'day' : (opts.guiren === 'night' ? 'night' : 'auto');
    var dayGan = info.dayGan, dayZhi = info.dayZhi, timeZhi = info.timeZhi;
    var monthZhi = info.monthZhi;
    var yj = yuejiangOf(monthZhi);
    var yjI = idx(yj), shI = idx(timeZhi);
    /* 天地盘：地宫支 -> 天盘支 */
    var tian = {};
    ZHI.forEach(function (g2) { tian[g2] = zi(yjI + idx(g2) - shI); });
    var dipan = ZHI.map(function (g2) { return { gong: g2, tian: tian[g2] }; });

    /* 四课 */
    var jg = JIGONG[dayGan];
    var sike = [];
    var k1s = tian[jg];
    sike.push({ name: '一课', xia: jg, shang: k1s, note: '日干' + dayGan + '寄' + jg + '宫' });
    var k2s = tian[k1s];
    sike.push({ name: '二课', xia: k1s, shang: k2s, note: '干上神' + k1s + '之上' });
    var k3s = tian[dayZhi];
    sike.push({ name: '三课', xia: dayZhi, shang: k3s, note: '日支' + dayZhi + '宫之上' });
    var k4s = tian[k3s];
    sike.push({ name: '四课', xia: k3s, shang: k4s, note: '支上神' + k3s + '之上' });

    /* 三传：九宗门（伏吟/反吟 → 贼克 → 比用 → 涉害 → 遥克 → 昴星） */
    var keti = '', method = '', chu = null;
    var fuyin = (yj === timeZhi);
    var fanyin = (zi(yjI + 6) === timeZhi);
    var kes = [], zes = [];
    sike.forEach(function (k) {
      var upEl = ZHI_EL[k.shang], lowEl = ZHI_EL[k.xia];
      if (ke(upEl, lowEl)) kes.push(k);
      if (ke(lowEl, upEl)) zes.push(k);
    });
    if (sanchuanMode === 'zeike') {
      /* 简法：只取「贼」（下贼上）优先，其次「克」（上克下），不判比用涉害遥克昴星 */
      if (zes.length) { keti = '重审'; method = '简法：只取「下贼上」，不判比用涉害；取其一'; chu = zes[0].shang; }
      else if (kes.length) { keti = '元首'; method = '简法：只取「上克下」，不判比用涉害；取其一'; chu = kes[0].shang; }
      else { keti = '昴星'; method = '简法：四课无克，直接取酉宫上神'; chu = tian['酉']; }
    } else if (fuyin) { keti = '伏吟'; method = '月将与时辰相同，天地盘重合，取日干寄宫上神为初传'; chu = tian[jg]; }
    else if (fanyin) { keti = '反吟'; method = '月将与时辰相冲，天地盘全冲，取日支上神为初传'; chu = tian[dayZhi]; }
    else if (zes.length) {
      var pick = zes;
      keti = '重审'; method = '四课中有「下贼上」（下神克上神），取之为初传';
      if (pick.length > 1) {
        var ganYang = ['甲', '丙', '戊', '庚', '壬'].indexOf(dayGan) >= 0;
        var bi = pick.filter(function (k) { return (idx(k.shang) % 2 === 0) === ganYang; });
        if (bi.length) { pick = bi; keti = '知一'; method = '多个下贼上，取与日干阴阳相比者（比用）'; }
        else { keti = '涉害'; method = '多个下贼上且无相比者，取涉害深者（简化取其一）'; }
      }
      chu = pick[0].shang;
    } else if (kes.length) {
      keti = '元首'; method = '四课中有「上克下」，取之为初传';
      var pick2 = kes;
      if (pick2.length > 1) {
        var ganYang2 = ['甲', '丙', '戊', '庚', '壬'].indexOf(dayGan) >= 0;
        var bi2 = pick2.filter(function (k) { return (idx(k.shang) % 2 === 0) === ganYang2; });
        if (bi2.length) { pick2 = bi2; keti = '知一'; }
        else { keti = '涉害'; method = '多个上克下且无相比者，取涉害深者（简化取其一）'; }
      }
      chu = pick2[0].shang;
    } else {
      /* 遥克：四课上神与日干相克 */
      var ganEl = GAN_EL[dayGan];
      var yao = sike.filter(function (k) { return ke(ZHI_EL[k.shang], ganEl) || ke(ganEl, ZHI_EL[k.shang]); });
      if (yao.length) { keti = '遥克'; method = '四课无上下克，取与日干遥相克者（遥克）'; chu = yao[0].shang; }
      else { keti = '昴星'; method = '四课无克又无遥克，取酉宫上神为初传（昴星）'; chu = tian['酉']; }
    }
    var zhong = tian[chu];
    var mo = tian[zhong];

    /* 十二天将：昼贵/夜贵，顺逆布 */
    var zhou = guirenMode === 'day' ? true : (guirenMode === 'night' ? false : isZhou(timeZhi));
    var gr = GUIREN[dayGan][zhou ? 0 : 1];
    var grI = idx(gr);
    var shun = [11, 0, 1, 2, 3, 4].indexOf(grI) >= 0; // 贵人临亥子丑寅卯辰顺行
    var tianjiang = {};
    for (var i = 0; i < 12; i++) {
      var g2 = zi(grI + (shun ? i : -i));
      tianjiang[g2] = JIANG[i];
    }

    /* 断语 */
    var sanEl = [ZHI_EL[chu], ZHI_EL[zhong], ZHI_EL[mo]];
    var ganEl2 = GAN_EL[dayGan];
    var score = 0, pts = [];
    sanEl.forEach(function (el, i) {
      var nm = ['初传', '中传', '末传'][i];
      if (sheng(el, ganEl2)) { score += 1; pts.push(nm + '（' + el + '）生日干，助力在前'); }
      else if (el === ganEl2) { pts.push(nm + '（' + el + '）与日干比和，平顺'); }
      else if (ke(el, ganEl2)) { score -= 1; pts.push(nm + '（' + el + '）克日干，阻力与压力'); }
      else if (sheng(ganEl2, el)) { score -= 0.5; pts.push(nm + '（' + el + '）泄日干之气，劳力耗神'); }
      else if (ke(ganEl2, el)) { score += 0.5; pts.push(nm + '（' + el + '）受日干所克，可制可争'); }
    });
    var jiangOfChu = tianjiang[chu] || '';
    if (JI_JIANG.indexOf(jiangOfChu) >= 0) { score += 1; pts.push('初传乘' + jiangOfChu + '，吉将，事情开头有人助'); }
    else if (XIONG_JIANG.indexOf(jiangOfChu) >= 0) { score -= 1; pts.push('初传乘' + jiangOfChu + '，凶将，开头多波折'); }
    var level = score >= 1.5 ? '偏吉' : (score > 0 ? '小吉' : (score === 0 ? '平' : (score > -1.5 ? '小滞' : '偏阻')));
    var summary = '课体「' + keti + '」：初传' + chu + '、中传' + zhong + '、末传' + mo + '。' +
      (level === '偏吉' ? '三传多生助日干，事情有外力相助，宜主动推进。'
        : level === '小吉' ? '三传总体助多阻少，可以推进，但要留意末传收尾。'
          : level === '平' ? '三传生克相当，成与不成一半一半，关键看中间环节。'
            : level === '小滞' ? '三传耗克偏多，事情会拖、会耗神，宜缓不宜急。'
              : '三传多克日干，阻力明显，宜守、宜改期，不宜硬推。');
    return {
      time: {
        solarText: info.solarText, lunarText: info.lunarText, dayGz: info.dayGz, timeGz: info.timeGz,
        dayGan: dayGan, dayZhi: dayZhi, timeZhi: timeZhi, monthZhi: monthZhi,
        yuejiang: yj, jieqi: info.jieqi ? info.jieqi.name : '', zhou: zhou, guiren: gr, shun: shun
      },
      dipan: dipan, sike: sike,
      sanchuan: { chu: chu, zhong: zhong, mo: mo, keti: keti, method: method },
      tianjiang: tianjiang,
      opts: { sanchuan: sanchuanMode, guiren: guirenMode },
      answer: { level: level, score: score, summary: summary, points: pts, jiangOfChu: jiangOfChu }
    };
  }

  g.YJ_LIUREN = { build: build, yuejiangOf: yuejiangOf, JIANG: JIANG };
})(typeof window !== 'undefined' ? window : globalThis);
