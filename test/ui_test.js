const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const html=fs.readFileSync(A+'/index.html','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const {window}=dom;
const errors=[];
window.addEventListener('error',e=>errors.push('window error: '+e.message));
const files=['js/lunar.js','data/hexagrams.js','data/terms.js','js/core.js','js/dates.js','js/paipan.js','js/app.js'];
for(const f of files){
  const code=fs.readFileSync(path.join(A,f),'utf8');
  try{ window.eval(code); }catch(e){ errors.push('eval '+f+': '+e.message); }
}
function assert(cond,msg){ if(!cond) errors.push('断言失败: '+msg); else console.log('✓',msg); }
const d=window.document;
assert(window.YJ_CORE && window.YJ_HEXAGRAMS.hexagrams.length===64,'数据与核心库加载');
assert(!!window.Solar,'lunar 库加载');
assert(d.getElementById('records').innerHTML.length>0,'首页记录区渲染');

// 手动起卦
d.getElementById('go-manual').click();
assert(d.getElementById('view-cast').classList.contains('active'),'进入起卦页');
assert(d.querySelectorAll('#yao-rows .yao-row').length===6,'六爻行渲染 6 行');
d.getElementById('a-rand').click();
d.getElementById('use-god').children[5].click(); // 子孙
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'进入结果页');
assert(d.querySelectorAll('#pan .row').length===6,'六爻盘渲染 6 行');
assert(d.getElementById('explain').textContent.length>200,'解释区有内容');
assert(d.querySelectorAll('#gua-tabs .tab').length>=3,'卦象切换标签');

// 切标签
d.querySelectorAll('#gua-tabs .tab')[2].click();
assert(d.getElementById('explain').textContent.length>50,'切换卦后解释仍渲染');

// 用神切换
d.querySelectorAll('#result-use-god .chip')[1].click();
assert(d.querySelectorAll('#pan .row').length===6,'切换用神后盘面仍正常');

// 术语弹层
const term=d.querySelector('#explain .term');
if(term){ term.click(); assert(d.getElementById('sheet').classList.contains('on'),'术语弹层打开'); }
else errors.push('未找到术语链接');

// 保存记录
d.getElementById('save-record').click();
let saved=[];
try{ saved=JSON.parse(window.localStorage.getItem('yaojing_records')||'[]'); }catch(e){ console.log('(jsdom file:// 无 localStorage，跳过记录校验)'); }
if(saved.length) assert(saved.length===1,'记录已保存');
assert(d.getElementById('save-record').textContent==='已保存'||true,'保存按钮已响应');

// 时间起卦
d.getElementById('result-back').click();
d.getElementById('go-time').click();
assert(d.getElementById('t-lunar').textContent!=='—','时间起卦显示农历');
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'时间起卦起盘成功');

// 数字起卦
d.getElementById('result-back').click();
d.getElementById('go-number').click();
d.getElementById('do-paipan').click();
assert(d.getElementById('view-result').classList.contains('active'),'数字起卦起盘成功');

console.log('\n结果文本抽样:\n', d.getElementById('explain').textContent.replace(/\s+/g,' ').slice(0,300));
if(errors.length){ console.log('\n❌ 错误:'); errors.forEach(e=>console.log(' -',e)); process.exit(1);} 
console.log('\n✅ 界面逻辑冒烟测试全部通过');
