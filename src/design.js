/* ===== design documents: cover, finish schedule, door & window schedule ===== */
const FINK={
  room:['複合フローリング t12','木製 H60','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  ldk:['複合フローリング t12','木製 H60','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  wash:['クッションフロア t1.8','ソフト幅木 H60','耐水せっこうボード t12.5 ビニルクロス','耐水せっこうボード t9.5 ビニルクロス'],
  wc:['クッションフロア t1.8','ソフト幅木 H60','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  bath:['ユニットバス','－','ユニットバス','ユニットバス'],
  ent:['磁器質タイル 300角','タイル H100','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  hall:['複合フローリング t12','木製 H60','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  stair:['集成材 段板 t30','木製 側板','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス'],
  store:['複合フローリング t12','木製 H60','せっこうボード t12.5 ビニルクロス','せっこうボード t9.5 ビニルクロス']};
const FIN_D={roof:'ガルバリウム鋼板 立平葺き t0.35（下葺き 改質アスファルトルーフィング）',wall:'窯業系サイディング t16 通気工法（透湿防水シート）',soffit:'けい酸カルシウム板 t6 塗装',base:'基礎 モルタル刷毛引き',gutter:'雨どい 塩化ビニル製 角どい',ins:'断熱 天井 グラスウール16K t155／壁 グラスウール16K t105／床 押出法ポリスチレンフォーム t65',sash:'アルミ樹脂複合サッシ Low-E複層ガラス',door:'断熱玄関ドア（アルミ）',wd:'木製建具（突板または化粧シート）'};
function finOf(r){const d=FINK[rkind(r)]||FINK.room;return [r.ffl||d[0],r.fbb||d[1],r.fwl||d[2],r.fcl||d[3]]}
function finishTables(P){
  const f=P.fin,t1=table('外部仕上表',['部位','仕上げ'],[['屋根',f.roof],['外壁',f.wall],['軒裏',f.soffit],['基礎',f.base],['雨どい',f.gutter],['断熱',f.ins],['外部建具',f.sash],['玄関ドア',f.door]],[22,160],5.4,2.4);
  const rows=[];P.floors.forEach(F=>F.rooms.forEach((r,j)=>{const x=finOf(r),ch=/浴|風呂/.test(r.n||'')?'2,200（UB）':/階段/.test(r.n||'')?'吹抜け':fmt(+F.ch);rows.push([j?'':F.name,r.n,x[0],x[1],x[2],x[3],ch])}));
  const t2=table('内部仕上表',['階','室名','床','幅木','壁','天井','天井高'],rows,[10,18,42,22,58,52,18],5.2,2.2,['内装の材料はF☆☆☆☆（ホルムアルデヒド発散建築材料の対象外）を使う。','火気使用室（台所）の内装制限：最上階でなく、こんろがIHでない場合は準不燃以上とする（令128条の4）。']);
  return [t1,t2];
}
/* door & window types */
function openTypes(P){
  const T=[],key=o=>JSON.stringify(o.sig);
  P.floors.forEach((F,i)=>{(F.ops||[]).forEach((op,j)=>{const pre=op.k==='door'?'AD':'AW',sig=[pre,op.k,+op.w,+op.h,+op.sill];let t=T.find(x=>JSON.stringify(x.sig)===JSON.stringify(sig));if(!t){t={sig,pre,k:op.k,w:+op.w,h:+op.h,sill:+op.sill,at:[]};T.push(t)}t.at.push({i,j,fl:F.name,s:op.s,ext:1})});
    (F.doors||[]).forEach((dr,j)=>{const sig=['WD','door',+dr.w,2000,0];let t=T.find(x=>JSON.stringify(x.sig)===JSON.stringify(sig));if(!t){t={sig,pre:'WD',k:'idoor',w:+dr.w,h:2000,sill:0,at:[]};T.push(t)}t.at.push({i,j,fl:F.name,dr})})});
  const cnt={};for(const t of T){cnt[t.pre]=(cnt[t.pre]||0)+1;t.no=t.pre+cnt[t.pre]}
  return T;
}
function roomAt(F,x,y){return F.rooms.find(r=>x>=+r.x-1&&x<=+r.x+(+r.w)+1&&y>=+r.y-1&&y<=+r.y+(+r.d)+1)}
function tagPrims(P,i){ // labels for openings on plans
  const F=P.floors[i],o=[],t=+P.t;
  for(const T of openTypes(P))for(const a of T.at){if(a.i!==i)continue;
    if(a.ext){const op=F.ops[a.j],f=faces(F).find(q=>q.s===op.s),p=pt(f,+op.at+(+op.w)/2),q=[p[0]+f.n[0]*(t/2+380),p[1]+f.n[1]*(t/2+380)];o.push({t:'poly',pts:[[q[0]-260,q[1]-110],[q[0]+260,q[1]-110],[q[0]+260,q[1]+110],[q[0]-260,q[1]+110]],c:'tag'},{t:'text',p:q,s:T.no,h:120,c:'tx'})}
    else{const g=doorSeg(a.dr),m=(g.a+g.b)/2,p=g.o==='h'?[m,g.c]:[g.c,m],q=[p[0]+(g.o==='v'?-300:0),p[1]+(g.o==='h'?-260:0)];o.push({t:'poly',pts:[[q[0]-230,q[1]-95],[q[0]+230,q[1]-95],[q[0]+230,q[1]+95],[q[0]-230,q[1]+95]],c:'tag'},{t:'text',p:q,s:T.no,h:105,c:'tx'})}}
  return o;
}
function doorSchedule(P){ // prims in paper mm, cards
  const T=openTypes(P),o=[],cw=64,ch=92,per=6,sc=50;
  const kind=t=>t.k==='win'?'引違い窓':t.k==='full'?'引違い掃出し窓':t.k==='door'?'片開きドア':'片開き戸';
  const mat=t=>t.k==='idoor'?P.fin.wd:t.k==='door'?P.fin.door:P.fin.sash;
  T.forEach((t,n)=>{const n0=o.length,cx=(n%per)*cw,cy=-Math.floor(n/per)*ch,L=(a,b,c='tl')=>o.push({t:'line',a:[cx+a[0],cy+a[1]],b:[cx+b[0],cy+b[1]],c});
    L([0,0],[cw,0],'tb');L([0,-ch],[cw,-ch],'tb');L([0,0],[0,-ch],'tb');L([cw,0],[cw,-ch],'tb');L([0,-8],[cw,-8]);
    o.push({t:'text',p:[cx+cw/2,cy-4],s:t.no,h:4,c:'ttl'});
    // sketch
    const w=t.w/sc,h=t.h/sc,x0=cx+(cw-w)/2,y0=cy-58,R=(a,b,c,d,cl='e')=>o.push({t:'poly',pts:[[a,b],[c,b],[c,d],[a,d]],c:cl});
    R(x0,y0,x0+w,y0+h,'fr');
    if(t.k==='win'||t.k==='full'){o.push({t:'line',a:[x0+w/2,y0],b:[x0+w/2,y0+h],c:'fr'});o.push({t:'line',a:[x0+w*0.3,y0+h/2],b:[x0+w*0.42,y0+h/2],c:'tl'},{t:'line',a:[x0+w*0.7,y0+h/2],b:[x0+w*0.58,y0+h/2],c:'tl'})}
    else{o.push({t:'line',a:[x0+w*0.85,y0+h*0.45],b:[x0+w*0.85,y0+h*0.55],c:'fr'});o.push({t:'line',a:[x0,y0],b:[x0+w,y0+h/2],c:'tl'},{t:'line',a:[x0+w,y0+h/2],b:[x0,y0+h],c:'tl'})}
    o.push({t:'text',p:[cx+cw/2,y0-3],s:`W${fmt(t.w)}`,h:2.2,c:'tx2',v:'b'},{t:'text',p:[x0+w+1.5,y0+h/2],s:`H${fmt(t.h)}`,h:2.2,c:'tx2',al:'l',rot:0});
    const places=[...new Set(t.at.map(a=>a.ext?`${a.fl}${SIDE_JA[a.s]}面`:(()=>{const F=P.floors[a.i],g=doorSeg(a.dr),m=(g.a+g.b)/2,p=g.o==='h'?[m,g.c]:[g.c,m],r=roomAt(F,p[0]+(g.o==='v'?60:0),p[1]+(g.o==='h'?60:0));return `${a.fl}${r?r.n:''}`})()))];
    const lines=[`形式：${kind(t)}`,`寸法：W${fmt(t.w)}×H${fmt(t.h)}`,t.sill?`床から：${fmt(t.sill)}`:'',`数量：${t.at.length}か所`,`場所：${places.slice(0,3).join('・')}${places.length>3?' ほか':''}`,`材質：${mat(t).slice(0,18)}`].filter(Boolean);
    lines.forEach((s,k)=>o.push({t:'text',p:[cx+2,cy-63-k*4.3],s,h:2.3,c:'tx',al:'l'}));
    for(let k=n0;k<o.length;k++)o[k].rw=Math.floor(n/per);
  });
  return {o,w:per*cw,h:Math.ceil(T.length/per)*ch,n:T.length};
}
function coverPrims(P,list){
  const A=areas(P),z=zoneOf(P.site.zone),nf=P.floors.length,o=[];
  const mh=maxH(P);
  const t1=table('図面リスト',['図面番号','図面名称'],list.map(s=>[s.no,s.name]),[26,80],5.2,2.4);
  const t2=table('建築概要',['項目','内容'],[['工事名称',P.info.proj],['建設地',P.info.place],['工事種別','増築'],['主要用途','一戸建ての住宅'],['構造・階数',`木造軸組工法　地上${nf}階建て`],['用途地域',z[1]],['防火の指定',P.info.fire||''],['敷地面積',`${A.site.toFixed(2)}㎡`],['建築面積',`${(A.ba+A.exB).toFixed(2)}㎡（増築 ${A.ba.toFixed(2)}㎡）`],['延べ面積',`${(A.fa+A.exF).toFixed(2)}㎡（増築 ${A.fa.toFixed(2)}㎡）`],['建ぺい率',`${A.bcr.toFixed(2)}%（上限 ${P.site.bcr}%）`],['容積率',`${A.far.toFixed(2)}%（上限 ${P.site.far}%）`],['最高高さ',`${(mh/1000).toFixed(3)}m`],['軒の高さ',`${(topZ(P)/1000).toFixed(3)}m`],['設計者',P.info.designer||'']],[26,110],5.4,2.4);
  return {t1,t2};
}
function genNotes(P){return ['特記事項（下書き）','1. この図面一式は計画の下書き。申請・工事には建築士が内容を確かめ、記名して使う。','2. 構造は在来軸組工法。壁量・壁の配置・柱頭柱脚の接合・柱の小径は令46条ほかの仕様規定で確かめた（S-04・S-05）。','3. 基礎の仕様は地盤調査の結果で決め直す。','4. 省エネ基準（2025年4月から適合義務）の図書は別に作る。','5. 既存棟と増築部分はエキスパンションジョイントで構造上分ける前提（既存不適格の扱いは確認検査機関と協議）。','6. 敷地・既存建物・用途地域の値は仮。実測と市の都市計画で直してから使う。']}
if(typeof module!=='undefined')module.exports={finishTables,openTypes,tagPrims,doorSchedule,coverPrims,genNotes};
