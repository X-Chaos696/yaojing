const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
['js/lunar.js','data/hexagrams.js','data/terms.js','data/strokes.js','js/core.js','js/dates.js','data/leixiang.js','data/other.js','js/paipan.js','js/other.js','js/sxg.js','js/liuren.js','js/qimen.js','js/taiyi.js','js/om.js','js/app.js'].forEach(f=>{try{w.eval(fs.readFileSync(path.join(A,f),'utf8'))}catch(e){errs.push(f+': '+e.message)}});
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // 大衍：五十蓍草
  d.getElementById('go-dayan').click();
  assert(d.getElementById('dayan-stage').style.display!=='none','大衍显示蓍草舞台');
  const st0=d.querySelectorAll('#dayan-left .stalk, #dayan-right .stalk');
  assert(st0.length===50,'开场摆出 50 根蓍草（实际 '+st0.length+'）');
  const before=d.getElementById('yao-rows').textContent;
  d.getElementById('coin-one') && null;
  const shakeBtn=Array.from(d.querySelectorAll('#cast-actions .btn')).find(b=>/揲|摇/.test(b.textContent));
  assert(!!shakeBtn,'找到揲爻按钮');
  shakeBtn.click();
  await sleep(2200);
  const after=d.querySelectorAll('#dayan-left .stalk, #dayan-right .stalk').length;
  assert(after<50,'三变后蓍草减少（剩 '+after+'）');
  // 灵棋经：12 枚棋 + 动画
  d.getElementById('go-lqj').click();
  assert(d.querySelectorAll('#om-stage .om-piece').length===12,'灵棋经摆出 12 枚棋');
  d.getElementById('om-cast').click();
  assert(d.getElementById('om-result').classList.contains('casting'),'结果先隐藏，进入动画');
  await sleep(1400);
  assert(!d.getElementById('om-result').classList.contains('casting'),'动画结束显示结果');
  // 小六壬：六宫 + 老虎机
  d.getElementById('om-back').click(); d.getElementById('go-xlr').click();
  assert(d.querySelectorAll('#om-stage .xlr-palace').length===6,'小六壬摆出六宫掌诀');
  d.getElementById('om-cast').click();
  await sleep(2600);
  assert(!!d.querySelector('#om-stage .xlr-palace.final'),'小六壬老虎机停在结果宫');
  // 掷筊
  d.getElementById('om-back').click(); d.getElementById('go-zb').click();
  assert(d.querySelectorAll('#om-stage .zb-jiao').length===3,'掷筊摆出三枚筊');
  d.getElementById('om-cast').click(); await sleep(1400);
  assert(d.querySelectorAll('#om-stage .show-yang, #om-stage .show-yin').length===3,'掷筊落定显示阴阳');
  // 灵签
  d.getElementById('om-back').click(); d.getElementById('go-gd').click();
  assert(d.querySelectorAll('#om-stage .gd-stick').length===7,'灵签摆出签筒');
  d.getElementById('om-cast').click(); await sleep(1400);
  assert(!!d.querySelector('#om-stage .gd-stick.drawn'),'灵签摇出一支签');
  if(errs.length){ console.log('\n❌',errs.slice(0,6)); process.exit(1); }
  console.log('\n✅ 五种起卦动画全部通过');
})();
