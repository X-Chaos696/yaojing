const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
w.addEventListener('error',e=>errs.push('error: '+e.message));
for(const f of ['js/lunar.js','data/hexagrams.js','data/terms.js','data/strokes.js','js/core.js','js/dates.js','js/paipan.js','js/app.js']){
  try{ w.eval(fs.readFileSync(path.join(A,f),'utf8')); }catch(e){errs.push('eval '+f+': '+e.message);}
}
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
assert(w.YJ_STROKES && w.YJ_STROKES.map.length===20992,'笔画库加载 20992 字');
d.getElementById('go-char').click();
assert(d.getElementById('view-cast').classList.contains('active'),'进入汉字起卦页');
const inp=d.getElementById('char-in');
inp.value='求财'; inp.dispatchEvent(new w.Event('input'));
const st=d.getElementById('char-strokes').textContent;
console.log('笔画显示:', st);
assert(st.includes('求') && st.includes('财'),'笔画解析出字与画数');
assert(d.getElementById('char-hint').textContent.includes('上卦'),'起卦说明已显示');
// 加时开关
const shift=d.getElementById('char-shift');
const before=shift.classList.contains('on');
shift.click();
assert(shift.classList.contains('on')!==before,'加时开关可切换');
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'汉字起卦起盘成功');
console.log('卦名:', d.getElementById('gua-name').textContent, '→', d.getElementById('gua-name2').textContent);
console.log('卦体:', d.getElementById('gua-meta').textContent);
// 单字
d.getElementById('result-back').click(); d.getElementById('go-char').click();
inp.value='问'; inp.dispatchEvent(new w.Event('input'));
console.log('单字笔画:', d.getElementById('char-strokes').textContent);
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'单字也能起卦');
if(errs.length){console.log('❌',errs);process.exit(1);}
console.log('✅ 汉字起卦测试通过');
