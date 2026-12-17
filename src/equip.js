/* ===== equipment: electrical, plumbing, ventilation ===== */
const RK=[['bath',/浴|風呂/],['wash',/洗面|脱衣/],['wc',/トイレ|WC|便所/],['ent',/玄関|土間/],['stair',/階段/],['hall',/ホール|廊下/],['ldk',/LDK|リビング|居間|ダイニング|キッチン|台所/],['store',/納戸|収納|物入|クローゼット|WIC|パントリー/]];
const rkind=r=>{for(const [k,re] of RK)if(re.test(r.n||''))return k;return 'room'};
const INW={S:[0,1],N:[0,-1],W:[1,0],E:[-1,0]};
function roomSides(r){const x=+r.x,y=+r.y,w=+r.w,d=+r.d;return {S:{o:'h',c:y,a:x,b:x+w},N:{o:'h',c:y+d,a:x,b:x+w},W:{o:'v',c:x,a:y,b:y+d},E:{o:'v',c:x+w,a:y,b:y+d}}}
function extSides(F,r){const s=roomSides(r),fs=faces(F).map(faceSeg),out=[];for(const k of SIDES){const q=s[k];if(fs.some(f=>f.o===q.o&&near(f.c,q.c,5)))out.push(k)}return out}
function roomDoorGaps(F,r){
  const s=roomSides(r),out=[];
  for(const dr of F.doors||[]){const g=doorSeg(dr);for(const k of SIDES){const q=s[k];if(q.o===g.o&&near(q.c,g.c,60)&&g.a<q.b&&g.b>q.a)out.push({side:k,a:Math.max(g.a,q.a),b:Math.min(g.b,q.b)})}}
  for(const f of faces(F))for(const op of (F.ops||[]).filter(o=>o.s===f.s&&o.k!=='win')){const p1=pt(f,+op.at),p2=pt(f,+op.at+(+op.w)),fs=faceSeg(f),a=Math.min(fs.o==='h'?p1[0]:p1[1],fs.o==='h'?p2[0]:p2[1]),b=Math.max(fs.o==='h'?p1[0]:p1[1],fs.o==='h'?p2[0]:p2[1]);
    for(const k of SIDES){const q=s[k];if(q.o===fs.o&&near(q.c,fs.c,5)&&a<q.b&&b>q.a)out.push({side:k,a:Math.max(a,q.a),b:Math.min(b,q.b),ext:op.k})}}
  return out;
}
const along=(q,v,off,side)=>{const p=segXY(q,v),n=INW[side];return [p[0]+n[0]*off,p[1]+n[1]*off]};
function dot(o,p,r,c='symf'){const n=8;o.push({t:'poly',pts:Array.from({length:n},(_,k)=>[p[0]+r*Math.cos(k*Math.PI*2/n),p[1]+r*Math.sin(k*Math.PI*2/n)]),c})}
function circ(o,p,r,c='sym'){o.push({t:'arc',c:p,r,a0:0,a1:360,cl:c})}
function lab(o,p,s,h=100,al='l',dx=140,dy=0,c='tx'){o.push({t:'text',p:[p[0]+dx,p[1]+dy],s,h,c,al})}
const SYM={
  CL:(o,p)=>{circ(o,p,150);o.push({t:'line',a:[p[0]-106,p[1]-106],b:[p[0]+106,p[1]+106],c:'sym'},{t:'line',a:[p[0]-106,p[1]+106],b:[p[0]+106,p[1]-106],c:'sym'});lab(o,p,'CL',100,'l',180)},
  DL:(o,p)=>{circ(o,p,100);dot(o,p,35);lab(o,p,'DL',90,'l',130)},
  WP:(o,p)=>{circ(o,p,150);o.push({t:'line',a:[p[0]-106,p[1]-106],b:[p[0]+106,p[1]+106],c:'sym'},{t:'line',a:[p[0]-106,p[1]+106],b:[p[0]+106,p[1]-106],c:'sym'});lab(o,p,'防湿',90,'l',180)},
  BL:(o,p)=>{circ(o,p,110);dot(o,[p[0],p[1]],40);lab(o,p,'BL',90,'l',150)},
  SW:(o,p,t='')=>{dot(o,p,55);if(t)lab(o,p,t,90,'l',90,60)},
  OUT:(o,p,t='')=>{circ(o,p,90);o.push({t:'line',a:[p[0]-30,p[1]-50],b:[p[0]-30,p[1]+50],c:'sym'},{t:'line',a:[p[0]+30,p[1]-50],b:[p[0]+30,p[1]+50],c:'sym'});if(t)lab(o,p,t,90,'l',120,-90)},
  TV:(o,p)=>{circ(o,p,90);circ(o,p,40);lab(o,p,'TV',80,'l',120,-90)},
  SD:(o,p)=>{circ(o,p,130);o.push({t:'text',p,s:'S',h:150,c:'tx'})},
  VF:(o,p)=>{o.push({t:'poly',pts:[[p[0]-150,p[1]-150],[p[0]+150,p[1]-150],[p[0]+150,p[1]+150],[p[0]-150,p[1]+150]],c:'symb'});o.push({t:'text',p,s:'VF',h:110,c:'tx'})},
  SA:(o,p)=>{circ(o,p,110);o.push({t:'text',p,s:'SA',h:90,c:'tx'})},
  PB:(o,p,side)=>{const h=side==='S'||side==='N';o.push({t:'poly',pts:h?[[p[0]-300,p[1]-75],[p[0]+300,p[1]-75],[p[0]+300,p[1]+75],[p[0]-300,p[1]+75]]:[[p[0]-75,p[1]-300],[p[0]+75,p[1]-300],[p[0]+75,p[1]+300],[p[0]-75,p[1]+300]],c:'symf'});lab(o,p,'分電盤',110,'l',h?0:150,h?160:0)},
  TL:(o,p,t)=>{o.push({t:'poly',pts:[[p[0]-100,p[1]-100],[p[0]+100,p[1]-100],[p[0]+100,p[1]+100],[p[0]-100,p[1]+100]],c:'symb'});o.push({t:'text',p,s:'T',h:120,c:'tx'});if(t)lab(o,p,t,85,'l',140,-60)}
};
function basePlan(P,i){return planPrims(P,i).filter(p=>!p.fxp).filter(p=>p.na||!(p.c==='furt'||p.c==='dim'||p.c==='dt'||p.c==='ttl'||(p.t==='text'&&p.c==='tx2'&&p.s!=='UP')||(p.t==='arc'&&p.cl==='dim'))).map(p=>{if(p.c==='furn')return {...p,c:'furnl'};if(p.rb){const [x,y,w,d]=p.rb;return {...p,p:[x+260,y+d-300-Math.min(170,p.h)],h:Math.min(170,p.h),al:'l'}}return p})}
function sidePick(r,F,pref){const d=roomDoorGaps(F,r).map(g=>g.side),cand=pref.filter(s=>!d.includes(s));return cand[0]||pref[0]}
/* ---- user edits: F.eqo {key:[x,y] | {d:[dx,dy]} | 0}, F.eqa [{c,k,x,y,lab,r,q}] ---- */
let EQH=[],EQL=[];
function simpl(P,col=true){const q=[];for(const p of P){const l=q[q.length-1];if(l&&Math.abs(l[0]-p[0])<1&&Math.abs(l[1]-p[1])<1)continue;q.push(p)}
  if(col)for(let k=q.length-2;k>=1;k--){const a=q[k-1],b=q[k],c=q[k+1];if((Math.abs(a[0]-b[0])<1&&Math.abs(b[0]-c[0])<1)||(Math.abs(a[1]-b[1])<1&&Math.abs(b[1]-c[1])<1))q.splice(k,1)}return q}
