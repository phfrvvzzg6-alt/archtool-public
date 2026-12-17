/* ===== site, areas, daylight, sheets ===== */
const ZONES=[['1low','第一種低層住居専用地域','res'],['2low','第二種低層住居専用地域','res'],['den','田園住居地域','res'],['1mid','第一種中高層住居専用地域','res'],['2mid','第二種中高層住居専用地域','res'],['1res','第一種住居地域','res'],['2res','第二種住居地域','res'],['qres','準住居地域','res'],['nbc','近隣商業地域','com'],['com','商業地域','com'],['qind','準工業地域','ind'],['ind','工業地域','ind'],['xind','工業専用地域','ind'],['none','用途地域の指定のない区域','com']];
const zoneOf=z=>ZONES.find(q=>q[0]===z)||ZONES[ZONES.length-1];
function polyArea(pts){let s=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];s+=p[0]*q[1]-q[0]*p[1]}return s/2}
function unionArea(rs){ // rects [x0,y0,x1,y1]
  const xs=[...new Set(rs.flatMap(r=>[r[0],r[2]]))].sort((a,b)=>a-b);let A=0;
  for(let i=0;i<xs.length-1;i++){const xm=(xs[i]+xs[i+1])/2,iv=rs.filter(r=>r[0]<=xm&&r[2]>=xm).map(r=>[r[1],r[3]]).sort((a,b)=>a[0]-b[0]);let len=0,cur=null;
    for(const s of iv){if(cur&&s[0]<=cur[1])cur[1]=Math.max(cur[1],s[1]);else{if(cur)len+=cur[1]-cur[0];cur=[...s]}}if(cur)len+=cur[1]-cur[0];A+=len*(xs[i+1]-xs[i])}
  return A;
}
function areas(P){
  const t=+P.t,rs=P.floors.map(F=>[+F.ox,+F.oy,+F.ox+(+F.W),+F.oy+(+F.D)]);
  const T=P.floors[P.floors.length-1],ex=Math.max(0,(P.roof.type==='flat'?0:t/2+(+P.roof.eave))-1000);
  if(ex>0)rs.push([+T.ox-ex,+T.oy-ex,+T.ox+(+T.W)+ex,+T.oy+(+T.D)+ex]);
  const ba=unionArea(rs)/1e6,floors=P.floors.map(F=>(+F.W)*(+F.D)/1e6),fa=floors.reduce((a,b)=>a+b,0);
  const exB=(P.existing||[]).reduce((s,e)=>s+(+e.ba||0),0),exF=(P.existing||[]).reduce((s,e)=>s+(+e.fa||0),0);
  const site=P.site&&P.site.pts.length>2?Math.abs(polyArea(P.site.pts))/1e6:0;
  return {ba,floors,fa,exB,exF,site,bcr:site?(ba+exB)/site*100:0,far:site?(fa+exF)/site*100:0,eaveEx:ex};
}
function rayPoly(pts,p,n){let best=null;
  pts.forEach((a,k)=>{const b=pts[(k+1)%pts.length],ex=b[0]-a[0],ey=b[1]-a[1],den=n[0]*ey-n[1]*ex;if(Math.abs(den)<1e-9)return;
    const wx=a[0]-p[0],wy=a[1]-p[1],tt=(wx*ey-wy*ex)/den,s=(wx*n[1]-wy*n[0])/den;if(tt>0&&s>=-1e-9&&s<=1+1e-9&&(!best||tt<best.d))best={d:tt,k}});
  return best;
}
function rayDist(P,p,n){ // from plan point p along unit normal n to site boundary; returns {d,k}
  const S=P.site;if(!S||S.pts.length<3)return null;return rayPoly(S.pts.map(q=>[+q[0],+q[1]]),p,n);
}
const LIV=/LDK|リビング|居間|ダイニング|キッチン|台所|洋室|和室|寝室|子供|書斎|個室|主寝室/;
function isLiving(r){return r.liv==='y'||(r.liv!=='n'&&LIV.test(r.n||''))}
function kCoef(zcat,D,H,road){
  const [m,c,lim]={res:[6,1.4,7000],ind:[8,1,5000],com:[10,1,4000]}[zcat];
  let K=H>0?D/H*m-c:3;
  if(road){if(K<1)K=1}else{if(D>=lim&&K<1)K=1;if(K<0)K=0}
  return Math.min(3,K);
}
function daylight(P){
  const t=+P.t,zc=zoneOf(P.site?.zone)[2],out=[];
  const solids=roofSolids(P);
  P.floors.forEach((F,i)=>{
    const z0=flz(P,i),fs=faces(F);
    for(const r of F.rooms){if(!isLiving(r))continue;
      const area=(+r.w)*(+r.d)/1e6,wins=[];
      for(const f of fs){
        // room edge on this face?
        const ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D,rx=+r.x,ry=+r.y,rw=+r.w,rd=+r.d;
        let on=false,a0=0,a1=0;
        if(f.s==='S'&&Math.abs(ry-oy)<1){on=true;a0=rx-ox;a1=a0+rw}
        if(f.s==='N'&&Math.abs(ry+rd-oy-D)<1){on=true;a0=ox+W-(rx+rw);a1=a0+rw}
        if(f.s==='E'&&Math.abs(rx+rw-ox-W)<1){on=true;a0=ry-oy;a1=a0+rd}
        if(f.s==='W'&&Math.abs(rx-ox)<1){on=true;a0=oy+D-(ry+rd);a1=a0+rd}
        if(!on)continue;
        for(const op of (F.ops||[]).filter(q=>q.s===f.s)){
          const s0=Math.max(a0,+op.at),s1=Math.min(a1,+op.at+(+op.w));if(s1-s0<1)continue;
          const A=(s1-s0)*(+op.h)/1e6,pc=pt(f,(s0+s1)/2),zc0=z0+(+op.sill)+(+op.h)/2;
          const hit=rayDist(P,pc,f.n);let D0=hit?hit.d:null,road=false,rname='';
          let other='';
          for(const e of P.existing||[]){const x=+e.x,y=+e.y,h2=rayPoly([[x,y],[x+(+e.w),y],[x+(+e.w),y+(+e.d)],[x,y+(+e.d)]],pc,f.n);if(h2&&(D0==null||h2.d<D0)){D0=h2.d;other=e.n||'既存建物'}}
          if(hit&&!other){const rd2=(P.site.roads||[]).find(q=>+q.e===hit.k);if(rd2){road=true;D0+=+rd2.w;rname=rd2.name||'道路'}}
          // candidate parts above along the normal
          let best=null;
          const cand=(s,z)=>{if(D0==null)return;const H=z-zc0,Dd=D0-s;if(H<=0)return;const v=Dd/H;if(!best||v<best.v)best={v,D:Dd,H}};
          if(P.roof.type==='flat'&&i===P.floors.length-1)cand(t/2,topZ(P)+(+P.roof.parapet));
          for(const hx of solids){const top=hx.slice(4);const xs=top.map(q=>q[0]),ys=top.map(q=>q[1]);
            for(let s=-20000;s<=6000;s+=25){const p=[pc[0]+f.n[0]*s,pc[1]+f.n[1]*s];if(p[0]<Math.min(...xs)-1||p[0]>Math.max(...xs)+1||p[1]<Math.min(...ys)-1||p[1]>Math.max(...ys)+1)continue;cand(s,roofZ(P,p[0],p[1])+RT)}}
          for(let j=i+1;j<P.floors.length;j++){const g=faces(P.floors[j]).find(q=>q.s===f.s);if(!g)continue;
            const off=(g.A[0]-f.A[0])*f.n[0]+(g.A[1]-f.A[1])*f.n[1];cand(off+t/2,flz(P,j)+(+P.floors[j].h))}
          const K=best?kCoef(zc,best.D,best.H,road):(D0==null?0:3);
          wins.push({other,face:f.s,k:op.k,A,D:best?best.D:D0,H:best?best.H:null,road,rname,K,eff:op.k==='door'?0:A*K,vent:op.k==='door'?0:A*0.5});
        }
      }
      const eff=wins.reduce((s,w)=>s+w.eff,0),vent=wins.reduce((s,w)=>s+w.vent,0);
      out.push({fl:F.name,room:r.n,area,need:area/7,eff,okL:eff>=area/7-1e-9,ventNeed:area/20,vent,okV:vent>=area/20-1e-9,wins});
    }
  });
  return out;
}
/* site plan 1:200 */
function sitePrims(P){
  const o=[],k=2,S=P.site,t=+P.t,L=(a,b,c)=>o.push({t:'line',a,b,c});
  if(!S||S.pts.length<3)return [{t:'text',p:[0,0],s:'敷地の点を3つ以上入れてください',h:400,c:'tx'}];
  const pts=S.pts.map(p=>[+p[0],+p[1]]);
  // roads
  for(const r of S.roads||[]){const a=pts[+r.e],b=pts[(+r.e+1)%pts.length];if(!a||!b)continue;
    const ex=b[0]-a[0],ey=b[1]-a[1],len=Math.hypot(ex,ey),nx=ey/len,ny=-ex/len; // outward if CCW
    const sg=polyArea(pts)>0?1:-1,w=+r.w,ext=3000;
    const ux=ex/len,uy=ey/len,A0=[a[0]-ux*ext,a[1]-uy*ext],B0=[b[0]+ux*ext,b[1]+uy*ext];
    const o1=[A0[0]+nx*sg*w,A0[1]+ny*sg*w],o2=[B0[0]+nx*sg*w,B0[1]+ny*sg*w];
    o.push({t:'poly',pts:[A0,B0,o2,o1],c:'road'});L(o1,o2,'bd2');
    const mid=[(a[0]+b[0])/2+nx*sg*w/2,(a[1]+b[1])/2+ny*sg*w/2];
    o.push({t:'text',p:mid,s:`${r.name||'道路'}  幅員 ${(w/1000).toFixed(2)}m`,h:170*k,c:'tx',rot:Math.atan2(ey,ex)*180/Math.PI%180});
    o.push({t:'text',p:[mid[0]-nx*sg*(w/2+700),mid[1]-ny*sg*(w/2+700)],s:`接道長さ ${(len/1000).toFixed(2)}m`,h:130*k,c:'dt',rot:Math.atan2(ey,ex)*180/Math.PI%180});
  }
  o.push({t:'poly',pts,c:'site'});
  pts.forEach((p,i)=>o.push({t:'text',p:[p[0]+250,p[1]+250],s:'P'+(i+1),h:120*k,c:'tx2',al:'l'}));
  // existing buildings
  for(const e of P.existing||[]){const x=+e.x,y=+e.y,w=+e.w,d=+e.d;o.push({t:'poly',pts:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],c:'exist'});
    for(let s=600;s<w+d;s+=600){const a=[x+Math.min(s,w),y+Math.max(0,s-w)],b=[x+Math.max(0,s-d),y+Math.min(s,d)];L(a,b,'hatch')}
    o.push({t:'text',p:[x+w/2,y+d/2],s:`${e.n||'既存建物'}（既存）`,h:160*k,c:'tx'})}
  // addition: 1F outline thick, upper floors dashed, eave dotted
  P.floors.forEach((F,i)=>{const x=+F.ox-t/2,y=+F.oy-t/2,w=+F.W+t,d=+F.D+t;o.push({t:'poly',pts:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],c:i?'upper':'bldg'})});
  const T=P.floors[P.floors.length-1];if(P.roof.type!=='flat'){const e=+P.roof.eave+t/2,x=+T.ox-e,y=+T.oy-e,w=+T.W+2*e,d=+T.D+2*e;o.push({t:'poly',pts:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],c:'eave'})}
  const F0=P.floors[0];o.push({t:'text',p:[+F0.ox+(+F0.W)/2,+F0.oy+(+F0.D)/2],s:'増築部分',h:180*k,c:'tx'});
  // distances from each face to boundary
  for(const f of faces(F0)){const pc=pt(f,f.L/2),p0=[pc[0]+f.n[0]*t/2,pc[1]+f.n[1]*t/2],h=rayDist(P,p0,f.n);if(!h)continue;
    const p1=[p0[0]+f.n[0]*h.d,p0[1]+f.n[1]*h.d];L(p0,p1,'dim');L([p1[0]-f.n[1]*150,p1[1]+f.n[0]*150],[p1[0]+f.n[1]*150,p1[1]-f.n[0]*150],'dim');
    o.push({t:'text',p:[(p0[0]+p1[0])/2+f.n[1]*250,(p0[1]+p1[1])/2-f.n[0]*250],s:fmt(h.d),h:150*k,c:'dt',rot:f.n[0]?0:90})}
  // north arrow
  const b=primBounds(o),na=[b.x1+1500,b.y1-1500];o.push({t:'arc',c:na,r:700,a0:0,a1:360,cl:'dim'});L([na[0],na[1]-900],[na[0],na[1]+900],'dim');L([na[0],na[1]+900],[na[0]-300,na[1]+300],'dim');L([na[0],na[1]+900],[na[0]+300,na[1]+300],'dim');o.push({t:'text',p:[na[0],na[1]+1050],s:'N',h:200*k,c:'tx',v:'b'});
  o.push({t:'text',p:[b.x0,b.y0-1800],s:'配置図  S=1:{S}',h:250*k,c:'ttl',al:'l'});
  return o;
}
/* tables as prims, paper mm, top-left at (0,0) growing down */
function table(title,head,rows,colW,rh=6,fs=2.6,note){
  const o=[],W=colW.reduce((a,b)=>a+b,0),n=rows.length+1,y0=-6;
  o.push({t:'text',p:[0,-1],s:title,h:3.4,c:'ttl',al:'l',v:'b'});
  for(let i=0;i<=n;i++)o.push({t:'line',a:[0,y0-i*rh],b:[W,y0-i*rh],c:i<2||i===n?'tb':'tl'});
  let x=0;for(let j=0;j<=colW.length;j++){o.push({t:'line',a:[x,y0],b:[x,y0-n*rh],c:j===0||j===colW.length?'tb':'tl'});x+=colW[j]||0}
  [head,...rows].forEach((r,i)=>{let xx=0;r.forEach((c,j)=>{const num=i>0&&/^-?[\d.,]+(㎡|%|m)?$/.test(String(c));o.push({t:'text',p:[num?xx+colW[j]-1.2:xx+1.2,y0-i*rh-rh/2],s:String(c),h:fs,c:'tx',al:num?'r':'l'});xx+=colW[j]})});
  let h=6+n*rh;
  if(note){for(const ln of note){h+=3.6;o.push({t:'text',p:[0,-h],s:ln,h:2.2,c:'tx2',al:'l',v:'b'})}}
  return {o,w:W,h:h+2};
}
const f2=v=>(+v).toFixed(2);
function siteTable(P){
  const S=P.site;if(!S||S.pts.length<3)return null;
  const pts=S.pts.map(p=>[+p[0]/1000,+p[1]/1000]),n=pts.length;
  const rows=pts.map((p,i)=>{const pv=pts[(i-1+n)%n],nx=pts[(i+1)%n],dy=nx[1]-pv[1];return ['P'+(i+1),p[0].toFixed(3),p[1].toFixed(3),dy.toFixed(3),(p[0]*dy).toFixed(4)]});
  const sum=rows.reduce((s,r)=>s+(+r[4]),0);
  rows.push(['','','','倍面積',Math.abs(sum).toFixed(4)],['','','','敷地面積',`${(Math.abs(sum)/2).toFixed(2)}㎡`]);
  return table('敷地求積表（座標法　単位 m）',['点','X','Y','Yn+1−Yn−1','X×(Yn+1−Yn−1)'],rows,[12,24,24,30,38]);
}
function floorTable(P){
  const A=areas(P),rows=P.floors.map((F,i)=>[`${F.name}（増築）`,`${(+F.W/1000).toFixed(3)} × ${(+F.D/1000).toFixed(3)}`,`${A.floors[i].toFixed(2)}㎡`]);
  rows.push(['増築部分 計','',`${A.fa.toFixed(2)}㎡`]);
  for(const e of P.existing||[])rows.push([`${e.n||'既存建物'}（既存）`,'',`${f2(e.fa)}㎡`]);
  rows.push(['延べ面積','',`${(A.fa+A.exF).toFixed(2)}㎡`]);
  return table('床面積求積表（壁芯　単位 m）',['部分','算式','面積'],rows,[44,52,30]);
}
function baTable(P){
  const A=areas(P),T=P.floors[P.floors.length-1],rows=[];
  // union rects listing
  P.floors.forEach((F,i)=>rows.push([`${F.name} 外形（壁芯）`,`${(+F.W/1000).toFixed(3)} × ${(+F.D/1000).toFixed(3)}`,'']));
  if(A.eaveEx>0)rows.push(['軒の出1m超の部分',`出 ${((+P.t/2+(+P.roof.eave))/1000).toFixed(3)} − 1.000`,'']);
  rows.push(['増築部分（水平投影）','',`${A.ba.toFixed(2)}㎡`]);
  for(const e of P.existing||[])rows.push([`${e.n||'既存建物'}（既存）`,'',`${f2(e.ba)}㎡`]);
  rows.push(['建築面積 合計','',`${(A.ba+A.exB).toFixed(2)}㎡`]);
  return table('建築面積求積表（単位 m）',['部分','算式','面積'],rows,[44,52,30],6,2.6,[`軒・庇の出は壁芯から ${((+P.t/2+(+P.roof.eave))/1000).toFixed(2)}m${A.eaveEx>0?'（1mを超える部分を算入）':'（1m以下のため不算入）'}`]);
}
function sumTable(P){
  const A=areas(P),S=P.site||{},z=zoneOf(S.zone),ok=(v,l)=>l===''||l==null?'':(v<=+l?'適':'不適');
  const rows=[['敷地面積',`${A.site.toFixed(2)}㎡`,''],['建築面積',`${(A.ba+A.exB).toFixed(2)}㎡`,''],['延べ面積',`${(A.fa+A.exF).toFixed(2)}㎡`,''],
    ['建ぺい率',`${A.bcr.toFixed(2)}%`,`上限 ${S.bcr}%　${ok(A.bcr,S.bcr)}`],['容積率',`${A.far.toFixed(2)}%`,`上限 ${S.far}%　${ok(A.far,S.far)}`],['用途地域',z[1],''],['建設地',P.info?.place||'','']];
  return table('面積表',['項目','数値','判定'],rows,[24,56,46]);
}
function daylightTable(P){
  const dl=daylight(P),rows=[],zc=zoneOf(P.site?.zone)[2];
  for(const r of dl){rows.push([`${r.fl} ${r.room}`,f2(r.area),f2(r.need),'','','','','',f2(r.eff),r.okL?'適':'不適',f2(r.ventNeed),f2(r.vent),r.okV?'適':'不適']);
    for(const w of r.wins)rows.push([`　${SIDE_JA[w.face]}面 ${OPK[w.k]}${w.road?'（道）':w.other?'（既存棟）':''}`,'','',f2(w.A),w.D!=null?(w.D/1000).toFixed(2):'-',w.H!=null?(w.H/1000).toFixed(2):'-',f2(w.K),f2(w.eff),'','','',f2(w.vent),''])}
  if(!dl.length)rows.push(['居室がありません','','','','','','','','','','','','']);
  const fm=zc==='res'?'K＝D/H×6−1.4（住居系）':zc==='ind'?'K＝D/H×8−1（工業系）':'K＝D/H×10−1（商業系・指定なし）';
  return table('採光・換気計算表（単位 m・㎡）',['居室／開口部','床面積','必要採光','開口面積','D','H','K','有効面積','有効計','採光','必要換気','換気面積','換気'],rows,[30,12,13,13,10,10,9,13,12,9,13,13,9],5.2,2.3,
   [`採光補正係数 ${fm}。上限3。道に面する場合は1未満でも1とし、Dは道の反対側の境界線まで。`,'必要採光＝床面積×1/7、必要換気＝床面積×1/20。引違い窓・掃出し窓は開く部分を開口面積の1/2とした。ドアは採光に算入しない。','Dは開口部の直上にある建築物の各部分（軒先・上階の壁など）から隣地境界線（同一敷地内の他の建築物に面する場合はその建築物）まで、Hはその部分から開口部の中心まで。最も小さいD/Hを採用。']);
}
function dlCSV(P){
  const L=[['階','居室','床面積','必要採光','面','種類','開口面積','D(m)','H(m)','K','有効採光','換気面積'].join(',')];
  for(const r of daylight(P)){for(const w of r.wins)L.push([r.fl,r.room,f2(r.area),f2(r.need),SIDE_JA[w.face],OPK[w.k],f2(w.A),w.D!=null?(w.D/1000).toFixed(2):'',w.H!=null?(w.H/1000).toFixed(2):'',f2(w.K),f2(w.eff),f2(w.vent)].join(','));
    L.push([r.fl,r.room+' 計',f2(r.area),f2(r.need),'','','','','','',f2(r.eff)+(r.okL?' 適':' 不適'),f2(r.vent)+(r.okV?' 適':' 不適')].join(','))}
  return '\ufeff'+L.join('\r\n');
}
if(typeof module!=='undefined')module.exports={areas,daylight,sitePrims,siteTable,floorTable,baTable,sumTable,daylightTable,dlCSV,ZONES};
