/* 爻镜 · 六爻核心常量与基础表
 * 编码约定：binary 字符串自下而上，第 1 位是初爻，1=阳 0=阴
 */
(function (g) {
  'use strict';

  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  var GAN_EL = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  var ZHI_EL = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };

  // 五行生克
  var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
  var KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };    // 我克
  var SHENG_BY = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' }; // 生我
  var KE_BY = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' };    // 克我

  // 八卦：自下而上三位
  var TRIGRAMS = [
    { key: 'qian', cn: '乾', sym: '☰', bin: '111', nat: '天', el: '金' },
    { key: 'dui', cn: '兑', sym: '☱', bin: '110', nat: '泽', el: '金' },
    { key: 'li', cn: '离', sym: '☲', bin: '101', nat: '火', el: '火' },
    { key: 'zhen', cn: '震', sym: '☳', bin: '100', nat: '雷', el: '木' },
    { key: 'xun', cn: '巽', sym: '☴', bin: '011', nat: '风', el: '木' },
    { key: 'kan', cn: '坎', sym: '☵', bin: '010', nat: '水', el: '水' },
    { key: 'gen', cn: '艮', sym: '☶', bin: '001', nat: '山', el: '土' },
    { key: 'kun', cn: '坤', sym: '☷', bin: '000', nat: '地', el: '土' }
  ];
  var TRIG_BY_BIN = {};
  TRIGRAMS.forEach(function (t) { TRIG_BY_BIN[t.bin] = t; });

  // 京房纳甲：内卦（初二三）与外卦（四五六）
  var NAJIA = {
    qian: { inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
    kun: { inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] },
    zhen: { inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
    xun: { inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
    kan: { inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
    li: { inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
    gen: { inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
    dui: { inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] }
  };

  // 八宫顺序与宫名（京房易）
  var PALACES = [
    { key: 'qian', cn: '乾', el: '金', pure: '111111' },
    { key: 'kun', cn: '坤', el: '土', pure: '000000' },
    { key: 'zhen', cn: '震', el: '木', pure: '100100' },
    { key: 'xun', cn: '巽', el: '木', pure: '011011' },
    { key: 'kan', cn: '坎', el: '水', pure: '010010' },
    { key: 'li', cn: '离', el: '火', pure: '101101' },
    { key: 'gen', cn: '艮', el: '土', pure: '001001' },
    { key: 'dui', cn: '兑', el: '金', pure: '110110' }
  ];
  var GEN_NAMES = ['本宫', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂'];
  var SHI_YING = [[6, 3], [1, 4], [2, 5], [3, 6], [4, 1], [5, 2], [4, 1], [3, 6]];

  // 六神（以日干起）
  var LIUSHEN = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];

  // 地支六冲、六合
  var CHONG = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
  var HE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  // 三合局
  var SANHE = [
    { zhis: ['申', '子', '辰'], el: '水' },
    { zhis: ['亥', '卯', '未'], el: '木' },
    { zhis: ['寅', '午', '戌'], el: '火' },
    { zhis: ['巳', '酉', '丑'], el: '金' }
  ];
  // 支序（进退神）
  var ZHI_ORDER = ZHI.slice();

  function trigramOf(bin3) { return TRIG_BY_BIN[bin3] || null; }
  function isYang(ch) { return ch === '1'; }

  // 八卦二进制 -> 宫与世应
  var GUA_INDEX = {}; // binary -> {palace, palKey, palEl, palCn, gen, genIdx, shi, ying}

  function flip(b, i) { // 改第 i 位（0-based，自下而上）
    var a = b.split(''); a[i] = a[i] === '1' ? '0' : '1'; return a.join('');
  }
  function flipMany(b, count) { // 改第 1..count 爻
    var a = b.split('');
    for (var i = 0; i < count; i++) a[i] = a[i] === '1' ? '0' : '1';
    return a.join('');
  }

  PALACES.forEach(function (p) {
    var gens = [];
    gens[0] = p.pure;
    gens[1] = flipMany(p.pure, 1);
    gens[2] = flipMany(p.pure, 2);
    gens[3] = flipMany(p.pure, 3);
    gens[4] = flipMany(p.pure, 4);
    gens[5] = flipMany(p.pure, 5);
    gens[6] = flip(gens[5], 3);            // 游魂：五世卦再变四爻
    gens[7] = flipMany(gens[6], 3);        // 归魂：游魂卦内卦复原（变初二三）
    gens.forEach(function (bin, gi) {
      GUA_INDEX[bin] = {
        palace: p.key, palCn: p.cn, palEl: p.el, gen: GEN_NAMES[gi], genIdx: gi,
        shi: SHI_YING[gi][0], ying: SHI_YING[gi][1]
      };
    });
  });

  // 五行关系：以"我"为基准，判断他爻六亲
  function kinOf(myEl, otherEl) {
    if (myEl === otherEl) return '兄弟';
    if (SHENG_BY[myEl] === otherEl) return '父母'; // 生我
    if (SHENG[myEl] === otherEl) return '子孙';    // 我生
    if (KE_BY[myEl] === otherEl) return '官鬼';    // 克我
    if (KE[myEl] === otherEl) return '妻财';       // 我克
    return '?';
  }

  // 月建旺衰：以月支五行为令
  function seasonState(el, monthEl) {
    if (el === monthEl) return '旺';
    if (SHENG[monthEl] === el) return '相';
    if (SHENG[el] === monthEl) return '休';
    if (KE[el] === monthEl) return '囚';
    if (KE[monthEl] === el) return '死';
    return '';
  }
  var STATE_SCORE = { 旺: 2, 相: 1.4, 休: -0.4, 囚: -1, 死: -1.6 };

  // 六神起点：日干
  function liushenStart(gan) {
    if (gan === '甲' || gan === '乙') return 0; // 青龙
    if (gan === '丙' || gan === '丁') return 1; // 朱雀
    if (gan === '戊') return 2;                 // 勾陈
    if (gan === '己') return 3;                 // 螣蛇
    if (gan === '庚' || gan === '辛') return 4; // 白虎
    return 5;                                    // 壬癸 玄武
  }

  // 卦的六冲 / 六合（由六爻地支互冲互合判定）
  function chongHeOf(branches) {
    var pairs = [[0, 3], [1, 4], [2, 5]];
    var chong = 0, he = 0;
    pairs.forEach(function (p) {
      if (CHONG[branches[p[0]]] === branches[p[1]]) chong++;
      if (HE[branches[p[0]]] === branches[p[1]]) he++;
    });
    if (chong === 3) return '六冲';
    if (he === 3) return '六合';
    if (chong === 2) return '多冲';
    if (he === 2) return '多合';
    return '';
  }

  var API = {
    GAN: GAN, ZHI: ZHI, GAN_EL: GAN_EL, ZHI_EL: ZHI_EL,
    SHENG: SHENG, KE: KE, SHENG_BY: SHENG_BY, KE_BY: KE_BY,
    TRIGRAMS: TRIGRAMS, TRIG_BY_BIN: TRIG_BY_BIN, NAJIA: NAJIA,
    PALACES: PALACES, GEN_NAMES: GEN_NAMES, SHI_YING: SHI_YING,
    LIUSHEN: LIUSHEN, CHONG: CHONG, HE: HE, SANHE: SANHE, ZHI_ORDER: ZHI_ORDER,
    GUA_INDEX: GUA_INDEX,
    trigramOf: trigramOf, kinOf: kinOf, seasonState: seasonState,
    liushenStart: liushenStart, chongHeOf: chongHeOf, STATE_SCORE: STATE_SCORE
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  g.YJ_CORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