function route(o,F,key,pts,c,fl,nm){const v=(F.eqr||{})[key];const cu=Array.isArray(v);let P=cu?[pts[0],...v,pts[pts.length-1]]:pts;P=simpl(P.map(p=>[+p[0],+p[1]]),false);if(P.length<2)P=[pts[0],pts[pts.length-1]];
  for(let k=0;k+1<P.length;k++)o.push({t:'line',a:P[k],b:P[k+1],c});EQL.push({key,c,fl,pts:P,nm,cust:cu});return P}
const LNADD={e:[['wire','配線',0]],p:[['pw','給水管',0],['ph','給湯管',0],['pd','排水管',0]],m:[['duct','ダクト φ100',100],['duct','ダクト φ150',150]]};
function lnName(u){const a=Object.values(LNADD).flat().find(q=>q[0]===u.c&&(q[2]||0)===(+u.d||0));return a?a[1]:'線'}
function userLines(o,F,i,cat){(F.eqln||[]).forEach((u,j)=>{if(!LNADD[cat].some(q=>q[0]===u.c)||!(u.pts&&u.pts.length>1))return;const P=u.pts.map(p=>[+p[0],+p[1]]);
  for(let k=0;k+1<P.length;k++)o.push({t:'line',a:P[k],b:P[k+1],c:u.c});
  if(u.c==='duct'){const e=P[P.length-1];circ(o,e,90,'duct');const a=P[0],b=P[1],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];lab(o,m,`ダクト φ${u.d||100}`,90,'l',120,120)}
  EQL.push({key:'L:'+j,cu:j,c:u.c,fl:i,pts:P,nm:lnName(u)+'（追加分）',user:1})})}
function rorth(o,F,key,a,b,c,xFirst,fl,nm){const m=xFirst?[b[0],a[1]]:[a[0],b[1]];return route(o,F,key,[a,m,b],c,fl,nm)}
function labTop(o){const L=o.filter(p=>p.rb);for(let k=o.length-1;k>=0;k--)if(o[k].rb)o.splice(k,1);o.push(...L)}
function ovV(v,p){if(v===0)return null;if(Array.isArray(v))return v;if(v&&v.d&&p)return [p[0]+v.d[0],p[1]+v.d[1]];return p}
function ovP(F,key,p){return ovV((F.eqo||{})[key],p)}
const inRoomR=(p,r)=>p[0]>=+r.x-1&&p[0]<=+r.x+(+r.w)+1&&p[1]>=+r.y-1&&p[1]<=+r.y+(+r.d)+1;
const EQADD={e:[['CL','','シーリング照明'],['DL','','ダウンライト'],['WP','','防湿型照明'],['BL','','外灯'],['SW','','スイッチ'],['SW','3','3路スイッチ'],['OUT','','コンセント'],['OUT','E','コンセント（接地極付）'],['OUT','AC','エアコン用コンセント'],['OUT','200V','200Vコンセント'],['TV','','テレビ端子'],['SD','','火災警報器'],['TL','','インターホン'],['PB','S','分電盤']],
  p:[['wc','','便器'],['lav','','洗面台・手洗い'],['wm','','洗濯機パン']],m:[['VF','','換気扇'],['SA','','給気口']]};
