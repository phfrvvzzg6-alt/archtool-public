/* ===== structure: wood frame (在来軸組), wall quantity, N-value, framing plans ===== */
const ROOFW={metal:['金属板葺き',640],slate:['化粧スレート葺き',750],tile:['瓦葺き（葺き土なし）',1000]};
const WALLW={siding:['窯業系サイディング',650],msiding:['金属サイディング',450],mortar:['モルタル塗り',1000]};
const WALLT={ply:['構造用合板 9mm 大壁',2.5,0],br:['筋かい 45×90（片）',2.0,1],brx:['筋かい 45×90（たすき）',4.0,2],plybr:['構造用合板＋筋かい 45×90',4.5,1],none:['なし（耐力壁にしない）',0,0]};
const WOOD={sugi:['すぎ',17.7],hinoki:['ひのき',20.7],glulam:['集成材 E95-F315',25.2]};
const HW=[[0,'い','短ほぞ差し・かすがいC120'],[0.65,'ろ','長ほぞ差し込み栓・かど金物CP-L'],[1.0,'は','かど金物CP-T・山形プレートVP'],[1.4,'に','羽子板ボルト・短ざく金物'],[1.6,'ほ','羽子板ボルト＋スクリュー釘'],[1.8,'へ','引き寄せ金物 10kN'],[2.8,'と','引き寄せ金物 15kN'],[3.7,'ち','引き寄せ金物 20kN'],[4.7,'り','引き寄せ金物 25kN'],[5.6,'ぬ','引き寄せ金物 15kN×2']];
const hwOf=N=>HW.find(h=>N<=h[0]+1e-9)||[99,'要計算','許容応力度計算などで確かめる'];
const near=(a,b,e=10)=>Math.abs(a-b)<e;
const segXY=(s,v)=>s.o==='h'?[v,s.c]:[s.c,v];
const onSeg=(s,p,e=10)=>s.o==='h'?near(p[1],s.c,e)&&p[0]>=s.a-e&&p[0]<=s.b+e:near(p[0],s.c,e)&&p[1]>=s.a-e&&p[1]<=s.b+e;
function beamSize(L){if(L<=910)return '105×105';if(L<=1820)return '105×150';if(L<=2730)return '105×210';if(L<=3640)return '105×240';if(L<=4550)return '120×300';if(L<=5460)return '120×360';return '120×390（要計算）'}
const bDepth=s=>+(s.split('×')[1]||'150').replace(/\D.*/,'');
function faceSeg(f){const h=f.s==='S'||f.s==='N';return {o:h?'h':'v',c:h?f.A[1]:f.A[0],a:Math.min(h?f.A[0]:f.A[1],h?f.B[0]:f.B[1]),b:Math.max(h?f.A[0]:f.A[1],h?f.B[0]:f.B[1]),s:f.s}}
function wallLines(F){return [...faces(F).map(faceSeg),...partitions(F)]}
function bwalls(P,i){
  const F=P.floors[i],S=P.str,out=[],ext=WALLT[S.ext]||WALLT.ply,int=WALLT[S.int]||WALLT.br;
  for(const f of faces(F))for(const [a1,a2] of solids(f,F.ops||[],0,f.L)){if(a2-a1<899)continue;
    const p1=pt(f,a1),p2=pt(f,a2),h=f.s==='S'||f.s==='N';
    out.push({o:h?'h':'v',c:h?p1[1]:p1[0],a:Math.min(h?p1[0]:p1[1],h?p2[0]:p2[1]),b:Math.max(h?p1[0]:p1[1],h?p2[0]:p2[1]),m:ext[1],br:ext[2],k:S.ext,ext:1,s:f.s})}
  if(int[1]>0)for(const s of partsCut(F,+P.ti))if(s.b-s.a>=899)out.push({...s,m:int[1],br:int[2],k:S.int,ext:0});
  return out;
}
function colsOf(P,i){
  const F=P.floors[i],m=new Map();
  const add=(x,y,k)=>{const key=Math.round(x/20)+','+Math.round(y/20);let c=m.get(key);if(!c){c={x:Math.round(x),y:Math.round(y)};m.set(key,c)}if(k)c[k]=1;return c};
  const lines=wallLines(F);
  for(const f of faces(F)){add(...f.A,'cor');for(const op of (F.ops||[]).filter(o=>o.s===f.s)){add(...pt(f,+op.at));add(...pt(f,+op.at+(+op.w)))}}
  for(const s of partitions(F)){add(...segXY(s,s.a));add(...segXY(s,s.b))}
  for(const w of bwalls(P,i)){add(...segXY(w,w.a));add(...segXY(w,w.b))}
  for(const L of lines){const ps=[...m.values()].filter(c=>onSeg(L,[c.x,c.y])).map(c=>L.o==='h'?c.x:c.y).sort((a,b)=>a-b);
    for(let k=1;k<ps.length;k++){const g=ps[k]-ps[k-1];if(g>1820+1){const n=Math.ceil(g/1820);for(let j=1;j<n;j++){let v=ps[k-1]+g*j/n;const sv=Math.round(v/910)*910;if(sv>ps[k-1]+300&&sv<ps[k]-300)v=sv;add(...segXY(L,v))}}}}
  // through columns at corners shared with the floor above/below
  const cs=[...m.values()];
  for(const c of cs){for(const j of [i-1,i+1]){const G=P.floors[j];if(!G)continue;if(faces(G).some(f=>near(f.A[0],c.x,30)&&near(f.A[1],c.y,30))&&c.cor)c.tc=1}}
  return cs.sort((a,b)=>a.y-b.y||a.x-b.x);
}
function gridOf(P){
  const xs=[],ys=[],push=(arr,v)=>{if(!arr.some(q=>near(q,v,30)))arr.push(Math.round(v))};
  for(const F of P.floors)for(const L of wallLines(F)){if(L.o==='v')push(xs,L.c);else push(ys,L.c)}
  return {xs:xs.sort((a,b)=>a-b),ys:ys.sort((a,b)=>a-b)};
}
function gname(v,arr,p){let k=0;for(let j=0;j<arr.length;j++)if(Math.abs(arr[j]-v)<Math.abs(arr[k]-v))k=j;const d=Math.round(v-arr[k]);return p+(k+1)+(Math.abs(d)<30?'':(d>0?'+':'−')+Math.abs(d))}
function colName(c,G){return gname(c.x,G.xs,'X')+'・'+gname(c.y,G.ys,'Y')}
/* ---- N values ---- */
function nvals(P){
  const nf=P.floors.length,res=[];
  for(let i=nf-1;i>=0;i--){
    const W=bwalls(P,i),cs=colsOf(P,i).map(c=>({...c}));
    for(const c of cs){
      const A={};
      for(const o of ['h','v']){const v=o==='h'?c.x:c.y,cc=o==='h'?c.y:c.x;
        const mag=d=>W.filter(w=>w.o===o&&near(w.c,cc,20)&&v+d>=w.a&&v+d<=w.b).reduce((s,w)=>s+w.m,0);
        const brs=d=>W.some(w=>w.o===o&&near(w.c,cc,20)&&v+d>=w.a&&v+d<=w.b&&w.br);
        const mL=mag(-60),mR=mag(60),diff=Math.abs(mL-mR);
        A[o]=diff+(diff>0&&brs(mL>mR?-60:60)?0.5:0)}
      c.A1x=A.h;c.A1y=A.v;
      const B=c.cor?0.8:0.5;
      const up=i<nf-1?res.find(r=>r.fl===i+1&&near(r.x,c.x,30)&&near(r.y,c.y,30)):null;
      const Nfor=(a1,a2u)=>i===nf-1?a1*B-(c.cor?0.4:0.6):a1*B+(a2u||0)*(up&&up.cor?0.8:0.5)-(c.cor?1.0:1.6);
      const Nx=Nfor(A.h,up?up.A1x:0),Ny=Nfor(A.v,up?up.A1y:0);
      c.N=Math.max(Nx,Ny,0);c.dir=Nx>=Ny?'X':'Y';c.A2=up?(Nx>=Ny?up.A1x:up.A1y):0;c.B=B;c.Lc=i===nf-1?(c.cor?0.4:0.6):(c.cor?1.0:1.6);
      c.hw=hwOf(c.N);c.fl=i;res.push(c);
    }
  }
  return res.sort((a,b)=>a.fl-b.fl||a.y-b.y||a.x-b.x);
}
/* ---- wall quantity (令46条, 2025年4月以降の算定式) ---- */
function quadArea3(q){const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=v=>Math.hypot(...v);
  return (len(cr(sub(q[1],q[0]),sub(q[2],q[0])))+len(cr(sub(q[2],q[0]),sub(q[3],q[0]))))/2}
