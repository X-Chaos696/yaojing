/* 爻镜 · 排盘与断卦分析引擎 */
(function (g) {
  'use strict';
  var C = g.YJ_CORE;
  var DB = null; // {binary: hexagram}
  var LIST = [];

  function setDb(data) {
    DB = {}; LIST = [];
    data.hexagrams.forEach(function (h) { DB[h.binary] = h; LIST.push(h); });
  }
  function guaByBin(bin) { return DB[bin] || null; }
  function guaByName(name) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].name === name) return LIST[i];
    return null;
  }

  // 由二进制取宫内信息
  function palaceInfo(bin) {
    var info = C.GUA_INDEX[bin];
    if (!info) return null;
    return { key: info.palace, cn: info.palCn, el: info.palEl, gen: info.gen, genIdx: info.genIdx, shi: info.shi, ying: info.ying };
  }

  function najiaLine(bin, pos) { // pos: 0..5 自下而上
    var lower = C.TRIG_BY_BIN[bin.substring(0, 3)];
    var upper = C.TRIG_BY_BIN[bin.substring(3, 6)];
    var t = pos < 3 ? C.NAJIA[lower.key].inner[pos] : C.NAJIA[upper.key].outer[pos - 3];
    return { gz: t, gan: t.charAt(0), zhi: t.charAt(1), el: C.ZHI_EL[t.charAt(1)] };
  }

  // 单卦六爻的基础信息（不含六神）
  function rawLines(bin, palaceEl) {
    var out = [];
    for (var i = 0; i < 6; i++) {
      var n = najiaLine(bin, i);
      out.push({
        pos: i + 1, yang: bin.charAt(i) === '1', gz: n.gz, gan: n.gan, zhi: n.zhi, el: n.el,
        kin: C.kinOf(palaceEl, n.el)
      });
    }
    return out;
  }

  function missingKins(lines) {
    var all = ['父母', '兄弟', '子孙', '妻财', '官鬼'];
    var have = {};
    lines.forEach(function (l) { have[l.kin] = true; });
    return all.filter(function (k) { return !have[k]; });
  }

  // 伏神：本宫八纯卦中找缺失六亲
  function fuShen(bin, palaceKey, palaceEl) {
    var lines = rawLines(bin, palaceEl);
    var missing = missingKins(lines);
    if (!missing.length) return [];
    var pure = null;
    for (var i = 0; i < C.PALACES.length; i++) if (C.PALACES[i].key === palaceKey) pure = C.PALACES[i];
    if (!pure) return [];
    var pureLines = rawLines(pure.pure, palaceEl);
    var out = [];
    missing.forEach(function (k) {
      for (var i = 0; i < 6; i++) {
        if (pureLines[i].kin === k) {
          out.push({ pos: i + 1, kin: k, gz: pureLines[i].gz, zhi: pureLines[i].zhi, el: pureLines[i].el, feiKin: lines[i].kin });
          break;
        }
      }
    });
    return out;
  }

  function strength(line, sd) {
    var monthEl = sd.monthEl, dayZhi = sd.dayZhi, dayEl = sd.dayEl, monthZhi = sd.monthZhi;
    var state = C.seasonState(line.el, monthEl);
    var score = C.STATE_SCORE[state];
    var marks = [];
    var dayRel = '';
    if (dayEl === line.el) { score += 1.2; dayRel = '日建扶'; marks.push('日建'); }
    else if (C.SHENG[dayEl] === line.el) { score += 0.9; dayRel = '日辰生'; marks.push('日生'); }
    else if (C.SHENG[line.el] === dayEl) { score -= 0.3; dayRel = '泄于日'; }
    else if (C.KE[dayEl] === line.el) { score -= 1.0; dayRel = '日辰克'; marks.push('日克'); }
    else if (C.KE[line.el] === dayEl) { score -= 0.5; dayRel = '耗于日'; }

    if (C.CHONG[dayZhi] === line.zhi) {
      if (state === '旺' || state === '相') { marks.push('暗动'); score += 0.3; }
      else { marks.push('日破'); score -= 1.3; }
    }
    if (C.CHONG[monthZhi] === line.zhi) { marks.push('月破'); score -= 1.5; }
    if (C.HE[dayZhi] === line.zhi) { marks.push('日合'); score += 0.3; }
    if (sd.xunKong && sd.xunKong.indexOf(line.zhi) >= 0) { marks.push('旬空'); score -= 0.6; }
    if (line.moving) { score += 0.2; marks.push('动'); }

    var label;
    if (score >= 2.4) label = '极旺';
    else if (score >= 1.2) label = '偏旺';
    else if (score > -0.2) label = '中和';
    else if (score > -1.2) label = '偏弱';
    else label = '极弱';
    return { state: state, dayRel: dayRel, score: Math.round(score * 10) / 10, label: label, marks: marks };
  }

  function bianLineInfo(bin, pos, palaceEl) {
    var n = najiaLine(bin, pos);
    return { gz: n.gz, zhi: n.zhi, el: n.el, kin: C.kinOf(palaceEl, n.el) };
  }

  function jinTui(benZhi, bianZhi) {
    var i1 = C.ZHI.indexOf(benZhi), i2 = C.ZHI.indexOf(bianZhi);
    if (i1 < 0 || i2 < 0) return '';
    var d = (i2 - i1 + 12) % 12;
    if (d === 1) return '化进神';
    if (d === 11) return '化退神';
    return '';
  }

  // ---------- 神煞 ----------
  var GROUP_SHEN = {
    驿马: { '申子辰': '寅', '寅午戌': '申', '亥卯未': '巳', '巳酉丑': '亥' },
    桃花: { '申子辰': '酉', '寅午戌': '卯', '亥卯未': '子', '巳酉丑': '午' },
    劫煞: { '申子辰': '巳', '寅午戌': '亥', '亥卯未': '申', '巳酉丑': '寅' },
    华盖: { '申子辰': '辰', '寅午戌': '戌', '亥卯未': '未', '巳酉丑': '丑' }
  };
  var LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
  var REN = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };
  var GUIREN = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '巳卯', 癸: '巳卯', 辛: '午寅' };
  var TAIJI = { 甲: '子午', 乙: '子午', 丙: '卯酉', 丁: '卯酉', 戊: '辰戌丑未', 己: '辰戌丑未', 庚: '寅亥', 辛: '寅亥', 壬: '巳申', 癸: '巳申' };

  function groupKey(zhi) {
    var g = { 申: '申子辰', 子: '申子辰', 辰: '申子辰', 寅: '寅午戌', 午: '寅午戌', 戌: '寅午戌',
      亥: '亥卯未', 卯: '亥卯未', 未: '亥卯未', 巳: '巳酉丑', 酉: '巳酉丑', 丑: '巳酉丑' };
    return g[zhi] || '';
  }

  function shenSha(sd) {
    var g = groupKey(sd.dayZhi);
    var out = [];
    ['驿马', '桃花', '劫煞', '华盖'].forEach(function (k) { if (GROUP_SHEN[k][g]) out.push({ name: k, zhi: GROUP_SHEN[k][g] }); });
    out.push({ name: '禄神', zhi: LU[sd.dayGan] || '' });
    out.push({ name: '羊刃', zhi: REN[sd.dayGan] || '' });
    out.push({ name: '贵人', zhi: GUIREN[sd.dayGan] || '' });
    out.push({ name: '太极', zhi: TAIJI[sd.dayGan] || '' });
    out.push({ name: '空亡', zhi: sd.xunKong || '' });
    return out.filter(function (x) { return x.zhi; });
  }

  // 卦身：阳世从子顺数，阴世从午顺数，数至世爻
  function guaShen(shiPos, shiYang) {
    var start = shiYang ? 0 : 6;
    return C.ZHI[(start + (shiPos - 1)) % 12];
  }

  // ---------- 梅花体用 ----------
  function tiYongVerdict(tiEl, otherEl) {
    if (!tiEl || !otherEl) return { label: '', tone: '' };
    if (otherEl === tiEl) return { label: '吉', tone: 'good', why: '体用比和' };
    if (C.SHENG[otherEl] === tiEl) return { label: '吉', tone: 'good', why: '用生体' };
    if (C.KE[tiEl] === otherEl) return { label: '平', tone: '', why: '体克用' };
    if (C.SHENG[tiEl] === otherEl) return { label: '耗', tone: 'warn', why: '体生用' };
    if (C.KE[otherEl] === tiEl) return { label: '凶', tone: 'bad', why: '用克体' };
    return { label: '', tone: '' };
  }

  function tiYong(r) {
    var bin = r.ben.bin;
    var lower = C.TRIG_BY_BIN[bin.substring(0, 3)];
    var upper = C.TRIG_BY_BIN[bin.substring(3, 6)];
    var mv = r.movings;
    var ti, yong;
    if (!mv.length) { ti = upper; yong = lower; }
    else if (mv.some(function (i) { return i < 3; })) { ti = upper; yong = lower; }
    else { ti = lower; yong = upper; }

    var items = [];
    var v1 = tiYongVerdict(ti.el, yong.el);
    items.push({ name: '体卦', gua: ti.cn, el: ti.el, label: '—', tone: '', why: '自身' });
    items.push({ name: '用卦', gua: yong.cn, el: yong.el, label: v1.label, tone: v1.tone, why: v1.why });

    // 互卦
    var huBin = r.huInfo.bin;
    var huLower = C.TRIG_BY_BIN[huBin.substring(0, 3)];
    var huUpper = C.TRIG_BY_BIN[huBin.substring(3, 6)];
    var vH1 = tiYongVerdict(ti.el, huUpper.el), vH2 = tiYongVerdict(ti.el, huLower.el);
    items.push({ name: '互卦上', gua: huUpper.cn, el: huUpper.el, label: vH1.label, tone: vH1.tone, why: vH1.why });
    items.push({ name: '互卦下', gua: huLower.cn, el: huLower.el, label: vH2.label, tone: vH2.tone, why: vH2.why });

    // 变卦：取与用卦同位的卦（无动爻时变卦同本卦）
    {
      var bBin = r.bian ? r.bian.bin : bin;
      var bLower = C.TRIG_BY_BIN[bBin.substring(0, 3)];
      var bUpper = C.TRIG_BY_BIN[bBin.substring(3, 6)];
      var bianGua = (yong === lower) ? bLower : bUpper;
      var vB = tiYongVerdict(ti.el, bianGua.el);
      items.push({ name: '变卦', gua: bianGua.cn, el: bianGua.el, label: vB.label, tone: vB.tone, why: vB.why });
    }
    return { ti: ti, yong: yong, items: items, hasMoving: !!mv.length };
  }

  // 主入口
  function paipan(opts) {
    var cast = opts.lines;              // [{yang, moving} x6]
    var useGod = opts.useGod || '';
    var question = opts.question || '';
    var sd = opts.date;                 // YJ_DATE.info 结果
    var bin = cast.map(function (l) { return l.yang ? '1' : '0'; }).join('');
    var movings = [];
    cast.forEach(function (l, i) { if (l.moving) movings.push(i); });
    var bin2 = cast.map(function (l) { return (l.moving ? !l.yang : l.yang) ? '1' : '0'; }).join('');

    var pInfo = palaceInfo(bin);
    var gua = guaByBin(bin);
    var gua2 = guaByBin(bin2);
    var pInfo2 = palaceInfo(bin2);

    // 互卦、错卦、综卦
    var huBin = bin.substring(1, 4) + bin.substring(2, 5);
    var cuoBin = bin.split('').map(function (c) { return c === '1' ? '0' : '1'; }).join('');
    var zongBin = bin.split('').reverse().join('');

    var lines = rawLines(bin, pInfo.el);
    var lsStart = C.liushenStart(sd.dayGan);
    var xunKongList = (sd.xunKong || '').split('');

    var fu = fuShen(bin, pInfo.key, pInfo.el);
    var fuByPos = {};
    fu.forEach(function (f) { fuByPos[f.pos] = f; });

    for (var i = 0; i < 6; i++) {
      var L = lines[i];
      L.shi = pInfo.shi === i + 1;
      L.ying = pInfo.ying === i + 1;
      L.liushen = C.LIUSHEN[(lsStart + i) % 6];
      L.moving = cast[i].moving;
      L.kong = xunKongList.indexOf(L.zhi) >= 0;
      L.fu = fuByPos[i + 1] || null;
      if (cast[i].moving) {
        L.bian = bianLineInfo(bin2, i, pInfo.el);
        L.bian.jt = jinTui(L.zhi, L.bian.zhi);
        if (C.CHONG[L.bian.zhi] === L.zhi) L.bian.mark = '化回头冲';
        if (C.HE[L.bian.zhi] === L.zhi) L.bian.mark = '化回头合';
        L.bian.kong = xunKongList.indexOf(L.bian.zhi) >= 0;
        if (L.bian.kong) L.bian.mark = (L.bian.mark ? L.bian.mark + '·' : '') + '化空';
      }
      L.st = strength(L, sd);
    }

    // 卦体标记
    var branches = lines.map(function (l) { return l.zhi; });
    var guaInfo = {
      bin: bin, name: gua ? gua.name : bin, palace: pInfo.cn, palaceEl: pInfo.el, gen: pInfo.gen,
      shi: pInfo.shi, ying: pInfo.ying, chonghe: C.chongHeOf(branches),
      upper: C.TRIG_BY_BIN[bin.substring(3, 6)], lower: C.TRIG_BY_BIN[bin.substring(0, 3)],
      raw: gua
    };
    var guaInfo2 = null;
    if (movings.length) {
      var branches2 = [];
      for (var j = 0; j < 6; j++) branches2.push(najiaLine(bin2, j).zhi);
      guaInfo2 = {
        bin: bin2, name: gua2 ? gua2.name : bin2, palace: pInfo2.cn, palaceEl: pInfo2.el, gen: pInfo2.gen,
        shi: pInfo2.shi, ying: pInfo2.ying, chonghe: C.chongHeOf(branches2),
        upper: C.TRIG_BY_BIN[bin2.substring(3, 6)], lower: C.TRIG_BY_BIN[bin2.substring(0, 3)],
        raw: gua2
      };
    }

    // 用神
    var yong = resolveYong(lines, useGod, fu);

    // 变卦整体六亲（供变爻参考已按本卦宫）
    var res = {
      cast: cast, movings: movings,
      sizhu: sd,
      ben: guaInfo, bian: guaInfo2,
      hu: guaByBin(huBin), cuo: guaByBin(cuoBin), zong: guaByBin(zongBin),
      huInfo: { bin: huBin, name: (guaByBin(huBin) || {}).name || '' },
      cuoInfo: { bin: cuoBin, name: (guaByBin(cuoBin) || {}).name || '' },
      zongInfo: { bin: zongBin, name: (guaByBin(zongBin) || {}).name || '' },
      lines: lines, fu: fu, yong: yong,
      useGod: useGod, question: question,
      shensha: shenSha(sd),
      guaShen: guaShen(pInfo.shi, bin.charAt(pInfo.shi - 1) === '1')
    };
    res.tiyong = tiYong(res);
    res.analysis = analyze(res);
    return res;
  }

  var KIN_LIST = ['父母', '兄弟', '子孙', '妻财', '官鬼'];
  function resolveYong(lines, useGod, fu) {
    if (!useGod) return null;
    if (useGod === '世' || useGod === '应') {
      var pos = 0;
      lines.forEach(function (l) { if ((useGod === '世' && l.shi) || (useGod === '应' && l.ying)) pos = l.pos; });
      var L = lines[pos - 1];
      return { kind: useGod, pos: pos, kin: L.kin, hidden: false, line: L };
    }
    if (KIN_LIST.indexOf(useGod) < 0) return null;
    var hits = lines.filter(function (l) { return l.kin === useGod; });
    var hitHidden = fu.filter(function (f) { return f.kin === useGod; });
    var pick = null;
    // 多现取用：先取动者，再取旺者
    if (hits.length) {
      var moving = hits.filter(function (l) { return l.moving; });
      var pool = moving.length ? moving : hits;
      pick = pool.slice().sort(function (a, b) { return b.st.score - a.st.score; })[0];
      return { kind: '六亲', name: useGod, pos: pick.pos, kin: useGod, hidden: false, line: pick, all: hits };
    }
    if (hitHidden.length) {
      var f = hitHidden[0];
      return { kind: '六亲', name: useGod, pos: f.pos, kin: useGod, hidden: true, fu: f, all: [] };
    }
    return { kind: '六亲', name: useGod, pos: 0, kin: useGod, hidden: false, absent: true, all: [] };
  }

  function kinMeaning(kin) {
    var m = {
      父母: '父母、长辈、文书、房产、车、消息、证件、契约',
      兄弟: '兄弟、同辈、朋友、竞争者、分夺钱财者',
      子孙: '子女、属下、晚辈、医药、僧道、福神、解忧之物',
      妻财: '钱财、货物、妻子、员工、收入',
      官鬼: '官职、工作、官司、疾病、盗贼、丈夫、压力'
    };
    return m[kin] || '';
  }

  function analyze(r) {
    var out = [];
    var sd = r.sizhu;
    var ben = r.ben;
    var L = r.lines;
    var yong = r.yong;

    // 1 时空
    var s1 = [];
    s1.push({ text: '四柱：' + sd.yearGz + '年 ' + sd.monthGz + '月 ' + sd.dayGz + '日 ' + sd.timeGz + '时（' + sd.lunarText + '）', tone: '' });
    s1.push({ text: '月建 ' + sd.monthZhi + sd.monthEl + '，日辰 ' + sd.dayZhi + sd.dayEl + '，旬空 ' + (sd.xunKong || '无'), tone: '' });
    if (sd.jieqi) s1.push({ text: '节气：' + sd.jieqi.name + '（' + sd.jieqi.time.slice(0, 16) + '）', tone: '' });
    out.push({ title: '时空与卦体', items: s1 });

    // 2 卦体
    var s2 = [];
    s2.push({ text: '本卦「' + ben.name + '」（' + guaMark(ben) + '），' + ben.palace + '宫' + ben.gen + '，' + ben.palaceEl + '为用神宫五行' + (ben.chonghe ? '，' + ben.chonghe + '卦' : ''), tone: '' });
    if (r.bian) s2.push({ text: '变卦「' + r.bian.name + '」（' + guaMark(r.bian) + '）' + (r.bian.chonghe ? '，' + r.bian.chonghe + '卦' : ''), tone: '' });
    s2.push({ text: '世爻在' + cnPos(ben.shi) + '，应爻在' + cnPos(ben.ying) + '：' + L[ben.shi - 1].liushen + '持世（' + L[ben.shi - 1].kin + '）', tone: '' });
    if (ben.chonghe === '六冲') s2.push({ text: '本卦六冲，主事情来去急促、或多有变动与散失。', tone: 'warn' });
    if (ben.chonghe === '六合') s2.push({ text: '本卦六合，主事情纠缠牵连、易聚会难分开。', tone: 'good' });
    if (ben.gen === '游魂') s2.push({ text: '游魂卦：心神不定、事情易变，多主来回反复。', tone: 'warn' });
    if (ben.gen === '归魂') s2.push({ text: '归魂卦：事归本位、回归旧处，多主收束归根。', tone: '' });
    out.push({ title: '卦体结构', items: s2 });

    // 3 用神
    var s3 = [];
    if (yong) {
      if (yong.absent) {
        s3.push({ text: '用神「' + yong.name + '」在本卦与伏神中皆不现，主所问之事无从把握，多有难成或信息不全之象。', tone: 'bad' });
      } else if (yong.hidden) {
        var f = yong.fu;
        s3.push({ text: '用神「' + yong.name + '」不上卦，伏于' + cnPos(yong.pos) + '「' + f.feiKin + '」之下，伏神为 ' + f.gz + f.el + '。', tone: 'warn' });
        s3.push({ text: '伏神需得月建日辰生扶或飞神引拔方能引出，否则事情隐而未显。', tone: '' });
      } else {
        var Y = yong.line;
        s3.push({ text: '取用神：' + yong.name + '（' + kinMeaning(yong.name) + '），在' + cnPos(yong.pos) + '，' + Y.gz + Y.el + '，' + Y.liushen + '临之，' + (Y.moving ? '发动' : '安静') + '。', tone: '' });
        s3.push({ text: '用神旺衰：' + Y.st.state + '（' + Y.st.label + '）' + (Y.st.marks.length ? '，' + Y.st.marks.join('、') : '') + '。', tone: Y.st.score >= 1.2 ? 'good' : (Y.st.score <= -0.6 ? 'bad' : '') });
        if (Y.st.marks.indexOf('旬空') >= 0) s3.push({ text: '用神旬空：目前多主事未落实、消息不实，需等出空之期。', tone: 'warn' });
        if (Y.st.marks.indexOf('月破') >= 0) s3.push({ text: '用神逢月破：力量被月建冲破，事多散败，急难成。', tone: 'bad' });
      }
    } else {
      s3.push({ text: '未取用神：下方可选择父母/兄弟/子孙/妻财/官鬼或世应，断卦依据会随用神变化。', tone: '' });
    }
    out.push({ title: '用神', items: s3 });

    // 4 世应
    var s4 = [];
    var Sw = L[ben.shi - 1], Yw = L[ben.ying - 1];
    s4.push({ text: '世爻（代表自己）在' + cnPos(ben.shi) + '，' + Sw.kin + ' ' + Sw.gz + '，' + Sw.st.label + '；应爻（代表对方或所问之事）在' + cnPos(ben.ying) + '，' + Yw.kin + ' ' + Yw.gz + '，' + Yw.st.label + '。', tone: '' });
    var rel = relation(Sw.el, Yw.el);
    s4.push({ text: '世应关系：' + rel.text, tone: rel.tone });
    out.push({ title: '世应', items: s4 });

    // 5 动爻
    var s5 = [];
    if (!r.movings.length) {
      s5.push({ text: '六爻安静：事情暂无变动，宜静守待时，吉凶以用神旺衰为主。', tone: '' });
    } else {
      s5.push({ text: '动爻共 ' + r.movings.length + ' 个：' + r.movings.map(function (i) { return cnPos(i + 1); }).join('、'), tone: '' });
      r.movings.forEach(function (i) {
        var d = L[i];
        var t = d.kin + ' ' + d.gz + ' 动，变为 ' + d.bian.kin + ' ' + d.bian.gz;
        if (d.bian.jt) t += '（' + d.bian.jt + '）';
        if (d.bian.mark) t += '，' + d.bian.mark;
        if (yong && !yong.hidden) {
          var Y = yong.line;
          if (d.pos === Y.pos) t += '，即用神自变';
          else if (C.SHENG[d.el] === Y.el) t += '，生用神';
          else if (C.KE[d.el] === Y.el) t += '，克用神';
          else if (d.el === Y.el) t += '，与用神比和';
        }
        s5.push({ text: t, tone: '' });
      });
    }
    out.push({ title: '动爻', items: s5 });

    // 5.5 体用（梅花）
    if (r.tiyong) {
      var st = [];
      r.tiyong.items.forEach(function (x) {
        st.push({ text: x.name + '：' + x.gua + x.el + (x.label && x.label !== '—' ? '，' + x.label + '（' + x.why + '）' : '（' + x.why + '）'), tone: x.tone });
      });
      st.push({ text: r.tiyong.hasMoving ? '以动爻所在之卦为用，另一卦为体。' : '六爻安静，以上卦为体、下卦为用。', tone: '' });
      out.push({ title: '体用（梅花）', items: st });
    }

    // 6 综合
    var s6 = [];
    var verdict = verdictOf(r);
    s6.push({ text: verdict.text, tone: verdict.tone });
    if (r.question) s6.push({ text: '所问：' + r.question, tone: '' });
    s6.push({ text: '以上依据按传统六爻（月建日辰、世应、用神、动变）逐条推演，仅供参考，事在人为。', tone: '' });
    out.push({ title: '综合判断', items: s6 });

    return out;
  }

  function guaMark(g) {
    return g.upper.cn === g.lower.cn ? (g.upper.cn + '为' + g.upper.nat) : (g.upper.nat + g.lower.nat);
  }

  function cnPos(n) {
    return ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][n - 1] || (n + '爻');
  }

  function relation(a, b) {
    if (a === b) return { text: '世应比和，双方实力相当，事多平顺。', tone: '' };
    if (C.SHENG[a] === b) return { text: '世生应，自己付出多、对方得利，宜量力而行。', tone: 'warn' };
    if (C.SHENG[b] === a) return { text: '应生世，对方或外来得助益，事多可成。', tone: 'good' };
    if (C.KE[a] === b) return { text: '世克应，己方能压制对方，主动可成。', tone: 'good' };
    if (C.KE[b] === a) return { text: '应克世，外来压力较大，宜避其锋。', tone: 'bad' };
    return { text: '', tone: '' };
  }

  function verdictOf(r) {
    var yong = r.yong, L = r.lines;
    if (!yong) {
      if (r.ben.chonghe === '六冲') return { text: '卦得六冲，事情易散，宜守不宜进。', tone: 'warn' };
      return { text: '请先选取用神，再作吉凶判断。', tone: '' };
    }
    if (yong.absent) return { text: '用神不上卦又不伏，事多无着落，所求难成。', tone: 'bad' };
    var score = yong.hidden ? -0.8 : yong.line.st.score;
    if (yong.hidden) {
      // 伏神看是否得生扶
      var f = yong.fu;
      if (f) {
        var mEl = r.sizhu.monthEl, dEl = r.sizhu.dayEl;
        if (C.SHENG[dEl] === f.el || dEl === f.el || C.SHENG[mEl] === f.el) score += 1.6;
      }
    }
    // 动爻生克用神
    var bonus = 0;
    var Y = yong.hidden ? null : yong.line;
    if (Y) {
      r.movings.forEach(function (i) {
        var d = L[i];
        if (d.pos === Y.pos) return;
        if (C.SHENG[d.el] === Y.el) bonus += 0.6;
        if (C.KE[d.el] === Y.el) bonus -= 0.8;
      });
    }
    var total = score + bonus;
    var text;
    if (total >= 1.6) text = '用神有气又得生扶，事多可成，宜积极争取。';
    else if (total >= 0.5) text = '用神尚可，事情偏吉，稳步推进为上。';
    else if (total > -0.5) text = '用神中和，吉凶参半，成事全靠用力与时机动静。';
    else if (total > -1.5) text = '用神偏弱，阻力较多，宜守待时机，不宜强求。';
    else text = '用神衰弱受伤，事情多有阻碍，急进恐难如愿。';
    var tone = total >= 0.5 ? 'good' : (total <= -0.5 ? 'bad' : '');
    return { text: text, tone: tone, score: Math.round(total * 10) / 10 };
  }

  g.YJ_PAIPAN = { setDb: setDb, paipan: paipan, guaByBin: guaByBin, guaByName: guaByName, rawLines: rawLines, najiaLine: najiaLine, palaceInfo: palaceInfo, cnPos: cnPos };
})(typeof window !== 'undefined' ? window : globalThis);
