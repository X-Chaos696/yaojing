const {JSDOM}=require('/root/workspace/.tools/npmtest/node_modules/jsdom');
const fs=require('fs'), path=require('path');
const A=path.resolve(__dirname,'../assets');
const dom=new JSDOM(fs.readFileSync(A+'/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'file://'+A+'/index.html'});
const w=dom.window,d=w.document,errs=[];
const files=['js/lunar.js','data/hexagrams.js','data/terms.js','js/core.js','js/dates.js','data/leixiang.js','data/other.js','js/paipan.js','js/other.js','js/sxg.js','js/om.js','js/app.js'];
for(const f of files){ try{ w.eval(fs.readFileSync(path.join(A,f),'utf8')); }catch(e){ errs.push('eval '+f+': '+e.message); } }
function assert(c,m){ if(!c) errs.push('断言失败: '+m); else console.log('✓',m); }
(async()=>{
  // 小六壬（含问事）
  d.getElementById('go-xlr').click();
  assert(!!d.getElementById('om-q'),'小六壬有问事输入');
  d.getElementById('om-q').value='小六壬问事';
  d.getElementById('om-cast').click();
  assert(d.getElementById('om-result').textContent.includes('掌诀六宫'),'小六壬出结果');
  // 灵棋经（含问事）
  d.getElementById('om-back').click(); d.getElementById('go-lqj').click();
  assert(!!d.getElementById('om-q'),'灵棋经有问事输入');
  d.getElementById('om-q').value='灵棋问事';
  d.getElementById('om-cast').click();
  assert(/掷棋结果/.test(d.getElementById('om-result').textContent),'灵棋经出结果');
  // 掷筊
  d.getElementById('om-back').click(); d.getElementById('go-zb').click(); d.getElementById('om-cast').click();
  assert(/圣筊|笑筊|阴筊/.test(d.getElementById('om-result').textContent),'掷筊出结果');
  // 灵签
  d.getElementById('om-back').click(); d.getElementById('go-gd').click(); d.getElementById('om-cast').click();
  assert(/分事解析/.test(d.getElementById('om-result').textContent),'关帝灵签出结果');
  // 小成图
  d.getElementById('om-back').click(); d.getElementById('go-sxg').click();
  assert(d.getElementById('sxg-dir'),'小成图方向选择');
  d.getElementById('om-cast').click();
  const t=d.getElementById('om-result').textContent;
  assert(/小成图 · 天盘/.test(t)&&/八宫四象/.test(t)&&/正推法/.test(t),'小成图出图');
  assert(d.querySelectorAll('.sxg-cell').length===9,'九宫格 9 格');
  // 导出
  d.getElementById('om-export').click();
  const ta=d.getElementById('om-text');
  assert(ta.value.includes('占法：小成图')&&ta.value.includes('天盘九宫'),'小成图导出文本');
  if(errs.length){ console.log('\n❌',errs); process.exit(1); }
  console.log('\n✅ 五种其他占法全部通过');
})();
