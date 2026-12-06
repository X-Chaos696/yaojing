const fs=require('fs'), path=require('path');
global.window=global;
global.Solar=require('/root/workspace/.tools/npmtest/node_modules/lunar-javascript/index.js').Solar;
for(const f of ['core.js','dates.js','paipan.js']) eval(fs.readFileSync(path.join('/root/workspace/yiyao/assets/js',f),'utf8'));
function loadJs(p){ new Function('window',fs.readFileSync(p,'utf8'))(global); }
loadJs('/root/workspace/yiyao/assets/data/hexagrams.js');
const P=window.YJ_PAIPAN, D=window.YJ_DATE, C=window.YJ_CORE;
P.setDb(window.YJ_HEXAGRAMS);
const sd=D.info(2026,12,6,14,8);
console.log('四空亡:',sd.yearKong,sd.monthKong,sd.xunKong,sd.timeKong);
// 地火明夷 无动爻：坤上离下 001011? 明夷 = 上坤000 下离101 -> "101000"
const r=P.paipan({lines:'101000'.split('').map(c=>({yang:c==='1',moving:false})),useGod:'父母',date:sd});
console.log('本卦:',r.ben.name,'卦身:',r.guaShen,'(原版示例 酉)');
console.log('神煞:', r.shensha.map(x=>x.name+x.zhi).join(' '));
console.log('体用:', r.tiyong.items.map(x=>x.name+' '+x.gua+x.el+' '+x.label+'('+x.why+')').join(' | '));
console.log('期望: 体卦 坤土 — | 用卦 离火 吉(用生体) | 互卦上 震木 凶 | 互卦下 坎水 平 | 变卦 离火 吉');
r.analysis.forEach(s=>{ if(s.title.includes('体用')) s.items.forEach(i=>console.log('  -',i.text)); });
