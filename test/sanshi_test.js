const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
['js/lunar.js','data/hexagrams.js','data/terms.js','js/core.js','js/dates.js','data/leixiang.js','data/other.js','js/paipan.js','js/other.js','js/sxg.js','js/liuren.js','js/qimen.js','js/taiyi.js','js/om.js','js/app.js'].forEach(f=>{try{w.eval(fs.readFileSync(path.join(A,f),'utf8'))}catch(e){errs.push(f+': '+e.message)}});
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
function walk(prefix, total){
  let n=0;
  while(n<total-1){ const btn=d.getElementById(prefix+'-next'); if(!btn) break; btn.click(); n++; }
  return n+1;
}
// 大六壬
d.getElementById('go-lr').click();
assert(d.getElementById('om-q'),'大六壬有问事输入框');
assert(d.getElementById('om-time'),'大六壬有起课时间选择');
d.getElementById('om-q').value='测试问事';
d.querySelector('#lr-san .chip[data-v="zeike"]').click();
d.querySelector('#om-time .chip[data-v="random"]').click();
d.getElementById('om-cast').click();
let t=d.getElementById('om-result').textContent;
assert(/起课与天地盘/.test(t),'大六壬第1步');
assert(w.document.querySelectorAll('.block.step-anim').length>0,'步骤动画类存在');
const lrSteps=walk('lr',4);
assert(/答案/.test(d.getElementById('om-result').textContent),'大六壬到断语');
d.getElementById('lr-export').click();
let ta=d.getElementById('om-text');
assert(ta.value.includes('所问：测试问事')&&ta.value.includes('贼克简法'),'大六壬导出含问事与取法');
d.getElementById('om-close').click();
// 奇门
d.getElementById('om-back').click(); d.getElementById('go-qm').click();
d.getElementById('om-q').value='奇门问事';
d.querySelector('#qm-ju .chip[data-v="zhirun"]').click();
d.getElementById('om-cast').click();
assert(/定局与地盘/.test(d.getElementById('om-result').textContent),'奇门第1步');
walk('qm',4);
assert(/答案/.test(d.getElementById('om-result').textContent),'奇门到断语');
d.getElementById('qm-export').click(); ta=d.getElementById('om-text');
assert(ta.value.includes('所问：奇门问事')&&ta.value.includes('置闰'),'奇门导出含问事与起局法');
d.getElementById('om-close').click();
// 太乙
d.getElementById('om-back').click(); d.getElementById('go-ty').click();
assert(d.getElementById('ty-jifa'),'太乙有计法选择');
d.querySelector('#ty-jifa .chip[data-v="hour"]').click();
d.getElementById('om-q').value='太乙问事';
d.getElementById('om-cast').click();
t=d.getElementById('om-result').textContent;
assert(/积数与太乙宫/.test(t)&&/时计/.test(t),'太乙时计起局');
walk('ty',4);
assert(/答案/.test(d.getElementById('om-result').textContent),'太乙到断语');
d.getElementById('ty-export').click(); ta=d.getElementById('om-text');
assert(ta.value.includes('所问：太乙问事')&&ta.value.includes('时计'),'太乙导出含问事与计法');
if(errs.length){ console.log('\n❌',errs); process.exit(1); }
console.log('\n✅ 三式分步/选项/随机/问事/导出全部通过');
