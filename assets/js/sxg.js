/* 爻镜 · 小成图引擎（天地盘九宫，阖辟往来四象，不涉五行） */
(function (g) {
  'use strict';
  /* 三爻卦：binary 自下而上 */
  var TRI = {
    '111': { name: '乾', nat: '阳', up: true },
    '110': { name: '兑', nat: '阴', up: false },
    '101': { name: '离', nat: '阴', up: true },
    '100': { name: '震', nat: '阳', up: true },
    '011': { name: '巽', nat: '阴', up: false },
    '010': { name: '坎', nat: '阳', up: false },
    '001': { name: '艮', nat: '阳', up: true },
    '000': { name: '坤', nat: '阴', up: false }
  };
  /* 后天九宫：宫号 -> 地盘卦 */
  var PALACE = {
    4: '巽', 9: '离', 2: '坤',
    3: '震', 5: '中', 7: '兑',
    8: '艮', 1: '坎', 6: '乾'
  };
  var TRI_BY_NAME = {};
  Object.keys(TRI).forEach(function (b) { TRI_BY_NAME[TRI[b].name] = TRI[b]; });
  /* 天盘排布：位置 -> 取哪个卦 */
  var SLOT = [
    { pos: 9, from: '本上' }, { pos: 1, from: '本下' },
    { pos: 3, from: '之上' }, { pos: 7, from: '之下' },
    { pos: 4, from: '本上互' }, { pos: 2, from: '本下互' },
    { pos: 8, from: '之上互' }, { pos: 6, from: '之下互' }
  ];
  var GONG_MEAN = {
    乾: '事业、功名、长辈、官方', 坤: '学业、名声、母系、文书',
    震: '动静、迁移、出行、长子', 巽: '进退、财帛、消息、长女',
    坎: '疾病、盗失、隐伏、中男', 离: '性情、文书、消息、中女',
    艮: '门户、房屋、阻隔、少男', 兑: '口舌、饮食、毁折、少女'
  };
  var DIR = { 乾: '西北', 坤: '西南', 震: '正东', 巽: '东南', 坎: '正北', 离: '正南', 艮: '东北', 兑: '正西', 中: '中央' };

  function hexName(binary) {
    var list = (g.YJ_HEXAGRAMS && g.YJ_HEXAGRAMS.hexagrams) || [];
    for (var i = 0; i < list.length; i++) if (list[i].binary === binary) return list[i];
    return null;
  }
  function split(binary) {
    return { low: TRI[binary.slice(0, 3)], up: TRI[binary.slice(3, 6)] };
  }
  function mutual(binary) {
    var l = binary;
    var low3 = l[1] + l[2] + l[3];
    var up3 = l[2] + l[3] + l[4];
    return { low: TRI[low3], up: TRI[up3] };
  }
  /* 归藏：同位阴阳相同得阴，不同得阳 */
  function guicang(a, b) {
    var out = '';
    for (var i = 0; i < 3; i++) out += (a[i] === b[i] ? '0' : '1');
    return out;
  }
  var BIN_OF = {};
  Object.keys(TRI).forEach(function (b) { BIN_OF[TRI[b].name] = b; });

  function castLines() { // 6 爻，1=阳 0=阴；返回 binary 与动爻
    var arr = [], i;
    for (i = 0; i < 6; i++) arr.push((window.YJ_RNG ? window.YJ_RNG.int(2) : (Math.random() < 0.5 ? 1 : 0)));
    var moving = 1 + (window.YJ_RNG ? window.YJ_RNG.int(6) : Math.floor(Math.random() * 6));
    return { lines: arr, binary: arr.join(''), moving: moving };
  }
  function flipLine(bin, pos) { // pos 1-based 自下
    var idx = pos - 1;
    return bin.slice(0, idx) + (bin[idx] === '1' ? '0' : '1') + bin.slice(idx + 1);
  }

  function draw(opts) {
    opts = opts || {};
    var ben, zhi, moving = 0;
    if (opts.zhi) { ben = opts.ben; zhi = opts.zhi; moving = opts.moving || 0; }
    else if (opts.ben) { ben = opts.ben; moving = opts.moving || 0; zhi = moving ? flipLine(ben, moving) : ben; }
    else { var c = castLines(); ben = c.binary; moving = c.moving; zhi = flipLine(ben, moving); }
    var bInfo = hexName(ben), zInfo = hexName(zhi);
    var bSplit = split(ben), zSplit = split(zhi);
    var bMut = mutual(ben), zMut = mutual(zhi);
    var src = { '本上': bSplit.up, '本下': bSplit.low, '之上': zSplit.up, '之下': zSplit.low,
                '本上互': bMut.up, '本下互': bMut.low, '之上互': zMut.up, '之下互': zMut.low };
    var tian = {};
    SLOT.forEach(function (s) { tian[s.pos] = src[s.from]; });
    /* 中宫：四正归藏、四隅归藏，再归藏 */
    function fold(names) {
      var acc = BIN_OF[names[0]];
      for (var i = 1; i < names.length; i++) acc = guicang(acc, BIN_OF[names[i]]);
      return TRI[acc].name;
    }
    var zheng = fold([tian[9].name, tian[1].name, tian[3].name, tian[7].name]);
    var yu = fold([tian[4].name, tian[2].name, tian[8].name, tian[6].name]);
    var zhong = TRI[guicang(BIN_OF[zheng], BIN_OF[yu])].name;
    /* 八宫四象 */
    var cells = [];
    [9, 1, 3, 7, 4, 2, 8, 6].forEach(function (pos) {
      var t = tian[pos], d = TRI_BY_NAME[PALACE[pos]];
      var xiang = siXiang(t, d);
      cells.push({ pos: pos, tian: t, di: d, dtype: PALACE[pos], xiang: xiang,
                   rehex: hexName(BIN_OF[d.name] ? (BIN_OF[d.name] + BIN_OF[t.name]) : '111111') });
    });
    return {
      binary: ben, moving: moving, ben: bInfo, zhi: zInfo,
      benSplit: bSplit, zhiSplit: zSplit, benMut: bMut, zhiMut: zMut,
      tian: tian, zhong: zhong, cells: cells, zheng: zheng, yu: yu
    };
  }

  /* 阖辟往来：阖=上降下升(向心)，辟=上降下升? 依原文：阖上卦降下卦升；辟上卦升下卦降；往上上下皆升；来上下皆降 */
  function siXiang(up, low) {
    var uUp = up.up, lUp = low.up; // 是否主升
    var kind, label, verdict;
    if (!uUp && lUp) { kind = '阖'; label = '向心式'; }
    else if (uUp && !lUp) { kind = '辟'; label = '离心式'; }
    else if (uUp && lUp) { kind = '往'; label = '外引式'; }
    else { kind = '来'; label = '内引式'; }
    var pei = (up.nat !== low.nat); // 阴阳得配
    if (kind === '阖') verdict = pei ? '吉' : '凶';
    else if (kind === '辟') verdict = pei ? '害' : '利';
    else if (kind === '往') verdict = pei ? '亨' : '悔（吉之渐）';
    else verdict = pei ? '贞' : '吝（凶之渐）';
    return { kind: kind, label: label, pei: pei, peiText: pei ? '阴阳得配' : '阴阳失配', verdict: verdict };
  }

  /* 正推：从用神宫起，看该宫天盘卦 → 该卦的地盘宫 → 再看天盘卦 */
  function tui(cells, startPos) {
    var byName = {};
    cells.forEach(function (c) { byName[c.tian.name] = c; });
    var chain = [], pos = startPos, guard = 0;
    while (guard++ < 8) {
      var cell = cells.filter(function (c) { return c.pos === pos; })[0];
      if (!cell) break;
      chain.push({ pos: pos, di: PALACE[pos], tian: cell.tian.name, kind: cell.xiang.kind, verdict: cell.xiang.verdict });
      var next = byName[cell.tian.name];
      if (!next || next.pos === pos) break;
      if (chain.some(function (x) { return x.pos === next.pos; })) break;
      pos = next.pos;
    }
    return chain;
  }

  var USECASE = {
    '综合': null, '事业': 6, '学业': 2, '财运': 4, '感情': 7,
    '健康': 1, '出行': 3, '寻物': 8
  };

  g.YJ_SXG = {
    draw: draw, tui: tui, siXiang: siXiang, PALACE: PALACE, GONG_MEAN: GONG_MEAN,
    DIR: DIR, TRI: TRI, USECASE: USECASE, hexName: hexName
  };
})(typeof window !== 'undefined' ? window : globalThis);
