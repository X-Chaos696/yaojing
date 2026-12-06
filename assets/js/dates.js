/* 爻镜 · 历法包装（基于 lunar-javascript）
 * 提供：公历 -> 农历/四柱/旬空/节气
 */
(function (g) {
  'use strict';
  var C = g.YJ_CORE;
  var Solar = g.Solar;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  // 由干支求旬空（甲X旬后两位地支轮空）
  function xunKong(gz) {
    if (!gz || gz.length < 2) return '';
    var gi = C.GAN.indexOf(gz.charAt(0));
    var zi = C.ZHI.indexOf(gz.charAt(1));
    if (gi < 0 || zi < 0) return '';
    var zi0 = ((zi - gi) % 12 + 12) % 12;
    return C.ZHI[(zi0 + 10) % 12] + C.ZHI[(zi0 + 11) % 12];
  }

  function info(y, m, d, h, mi) {
    if (!Solar) throw new Error('lunar 库未加载');
    var solar = Solar.fromYmdHms(y, m, d, h, mi, 0);
    var lunar = solar.getLunar();
    var dayGz = lunar.getDayInGanZhi();
    var dayGan = dayGz.charAt(0), dayZhi = dayGz.charAt(1);
    var monthGz = lunar.getMonthInGanZhiExact ? lunar.getMonthInGanZhiExact() : lunar.getMonthInGanZhi();
    var yearGz = lunar.getYearInGanZhiExact ? lunar.getYearInGanZhiExact() : lunar.getYearInGanZhi();
    var timeGz = lunar.getTimeInGanZhi();
    var dayKong = lunar.getDayXunKong ? lunar.getDayXunKong() : xunKong(dayGz);
    var prevJq = null;
    try { prevJq = lunar.getPrevJieQi(true); } catch (e) { prevJq = null; }
    return {
      y: y, m: m, d: d, h: h, mi: mi,
      solarText: y + '-' + pad(m) + '-' + pad(d) + ' ' + pad(h) + ':' + pad(mi),
      lunarText: lunar.toString(),
      lunarMonth: lunar.getMonth(), lunarDay: lunar.getDay(),
      yearGz: yearGz, monthGz: monthGz, dayGz: dayGz, timeGz: timeGz,
      yearGan: yearGz.charAt(0), yearZhi: yearGz.charAt(1),
      monthGan: monthGz.charAt(0), monthZhi: monthGz.charAt(1),
      dayGan: dayGan, dayZhi: dayZhi,
      timeGan: timeGz.charAt(0), timeZhi: timeGz.charAt(1),
      xunKong: dayKong,
      yearKong: xunKong(yearGz),
      monthKong: xunKong(monthGz),
      timeKong: xunKong(timeGz),
      jieqi: prevJq ? { name: prevJq.getName(), time: prevJq.getSolar().toYmdHms() } : null,
      // 月建取月支，日辰取日支
      monthEl: C.ZHI_EL[monthGz.charAt(1)],
      dayEl: C.ZHI_EL[dayZhi]
    };
  }

  function now() {
    var t = new Date();
    return info(t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours(), t.getMinutes());
  }

  g.YJ_DATE = { info: info, now: now, xunKong: xunKong };
})(typeof window !== 'undefined' ? window : globalThis);
