const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
['js/rng.js','js/lunar.js','data/hexagrams.js','data/terms.js','data/strokes.js','js/core.js','js/dates.js','data/leixiang.js','data/other.js','js/paipan.js','js/other.js','js/sxg.js','js/liuren.js','js/qimen.js','js/taiyi.js','js/om.js','js/app.js'].forEach(f=>{try{w.eval(fs.readFileSync(path.join(A,f),'utf8'))}catch(e){errs.push(f+': '+e.message)}});
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  assert(!!w.YJ_RNG,'真随机模块已加载');
  let ok=true;
  for(let i=0;i<500;i++){ const v=w.YJ_RNG.int(6); if(v<0||v>5) ok=false; }
  assert(ok,'int(n) 取值在范围内');
  assert(w.YJ_RNG.drawTimes()>=1 && w.YJ_RNG.drawTimes()<=24,'摇取次数 1~24');
  const seen=new Set(); for(let i=0;i<200;i++) seen.add(w.YJ_RNG.int(6));
  assert(seen.size>=4,'取值有分布（'+[...seen].sort().join(',')+'）');
  // 一键成卦：完整动画（1.25 倍速）后六爻齐
  d.getElementById('go-dayan').click();
  const all=Array.from(d.querySelectorAll('#cast-actions .btn')).find(b=>/一键成卦/.test(b.textContent));
  assert(!!all,'有一键成卦按钮');
  all.click();
  await sleep(14000);
  assert(d.getElementById('yao-rows').children.length >= 6,'六爻行已渲染（'+d.getElementById('yao-rows').children.length+' 个节点）');
  const hint=d.getElementById('dayan-hint').textContent;
  assert(/六爻已成/.test(hint),'一键成卦播完并提示成卦（'+hint+'）');
  if(errs.length){ console.log('\n❌',errs.slice(0,5)); process.exit(1); }
  console.log('\n✅ 真随机与一键成卦通过');
})();