function wallCalc(P){
  const S=P.str,nf=P.floors.length,t=+P.t;
  const g1=ROOFW[S.roofW][1],g2=WALLW[S.wallW][1],g3=200,g4=600,p1=600,d1=100,d2=S.pv?200:0,d3=70,d4=400;
  const Af=P.floors.map(F=>(+F.W)*(+F.D)/1e6);
  const wallA=P.floors.map((F,i)=>{let s=0;for(const f of faces(F)){const n=20;for(let k=0;k<n;k++){const a=f.L*(k+.5)/n;s+=(faceTop(P,i,f,a)-flz(P,i))*f.L/n}}return s/1e6});
  const winA=P.floors.map(F=>(F.ops||[]).reduce((s,o)=>s+(+o.w)*(+o.h),0)/1e6);
  const T=P.floors[nf-1],roofA=P.roof.type==='flat'?((+T.W+t)*(+T.D+t))/1e6:roofPanels(P).reduce((s,q)=>s+quadArea3(q),0)/1e6;
  const half=i=>0.5*((g2+d3)*wallA[i]+d4*winA[i]+g3*Af[i]);
  const W=[];W[nf-1]=roofA*(g1+d2)+Af[nf-1]*d1+half(nf-1);
  for(let i=nf-2;i>=0;i--)W[i]=W[i+1]+half(i+1)+(g4+p1)*Af[i+1]+half(i)+Math.max(0,Af[i]-Af[i+1])*(g1+d1+d2);
  const tz=topZ(P),mz=maxH(P),h=(tz+(mz-tz)/2)/1000,Tp=0.03*h,c0=+S.c0||0.2;
  const rows=P.floors.map((F,i)=>{const a=W[i]/W[0],Ai=1+(1/Math.sqrt(a)-a)*2*Tp/(1+3*Tp),Lw=Math.ceil(Ai*c0*(W[i]/1000)/(0.0196*Af[i])-1e-9);return {i,W:W[i]/1000,a,Ai,Af:Af[i],Lw}});
  // wind: projected area above FL+1.35m
  const prof=(axis,cut)=>{ // axis 'x' -> elevation seen from south (Y-direction walls); 'y' -> from east (X-direction walls)
    const bx=[];for(const F of P.floors){bx.push(axis==='x'?[+F.ox-t/2,+F.ox+(+F.W)+t/2]:[+F.oy-t/2,+F.oy+(+F.D)+t/2])}
    const e=P.roof.type==='flat'?0:+P.roof.eave+t/2,Tx0=axis==='x'?+T.ox-e:+T.oy-e,Tx1=axis==='x'?+T.ox+(+T.W)+e:+T.oy+(+T.D)+e;
    const lo=Math.min(Tx0,...bx.map(b=>b[0])),hi=Math.max(Tx1,...bx.map(b=>b[1])),n=80,du=(hi-lo)/n;let A=0;
    for(let k=0;k<n;k++){const u=lo+du*(k+.5);let top=0;
      P.floors.forEach((F,i)=>{const b=bx[i];if(u>=b[0]&&u<=b[1])top=Math.max(top,flz(P,i)+(+F.h)+(i===nf-1&&P.roof.type==='flat'?+P.roof.parapet:0))});
      if(P.roof.type!=='flat'&&u>=Tx0&&u<=Tx1){const ox=+T.ox-e,oy=+T.oy-e,W2=+T.W+2*e,D2=+T.D+2*e;let mx=0;for(let j=0;j<=10;j++){const v=(axis==='x'?oy+D2*j/10:ox+W2*j/10);const x=axis==='x'?u:v,y=axis==='x'?v:u;mx=Math.max(mx,roofZ(P,Math.min(Math.max(x,+T.ox),+T.ox+(+T.W)),Math.min(Math.max(y,+T.oy),+T.oy+(+T.D)))+RT)}top=Math.max(top,mx)}
      A+=Math.max(0,top-cut)*du}
    return A/1e6};
  const wind=+S.wind||50;
  rows.forEach(r=>{const cut=flz(P,r.i)+1350;r.AwX=prof('y',cut);r.AwY=prof('x',cut);
    r.reqEX=r.Lw*r.Af;r.reqEY=r.Lw*r.Af;r.reqWX=wind*r.AwX;r.reqWY=wind*r.AwY;
    const bw=bwalls(P,r.i);r.walls=bw;r.exX=bw.filter(w=>w.o==='h').reduce((s,w)=>s+(w.b-w.a)/10*w.m,0);r.exY=bw.filter(w=>w.o==='v').reduce((s,w)=>s+(w.b-w.a)/10*w.m,0);
    r.reqX=Math.max(r.reqEX,r.reqWX);r.reqY=Math.max(r.reqEY,r.reqWY);r.okX=r.exX>=r.reqX;r.okY=r.exY>=r.reqY});
  // quarter method
  const quarter=[];
  rows.forEach(r=>{const F=P.floors[r.i],ox=+F.ox,oy=+F.oy,Wd=+F.W,D=+F.D;
    for(const [dir,o,lo,hi,names,span] of [['X','h',oy,oy+D,['南','北'],Wd],['Y','v',ox,ox+Wd,['西','東'],D]]){
      const q=(hi-lo)/4,bands=[[lo,lo+q],[hi-q,hi]],res=bands.map(([b0,b1],k)=>{const area=span*(b1-b0)/1e6,req=area*r.Lw,ex=r.walls.filter(w=>w.o===o&&w.c>=b0-1&&w.c<=b1+1).reduce((s,w)=>s+(w.b-w.a)/10*w.m,0);return {side:names[k],area,req,ex,rate:req?ex/req:9}});
      const both=res.every(x=>x.rate>1),ratio=Math.min(res[0].rate,res[1].rate)/Math.max(res[0].rate,res[1].rate,1e-9);
      quarter.push({fl:r.i,dir,res,ratio,ok:both||ratio>=0.5,both})}});
  return {rows,quarter,load:{g1,g2,g3,g4,p1,d1,d2,d3,d4},roofA,wallA,winA,h,T:Tp,c0,wind};
}
/* ---- column size (座屈を考えた検討) ---- */
function colCheck(P,wc){
  const S=P.str,d=+S.col||105,Fc=(WOOD[S.wood]||WOOD.sugi)[1],nf=P.floors.length,out=[];
  wc=wc||wallCalc(P);
  P.floors.forEach((F,i)=>{const cs=colsOf(P,i),ox=+F.ox,oy=+F.oy,n=new Array(cs.length).fill(0),st=150;
    for(let x=ox+st/2;x<ox+(+F.W);x+=st)for(let y=oy+st/2;y<oy+(+F.D);y+=st){let b=0,bd=1e18;cs.forEach((c,k)=>{const dd=(c.x-x)**2+(c.y-y)**2;if(dd<bd){bd=dd;b=k}});n[b]+=st*st/1e6}
    let k=0;n.forEach((v,j)=>{if(v>n[k])k=j});
    const above=P.floors.slice(i+1).reduce((s,G)=>s+(+G.W)*(+G.D)/1e6,0);
    const W0=(wc.rows[i].W+0.7*above)/wc.rows[i].Af; // kN/m2 (地震用積載600→柱用1300の差を加える)
    const l=+F.h-250,lam=3.46*l/d,eta=lam<=30?1:lam<=100?1.3-0.01*lam:3000/(lam*lam);
    const Pa=1.1*Fc/3*eta*d*d/1000,Aa=Pa/W0;
    out.push({fl:i,name:F.name,d,l,lam,eta,W0,Pa,Aa,trib:n[k],at:cs[k],ok:n[k]<=Aa&&lam<=150,ratio:n[k]/Aa});
  });
  return out;
}
/* ---- drawing helpers ---- */
function sq(o,x,y,s,c){o.push({t:'poly',pts:[[x-s/2,y-s/2],[x+s/2,y-s/2],[x+s/2,y+s/2],[x-s/2,y+s/2]],c})}
function memb(o,s,w,c='mem'){const h=w/2;if(s.o==='h')o.push({t:'poly',pts:[[s.a,s.c-h],[s.b,s.c-h],[s.b,s.c+h],[s.a,s.c+h]],c});else o.push({t:'poly',pts:[[s.c-h,s.a],[s.c+h,s.a],[s.c+h,s.b],[s.c-h,s.b]],c})}
function gridPrims(P,o,b,ext=1300){
  const G=gridOf(P),L=(a,c,cl)=>o.push({t:'line',a,b:c,c:cl});
  G.xs.forEach((x,k)=>{L([x,b.y0-ext],[x,b.y1+600],'grid');o.push({t:'arc',c:[x,b.y0-ext-230],r:230,a0:0,a1:360,cl:'grid2'},{t:'text',p:[x,b.y0-ext-230],s:'X'+(k+1),h:170,c:'tx'})});
  G.ys.forEach((y,k)=>{L([b.x0-ext,y],[b.x1+600,y],'grid');o.push({t:'arc',c:[b.x0-ext-230,y],r:230,a0:0,a1:360,cl:'grid2'},{t:'text',p:[b.x0-ext-230,y],s:'Y'+(k+1),h:170,c:'tx'})});
  const dy=b.y0-ext+420,dx=b.x0-ext+420;
  for(let k=1;k<G.xs.length;k++){const a=G.xs[k-1],c=G.xs[k];L([a,dy],[c,dy],'dim');o.push({t:'text',p:[(a+c)/2,dy+60],s:fmt(c-a),h:c-a<700?110:140,c:'dt',v:'b'})}
  G.xs.forEach(x=>L([x-60,dy-60],[x+60,dy+60],'dim'));
  for(let k=1;k<G.ys.length;k++){const a=G.ys[k-1],c=G.ys[k];L([dx,a],[dx,c],'dim');o.push({t:'text',p:[dx-60,(a+c)/2],s:fmt(c-a),h:c-a<700?110:140,c:'dt',rot:90,v:'b'})}
  G.ys.forEach(y=>L([dx-60,y-60],[dx+60,y+60],'dim'));
  return G;
}
function bbAll(P){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const F of P.floors){x0=Math.min(x0,+F.ox);y0=Math.min(y0,+F.oy);x1=Math.max(x1,+F.ox+(+F.W));y1=Math.max(y1,+F.oy+(+F.D))}return {x0,y0,x1,y1}}
function underlay(F,o){for(const L of wallLines(F))o.push({t:'line',a:segXY(L,L.a),b:segXY(L,L.b),c:'bg'})}
function colMarks(o,cs,d,kind){for(const c of cs){if(kind==='lower'){sq(o,c.x,c.y,d,'colu');o.push({t:'line',a:[c.x-d/2,c.y-d/2],b:[c.x+d/2,c.y+d/2],c:'sym'},{t:'line',a:[c.x-d/2,c.y+d/2],b:[c.x+d/2,c.y-d/2],c:'sym'})}else sq(o,c.x,c.y,d,'colm');if(c.tc)o.push({t:'arc',c:[c.x,c.y],r:d*0.95,a0:0,a1:360,cl:'sym'})}}
function noteBox(o,x,y,lines,h=150){lines.forEach((s,k)=>o.push({t:'text',p:[x,y-k*h*1.6],s,h,c:k?'tx':'ttl',al:'l',v:'b'}))}
function inRoom(F,x,y,re){return F.rooms.some(r=>re.test(r.n||'')&&x>+r.x&&x<+r.x+(+r.w)&&y>+r.y&&y<+r.y+(+r.d))}
/* 基礎伏図 */
function fndPrims(P){
  const F=P.floors[0],o=[],b=bbAll(P),S=P.str,nv=nvals(P).filter(c=>c.fl===0),G=gridPrims(P,o,b);
  const lines=wallLines(F),hw=75;
  for(const L of lines){const ext=faces(F).some(f=>{const s=faceSeg(f);return s.o===L.o&&near(s.c,L.c)&&near(s.a,L.a)&&near(s.b,L.b)});
    const gaps=[];if(!ext&&L.b-L.a>=1800){const m=Math.round((L.a+L.b)/2/10)*10;gaps.push([m-300,m+300])}
    let cur=L.a-(ext?hw:0);const end=L.b+(ext?hw:0),pieces=[];for(const g of gaps){pieces.push([cur,g[0]]);cur=g[1]}pieces.push([cur,end]);
    for(const [a,c] of pieces)for(const s of [-hw,hw])o.push({t:'line',a:segXY({...L,c:L.c+s},a),b:segXY({...L,c:L.c+s},c),c:'fd'});
    for(const g of gaps){for(const v of g)o.push({t:'line',a:segXY({...L,c:L.c-hw},v),b:segXY({...L,c:L.c+hw},v),c:'fd'});const p=segXY(L,(g[0]+g[1])/2);o.push({t:'text',p:[p[0]+(L.o==='v'?220:0),p[1]+(L.o==='h'?220:0)],s:'人通口',h:120,c:'tx2',rot:L.o==='v'?90:0})}
    // anchor bolts
    const cs=nv.filter(c=>onSeg(L,[c.x,c.y],20)).map(c=>L.o==='h'?c.x:c.y).sort((a,c)=>a-c);let pts=[];
    for(const v of cs){for(const d of [-200,200]){const w=v+d;if(w>L.a+50&&w<L.b-50)pts.push(w)}}
    if(!pts.length)pts=[L.a+200,L.b-200];pts.sort((a,c)=>a-c);
    const fill=[];for(let k=1;k<pts.length;k++){const g=pts[k]-pts[k-1];if(g>2700){const n=Math.ceil(g/2700);for(let j=1;j<n;j++)fill.push(pts[k-1]+g*j/n)}}
    for(const v of [...pts,...fill]){if(gaps.some(g=>v>g[0]-100&&v<g[1]+100))continue;const p=segXY(L,v);o.push({t:'arc',c:p,r:45,a0:0,a1:360,cl:'ab'},{t:'line',a:[p[0]-60,p[1]],b:[p[0]+60,p[1]],c:'ab'},{t:'line',a:[p[0],p[1]-60],b:[p[0],p[1]+60],c:'ab'})}
  }
  for(const c of nv)if(c.N>1.6+1e-9){o.push({t:'arc',c:[c.x,c.y],r:110,a0:0,a1:360,cl:'sym'});o.push({t:'text',p:[c.x+140,c.y+150],s:'HD'+(c.hw[1]==='ぬ'?'15×2':c.hw[2].replace(/\D+/g,'')),h:110,c:'dt',al:'l'})}
  const ent=F.rooms.find(r=>/玄関|土間/.test(r.n||''));if(ent)o.push({t:'text',p:[+ent.x+(+ent.w)/2,+ent.y+(+ent.d)/2],s:'土間（下がり）',h:140,c:'tx2'});
  const fnd=S.fnd==='strip'?'布基礎':'ベタ基礎';
  noteBox(o,b.x1+1200,b.y1,[`基礎：${fnd}（仮の仕様）`,`立上り 幅150　天端 GL+${fmt(+P.base-50)}程度`,S.fnd==='strip'?'底盤 幅450 厚150　D13 主筋上下':'底盤（スラブ）厚150　D13@200 シングル配筋','かぶり厚さ 立上り40・底盤60以上','○＋ アンカーボルト M12 L=400以上','　 耐力壁の両端の柱から200前後、間隔2.7m以下','◯HD 引き寄せ金物用アンカー（N値計算による）','人通口まわりは補強筋を入れる','地盤調査の結果で仕様を決め直すこと'],150);
  o.push({t:'text',p:[b.x0-1500,b.y0-2300],s:`基礎伏図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
/* 土台・1階床伏図 */
function sillPrims(P){
  const F=P.floors[0],o=[],b=bbAll(P),S=P.str,d=+S.col||105;gridPrims(P,o,b);
  for(const L of wallLines(F)){const ext=faces(F).some(f=>{const s=faceSeg(f);return s.o===L.o&&near(s.c,L.c)&&near(s.a,L.a)&&near(s.b,L.b)});memb(o,{...L,a:L.a-(ext?d/2:0),b:L.b+(ext?d/2:0)},d,'mem')}
  const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D,hs=wallLines(F).filter(L=>L.o==='h'),skip=/浴|風呂|玄関|土間|ポーチ/;
  for(let y=oy+910;y<oy+D-200;y+=910){if(hs.some(L=>near(L.c,y,150)&&ox+1>=L.a-1))continue;
    for(let x=ox;x<ox+W-1;x+=910){const x2=Math.min(x+910,ox+W);if(inRoom(F,(x+x2)/2,y,skip))continue;if(hs.some(L=>near(L.c,y,150)&&(x+x2)/2>=L.a&&(x+x2)/2<=L.b))continue;memb(o,{o:'h',c:y,a:x,b:x2},90,'mem2');
      if(x>ox&&!wallLines(F).some(L=>L.o==='v'&&near(L.c,x,60)&&y>=L.a&&y<=L.b)&&!inRoom(F,x,y,skip))sq(o,x,y,90,'colu')}}
  colMarks(o,colsOf(P,0),d,'upper');
  for(const r of F.rooms)if(skip.test(r.n||''))o.push({t:'text',p:[+r.x+(+r.w)/2,+r.y+(+r.d)/2],s:/浴|風呂/.test(r.n)?'ユニットバス（土台のみ）':'土間コンクリート',h:120,c:'tx2'});
  noteBox(o,b.x1+1200,b.y1,['土台・1階床組（仮の仕様）',`土台 ${d}角 ひのき（防腐・防蟻処理）`,'大引 90角 @910　床束 鋼製束 @910','床下地 構造用合板 t24（根太なし）',`柱 ${d}角 ${(WOOD[S.wood]||WOOD.sugi)[0]}　◎は通し柱`,'土台の継手は柱・アンカーボルトの近くで'],150);
  o.push({t:'text',p:[b.x0-1500,b.y0-2300],s:`土台・1階床伏図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
/* beams along lines with supports */
function beamOnLine(o,L,sup,lab,cls='beam'){
  const vs=[L.a,L.b,...sup].sort((a,b)=>a-b);let g=0;for(let k=1;k<vs.length;k++)g=Math.max(g,vs[k]-vs[k-1]);
  const s=beamSize(g);o.push({t:'line',a:segXY(L,L.a),b:segXY(L,L.b),c:cls});
  const m=segXY(L,(L.a+L.b)/2);if(lab!==false)o.push({t:'text',p:[m[0]+(L.o==='v'?-110:0),m[1]+(L.o==='h'?110:0)],s:(lab?lab+' ':'')+s,h:110,c:'tx',rot:L.o==='v'?90:0,v:'b'});
  return s;
}
function floorFramePrims(P,i){ // floor structure on top of floor i-1 (i>=1)
  const lo=P.floors[i-1],up=P.floors[i],o=[],b=bbAll(P),S=P.str,d=+S.col||105;gridPrims(P,o,b);
  const lc=colsOf(P,i-1),loL=wallLines(lo),fl=faces(lo).map(faceSeg);
  const sup=L=>[...lc.filter(c=>onSeg(L,[c.x,c.y],20)).map(c=>L.o==='h'?c.x:c.y)];
  for(const L of loL){const ext=fl.some(s=>s.o===L.o&&near(s.c,L.c)&&near(s.a,L.a));beamOnLine(o,L,sup(L),ext?'胴差':'床梁')}
  for(const L of wallLines(up)){if(loL.some(M=>M.o===L.o&&near(M.c,L.c,30)&&M.a<=L.a+30&&M.b>=L.b-30))continue;
    const cross=loL.filter(M=>M.o!==L.o&&M.a<=L.c&&M.b>=L.c).map(M=>M.c).filter(v=>v>L.a&&v<L.b);beamOnLine(o,L,[...cross,...sup(L)],'受梁')}
  for(const r of lo.rooms){const x=+r.x,y=+r.y,w=+r.w,dd=+r.d;
    if(/階段/.test(r.n||'')&&i<P.floors.length){o.push({t:'line',a:[x,y],b:[x+w,y+dd],c:'thin'},{t:'line',a:[x,y+dd],b:[x+w,y],c:'thin'},{t:'text',p:[x+w/2,y+dd/2+200],s:'階段（床なし）',h:120,c:'tx2'});continue}
    const spanX=w<=dd,span=spanX?w:dd,len=spanX?dd:w;if(span<=1820)continue;
    let any=false;
    for(let v=910;v<len-300;v+=910){const L=spanX?{o:'h',c:y+v,a:x,b:x+w}:{o:'v',c:x+v,a:y,b:y+dd};if(loL.some(M=>M.o===L.o&&near(M.c,L.c,200)))continue;
      const cross=loL.filter(M=>M.o!==L.o&&M.a<=L.c&&M.b>=L.c).map(M=>M.c).filter(v2=>v2>L.a+10&&v2<L.b-10);beamOnLine(o,L,cross,'',any?'beam2':'beam2');any=true}
    if(any)o.push({t:'text',p:[x+w/2,y+dd/2-260],s:`床梁 ${beamSize(span)} @910`,h:120,c:'dt'});
  }
  colMarks(o,lc,d,'lower');colMarks(o,colsOf(P,i),d*0.8,'upper');
  noteBox(o,b.x1+1200,b.y1,[`${up.name}床組（仮の仕様）`,'床下地 構造用合板 t24 根太なし（N75@150）','梁せいはスパンによる目安。上の柱・壁の荷重で確かめる','☒ 下の階の柱　■ この階の柱　◎ 通し柱','梁の継手は柱の上から150程度持ち出して'],150);
  o.push({t:'text',p:[b.x0-1500,b.y0-2300],s:`${up.name}床伏図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
function roofFramePrims(P){
  const nf=P.floors.length,T=P.floors[nf-1],o=[],b=bbAll(P),S=P.str,d=+S.col||105,r=P.roof,t=+P.t;gridPrims(P,o,b);
  const tc=colsOf(P,nf-1),L0=wallLines(T),fl=faces(T).map(faceSeg),ox=+T.ox,oy=+T.oy,W=+T.W,D=+T.D;
  const sup=L=>tc.filter(c=>onSeg(L,[c.x,c.y],20)).map(c=>L.o==='h'?c.x:c.y);
  for(const L of fl)beamOnLine(o,L,sup(L),'軒桁');
  const e=r.type==='flat'?0:+r.eave+t/2;
  if(e)o.push({t:'poly',pts:[[ox-e,oy-e],[ox+W+e,oy-e],[ox+W+e,oy+D+e],[ox-e,oy+D+e]],c:'eave'});
  // slope direction: beams span along slope, purlins perpendicular
  const slopeY=r.type==='flat'?(W>=D):(r.type==='shed'?(r.dir==='N'||r.dir==='S'):r.ridge==='x');
  // 小屋梁 (span along slope) at 1820 pitch + over partitions parallel
  const beams=[];const step=1820;
  const len=slopeY?W:D;
  for(let v=step;v<len-300;v+=step)beams.push(slopeY?{o:'v',c:ox+v,a:oy,b:oy+D}:{o:'h',c:oy+v,a:ox,b:ox+W});
  for(const L of partitions(T))if(L.o===(slopeY?'v':'h')&&!beams.some(B=>near(B.c,L.c,300)))beams.push({...L});
  for(const B of beams){const cross=L0.filter(M=>M.o!==B.o&&M.a<=B.c&&M.b>=B.c).map(M=>M.c).filter(v=>v>B.a+10&&v<B.b-10);const cs=sup(B);beamOnLine(o,B,[...cross,...cs],'小屋梁')}
  const purl=[];
  if(r.type!=='flat'){const plen=slopeY?D:W;
    for(let v=910;v<plen-100;v+=910){const P2=slopeY?{o:'h',c:oy+v,a:ox-e,b:ox+W+e}:{o:'v',c:ox+v,a:oy-e,b:oy+D+e};purl.push(P2);o.push({t:'line',a:segXY(P2,P2.a),b:segXY(P2,P2.b),c:'beam2'})}
    if(r.type==='gable'){const R=slopeY?{o:'h',c:oy+D/2,a:ox-e,b:ox+W+e}:{o:'v',c:ox+W/2,a:oy-e,b:oy+D+e};o.push({t:'line',a:segXY(R,R.a),b:segXY(R,R.b),c:'beam'});const m=segXY(R,R.a+600);o.push({t:'text',p:[m[0],m[1]+120],s:'棟木 105×180',h:110,c:'tx',v:'b'})}
    const m=purl[0];if(m){const q=segXY(m,m.a+600);o.push({t:'text',p:[q[0]+(m.o==='v'?-110:0),q[1]+(m.o==='h'?110:0)],s:'母屋 90角 @910',h:110,c:'dt',rot:m.o==='v'?90:0,v:'b'})}
    for(const B of beams)for(const Q of purl){const p=B.o==='v'?[B.c,Q.c]:[Q.c,B.c];if(p[0]>ox&&p[0]<ox+W&&p[1]>oy&&p[1]<oy+D)sq(o,p[0],p[1],90,'colu')}
  }
  colMarks(o,tc,d,'lower');
  const rw=ROOFW[S.roofW][0];
  noteBox(o,b.x1+1200,b.y1,['小屋組（仮の仕様）',r.type==='flat'?'陸屋根：屋根梁の上に構造用合板 t24＋防水':`屋根 ${rw}　勾配 ${r.pitch}寸`,r.type==='flat'?'':'垂木 45×90 @455（ひねり金物で留める）',r.type==='flat'?'':'野地板 構造用合板 t12','□ 小屋束 90角（かすがい留め）','火打ち梁 90角を各隅に入れる（または構造用合板 t24 で水平構面）','☒ 下の階の柱'].filter(Boolean),150);
  o.push({t:'text',p:[b.x0-1500,b.y0-2300],s:`小屋伏図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
/* 軸組図（外周） */
function frameElevPrims(P,sd){
  const o=[],t=+P.t,S=P.str,d=+S.col||105,nv=nvals(P),nf=P.floors.length,L=(a,b,c)=>o.push({t:'line',a,b,c});
  let x0=1e9,x1=-1e9;
  P.floors.forEach((F,i)=>{const f=faces(F).find(q=>q.s===sd),z0=flz(P,i),last=i===nf-1;
    const A=f.A,proj=p=>(p[0]-A[0])*f.u[0]+(p[1]-A[1])*f.u[1],ofs=(()=>{const F0=P.floors[0],f0=faces(F0).find(q=>q.s===sd);return proj(f0.A)})();
    const U=a=>a-ofs; // align with floor 0 face start
    x0=Math.min(x0,U(0));x1=Math.max(x1,U(f.L));
    const top=a=>last?faceTop(P,i,f,a):z0+(+F.h);
    const seg=faceSeg(f),cs=nv.filter(c=>c.fl===i&&onSeg(seg,[c.x,c.y],20));
    const supp=cs.map(c=>proj([c.x,c.y])).sort((a,b)=>a-b);let g=0;for(let k=1;k<supp.length;k++)g=Math.max(g,supp[k]-supp[k-1]);
    const bh=bDepth(beamSize(g));
    // 土台
    if(i===0)o.push({t:'poly',pts:[[U(-d/2),z0-150],[U(f.L+d/2),z0-150],[U(f.L+d/2),z0-150+d],[U(-d/2),z0-150+d]],c:'mem'});
    // beam (胴差 / 軒桁) following top
    const prof=[0,f.L];if(last&&P.roof.type==='gable'&&((P.roof.ridge==='x')!==(sd==='S'||sd==='N')))prof.splice(1,0,f.L/2);
    o.push({t:'poly',pts:[...prof.map(a=>[U(a),top(a)]),...prof.slice().reverse().map(a=>[U(a),top(a)-bh])],c:'mem'});
    const zb=i===0?z0-150+d:z0;
    // columns
    for(const c of cs){const a=proj([c.x,c.y]),zt=top(a)-bh;o.push({t:'poly',pts:[[U(a)-d/2,zb],[U(a)+d/2,zb],[U(a)+d/2,zt],[U(a)-d/2,zt]],c:c.tc?'mem':'colu'});
      o.push({t:'text',p:[U(a),zb+160],s:c.hw[1],h:150,c:'dt',v:'b'})}
    // openings
    for(const op of (F.ops||[]).filter(q=>q.s===sd)){const a=+op.at,w=+op.w,s0=z0+(+op.sill),s1=s0+(+op.h);
      o.push({t:'poly',pts:[[U(a),s0],[U(a+w),s0],[U(a+w),s1],[U(a),s1]],c:'beyond'});
      if(+op.sill>0)o.push({t:'poly',pts:[[U(a),s0-45],[U(a+w),s0-45],[U(a+w),s0],[U(a),s0]],c:'mem2'});
      o.push({t:'poly',pts:[[U(a),s1],[U(a+w),s1],[U(a+w),s1+60],[U(a),s1+60]],c:'mem2'})}
    // bearing walls
    for(const w of bwalls(P,i).filter(q=>q.s===sd)){const a=proj(segXY(w,w.a)),b2=proj(segXY(w,w.b)),aa=Math.min(a,b2),bb=Math.max(a,b2);
      const zt0=Math.min(top(aa),top(bb))-bh;
      if(w.k==='ply'||w.k==='plybr'){for(let s=-(zt0-zb);s<bb-aa;s+=300){const pa=[Math.max(aa,aa+s),zb+Math.max(0,-s)],pb=[Math.min(bb,aa+s+(zt0-zb)),zb+Math.min(zt0-zb,bb-aa-s)];if(pb[0]-pa[0]>10)L([U(pa[0]),pa[1]],[U(pb[0]),pb[1]],'ply')}}
      if(w.k==='br'||w.k==='plybr'||w.k==='brx'){const n=Math.max(1,Math.round((bb-aa)/1820));for(let k=0;k<n;k++){const p0=aa+(bb-aa)*k/n,p1=aa+(bb-aa)*(k+1)/n;L([U(p0),zb],[U(p1),zt0],'brace');if(w.k==='brx')L([U(p0),zt0],[U(p1),zb],'brace')}}
      o.push({t:'text',p:[U((aa+bb)/2),zb-260],s:`倍率${w.m}`,h:120,c:'tx2'})}
    o.push({t:'text',p:[U(-d)-120,z0+300],s:F.name,h:170,c:'tx',al:'r'});
  });
  L([x0-1200,0],[x1+1200,0],'gl');o.push({t:'text',p:[x0-1200,60],s:'GL',h:150,c:'tx',al:'l',v:'b'});
  levelLines(P,o,x0-600,x1+600,x1+900);
  o.push({t:'text',p:[x0-600,-900],s:`${SIDE_JA[sd]}側 軸組図  S=1:{S}　（柱の足元の文字は接合金物の記号）`,h:230,c:'ttl',al:'l'});
  return o;
}
/* 金物（N値）伏図 */
function hwPlanPrims(P,i){
  const F=P.floors[i],o=[],b=bbAll(P),d=+P.str.col||105;gridPrims(P,o,b);underlay(F,o);
  for(const w of bwalls(P,i)){memb(o,w,60,'bwall')}
  for(const c of nvals(P).filter(c=>c.fl===i)){sq(o,c.x,c.y,d,'colm');if(c.tc)o.push({t:'arc',c:[c.x,c.y],r:d*0.95,a0:0,a1:360,cl:'sym'});
    const big=c.N>1.6+1e-9;o.push({t:'text',p:[c.x+90,c.y+110],s:c.hw[1],h:big?190:150,c:big?'ttl':'dt',al:'l',v:'b'})}
  o.push({t:'text',p:[b.x0-1500,b.y0-2300],s:`${F.name} 耐力壁・柱頭柱脚金物 配置図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
function strViews(P){ // [{k,name,o()}]
  const v=[{k:'fnd',name:'基礎伏図',o:()=>fndPrims(P)},{k:'sill',name:'土台・1階床伏図',o:()=>sillPrims(P)}];
  for(let i=1;i<P.floors.length;i++)v.push({k:'fl'+i,name:`${P.floors[i].name}床伏図`,o:()=>floorFramePrims(P,i)});
  v.push({k:'roof',name:'小屋伏図',o:()=>roofFramePrims(P)});
  for(const s of SIDES)v.push({k:'ax'+s,name:`${SIDE_JA[s]}側 軸組図`,o:()=>frameElevPrims(P,s)});
  P.floors.forEach((F,i)=>v.push({k:'hw'+i,name:`${F.name} 金物配置図`,o:()=>hwPlanPrims(P,i)}));
  return v;
}
/* ---- tables ---- */
function wallTables(P){
  const wc=wallCalc(P),L=wc.load,r1=x=>x.toFixed(1),r2=x=>x.toFixed(2),r3=x=>x.toFixed(3);
  const t1=table('荷重（壁量計算用・単位面積あたり N/㎡）',['部分','仕様','荷重'],[
    ['屋根（屋根面積あたり・天井含む）',ROOFW[P.str.roofW][0],L.g1],['外壁（外壁面積あたり）',WALLW[P.str.wallW][0],L.g2],['内壁（床面積あたり）','せっこうボード',L.g3],['床（床面積あたり）','構造用合板 t24＋仕上げ',L.g4],['積載荷重（地震用）','住宅の居室',L.p1],['天井断熱材（床面積あたり）','',L.d1],['太陽光発電設備（屋根面積あたり）',P.str.pv?'あり':'なし',L.d2],['外壁断熱材（外壁面積あたり）','',L.d3],['高断熱窓（窓面積あたり）','複層ガラス',L.d4]],[58,46,18],5,2.3,
    [`屋根面積 ${r2(wc.roofA)}㎡　外壁面積 ${wc.wallA.map((a,i)=>P.floors[i].name+' '+r2(a)+'㎡').join('　')}`,'荷重の値は目安。使う材料の重さで設計者が決めること。']);
  const t2=table('必要壁量（令46条　Lw＝Ai・C0・ΣWi／(0.0196・Afi)）',['階','ΣWi kN','αi','Ai','Afi ㎡','Lw cm/㎡','地震 cm'],wc.rows.map(r=>[P.floors[r.i].name,r1(r.W),r3(r.a),r3(r.Ai),r2(r.Af),String(r.Lw),r1(r.reqEX)]),[16,20,15,15,18,18,20],5,2.3,
    [`h＝${r2(wc.h)}m　T＝0.03h＝${r3(wc.T)}秒　C0＝${wc.c0}　Ai＝1＋(1/√αi−αi)×2T/(1＋3T)`]);
  const t3=table(`壁量の判定（風：見付面積×${wc.wind}cm/㎡、FL＋1.35mより上）`,['階','方向','地震 cm','見付㎡','風 cm','必要 cm','存在 cm','判定'],wc.rows.flatMap(r=>[[P.floors[r.i].name,'X（東西）',r1(r.reqEX),r2(r.AwX),r1(r.reqWX),r1(r.reqX),r1(r.exX),r.okX?'適':'不適'],[P.floors[r.i].name,'Y（南北）',r1(r.reqEY),r2(r.AwY),r1(r.reqWY),r1(r.reqY),r1(r.exY),r.okY?'適':'不適']]),[12,18,17,15,17,17,17,11],5,2.3,
    [`外周：${WALLT[P.str.ext][0]}（倍率${WALLT[P.str.ext][1]}）　間仕切り：${WALLT[P.str.int][0]}（倍率${WALLT[P.str.int][1]}）`,'長さ90cm未満の壁と開口部は耐力壁に数えていない。X方向の壁は東西に延びる壁。']);
  const t4=table('壁の配置のつり合い（四分割法）',['階','方向','側端','床面積㎡','必要 cm','存在 cm','充足率','壁率比','判定'],wc.quarter.flatMap(q=>q.res.map((x,k)=>[k?'':P.floors[q.fl].name,k?'':q.dir,x.side,r2(x.area),r1(x.req),r1(x.ex),r2(Math.min(x.rate,9)),k?'':r2(q.ratio),k?'':(q.ok?'適':'不適')])),[12,10,10,17,16,16,14,14,11],5,2.3,
    ['充足率が両側とも1を超えるか、壁率比（小さい充足率÷大きい充足率）が0.5以上なら適。']);
  const cc=colCheck(P,wc);
  const t5=table(`柱の小径（座屈の検討　${(WOOD[P.str.wood]||WOOD.sugi)[0]} Fc＝${(WOOD[P.str.wood]||WOOD.sugi)[1]}N/mm²）`,['階','柱','横架材間 mm','λ','η','W0 kN/㎡','負担できる㎡','最大負担㎡','判定'],cc.map(c=>[c.name,`${c.d}角`,fmt(c.l),r1(c.lam),r3(c.eta),r2(c.W0),r2(c.Aa),r2(c.trib),c.ok?'適':'不適']),[12,13,19,12,13,17,19,17,11],5,2.3,
    ['λ＝3.46×l/d（150以下）、η：λ≦30は1、λ≦100は1.3−0.01λ、それ以上は3000/λ²','負担できる面積＝1.1Fc/3×η×d²÷W0。W0は地震用の重さに柱用の積載荷重の差（0.7kN/㎡）を加えた値。']);
  return {wc,cc,tabs:[t1,t2,t3,t4,t5]};
}
function nTable(P,fl){
  const G=gridOf(P),rows=nvals(P).filter(c=>c.fl===fl).map((c,k)=>[colName(c,G),c.cor?'出隅':'',c.A1x.toFixed(1),c.A1y.toFixed(1),c.A2?c.A2.toFixed(1):'',c.B.toFixed(1),c.Lc.toFixed(1),c.N.toFixed(2),c.hw[1]]);
  return table(`${P.floors[fl].name} 柱頭柱脚の接合（N値計算）`,['柱の位置','','A1(X)','A1(Y)','A2','B1','L','N','金物'],rows,[34,10,12,12,10,10,10,12,12],3.9,2.1);
}
function hwLegend(){return table('接合金物の記号（平12建告1460号の表）',['記号','N値','金物の例'],HW.map(h=>[h[1],'≦'+h[0],h[2]]),[12,14,70],4.2,2.2,['N値＝A1×B1−L（最上階・平屋）、A1×B1＋A2×B2−L（その下の階）','筋かいがあるときは向きによる補正の代わりに安全側に0.5を足した']);}
function nCSV(P){const G=gridOf(P);return '\ufeff'+[['階','柱の位置','出隅','A1(X)','A1(Y)','A2','B1','L','N値','記号','金物'].join(','),...nvals(P).map(c=>[P.floors[c.fl].name,colName(c,G),c.cor?'出隅':'',c.A1x.toFixed(2),c.A1y.toFixed(2),(c.A2||0).toFixed(2),c.B,c.Lc,c.N.toFixed(2),c.hw[1],c.hw[2]].join(','))].join('\r\n')}
function wallCSV(P){const wc=wallCalc(P),L=[['階','方向','地震の必要壁量cm','見付面積㎡','風の必要壁量cm','必要cm','存在cm','判定'].join(',')];for(const r of wc.rows){L.push([P.floors[r.i].name,'X',r.reqEX.toFixed(1),r.AwX.toFixed(2),r.reqWX.toFixed(1),r.reqX.toFixed(1),r.exX.toFixed(1),r.okX?'適':'不適'].join(','));L.push([P.floors[r.i].name,'Y',r.reqEY.toFixed(1),r.AwY.toFixed(2),r.reqWY.toFixed(1),r.reqY.toFixed(1),r.exY.toFixed(1),r.okY?'適':'不適'].join(','))}return '\ufeff'+L.join('\r\n')}
if(typeof module!=='undefined')module.exports={bwalls,colsOf,nvals,wallCalc,colCheck,strViews,wallTables,nTable,hwLegend,gridOf};
