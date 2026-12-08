const path=require('path'), fs=require('fs');
const assert=require('assert');
const lunar=require('/root/workspace/.tools/npmtest/node_modules/lunar-javascript/index.js');
global.Solar = lunar.Solar; global.Lunar = lunar.Lunar;
require(path.resolve(__dirname,'../assets/js/core.js'));
require(path.resolve(__dirname,'../assets/js/dates.js'));
require(path.resolve(__dirname,'../assets/js/paipan.js'));
const C=global.YJ_CORE, P=global.YJ_PAIPAN;
const sanbox={window:{}};
const loadJs=(p)=>{ const src=fs.readFileSync(p,'utf8'); new Function('window',src)(sanbox.window); };
loadJs(require('path').resolve(__dirname,'../assets/data/hexagrams.js'));
loadJs(require('path').resolve(__dirname,'../assets/data/terms.js'));
loadJs(require('path').resolve(__dirname,'../assets/data/strokes.js'));
const data=JSON.parse(JSON.stringify(sanbox.window.YJ_HEXAGRAMS));
P.setDb(data);

const cc0h=JSON.parse(fs.readFileSync(require('path').resolve(__dirname,'../content/src/cc0_hexagrams.json'),'utf8')).hexagrams;
const cc0l=JSON.parse(fs.readFileSync(require('path').resolve(__dirname,'../content/src/cc0_lines.json'),'utf8')).lines;
const byKw={}, linesByKw={};
cc0h.forEach(h=>byKw[h.king_wen]=h);
cc0l.forEach(l=>{ (linesByKw[l.king_wen]=linesByKw[l.king_wen]||[]).push(l); });

const PAL_CN={qian:'乾',kun:'坤',zhen:'震',xun:'巽',kan:'坎',li:'离',gen:'艮',dui:'兑'};
let errs=[];
data.hexagrams.forEach(h=>{
  const info=P.palaceInfo(h.binary);
  const cc=byKw[h.kw];
  if(!info){errs.push(`[${h.name}] 无宫位`);return;}
  if(PAL_CN[info.key]!== ({qian:'乾',kun:'坤',zhen:'震',xun:'巽',kan:'坎',li:'离',gen:'艮',dui:'兑'})[cc.palace]) errs.push(`[${h.name}] 宫 ${info.cn} vs ${cc.palace}`);
  const genMap={'1世':'一世','2世':'二世','3世':'三世','4世':'四世','5世':'五世','本宫':'本宫','游魂':'游魂','归魂':'归魂'};
  if((genMap[cc.palace_generation]||cc.palace_generation)!==info.gen) errs.push(`[${h.name}] 世次 ${info.gen} vs ${cc.palace_generation}`);
  if(info.shi!==cc.shi_yao) errs.push(`[${h.name}] 世 ${info.shi} vs ${cc.shi_yao}`);
  if(info.ying!==cc.ying_yao) errs.push(`[${h.name}] 应 ${info.ying} vs ${cc.ying_yao}`);
  // 纳甲/六亲
  const rl=P.rawLines(h.binary, C.PALACES.find(p=>p.key===info.key).el);
  (linesByKw[h.kw]||[]).sort((a,b)=>a.position-b.position).forEach((cl,i)=>{
    if(rl[i].gz!==cl.gan_zhi) errs.push(`[${h.name}] ${i+1}爻 纳甲 ${rl[i].gz} vs ${cl.gan_zhi}`);
    if(rl[i].kin!==cl.six_relative) errs.push(`[${h.name}] ${i+1}爻 六亲 ${rl[i].kin} vs ${cl.six_relative}`);
  });
});
console.log('校验 64 卦：', errs.length? '❌ 错误 '+errs.length+' 条' : '✅ 纳甲/六亲/世应/宫位全部一致');
errs.slice(0,20).forEach(e=>console.log('  ',e));

// 排盘冒烟测试：当前时间，手动六爻
const sd=global.YJ_DATE.info(2026,12,6,13,41);
console.log('\n四柱:', sd.yearGz,sd.monthGz,sd.dayGz,sd.timeGz,'旬空',sd.xunKong,'月建',sd.monthZhi,'日辰',sd.dayZhi);
const r=P.paipan({lines:[{yang:true,moving:false},{yang:false,moving:true},{yang:false,moving:false},{yang:true,moving:true},{yang:true,moving:false},{yang:false,moving:false}],useGod:'妻财',date:sd,question:'测试'});
console.log('本卦:',r.ben.name,'变卦:',r.bian&&r.bian.name,'互:',r.huInfo.name,'错:',r.cuoInfo.name,'综:',r.zongInfo.name);
r.lines.forEach(l=>console.log(' ',l.pos,l.yang?'阳':'阴',l.liushen,l.kin,l.gz,l.el,l.shi?'世':l.ying?'应':'', l.moving?('动→'+l.bian.kin+l.bian.gz):'', l.st.state, l.st.score, l.st.marks.join('|'), l.fu?('伏:'+l.fu.kin+l.fu.gz):''));
console.log('\n用神:',JSON.stringify(r.yong&&{name:r.yong.name,pos:r.yong.pos,hidden:r.yong.hidden}));
r.analysis.forEach(sec=>{console.log('\n【'+sec.title+'】'); sec.items.forEach(it=>console.log(' -',it.text));});