const eqName=(c,k,lab)=>{const a=(EQADD[c]||[]).find(q=>q[0]===k&&(q[1]===(lab||'')||k!=='OUT'&&k!=='SW'))||(EQADD[c]||[]).find(q=>q[0]===k);return a?a[2]:k};
/* ---- electrical ---- */
function elecPrims(P,i,legend=true){
  const F=P.floors[i],o=basePlan(P,i),nf=P.floors.length,hasBed=F.rooms.some(r=>rkind(r)==='room');
  let pb=false,rid='_';const items=[],cnt={};EQH=[];EQL=[];
  const fu=F.furn||[],inR=(u,r)=>+u.x>+r.x&&+u.x<+r.x+(+r.w)&&+u.y>+r.y&&+u.y<+r.y+(+r.d);
  const Y=new Proxy({},{get:(_,k)=>(o_,p,lab)=>{const c=rid+':'+k;cnt[c]=(cnt[c]||0)+1;items.push({key:`e:${rid}:${k}${cnt[c]}`,k,p,lab})}});
  for(const r of F.rooms){rid=r.n||'_';const k=rkind(r),x=+r.x,y=+r.y,w=+r.w,d=+r.d,c=[x+w/2,y+d/2],S=roomSides(r),gaps=roomDoorGaps(F,r),ex=extSides(F,r);
    const lights=[];
    if(k==='ldk'&&w*d>18e6){const lg=w>=d;for(const f of [1/3,2/3])lights.push(lg?[x+w*f,y+d/2]:[x+w/2,y+d*f])}else lights.push(c);
    const lt=k==='bath'?'WP':(k==='hall'||k==='stair'||k==='ent'||k==='wc'||k==='store')?'DL':'CL';
    lights.forEach(p=>Y[lt](o,p));
    // switch
    let sw;const g=gaps.find(q=>!q.ext||q.ext==='door')||gaps[0];
    if(g){const q=S[g.side],v=g.b+200<=q.b-100?g.b+200:g.a-200;sw=along(q,v,150,g.side)}else sw=[x+200,y+d-200];
    if(k==='bath'){const wash=F.rooms.find(q=>rkind(q)==='wash');if(wash&&g){const q=S[g.side],n=INW[g.side];const p=segXY(q,(g.a+g.b)/2+ (g.b-g.a)/2+200);sw=[p[0]-n[0]*150,p[1]-n[1]*150]}}
    const three=k==='stair'||(k==='hall'&&nf>1);
    Y.SW(o,sw,three?'3':'');
    // outlets
    const outN={ldk:4,room:2,wash:2,wc:1,ent:1,hall:1,store:1}[k]||0,lbl={wash:'E',wc:'E'}[k]||'';
    const sides=[...SIDES].sort((a,b)=>(gaps.some(q=>q.side===a)?1:0)-(gaps.some(q=>q.side===b)?1:0)||((S[b].b-S[b].a)-(S[a].b-S[a].a)));
    for(let n=0;n<outN;n++){const sd=sides[n%4],q=S[sd],f=outN>4&&n>=4?0.75:0.5;Y.OUT(o,along(q,q.a+(q.b-q.a)*(n>=4?0.25:f),130,sd),lbl)}
    if(k==='room'||k==='ldk'){const sd=ex.find(s=>s==='N'||s==='E'||s==='W')||ex[0]||'N',q=S[sd];Y.OUT(o,along(q,q.a+(q.b-q.a)*0.2,130,sd),'AC');
      const sd2=sides[1]||'S',q2=S[sd2];if(!fu.some(u=>u.k==='tv'&&inR(u,r)))Y.TV(o,along(q2,q2.a+(q2.b-q2.a)*0.3,130,sd2))}
    if(k==='ldk'){const ks=P.eq.kit||'N',q=S[ks];Y.OUT(o,along(q,q.a+(q.b-q.a)*0.15,450,ks),'E 電子レンジ');Y.OUT(o,along(q,q.a+Math.min(2400,(q.b-q.a)*0.6),450,ks),'200V IH');Y.TL(o,along(S[sides[0]],(S[sides[0]].a+S[sides[0]].b)/2+400,130,sides[0]),'インターホン親機')}
    if(k==='wash'&&!pb&&i===0){const sd=ex[0]||'W',q=S[sd];Y.PB(o,along(q,q.a+(q.b-q.a)*0.8,100,sd),sd);pb=true}
    if((k==='room')||(k==='stair'&&i===nf-1&&P.floors.some(G=>G.rooms.some(q=>rkind(q)==='room')))||(k==='ldk')){Y.SD(o,k==='ldk'?[c[0],c[1]+Math.min(1300,d*0.28)]:[c[0]+600,c[1]+300])}
    if(k==='ent'){const g2=gaps.find(q=>q.ext==='door');if(g2){const q=S[g2.side],n=INW[g2.side],p=segXY(q,(g2.a+g2.b)/2-600);const out=[p[0]-n[0]*400,p[1]-n[1]*400];Y.BL(o,out);Y.TL(o,segXY(q,g2.b+250).map((v,j)=>v-n[j]*300),'子機')}}
  }
  // outlets that follow the furniture placed on the plan
  fu.forEach((u,j)=>{const [w,dd]=furnWD(u),a=(+u.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),T=(lx,ly)=>[+u.x+lx*c-ly*s,+u.y+lx*s+ly*c],bk=dd/2+40;
    const r=F.rooms.find(z=>inR(u,z));rid=r?r.n||'_':'_';
    const put=(k,lx,lab,ly=bk)=>items.push({key:`e:fu${j}:${k}:${Math.round(lx)}`,k,p:T(lx,ly),lab});
    if(u.k==='tv'){put('TV',-180,'');put('OUT',180,'')}
    if(u.k==='desk')put('OUT',w/2-150,'');
    if(u.k==='fridge')put('OUT',0,'E');
    if(u.k==='bedS')put('OUT',w/2+150,'',dd/2-150);
    if(u.k==='bedD'){put('OUT',-w/2-150,'',dd/2-150);put('OUT',w/2+150,'',dd/2-150)}});
  rid='_';
  if(!pb&&i===0){const r=F.rooms.find(q=>rkind(q)==='hall')||F.rooms[0],ex=extSides(F,r),sd=ex[0]||'S',q=roomSides(r)[sd];Y.PB(o,along(q,(q.a+q.b)/2,100,sd),sd)}
  (F.eqa||[]).forEach((u,j)=>{if(u.c==='e')items.push({key:'u:'+j,cu:j,k:u.k,p:[+u.x,+u.y],lab:u.lab||''})});
  const live=[];
  for(const it of items){it.base=it.p;const p=it.cu!=null?it.p:ovP(F,it.key,it.p);if(!p)continue;it.p=p;live.push(it);(SYM[it.k]||SYM.OUT)(o,p,it.lab);EQH.push({key:it.key,cu:it.cu,c:'e',k:it.k,lab:it.lab,fl:i,p,r:220,au:it.base})}
  for(const L of live.filter(q=>/^(CL|DL|WP)$/.test(q.k))){const r=F.rooms.find(z=>inRoomR(L.p,z));let best=null;
    for(const s of live)if(s.k==='SW'){const d=Math.hypot(s.p[0]-L.p[0],s.p[1]-L.p[1]),inr=r&&inRoomR(s.p,r);const sc=inr?d:d+1e5;if(sc<(best?best.sc:(r?1e5+3500:3500)))best={s,sc}}
    if(best)route(o,F,'r:wire:'+L.key,[best.s.p,L.p],'wire',i,'照明の配線（スイッチから）')}
  userLines(o,F,i,'e');labTop(o);const b=primBounds(o);
  if(legend)legendBox(o,b.x1+800,b.y1,'電気設備の凡例（JIS C 0303 に準じる）',[['CL','シーリング照明'],['DL','ダウンライト'],['WP','防湿型照明（浴室）'],['BL','外灯（ブラケット）'],['SW','スイッチ（3：3路）'],['OUT','コンセント 2口（E：接地極付）'],['AC',null,'エアコン用コンセント（専用回路）',(o2,p)=>SYM.OUT(o2,p,'')],['TV','テレビ端子'],['SD','住宅用火災警報器（煙式）'],['TL','インターホン'],['PB','分電盤']],
    ['住宅用火災警報器：寝室と、寝室のある階の階段上部（消防法・市の火災予防条例）','台所への設置は市町村の条例で確かめる','IH・エアコン・電子レンジ・洗濯機・温水洗浄便座は専用回路']);
  o.push({t:'text',p:[b.x0,b.y0-600],s:`${F.name} 電気設備図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
function legendBox(o,x,y,title,items,notes=[]){const n0=o.length;
  o.push({t:'text',p:[x,y],s:title,h:170,c:'ttl',al:'l',v:'b'});let yy=y-450;
  for(const it of items){const p=[x+250,yy];if(it[3])it[3](o,p);else if(SYM[it[0]])SYM[it[0]](o,p,it[0]==='PB'?'S':'');else if(it[0].startsWith('line:')){o.push({t:'line',a:[x,yy],b:[x+500,yy],c:it[0].slice(5)})}
    o.push({t:'text',p:[x+800,yy],s:it[2]||it[1],h:130,c:'tx',al:'l'});yy-=420}
  for(const n of notes){o.push({t:'text',p:[x,yy],s:n,h:110,c:'tx2',al:'l'});yy-=230}
  for(let k=n0;k<o.length;k++)o[k].lg=1}
/* ---- fixtures (shared by plumbing / ventilation) ---- */
function fixtures(P,i){
  const F=P.floors[i],out=[];
  for(const r of F.rooms){const k=rkind(r),x=+r.x,y=+r.y,w=+r.w,d=+r.d,S=roomSides(r),ex=extSides(F,r);
    if(k==='bath'){out.push({k:'ub',r,rect:[x+30,y+30,w-60,d-60],lab:`ユニットバス ${String(Math.round(w/100)).padStart(2,'0')}${String(Math.round(d/100)).padStart(2,'0')}`,W:[x+w/2,y+d-250],H:[x+w/2+150,y+d-250],D:[x+w/2,y+d/2],dn:50})}
    if(k==='wash'){const sd=sidePick(r,F,[...ex,...SIDES]),q=S[sd],n=INW[sd],L=q.b-q.a;
      const v0=q.a+100,b1=[v0,v0+750],b2=[Math.min(q.b-740,v0+850),Math.min(q.b-100,v0+850+640)];
      const R=(a,c,dep)=>{const p1=segXY(q,a),p2=segXY(q,c);const xs=[p1[0],p2[0],p1[0]+n[0]*dep,p2[0]+n[0]*dep],ys=[p1[1],p2[1],p1[1]+n[1]*dep,p2[1]+n[1]*dep];return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]};
      out.push({k:'lav',r,rect:R(b1[0],b1[1],550),lab:'洗面化粧台 W750',W:along(q,b1[0]+250,150,sd),H:along(q,b1[0]+500,150,sd),D:along(q,b1[0]+375,250,sd),dn:40});
      if(L>1600)out.push({k:'wm',r,rect:R(b2[0],b2[1],640),lab:'洗濯機パン 640',W:along(q,b2[0]+150,120,sd),D:along(q,(b2[0]+b2[1])/2,320,sd),dn:50})}
    if(k==='wc'){const gs=roomDoorGaps(F,r).map(g=>g.side),opp={S:'N',N:'S',E:'W',W:'E'},sd=gs.length?opp[gs[0]]:(ex[0]||'N'),q=S[sd],n=INW[sd],m=(q.a+q.b)/2;
      const p=segXY(q,m);out.push({k:'wc',r,p,n,lab:'便器（温水洗浄便座）',W:along(q,m-250,120,sd),D:along(q,m,350,sd),dn:75})}
    if(k==='ldk'){const sd=P.eq.kit||'N',q=S[sd],n=INW[sd],L=Math.min(2550,q.b-q.a-200);
      const others=F.rooms.filter(z=>/bath|wash|wc/.test(rkind(z))),cx=others.length?others.reduce((s,z)=>s+(+z.x)+(+z.w)/2,0)/others.length:x,cy=others.length?others.reduce((s,z)=>s+(+z.y)+(+z.d)/2,0)/others.length:y;
      const pa=segXY(q,q.a),pb2=segXY(q,q.b),fromA=Math.hypot(pa[0]-cx,pa[1]-cy)<=Math.hypot(pb2[0]-cx,pb2[1]-cy),a0=fromA?q.a+100:q.b-100-L,a1=a0+L;
      const p1=segXY(q,a0),p2=segXY(q,a1),xs=[p1[0],p2[0],p1[0]+n[0]*650,p2[0]+n[0]*650],ys=[p1[1],p2[1],p1[1]+n[1]*650,p2[1]+n[1]*650];
      const sink=fromA?a0+L*0.3:a1-L*0.3;
      out.push({k:'kit',r,rect:[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)],lab:`キッチン L${L}（${P.eq.kheat==='gas'?'ガスこんろ':'IH'}）`,W:along(q,sink-150,150,sd),H:along(q,sink+150,150,sd),D:along(q,sink,300,sd),dn:40,hood:along(q,fromA?a1-400:a0+400,300,sd),sd})}
  }
  const cn={},res=[];
  for(const f of out){const b=`fx:${f.k}:${f.r.n||'_'}`;cn[b]=(cn[b]||0)+1;f.key=cn[b]>1?b+cn[b]:b;const v=(F.eqo||{})[f.key];if(v===0)continue;f.dd=v&&v.d?v.d:[0,0];if(v&&v.d)shiftFx(f,v.d[0],v.d[1]);res.push(f)}
  (F.eqa||[]).forEach((u,j)=>{if(u.c==='p'){const f=customFx(u);if(f){f.key='u:'+j;f.cu=j;res.push(f)}}});
  return res;
}
function shiftFx(f,dx,dy){const S=p=>p&&(p[0]+=dx,p[1]+=dy);if(f.rect){f.rect=[f.rect[0]+dx,f.rect[1]+dy,f.rect[2],f.rect[3]]}for(const k of ['W','H','D','p','hood'])if(f[k]){f[k]=[f[k][0]+dx,f[k][1]+dy]}}
function customFx(u){ // user-added fixture, back toward +y rotated by r (deg CCW)
  const a=(+u.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),T=(x,y)=>[+u.x+x*c-y*s,+u.y+x*s+y*c],back=[-s,c],n=[s,-c];
  const box=(w,d)=>{const pts=[T(-w/2,-d/2),T(w/2,-d/2),T(w/2,d/2),T(-w/2,d/2)],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]};
  if(u.k==='wc'){const p=T(0,350);return {k:'wc',p,n,lab:'便器',W:T(-250,230),D:T(0,0),dn:75}}
  if(u.k==='lav')return {k:'lav',rect:box(750,550),lab:'洗面台・手洗い',W:T(-125,125),H:T(125,125),D:T(0,25),dn:40};
  if(u.k==='wm')return {k:'wm',rect:box(640,640),lab:'洗濯機パン',W:T(-170,200),D:T(0,0),dn:50};
  return null}
function fixtureDraw(o,fx){
  for(const f of fx){
    if(f.rect){const [x,y,w,h]=f.rect;o.push({t:'poly',pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c:'fix'})}
    if(f.k==='lav'){const [x,y,w,h]=f.rect;o.push({t:'arc',c:[x+w/2,y+h/2],r:Math.min(w,h)*0.3,a0:0,a1:360,cl:'fix'})}
    if(f.k==='wm'){const [x,y,w,h]=f.rect;o.push({t:'arc',c:[x+w/2,y+h/2],r:Math.min(w,h)*0.35,a0:0,a1:360,cl:'fix'})}
    if(f.k==='ub'){const [x,y,w,h]=f.rect;o.push({t:'poly',pts:[[x+80,y+h*0.45],[x+w-80,y+h*0.45],[x+w-80,y+h-80],[x+80,y+h-80]],c:'fix'})}
    if(f.k==='kit'){const [x,y,w,h]=f.rect,sk=f.W;o.push({t:'poly',pts:[[f.D[0]-300,f.D[1]-180],[f.D[0]+300,f.D[1]-180],[f.D[0]+300,f.D[1]+180],[f.D[0]-300,f.D[1]+180]],c:'fix'});o.push({t:'arc',c:f.hood,r:180,a0:0,a1:360,cl:'fix'})}
    if(f.k==='wc'){const p=f.p,n=f.n,t=[-n[1],n[0]],P4=(a,b)=>[p[0]+n[0]*a+t[0]*b,p[1]+n[1]*a+t[1]*b];
      o.push({t:'poly',pts:[P4(20,-220),P4(20,220),P4(220,220),P4(220,-220)],c:'fix'});
      const c=P4(470,0),pts=[];for(let k=0;k<16;k++){const th=k/16*Math.PI*2;pts.push([c[0]+n[0]*250*Math.cos(th)+t[0]*190*Math.sin(th),c[1]+n[1]*250*Math.cos(th)+t[1]*190*Math.sin(th)])}o.push({t:'poly',pts,c:'fix'})}
    const [x,y,w,h]=f.rect||[f.p[0]-200,f.p[1]-200,400,400];if(f.k!=='wc')o.push({t:'text',p:[x+w/2,y+h/2+(f.k==='ub'?-h*0.25:0)],s:f.lab,h:95,c:'tx2'});
  }
}
/* ---- plumbing ---- */
function orth(o,a,b,c,xFirst=true){const m=xFirst?[b[0],a[1]]:[a[0],b[1]];o.push({t:'line',a,b:m,c},{t:'line',a:m,b,c})}
const FXN={kit:'キッチン',ub:'浴室',lav:'洗面台',wm:'洗濯機',wc:'便器'};
function nearestFace(F,p){let best=null;for(const f of faces(F)){const s=faceSeg(f),d=Math.abs((s.o==='h'?p[1]:p[0])-s.c);if(!best||d<best.d)best={d,f,s}}return best}
function plumbData(P){
  const F0=P.floors[0],t=+P.t,ox=+F0.ox,oy=+F0.oy,W=+F0.W,D=+F0.D,res={risers:[],fl:[]};
  P.floors.forEach((F,i)=>res.fl[i]=fixtures(P,i));
  // risers for upper floors: one per upper wet group, at inside of nearest exterior wall to the group's centre
  for(let i=1;i<P.floors.length;i++){const fx=res.fl[i];if(!fx.length)continue;const cx=fx.reduce((s,f)=>s+f.D[0],0)/fx.length,cy=fx.reduce((s,f)=>s+f.D[1],0)/fx.length;
    const nfc=nearestFace(P.floors[i],[cx,cy]),s=nfc.s,n=INW[nfc.f.s]||[0,0],p=s.o==='h'?[cx,s.c+(nfc.f.s==='S'?250:-250)]:[s.c+(nfc.f.s==='W'?250:-250),cy];res.risers.push({fl:i,p:ovV((P.floors[i].eqo||{})['p:riser'],p)||p,au:p})}
  // meter & outlet on road edge
  const S=P.site,rd=(S.roads||[])[0];let meter=[ox-1500,oy-2500],outlet=[ox-1000,oy-2500];
  if(rd&&S.pts.length>2){const k=+rd.e,a=S.pts[k].map(Number),b=S.pts[(k+1)%S.pts.length].map(Number),proj=p=>{const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy,u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2));return [a[0]+dx*u,a[1]+dy*u]};
    const nI=(()=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return [-dy/L,dx/L]})();
    const m=proj([ox+300,oy]),q=proj([ox-800,oy]);meter=[m[0]+nI[0]*400,m[1]+nI[1]*400];outlet=[q[0]+nI[0]*400,q[1]+nI[1]*400]}
  const o0=P.floors[0].eqo||{};res.meterA=meter;res.outletA=outlet;meter=ovV(o0['p:meter'],meter)||meter;outlet=ovV(o0['p:outlet'],outlet)||outlet;
  res.meter=meter;res.outlet=outlet;
  // heater outside on chosen face, near wet rooms of floor 0
  const hs=P.eq.heater||'W',hf=faces(F0).find(f=>f.s===hs),fx0=res.fl[0],cx=fx0.length?fx0.reduce((s,f)=>s+f.D[0],0)/fx0.length:ox,cy=fx0.length?fx0.reduce((s,f)=>s+f.D[1],0)/fx0.length:oy;
  const hsg=faceSeg(hf),hv=Math.min(Math.max(hsg.o==='h'?cx:cy,hsg.a+500),hsg.b-500),hn=hf.n;
  res.heater=[...(hsg.o==='h'?[hv,hsg.c]:[hsg.c,hv])].map((v,j)=>v+hn[j]*(t/2+450));res.heaterN=hn;
  res.heaterA=res.heater;if(o0['p:heater']){res.heater=ovV(o0['p:heater'],res.heater)||res.heater;res.heaterN=nearestFace(F0,res.heater).f.n}
  res.entry=(()=>{const f=nearestFace(F0,meter),s=f.s,v=Math.min(Math.max(s.o==='h'?meter[0]:meter[1],s.a+300),s.b-300);return s.o==='h'?[v,s.c]:[s.c,v]})();
  return res;
}
function plumbPrims(P,i,legend=true){
  const F=P.floors[i],o=basePlan(P,i),D=plumbData(P),fx=D.fl[i],t=+P.t,nf=P.floors.length;
  fixtureDraw(o,fx);EQH=[];EQL=[];
  for(const f of fx){let rc=f.rect;if(!rc){const c=[f.p[0]+f.n[0]*350,f.p[1]+f.n[1]*350];rc=[c[0]-300,c[1]-300,600,600]}const cp=[rc[0]+rc[2]/2,rc[1]+rc[3]/2],dd=f.dd||[0,0];EQH.push({key:f.key,cu:f.cu,c:'p',k:f.k,fl:i,rect:rc,p:cp,au:[cp[0]-dd[0],cp[1]-dd[1]],fx:1})}
  for(const r of D.risers)if(r.fl===i)EQH.push({key:'p:riser',c:'p',k:'riser',fl:i,p:r.p,au:r.au,r:250,fixed:1});
  if(i===0){EQH.push({key:'p:meter',c:'p',k:'meter',fl:0,p:D.meter,au:D.meterA,r:300,fixed:1},{key:'p:outlet',c:'p',k:'outlet',fl:0,p:D.outlet,au:D.outletA,r:300,fixed:1},{key:'p:heater',c:'p',k:'heater',fl:0,p:D.heater,au:D.heaterA,r:400,fixed:1})}
  const risers=D.risers;
  const src=i===0?{W:D.entry,H:D.heater}:null;
  const tgt=[...fx];
  if(i===0)for(const r of risers)tgt.push({W:r.p,H:r.p,D:null,riser:1});
  for(const f of tgt){
    const sw=i===0?D.entry:(risers.find(r=>r.fl===i)||{}).p,sh=i===0?D.heater:sw;
    const fk=f.riser?'riser':f.key,fn=f.riser?'立て管（2階へ）':(FXN[f.k]||'器具');
    if(f.W&&sw)rorth(o,F,'r:pw:'+fk,sw,f.W,'pw',true,i,`給水管（${fn}へ）`);
    if(f.H&&sh)rorth(o,F,'r:ph:'+fk,sh,f.H,'ph',false,i,`給湯管（${fn}へ）`);
  }
  // drains
  const F0=P.floors[0],ox=+F0.ox,oy=+F0.oy,W0=+F0.W,D0=+F0.D,off=700;
  const masu=[];
  const dpts=i===0?[...fx.map(f=>({p:f.D,dn:f.dn,key:f.key,k:f.k})),...risers.map(r=>({p:r.p,dn:75,riser:1,key:'riser'}))]:fx.map(f=>({p:f.D,dn:f.dn,key:f.key,k:f.k}));
  for(const d of dpts){const nfc=nearestFace(i===0?F0:F,d.p),s=nfc.s,n=nfc.f.n;
    const w=s.o==='h'?[d.p[0],s.c]:[s.c,d.p[1]];
    const dn=`排水管（${d.riser?'立て管':(FXN[d.k]||'器具')}から）`;if(i===0){const m=[w[0]+n[0]*off,w[1]+n[1]*off];route(o,F,'r:pd:'+d.key,[d.p,m],'pd',i,dn);masu.push(m)}
    else{const r=risers.find(q=>q.fl===i);if(r)rorth(o,F,'r:pd:'+d.key,d.p,r.p,'pd',s.o==='v',i,dn)}}
  if(i>0){for(const r of risers.filter(q=>q.fl===i)){circ(o,r.p,120,'pd2');lab(o,r.p,'排水・給水立て管（PS）↓',100,'l',170)}}
  if(i===0){for(const r of risers){circ(o,r.p,120,'pd2');lab(o,r.p,'PS（2階から）',100,'l',170,-150)}
    // ring around building to final masu near outlet
    const R=[ox-off,oy-off,ox+W0+off,oy+D0+off],per=2*(R[2]-R[0])+2*(R[3]-R[1]);
    const par=p=>{const [x0,y0,x1,y1]=R;if(near(p[1],y0,5))return p[0]-x0;if(near(p[0],x1,5))return (x1-x0)+(p[1]-y0);if(near(p[1],y1,5))return (x1-x0)+(y1-y0)+(x1-p[0]);return 2*(x1-x0)+(y1-y0)+(y1-p[1])};
    const ptAt=s=>{const [x0,y0,x1,y1]=R,w=x1-x0,h=y1-y0;s=((s%per)+per)%per;if(s<=w)return [x0+s,y0];s-=w;if(s<=h)return [x1,y0+s];s-=h;if(s<=w)return [x1-s,y1];s-=w;return [x0,y1-s]};
    const corners=[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]];let fin=corners[0],bd=1e18;for(const c of corners){const dd=Math.hypot(c[0]-D.outlet[0],c[1]-D.outlet[1]);if(dd<bd){bd=dd;fin=c}}
    const sf=par(fin);
    for(const m of masu){const sm=par(m);let ds=sf-sm;if(ds>per/2)ds-=per;if(ds<-per/2)ds+=per;const n=24;let prev=m;for(let k=1;k<=n;k++){const q=ptAt(sm+ds*k/n);o.push({t:'line',a:prev,b:q,c:'pd'});prev=q}}
    for(const m of masu)circ(o,m,150,'pd2');
    circ(o,fin,180,'pd2');lab(o,fin,'最終桝',100,'l',220,-120);
    route(o,F,'r:pd:out',[fin,D.outlet],'pd',i,'排水管（最終桝から公共桝へ）');
    o.push({t:'poly',pts:[[D.outlet[0]-180,D.outlet[1]-180],[D.outlet[0]+180,D.outlet[1]-180],[D.outlet[0]+180,D.outlet[1]+180],[D.outlet[0]-180,D.outlet[1]+180]],c:'pd2b'});
    lab(o,D.outlet,P.eq.drain==='septic'?'合併処理浄化槽へ（位置は別途）':'公共桝へ接続（位置は市で確かめる）',100,'l',240,-200);
    o.push({t:'poly',pts:[[D.meter[0]-180,D.meter[1]-120],[D.meter[0]+180,D.meter[1]-120],[D.meter[0]+180,D.meter[1]+120],[D.meter[0]-180,D.meter[1]+120]],c:'symb'});o.push({t:'text',p:D.meter,s:'M',h:120,c:'tx'});lab(o,D.meter,'量水器（水道メーター）',100,'l',240,180);
    rorth(o,F,'r:pw:meter',D.meter,D.entry,'pw',D.entry[1]===D.meter[1]||Math.abs(D.entry[0]-D.meter[0])>Math.abs(D.entry[1]-D.meter[1]),i,'給水管（量水器から建物へ）');
    const h=D.heater,hn=D.heaterN,ht=[-hn[1],hn[0]];o.push({t:'poly',pts:[[h[0]-ht[0]*350-hn[0]*200,h[1]-ht[1]*350-hn[1]*200],[h[0]+ht[0]*350-hn[0]*200,h[1]+ht[1]*350-hn[1]*200],[h[0]+ht[0]*350+hn[0]*200,h[1]+ht[1]*350+hn[1]*200],[h[0]-ht[0]*350+hn[0]*200,h[1]-ht[1]*350+hn[1]*200]],c:'symb'});
    lab(o,h,P.eq.kheat==='gas'?'ガス給湯器':'給湯機（エコキュート等）',100,hn[0]<0?'r':'l',hn[0]<0?-300:300,hn[1]?(hn[1]>0?350:-350):-450);
    route(o,F,'r:pw:heater',[D.entry,h],'pw',i,'給水管（給湯器へ）');
  }
  userLines(o,F,i,'p');labTop(o);const b=primBounds(o);
  if(legend)legendBox(o,b.x1+800,b.y1,'給排水衛生設備の凡例',[['line:pw',null,'給水（HIVP 20A／架橋ポリ 13A）'],['line:ph',null,'給湯（架橋ポリエチレン管 13A〜16A）'],['line:pd',null,'排水（VU 便器75A・その他40〜50A・屋外100A）'],['M',null,'量水器',(o2,p)=>{o2.push({t:'poly',pts:[[p[0]-180,p[1]-120],[p[0]+180,p[1]-120],[p[0]+180,p[1]+120],[p[0]-180,p[1]+120]],c:'symb'},{t:'text',p,s:'M',h:120,c:'tx'})}],['MS',null,'汚水桝 塩ビ小口径桝 φ150',(o2,p)=>circ(o2,p,150,'pd2')]],
    ['配管の経路はおおよその位置。屋外の排水は勾配1/100以上','排水先（公共下水道・浄化槽）と引込み位置は市の台帳で確かめる','給湯はヘッダー方式を想定']);
  o.push({t:'text',p:[b.x0,b.y0-600],s:`${F.name} 給排水衛生設備図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
/* ---- ventilation & sick-house ---- */
const FANQ=[30,40,50,60,70,80,90,100,120,150];
function ventCalc(P){
  const rooms=[];P.floors.forEach((F,i)=>{for(const r of F.rooms){const a=(+r.w)*(+r.d)/1e6,ch=/階段/.test(r.n||'')?(+F.h+(+F.ch))/2:+F.ch;rooms.push({fl:F.name,i,n:r.n,a,ch:ch/1000,v:a*ch/1000})}});
  const V=rooms.reduce((s,r)=>s+r.v,0),need=0.5*V;
  const fans=[],cn={},K=(i,b)=>{const z=i+b;cn[z]=(cn[z]||0)+1;return cn[z]>1?b+cn[z]:b};
  const roomAt=(F,p)=>F.rooms.find(r=>p[0]>=+r.x&&p[0]<=+r.x+(+r.w)&&p[1]>=+r.y&&p[1]<=+r.y+(+r.d));
  P.floors.forEach((F,i)=>{for(const r of F.rooms){const k=rkind(r);if(k==='bath'||k==='wc'){const key=K(i,'m:vf:'+r.n),v=(F.eqo||{})[key];if(v===0)continue;fans.push({fl:F.name,i,n:r.n,r,k,key,ov:v})}}});
  const anyAuto=P.floors.some(F=>F.rooms.some(r=>/bath|wc/.test(rkind(r))));
  if(!anyAuto){const F=P.floors[0],r=F.rooms.find(q=>rkind(q)==='hall')||F.rooms[0],v=(F.eqo||{})['m:vf:_'];if(r&&v!==0)fans.push({fl:F.name,i:0,n:r.n,r,k:'hall',key:'m:vf:_',ov:v})}
  P.floors.forEach((F,i)=>(F.eqa||[]).forEach((u,j)=>{if(u.c==='m'&&u.k==='VF'){const p=[+u.x,+u.y],r=roomAt(F,p);fans.push({fl:F.name,i,n:r?r.n:'（追加）',r,k:'u',key:'u:'+j,cu:j,p,uq:+u.q||0})}}));
  const fixed=fans.reduce((s,f)=>s+(f.uq||0),0),na=fans.filter(f=>!f.uq).length,share=na?Math.max(0,need-fixed)/na:0;
  fans.forEach(f=>f.q=f.uq||FANQ.find(q=>q>=share)||Math.ceil(share/10)*10);
  const Q=fans.reduce((s,f)=>s+f.q,0),sup=[];P.floors.forEach((F,i)=>{const sc={};for(const r of F.rooms)if(isLiving(r)||rkind(r)==='ldk'){const b='m:sa:'+r.n;sc[b]=(sc[b]||0)+1;const key=sc[b]>1?b+sc[b]:b,v=(F.eqo||{})[key];if(v===0)continue;sup.push({fl:F.name,i,n:r.n,r,key,ov:v})}
    (F.eqa||[]).forEach((u,j)=>{if(u.c==='m'&&u.k==='SA'){const p=[+u.x,+u.y],r=roomAt(F,p);sup.push({fl:F.name,i,n:r?r.n:'',r,key:'u:'+j,cu:j,p})}})});
  return {rooms,V,need,fans,Q,ok:Q>=need,sup,rate:Q/V};
}
function ventPrims(P,i,legend=true){
  const F=P.floors[i],o=basePlan(P,i),vc=ventCalc(P),t=+P.t;
  fixtureDraw(o,fixtures(P,i).filter(f=>f.k==='kit'||f.k==='ub'||f.k==='wc'));
  EQH=[];EQL=[];
  for(const f of vc.fans.filter(q=>q.i===i)){let c,wp,n,au=null;
    if(!f.p&&f.r){const r=f.r;au=[+r.x+(+r.w)/2,+r.y+(+r.d)/2];if(f.ov){f.p=ovV(f.ov,au)}}
    if(f.p){c=f.p;const nf=nearestFace(F,c),s=nf.s;n=INW[nf.f.s]||[-nf.f.n[0],-nf.f.n[1]];wp=s.o==='h'?[c[0],s.c]:[s.c,c[1]]}
    else{const r=f.r;c=[+r.x+(+r.w)/2,+r.y+(+r.d)/2];const ex=extSides(F,r),sd=ex[0]||nearestFace(F,c).f.s,q=roomSides(r)[sd]||faceSeg(faces(F).find(z=>z.s===sd));n=INW[sd];wp=q.o==='h'?[c[0],q.c]:[q.c,c[1]]}
    const out=[wp[0]-n[0]*(t/2+150),wp[1]-n[1]*(t/2+150)];
    SYM.VF(o,c);const dp=route(o,F,'r:duct:'+f.key,[c,out],'duct',i,'換気扇のダクト');circ(o,dp[dp.length-1],90,'duct');lab(o,c,`24時間換気 ${f.q}m³/h`,100,'l',200,-240);
    EQH.push({key:f.key,cu:f.cu,c:'m',k:'VF',fl:i,p:c,au,r:260,q:f.q,uq:f.uq})}
  for(const s of vc.sup.filter(q=>q.i===i)){let p=s.p,au=null;if(!p){const r=s.r,ex=extSides(F,r);let a;if(ex.length){const sd=ex.includes('N')?'N':ex[0],q=roomSides(r)[sd];a=along(q,q.a+(q.b-q.a)*0.75,150,sd)}else if(Array.isArray(s.ov)||(s.ov&&s.ov.d))a=[+r.x+(+r.w)/2,+r.y+(+r.d)-150];else continue;au=a;p=ovV(s.ov,a)}
    SYM.SA(o,p);lab(o,p,'給気口 φ100',90,'l',150,-180);EQH.push({key:s.key,cu:s.cu,c:'m',k:'SA',fl:i,p,au,r:220})}
  for(const f of fixtures(P,i).filter(q=>q.k==='kit')){const n=INW[f.sd],out=[f.hood[0]-n[0]*(300+t/2+150),f.hood[1]-n[1]*(300+t/2+150)];const hp=route(o,F,'r:duct:hood:'+f.key,[f.hood,out],'duct',i,'レンジフードのダクト');circ(o,hp[hp.length-1],90,'duct');lab(o,f.hood,'レンジフード（局所換気）',100,'l',230,200)}
  for(const r of F.rooms){if(/bath|wc|wash/.test(rkind(r)))continue;const gs=roomDoorGaps(F,r).filter(g=>!g.ext);for(const g of gs){const p=segXY(roomSides(r)[g.side],(g.a+g.b)/2);o.push({t:'text',p:[p[0],p[1]+(g.side==='S'||g.side==='N'?0:0)],s:'UC',h:80,c:'tx2'})}}
  userLines(o,F,i,'m');labTop(o);const b=primBounds(o);
  if(legend)legendBox(o,b.x1+800,b.y1,'換気設備の凡例',[['VF',null,'換気扇（24時間運転）'],['SA',null,'給気口 φ100（フィルター付き）'],['line:duct',null,'ダクト・外部フード（防虫網付き）']],['第3種換気：居室の給気口から入れ、水まわりの換気扇で24時間排気','UC：建具の下を10mm以上あける（アンダーカット）','内装はF☆☆☆☆の材料を使う（クロロピリホス不使用）']);
  o.push({t:'text',p:[b.x0,b.y0-600],s:`${F.name} 換気設備図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
function ventTable(P){
  const vc=ventCalc(P),r2=v=>v.toFixed(2),rows=vc.rooms.map(r=>[r.fl,r.n,r2(r.a),r2(r.ch),r2(r.v)]);
  rows.push(['','気積の合計','','',r2(vc.V)],['','必要換気量（0.5回/h）','','',r2(vc.need)]);
  const t1=table('シックハウス対策 換気計算（令20条の8）　単位 m・㎡・m³',['階','室名','床面積','天井高','気積'],rows,[12,40,18,16,20],4.6,2.2);
  const t2=table('換気設備（第3種・24時間）',['階','設置場所','風量 m³/h'],[...vc.fans.map(f=>[f.fl,f.n,String(f.q)]),['','合計',String(vc.Q)],['','判定',`${vc.ok?'適':'不適'}（${vc.Q}≧${r2(vc.need)}、換気回数 ${vc.rate.toFixed(2)}回/h）`]],[12,40,54],4.6,2.2,
    ['風量は常時運転（弱）の値で確かめる。機種を決めたら実際の風量に直す。',`給気口 φ100 を各居室に ${vc.sup.length}か所。`,P.eq.kheat==='gas'?'台所はガスこんろのため火気使用室の換気（令20条の3）を別に計算する。':'台所はIHのため火気使用室の換気計算（令20条の3）は対象外。','天井裏・床下は気密層・通気止めで居室と区画する（または天井裏も換気）。']);
  return [t1,t2];
}
function eqViews(P){const v=[];P.floors.forEach((F,i)=>{v.push({k:'e'+i,name:`電気 ${F.name}`,o:()=>elecPrims(P,i)},{k:'p'+i,name:`給排水 ${F.name}`,o:()=>plumbPrims(P,i)},{k:'m'+i,name:`換気 ${F.name}`,o:()=>ventPrims(P,i)})});return v}
function ventCSV(P){const vc=ventCalc(P);return '\ufeff'+[['階','室名','床面積㎡','天井高m','気積m³'].join(','),...vc.rooms.map(r=>[r.fl,r.n,r.a.toFixed(2),r.ch.toFixed(2),r.v.toFixed(2)].join(',')),['','気積の合計','','',vc.V.toFixed(2)].join(','),['','必要換気量m³/h','','',vc.need.toFixed(2)].join(','),...vc.fans.map(f=>[f.fl,f.n+' 換気扇','','',f.q].join(',')),['','換気扇の合計m³/h','','',vc.Q].join(',')].join('\r\n')}
if(typeof module!=='undefined')module.exports={elecPrims,plumbPrims,ventPrims,ventCalc,ventTable,eqViews,fixtures};
