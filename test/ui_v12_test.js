const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
w.addEventListener('error',e=>errs.push('error: '+e.message));
for(const f of ['js/lunar.js','data/hexagrams.js','data/terms.js','data/strokes.js','data/leixiang.js','js/core.js','js/dates.js','js/paipan.js','js/app.js']){
  try{w.eval(fs.readFileSync(path.join(A,f),'utf8'));}catch(e){errs.push('eval '+f+': '+e.message);}
}
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
// 手动起一卦（明夷无动爻：上坤下离 -> 101000）
d.getElementById('go-manual').click();
const rows=[...d.querySelectorAll('#yao-rows .yao-row')]; // 上→初
// 设成 101000 自下而上：初=1(阳) 二=0 三=1 四=0 五=0 六=0
const want=[true,false,true,false,false,false]; // bottom-up
for(let i=0;i<6;i++){ // rows[0] 是上爻
  const row=rows[5-i]; // 初爻对应 rows[5]
  if(want[i]!==true) row.click(); // 默认全阳，只需把阴的切一次
}
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'起盘成功');
console.log('卦名:', d.getElementById('gua-name').textContent);
const sizhu=d.getElementById('sizhu').textContent.replace(/\s+/g,' ');
assert(/年空亡/.test(sizhu)&&/时空亡/.test(sizhu),'四空亡显示');
assert(/卦身/.test(sizhu),'卦身显示');
assert(d.getElementById('ss-row').textContent.includes('驿马'),'神煞行渲染');
assert(d.getElementById('tiyong').querySelectorAll('.ty').length>=4,'体用卡片渲染');
assert(d.getElementById('duan').textContent.includes('问征战'),'占断参考渲染');
assert(d.getElementById('explain').textContent.includes('卦象描述'),'卦象描述渲染');
// 导出
d.getElementById('export-btn').click();
assert(d.getElementById('export-sheet').classList.contains('on'),'导出弹层打开');
const t=d.getElementById('export-text').value;
assert(t.includes('【爻镜 · 六爻排盘】')&&t.includes('六爻（上→初）')&&t.includes('神煞'),'六爻导出文本结构完整');
d.querySelectorAll('#export-tabs .tab')[1].click();
const t2=d.getElementById('export-text').value;
assert(t2.includes('【爻镜 · 梅花排盘】')&&t2.includes('体用'),'梅花导出文本结构完整');
// 类象点按
const kin=d.querySelector('#pan [data-kin]');
if(kin){ kin.click(); assert(d.getElementById('sheet').classList.contains('on'),'点六亲弹出类象'); }
else errs.push('未找到可点六亲');
const lsel=d.querySelector('#pan [data-ls]');
if(lsel){ d.getElementById('sheet-close').click(); lsel.click(); assert(d.getElementById('sheet').classList.contains('on'),'点六神弹出类象'); }
console.log('\n导出文本前 700 字:\n'+t.slice(0,700));
if(errs.length){console.log('\n❌',errs);process.exit(1);}
console.log('\n✅ v1.2 新功能测试通过');
