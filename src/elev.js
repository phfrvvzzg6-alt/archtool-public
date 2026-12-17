/* ===== elevations & sections (vector) ===== */
const VIEW={S:{U:(x,y)=>x,Dp:(x,y)=>y,v:[0,-1]},N:{U:(x,y)=>-x,Dp:(x,y)=>-y,v:[0,1]},E:{U:(x,y)=>y,Dp:(x,y)=>-x,v:[1,0]},W:{U:(x,y)=>-y,Dp:(x,y)=>x,v:[-1,0]}};
const RT=150; // roof thickness
function roofSolids(P){ // hexahedra: 8 pts [x,y,z]
  return roofPanels(P).map(q=>[...q,...q.map(([x,y,z])=>[x,y,z+RT])]);
}
const HEXF=[[4,5,6,7],[0,3,2,1],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
function levelLines(P,o,X0,X1,dx,k=1){
  const L=(a,b,c)=>o.push({t:'line',a,b,c});
  const lv=[[0,'GL','±0']];P.floors.forEach((F,i)=>lv.push([flz(P,i),F.name+'FL']));
  const tz=topZ(P);lv.push([tz,P.roof.type==='flat'?'屋上':'軒高']);
  const mz=maxH(P);if(mz-tz>50)lv.push([mz,'最高高さ']);
  lv.forEach(([z,l],j)=>{L([X0-300,z],[dx+300*k,z],j?'lvl':'dim');o.push({t:'text',p:[dx+450*k,z+40*k],s:`${l} ${j?'GL+'+fmt(z):'±0'}`,h:170*k,c:'dt',al:'l',v:'b'})});
  for(let j=1;j<lv.length;j++){const a=lv[j-1][0],b=lv[j][0];L([dx,a],[dx,b],'dim');L([dx-70*k,a-70*k],[dx+70*k,a+70*k],'dim');L([dx-70*k,b-70*k],[dx+70*k,b+70*k],'dim');o.push({t:'text',p:[dx-80*k,(a+b)/2],s:fmt(b-a),h:150*k,c:'dt',rot:90,v:'b'})}
}
function maxH(P){return Math.max(topZ(P)+(P.roof.type==='flat'?+P.roof.parapet:0),...roofSolids(P).flat().map(p=>p[2]))}
function elevPrims(P,sd){
  const V=VIEW[sd],t=+P.t,items=[];
  const add=(depth,prims)=>items.push({depth,prims});
  // foundation
  const F0=P.floors[0];
  for(const f of faces(F0))if(f.s===sd){const p0=pt(f,-t/2),p1=pt(f,f.L+t/2),d=V.Dp(...pt(f,0))-t/2;
    add(d,[{t:'poly',pts:[[V.U(...p0),0],[V.U(...p1),0],[V.U(...p1),+P.base],[V.U(...p0),+P.base]],c:'e-fd'}])}
  P.floors.forEach((F,i)=>{
    const z0=flz(P,i);
    for(const f of faces(F)){if(f.s!==sd)continue;
      const d=V.Dp(...pt(f,0))-t/2,a0=-t/2,a1=f.L+t/2;
      const prof=[[a1,faceTop(P,i,f,a1)]];
      if(i===P.floors.length-1&&P.roof.type==='gable'&&((P.roof.ridge==='x')!==(f.s==='S'||f.s==='N')))prof.push([f.L/2,faceTop(P,i,f,f.L/2)]);
      prof.push([a0,faceTop(P,i,f,a0)]);
      const pr=[{t:'poly',pts:[[V.U(...pt(f,a0)),z0],[V.U(...pt(f,a1)),z0],...prof.map(([a,z])=>[V.U(...pt(f,a)),z])],c:'e-wall'}];
      if(i>0)pr.push({t:'line',a:[V.U(...pt(f,a0)),z0],b:[V.U(...pt(f,a1)),z0],c:'thin'});
      for(const op of (F.ops||[]).filter(q=>q.s===sd)){
        const u0=V.U(...pt(f,+op.at)),u1=V.U(...pt(f,+op.at+(+op.w))),zb=z0+(+op.sill),zt=zb+(+op.h);
        const ua=Math.min(u0,u1),ub=Math.max(u0,u1);
        pr.push({t:'poly',pts:[[ua,zb],[ub,zb],[ub,zt],[ua,zt]],c:op.k==='door'?'e-door':'e-glass'});
        if(op.k==='door'){pr.push({t:'line',a:[ua+(ub-ua)*0.82,zb+900],b:[ua+(ub-ua)*0.82,zb+1100],c:'e'})}
        else{pr.push({t:'line',a:[(ua+ub)/2,zb],b:[(ua+ub)/2,zt],c:'e'});if(op.sill>0)pr.push({t:'poly',pts:[[ua-30,zb-40],[ub+30,zb-40],[ub+30,zb],[ua-30,zb]],c:'e-wall'})}
      }
      add(d,pr);
    }
  });
  // lower roofs (floor tops not covered)
  for(let i=0;i<P.floors.length-1;i++){const F=P.floors[i],U=P.floors[i+1];
    if(+U.ox<=+F.ox&&+U.oy<=+F.oy&&+U.ox+(+U.W)>=+F.ox+(+F.W)&&+U.oy+(+U.D)>=+F.oy+(+F.D))continue;
    const z=flz(P,i)+(+F.h);for(const f of faces(F))if(f.s===sd){const p0=pt(f,-t/2),p1=pt(f,f.L+t/2);add(V.Dp(...pt(f,0))-t/2-1,[{t:'poly',pts:[[V.U(...p0),z-200],[V.U(...p1),z-200],[V.U(...p1),z],[V.U(...p0),z]],c:'e-roof'}])}}
  // roof
  for(const hx of roofSolids(P))for(const fc of HEXF){
    const p=fc.map(k=>hx[k]),a=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],b=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]];
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    if(n[0]*V.v[0]+n[1]*V.v[1]<=1e-6)continue;
    add(p.reduce((s,q)=>s+V.Dp(q[0],q[1]),0)/4,[{t:'poly',pts:p.map(q=>[V.U(q[0],q[1]),q[2]]),c:'e-roof'}]);
  }
  items.sort((x,y)=>y.depth-x.depth);
  const o=items.flatMap(x=>x.prims);
  // extents
  const us=o.flatMap(p=>p.pts?p.pts.map(q=>q[0]):[]),X0=Math.min(...us),X1=Math.max(...us);
  o.unshift({t:'line',a:[X0-1500,0],b:[X1+1500,0],c:'gl'});
  levelLines(P,o,X0,X1,X1+800);
  // width dim
  let w0=1e9,w1=-1e9;for(const F of P.floors)for(const f of faces(F))if(f.s===sd)for(const a of [-t/2,f.L+t/2]){const u=V.U(...pt(f,a));w0=Math.min(w0,u);w1=Math.max(w1,u)}
  const yd=-700;o.push({t:'line',a:[w0,yd],b:[w1,yd],c:'dim'});for(const v of [w0,w1]){o.push({t:'line',a:[v,-150],b:[v,yd-150],c:'dim'},{t:'line',a:[v-70,yd-70],b:[v+70,yd+70],c:'dim'})}
  o.push({t:'text',p:[(w0+w1)/2,yd+60],s:fmt(w1-w0),h:170,c:'dt',v:'b'});
  o.push({t:'text',p:[X0,yd-700],s:`${SIDE_JA[sd]}立面図  S=1:{S}`,h:250,c:'ttl',al:'l'});
  return o;
}
/* section: ax 'A' = cut at y=P.sec.ya looking north (u=x); 'B' = cut at x=P.sec.xb looking west (u=y) */
function sectionPrims(P,ax){
  const t=+P.t,ti=+P.ti,o=[],L=(a,b,c)=>o.push({t:'line',a,b,c}),rect=(u0,z0,u1,z1,c)=>o.push({t:'poly',pts:[[u0,z0],[u1,z0],[u1,z1],[u0,z1]],c});
  const sec=P.sec||{},A=ax==='A',cpos=A?+sec.ya:+sec.xb;
  const U=(x,y)=>A?x:y;
  let uMin=1e9,uMax=-1e9;
  // foundation + slabs
  P.floors.forEach((F,i)=>{
    const z0=flz(P,i),h=+F.h,ox=+F.ox,oy=+F.oy,W=+F.W,D=+F.D;
    const lo=A?oy:ox,hi=A?oy+D:ox+W;if(cpos<lo||cpos>hi)return;
    const s0=A?ox:oy,s1=A?ox+W:oy+D;uMin=Math.min(uMin,s0-t/2);uMax=Math.max(uMax,s1+t/2);
    if(i===0){rect(s0-t/2,-300,s0+t/2,z0,'s-cut');rect(s1-t/2,-300,s1+t/2,z0,'s-cut');rect(s0+t/2,z0-150,s1-t/2,z0,'s-cut')}
    else rect(s0+t/2,z0-200,s1-t/2,z0,'s-cut');
    // ceiling
    const ch=+(F.ch||2400);L([s0+t/2,z0+ch],[s1-t/2,z0+ch],'ceil');
    o.push({t:'text',p:[s0+t/2+250,z0+ch/2],s:`CH=${fmt(ch)}`,h:150,c:'dt',rot:90,v:'b'});
    L([s0+t/2+300,z0],[s0+t/2+300,z0+ch],'dim');
    // exterior walls cut (two faces perpendicular to section)
    const fs=faces(F).filter(f=>A?(f.s==='E'||f.s==='W'):(f.s==='N'||f.s==='S'));
    for(const f of fs){
      const a=A?(f.s==='E'?cpos-oy:oy+D-cpos):(f.s==='S'?cpos-ox:ox+W-cpos);
      const uc=U(...pt(f,0)),top=faceTop(P,i,f,a);
      const ops=(F.ops||[]).filter(q=>q.s===f.s&&a>=+q.at&&a<=+q.at+(+q.w));
      let zs=[[z0,top]];
      for(const q of ops){const zb=z0+(+q.sill),zt=zb+(+q.h);zs=zs.flatMap(([p,r])=>zt<=p||zb>=r?[[p,r]]:[...(zb>p?[[p,zb]]:[]),...(zt<r?[[zt,r]]:[])]);L([uc-t/2,zb],[uc+t/2,zb],'e');L([uc-t/2,zt],[uc+t/2,zt],'e');L([uc,zb],[uc,zt],'glass')}
      for(const [p,r] of zs)rect(uc-t/2,p,uc+t/2,r,'s-cut');
    }
    // partitions cut
    for(const s of partsCut(F,ti)){if(s.o!==(A?'v':'h'))continue;if(cpos<=s.a||cpos>=s.b)continue;rect(s.c-ti/2,z0,s.c+ti/2,z0+ch,'s-cut2')}
    // beyond: far wall openings
    const far=faces(F).find(f=>f.s===(A?'N':'W'));
    for(const q of (F.ops||[]).filter(q=>q.s===far.s)){const u0=U(...pt(far,+q.at)),u1=U(...pt(far,+q.at+(+q.w))),zb=z0+(+q.sill);o.push({t:'poly',pts:[[u0,zb],[u1,zb],[u1,zb+(+q.h)],[u0,zb+(+q.h)]],c:'beyond'})}
    // rooms name
    for(const r of F.rooms){const r0=A?+r.y:+r.x,r1=A?+r.y+(+r.d):+r.x+(+r.w);if(cpos<r0||cpos>r1)continue;
      const c=A?+r.x+(+r.w)/2:+r.y+(+r.d)/2;o.push({t:'text',p:[c,z0+Math.min(ch,1800)/2+300],s:r.n,h:200,c:'tx'})}
  });
  // roof cut
  for(const q of roofPanels(P)){
    const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]);
    const lo=A?Math.min(...ys):Math.min(...xs),hi=A?Math.max(...ys):Math.max(...xs);if(cpos<lo||cpos>hi)continue;
    const s0=A?Math.min(...xs):Math.min(...ys),s1=A?Math.max(...xs):Math.max(...ys);
    const z=s=>roofZ(P,A?s:cpos,A?cpos:s);
    o.push({t:'poly',pts:[[s0,z(s0)],[s1,z(s1)],[s1,z(s1)+RT],[s0,z(s0)+RT]],c:'s-cut'});uMin=Math.min(uMin,s0);uMax=Math.max(uMax,s1);
  }
  if(P.roof.type==='flat'){const F=P.floors[P.floors.length-1],tz=topZ(P),s0=A?+F.ox:+F.oy,s1=s0+(A?+F.W:+F.D);rect(s0+t/2,tz-200,s1-t/2,tz,'s-cut')}
  // stairs (simple)
  // GL, site boundary and slant lines
  const S=P.site,sp=S&&S.pts&&S.pts.length>2?S.pts:null;
  let g0=uMin-2500,g1=uMax+2500;
  if(sp){
    const hits=[];
    sp.forEach((p,k)=>{const q=sp[(k+1)%sp.length];const [a1,b1]=A?[p[1],q[1]]:[p[0],q[0]];if((a1-cpos)*(b1-cpos)>0||a1===b1)return;const tt=(cpos-a1)/(b1-a1);const u=A?p[0]+(q[0]-p[0])*tt:p[1]+(q[1]-p[1])*tt;hits.push({u,k})});
    hits.sort((x,y)=>x.u-y.u);
    if(hits.length>=2){const lo=hits[0],hi=hits[hits.length-1];
      for(const h of [lo,hi]){const road=(S.roads||[]).find(r=>+r.e===h.k);
        L([h.u,-400],[h.u,600],'bd');o.push({t:'text',p:[h.u,700],s:road?'道路境界線':'隣地境界線',h:150,c:'dt',v:'b'});
        if(road){const sgn=h===lo?-1:1,uo=h.u+sgn*(+road.w);L([uo,-400],[uo,600],'bd');o.push({t:'text',p:[(h.u+uo)/2,-350],s:`${road.name||'道路'} 幅員${fmt(road.w)}`,h:150,c:'dt'});
          const sl=+S.slope||1.25,zEnd=maxH(P)+700,uEnd=uo-sgn*zEnd/sl;L([uo,0],[uEnd,zEnd],'slant');o.push({t:'text',p:[uEnd,zEnd+150],s:`道路斜線 ${sl}/1`,h:150,c:'dt',v:'b'});
          g0=Math.min(g0,uo-500);g1=Math.max(g1,uo+500)}
        else g0=Math.min(g0,h.u-500),g1=Math.max(g1,h.u+500);
      }
      // north slant (only for B section, u=y increases to north)
      const nz={'1low':5000,'2low':5000,'1mid':10000,'2mid':10000,'den':5000}[S.zone];
      if(!A&&nz){const h=hi,road=(S.roads||[]).find(r=>+r.e===h.k),ub=road?h.u+(+road.w):h.u,zEnd=Math.max(nz+300,maxH(P)+700),uEnd=ub-(zEnd-nz)/1.25;
        L([ub,nz],[uEnd,zEnd],'slant');L([ub,0],[ub,nz],'slant');o.push({t:'text',p:[uEnd,zEnd+150],s:`北側斜線 ${nz/1000}m+1.25/1`,h:150,c:'dt',v:'b'})}
    }
  }
  o.unshift({t:'line',a:[g0,0],b:[g1,0],c:'gl'});
  levelLines(P,o,uMin,uMax,uMax+900);
  o.push({t:'text',p:[g0,-1100],s:`${ax}-${ax}断面図  S=1:{S}  （${A?'北を見る':'西を見る'}）`,h:250,c:'ttl',al:'l'});
  return o;
}
