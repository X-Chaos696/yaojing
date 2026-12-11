/* 爻镜 · 真随机取数
   规则（按用户要求）：
   - 用 crypto.getRandomValues 取真随机
   - 每个随机数由「随机次数的随机摇取」合成：先摇 1~24 次（上限 24），再把每次结果累加取模
   - 拿不到 crypto 时退回 Math.random（老 WebView 兜底）
*/
(function (g) {
  'use strict';
  var c = g.crypto || g.msCrypto;
  function u32() {
    if (c && c.getRandomValues) {
      try {
        var a = new Uint32Array(1);
        c.getRandomValues(a);
        return a[0];
      } catch (e) { /* fall through */ }
    }
    return Math.floor(Math.random() * 4294967296);
  }
  function drawTimes() { return 1 + (u32() % 24); }   // 1~24 次
  function int(n) {
    if (!(n > 0)) return 0;
    var acc = 0, t = drawTimes();
    for (var i = 0; i < t; i++) acc = (acc + u32()) % 4294967296;
    return acc % n;
  }
  /* 0~1 之间的真随机比例：两个真随机数相除 */
  function frac() { return (u32() + 1) / (u32() + 2); }
  g.YJ_RNG = { u32: u32, int: int, frac: frac, drawTimes: drawTimes };
})(typeof window !== 'undefined' ? window : globalThis);
