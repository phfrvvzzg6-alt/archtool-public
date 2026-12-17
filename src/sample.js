const SAMPLE={id:'sample-ex',name:'サンプル住宅 増築案（例）',t:150,ti:100,base:450,
 floors:[
  {name:'1F',h:2900,W:8900,D:5050,ox:0,oy:0,
   rooms:[{n:'玄関',x:0,y:0,w:1820,d:1820},{n:'ホール',x:1820,y:0,w:910,d:2320},{n:'階段',x:1820,y:2320,w:910,d:2730},{n:'洗面',x:0,y:1820,w:1820,d:1615},{n:'浴室',x:0,y:3435,w:1820,d:1615},{n:'LDK',x:2730,y:0,w:6170,d:5050}],
   ops:[{s:'S',at:460,w:900,h:2100,sill:0,k:'door'},{s:'S',at:3200,w:2600,h:2200,sill:0,k:'full'},{s:'S',at:6400,w:1800,h:2200,sill:0,k:'full'},{s:'E',at:1700,w:1690,h:1100,sill:900,k:'win'},{s:'N',at:1500,w:1690,h:500,sill:1500,k:'win'},{s:'W',at:500,w:780,h:700,sill:1300,k:'win'},{s:'W',at:2100,w:780,h:900,sill:1100,k:'win'}],
   doors:[{x:1820,y:600,w:800,dir:'E'},{x:900,y:1820,w:700,dir:'N'},{x:600,y:3435,w:700,dir:'S'},{x:2730,y:700,w:800,dir:'E'}],
   furn:[{k:'dtable',x:4300,y:3000,r:0},{k:'sofa',x:6600,y:2400,r:90},{k:'ltable',x:7600,y:2400,r:90},{k:'tv',x:8700,y:2400,r:270}]},
  {name:'2F',h:2800,W:8900,D:5050,ox:0,oy:0,
   rooms:[{n:'トイレ',x:0,y:0,w:1820,d:1410},{n:'納戸',x:0,y:1410,w:1820,d:3640},{n:'ホール',x:1820,y:0,w:910,d:2320},{n:'階段',x:1820,y:2320,w:910,d:2730},{n:'洋室1',x:2730,y:0,w:3080,d:5050},{n:'洋室2',x:5810,y:0,w:3090,d:5050}],
   ops:[{s:'S',at:3500,w:1690,h:1100,sill:900,k:'win'},{s:'S',at:6500,w:1690,h:1100,sill:900,k:'win'},{s:'E',at:1700,w:1690,h:1100,sill:900,k:'win'},{s:'N',at:1200,w:1200,h:1100,sill:900,k:'win'},{s:'N',at:4700,w:1200,h:1100,sill:900,k:'win'},{s:'W',at:4000,w:640,h:500,sill:1400,k:'win'},{s:'W',at:800,w:1200,h:1100,sill:900,k:'win'}],
   doors:[{x:1820,y:300,w:700,dir:'W'},{x:1820,y:1500,w:700,dir:'W'},{x:2730,y:700,w:800,dir:'E'},{x:5810,y:700,w:800,dir:'E'}],
   furn:[{k:'bedS',x:3700,y:3950,r:0},{k:'bedD',x:7300,y:3950,r:0},{k:'desk',x:5500,y:2300,r:270}]}
 ],
 roof:{type:'shed',pitch:3,eave:450,dir:'N',ridge:'x',parapet:300},
 site:{pts:[[-12000,-8000],[24000,-8000],[24000,17917],[-12000,17917]],roads:[{e:0,w:4000,name:'市道'}],zone:'1mid',bcr:60,far:200,slope:1.25},
 existing:[{n:'既存棟',x:11000,y:0,w:8000,d:6000,h:3500,ba:48,fa:48}],
 sec:{ya:2800,xb:5500},
 info:{proj:'（仮称）サンプル邸 増築工事',place:'（建設地を入れる）',designer:'',date:'',note:'敷地・既存建物・用途地域は仮の値。実測値と市の都市計画で確かめてから使うこと。'}};
const DEFAULTS={site:SAMPLE.site,existing:SAMPLE.existing,sec:SAMPLE.sec,info:SAMPLE.info};
const STR_D={roofW:'metal',wallW:'siding',pv:false,ext:'ply',int:'br',col:105,wood:'sugi',fnd:'mat',c0:0.2,wind:50};
const EQ_D={kit:'N',drain:'sewer',heater:'W',kheat:'IH'};
function normP(P){for(const k in DEFAULTS)if(P[k]==null)P[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));P.str={...STR_D,...(P.str||{})};P.eq={...EQ_D,...(P.eq||{})};P.fin={...(typeof FIN_D!=='undefined'?FIN_D:{}),...(P.fin||{})};if(P.info.fire==null)P.info.fire='法22条区域かどうか市で確かめる';P.site.roads=P.site.roads||[];P.existing=P.existing||[];P.floors.forEach(F=>{if(F.ch==null)F.ch=2400;F.ops=F.ops||[];F.doors=F.doors||[]});return P}
if(typeof module!=='undefined')module.exports={SAMPLE,normP};
