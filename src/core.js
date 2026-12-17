/* ===== core: model, plan drawing, DXF (no DOM) ===== */
const SIDES=['S','E','N','W'];
const SIDE_JA={S:'南',E:'東',N:'北',W:'西'};
const OPK={win:'窓',full:'掃出し窓',door:'ドア'};
const FURN={bedS:['シングルベッド',1000,2000,450],bedD:['ダブルベッド',1400,2000,450],sofa:['ソファ',1800,850,750],dtable:['ダイニングテーブル',1500,850,700],ltable:['ローテーブル',900,500,400],chair:['いす',450,450,800],desk:['机',1000,600,700],tv:['テレビ台',1500,400,450],shelf:['本棚',900,350,1800],fridge:['冷蔵庫',700,700,1800],closet:['収納',1800,600,2100],plant:['観葉植物',500,500,1200]};
function furnWD(u){const K=FURN[u.k]||FURN.chair;return [+(u.w||K[1]),+(u.d||K[2])]}
function furnFoot(u){const [w,d]=furnWD(u),q=((+u.r||0)%180+180)%180===90,W=q?d:w,D=q?w:d;return {x0:+u.x-W/2,y0:+u.y-D/2,x1:+u.x+W/2,y1:+u.y+D/2,W,D}}
function furnPrims(u){ // centre u.x,u.y; local width along x, back/head toward +y; r = degrees CCW
  const [w,d]=furnWD(u),o=[],a=(+u.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),T=(x,y)=>[+u.x+x*c-y*s,+u.y+x*s+y*c];
  const R=(x0,y0,x1,y1)=>o.push({t:'poly',pts:[T(x0,y0),T(x1,y0),T(x1,y1),T(x0,y1)],c:'furn'}),L=(x0,y0,x1,y1)=>o.push({t:'line',a:T(x0,y0),b:T(x1,y1),c:'furn'});
  const hw=w/2,hd=d/2;R(-hw,-hd,hw,hd);
  switch(u.k){
    case 'bedS':case 'bedD':{const n=u.k==='bedD'?2:1,pw=(w-100)/n;for(let k=0;k<n;k++)R(-hw+75+k*pw,hd-330,-hw+25+(k+1)*pw,hd-80);L(-hw,hd-600,hw,hd-600);break}
    case 'sofa':R(-hw,hd-200,hw,hd);R(-hw,-hd,-hw+180,hd-200);R(hw-180,-hd,hw,hd-200);break;
    case 'dtable':{const n=Math.max(1,Math.floor(w/600));for(let k=0;k<n;k++){const cx=-hw+w*(k+0.5)/n;R(cx-200,hd+80,cx+200,hd+430);R(cx-200,-hd-430,cx+200,-hd-80)}break}
    case 'chair':L(-hw,hd-80,hw,hd-80);break;
    case 'desk':R(-200,-hd-380,200,-hd-30);break;
    case 'tv':R(-hw+100,hd-120,hw-100,hd-60);break;
    case 'shelf':L(-hw,-hd,hw,hd);break;
    case 'closet':L(-hw,-hd+60,hw,-hd+60);L(-hw,hd,hw,-hd+60);break;
    case 'fridge':L(-hw,-hd,hw,hd);L(-hw,hd,hw,-hd);break;
    case 'plant':o.push({t:'arc',c:T(0,0),r:Math.max(60,Math.min(w,d)/2-40),a0:0,a1:360,cl:'furn'});break;
  }
  const q=((+u.r||0)%180+180)%180===90;
  if(Math.min(w,d)>=380)o.push({t:'text',p:T(0,/^bed/.test(u.k)?-150:0),s:(FURN[u.k]||FURN.chair)[0],h:Math.max(60,Math.min(110,Math.max(w,d)/12)),c:'furt',rot:q?90:0});
  return o;
}
const fmt=n=>Math.round(n).toLocaleString('en-US');
function flz(P,i){let z=+P.base;for(let k=0;k<i;k++)z+=+P.floors[k].h;return z}
function topZ(P){const n=P.floors.length-1;return flz(P,n)+(+P.floors[n].h)}
function faces(F){
  const W=+F.W,D=+F.D,ox=+F.ox,oy=+F.oy;
  const c=[[ox,oy],[ox+W,oy],[ox+W,oy+D],[ox,oy+D]];
  return SIDES.map((s,i)=>({s,A:c[i],B:c[(i+1)%4],L:i%2?D:W,n:[[0,-1],[1,0],[0,1],[-1,0]][i],u:[[1,0],[0,1],[-1,0],[0,-1]][i]}));
}
function pt(f,a){return [f.A[0]+f.u[0]*a,f.A[1]+f.u[1]*a]}
function roofZ(P,x,y){
  const F=P.floors[P.floors.length-1],r=P.roof,s=(+r.pitch)/10,t=topZ(P);
  const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D;
  if(r.type==='flat')return t;
  if(r.type==='shed'){const u={N:y-oy,S:oy+D-y,E:x-ox,W:ox+W-x}[r.dir];return t+s*u}
  const u=r.ridge==='x'?Math.min(y-oy,oy+D-y):Math.min(x-ox,ox+W-x);
  return t+s*u;
}
function roofPanels(P){ // list of quads [[x,y,z]x4] (underside), mm
  const F=P.floors[P.floors.length-1],r=P.roof,t=+P.t,e=+r.eave;
  if(r.type==='flat')return [];
  const X0=+F.ox-t/2-e,X1=+F.ox+(+F.W)+t/2+e,Y0=+F.oy-t/2-e,Y1=+F.oy+(+F.D)+t/2+e;
  const q=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[x,y,roofZ(P,x,y)]);
  if(r.type==='shed')return [q(X0,Y0,X1,Y1)];
  if(r.ridge==='x'){const ym=+F.oy+(+F.D)/2;return [q(X0,Y0,X1,ym),q(X0,ym,X1,Y1)]}
  const xm=+F.ox+(+F.W)/2;return [q(X0,Y0,xm,Y1),q(xm,Y0,X1,Y1)];
}
function faceTop(P,i,f,a){ // wall top height (absolute mm) at a along face
  const last=i===P.floors.length-1,z0=flz(P,i),h=+P.floors[i].h;
  if(!last)return z0+h;
  if(P.roof.type==='flat')return z0+h+(+P.roof.parapet);
  const [x,y]=pt(f,a);return roofZ(P,x,y);
}
function onEdge(F,x1,y1,x2,y2){
  const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D,e=1;
  if(Math.abs(y1-y2)<e)return Math.abs(y1-oy)<e||Math.abs(y1-oy-D)<e;
  return Math.abs(x1-ox)<e||Math.abs(x1-ox-W)<e;
}
function partitions(F){ // merged interior segments {o:'h'|'v',c,a,b}
  const g=new Map();
  for(const r of F.rooms){
    const x=+r.x,y=+r.y,w=+r.w,d=+r.d;
    const E=[[x,y,x+w,y],[x+w,y,x+w,y+d],[x,y+d,x+w,y+d],[x,y,x,y+d]];
    for(const [x1,y1,x2,y2] of E){
      if(onEdge(F,x1,y1,x2,y2))continue;
      const h=Math.abs(y1-y2)<1,k=(h?'h':'v')+Math.round(h?y1:x1);
      const a=h?Math.min(x1,x2):Math.min(y1,y2),b=h?Math.max(x1,x2):Math.max(y1,y2);
      if(!g.has(k))g.set(k,[]);g.get(k).push([a,b]);
    }
  }
  // rebuild properly with orientation
  const res=[];
  for(const [k,iv] of g){
    iv.sort((p,q)=>p[0]-q[0]);let cur=null;
    const push=()=>cur&&res.push({o:k[0],c:+k.slice(1),a:cur[0],b:cur[1]});
    for(const s of iv){if(cur&&s[0]<=cur[1]+1)cur[1]=Math.max(cur[1],s[1]);else{push();cur=[...s]}}
    push();
  }
  return res;
}
function doorSeg(dr){const n=dr.dir==='N'||dr.dir==='S';return {o:n?'h':'v',c:n?+dr.y:+dr.x,a:n?+dr.x:+dr.y,b:(n?+dr.x:+dr.y)+(+dr.w)}}
function partsCut(F,tol){ // partitions minus interior door gaps
  let segs=partitions(F);
  for(const dr of F.doors||[]){const g=doorSeg(dr),out=[];
    for(const s of segs){if(s.o!==g.o||Math.abs(s.c-g.c)>tol||g.b<=s.a||g.a>=s.b){out.push(s);continue}
      if(g.a>s.a)out.push({...s,b:g.a});if(g.b<s.b)out.push({...s,a:g.b})}
    segs=out}
  return segs.filter(s=>s.b-s.a>1);
}
function solids(f,ops,a0,a1){ // intervals of face not cut by openings
  const cuts=ops.filter(o=>o.s===f.s).map(o=>[+o.at,+o.at+(+o.w)]).sort((p,q)=>p[0]-q[0]);
  const out=[];let a=a0;
  for(const [c0,c1] of cuts){if(c0>a)out.push([a,Math.min(c0,a1)]);a=Math.max(a,c1)}
  if(a<a1)out.push([a,a1]);
  return out.filter(s=>s[1]-s[0]>0.5);
}
const ROOMC=[[/浴|風呂|洗面|脱衣|トイレ|WC/,'wet'],[/玄関|土間|ポーチ/,'ent'],[/階段/,'st'],[/LDK|リビング|居間|ダイニング|キッチン|台所/,'ldk']];
function roomKind(n){for(const [re,k] of ROOMC)if(re.test(n||''))return k;return 'rm'}
function planPrims(P,i){
  const F=P.floors[i],t=+P.t,ti=+P.ti,o=[];
  const L=(a,b,c)=>o.push({t:'line',a,b,c});
  // room fills
  for(const r of F.rooms)o.push({t:'rect',x:+r.x,y:+r.y,w:+r.w,h:+r.d,c:'f-'+roomKind(r.n)});
  // stairs treads
  for(const r of F.rooms)if(/階段/.test(r.n||'')){
    const x=+r.x,y=+r.y,w=+r.w,d=+r.d,long=d>=w,len=long?d:w,n=Math.max(2,Math.floor(len/250));
    for(let k=1;k<n;k++){const s=len*k/n;long?L([x,y+s],[x+w,y+s],'thin'):L([x+s,y],[x+s,y+d],'thin')}
    if(i<P.floors.length-1){
      const a=long?[x+w/2,y+150]:[x+150,y+d/2],b=long?[x+w/2,y+d-200]:[x+w-200,y+d/2];
      L(a,b,'thin');const dx=long?0:1,dy=long?1:0;
      L(b,[b[0]-dx*150-dy*100,b[1]-dy*150-dx*100],'thin');L(b,[b[0]-dx*150+dy*100,b[1]-dy*150+dx*100],'thin');
      o.push({t:'text',p:[a[0]+(long?0:0),a[1]-(long?120:0)-(long?0:0)],s:'UP',h:150,c:'tx2'});
    }
  }
  // partitions
  const dset=(F.doors||[]).map(doorSeg),isEnd=(s,v)=>dset.some(g=>g.o===s.o&&Math.abs(g.c-s.c)<ti&&(Math.abs(g.a-v)<1||Math.abs(g.b-v)<1));
  for(const s0 of partsCut(F,ti)){
    const s={...s0,a:isEnd(s0,s0.a)?s0.a+ti/2:s0.a,b:isEnd(s0,s0.b)?s0.b-ti/2:s0.b};
    if(s.o==='h'){o.push({t:'rect',x:s.a-ti/2,y:s.c-ti/2,w:s.b-s.a+ti,h:ti,c:'pt'});L([s.a,s.c-ti/2],[s.b,s.c-ti/2],'dxf');L([s.a,s.c+ti/2],[s.b,s.c+ti/2],'dxf')}
    else{o.push({t:'rect',x:s.c-ti/2,y:s.a-ti/2,w:ti,h:s.b-s.a+ti,c:'pt'});L([s.c-ti/2,s.a],[s.c-ti/2,s.b],'dxf');L([s.c+ti/2,s.a],[s.c+ti/2,s.b],'dxf')}
  }
  for(const dr of F.doors||[]){
    const g=doorSeg(dr),w=+dr.w,h=g.o==='h';
    const along=h?[1,0]:[0,1],inv={N:[0,1],S:[0,-1],E:[1,0],W:[-1,0]}[dr.dir]||[0,1];
    const hinge=dr.hr?[+dr.x+along[0]*w,+dr.y+along[1]*w]:[+dr.x,+dr.y],end=[hinge[0]+inv[0]*w,hinge[1]+inv[1]*w];
    if(dr.hr){along[0]=-along[0];along[1]=-along[1]}
    for(const v of [g.a,g.b]){const q=h?[v,g.c]:[g.c,v];L([q[0]-(h?0:ti/2),q[1]-(h?ti/2:0)],[q[0]+(h?0:ti/2),q[1]+(h?ti/2:0)],'op')}
    L(hinge,end,'op');
    const ang=v=>Math.atan2(v[1],v[0])*180/Math.PI,cr=along[0]*inv[1]-along[1]*inv[0];
    o.push({t:'arc',c:hinge,r:w,a0:cr>0?ang(along):ang(inv),a1:cr>0?ang(inv):ang(along),cl:'op'});
  }
  // exterior walls
  const ops=F.ops||[];
  for(const f of faces(F)){
    const off=(p,k)=>[p[0]+f.n[0]*k,p[1]+f.n[1]*k];
    for(const [a1,a2] of solids(f,ops,-t/2,f.L+t/2)){
      const p=[off(pt(f,a1),-t/2),off(pt(f,a1),t/2),off(pt(f,a2),-t/2),off(pt(f,a2),t/2)];
      const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
      o.push({t:'rect',x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),c:'wall'});
    }
    for(const [a1,a2] of solids(f,ops,-t/2,f.L+t/2))L(off(pt(f,a1),t/2),off(pt(f,a2),t/2),'dxf');
    for(const [a1,a2] of solids(f,ops,t/2,f.L-t/2))L(off(pt(f,a1),-t/2),off(pt(f,a2),-t/2),'dxf');
    for(const op of ops.filter(q=>q.s===f.s)){
      const a=+op.at,w=+op.w,p1=pt(f,a),p2=pt(f,a+w);
      L(off(p1,-t/2),off(p1,t/2),'op');L(off(p2,-t/2),off(p2,t/2),'op');
      if(op.k==='door'){
        const hinge=off(p1,-t/2),end=[hinge[0]-f.n[0]*w,hinge[1]-f.n[1]*w];
        L(hinge,end,'op');
        const ang=v=>Math.atan2(v[1],v[0])*180/Math.PI;
        const aA=ang(f.u),aI=ang([-f.n[0],-f.n[1]]);
        const cr=f.u[0]*(-f.n[1])-f.u[1]*(-f.n[0]);
        o.push({t:'arc',c:hinge,r:w,a0:cr>0?aA:aI,a1:cr>0?aI:aA,cl:'op'});
      }else{
        L(off(p1,-t/2),off(p2,-t/2),'op');L(off(p1,t/2),off(p2,t/2),'op');
        L(off(p1,-15),off(p2,-15),'op');L(off(p1,15),off(p2,15),'op');
        if(op.k==='full')L(off(p1,-t/2+30),off(p2,-t/2+30),'op');
      }
    }
  }
  if(typeof fixtures==='function'){try{const fo=[];fixtureDraw(fo,fixtures(P,i));for(const p of fo){if(p.t==='text'&&!/^(ユニットバス|キッチン)/.test(p.s))continue;p.fxp=1;o.push(p)}}catch(_){}}
  // labels
  for(const r of F.rooms){
    const a=(+r.w)*(+r.d)/1e6,cx=+r.x+(+r.w)/2,cy=+r.y+(+r.d)/2;
    const big=Math.min(+r.w,+r.d)>1300;
    o.push({t:'text',p:[cx,cy+(big?90:60)],s:r.n||'',h:big?220:170,c:'tx',rb:[+r.x,+r.y,+r.w,+r.d]});
    o.push({t:'text',p:[cx,cy-(big?220:150)],s:`${a.toFixed(1)}㎡`+(big?` ${(a/1.62).toFixed(1)}帖`:''),h:big?150:120,c:'tx2'});
  }
  // dimensions
  const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D;
  const xs=[...new Set([ox,ox+W,...F.rooms.flatMap(r=>[+r.x,+r.x+(+r.w)])].filter(v=>v>=ox-1&&v<=ox+W+1).map(Math.round))].sort((p,q)=>p-q);
  const ys=[...new Set([oy,oy+D,...F.rooms.flatMap(r=>[+r.y,+r.y+(+r.d)])].filter(v=>v>=oy-1&&v<=oy+D+1).map(Math.round))].sort((p,q)=>p-q);
  const dimH=(vals,y,y0)=>{for(const v of vals){L([v,y0],[v,y-150],'dim');L([v-80,y-80],[v+80,y+80],'dim')}
    for(let k=1;k<vals.length;k++){L([vals[k-1],y],[vals[k],y],'dim');const len=vals[k]-vals[k-1];o.push({t:'text',p:[(vals[k-1]+vals[k])/2,y+70],s:fmt(len),h:len<700?120:160,c:'dt',v:'b'})}};
  const dimV=(vals,x,x0)=>{for(const v of vals){L([x0,v],[x+150,v],'dim');L([x-80,v-80],[x+80,v+80],'dim')}
    for(let k=1;k<vals.length;k++){L([x,vals[k-1]],[x,vals[k]],'dim');const len=vals[k]-vals[k-1];o.push({t:'text',p:[x-70,(vals[k-1]+vals[k])/2],s:fmt(len),h:len<700?120:160,c:'dt',rot:90,v:'b'})}};
  dimH(xs,oy-t/2-900,oy-t/2-250);dimH([ox,ox+W],oy-t/2-1500,oy-t/2-1000);
  dimV(ys,ox+W+t/2+900,ox+W+t/2+250);dimV([oy,oy+D],ox+W+t/2+1500,ox+W+t/2+1000);
  // north arrow + title
  const na=[ox+W+t/2+1250,oy+D+t/2+900];
  {const n0=o.length;o.push({t:'arc',c:na,r:350,a0:0,a1:360,cl:'dim'});
  L([na[0],na[1]-450],[na[0],na[1]+450],'dim');L([na[0],na[1]+450],[na[0]-150,na[1]+150],'dim');L([na[0],na[1]+450],[na[0]+150,na[1]+150],'dim');
  o.push({t:'text',p:[na[0],na[1]+520],s:'N',h:200,c:'tx',v:'b'});for(let k=n0;k<o.length;k++)o[k].na=1}
  const area=W*D/1e6;
  o.push({t:'text',p:[ox-t/2,oy-t/2-2300],s:`${F.name} 平面図  床面積 ${area.toFixed(2)}㎡（壁芯）  S=1:{S}  単位 mm`,h:230,c:'ttl',al:'l'});
  for(const u of F.furn||[])o.push(...furnPrims(u));
  return o;
}
function primBounds(o){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)};
  for(const p of o){if(p.t==='rect'){add(p.x,p.y);add(p.x+p.w,p.y+p.h)}else if(p.t==='line'){add(...p.a);add(...p.b)}else if(p.t==='arc'){add(p.c[0]-p.r,p.c[1]-p.r);add(p.c[0]+p.r,p.c[1]+p.r)}else if(p.t==='text'){const w=p.al==='l'?p.s.length*p.h:p.s.length*p.h*0.5;add(p.p[0]-(p.al==='l'?0:w),p.p[1]-p.h);add(p.p[0]+w,p.p[1]+p.h)}else if(p.t==='img'){add(p.x,p.y);add(p.x+p.w,p.y+p.h)}else if(p.t==='poly'){for(const q of p.pts)add(q[0],q[1])}}
  return {x0,y0,x1,y1};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function checks(P){
  const w=[];
  P.floors.forEach((F,i)=>{
    const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D;
    for(const r of F.rooms){if(+r.x<ox-1||+r.y<oy-1||+r.x+(+r.w)>ox+W+1||+r.y+(+r.d)>oy+D+1)w.push(`${F.name}「${r.n}」が外形からはみ出しています`)}
    const rs=F.rooms;for(let a=0;a<rs.length;a++)for(let b=a+1;b<rs.length;b++){const p=rs[a],q=rs[b];
      if(+p.x<+q.x+(+q.w)-1&&+q.x<+p.x+(+p.w)-1&&+p.y<+q.y+(+q.d)-1&&+q.y<+p.y+(+p.d)-1)w.push(`${F.name}「${p.n}」と「${q.n}」が重なっています`)}
    const fs=faces(F);
    for(const op of F.ops||[]){const f=fs.find(q=>q.s===op.s);
      if(+op.at<0||+op.at+(+op.w)>f.L)w.push(`${F.name} ${SIDE_JA[op.s]}面の${OPK[op.k]}が壁からはみ出しています`);
      if(+op.sill+(+op.h)>+F.h-150)w.push(`${F.name} ${SIDE_JA[op.s]}面の${OPK[op.k]}の上端が階高に近すぎます`)}
    for(const dr of F.doors||[]){const g=doorSeg(dr);if(!partitions(F).some(p=>p.o===g.o&&Math.abs(p.c-g.c)<+P.ti&&g.a>=p.a-1&&g.b<=p.b+1))w.push(`${F.name} 室内ドア（x ${dr.x}, y ${dr.y}）が間仕切りの上にありません`)}
  });
  return w;
}
if(typeof module!=='undefined')module.exports={planPrims,esc,fmt,SIDES,SIDE_JA,OPK,roofZ,pt,doorSeg,roomKind,checks,roofPanels,faceTop,faces,flz,topZ,partitions,partsCut,primBounds};
