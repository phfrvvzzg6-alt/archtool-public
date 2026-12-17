{
const $=id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>Math.random().toString(36).slice(2,10);
const hot=self.claude?.hot;
let P=normP(clone(SAMPLE)),fi=0,tab='plan',side='S',mode='all',secAx='A',shI=0,hist=[],fut=[],lastJSON=JSON.stringify(P);
let dl=null,db=null,uidU=null,saved=[],sv='fnd',ev='e0';

/* ---------- editor ---------- */
const num=(k,label,v,step=10)=>`<label class="f"><span>${label}</span><input id="i-${k}" data-k="${k}" type="number" inputmode="decimal" step="${step}" value="${esc(v)}"></label>`;
const txt=(k,label,v)=>`<label class="f wide"><span>${label}</span><input id="i-${k}" data-k="${k}" type="text" value="${esc(v)}"></label>`;
const sel=(k,label,v,opts)=>`<label class="f"><span>${label}</span><select id="i-${k}" data-k="${k}">${opts.map(([a,b])=>`<option value="${a}"${a==v?' selected':''}>${b}</option>`).join('')}</select></label>`;
const txp=(k,label,v,ph)=>`<label class="f wide"><span>${label}</span><input id="i-${k}" data-k="${k}" type="text" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
const del=(k)=>`<button class="x" data-del="${k}" aria-label="削除">×</button>`;
function editor(){
  const F=P.floors[fi],r=P.roof,S=P.site,ST=P.str,E=P.eq,FN=P.fin,ent=o=>Object.entries(o);
  $('ed').innerHTML=`
  <h2>全体</h2>
  <div class="g">${txt('name','案の名前',P.name)}${num('t','外壁の厚さ',P.t)}${num('ti','間仕切りの厚さ',P.ti)}${num('base','1階の床の高さ（地面から）',P.base)}</div>
  <h2>階</h2>
  <div class="row">${P.floors.map((f,i)=>`<button class="chip${i===fi?' on':''}" data-fl="${i}">${esc(f.name)}</button>`).join('')}<button class="chip add" id="addFl">＋ 階を追加</button></div>
  <div class="g">${txt('f.name','階の名前',F.name)}${num('f.h','階高（床から上の床まで）',F.h)}${num('f.W','外形の幅（東西・壁芯）',F.W)}${num('f.D','外形の奥行（南北・壁芯）',F.D)}${num('f.ox','外形の位置 x',F.ox)}${num('f.oy','外形の位置 y',F.oy)}${num('f.ch','天井高',F.ch??2400)}</div>
  <p class="hint">座標は南西の角が原点で、東へ x、北へ y（mm）。</p>
  <h3>部屋 <button class="sm" id="addRm">＋ 部屋</button></h3>
  <div class="list">${F.rooms.map((m,j)=>`<div class="it"><div class="ih">${txt(`f.rooms.${j}.n`,'名前',m.n)}${del('rooms.'+j)}</div><div class="g">${sel(`f.rooms.${j}.liv`,'採光の計算',m.liv||'auto',[['auto',isLiving(m)?'自動（居室）':'自動（居室でない）'],['y','居室にする'],['n','居室にしない']])}</div><div class="g4">${num(`f.rooms.${j}.x`,'x',m.x)}${num(`f.rooms.${j}.y`,'y',m.y)}${num(`f.rooms.${j}.w`,'幅',m.w)}${num(`f.rooms.${j}.d`,'奥行',m.d)}</div><details class="fin"><summary>仕上げ（空欄は部屋の種類から自動）</summary><div class="g">${(()=>{const d=finOf({...m,ffl:'',fbb:'',fwl:'',fcl:''});return txp(`f.rooms.${j}.ffl`,'床',m.ffl||'',d[0])+txp(`f.rooms.${j}.fbb`,'幅木',m.fbb||'',d[1])+txp(`f.rooms.${j}.fwl`,'壁',m.fwl||'',d[2])+txp(`f.rooms.${j}.fcl`,'天井',m.fcl||'',d[3])})()}</div></details></div>`).join('')}</div>
  <h3>外壁の窓とドア <button class="sm" id="addOp">＋ 開口</button></h3>
  <p class="hint">位置は、その面を外から見て左の角からの距離です。</p>
  <div class="list">${(F.ops||[]).map((o,j)=>`<div class="it"><div class="ih">${sel(`f.ops.${j}.s`,'面',o.s,SIDES.map(s=>[s,SIDE_JA[s]+'面']))}${sel(`f.ops.${j}.k`,'種類',o.k,Object.entries(OPK))}${del('ops.'+j)}</div><div class="g4">${num(`f.ops.${j}.at`,'位置',o.at)}${num(`f.ops.${j}.w`,'幅',o.w)}${num(`f.ops.${j}.h`,'高さ',o.h)}${num(`f.ops.${j}.sill`,'床から',o.sill)}</div></div>`).join('')}</div>
  <h3>室内ドア <button class="sm" id="addDr">＋ ドア</button></h3>
  <p class="hint">x, y は吊元（ヒンジ側）の位置。間仕切りの上に置きます。</p>
  <div class="list">${(F.doors||[]).map((o,j)=>`<div class="it"><div class="g4">${num(`f.doors.${j}.x`,'x',o.x)}${num(`f.doors.${j}.y`,'y',o.y)}${num(`f.doors.${j}.w`,'幅',o.w)}${sel(`f.doors.${j}.dir`,'開く向き',o.dir,[['N','北へ'],['S','南へ'],['E','東へ'],['W','西へ']])}</div>${del('doors.'+j)}</div>`).join('')}</div>
  ${P.floors.length>1?`<button class="sm danger" id="delFl">${esc(F.name)}を削除</button>`:''}
  <h2>屋根</h2>
  <div class="g">${sel('roof.type','形',r.type,[['shed','片流れ'],['gable','切妻'],['flat','陸屋根']])}${r.type!=='flat'?num('roof.pitch','勾配（寸）',r.pitch,0.5)+num('roof.eave','軒の出',r.eave):num('roof.parapet','パラペットの高さ',r.parapet)}${r.type==='shed'?sel('roof.dir','高い側',r.dir,SIDES.map(s=>[s,SIDE_JA[s]])):''}${r.type==='gable'?sel('roof.ridge','棟の向き',r.ridge,[['x','東西'],['y','南北']]):''}</div>
  <h2>構造（壁量・柱の検討に使う）</h2>
  <p class="hint">2025年4月施行の壁量計算（令46条）、四分割法、N値計算、柱の小径に使います。重さは目安の値です。使う材料に合わせて設計者が決めてください。</p>
  <div class="g">${sel('str.roofW','屋根の重さ',ST.roofW,ent(ROOFW).map(([k,v])=>[k,`${v[0]}（${v[1]}N/㎡）`]))}${sel('str.wallW','外壁の重さ',ST.wallW,ent(WALLW).map(([k,v])=>[k,`${v[0]}（${v[1]}N/㎡）`]))}${sel('str.pv','太陽光パネル',ST.pv?'1':'',[['','のせない'],['1','のせる']])}${sel('str.ext','外周の耐力壁',ST.ext,ent(WALLT).map(([k,v])=>[k,`${v[0]}（倍率${v[1]}）`]))}${sel('str.int','間仕切りの耐力壁',ST.int,ent(WALLT).map(([k,v])=>[k,`${v[0]}（倍率${v[1]}）`]))}${sel('str.col','柱の太さ',ST.col,[[105,'105角'],[120,'120角']])}${sel('str.wood','柱の樹種',ST.wood,ent(WOOD).map(([k,v])=>[k,`${v[0]}（Fc ${v[1]}）`]))}${sel('str.fnd','基礎',ST.fnd,[['mat','ベタ基礎'],['strip','布基礎']])}${num('str.c0','地震の係数 C0',ST.c0,0.05)}${num('str.wind','風の係数（cm/㎡）',ST.wind,5)}</div>
  <p class="hint">耐力壁は、長さ90cm以上で窓やドアのない壁を自動で拾います。柱は角・開口の両脇・壁の端に置き、1820mmを超える間は910mmごとに足します。</p>
  <h2>設備</h2>
  <div class="g">${sel('eq.kit','キッチンを置く壁（LDK）',E.kit,SIDES.map(s=>[s,SIDE_JA[s]+'の壁']))}${sel('eq.kheat','調理器',E.kheat,[['IH','IH'],['gas','ガスこんろ']])}${sel('eq.heater','給湯器を置く面',E.heater,SIDES.map(s=>[s,SIDE_JA[s]+'面']))}${sel('eq.drain','排水の行き先',E.drain,[['sewer','公共下水'],['septic','浄化槽']])}</div>
  <h2>外部の仕上げ（仕上表・建具表に入る）</h2>
  <div class="g">${[['roof','屋根'],['wall','外壁'],['soffit','軒裏'],['base','基礎'],['gutter','雨どい'],['ins','断熱'],['sash','窓（サッシ）'],['door','玄関ドア'],['wd','室内建具']].map(([k,l])=>txt('fin.'+k,l,FN[k]||'')).join('')}</div>
  <h2>敷地と法規</h2>
  <p class="hint">敷地の角を反時計回り（南西→南東→北東→北西の順）に入れます。座標は増築部1階の南西の角が原点です。例の値は仮のものです。</p>
  <div class="g">${sel('site.zone','用途地域',S.zone,ZONES.map(z=>[z[0],z[1]]))}${num('site.bcr','建ぺい率の上限（%）',S.bcr,1)}${num('site.far','容積率の上限（%）',S.far,1)}${num('site.slope','道路斜線の勾配',S.slope,0.25)}</div>
  <h3>敷地の角 <button class="sm" id="addPt">＋ 角</button></h3>
  <div class="list">${S.pts.map((p,j)=>`<div class="it"><div class="ih"><label class="f"><span>P${j+1} x</span><input data-k="site.pts.${j}.0" type="number" step="10" value="${esc(p[0])}"></label><label class="f"><span>y</span><input data-k="site.pts.${j}.1" type="number" step="10" value="${esc(p[1])}"></label>${S.pts.length>3?`<button class="x" data-delr="site.pts.${j}" aria-label="削除">×</button>`:'<span></span>'}</div></div>`).join('')}</div>
  <h3>道路 <button class="sm" id="addRd">＋ 道路</button></h3>
  <div class="list">${S.roads.map((r,j)=>`<div class="it"><div class="ih">${sel(`site.roads.${j}.e`,'接する辺',r.e,S.pts.map((_,k)=>[k,`P${k+1}–P${(k+1)%S.pts.length+1}`]))}${num(`site.roads.${j}.w`,'幅員',r.w)}<button class="x" data-delr="site.roads.${j}" aria-label="削除">×</button></div><div class="g">${txt(`site.roads.${j}.name`,'道路の名前',r.name||'')}</div></div>`).join('')}</div>
  <h3>既存の建物 <button class="sm" id="addEx">＋ 建物</button></h3>
  <div class="list">${P.existing.map((e,j)=>`<div class="it"><div class="ih">${txt(`existing.${j}.n`,'名前',e.n)}<button class="x" data-delr="existing.${j}" aria-label="削除">×</button></div><div class="g4">${num(`existing.${j}.x`,'x',e.x)}${num(`existing.${j}.y`,'y',e.y)}${num(`existing.${j}.w`,'幅',e.w)}${num(`existing.${j}.d`,'奥行',e.d)}</div><div class="g4">${num(`existing.${j}.h`,'高さ',e.h??3500)}${num(`existing.${j}.ba`,'建築面積㎡',e.ba,0.01)}${num(`existing.${j}.fa`,'延べ面積㎡',e.fa,0.01)}</div></div>`).join('')}</div>
  <h3>断面図の位置</h3>
  <div class="g">${num('sec.ya','A-A（東西に切る）y',P.sec.ya)}${num('sec.xb','B-B（南北に切る）x',P.sec.xb)}</div>
  <h2>図面の枠の文字</h2>
  <div class="g">${txt('info.proj','工事名称',P.info.proj)}${txt('info.place','建設地',P.info.place)}${txt('info.fire','防火の指定',P.info.fire||'')}${txt('info.designer','設計者',P.info.designer)}${txt('info.date','作成日',P.info.date)}${txt('info.note','注記',P.info.note)}</div>
  <h2>データ</h2>
  <div class="row"><button class="sm" id="dlJson">JSONで保存</button><label class="sm file">JSONを読み込む<input type="file" id="ldJson" accept=".json,application/json"></label><button class="sm" id="resetEx">例に戻す</button></div>`;
}
function stats(){
  const a=P.floors.map(F=>(+F.W)*(+F.D)/1e6),tot=a.reduce((x,y)=>x+y,0);
  const maxH=Math.max(topZ(P),...roofPanels(P).flat().map(q=>q[2]+150));
  const A=areas(P);
  $('stats').innerHTML=P.floors.map((F,i)=>`<div><b>${a[i].toFixed(2)}</b><span>${esc(F.name)} ㎡</span></div>`).join('')+`<div><b>${tot.toFixed(2)}</b><span>増築の延べ ㎡（${(tot/3.30579).toFixed(1)}坪）</span></div><div><b>${(maxH/1000).toFixed(2)}</b><span>最高高さ m</span></div><div><b>${A.bcr.toFixed(1)}</b><span>建ぺい率 %（既存含む）</span></div><div><b>${A.far.toFixed(1)}</b><span>容積率 %（既存含む）</span></div>`;
  const w=checks(P);
  if(P.site.bcr!==''&&A.bcr>+P.site.bcr)w.push(`建ぺい率 ${A.bcr.toFixed(2)}% が上限 ${P.site.bcr}% を超えています`);
  if(P.site.far!==''&&A.far>+P.site.far)w.push(`容積率 ${A.far.toFixed(2)}% が上限 ${P.site.far}% を超えています`);
  try{const wc=wallCalc(P);for(const r of wc.rows){const n=P.floors[r.i].name;if(!r.okX)w.push(`${n} X方向（東西に並ぶ壁）の壁量が足りません（存在 ${r.exX.toFixed(0)}cm／必要 ${r.reqX.toFixed(0)}cm）`);if(!r.okY)w.push(`${n} Y方向（南北に並ぶ壁）の壁量が足りません（存在 ${r.exY.toFixed(0)}cm／必要 ${r.reqY.toFixed(0)}cm）`)}
    for(const q of wc.quarter)if(!q.ok)w.push(`${P.floors[q.fl].name} ${q.dir}方向の耐力壁の配置がかたよっています（四分割法 壁率比 ${q.ratio.toFixed(2)}）`);
    for(const c of colCheck(P,wc))if(!c.ok)w.push(`${c.name}の柱 ${c.d}角では細すぎます（柱の小径の検討）`);
    const big=nvals(P).filter(c=>c.N>5.6).length;if(big)w.push(`N値が5.6を超える柱が${big}本あります（金物は計算で決める）`);
    const vc=ventCalc(P);if(!vc.ok)w.push(`24時間換気の風量が足りません（${vc.Q}／必要 ${vc.need.toFixed(0)} m³/h）`)}catch(_){}
  for(const r of daylight(P)){if(!r.okL)w.push(`${r.fl}「${r.room}」の採光が足りません（有効 ${r.eff.toFixed(2)}㎡／必要 ${r.need.toFixed(2)}㎡）`);if(!r.okV)w.push(`${r.fl}「${r.room}」の換気が足りません（${r.vent.toFixed(2)}㎡／必要 ${r.ventNeed.toFixed(2)}㎡）`)}$('warn').innerHTML=w.map(s=>`<li>${esc(s)}</li>`).join('');$('warn').hidden=!w.length;
}
function setK(k,v){
  let o,path=k.split('.');
  if(path[0]==='f'){o=P.floors[fi];path=path.slice(1)}else o=P;
  for(let i=0;i<path.length-1;i++)o=o[path[i]];
  const last=path[path.length-1],isNum=(typeof o[last]==='number'||(o[last]===undefined&&v!==''&&!isNaN(v)))&&!/^(n|name|proj|place|designer|date|note|liv|zone|fire|ffl|fbb|fwl|fcl)$/.test(last);
  o[last]=isNum&&v!==''&&!isNaN(+v)?+v:v;
}
let rT=0,hT=0;
function changed(structural){
  if(structural)editor();
  clearTimeout(rT);rT=setTimeout(render,120);
  clearTimeout(hT);hT=setTimeout(commit,500);
  stats();
  try{localStorage.setItem('arch-draft',JSON.stringify(P))}catch(e){}
}
function commit(){const j=JSON.stringify(P);if(j!==lastJSON){hist.push(lastJSON);if(hist.length>80)hist.shift();fut=[];lastJSON=j;undoBtns()}}
function undoBtns(){$('undo').disabled=!hist.length;$('redo').disabled=!fut.length}
function undo(){commit();if(!hist.length)return;fut.push(lastJSON);lastJSON=hist.pop();P=JSON.parse(lastJSON);fi=Math.min(fi,P.floors.length-1);editor();render();stats();undoBtns()}
function redo(){if(!fut.length)return;hist.push(lastJSON);lastJSON=fut.pop();P=JSON.parse(lastJSON);fi=Math.min(fi,P.floors.length-1);editor();render();stats();undoBtns()}
$('ed').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;setK(k,e.target.value);changed(false)});
$('ed').addEventListener('change',e=>{const k=e.target.dataset.k;if(k&&e.target.tagName==='SELECT'){setK(k,e.target.value);changed(k==='roof.type'||/\.liv$|^site\.zone$/.test(k))}
  if(k==='f.name')editor();
  if(e.target.id==='ldJson'&&e.target.files[0]){e.target.files[0].text().then(t=>{try{const q=JSON.parse(t);if(!q.floors)throw 0;commit();P=normP(q);P.id=P.id||uid();fi=0;changed(true);msg('読み込みました')}catch(_){msg('このファイルは読み込めませんでした')}})}});
$('ed').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const F=P.floors[fi];
  if(b.dataset.fl){fi=+b.dataset.fl;editor();if(tab==='eq')ev=String(ev)[0]+fi;if(tab==='plan'||tab==='eq')render();return}
  if(b.dataset.del){const [l,j]=b.dataset.del.split('.');F[l].splice(+j,1);changed(true);return}
  if(b.dataset.delr){const p=b.dataset.delr.split('.'),j=+p.pop();let o=P;for(const k of p)o=o[k];o.splice(j,1);if(p[1]==='pts')P.site.roads=P.site.roads.filter(r=>+r.e<P.site.pts.length);changed(true);return}
  if(b.id==='addPt'){const a=P.site.pts[P.site.pts.length-1],c=P.site.pts[0];P.site.pts.push([Math.round((+a[0]+(+c[0]))/2),Math.round((+a[1]+(+c[1]))/2)]);changed(true)}
  if(b.id==='addRd'){P.site.roads.push({e:0,w:4000,name:'道路'});changed(true)}
  if(b.id==='addEx'){P.existing.push({n:'既存建物',x:+P.floors[0].ox+(+P.floors[0].W)+2000,y:+P.floors[0].oy,w:6000,d:6000,h:3500,ba:36,fa:36});changed(true)}
  if(b.id==='addRm'){F.rooms.push({n:'部屋',x:+F.ox,y:+F.oy,w:2730,d:3640});changed(true)}
  if(b.id==='addOp'){(F.ops||(F.ops=[])).push({s:'S',at:600,w:1690,h:1100,sill:900,k:'win'});changed(true)}
  if(b.id==='addDr'){const p=partitions(F)[0];(F.doors||(F.doors=[])).push(p?{x:p.o==='v'?p.c:p.a+200,y:p.o==='h'?p.c:p.a+200,w:800,dir:p.o==='v'?'E':'N'}:{x:+F.ox+1000,y:+F.oy+1000,w:800,dir:'N'});changed(true)}
  if(b.id==='addFl'){const L=P.floors[P.floors.length-1];P.floors.push({name:(P.floors.length+1)+'F',h:2800,W:L.W,D:L.D,ox:L.ox,oy:L.oy,rooms:[],ops:[],doors:[]});fi=P.floors.length-1;changed(true)}
  if(b.id==='delFl'){P.floors.splice(fi,1);fi=Math.max(0,fi-1);changed(true)}
  if(b.id==='dlJson')save(`${P.name}.json`,JSON.stringify(P,null,1));
  if(b.id==='resetEx'){commit();P=normP(clone(SAMPLE));fi=0;changed(true)}
});
$('undo').onclick=undo;$('redo').onclick=redo;
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}});

/* ---------- views ---------- */
function planView(i){
  const o=planPrims(P,i),t=+P.t,ya=+P.sec.ya,xb=+P.sec.xb,ext=900;
  const mk=(a,c,lab,dir)=>{o.push({t:'line',a,b:c,c:'cut'});for(const q of [a,c]){o.push({t:'line',a:q,b:[q[0]+dir[0]*500,q[1]+dir[1]*500],c:'cut'},{t:'text',p:[q[0]+dir[0]*750,q[1]+dir[1]*750],s:lab,h:220,c:'dt'})}};
  const F=P.floors[i],x0=+F.ox-t/2-ext,x1=+F.ox+(+F.W)+t/2+ext,y0=+F.oy-t/2-ext,y1=+F.oy+(+F.D)+t/2+ext;
  if(ya>+F.oy&&ya<+F.oy+(+F.D))mk([x0,ya],[x1,ya],'A',[0,1]);
  if(xb>+F.ox&&xb<+F.ox+(+F.W))mk([xb,y0],[xb,y1],'B',[-1,0]);
  return o;
}
const VIEWS={plan:()=>({o:[...planView(fi),...tagPrims(P,fi)],sc:100,name:`${P.floors[fi].name}_平面図`}),str:()=>{const L=strViews(P),v=L.find(x=>x.k===sv)||L[0];sv=v.k;return {o:v.o(),sc:100,name:`構造_${v.name}`}},eq:()=>{const L=eqViews(P),v=L.find(x=>x.k===ev)||L[0];ev=v.k;return {o:v.o(),sc:100,name:`設備_${v.name}`}},elev:()=>({o:elevPrims(P,side),sc:100,name:`${SIDE_JA[side]}立面図`}),sec:()=>({o:sectionPrims(P,secAx),sc:100,name:`${secAx}-${secAx}断面図`}),site:()=>({o:sitePrims(P),sc:200,name:'配置図'})};
const V={plan:i=>planView(i),elev:sd=>elevPrims(P,sd),sec:ax=>sectionPrims(P,ax),site:()=>sitePrims(P)};
let shCache=null;
function curSheets(){return shCache||(shCache=sheets(P,V))}
function renderDraw(){
  if(tab==='sheet'){const sh=curSheets();shI=Math.min(shI,sh.length-1);$('planBox').innerHTML=sheetSVG(sh[shI]);return}
  if(tab==='plan'||tab==='eq'){renderPlan();return}
  const v=VIEWS[tab]();$('planBox').innerHTML=svgOf(v.o,{sc:v.sc,pad:v.sc*6})}
function edTools(){
  const opt=(v,l,s)=>`<option value="${v}"${s?' selected':''}>${l}</option>`;
  let h='<span class="sep"></span>';
  if(tab==='plan')h+=`<button class="chip add" data-ad="room">＋部屋</button><button class="chip add" data-ad="op">＋窓</button><button class="chip add" data-ad="door">＋ドア</button><select class="chip add" id="addFurn" aria-label="家具を追加">${opt('','＋家具')}${Object.entries(FURN).map(([k,v])=>opt(k,v[0])).join('')}</select>`;
  else{const c=String(ev)[0];h+=`<select class="chip add" id="addEq" aria-label="器具を追加">${opt('','＋器具')}${(EQADD[c]||[]).map((q,i)=>opt(i,q[2])).join('')}</select><select class="chip add" id="addLn" aria-label="線を追加">${opt('',{e:'＋配線',p:'＋配管',m:'＋ダクト'}[c]||'＋線')}${(LNADD[c]||[]).map((q,i)=>opt(i,q[1])).join('')}</select><button class="chip" data-eqr="1">自動の配置に戻す</button>`}
  h+=`<select class="chip" id="snapLv" aria-label="吸着">${[['0','吸着 粗い'],['1','吸着 細かい'],['2','吸着なし']].map(([v,l])=>opt(v,l,+v===ED.lv)).join('')}</select>`;
  h+=`<button class="chip" data-zm="out" aria-label="縮小">－</button><button class="chip" data-zm="in" aria-label="拡大">＋</button><button class="chip" data-zm="fit">全体</button><button class="chip${ED.on?' on':''}" data-ed="1">さわって編集</button>`;
  return h}
function subbar(){
  const c=(on,attr,l)=>`<button class="chip${on?' on':''}" ${attr}>${l}</button>`;
  const b=tab==='plan'?P.floors.map((f,i)=>c(i===fi,`data-sfl="${i}"`,esc(f.name))).join('')+edTools()
   :tab==='elev'?SIDES.map(s=>c(s===side,`data-side="${s}"`,SIDE_JA[s]+'立面')).join('')
   :tab==='sec'?['A','B'].map(a=>c(a===secAx,`data-sec="${a}"`,`${a}-${a}断面`)).join('')
   :tab==='site'?''
   :tab==='str'?strViews(P).map(v=>c(v.k===sv,`data-sv="${v.k}"`,esc(v.name))).join('')
   :tab==='eq'?eqViews(P).map(v=>c(v.k===ev,`data-ev="${v.k}"`,esc(v.name))).join('')+edTools()
   :tab==='sheet'?curSheets().map((s,i)=>c(i===shI,`data-sh="${i}"`,`${s.no} ${esc(s.name)}`)).join('')
   :[['all','外観'],...P.floors.map((f,i)=>[String(i),esc(f.name)+'の中'])].map(([k,l])=>c(k===mode,`data-mode="${k}"`,l)).join('')+'<span class="sep"></span>'+[['se','南東'],['sw','南西'],['nw','北西'],['ne','北東'],['top','鳥瞰']].map(([k,l])=>`<button class="chip" data-cam="${k}">${l}</button>`).join('')+(mode!=='all'?`<span class="sep"></span><button class="chip${hiCut?' on':''}" data-hic="1">天井まで表示</button>`:'');
  $('sub').innerHTML=b;$('sub').hidden=!b;
  $('exp').innerHTML=tab==='3d'?`<button class="sm" data-x="glpng">画像（PNG）</button><button class="sm" data-x="stl">3Dモデル（STL）</button>`
   :tab==='sheet'?`<button class="sm pri2" data-x="pdf">図面一式 PDF（A3）</button><button class="sm pri2" data-x="zip">図面一式 ZIP（PDF・SVG・DXF・計算表）</button><button class="sm" data-x="shsvg">この図面 SVG</button><button class="sm" data-x="shpng">この図面 PNG</button>`
   :`<button class="sm" data-x="vsvg">SVG</button><button class="sm" data-x="vpng">PNG</button><button class="sm" data-x="vdxf">DXF</button>`;
}
function render(){
  shCache=null;
  $('planBox').hidden=tab==='3d';$('glBox').hidden=tab!=='3d';
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  subbar();
  if(tab==='3d')render3d(true);else renderDraw();
  selPanel();
}
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.tab;if(tab==='eq'&&P.floors[fi])ev=String(ev)[0]+fi;render()};
$('sub').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.sfl){fi=+b.dataset.sfl;editor();render()}
  if(b.dataset.side){side=b.dataset.side;render()}
  if(b.dataset.sec){secAx=b.dataset.sec;render()}
  if(b.dataset.sv){sv=b.dataset.sv;render()}
  if(b.dataset.ev){ev=b.dataset.ev;const f=+ev.slice(1);if(P.floors[f]&&f!==fi){fi=f;editor()}render()}
  if(b.dataset.sh){shI=+b.dataset.sh;subbar();renderDraw()}
  if(b.dataset.mode){mode=b.dataset.mode;render()}
  if(b.dataset.cam)camTo(b.dataset.cam);
  if(b.dataset.hic){hiCut=!hiCut;render()}
  if(b.dataset.ad)addItem(b.dataset.ad);
  if(b.dataset.zm){if(b.dataset.zm==='fit'){ED.vb=null;applyVB()}else zoomBtn(b.dataset.zm==='in'?1/1.3:1.3)}
  if(b.dataset.ed){ED.on=!ED.on;if(!ED.on)ED.sel=null;subbar();renderDraw();selPanel();msg(ED.on?'図の上をさわって選び、ドラッグで動かせます':'編集を止めました。ドラッグで図を動かせます')}
  if(b.dataset.eqr){resetEq();msg('この図の器具を自動の配置に戻しました')}};
$('sub').onchange=e=>{const t=e.target;
  if(t.id==='addFurn'&&t.value){addItem('furn',t.value);t.value=''}
  if(t.id==='addEq'&&t.value!==''){addEq(+t.value);t.value=''}
  if(t.id==='addLn'&&t.value!==''){addLn(+t.value);t.value=''}
  if(t.id==='snapLv')ED.lv=+t.value};
function msg(s){$('msg').textContent=s;clearTimeout(msg.t);msg.t=setTimeout(()=>$('msg').textContent='',6000)}

/* ---------- direct editing on the plan ---------- */
const ED={on:true,lv:0,sel:null,vb:null,box:null,boxFi:-1};
const STEP=[[455,50,50],[91,10,10],[10,1,1]]; // [room, opening/door, furniture]
const stp=k=>STEP[ED.lv][k];
const snapTo=(v,s,o=0)=>Math.round((v-o)/s)*s+o;
let drag=null;const ptrs=new Map();let pinch=null;
const eTab=()=>tab==='plan'||tab==='eq';
const efl=()=>tab==='eq'?Math.min(+String(ev).slice(1)||0,P.floors.length-1):fi;
const ecat=()=>String(ev)[0];
const FL=()=>P.floors[efl()];
function svgEl(){return $('planBox').querySelector('svg')}
function toM(e){const s=svgEl();if(!s)return [0,0];const p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(s.getScreenCTM().inverse());return [q.x,-q.y]}
function mpp(){const s=svgEl();const m=s&&s.getScreenCTM();return m&&m.a?1/m.a:10} // model units per css px
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function segD(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return dist(p,[a[0]+dx*t,a[1]+dy*t])}
function opEnds(F,o){const f=faces(F).find(q=>q.s===o.s);return f?[pt(f,+o.at),pt(f,+o.at+(+o.w)),f]:null}
function drEnds(d){const g=doorSeg(d);return g.o==='h'?[[g.a,g.c],[g.b,g.c],g]:[[g.c,g.a],[g.c,g.b],g]}
function selObj(){const s=ED.sel,F=FL();if(!s)return null;if(s.t==='eq')return tab==='eq'&&(ED.eqh||[]).find(h=>h.key===s.key)||null;if(s.t==='ln')return tab==='eq'&&(ED.eql||[]).find(h=>h.key===s.key)||null;const L=s.t==='room'?F.rooms:s.t==='op'?F.ops:s.t==='door'?F.doors:F.furn;return L&&L[s.j]||null}
function handlesOf(){const s=ED.sel,o=selObj(),F=FL();if(!o)return [];
  if(s.t==='room'){const x0=+o.x,y0=+o.y,x1=x0+(+o.w),y1=y0+(+o.d),xm=(x0+x1)/2,ym=(y0+y1)/2;
    return [['sw',[x0,y0]],['se',[x1,y0]],['ne',[x1,y1]],['nw',[x0,y1]],['s',[xm,y0]],['e',[x1,ym]],['n',[xm,y1]],['w',[x0,ym]]]}
  if(s.t==='op'){const e=opEnds(F,o);return e?[['a',e[0]],['b',e[1]]]:[]}
  if(s.t==='door'){const e=drEnds(o);return [['a',e[0]],['b',e[1]]]}
  if(s.t==='furn'){const q=furnFoot(o);return [['rot',[q.x1+350,q.y1+350]],['sz',[q.x1,q.y0]]]}
  if(s.t==='ln'){const P=o.pts,h=[];for(let k=o.user?0:1;k<(o.user?P.length:P.length-1);k++)h.push(['c'+k,P[k]]);for(let k=0;k+1<P.length;k++)h.push(['s'+k,[(P[k][0]+P[k+1][0])/2,(P[k][1]+P[k+1][1])/2]]);return h}
  return []}
function eqHit(m,tol){let best=null;
  if(ED.sel&&ED.sel.t==='ln'){const o=selObj();if(o){for(const [id,p] of handlesOf())if(dist(m,p)<=tol*1.3)return {t:'ln',key:o.key,h:id};
    let bs=null;for(let k=0;k+1<o.pts.length;k++){const d=segD(m,o.pts[k],o.pts[k+1]);if(d<=tol&&(!bs||d<bs.d))bs={d,k}}if(bs)return {t:'ln',key:o.key,h:'s'+bs.k}}}
  for(const h of ED.eqh||[]){let d;if(h.rect){const [x,y,w,hh]=h.rect;d=(m[0]>=x&&m[0]<=x+w&&m[1]>=y&&m[1]<=y+hh)?Math.min(w,hh)/4:1e9}else d=dist(m,h.p)-Math.max(h.r||200,tol);
    if(d<=0||(h.rect&&d<1e9)){if(!best||d<best.d)best={t:'eq',key:h.key,d}}}
  if(best)return best;
  for(const L of ED.eql||[])for(let k=0;k+1<L.pts.length;k++){const d=segD(m,L.pts[k],L.pts[k+1]);if(d<=tol*0.8&&(!best||d<best.d))best={t:'ln',key:L.key,h:'s'+k,d}}
  return best}
function hit(m,tol){
  if(tab==='eq')return eqHit(m,tol);
  const F=FL(),t=+P.t,ti=+P.ti;
  if(ED.sel){for(const [id,p] of handlesOf())if(dist(m,p)<=tol*1.3)return {...ED.sel,h:id}}
  let best=null;
  (F.doors||[]).forEach((d,j)=>{const e=drEnds(d),dd=segD(m,e[0],e[1]);if(dd<=Math.max(tol,ti)&&(!best||dd<best.d))best={t:'door',j,d:dd}});
  if(best)return best;
  (F.ops||[]).forEach((o,j)=>{const e=opEnds(F,o);if(!e)return;const dd=segD(m,e[0],e[1]);if(dd<=Math.max(tol,t*0.8)&&(!best||dd<best.d))best={t:'op',j,d:dd}});
  if(best)return best;
  const fu=F.furn||[];for(let j=fu.length-1;j>=0;j--){const q=furnFoot(fu[j]);if(m[0]>=q.x0&&m[0]<=q.x1&&m[1]>=q.y0&&m[1]<=q.y1)return {t:'furn',j}}
  let ra=1e18;F.rooms.forEach((r,j)=>{const a=(+r.w)*(+r.d);if(m[0]>=+r.x&&m[0]<=+r.x+(+r.w)&&m[1]>=+r.y&&m[1]<=+r.y+(+r.d)&&a<ra){ra=a;best={t:'room',j}}});
  return best}
function nearFace(F,m){let b=null;for(const f of faces(F)){const d=segD(m,f.A,f.B);if(!b||d<b.d)b={f,d}}return b.f}
function nearPart(F,m){let b=null;for(const s of partitions(F)){const a=s.o==='h'?[s.a,s.c]:[s.c,s.a],c=s.o==='h'?[s.b,s.c]:[s.c,s.b],d=segD(m,a,c);if(!b||d<b.d)b={s,d}}return b&&b.s}
const alongF=(f,m)=>(m[0]-f.A[0])*f.u[0]+(m[1]-f.A[1])*f.u[1];
function startDrag(e,m){
  const F=FL(),tol=(e.pointerType==='touch'?22:12)*mpp(),h=hit(m,tol);
  drag={id:e.pointerId,m0:m,px0:[e.clientX,e.clientY],moved:false,h};
  if(!h||!ED.on){drag.mode='pan';drag.vb0=[...curVB()];drag.k=mpp();return}
  if(h.t==='ln'){ED.sel={t:'ln',key:h.key};const q=selObj();drag.mode='ln';drag.l0={pts:q.pts.map(p=>[...p]),h:h.h,user:q.user,cu:q.cu};renderDraw();selPanel();return}
  if(h.t==='eq'){ED.sel={t:'eq',key:h.key};const q=selObj(),ov=(F.eqo||{})[h.key];drag.mode='move';
    drag.e0={p:[...q.p],cu:q.cu,au:q.au?[...q.au]:null,u0:q.cu!=null?[+F.eqa[q.cu].x,+F.eqa[q.cu].y]:null,fx:q.fx};renderDraw();selPanel();return}
  if(!ED.sel||ED.sel.t!==h.t||ED.sel.j!==h.j){ED.sel={t:h.t,j:h.j};drag.newSel=true}
  const o=selObj();drag.o0=clone(o);drag.mode=h.h?'h:'+h.h:'move';
  if(h.t==='room'&&!h.h){ // things that ride along with the room
    const x0=+o.x,y0=+o.y,x1=x0+(+o.w),y1=y0+(+o.d),on=(g)=>g.o==='h'?(Math.abs(g.c-y0)<1||Math.abs(g.c-y1)<1)&&g.a>=x0-1&&g.b<=x1+1:(Math.abs(g.c-x0)<1||Math.abs(g.c-x1)<1)&&g.a>=y0-1&&g.b<=y1+1;
    drag.doors=(F.doors||[]).map((d,j)=>on(doorSeg(d))?[j,clone(d)]:null).filter(Boolean);
    drag.furn=(F.furn||[]).map((u,j)=>(+u.x>x0&&+u.x<x1&&+u.y>y0&&+u.y<y1)?[j,clone(u)]:null).filter(Boolean);
    drag.eqa=(F.eqa||[]).map((u,j)=>(+u.x>=x0&&+u.x<=x1&&+u.y>=y0&&+u.y<=y1)?[j,clone(u)]:null).filter(Boolean)}
  if(h.t==='op'&&!h.h){const e2=opEnds(F,o);drag.grab=alongF(e2[2],m)-(+o.at)}
  if(h.t==='door'&&!h.h){const g=doorSeg(o);drag.grab=(g.o==='h'?m[0]:m[1])-g.a}
  renderDraw();selPanel()}
function moveDrag(e,m){
  const F=FL(),d=drag,o=selObj(),dx=m[0]-d.m0[0],dy=m[1]-d.m0[1];
  if(!d.moved&&Math.hypot(e.clientX-d.px0[0],e.clientY-d.px0[1])<5)return;d.moved=true;
  if(d.mode==='pan'){const k=d.k;ED.vb=[d.vb0[0]-(e.clientX-d.px0[0])*k,d.vb0[1]-(e.clientY-d.px0[1])*k,d.vb0[2],d.vb0[3]];applyVB();return}
  if(!o)return;const s=ED.sel,o0=d.o0;
  if(s.t==='ln'){lnDrag(F,s.key,d.l0,dx,dy,m);renderDraw();return}
  if(s.t==='eq'){const S=stp(2),ddx=snapTo(dx,S),ddy=snapTo(dy,S),q=d.e0;F.eqo=F.eqo||{};
    if(q.cu!=null){F.eqa[q.cu].x=q.u0[0]+ddx;F.eqa[q.cu].y=q.u0[1]+ddy}
    else if(q.au)F.eqo[s.key]={d:[q.p[0]-q.au[0]+ddx,q.p[1]-q.au[1]+ddy]};
    else F.eqo[s.key]=[q.p[0]+ddx,q.p[1]+ddy];
    renderDraw();return}
  const W=+F.W,D=+F.D,ox=+F.ox,oy=+F.oy;
  if(s.t==='room'){const R=stp(0);
    if(d.mode==='move'){const w=+o0.w,dd=+o0.d;let nx=snapTo(+o0.x+dx,R,ox),ny=snapTo(+o0.y+dy,R,oy);nx=Math.max(ox,Math.min(ox+W-w,nx));ny=Math.max(oy,Math.min(oy+D-dd,ny));
      o.x=nx;o.y=ny;const ddx=nx-(+o0.x),ddy=ny-(+o0.y);
      for(const [j,q] of d.doors){F.doors[j].x=+q.x+ddx;F.doors[j].y=+q.y+ddy}
      for(const [j,q] of d.furn){F.furn[j].x=+q.x+ddx;F.furn[j].y=+q.y+ddy}
      for(const [j,q] of d.eqa||[]){F.eqa[j].x=+q.x+ddx;F.eqa[j].y=+q.y+ddy}}
    else{const h=d.mode.slice(2);let x0=+o0.x,y0=+o0.y,x1=x0+(+o0.w),y1=y0+(+o0.d);const mn=Math.max(R,455);
      if(h.includes('w'))x0=Math.max(ox,Math.min(x1-mn,snapTo(x0+dx,R,ox)));if(h.includes('e'))x1=Math.min(ox+W,Math.max(x0+mn,snapTo(x1+dx,R,ox)));
      if(h.includes('s'))y0=Math.max(oy,Math.min(y1-mn,snapTo(y0+dy,R,oy)));if(h.includes('n'))y1=Math.min(oy+D,Math.max(y0+mn,snapTo(y1+dy,R,oy)));
      o.x=x0;o.y=y0;o.w=x1-x0;o.d=y1-y0}}
  if(s.t==='op'){const S=stp(1);
    if(d.mode==='move'){const f=nearFace(F,m);if(f.s!==o.s){o.s=f.s;d.grab=(+o.w)/2}
      o.at=Math.max(0,Math.min(f.L-(+o.w),snapTo(alongF(f,m)-d.grab,S)))}
    else{const f=faces(F).find(q=>q.s===o.s),a=snapTo(alongF(f,m),S),A=+o0.at,B=A+(+o0.w);
      if(d.mode==='h:a'){const na=Math.max(0,Math.min(B-300,a));o.at=na;o.w=B-na}else{o.w=Math.max(300,Math.min(f.L,a)-A)}}}
  if(s.t==='door'){const S=stp(1);
    if(d.mode==='move'){const p=nearPart(F,m);if(!p)return;const w=+o.w;
      if(p.o==='h'&&!/[NS]/.test(o.dir))o.dir='N';if(p.o==='v'&&!/[EW]/.test(o.dir))o.dir='E';
      const v=p.o==='h'?m[0]:m[1],a=Math.max(p.a,Math.min(p.b-w,snapTo(v-d.grab,S)));
      if(p.o==='h'){o.x=a;o.y=p.c}else{o.x=p.c;o.y=a}}
    else{const g=doorSeg(o0),v=snapTo(g.o==='h'?m[0]:m[1],S);
      if(d.mode==='h:b')o.w=Math.max(500,Math.min(1800,v-g.a));
      else{const na=Math.max(g.b-1800,Math.min(g.b-500,v));o.w=g.b-na;if(g.o==='h')o.x=na;else o.y=na}}}
  if(s.t==='furn'){const S=stp(2);
    if(d.mode==='move'){o.x=snapTo(+o0.x+dx,S);o.y=snapTo(+o0.y+dy,S)}
    else if(d.mode==='h:sz'){const q=furnFoot(o0),q90=((+o0.r||0)%180+180)%180===90;const W2=Math.max(200,snapTo(q.W+dx,S)),D2=Math.max(200,snapTo(q.D-dy,S));
      o.x=q.x0+W2/2;o.y=q.y1-D2/2;if(q90){o.w=D2;o.d=W2}else{o.w=W2;o.d=D2}}}
  renderDraw()}
function endDrag(e){
  const d=drag;drag=null;if(!d)return;
  if(d.mode==='pan'){if(!d.moved&&ED.sel){ED.sel=null;renderDraw();selPanel()}return}
  if(d.mode==='h:rot'){rotSel();return}
  if(d.moved){changed(ED.sel&&ED.sel.t!=='eq'&&ED.sel.t!=='ln');selPanel()}}
function lnDrag(F,key,l0,dx,dy,m){const S=Math.max(stp(2),10),P=l0.pts.map(p=>[...p]),n=P.length,h=l0.h,k=+h.slice(1),tolA=Math.max(120,12*mpp());
  let Q;
  if(h[0]==='c'){let x=snapTo(P[k][0]+dx,S),y=snapTo(P[k][1]+dy,S);for(const j of [k-1,k+1].filter(j=>j>=0&&j<n)){if(Math.abs(x-P[j][0])<tolA)x=P[j][0];if(Math.abs(y-P[j][1])<tolA)y=P[j][1]}P[k]=[x,y];Q=P}
  else{const a=P[k],b=P[k+1],hz=Math.abs(a[1]-b[1])<1,vt=Math.abs(a[0]-b[0])<1;let ex=snapTo(dx,S),ey=snapTo(dy,S);if(hz&&!vt)ex=0;else if(vt&&!hz)ey=0;
    if(l0.user&&(hz||vt||n===2)){if(!hz&&!vt){ex=snapTo(dx,S);ey=snapTo(dy,S)}P[k]=[a[0]+ex,a[1]+ey];P[k+1]=[b[0]+ex,b[1]+ey];Q=P}
    else if(!hz&&!vt){P.splice(k+1,0,[snapTo((a[0]+b[0])/2+dx,S),snapTo((a[1]+b[1])/2+dy,S)]);Q=P}
    else{const A=[a[0]+ex,a[1]+ey],B=[b[0]+ex,b[1]+ey];Q=[...P.slice(0,k+1),A,B,...P.slice(k+1)];
      if(k>0){Q.splice(k,1)}if(k+2<n){Q.splice(Q.indexOf(B)+1,1)}}}
  Q=simpl(Q);if(Q.length<2)Q=[P[0],P[n-1]];
  if(l0.user){F.eqln[l0.cu].pts=Q.map(p=>[Math.round(p[0]),Math.round(p[1])]);return}
  F.eqr=F.eqr||{};F.eqr[key]=Q.slice(1,-1).map(p=>[Math.round(p[0]),Math.round(p[1])])}
function rotSel(){const o=selObj();if(!o||ED.sel.t!=='furn')return;o.r=(((+o.r||0)+90)%360);changed(true);selPanel()}
function curVB(){return ED.vb||ED.box||[0,0,1000,1000]}
function applyVB(){const s=svgEl();if(s){const v=curVB();s.setAttribute('viewBox',v.join(' '));drawOverlay(s)}}
function zoomAt(f,cx,cy){const v=curVB();ED.vb=[cx-(cx-v[0])*f,cy-(cy-v[1])*f,v[2]*f,v[3]*f];applyVB()}
function zoomBtn(f){const v=curVB();zoomAt(f,v[0]+v[2]/2,v[1]+v[3]/2)}
function drawOverlay(svg){
  svg.querySelector('#ovl')?.remove();if(!ED.on)return;
  const o=selObj();if(!o)return;const k=mpp(),F=FL(),s=ED.sel,NS='http://www.w3.org/2000/svg';
  const g=document.createElementNS(NS,'g');g.id='ovl';
  const add=(tag,at)=>{const e=document.createElementNS(NS,tag);for(const a in at)e.setAttribute(a,at[a]);g.appendChild(e);return e};
  const ac='#e0531f',lw=2*k;
  if(s.t==='room'){add('rect',{x:+o.x,y:-(+o.y+(+o.d)),width:+o.w,height:+o.d,fill:'rgba(224,83,31,.08)',stroke:ac,'stroke-width':lw});
    const t=add('text',{x:+o.x+(+o.w)/2,y:-(+o.y)-8*k,'font-size':13*k,'text-anchor':'middle',fill:ac,'font-weight':700});t.textContent=`${fmt(+o.w)} × ${fmt(+o.d)}`}
  if(s.t==='op'){const e=opEnds(F,o);if(e){add('line',{x1:e[0][0],y1:-e[0][1],x2:e[1][0],y2:-e[1][1],stroke:ac,'stroke-width':6*k,'stroke-opacity':.55,'stroke-linecap':'round'});
    const n=e[2].n,mid=[(e[0][0]+e[1][0])/2+n[0]*(+P.t/2+22*k),(e[0][1]+e[1][1])/2+n[1]*(+P.t/2+22*k)];const t=add('text',{x:mid[0],y:-mid[1],'font-size':13*k,'text-anchor':'middle','dominant-baseline':'central',fill:ac,'font-weight':700});t.textContent=`W${fmt(+o.w)}`}}
  if(s.t==='door'){const e=drEnds(o);add('line',{x1:e[0][0],y1:-e[0][1],x2:e[1][0],y2:-e[1][1],stroke:ac,'stroke-width':6*k,'stroke-opacity':.55,'stroke-linecap':'round'})}
  if(s.t==='eq'){if(o.rect){const [x,y,w,h]=o.rect;add('rect',{x:x-40,y:-(y+h+40),width:w+80,height:h+80,fill:'rgba(224,83,31,.08)',stroke:ac,'stroke-width':lw})}
    else add('circle',{cx:o.p[0],cy:-o.p[1],r:Math.max(o.r||200,14*k)+60,fill:'rgba(224,83,31,.1)',stroke:ac,'stroke-width':lw})}
  if(s.t==='ln'){add('polyline',{points:o.pts.map(p=>p[0]+','+(-p[1])).join(' '),fill:'none',stroke:ac,'stroke-width':6*k,'stroke-opacity':.45,'stroke-linejoin':'round','stroke-linecap':'round'})}
  if(s.t==='furn'){const q=furnFoot(o);add('rect',{x:q.x0,y:-q.y1,width:q.W,height:q.D,fill:'rgba(224,83,31,.08)',stroke:ac,'stroke-width':lw});
    const t=add('text',{x:(q.x0+q.x1)/2,y:-q.y1-8*k,'font-size':13*k,'text-anchor':'middle',fill:ac,'font-weight':700});t.textContent=`${fmt(q.W)} × ${fmt(q.D)}`}
  for(const [id,p] of handlesOf()){
    if(id==='rot'){add('circle',{cx:p[0],cy:-p[1],r:11*k,fill:'#fff',stroke:ac,'stroke-width':lw});const t=add('text',{x:p[0],y:-p[1],'font-size':15*k,'text-anchor':'middle','dominant-baseline':'central',fill:ac});t.textContent='↻';continue}
    if(id[0]==='s'&&s.t==='ln'){add('rect',{x:p[0]-6*k,y:-p[1]-6*k,width:12*k,height:12*k,fill:ac,stroke:'#fff','stroke-width':k*1.5});continue}
    add('circle',{cx:p[0],cy:-p[1],r:8*k,fill:'#fff',stroke:ac,'stroke-width':lw})}
  svg.appendChild(g)}
function renderPlan(){
  const v=VIEWS[tab](),bk=tab+':'+(tab==='eq'?ev:fi);if(tab==='eq'){ED.eqh=EQH.slice();ED.eql=EQL.slice()}
  if(ED.boxFi!==bk){ED.vb=null;ED.sel=null;ED.box=null;setTimeout(selPanel,0)}
  if(!drag||!ED.box){const b=primBounds(v.o),pad=900;ED.box=[b.x0-pad,-(b.y1+pad),b.x1-b.x0+2*pad,b.y1-b.y0+2*pad];ED.boxFi=bk}
  const B=ED.box;$('planBox').innerHTML=svgOf(v.o,{sc:100,box:{x0:B[0]+900,x1:B[0]+B[2]-900,y0:-(B[1]+B[3])+900,y1:-B[1]-900},pad:900});
  const s=svgEl();s.style.touchAction='none';applyVB()}
const pb=$('planBox');
pb.addEventListener('pointerdown',e=>{if(!eTab()||e.button>0)return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===2){drag=null;const [a,b]=[...ptrs.values()];pinch={d0:Math.hypot(a[0]-b[0],a[1]-b[1]),vb0:[...curVB()],c:toM({clientX:(a[0]+b[0])/2,clientY:(a[1]+b[1])/2})};return}
  if(ptrs.size>2)return;try{pb.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();startDrag(e,toM(e))});
pb.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d>10){const f=pinch.d0/d,v=pinch.vb0,cx=pinch.c[0],cy=-pinch.c[1];ED.vb=[cx-(cx-v[0])*f,cy-(cy-v[1])*f,v[2]*f,v[3]*f];applyVB()}return}
  if(drag&&drag.id===e.pointerId)moveDrag(e,toM(e))});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(drag&&drag.id===e.pointerId)endDrag(e)};
pb.addEventListener('pointerup',up);pb.addEventListener('pointercancel',up);
pb.addEventListener('wheel',e=>{if(!eTab())return;e.preventDefault();const m=toM(e);zoomAt(e.deltaY>0?1.15:1/1.15,m[0],-m[1])},{passive:false});
/* selection panel */
function selPanel(){
  const el=$('selp'),o=selObj();if(!o||!eTab()){el.hidden=true;el.innerHTML='';return}
  const s=ED.sel,j=s.j,F=FL(),b=(id,l,c='')=>`<button class="sm ${c}" data-sa="${id}">${l}</button>`;
  let h='';
  if(s.t==='eq'){const cu=o.cu!=null,u=cu?F.eqa[o.cu]:null,ov=(F.eqo||{})[o.key]!=null;
    const nm={riser:'立て管（PS）',meter:'量水器',outlet:'公共桝への接続',heater:'給湯器',ub:'ユニットバス',kit:'キッチン'}[o.k]||eqName(o.c,o.k,o.lab);
    let f='';
    if(cu&&o.c==='e'){const ix=Math.max(0,EQADD.e.findIndex(a=>a[0]===u.k&&a[1]===(u.lab||'')));f=`<div class="sg">${selQ('ek','種類',ix,EQADD.e.map((a,i)=>[i,a[2]]))}</div>`}
    if(cu&&o.c==='m'&&o.k==='VF')f=`<div class="sg">${numQ('q','風量 m³/h（空欄で自動）',u.q||'')}</div>`;
    if(!cu&&o.k==='VF')f=`<div class="sg"><span class="hint">風量 ${o.q} m³/h（自動）</span></div>`;
    h=`<b>${esc(nm)}${cu?'（追加分）':''}</b>${f}<div class="row">${cu&&o.c==='p'?b('rot','90°回す'):''}${!cu&&ov?b('rst','元の位置に戻す'):''}${o.fixed?'':b('del','削除','danger')}</div>`}
  if(s.t==='ln'){const u=o.user?F.eqln[o.cu]:null,cat=ecat(),kx=u?Math.max(0,LNADD[cat].findIndex(q=>q[0]===u.c&&(q[2]||0)===(+u.d||0))):0;
    h=`<b>${esc(o.nm||'配管・配線')}</b><div class="sg">${u&&LNADD[cat].length>1?selQ('lk','種類',kx,LNADD[cat].map((q,i)=>[i,q[1]])):''}<span class="hint">■を引くとその区間が平行に動きます。○を引くと曲がり角${u?'や端':''}が動きます。</span></div><div class="row">${b('ladd','曲がり角を足す')}${o.pts.length>2?b('lcut','曲がり角を1つ減らす'):''}${u?'':b('lstr','まっすぐつなぐ')}${o.cust?b('lrst','自動の経路に戻す'):''}${u?b('ldel','削除','danger'):''}</div>`}
  if(s.t==='room')h=`<b>部屋</b><div class="sg">${txt(`f.rooms.${j}.n`,'名前',o.n)}${num(`f.rooms.${j}.w`,'幅',o.w)}${num(`f.rooms.${j}.d`,'奥行',o.d)}</div><div class="row">${b('dup','複製')}${b('del','削除','danger')}</div>`;
  if(s.t==='op')h=`<b>外壁の開口（${SIDE_JA[o.s]}面）</b><div class="sg">${sel(`f.ops.${j}.k`,'種類',o.k,Object.entries(OPK))}${num(`f.ops.${j}.w`,'幅',o.w)}${num(`f.ops.${j}.h`,'高さ',o.h)}${num(`f.ops.${j}.sill`,'床から',o.sill)}</div><div class="row">${b('dup','複製')}${b('del','削除','danger')}</div>`;
  if(s.t==='door')h=`<b>室内ドア</b><div class="sg">${num(`f.doors.${j}.w`,'幅',o.w)}</div><div class="row">${b('flip','開く向きを反転')}${b('hinge','吊元を反対に')}${b('del','削除','danger')}</div>`;
  if(s.t==='furn')h=`<b>家具</b><div class="sg">${sel(`f.furn.${j}.k`,'種類',o.k,Object.entries(FURN).map(([k,v])=>[k,v[0]]))}${num(`f.furn.${j}.w`,'幅',furnWD(o)[0])}${num(`f.furn.${j}.d`,'奥行',furnWD(o)[1])}</div><div class="row">${b('rot','90°回す')}${b('dup','複製')}${b('del','削除','danger')}</div>`;
  el.innerHTML=h+`<button class="x cl" data-sa="close" aria-label="閉じる">×</button>`;el.hidden=false}
const selQ=(k,label,v,opts)=>`<label class="f"><span>${label}</span><select data-q="${k}">${opts.map(([a,b])=>`<option value="${a}"${a==v?' selected':''}>${b}</option>`).join('')}</select></label>`;
const numQ=(k,label,v)=>`<label class="f"><span>${label}</span><input data-q="${k}" type="number" inputmode="decimal" step="10" value="${esc(v)}"></label>`;
$('selp').addEventListener('input',e=>{const q=e.target.dataset.q;if(q==='lk'){const o=selObj(),F=FL();if(!o||!o.user)return;const a=LNADD[ecat()][+e.target.value],u=F.eqln[o.cu];u.c=a[0];if(a[2])u.d=a[2];else delete u.d;changed(false);selPanel();return}
  if(q){const o=selObj(),F=FL();if(!o||o.cu==null)return;const u=F.eqa[o.cu];
    if(q==='ek'){const a=EQADD.e[+e.target.value];u.k=a[0];u.lab=a[1]}if(q==='q'){const v=e.target.value;if(v===''||!(+v>0))delete u.q;else u.q=+v}
    clearTimeout(rT);rT=setTimeout(()=>{render();selPanel()},80);clearTimeout(hT);hT=setTimeout(()=>{commit();stats()},600);return}
  const k=e.target.dataset.k;if(!k)return;setK(k,e.target.value);if(/\.furn\.\d+\.k$/.test(k)){const o=selObj();delete o.w;delete o.d}clearTimeout(rT);rT=setTimeout(render,80);clearTimeout(hT);hT=setTimeout(()=>{commit();editor();stats()},600)});
$('selp').addEventListener('change',e=>{if(e.target.tagName==='SELECT')selPanel()});
$('selp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.sa,s=ED.sel,o=selObj(),F=FL();if(!o&&a!=='close')return;
  if(s&&s.t==='ln'){F.eqr=F.eqr||{};
    if(a==='close'){ED.sel=null;renderDraw();selPanel();return}
    const setP=q=>{if(o.user)F.eqln[o.cu].pts=q;else F.eqr[o.key]=q.slice(1,-1)};
    if(a==='ldel'&&o.user){F.eqln.splice(o.cu,1);ED.sel=null;changed(false);selPanel();return}
    if(a==='ladd'){const P=o.pts.map(p=>[...p]);let bk=0,bl=-1;for(let j=0;j+1<P.length;j++){const l=Math.hypot(P[j+1][0]-P[j][0],P[j+1][1]-P[j][1]);if(l>bl){bl=l;bk=j}}
      const A=P[bk],B=P[bk+1],M=[Math.round((A[0]+B[0])/2),Math.round((A[1]+B[1])/2)];P.splice(bk+1,0,M);setP(P);changed(false);selPanel();return}
    if(a==='lrst'){delete F.eqr[o.key]}
    if(a==='lstr'){F.eqr[o.key]=[]}
    if(a==='lcut'&&o.user){const q=o.pts.map(p=>[...p]);let bi=1,bl=1e18;for(let j=1;j+1<q.length;j++){const a2=q[j-1],p=q[j],c2=q[j+1],l=Math.hypot(a2[0]-p[0],a2[1]-p[1])+Math.hypot(c2[0]-p[0],c2[1]-p[1])-Math.hypot(c2[0]-a2[0],c2[1]-a2[1]);if(l<bl){bl=l;bi=j}}q.splice(bi,1);F.eqln[o.cu].pts=q}
    else if(a==='lcut'){const q=o.pts.slice(1,-1);let bi=0,bl=1e18;q.forEach((p,j)=>{const a2=o.pts[j],c2=o.pts[j+2],l=Math.hypot(a2[0]-p[0],a2[1]-p[1])+Math.hypot(c2[0]-p[0],c2[1]-p[1])-Math.hypot(c2[0]-a2[0],c2[1]-a2[1]);if(l<bl){bl=l;bi=j}});q.splice(bi,1);F.eqr[o.key]=q}
    changed(false);selPanel();return}
  if(s&&s.t==='eq'){
    if(a==='close'){ED.sel=null;renderDraw();selPanel();return}
    if(a==='rst'){delete F.eqo[o.key];changed(false);selPanel();return}
    if(a==='del'){if(o.cu!=null)F.eqa.splice(o.cu,1);else (F.eqo||(F.eqo={}))[o.key]=0;ED.sel=null;changed(false);selPanel();return}
    if(a==='rot'&&o.cu!=null){const u=F.eqa[o.cu];u.r=((+u.r||0)+90)%360;changed(false);selPanel()}
    return}
  const L=s&&(s.t==='room'?F.rooms:s.t==='op'?F.ops:s.t==='door'?F.doors:F.furn);
  if(a==='close'){ED.sel=null;renderDraw();selPanel();return}
  if(a==='del'){L.splice(s.j,1);ED.sel=null;changed(true);selPanel();return}
  if(a==='dup'){const c=clone(o);if(s.t==='room'){c.x=Math.min(+F.ox+(+F.W)-(+c.w),+c.x+455);c.n=c.n+'2'}else if(s.t==='op'){c.at=Math.min(faces(F).find(q=>q.s===c.s).L-(+c.w),+c.at+(+c.w)+300)}else{c.x=+c.x+300;c.y=+c.y-300}L.push(c);ED.sel={t:s.t,j:L.length-1};changed(true);selPanel();return}
  if(a==='flip'){o.dir={N:'S',S:'N',E:'W',W:'E'}[o.dir]||'N';changed(true);return}
  if(a==='hinge'){o.hr=o.hr?0:1;changed(true);return}
  if(a==='rot')rotSel()});
/* adding */
function viewC(){const v=curVB();return [v[0]+v[2]/2,-(v[1]+v[3]/2)]}
function addItem(kind,fk){
  const F=FL(),c=viewC(),ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D;
  if(kind==='room'){const w=2730,d=3640,x=Math.max(ox,Math.min(ox+W-w,snapTo(c[0]-w/2,455,ox))),y=Math.max(oy,Math.min(oy+D-d,snapTo(c[1]-d/2,455,oy)));F.rooms.push({n:'部屋',x,y,w,d});ED.sel={t:'room',j:F.rooms.length-1}}
  if(kind==='op'){const f=nearFace(F,c),w=1690,at=Math.max(0,Math.min(f.L-w,snapTo(alongF(f,c)-w/2,50)));(F.ops||(F.ops=[])).push({s:f.s,at,w,h:1100,sill:900,k:'win'});ED.sel={t:'op',j:F.ops.length-1}}
  if(kind==='door'){const p=nearPart(F,c);if(!p){msg('ドアを置ける間仕切りがありません。先に部屋を足してください');return}const w=Math.min(800,p.b-p.a),v=p.o==='h'?c[0]:c[1],a=Math.max(p.a,Math.min(p.b-w,snapTo(v-w/2,50)));
    (F.doors||(F.doors=[])).push(p.o==='h'?{x:a,y:p.c,w,dir:'N'}:{x:p.c,y:a,w,dir:'E'});ED.sel={t:'door',j:F.doors.length-1}}
  if(kind==='furn'){(F.furn||(F.furn=[])).push({k:fk,x:snapTo(c[0],50),y:snapTo(c[1],50),r:0});ED.sel={t:'furn',j:F.furn.length-1}}
  changed(true);selPanel()}
function addEq(ix){const c=ecat(),a=(EQADD[c]||[])[ix];if(!a)return;const F=FL(),m=viewC(),S=50;
  (F.eqa||(F.eqa=[])).push({c,k:a[0],lab:a[1],x:snapTo(m[0],S),y:snapTo(m[1],S),r:0});ED.sel={t:'eq',key:'u:'+(F.eqa.length-1)};changed(false);setTimeout(selPanel,150)}
function addLn(ix){const c=ecat(),a=(LNADD[c]||[])[ix];if(!a)return;const F=FL(),m=viewC(),S=50,x=snapTo(m[0],S),y=snapTo(m[1],S);
  (F.eqln||(F.eqln=[])).push({c:a[0],d:a[2]||undefined,pts:[[x-1000,y],[x+1000,y]]});ED.sel={t:'ln',key:'L:'+(F.eqln.length-1)};changed(false);setTimeout(selPanel,150)}
function resetEq(){const c=ecat(),F=FL(),pre={e:/^e:/,p:/^(fx:|p:)/,m:/^m:/}[c];F.eqo=Object.fromEntries(Object.entries(F.eqo||{}).filter(([k])=>!pre.test(k)));
  F.eqa=(F.eqa||[]).filter(u=>u.c!==c);const rp={e:/^r:wire/,p:/^r:p[wdh]:/,m:/^r:duct/}[c];F.eqln=(F.eqln||[]).filter(u=>!LNADD[c].some(q=>q[0]===u.c));F.eqr=Object.fromEntries(Object.entries(F.eqr||{}).filter(([k])=>!rp.test(k)));ED.sel=null;changed(false);selPanel()}
addEventListener('keydown',e=>{if(!eTab()||!ED.sel||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();$('selp').querySelector('[data-sa="del"]')?.click()}
  if(e.key==='Escape'){ED.sel=null;renderDraw();selPanel()}
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(ar&&ED.sel.t==='ln')return;
  if(ar){const o=selObj(),s=ED.sel,F=FL();e.preventDefault();const k=e.shiftKey?10:1;
    if(s.t==='eq'){const F=FL(),S=stp(2)*k,q=o;F.eqo=F.eqo||{};
      if(q.cu!=null){F.eqa[q.cu].x=+F.eqa[q.cu].x+ar[0]*S;F.eqa[q.cu].y=+F.eqa[q.cu].y+ar[1]*S}
      else if(q.au)F.eqo[q.key]={d:[q.p[0]-q.au[0]+ar[0]*S,q.p[1]-q.au[1]+ar[1]*S]};
      else F.eqo[q.key]=[q.p[0]+ar[0]*S,q.p[1]+ar[1]*S];renderDraw();clearTimeout(hT);hT=setTimeout(commit,500);return}
    if(s.t==='room'||s.t==='furn'){const S=s.t==='room'?stp(0):stp(2);o.x=+o.x+ar[0]*S*k;o.y=+o.y+ar[1]*S*k}
    if(s.t==='op'){const f=faces(F).find(q=>q.s===o.s),dd=(ar[0]*f.u[0]+ar[1]*f.u[1])||(ar[0]+ar[1]);o.at=Math.max(0,Math.min(f.L-(+o.w),+o.at+dd*stp(1)*k))}
    if(s.t==='door'){const g=doorSeg(o),dd=g.o==='h'?ar[0]:ar[1];if(g.o==='h')o.x=+o.x+dd*stp(1)*k;else o.y=+o.y+dd*stp(1)*k}
    changed(false)}});

/* ---------- 3D ---------- */
let R=null,scene,cam,ctl,grp,exg=null,lights;
const M=v=>v/1000;
function mats(){
  return {
    wall:new THREE.MeshStandardMaterial({color:0xeeeae3,roughness:.9}),
    conc:new THREE.MeshStandardMaterial({color:0xb9b6b0,roughness:1}),
    roof:new THREE.MeshStandardMaterial({color:0x4a5056,roughness:.7,metalness:.2}),
    glass:new THREE.MeshStandardMaterial({color:0x8fb8cc,roughness:.1,metalness:.1,transparent:true,opacity:.45}),
    door:new THREE.MeshStandardMaterial({color:0x7a5a3c,roughness:.8}),
    part:new THREE.MeshStandardMaterial({color:0xf7f5f1,roughness:.9}),
    stair:new THREE.MeshStandardMaterial({color:0xb88a5a,roughness:.8}),
    ldk:new THREE.MeshStandardMaterial({color:0xc9a77c,roughness:.8}),rm:new THREE.MeshStandardMaterial({color:0xd8bf98,roughness:.8}),
    wet:new THREE.MeshStandardMaterial({color:0xdfe6ea,roughness:.6}),ent:new THREE.MeshStandardMaterial({color:0x9a958c,roughness:1}),st:new THREE.MeshStandardMaterial({color:0xb88a5a,roughness:.8}),
    furn:new THREE.MeshStandardMaterial({color:0xa98c6c,roughness:.85}),fix:new THREE.MeshStandardMaterial({color:0xf4f6f7,roughness:.4}),
    line:new THREE.LineBasicMaterial({color:0x2a2a2a,transparent:true,opacity:.55})
  };
}
let MT=null;
function addMesh(g,geo,mat,edges=true){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;if(edges)m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),MT.line));g.add(m);return m}
function box(g,x0,y0,z0,x1,y1,z1,mat,edges){ // plan mm coords -> three
  const geo=new THREE.BoxGeometry(M(x1-x0),M(z1-z0),M(y1-y0));const m=addMesh(g,geo,mat,edges);
  m.position.set(M((x0+x1)/2),M((z0+z1)/2),-M((y0+y1)/2));return m}
function hexa(g,quad,th,mat){ // quad: 4 [x,y,z] underside, CCW from above
  const v=[...quad.map(([x,y,z])=>[M(x),M(z),-M(y)]),...quad.map(([x,y,z])=>[M(x),M(z+th),-M(y)])];
  const F=[[4,5,6],[4,6,7],[0,2,1],[0,3,2],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  const pos=[];for(const f of F)for(const i of f)pos.push(...v[i]);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  return addMesh(g,geo,mat)}
function build(opts={}){
  MT=MT||mats();
  const g=new THREE.Group(),t=+P.t,ti=+P.ti,n=P.floors.length;
  const upTo=opts.upTo??n-1,roof=opts.roof??true;
  const F0=P.floors[0];
  box(g,+F0.ox-t/2,+F0.oy-t/2,0,+F0.ox+(+F0.W)+t/2,+F0.oy+(+F0.D)+t/2,+P.base,MT.conc);
  P.floors.forEach((F,i)=>{
    if(i>upTo)return;
    const z0=flz(P,i),h=+F.h,cut=opts.cutAt!=null&&i===upTo?opts.cutAt:null;
    // slab
    box(g,+F.ox+t/2,+F.oy+t/2,z0-200,+F.ox+(+F.W)-t/2,+F.oy+(+F.D)-t/2,z0,MT.conc,false);
    for(const r of F.rooms){const k=roomKind(r.n);box(g,+r.x,+r.y,z0,+r.x+(+r.w),+r.y+(+r.d),z0+12,MT[k]||MT.rm,false)}
    furnish3d(g,P,i,z0,cut);
    // walls
    for(const f of faces(F)){
      const a0=f.s==='S'||f.s==='N'?-t/2:t/2,a1=f.s==='S'||f.s==='N'?f.L+t/2:f.L-t/2;
      const topAt=a=>cut!=null?cut:faceTop(P,i,f,a)-z0;
      const s=new THREE.Shape();s.moveTo(M(a0),0);s.lineTo(M(a1),0);
      const pts=[[a1,topAt(a1)]];
      if(cut==null&&i===n-1&&P.roof.type==='gable'&&((P.roof.ridge==='x')!==(f.s==='S'||f.s==='N')))pts.push([f.L/2,topAt(f.L/2)]);
      pts.push([a0,topAt(a0)]);for(const [a,z] of pts)s.lineTo(M(a),M(z));
      const ops=(F.ops||[]).filter(o=>o.s===f.s);
      for(const o of ops){const x0=Math.max(+o.at,a0+1),x1=Math.min(+o.at+(+o.w),a1-1),y0=Math.max(+o.sill,1),y1=Math.min(+o.sill+(+o.h),(cut??h)-1);if(x1<=x0||y1<=y0)continue;
        const hp=new THREE.Path();hp.moveTo(M(x0),M(y0));hp.lineTo(M(x1),M(y0));hp.lineTo(M(x1),M(y1));hp.lineTo(M(x0),M(y1));hp.lineTo(M(x0),M(y0));s.holes.push(hp)}
      const geo=new THREE.ExtrudeGeometry(s,{depth:M(t),bevelEnabled:false});
      const ex=new THREE.Vector3(f.u[0],0,-f.u[1]),ey=new THREE.Vector3(0,1,0),ez=new THREE.Vector3(f.n[0],0,-f.n[1]);
      const mtx=new THREE.Matrix4().makeBasis(ex,ey,ez);mtx.setPosition(M(f.A[0])-ez.x*M(t/2),M(z0),-M(f.A[1])-ez.z*M(t/2));
      geo.applyMatrix4(mtx);addMesh(g,geo,MT.wall);
      for(const o of ops){const top=+o.sill+(+o.h);if(cut!=null&&+o.sill>=cut)continue;
        const p=pt(f,+o.at+(+o.w)/2),isD=o.k==='door',hh=cut!=null?Math.min(top,cut)-(+o.sill):+o.h;
        const geo2=new THREE.BoxGeometry(M(+o.w),M(hh),M(isD?40:12));const m=addMesh(g,geo2,isD?MT.door:MT.glass,isD);
        m.position.set(M(p[0])+(isD?ez.x*M(t/2-40):0),M(z0+(+o.sill)+hh/2),-M(p[1])+(isD?ez.z*M(t/2-40):0));if(f.s==='E'||f.s==='W')m.rotation.y=Math.PI/2}
    }
    // partitions
    const ph=(cut??h)-200;
    for(const s of partsCut(F,ti)){if(s.o==='h')box(g,s.a,s.c-ti/2,z0,s.b,s.c+ti/2,z0+ph,MT.part);else box(g,s.c-ti/2,s.a,z0,s.c+ti/2,s.b,z0+ph,MT.part)}
    // stairs
    if(i<n-1)for(const r of F.rooms)if(/階段/.test(r.n||'')){
      const x=+r.x,y=+r.y,w=+r.w,d=+r.d,long=d>=w,len=long?d:w,k=Math.max(2,Math.round(h/200)),rise=h/k,run=len/k;
      for(let j=0;j<k;j++){const zt=z0+rise*(j+1);if(cut!=null&&zt>z0+cut+400)break;long?box(g,x+ti/2,y+run*j,zt-rise-60,x+w-ti/2,y+run*(j+1),zt,MT.stair,true):box(g,x+run*j,y+ti/2,zt-rise-60,x+run*(j+1),y+d-ti/2,zt,MT.stair,true)}
    }
    // exposed lower roof
    if(i<upTo||(i===upTo&&i<n-1&&cut==null)){}
  });
  // lower floor tops not covered by next floor
  for(let i=0;i<Math.min(upTo,n-1);i++){const F=P.floors[i],U=P.floors[i+1];if(+U.ox<=+F.ox&&+U.oy<=+F.oy&&+U.ox+(+U.W)>=+F.ox+(+F.W)&&+U.oy+(+U.D)>=+F.oy+(+F.D))continue;
    const z=flz(P,i)+(+F.h);box(g,+F.ox-t/2,+F.oy-t/2,z-200,+F.ox+(+F.W)+t/2,+F.oy+(+F.D)+t/2,z,MT.roof)}
  if(roof&&upTo===n-1){
    if(P.roof.type==='flat'){const F=P.floors[n-1],z=topZ(P);box(g,+F.ox+t/2,+F.oy+t/2,z-200,+F.ox+(+F.W)-t/2,+F.oy+(+F.D)-t/2,z,MT.roof)}
    else for(const q of roofPanels(P))hexa(g,q,150,MT.roof);
  }
  return g;
}
function init3d(){
  if(R)return true;
  if(!self.THREE){$('glBox').querySelector('.ph').textContent='3D表示の部品を読み込めませんでした。通信を確かめてから開き直してください。';return false}
  R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  R.outputEncoding=THREE.sRGBEncoding;
  $('glBox').appendChild(R.domElement);$('glBox').querySelector('.ph')?.remove();
  scene=new THREE.Scene();
  cam=new THREE.PerspectiveCamera(40,1,0.1,500);
  ctl=new THREE.OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*0.495;
  const hemi=new THREE.HemisphereLight(0xdfeaf5,0x6f7a5c,.75);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff3e2,1.15);sun.position.set(-14,22,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:80});scene.add(sun);
  const gnd=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x8d9a74,roughness:1}));gnd.rotation.x=-Math.PI/2;gnd.receiveShadow=true;gnd.name='gnd';scene.add(gnd);
  new ResizeObserver(size3d).observe($('glBox'));
  (function loop(){requestAnimationFrame(loop);if(tab!=='3d')return;ctl.update();R.render(scene,cam)})();
  return true;
}
function size3d(){if(!R)return;const b=$('glBox'),w=b.clientWidth,h=b.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function sky(){const dark=matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement.dataset.theme!=='light'||document.documentElement.dataset.theme==='dark';return dark?0x1d2733:0xcfe0ec}
/* ---------- 3D furniture & equipment ---------- */
let hiCut=false;
function mats2(){const S=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
  return {wood:S(0x9a7752),wood2:S(0x6f5136),fab:S(0x7f8c99),fab2:S(0x5d6b78),bed:S(0xf3f0ea),pil:S(0xffffff),blk:S(0x222428,{roughness:.4}),scr:S(0x111318,{roughness:.2,metalness:.3}),
    wht:S(0xf6f7f7,{roughness:.35}),met:S(0xd5d9dc,{roughness:.3,metalness:.5}),cab:S(0xe9e4dc,{roughness:.6}),top:S(0x8d9196,{roughness:.3}),wat:S(0xbcd8e6,{roughness:.1}),
    leaf:S(0x5a8a4c),pot:S(0x9c6b4e),lamp:S(0xfff6dc,{emissive:0xffe9b8,emissiveIntensity:.9}),ac:S(0xf2f3f3,{roughness:.4}),grey:S(0xb7babd,{roughness:.6})}}
let MF=null;
function furnish3d(g,P,i,z0,cut){
  MF=MF||mats2();const F=P.floors[i],ch=+F.ch||2400;
  const clip=(a,b)=>cut==null?[a,b]:(a>=cut?null:[a,Math.min(b,cut)]);
  // local box: rect in a frame at (ox,oy) rotated by ang (rad, CCW), z relative to floor
  const lb=(ox,oy,ang,lx0,ly0,lx1,ly1,za,zb,mat)=>{const z=clip(za,zb);if(!z||lx1<=lx0||ly1<=ly0)return;
    const geo=new THREE.BoxGeometry(M(lx1-lx0),M(z[1]-z[0]),M(ly1-ly0)),m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;
    const c=Math.cos(ang),s=Math.sin(ang),cx=(lx0+lx1)/2,cy=(ly0+ly1)/2;m.position.set(M(ox+cx*c-cy*s),M(z0+(z[0]+z[1])/2),-M(oy+cx*s+cy*c));m.rotation.y=ang;g.add(m);return m};
  const cy=(x,y,r,za,zb,mat,sx=1,sy=1)=>{const z=clip(za,zb);if(!z)return;const geo=new THREE.CylinderGeometry(M(r),M(r),M(z[1]-z[0]),24),m=new THREE.Mesh(geo,mat);m.scale.set(sx,1,sy);m.castShadow=true;m.position.set(M(x),M(z0+(z[0]+z[1])/2),-M(y));g.add(m)};
  const sp=(x,y,r,zc,mat)=>{if(cut!=null&&zc-r>=cut)return;const m=new THREE.Mesh(new THREE.SphereGeometry(M(r),18,12),mat);m.castShadow=true;m.position.set(M(x),M(z0+zc),-M(y));g.add(m)};
  // furniture
  for(const u of F.furn||[]){const [w,d]=furnWD(u),H=(FURN[u.k]||FURN.chair)[3],a=(+u.r||0)*Math.PI/180,X=+u.x,Y=+u.y,B=(lx0,ly0,lx1,ly1,za,zb,m)=>lb(X,Y,a,lx0,ly0,lx1,ly1,za,zb,m),w2=w/2,d2=d/2;
    const legs=(top,m,t=50,ins=40)=>{for(const sx of [-1,1])for(const sy of [-1,1])B(sx*(w2-ins)-(sx>0?t:0),sy*(d2-ins)-(sy>0?t:0),sx*(w2-ins)+(sx<0?t:0),sy*(d2-ins)+(sy<0?t:0),0,top,m)};
    switch(u.k){
      case 'bedS':case 'bedD':B(-w2,-d2,w2,d2,80,280,MF.wood);legs(80,MF.wood2,60,30);B(-w2+20,-d2+20,w2-20,d2-60,280,480,MF.bed);B(-w2,d2-60,w2,d2,0,900,MF.wood2);
        {const n=u.k==='bedD'?2:1,pw=(w-120)/n;for(let k=0;k<n;k++)B(-w2+60+k*pw+30,d2-480,-w2+60+(k+1)*pw-30,d2-130,480,580,MF.pil)}
        B(-w2+10,-d2+10,w2-10,d2*0.25,470,500,MF.fab);break;
      case 'sofa':B(-w2,-d2,w2,d2,60,380,MF.fab2);legs(60,MF.wood2,50,40);B(-w2+150,-d2+20,w2-150,d2-200,380,450,MF.fab);B(-w2,d2-200,w2,d2,60,Math.max(H,700),MF.fab2);B(-w2,-d2,-w2+150,d2-200,60,600,MF.fab2);B(w2-150,-d2,w2,d2-200,60,600,MF.fab2);break;
      case 'dtable':case 'ltable':case 'desk':B(-w2,-d2,w2,d2,H-30,H,u.k==='desk'?MF.cab:MF.wood);legs(H-30,MF.wood2,u.k==='ltable'?60:50,30);
        if(u.k==='dtable'){const nc=w>=1200?2:1;for(const sy of [-1,1])for(let k=0;k<nc;k++){const cx=nc>1?(k?w*0.25:-w*0.25):0,y0=sy*(d2+30),y1=sy*(d2+430),ya=Math.min(y0,y1),yb=Math.max(y0,y1),bk=sy>0?[yb-40,yb]:[ya,ya+40];
          B(cx-210,ya,cx+210,yb,420,450,MF.wood);for(const lx of [-180,150])for(const ly of [ya+20,yb-50])B(cx+lx,ly,cx+lx+30,ly+30,0,420,MF.wood2);B(cx-210,bk[0],cx+210,bk[1],450,820,MF.wood)}}
        if(u.k==='desk')B(-220,-d2-480,220,-d2-60,420,460,MF.fab2);
        break;
      case 'chair':B(-w2+20,-d2+20,w2-20,d2-20,420,460,MF.wood);legs(420,MF.wood2,35,30);B(-w2+20,d2-50,w2-20,d2-20,460,H,MF.wood);break;
      case 'tv':B(-w2,-d2,w2,d2,0,H,MF.wood2);{const sw=Math.min(w*0.85,1450),sh=sw*0.57;B(-sw/2,-15,sw/2,15,H+60,H+60+sh,MF.scr);B(-150,-80,150,80,H,H+60,MF.blk)}break;
      case 'shelf':B(-w2,-d2,w2,d2,0,H,MF.wood);for(let k=1;k<5;k++)B(-w2+20,-d2-1,w2-20,-d2+5,H*k/5-10,H*k/5+10,MF.wood2);break;
      case 'fridge':B(-w2,-d2,w2,d2,0,H,MF.met);B(-w2+20,-d2-8,w2-20,-d2,H*0.62,H*0.62+12,MF.grey);break;
      case 'closet':B(-w2,-d2,w2,d2,0,H,MF.cab);B(-4,-d2-6,4,-d2,0,H,MF.grey);break;
      case 'plant':{const r=Math.min(w,d)/2;cy(X,Y,r*0.55,0,380,MF.pot);sp(X,Y,r*0.95,Math.max(H-r,700),MF.leaf);cy(X,Y,25,380,Math.max(H-r,700),MF.wood2)}break;
      default:B(-w2,-d2,w2,d2,0,H,MF.wood)}}
  // fixtures (kitchen, bath, basin, washer, toilet) at the same place as the plumbing drawing
  let fx=[];try{fx=fixtures(P,i)}catch(_){}
  const AB=(r,za,zb,m,ins=0)=>lb(0,0,0,r[0]+ins,r[1]+ins,r[0]+r[2]-ins,r[1]+r[3]-ins,za,zb,m);
  for(const f of fx){const r=f.rect;
    if(f.k==='kit'&&r){AB(r,100,820,MF.cab);AB(r,0,100,MF.blk,40);AB(r,820,850,MF.top);
      lb(f.D[0],f.D[1],0,-300,-200,300,200,835,852,MF.met);
      const n=INW[f.sd]||[0,1],h=f.hood,ang=Math.atan2(n[1],n[0])-Math.PI/2;
      lb(h[0],h[1],ang,-300,-250,300,250,850,858,MF.blk);
      lb(h[0],h[1],ang,-350,-300,350,300,1900,2250,MF.met);
      // wall cabinets along the counter
      const L=Math.max(r[2],r[3]),along=Math.abs(n[1])>0.5,wc=[r[0]+r[2]/2+(along?0:-n[0]*(r[2]/2-175)),r[1]+r[3]/2+(along?-n[1]*(r[3]/2-175):0)];
      if(along)lb(wc[0],wc[1],0,-L/2,-175,L/2,175,1500,2250,MF.cab);else lb(wc[0],wc[1],0,-175,-L/2,175,L/2,1500,2250,MF.cab)}
    if(f.k==='ub'&&r){AB(r,0,30,MF.wht);const tub=[r[0]+40,r[1]+r[3]*0.45,r[2]-80,r[3]*0.55-40];AB(tub,0,550,MF.wht);AB(tub,380,555,MF.wat,70)}
    if(f.k==='lav'&&r){AB(r,100,800,MF.wht);AB(r,0,100,MF.grey,30);AB(r,800,850,MF.wht);cy(r[0]+r[2]/2,r[1]+r[3]/2,Math.min(r[2],r[3])*0.3,820,852,MF.wat)}
    if(f.k==='wm'&&r){AB(r,0,80,MF.wht);AB(r,30,1050,MF.wht,40);cy(r[0]+r[2]/2,r[1]+r[3]/2,170,1050,1056,MF.grey)}
    if(f.k==='wc'&&f.p){const n=f.n,ang=Math.atan2(n[1],n[0])-Math.PI/2;
      lb(f.p[0],f.p[1],ang,-220,20,220,220,380,800,MF.wht);lb(f.p[0],f.p[1],ang,-180,20,180,260,0,380,MF.wht);
      const c=[f.p[0]+n[0]*470,f.p[1]+n[1]*470],sx=Math.abs(n[0])>0.5?250/190:1,sy=Math.abs(n[0])>0.5?1:250/190;cy(c[0],c[1],190,0,400,MF.wht,sx,sy);cy(c[0],c[1],195,400,430,MF.wht,sx,sy)}}
  // electrical: lights on the ceiling, air conditioners on the wall
  let eh=[];try{elecPrims(P,i,false);eh=EQH.slice()}catch(_){}
  for(const h of eh){const [x,y]=h.p;
    if(h.k==='CL'||h.k==='WP')cy(x,y,h.k==='CL'?260:160,ch-60,ch,MF.lamp);
    if(h.k==='DL')cy(x,y,60,ch-12,ch,MF.lamp);
    if(h.k==='BL')lb(x,y,0,-90,-90,90,90,1900,2150,MF.lamp);
    if(h.k==='OUT'&&/AC/.test(h.lab||'')){const rm=F.rooms.find(q=>x>=+q.x&&x<=+q.x+(+q.w)&&y>=+q.y&&y<=+q.y+(+q.d));if(!rm)continue;
      const ds=[[x-(+rm.x),'W'],[+rm.x+(+rm.w)-x,'E'],[y-(+rm.y),'S'],[+rm.y+(+rm.d)-y,'N']].sort((p,q)=>p[0]-q[0])[0][1],n=INW[ds],ang=Math.atan2(n[1],n[0])-Math.PI/2;
      const wp=ds==='W'?[+rm.x,y]:ds==='E'?[+rm.x+(+rm.w),y]:ds==='S'?[x,+rm.y]:[x,+rm.y+(+rm.d)],onX=Math.abs(wp[0]-(+F.ox))<2||Math.abs(wp[0]-(+F.ox+(+F.W)))<2,onY=Math.abs(wp[1]-(+F.oy))<2||Math.abs(wp[1]-(+F.oy+(+F.D)))<2,ti=((ds==='W'||ds==='E')?onX:onY)?(+P.t/2):(+P.ti/2||50);
      lb(wp[0]+n[0]*ti,wp[1]+n[1]*ti,ang,-400,0,400,250,ch-350,ch-60,MF.ac);
      // outdoor unit on the ground outside the nearest exterior wall
      const nf=nearestFace(F,[x,y]),fo=nf.f.n,t=+P.t,op=nf.s.o==='h'?[x,nf.s.c+fo[1]*(t/2+250)]:[nf.s.c+fo[0]*(t/2+250),y],oa=Math.atan2(-fo[1],-fo[0])-Math.PI/2;
      lb(op[0],op[1],oa,-400,-150,400,150,-z0+150,-z0+700,MF.grey);lb(op[0],op[1],oa,-400,-150,400,150,-z0,-z0+150,MF.blk)}}
  // water heater outside (1F only)
  if(i===0){try{const D=plumbData(P),h=D.heater,hn=D.heaterN,a=Math.atan2(-hn[1],-hn[0])-Math.PI/2;lb(h[0],h[1],a,-350,-200,350,200,-z0+100,-z0+(P.eq.kheat==='gas'?800:1900),MF.wht);lb(h[0],h[1],a,-350,-200,350,200,-z0,-z0+100,MF.grey)}catch(_){}}
}
function render3d(){
  if(!init3d())return;
  if(grp){scene.remove(grp);grp.traverse(o=>{o.geometry?.dispose()})}
  const opt=mode==='all'?{}:{upTo:+mode,roof:false,cutAt:hiCut?null:1300};
  grp=build(opt);scene.add(grp);
  if(exg){scene.remove(exg);exg.traverse(o=>o.geometry?.dispose());exg=null}
  if(mode==='all'&&P.existing.length){exg=new THREE.Group();MT.exist=MT.exist||new THREE.MeshStandardMaterial({color:0xc9c5bd,roughness:.95,transparent:true,opacity:.8});for(const e of P.existing)box(exg,+e.x,+e.y,0,+e.x+(+e.w),+e.y+(+e.d),+(e.h||3500),MT.exist);scene.add(exg)}scene.background=new THREE.Color(sky());size3d();
  if(render3d.m!==mode){render3d.m=mode;camTo(lastCam)}
}
let lastCam='se';
function bbox(){const b=new THREE.Box3().setFromObject(grp);return b}
function camTo(k){
  if(!R||!grp)return;lastCam=k;const b=bbox(),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),r=Math.max(s.x,s.z,s.y)*1.25+4;
  const d={se:[1,.32,1],sw:[-1,.32,1],nw:[-1,.32,-1],ne:[1,.32,-1],top:[.55,1.5,.9]}[k];
  if(mode!=='all'&&k!=='top'){d[1]=.9}
  cam.position.set(c.x+d[0]*r*.8,Math.max(1.5,c.y*0.6+d[1]*r),c.z+d[2]*r);ctl.target.set(c.x,mode==='all'?c.y*0.7:M(flz(P,+mode)),c.z);ctl.update();
}

/* ---------- export ---------- */
function save(filename,data){
  if(!dl){msg('このページの表示ではファイルを保存できません。Claudeのアプリかブラウザで開いてください。');return}
  dl.save({filename,data}).then(()=>msg(`${filename} を書き出しました`)).catch(e=>{const c=e?.code;msg(c==='declined'?'保存を取りやめました':c==='host_unavailable'?'このアプリでは保存できません。ブラウザかPCで開いてください。':c==='rate_limited'?'少し待ってからもう一度押してください':'保存できませんでした')});
}
const toBlob=cv=>new Promise(r=>cv.toBlob(r,'image/png'));
const libs={};
function need(name,url){return libs[name]||(libs[name]=new Promise((ok,ng)=>{const sc=document.createElement('script');sc.src=url;sc.onload=()=>ok();sc.onerror=()=>{libs[name]=null;ng(new Error('load'))};document.head.appendChild(sc)}))}
const JSPDF='https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
async function makePDF(sh){
  await need('pdf',JSPDF);const {jsPDF}=self.jspdf;const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a3',compress:true});
  for(let i=0;i<sh.length;i++){if(i)doc.addPage('a3','landscape');msg(`PDFを作っています（${i+1}／${sh.length}枚）`);await new Promise(r=>setTimeout(r,0));
    const cv=sheetCanvas(sh[i],9.45);doc.addImage(cv.toDataURL('image/png'),'PNG',0,0,420,297,undefined,'FAST');cv.width=cv.height=0}
  return doc.output('blob');
}
const blobDXF=u8=>new Blob([u8],{type:'application/dxf'});
const svgPrint=v=>svgOf(v.o,{sc:v.sc,pad:v.sc*6,mono:true});
let busy=false;
$('exp').onclick=async e=>{
  const b=e.target.closest('button');if(!b||busy)return;const k=b.dataset.x,nm=(P.name||'plan').replace(/[\\/:*?"<>|]/g,'_');
  busy=true;try{
  if(k==='vsvg'||k==='vpng'||k==='vdxf'){const v=VIEWS[tab]();
    if(k==='vsvg')save(`${nm}_${v.name}.svg`,svgPrint(v));
    if(k==='vpng')save(`${nm}_${v.name}.png`,await toBlob(canvasOf(v.o,{sc:v.sc,pad:v.sc*6,ppmm:12,mono:true})));
    if(k==='vdxf'){save(`${nm}_${v.name}.dxf.txt`,blobDXF(dxfOf(v.o,v.sc)));msg('保存したファイル名の末尾の「.txt」を消すとCADで開けます（文字はShift_JIS）')}}
  if(k==='shsvg'){const s=curSheets()[shI];save(`${nm}_${s.no}_${s.name}.svg`,sheetSVG(s))}
  if(k==='shpng'){const s=curSheets()[shI];save(`${nm}_${s.no}_${s.name}.png`,await toBlob(sheetCanvas(s,9.45)))}
  if(k==='pdf'){const sh=curSheets();let pdf;try{pdf=await makePDF(sh)}catch(_){msg('PDFの部品を読み込めませんでした。通信を確かめてもう一度押してください');return}save(`${nm}_図面一式.pdf`,pdf)}
  if(k==='zip'){
    const sh=curSheets(),F=[];
    sh.forEach(s=>F.push({name:`図面_SVG/${s.no}_${s.name}.svg`,data:sheetSVG(s)}));
    P.floors.forEach((Fl,i)=>F.push({name:`CAD_DXF/${Fl.name}_平面図.dxf`,data:dxfOf(planView(i),100)}));
    SIDES.forEach(sd=>F.push({name:`CAD_DXF/${SIDE_JA[sd]}立面図.dxf`,data:dxfOf(elevPrims(P,sd),100)}));
    ['A','B'].forEach(a=>F.push({name:`CAD_DXF/${a}-${a}断面図.dxf`,data:dxfOf(sectionPrims(P,a),100)}));
    F.push({name:'CAD_DXF/配置図.dxf',data:dxfOf(sitePrims(P),200)});
    strViews(P).forEach(v=>F.push({name:`CAD_DXF/構造_${v.name}.dxf`,data:dxfOf(v.o(),100)}));
    eqViews(P).forEach(v=>F.push({name:`CAD_DXF/設備_${v.name}.dxf`,data:dxfOf(v.o(),100)}));
    F.push({name:'計算表/採光換気計算表.csv',data:dlCSV(P)});
    F.push({name:'計算表/壁量計算.csv',data:wallCSV(P)},{name:'計算表/N値計算.csv',data:nCSV(P)},{name:'計算表/シックハウス換気計算.csv',data:ventCSV(P)});
    const A=areas(P);F.push({name:'計算表/面積表.csv',data:'\ufeff'+[['項目','数値'],['敷地面積㎡',A.site.toFixed(2)],['建築面積㎡（既存含む）',(A.ba+A.exB).toFixed(2)],['延べ面積㎡（既存含む）',(A.fa+A.exF).toFixed(2)],...P.floors.map((Fl,i)=>[Fl.name+' 床面積㎡',A.floors[i].toFixed(2)]),['建ぺい率%',A.bcr.toFixed(2)],['容積率%',A.far.toFixed(2)]].map(r=>r.join(',')).join('\r\n')});
    F.push({name:'入力データ.json',data:JSON.stringify(P,null,1)});
    try{const pdf=await makePDF(sh);F.push({name:`${nm}_図面一式.pdf`,data:new Uint8Array(await pdf.arrayBuffer())})}catch(_){msg('PDFの部品を読み込めなかったので、PDFなしでまとめます')}
    save(`${nm}_図面一式.zip`,new Blob(zipStore(F),{type:'application/zip'}));
  }
  if(k==='glpng'&&R){R.render(scene,cam);save(`${nm}_パース.png`,await toBlob(R.domElement))}
  if(k==='stl'&&R){const ex=new THREE.STLExporter();const g=build();save(`${nm}.stl`,ex.parse(g,{binary:true}));g.traverse(o=>o.geometry?.dispose())}
  }finally{busy=false}
};

/* ---------- plans: save / open ---------- */
function plansUI(){
  const list=[...saved];if(!list.some(q=>q.id===P.id))list.unshift({id:P.id,name:P.name+'（未保存）'});
  $('planSel').innerHTML=list.map(q=>`<option value="${esc(q.id)}"${q.id===P.id?' selected':''}>${esc(q.name)}</option>`).join('');
}
async function loadList(){
  if(db&&uidU){
    const tm=setTimeout(()=>msg('保存した案の読み込みに時間がかかっています'),10000);
    try{const s=await db.collection('data/users/'+uidU).get();clearTimeout(tm);saved=s.docs.map(d=>{try{const v=d.data();return {id:v.id,name:v.name,json:v.json,at:v.at}}catch(_){return null}}).filter(Boolean).sort((a,b)=>b.at-a.at)}
    catch(_){clearTimeout(tm);msg('保存した案を読み込めませんでした')}
  }else{try{saved=JSON.parse(localStorage.getItem('arch-plans')||'[]')}catch(_){saved=[]}}
  plansUI();
}
async function savePlan(){
  commit();const rec={id:P.id,name:P.name,json:JSON.stringify(P),at:Date.now()};
  try{
    if(db&&uidU)await db.doc('data/users/'+uidU+'/'+P.id).set(rec);
    else{const all=saved.filter(q=>q.id!==P.id);all.unshift(rec);localStorage.setItem('arch-plans',JSON.stringify(all))}
    saved=[rec,...saved.filter(q=>q.id!==P.id)];plansUI();msg(db&&uidU?'保存しました（PCとスマホのどちらからでも開けます）':'このブラウザに保存しました');
  }catch(_){msg('保存できませんでした')}
}
$('saveBtn').onclick=savePlan;
$('planSel').onchange=e=>{const q=saved.find(s=>s.id===e.target.value);if(!q)return;commit();P=normP(JSON.parse(q.json));fi=0;lastJSON=JSON.stringify(P);hist=[];fut=[];undoBtns();editor();render();stats()};
$('newBtn').onclick=()=>{commit();P=normP(clone(SAMPLE));P.id=uid();P.name='新しい案';fi=0;changed(true);plansUI();render()};

/* ---------- boot ---------- */
function start(d){
  if(d&&d.P){P=d.P;fi=d.fi||0;tab=d.tab||'plan';sv=d.sv||'fnd';ev=d.ev||'e0';side=d.side||'S';mode=d.mode||'all';secAx=d.secAx||'A';shI=d.shI||0}
  else{try{const q=JSON.parse(localStorage.getItem('arch-draft')||'null');if(q&&q.floors)P=q}catch(_){}}
  P=normP(P);
  lastJSON=JSON.stringify(P);editor();stats();render();undoBtns();plansUI();
}
hot?.snapshot(()=>({P,fi,tab,side,mode,secAx,shI,sv,ev}));
hot?.ready?hot.ready(start):start(hot?.data??{});
const use=n=>self.claude?.use?Promise.resolve(self.claude.use(n)).catch(()=>null):Promise.resolve(null);
use('downloads').then(d=>{dl=d});
Promise.all([use('db'),use('user')]).then(async([d,u])=>{if(d&&u){try{uidU=await u.id();db=d}catch(_){}}loadList()});
}
