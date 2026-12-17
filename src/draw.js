/* ===== drawing styles, SVG / canvas / DXF output, A3 sheets ===== */
const INK='#1b1b1b',ACC='#b5301b';
// widths & dashes in paper mm. mf = fill on monochrome sheets
const STY={
 wall:{f:INK},pt:{f:'#4a4a4a'},
 'f-ldk':{f:'#f4ead9',mf:'none'},'f-wet':{f:'#e2eef3',mf:'none'},'f-ent':{f:'#ebe7df',mf:'none'},'f-st':{f:'#ecebe8',mf:'none'},'f-rm':{f:'#f7f3ea',mf:'none'},
 op:{s:INK,w:.18},thin:{s:'#666',w:.13},dim:{s:ACC,w:.13},e:{s:INK,w:.13},gl:{s:INK,w:.6},lvl:{s:ACC,w:.1,d:[2,1]},
 'e-wall':{f:'#fff',s:INK,w:.3},'e-fd':{f:'#dad6ce',s:INK,w:.25,mf:'#ececec'},'e-glass':{f:'#d3e3ec',s:INK,w:.18,mf:'#f4f4f4'},'e-door':{f:'#cbb99c',s:INK,w:.18,mf:'#fff'},'e-roof':{f:'#8e9298',s:INK,w:.25,mf:'#d6d6d6'},
 's-cut':{f:'#555',s:INK,w:.35,mf:'#777'},'s-cut2':{f:'#9a9a9a',s:INK,w:.2,mf:'#aaa'},ceil:{s:'#666',w:.13,d:[1.5,.8]},beyond:{f:'none',s:'#777',w:.13},bd:{s:INK,w:.18,d:[4,1,.6,1]},slant:{s:ACC,w:.18,d:[3,1]},glass:{s:'#3b7fa8',w:.13},
 road:{f:'#ebe8e1',mf:'#f1f1f1'},bd2:{s:INK,w:.13},site:{f:'none',s:INK,w:.35,d:[4,1,.6,1]},exist:{f:'#fff',s:INK,w:.3},hatch:{s:'#999',w:.1},bldg:{f:'#fff',s:INK,w:.5},upper:{f:'none',s:INK,w:.2,d:[1.5,.8]},eave:{f:'none',s:'#666',w:.13,d:[.6,.6]},
 tb:{s:INK,w:.3},tl:{s:INK,w:.13},frame:{s:INK,w:.6},fr:{s:INK,w:.2},cut:{s:ACC,w:.3,d:[4,1,.6,1]},
 tx:{tf:INK},tx2:{tf:'#555'},dt:{tf:ACC},ttl:{tf:INK,b:1},
 grid:{s:INK,w:.1,d:[6,1,.6,1]},grid2:{s:INK,w:.15},bg:{s:'#9a9a9a',w:.13},mem:{f:'#e3d3b4',s:INK,w:.2,mf:'#e6e6e6'},mem2:{f:'#efe4cf',s:INK,w:.13,mf:'#f4f4f4'},beam:{s:INK,w:.5},beam2:{s:INK,w:.2},
 colm:{f:INK},colu:{f:'#fff',s:INK,w:.15},sym:{s:INK,w:.18},symf:{f:INK},symb:{f:'#fff',s:INK,w:.18},fd:{s:INK,w:.35},ab:{s:INK,w:.15},ply:{s:'#8a8a8a',w:.1},brace:{s:INK,w:.35},bwall:{f:'#c9a46b',s:INK,w:.1,mf:'#a8a8a8'},
 fix:{f:'#fff',s:INK,w:.18},tag:{f:'#fff',s:INK,w:.13},wire:{s:'#555',w:.13,d:[1.2,.7]},pw:{s:'#2a6fb0',w:.3,ms:INK},ph:{s:'#c0392b',w:.3,d:[3,.8,.6,.8],ms:INK},pd:{s:'#6b4f2a',w:.45,d:[2.5,1],ms:INK},pd2:{s:'#6b4f2a',w:.3,ms:INK},pd2b:{f:'#fff',s:'#6b4f2a',w:.3,ms:INK},duct:{s:'#3c8d5a',w:.35,d:[1.2,.8],ms:INK},
 furn:{f:'none',s:'#7a7a7a',w:.13},furnl:{f:'none',s:'#b8b8b8',w:.1},furt:{tf:'#7a7a7a'}
};
const sty=(c,mono)=>{const s=STY[c]||{s:INK,w:.25};if(!mono)return s;const m={...s};if('mf' in s)m.f=s.mf;if(m.s===ACC)m.s=INK;if(m.tf===ACC)m.tf=INK;if(m.s==='#3b7fa8')m.s=INK;if(s.ms)m.s=s.ms;return m};
function cssOf(sc,mono){
  return Object.keys(STY).map(c=>{const s=sty(c,mono);let r='';
    if(s.tf)r=`fill:${s.tf}${s.b?';font-weight:700':''}`;
    else{r=`fill:${s.f||'none'};stroke:${s.s||'none'}`;if(s.w)r+=`;stroke-width:${+(s.w*sc).toFixed(3)}`;if(s.d)r+=`;stroke-dasharray:${s.d.map(v=>+(v*sc).toFixed(3)).join(' ')}`}
    return `.${c}{${r}}`}).join('')+`line,path,polygon,circle{stroke-linecap:round;stroke-linejoin:round}text{font-family:'Noto Sans JP','Hiragino Sans','Yu Gothic','Meiryo','IPAGothic',sans-serif;stroke:none}`;
}
const subS=(s,S)=>String(s).replace('{S}',S);
function svgOf(o,opt={}){
  const sc=opt.sc||100,S=opt.S||sc,pad=opt.pad??600,mono=!!opt.mono;
  const b=opt.box||primBounds(o),x=b.x0-pad,y=-(b.y1+pad),w=b.x1-b.x0+2*pad,h=b.y1-b.y0+2*pad,n=v=>+(+v).toFixed(2);
  const parts=o.map(p=>{
    if(p.t==='rect')return `<rect class="${p.c}" x="${n(p.x)}" y="${n(-(p.y+p.h))}" width="${n(p.w)}" height="${n(p.h)}"/>`;
    if(p.t==='poly')return `<polygon class="${p.c}" points="${p.pts.map(q=>n(q[0])+','+n(-q[1])).join(' ')}"/>`;
    if(p.t==='line'){if(p.c==='dxf')return '';return `<line class="${p.c}" x1="${n(p.a[0])}" y1="${n(-p.a[1])}" x2="${n(p.b[0])}" y2="${n(-p.b[1])}"/>`}
    if(p.t==='arc'){
      if(p.a1-p.a0>=359)return `<circle class="${p.cl}" cx="${n(p.c[0])}" cy="${n(-p.c[1])}" r="${n(p.r)}" style="fill:none"/>`;
      const r=a=>a*Math.PI/180,P0=[p.c[0]+p.r*Math.cos(r(p.a0)),p.c[1]+p.r*Math.sin(r(p.a0))],P1=[p.c[0]+p.r*Math.cos(r(p.a1)),p.c[1]+p.r*Math.sin(r(p.a1))];
      let sw=p.a1-p.a0;if(sw<0)sw+=360;
      return `<path class="${p.cl}" style="fill:none" d="M${n(P0[0])} ${n(-P0[1])} A${n(p.r)} ${n(p.r)} 0 ${sw>180?1:0} 0 ${n(P1[0])} ${n(-P1[1])}"/>`;
    }
    if(p.t==='text'){const anc=p.al==='l'?'start':p.al==='r'?'end':'middle',bl=p.v==='b'?'auto':'central';
      return `<text class="${p.c}" x="${n(p.p[0])}" y="${n(-p.p[1])}" font-size="${n(p.h)}" text-anchor="${anc}" dominant-baseline="${bl}"${p.rot?` transform="rotate(${-p.rot} ${n(p.p[0])} ${n(-p.p[1])})"`:''}>${esc(subS(p.s,S))}</text>`}
    return '';
  }).join('');
  const size=opt.paper?`width="${w}mm" height="${h}mm"`:`width="${(w/sc).toFixed(1)}mm" height="${(h/sc).toFixed(1)}mm"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" ${size}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><style>${cssOf(sc,mono)}</style>${parts}</svg>`;
}
/* canvas: k = px per model unit, sc = model units per paper mm */
function drawPrims(cx,o,{T,k,sc,S,mono}){
  const pp=k*sc;
  const strokeOf=s=>{if(!s.s||s.s==='none')return false;cx.strokeStyle=s.s;cx.lineWidth=Math.max(.6,(s.w||.25)*pp);cx.setLineDash(s.d?s.d.map(v=>v*pp):[]);return true};
  cx.lineCap='round';cx.lineJoin='round';
  for(const p of o){
    if(p.t==='rect'){const s=sty(p.c,mono);if(s.f&&s.f!=='none'){const [a,b]=T(p.x,p.y+p.h);cx.fillStyle=s.f;cx.fillRect(a,b,p.w*k,p.h*k)}}
    else if(p.t==='poly'){const s=sty(p.c,mono);cx.beginPath();p.pts.forEach((q,i)=>cx[i?'lineTo':'moveTo'](...T(q[0],q[1])));cx.closePath();if(s.f&&s.f!=='none'){cx.fillStyle=s.f;cx.fill()}if(strokeOf(s))cx.stroke()}
    else if(p.t==='line'){if(p.c==='dxf')continue;const s=sty(p.c,mono);if(!strokeOf(s))continue;cx.beginPath();cx.moveTo(...T(...p.a));cx.lineTo(...T(...p.b));cx.stroke()}
    else if(p.t==='arc'){const s=sty(p.cl,mono);if(!strokeOf(s))continue;const [a,b]=T(...p.c);cx.beginPath();if(p.a1-p.a0>=359)cx.arc(a,b,p.r*k,0,Math.PI*2);else cx.arc(a,b,p.r*k,-p.a0*Math.PI/180,-p.a1*Math.PI/180,true);cx.stroke()}
    else if(p.t==='text'){const s=sty(p.c,mono),[a,b]=T(...p.p);cx.save();cx.translate(a,b);if(p.rot)cx.rotate(-p.rot*Math.PI/180);cx.fillStyle=s.tf||INK;
      cx.font=`${s.b?'700 ':''}${p.h*k}px 'Noto Sans JP','Hiragino Sans','Yu Gothic','Meiryo','IPAGothic',sans-serif`;cx.textAlign=p.al==='l'?'left':p.al==='r'?'right':'center';cx.textBaseline=p.v==='b'?'alphabetic':'middle';cx.fillText(subS(p.s,S),0,0);cx.restore()}
  }
  cx.setLineDash([]);
}
function canvasOf(o,{sc=100,S,mono=false,ppmm=8,pad=600,box}={}){ // ppmm: px per paper mm
  const b=box||primBounds(o),k=ppmm/sc,W=Math.ceil((b.x1-b.x0+2*pad)*k),H=Math.ceil((b.y1-b.y0+2*pad)*k);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d');
  cx.fillStyle='#fff';cx.fillRect(0,0,W,H);
  drawPrims(cx,o,{T:(x,y)=>[(x-b.x0+pad)*k,(b.y1+pad-y)*k],k,sc,S:S||sc,mono});
  return cv;
}
/* ---- DXF (R12, Shift_JIS) ---- */
let SJ=null;
function sjisMap(){
  if(SJ)return SJ;SJ=new Map();
  try{const d=new TextDecoder('shift_jis');
    for(let c=0xA1;c<=0xDF;c++)SJ.set(d.decode(new Uint8Array([c])),[c]);
    for(let l=0x81;l<=0xFC;l++){if(l>0x9F&&l<0xE0)continue;for(let t=0x40;t<=0xFC;t++){if(t===0x7F)continue;const ch=d.decode(new Uint8Array([l,t]));if(ch.length===1&&ch!=='\uFFFD'&&!SJ.has(ch))SJ.set(ch,[l,t])}}
  }catch(e){SJ=null}
  return SJ;
}
function sjisBytes(str){
  const m=sjisMap(),out=[];
  for(const ch of str){const c=ch.codePointAt(0);if(c<128){out.push(c);continue}const b=m&&m.get(ch);if(b)out.push(...b);else out.push(63)}
  return new Uint8Array(out);
}
const LAYS={WALL:7,OPENING:4,STAIR:8,DIM:1,TEXT:7,ELEV:7,SECTION:7,SITE:3,GL:7,GRID:1,STRUCT:6,COLUMN:7,FOUND:5,EQUIP:3,PIPE_W:5,PIPE_H:1,PIPE_D:30,DUCT:3,FURNITURE:8,MISC:8};
function layOf(c){
  if(c==='furn'||c==='furt'||c==='furnl')return 'FURNITURE';
  if(c==='dxf'||c==='wall')return 'WALL';if(/^(op|e-glass|e-door|glass)$/.test(c))return 'OPENING';if(c==='thin')return 'STAIR';
  if(/^(dim|lvl|dt|slant|cut)$/.test(c))return 'DIM';if(/^(tx|tx2|ttl)$/.test(c))return 'TEXT';if(/^(e|e-wall|e-fd|e-roof)$/.test(c))return 'ELEV';
  if(/^(s-cut|s-cut2|ceil|beyond)$/.test(c))return 'SECTION';if(/^(site|road|bd|bd2|exist|hatch|bldg|upper|eave)$/.test(c))return 'SITE';if(c==='gl')return 'GL';if(/^grid/.test(c))return 'GRID';if(/^(mem|mem2|beam|beam2|ply|brace|bwall)$/.test(c))return 'STRUCT';if(/^(colm|colu)$/.test(c))return 'COLUMN';if(/^(fd|ab)$/.test(c))return 'FOUND';if(c==='pw')return 'PIPE_W';if(c==='ph')return 'PIPE_H';if(/^pd/.test(c))return 'PIPE_D';if(c==='duct')return 'DUCT';if(/^(sym|symf|symb|fix|tag|wire)$/.test(c))return 'EQUIP';return 'MISC';
}
function dxfOf(o,S=100){
  const g=[],E=(...kv)=>{for(let k=0;k<kv.length;k+=2)g.push(kv[k],kv[k+1])},n=v=>(+v).toFixed(2);
  E(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$DWGCODEPAGE',3,'ANSI_932',9,'$INSUNITS',70,4,9,'$DIMSCALE',40,S,0,'ENDSEC');
  E(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,2,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,'0.0',0,'LTYPE',2,'DASHED',70,0,3,'Dashed',72,65,73,2,40,n(1.5*S),49,n(S),49,n(-S/2),0,'ENDTAB');
  E(0,'TABLE',2,'LAYER',70,Object.keys(LAYS).length);
  for(const [k,c] of Object.entries(LAYS))E(0,'LAYER',2,k,70,0,62,c,6,'CONTINUOUS');
  E(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  const lt=c=>{const s=STY[c];return s&&s.d?['6','DASHED']:[]};
  for(const p of o){
    if(p.t==='line'){if(p.c==='pt'||p.c==='wall')continue;E(0,'LINE',8,layOf(p.c),...lt(p.c),10,n(p.a[0]),20,n(p.a[1]),30,'0.0',11,n(p.b[0]),21,n(p.b[1]),31,'0.0')}
    else if(p.t==='poly'){E(0,'POLYLINE',8,layOf(p.c),...lt(p.c),66,1,10,'0.0',20,'0.0',30,'0.0',70,1);for(const q of p.pts)E(0,'VERTEX',8,layOf(p.c),10,n(q[0]),20,n(q[1]),30,'0.0');E(0,'SEQEND',8,layOf(p.c))}
    else if(p.t==='arc'){if(p.a1-p.a0>=359)E(0,'CIRCLE',8,layOf(p.cl),10,n(p.c[0]),20,n(p.c[1]),30,'0.0',40,n(p.r));else E(0,'ARC',8,layOf(p.cl),10,n(p.c[0]),20,n(p.c[1]),30,'0.0',40,n(p.r),50,n(p.a0),51,n(p.a1))}
    else if(p.t==='text'){const h=p.al==='r'?2:p.al==='l'?0:1;E(0,'TEXT',8,layOf(p.c),10,n(p.p[0]),20,n(p.p[1]),30,'0.0',40,n(p.h*0.8),1,{s:subS(p.s,S)},50,n(p.rot||0));if(h||p.v!=='b')E(72,h,73,p.v==='b'?1:2,11,n(p.p[0]),21,n(p.p[1]),31,'0.0')}
  }
  E(0,'ENDSEC',0,'EOF');
  // encode
  const chunks=[];let len=0;
  for(const v of g){const b=typeof v==='object'?sjisBytes(v.s):sjisBytes(String(v));chunks.push(b,CRLF);len+=b.length+2}
  const out=new Uint8Array(len);let at=0;for(const c of chunks){out.set(c,at);at+=c.length}
  return out;
}
const CRLF=new Uint8Array([13,10]);
/* ---- sheets (A3 landscape, paper mm, origin bottom-left) ---- */
const A3={w:420,h:297,L:20,R:10,T:10,B:10};
function xf(o,sc,dx,dy,b){ // model -> paper
  const X=x=>(x-b.x0)/sc+dx,Y=y=>(y-b.y0)/sc+dy;
  return o.map(p=>{
    if(p.t==='rect')return {...p,x:X(p.x),y:Y(p.y),w:p.w/sc,h:p.h/sc};
    if(p.t==='poly')return {...p,pts:p.pts.map(q=>[X(q[0]),Y(q[1])])};
    if(p.t==='line')return {...p,a:[X(p.a[0]),Y(p.a[1])],b:[X(p.b[0]),Y(p.b[1])]};
    if(p.t==='arc')return {...p,c:[X(p.c[0]),Y(p.c[1])],r:p.r/sc};
    if(p.t==='text')return {...p,p:[X(p.p[0]),Y(p.p[1])],h:p.h/sc,s:subS(p.s,sc)};
    return p;
  });
}
function fitView(o,slot,scales=[100,200,300,500]){ // slot {x,y,w,h} paper mm; centred
  const b=primBounds(o.filter(p=>p.c!=='dxf'));let sc=scales[scales.length-1];
  for(const s of scales){if((b.x1-b.x0)/s<=slot.w&&(b.y1-b.y0)/s<=slot.h){sc=s;break}}
  const dx=slot.x+(slot.w-(b.x1-b.x0)/sc)/2,dy=slot.y+(slot.h-(b.y1-b.y0)/sc)/2;
  return {o:xf(o,sc,dx,dy,b),sc};
}
function placeTable(t,x,yTop){return t?xf(t.o,1,x,yTop,{x0:0,y0:0}):[]}
function frame(P,no,title,scaleTxt){
  const o=[],{w,h,L,R,T,B}=A3,ln=(a,b,c='fr')=>o.push({t:'line',a,b,c});
  const x0=L,y0=B,x1=w-R,y1=h-T;
  ln([x0,y0],[x1,y0],'frame');ln([x1,y0],[x1,y1],'frame');ln([x1,y1],[x0,y1],'frame');ln([x0,y1],[x0,y0],'frame');
  const I=P.info||{},bx=x1-170,rows=[['工事名称',I.proj||''],['建設地',I.place||''],['図面名称',title],['縮尺','{SCALE}'],['図面番号',no],['作成日',I.date||''],['設計者',I.designer||'']],rh=5;
  const by=y0+rows.length*rh;
  ln([bx,y0],[bx,by],'frame');ln([bx,by],[x1,by],'frame');ln([bx+22,y0],[bx+22,by]);
  rows.forEach((r,i)=>{const yy=by-(i+1)*rh;if(i)ln([bx,yy+rh],[x1,yy+rh]);o.push({t:'text',p:[bx+1.5,yy+rh/2],s:r[0],h:2.3,c:'tx2',al:'l'},{t:'text',p:[bx+24,yy+rh/2],s:r[1],h:i===2?3:2.6,c:i===2?'ttl':'tx',al:'l',nm:i===2?1:0,no:i===4?1:0})});
  if(I.note)o.push({t:'text',p:[x0+2,y0+2.5],s:'注記：'+I.note,h:2.3,c:'tx2',al:'l',v:'b'});
  return {o,area:{x:x0+3,y:by+3,w:x1-x0-6,h:y1-by-6},full:{x:x0+3,y:y0+3,w:x1-x0-6,h:y1-y0-6},tb:{x:bx,y:y0,w:x1-bx,h:by-y0}};
}
const SNO=(p,n)=>`${p}-${String(n).padStart(2,'0')}`;
function slotRow(o,fr,views,scales,opt={}){ // views: prim lists; side by side across the drawing area
  const a=opt.full?fr.full:fr.area,ww=(a.w-(opt.right||0))/views.length,scs=[];
  const sl=j=>({x:a.x+j*ww,y:opt.full?a.y+fr.tb.h:a.y,w:ww-4,h:(opt.full?a.h-fr.tb.h:a.h)});
  views.forEach((pr,j)=>scs.push(fitView(pr,sl(j),scales).sc));const sc=Math.max(...scs); // one scale for the row
  views.forEach((pr,j)=>o.push(...fitView(pr,sl(j),[sc]).o));
  return sc;
}
function sheets(P,V){ // V: {plan(i), elev(sd), sec(ax), site()} prim makers
  const out=[],nf=P.floors.length;let k=1;
  const add=(pre,name,o,sc)=>{out.push({no:'',pre,name,o,sc})};
  // A-01 site
  {const fr=frame(P,'#','配置図・面積表',''),a=fr.full,o=[...fr.o];
   const rightW=150,slot={x:a.x,y:a.y+fr.tb.h,w:a.w-rightW-6,h:a.h-fr.tb.h};
   const v=fitView(V.site(),slot,[200,250,300,500,600]);o.push(...v.o);
   let y=a.y+a.h;const rx=a.x+a.w-rightW;
   for(const t of [siteTable(P),sumTable(P)]){if(!t)continue;o.push(...placeTable(t,rx,y));y-=t.h+6}
   add('A','配置図・面積表',o,`1:${v.sc}`)}
  // plans, up to 3 per sheet
  const per=nf<=3?nf:3;
  for(let s=0;s<nf;s+=per){const fl=P.floors.slice(s,s+per),fr=frame(P,'#','平面図',''),o=[...fr.o];
    const sc=slotRow(o,fr,fl.map((F,j)=>[...V.plan(s+j),...tagPrims(P,s+j)]),[100,150,200]);
    add('A',fl.length===nf?'各階平面図':`平面図 ${fl.map(f=>f.name).join('・')}`,o,`1:${sc}`)}
  // elevations 2x2
  {const fr=frame(P,'#','立面図',''),a=fr.area,o=[...fr.o],cw=fr.full.w/2,chh=a.h/2,scs=[];
   [['S',0,1],['E',1,1],['N',0,0],['W',1,0]].forEach(([sd,c,r])=>{const v=fitView(V.elev(sd),{x:fr.full.x+c*cw,y:a.y+r*chh,w:cw-6,h:chh-4});o.push(...v.o);scs.push(v.sc)});
   add('A','立面図',o,`1:${Math.max(...scs)}`)}
  for(const ax of ['A','B']){const fr=frame(P,'#','',''),a=fr.area,o=[...fr.o];
   const v=fitView(V.sec(ax),{x:fr.full.x,y:a.y,w:fr.full.w,h:a.h});o.push(...v.o);add('A',`${ax}-${ax}断面図`,o,`1:${v.sc}`)}
  {const fr=frame(P,'#','',''),a=fr.full,o=[...fr.o];let y=a.y+a.h;
   for(const t of [floorTable(P),baTable(P)]){o.push(...placeTable(t,a.x,y));y-=t.h+8}
   const d=daylightTable(P);o.push(...placeTable(d,a.x+a.w-d.w,a.y+a.h));add('A','求積図・採光換気計算表',o,'－')}
  {const fr=frame(P,'#','',''),a=fr.full,o=[...fr.o],[t1,t2]=finishTables(P);let y=a.y+a.h;o.push(...placeTable(t1,a.x,y));y-=t1.h+6;o.push(...placeTable(t2,a.x,y));add('A','仕上表',o,'－')}
  {const ds=doorSchedule(P),per2=12,T=openTypes(P);
   for(let s=0;s<Math.max(1,T.length);s+=per2){const fr=frame(P,'#','',''),a=fr.full,o=[...fr.o];
     const part=ds.o.filter(p=>p.rw>=s/6&&p.rw<(s+per2)/6);
     o.push(...xf(part,1,a.x,a.y+a.h-8+(s/6)*92,{x0:0,y0:0}));o.push({t:'text',p:[a.x,a.y+a.h-5],s:'建具表（外部建具 AW・AD、室内建具 WD）　姿図 S=1:50',h:3.4,c:'ttl',al:'l',v:'b'});
     add('A',T.length>per2?`建具表 ${s/per2+1}`:'建具表',o,'1:50')}}
  // structure
  {const fr=frame(P,'#','',''),o=[...fr.o];const sc=slotRow(o,fr,[fndPrims(P),sillPrims(P)],[100,150,200]);add('S','基礎伏図・土台伏図',o,`1:${sc}`)}
  {const items=[];for(let i=1;i<nf;i++)items.push(floorFramePrims(P,i));items.push(roofFramePrims(P));
   for(let s=0;s<items.length;s+=2){const it=items.slice(s,s+2),names=[];for(let j=s;j<s+it.length;j++)names.push(j<nf-1?`${P.floors[j+1].name}床伏図`:'小屋伏図');
     const fr=frame(P,'#','',''),o=[...fr.o];const sc=slotRow(o,fr,it,[100,150,200]);add('S',names.join('・'),o,`1:${sc}`)}}
  {const fr=frame(P,'#','',''),a=fr.area,o=[...fr.o],cw=fr.full.w/2,chh=a.h/2,scs=[];
   [['S',0,1],['E',1,1],['N',0,0],['W',1,0]].forEach(([sd,c,r])=>{const v=fitView(frameElevPrims(P,sd),{x:fr.full.x+c*cw,y:a.y+r*chh,w:cw-6,h:chh-4},[100,150,200]);o.push(...v.o);scs.push(v.sc)});
   add('S','軸組図',o,`1:${Math.max(...scs)}`)}
  {const fr=frame(P,'#','',''),a=fr.full,o=[...fr.o],W=wallTables(P),[t1,t2,t3,t4,t5]=W.tabs;let y=a.y+a.h;
   for(const t of [t1,t2,t5]){o.push(...placeTable(t,a.x,y));y-=t.h+5}
   const rx=a.x+Math.max(t1.w,t2.w,t5.w)+10;y=a.y+a.h;for(const t of [t3,t4]){o.push(...placeTable(t,rx,y));y-=t.h+5}
   add('S','壁量計算・壁の配置・柱の小径',o,'－')}
  {const nt=P.floors.map((F,i)=>nTable(P,i)),leg=hwLegend();
   // N tables may be long: place as columns, continuing to new sheets
   const cols=[];for(const t of nt)cols.push(t);cols.push(leg);
   let fr=frame(P,'#','',''),a=fr.full,o=[...fr.o],x=a.x,first=true;
   for(const t of cols){if(x+t.w>a.x+a.w+1){add('S','柱頭柱脚の接合（N値計算）',o,'－');fr=frame(P,'#','','');a=fr.full;o=[...fr.o];x=a.x}o.push(...placeTable(t,x,a.y+a.h));x+=t.w+6}
   add('S','柱頭柱脚の接合（N値計算）',o,'－');
   const fr2=frame(P,'#','',''),o2=[...fr2.o];const sc=slotRow(o2,fr2,P.floors.map((F,i)=>hwPlanPrims(P,i)),[100,150,200]);add('S','耐力壁・接合金物 配置図',o2,`1:${sc}`)}
  // equipment
  for(const [pre,name,fn] of [['E','電気設備図',elecPrims],['P','給排水衛生設備図',plumbPrims]]){const fr=frame(P,'#','',''),o=[...fr.o];const sc=slotRow(o,fr,P.floors.map((F,i)=>fn(P,i,i===0)),[100,150,200]);add(pre,name,o,`1:${sc}`)}
  {const fr=frame(P,'#','',''),o=[...fr.o],[t1,t2]=ventTable(P),a=fr.full,rw=Math.max(t1.w,t2.w)+4;
   const sc=slotRow(o,fr,P.floors.map((F,i)=>ventPrims(P,i,false)),[100,150,200,250],{full:true,right:rw});
   let y=a.y+a.h;for(const t of [t1,t2]){o.push(...placeTable(t,a.x+a.w-rw+4,y));y-=t.h+5}
   {const lg=ventPrims(P,0,true).filter(p=>p.lg);if(lg.length){const v=fitView(lg,{x:a.x+a.w-rw+4,y:y-60,w:rw-4,h:55},[100,150]);o.push(...v.o)}}
   add('M','換気設備図・シックハウス換気計算',o,`1:${sc}`)}
  // numbering + cover
  const cnt={};for(const s of out){cnt[s.pre]=(cnt[s.pre]||0)+1;s.no=SNO(s.pre,cnt[s.pre])}
  const list=[{no:'A-00',name:'表紙・図面リスト・建築概要'},...out];
  {const fr=frame(P,'A-00','',''),a=fr.full,o=[...fr.o],{t1,t2}=coverPrims(P,list);
   o.push({t:'text',p:[a.x+4,a.y+a.h-10],s:`${P.info.proj||''}`,h:9,c:'ttl',al:'l',v:'b'},{t:'text',p:[a.x+4,a.y+a.h-20],s:'確認申請図書（下書き）　意匠・構造・設備',h:5,c:'tx',al:'l',v:'b'});
   o.push(...placeTable(t2,a.x+4,a.y+a.h-30));
   const notes=genNotes(P);notes.forEach((s,j)=>o.push({t:'text',p:[a.x+4,a.y+a.h-38-t2.h-j*5],s,h:j?2.5:3.2,c:j?'tx':'ttl',al:'l',v:'b'}));
   o.push(...placeTable(t1,a.x+a.w-t1.w-4,a.y+a.h-30));
   out.unshift({no:'A-00',pre:'A',name:'表紙・図面リスト・建築概要',o,sc:'－'})}
  for(const s of out){s.o=s.o.map(p=>p.t==='text'&&p.no?{...p,s:s.no}:p.t==='text'&&p.nm?{...p,s:s.name}:p);s.o=fixScale(s.o,s.sc)}
  return out;
}
function fixScale(o,s){return o.map(p=>p.t==='text'&&p.s==='{SCALE}'?{...p,s}:p)}
const SHEETBOX={x0:0,y0:0,x1:420,y1:297};
function sheetSVG(sh){return svgOf(sh.o,{sc:1,S:1,pad:0,mono:true,box:SHEETBOX,paper:true})}
function sheetCanvas(sh,ppmm=9.45){return canvasOf(sh.o,{sc:1,S:1,mono:true,ppmm,pad:0,box:SHEETBOX})}

/* ---- minimal ZIP writer (stored, UTF-8 names) ---- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipStore(files){ // [{name, data:Uint8Array|string}]
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  for(const f of files){
    const nm=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+data.length;
  }
  const cl=cen.reduce((s,u)=>s+u.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  return [...parts,...cen,new Uint8Array(e.buffer)];
}
if(typeof module!=='undefined')module.exports={svgOf,dxfOf,sheets,sheetSVG,STY,xf,fitView,frame,zipStore};
