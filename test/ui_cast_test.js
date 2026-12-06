const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window, d=w.document, errs=[];
w.addEventListener('error',e=>errs.push('error: '+e.message));
for(const f of ['js/lunar.js','data/hexagrams.js','data/terms.js','js/core.js','js/dates.js','js/paipan.js','js/app.js']){
  try{w.eval(fs.readFileSync(path.join(A,f),'utf8'));}catch(e){errs.push('eval '+f+': '+e.message);}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  d.getElementById('go-coin').click();
  d.getElementById('a-all').click();
  await sleep(14000);
  const set=d.querySelectorAll('#yao-rows .yao-row .tag');
  const filled=[...d.querySelectorAll('#yao-rows .yao-row')].filter(r=>!r.querySelector('.tag')||r.querySelector('.tag').textContent!=='—');
  console.log('摇满六爻后已设爻数:', filled.length);
  d.getElementById('do-paipan').click();
  console.log('结果页激活:', d.getElementById('view-result').classList.contains('active'));
  console.log('六爻盘行数:', d.querySelectorAll('#pan .row').length);
  console.log('解释字数:', d.getElementById('explain').textContent.length);
  // 大衍
  d.getElementById('result-back').click();
  d.getElementById('go-dayan').click();
  d.getElementById('a-all').click();
  await sleep(14000);
  console.log('大衍已设爻数:', [...d.querySelectorAll('#yao-rows .yao-row')].filter(r=>r.querySelector('.tag')&&r.querySelector('.tag').textContent!=='—').length);
  d.getElementById('do-paipan').click();
  console.log('大衍起盘:', d.getElementById('view-result').classList.contains('active'));
  if(errs.length){console.log('❌',errs);process.exit(1);}
  console.log('✅ 摇卦/大衍流程通过');
})();
