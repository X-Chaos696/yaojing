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
assert(w.YJ_LEIXIANG && w.YJ_LEIXIANG.liushen && w.YJ_LEIXIANG.dizhi,'类象库已加载');
d.getElementById('go-manual').click();
d.getElementById('do-paipan').click();
const kin=d.querySelector('#pan [data-kin]');
kin.click();
const body=d.getElementById('sheet-body').textContent;
assert(body.length>50,'六亲类象有内容');
console.log('类象示例:', body.slice(0,60).replace(/\s+/g,' '));
d.getElementById('sheet-close').click();
const zhi=d.querySelector('#pan [data-zhi]');
zhi.click();
assert(d.getElementById('sheet-body').textContent.length>30,'地支类象有内容');
d.getElementById('sheet-close').click();
d.getElementById('sheet-close').click();
d.getElementById('go-terms').click();
assert(d.getElementById('sheet-body').textContent.includes('类象速查'),'术语词典内有类象入口');
d.getElementById('lei-entry').click();
const chip=[...d.querySelectorAll('[data-lei]')].find(x=>x.getAttribute('data-lei').indexOf('yw:')===0);
if(chip){ chip.click(); assert(d.getElementById('sheet-body').textContent.includes('爻'),'爻位类象有内容'); }
else errs.push('类象速查里没有爻位项');
if(errs.length){console.log('❌',errs);process.exit(1);}
console.log('✅ 类象点按测试通过');
