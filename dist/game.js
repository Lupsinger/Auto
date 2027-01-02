'use strict';
const lanes=[-5.4,-1.8,1.8,5.4],palette=['cf3d31','e7e9e9','4277b2','343d48','e1cba5','a4abb4','de993a','39a3b6','614c75','245747','737a81','f3f0e2'].map(rgb),rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let cars=[],player,dist=0,speed=27,passed=0,clock=0,mode='menu',last=performance.now(),best=0,targetLane=1,world=0,spawnTimer=0,flash=0,camX=0,runStartBest=0,lastStage=1,coins=0,coinDistance=0,missionDone=[false,false,false];
try{best=Math.max(0,Number(localStorage.getItem('autobahnRushBest'))||0);coins=Math.max(0,Math.floor(Number(localStorage.getItem('autobahnRushCoins'))||0))}catch(e){}
const COLORS=[
 {id:'factory',name:'Original-Lack',description:'Die Referenzfarbe des jeweiligen Fahrzeugs',color:'#f4f1e8',accent:'#22262b',required:0,price:0},
 {id:'ember',name:'Ember Orange',description:'Oranger Metallic-Lack',color:'#f36a24',accent:'#25292e',required:0,price:0},
 {id:'glacier',name:'Glacier Blue',description:'Eisblauer Metallic-Lack',color:'#53b7f5',accent:'#f2f7fb',required:350,price:10},
 {id:'carbon',name:'Carbon Black',description:'Tiefdunkler Graphit-Lack',color:'#262c35',accent:'#f34b4b',required:800,price:30},
 {id:'venom',name:'Venom Green',description:'Leuchtendes Limettengrün',color:'#b8e528',accent:'#122a23',required:1500,price:70},
 {id:'pearl',name:'Pearl White',description:'Perlweiß mit edlem Glanz',color:'#f3ede6',accent:'#c9a04e',required:2500,price:120},
 {id:'midnight',name:'Midnight Violet',description:'Tiefer Violett-Metallic-Lack',color:'#6347af',accent:'#38e0d1',required:4000,price:180},
 {id:'crimson',name:'Crimson Red',description:'Tiefroter Sportlack',color:'#b90932',accent:'#b5c3d1',required:6000,price:260},
 {id:'gold',name:'Aurum',description:'Goldener Champion-Lack',color:'#e4ae40',accent:'#222634',required:9000,price:400}
];
const CARS=[
 {id:'sport',name:'Rush GT',description:'Mustang GT · lange Haube, breites Fastback',color:'#f4f1e8',accent:'#262a30',required:0,price:0},
 {id:'p1',name:'Pulse P1',description:'McLaren P1 · runde Kotflügel und Luftkanäle',color:'#ff7914',accent:'#20242a',required:1200,price:90},
 {id:'huracan',name:'Tempesta SV',description:'Aventador SVJ · tiefe Keilform und Heckflügel',color:'#80d523',accent:'#22262a',required:2200,price:150},
 {id:'laferrari',name:'Rosso Hyper',description:'LaFerrari · flache Nase und schwarze Cockpitkuppel',color:'#e42825',accent:'#20242a',required:2800,price:190},
 {id:'gt911',name:'Apex 9 RS',description:'911 GT3 RS · runde Front, breite Schultern und Flügel',color:'#edf0ed',accent:'#aa202b',required:350,price:35}
];
const STICKERS=[
 {id:'none',name:'Clean',description:'Ohne Sticker',color:'#26313e',accent:'#26313e',required:0,price:0},
 {id:'stripe',name:'Center Stripe',description:'Kontraststreifen auf der Karosserie',color:'#252a37',accent:'#f2f3e8',required:150,price:5},
 {id:'twin',name:'Twin Line',description:'Doppelte Rennstreifen',color:'#242a30',accent:'#f2eee7',required:450,price:15},
 {id:'number',name:'Race 27',description:'Startnummer und Rennsportgrafik',color:'#dcdad1',accent:'#181b21',required:750,price:25},
 {id:'side',name:'Side Blade',description:'Dynamische Seitenstreifen',color:'#303b47',accent:'#16d6d1',required:1200,price:40},
 {id:'race',name:'Track Livery',description:'Kontrastierende Motorsportflächen',color:'#242a30',accent:'#edcd44',required:2000,price:75},
 {id:'flame',name:'Fire Trail',description:'Flammenförmige Seiten-Decals',color:'#2d2530',accent:'#ff6626',required:3400,price:125}
];
const catalog={car:CARS,color:COLORS,sticker:STICKERS},allItems=[...CARS,...COLORS,...STICKERS];
let selected={car:'sport',color:'factory',sticker:'none'},owned={car:new Set(['sport']),color:new Set(['factory','ember']),sticker:new Set(['none'])},garageActive=false,garageOpenedAt=0,previewed=null;
try{
 let stored=JSON.parse(localStorage.getItem('autobahnRushGarageV2')||'null');
 if(stored){
  for(let cat of Object.keys(catalog)){for(let id of stored.owned?.[cat]||[])if(catalog[cat].some(v=>v.id===id))owned[cat].add(id);if(owned[cat].has(stored.selected?.[cat]))selected[cat]=stored.selected[cat]}
  const retired={r8:65,gtr:100,corvette:220,viper:350};
  const refund=[...new Set(stored.owned?.car||[])].reduce((sum,id)=>sum+(Object.hasOwn(retired,id)?retired[id]:0),0);
  if(refund){coins+=refund;saveCoins()}
 }
 else{for(let id of JSON.parse(localStorage.getItem('autobahnRushOwned')||'[]'))if(COLORS.some(v=>v.id===id))owned.color.add(id);let old=localStorage.getItem('autobahnRushSkin');if(owned.color.has(old))selected.color=old}
}catch(e){}
function pretty(n){return n>=1000?(n/1000).toFixed(2).replace('.',',')+' km':Math.floor(n)+' m'}
function garageEvent(){document.dispatchEvent(new Event('garagechange'))}
function getLook(usePreview=false){let choice=usePreview&&previewed?previewed:selected;const car=CARS.find(x=>x.id===choice.car)||CARS[0],color=COLORS.find(x=>x.id===choice.color)||COLORS[0],sticker=STICKERS.find(x=>x.id===choice.sticker)||STICKERS[0];const paint=color.id==='factory'?car:color;return{model:car.id,col:rgb(paint.color),accent:rgb(sticker.id==='none'?paint.accent:sticker.accent),skinId:[car.id,color.id,sticker.id].join('|'),sticker:sticker.id};}
function applySkin(){if(player)Object.assign(player,getLook())}
function saveCoins(){try{localStorage.setItem('autobahnRushCoins',String(coins));localStorage.setItem('autobahnRushGarageV2',JSON.stringify({selected,owned:Object.fromEntries(Object.keys(owned).map(k=>[k,[...owned[k]]]))}));localStorage.setItem('autobahnRushOwned',JSON.stringify([...owned.color]));localStorage.setItem('autobahnRushSkin',selected.color)}catch(e){}}
function reward(n){coins+=n;saveCoins()}
window.rushGarage={
 getState(){return{best:Math.max(best,dist),selected:{...selected},previewed:previewed?{...previewed}:null,coins,categories:Object.fromEntries(Object.keys(catalog).map(cat=>[cat,catalog[cat].map(s=>({...s,unlocked:owned[cat].has(s.id)||Math.max(best,dist)>=s.required,owned:owned[cat].has(s.id)}))]))}},
 open(){if(mode==='wreck')return false;if(mode==='running')pause();if(!['menu','crash','paused'].includes(mode))return false;garageActive=true;previewed=null;garageOpenedAt=performance.now();return true},
 close(){garageActive=false;previewed=null},
 preview(category,id){if(!garageActive||!catalog[category]?.some(x=>x.id===id))return false;previewed={...selected,[category]:id};garageEvent();return true},
 select(category,id){let items=catalog[category],s=items?.find(a=>a.id===id);if(!s||mode==='running'||mode==='wreck')return false;if(!owned[category].has(id)){if(Math.max(best,dist)<s.required||coins<s.price)return false;coins-=s.price;owned[category].add(id)}selected[category]=id;previewed=null;saveCoins();applySkin();updateHud();garageEvent();return true}
};
function persistBest(force=false){if(dist<=best)return;let previous=best;if(force||allItems.some(s=>previous<s.required&&dist>=s.required)){best=dist;try{localStorage.setItem('autobahnRushBest',String(best))}catch(e){}garageEvent();if(!force){const unlocked=allItems.filter(s=>previous<s.required&&dist>=s.required);if(unlocked.length){$('feedback').textContent='NEU IN DER GARAGE · '+unlocked.at(-1).name; $('feedback').style.opacity='1';flash=2.3}}}}
function difficulty(){return Math.min(.999,1-Math.exp(-clock/65-dist/11000))}
function stage(){return 1+Math.min(7,Math.floor(difficulty()*7.999))}
function dims(v){return VEHICLE_DIMS[v.model]||VEHICLE_DIMS.sedan||{width:1.9,length:4.5}}
function makeCar(i,z){let p=difficulty(),r=Math.random(),model=r<.15?'truck':r<.28?'suv':r<.40?'hatchback':r<.54?'wagon':r<.64?'van':r<.77?'coupe':'sedan';let behavior=Math.random(),kind=model==='truck'?'truck':behavior<.18+.25*p?'swerve':behavior<.36+.40*p?'brake':'normal';let v=model==='truck'?rand(15,21):model==='van'?rand(18,25):rand(20,33);v+=p*4;return{x:lanes[i],z,lane:i,target:i,type:kind,model,col:palette[Math.floor(Math.random()*palette.length)],base:v,speed:v,braking:false,brakeTime:0,signal:0,wait:rand(2,7),change:0}}
function reset(){particles=[];wreckTime=0;dist=0;passed=0;speed=27;world=0;clock=0;lastStage=1;runStartBest=best;coinDistance=0;missionDone=[false,false,false];targetLane=1;camX=lanes[1];player={x:lanes[1],z:0,type:'player',model:'sport',col:C.player,braking:false};applySkin();cars=[];for(let j=0;j<4;j++)for(let n=0;n<3;n++)cars.push(makeCar(j,29+n*45+rand(-5,5)+(j===1?32:0)+(j%2)*7));spawnTimer=.45;updateHud();garageEvent()}
function start(){if(mode==='paused'){mode='running'}else{reset();mode='running'}$('overlay').classList.add('hidden');$('pause').textContent='Ⅱ';last=performance.now()}
function pause(){if(mode==='running'){mode='paused';persistBest(true);$('title').innerHTML='FAHRT<br><em>PAUSIERT</em>';$('desc').textContent='Bereit für die nächste Lücke?';$('start').innerHTML='WEITERFAHREN <span>▶</span>';$('results').classList.add('hidden');$('overlay').classList.remove('hidden');$('pause').textContent='▶'}else if(mode==='paused')start()}
let particles=[],wreckTime=0,wreckVX=0,wreckVZ=0,wreckSpin=0;
function voronoiCells(n){let sites=Array.from({length:n},()=>[rand(-1,1),rand(-.5,.5)]);return sites.map((a,i)=>{let poly=[[-1,-.5],[1,-.5],[1,.5],[-1,.5]];for(let j=0;j<sites.length;j++)if(j!==i&&poly.length){let b=sites[j],nx=b[0]-a[0],ny=b[1]-a[1],limit=(b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1])/2,clip=[];for(let k=0;k<poly.length;k++){let p=poly[k],q=poly[(k+1)%poly.length],dp=p[0]*nx+p[1]*ny-limit,dq=q[0]*nx+q[1]*ny-limit;if(dp<=0)clip.push(p);if((dp<=0)!==(dq<=0)){let t=dp/(dp-dq);clip.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}poly=clip}return{poly,center:a}})}
function launchParticles(hit){particles=[];for(let i=0;i<(highQuality?112:76);i++)particles.push({x:player.x+rand(-.8,.8),y:rand(.35,1.2),z:hit?.z>0?1.9:-1.9,vx:rand(-5,5),vy:rand(2,7),vz:rand(-8,3),life:rand(.45,1.4),size:rand(.018,.064),col:i%3===0?C.light:C.amber,spin:rand(-6,6)});
 for(let c of voronoiCells(highQuality?34:24)){if(c.poly.length<3)continue;particles.push({x:player.x+c.center[0]*.8,y:1.38+c.center[1]*.6,z:.4,vx:rand(-4.5,4.5),vy:rand(1,5),vz:rand(-5,2),life:rand(.9,1.8),poly:c.poly.map(p=>[(p[0]-c.center[0])*.65,(p[1]-c.center[1])*.65]),angle:0,spin:rand(-8,8),col:rgb('80c3d6')})}}
function updateParticles(dt){for(let p of particles){p.life-=dt;p.vy-=9.81*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.angle=(p.angle||0)+p.spin*dt;if(p.y<.03){p.y=.03;p.vy=-p.vy*.42;p.vx*=.72;p.vz*=.72}}particles=particles.filter(p=>p.life>0)}
function drawParticles(){for(let p of particles){if(p.poly){currentMat=3;let cs=Math.cos(p.angle),sn=Math.sin(p.angle),points=p.poly.map(([x,y])=>[p.x+x*cs,p.y+y,p.z+x*sn]);for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],p.col)}else{currentMat=5;box(p.x,p.y,p.z,p.size,p.size,p.size*2.7,p.col)}}currentMat=6}
function crash(hit){if(mode!=='running')return;mode='wreck';wreckTime=0;let direction=Math.sign(player.x-(hit?.x??player.x-.01))||1;player.dent=.07;player.hitX=direction*-.6;player.hitZ=(hit?.z??3)>0?dims(player).length*.46:-dims(player).length*.46;player.yaw=0;player.roll=0;let rel=speed-(hit?.speed||0),mass=1480,otherMass=hit?.type==='truck'?11800:1530,e=.36,impulse=(1+e)*rel/(1/mass+1/otherMass);wreckVX=direction*2.3;wreckVZ=-impulse/mass*.62;wreckSpin=direction*.75;if(hit){hit.speed+=impulse/otherMass;hit.dent=.23;hit.hitX=-player.hitX;hit.hitZ=-player.hitZ;hit.yaw=direction*-.04;hit.roll=.015}launchParticles(hit);$('feedback').textContent='KOLLISION';$('feedback').style.opacity='1';}
function stepWreck(dt){wreckTime+=dt;player.x=clamp(player.x+wreckVX*dt,-7,7);player.z+=wreckVZ*dt;player.yaw+=wreckSpin*dt;player.roll=Math.sin(wreckTime*9)*Math.exp(-wreckTime*3)*.10;player.dent+=(.55-player.dent)*Math.min(1,dt*11);wreckVX*=Math.exp(-dt*2);wreckVZ*=Math.exp(-dt*2.8);wreckSpin*=Math.exp(-dt*2);speed*=Math.exp(-dt*2.3);world+=speed*dt;for(let v of cars)v.z+=(v.speed-speed)*dt;updateParticles(dt);updateHud();if(wreckTime>1.15)finishCrash()}
function finishCrash(){mode='crash';flash=.35;$('feedback').style.opacity='0';let newbest=dist>runStartBest;persistBest(true);garageEvent();$('title').innerHTML='FAHRT<br><em>VORBEI!</em>';$('desc').textContent=newbest?'Neuer Rekord! Schaffst du noch mehr?':'Kollision! Achte auf Bremslichter und Spurwechsel.';$('resultDist').textContent=pretty(dist);$('resultPass').textContent=passed;$('results').classList.remove('hidden');$('start').innerHTML='NOCHMAL FAHREN <span>↻</span>';$('overlay').classList.remove('hidden');updateHud()}
function steer(d){if(mode==='running')targetLane=clamp(targetLane+d,0,3)}
function missionRewards(){
 let values=[dist,passed,clock],goals=[1000,10,60],awards=[50,75,100];
 for(let i=0;i<3;i++)if(!missionDone[i]&&values[i]>=goals[i]){missionDone[i]=true;reward(awards[i]);$('feedback').textContent='MISSION ERFÜLLT · +'+awards[i]+' MÜNZEN';$('feedback').style.opacity='1';flash=2.2}
 let n=Math.floor(dist/100);if(n>coinDistance){reward(n-coinDistance);coinDistance=n}
}
function updateHud(){
 $('distance').textContent=pretty(dist);$('best').textContent=pretty(Math.max(best,dist));$('speed').textContent=Math.round(speed*3.6);let deg=Math.min(1,speed/62)*260;$('speedbar').style.background='conic-gradient(from 230deg,#d9fc53 0deg '+deg+'deg,transparent '+deg+'deg)';$('passed').textContent=passed+' ÜBERHOLT';$('traffic').textContent='LEVEL '+stage()+' / 8';$('coins').textContent=coins.toLocaleString('de-DE');
 const data=[['mission-distance',dist,1000],['mission-passed',passed,10],['mission-time',clock,60]];
 data.forEach(([id,value,goal],i)=>{let el=$(id);el.textContent=missionDone[i]?'ERFÜLLT':Math.min(goal,Math.floor(value)).toLocaleString('de-DE')+' / '+goal.toLocaleString('de-DE');el.parentElement?.classList.toggle('mission-done',missionDone[i])});
}
function nearLane(v,l,z,r=11){return Math.abs(v.x-lanes[l])<2.1&&Math.abs(v.z-z)<r}
function canChange(v,l){
 if(l<0||l>3||l===v.lane)return false;const buffer=(dims(v).length/2+7);
 if(cars.some(o=>o!==v&&(nearLane(o,l,v.z,buffer+dims(o).length/2)||(o.change>0&&o.target===l&&Math.abs(o.z-v.z)<buffer+6))))return false;
 if(v.z<17+speed*.28)return false;let blocked=new Set(cars.filter(o=>o!==v&&Math.abs(o.z-v.z)<13).map(o=>o.lane));blocked.add(l);return blocked.size<4
}
function spawnTraffic(p){
 const cap=Math.floor(15+p*11);if(cars.length>=cap)return;let choices=[0,1,2,3].sort(()=>Math.random()-.5);
 for(let i of choices){let front=rand(110,181),c=makeCar(i,front),gap=22-p*5;let conflict=cars.some(o=>(o.lane===i||o.target===i)&&Math.abs(o.z-front)<gap+(dims(c).length+dims(o).length)*.35);if(conflict)continue;let occupied=new Set(cars.filter(o=>Math.abs(o.z-front)<15).map(o=>o.lane));occupied.add(i);if(occupied.size===4)continue;cars.push(c);return;}
}
function step(dt){
 clock+=dt;let p=difficulty(),desired=27+35*p;speed+=(desired-speed)*Math.min(1,dt*.72);dist+=speed*dt;world+=speed*dt;player.braking=false;
 player.x+=(lanes[targetLane]-player.x)*Math.min(1,dt*(7.1+p*1.6));camX+=(player.x-camX)*Math.min(1,dt*5.7);
 for(let v of cars){
  v.wait-=dt;if(v.brakeTime>0){v.brakeTime-=dt;v.braking=true}else v.braking=false;
  if(v.wait<=0){v.wait=rand(3.2-p*1.9,8.0-p*4.5);
   if(v.type==='brake'||(v.type==='normal'&&Math.random()<.07+p*.20)){if(v.z>13+speed*.22)v.brakeTime=rand(.65,1.4+p*.95)}
   else if(v.type==='swerve'&&!v.change){let next=v.lane+(Math.random()<.5?-1:1);if(!canChange(v,next))next=v.lane+(next>v.lane?-1:1);if(canChange(v,next)){v.target=next;v.signal=Math.sign(next-v.lane);v.change=.62-p*.17}}
  }
  if(v.change>0){v.change-=dt;if(v.change<=0){v.lane=v.target;v.change=0}}
  v.x+=(lanes[v.lane]-v.x)*Math.min(1,dt*(2.5+p*.9));if(Math.abs(v.x-lanes[v.lane])<.08&&v.change<=0)v.signal=0;
  let want=v.braking?v.base*(.60-p*.18):v.base,nearest=null,vd=dims(v);
  for(let o of cars)if(o!==v&&Math.abs(o.x-v.x)<(vd.width+dims(o).width)*.50&&o.z>v.z){if(!nearest||o.z<nearest.z)nearest=o}
  if(nearest){let clearance=nearest.z-v.z-(vd.length+dims(nearest).length)*.5;if(clearance<8+v.speed*.45){want=Math.min(want,Math.max(3,nearest.speed+(clearance-7)*.8));if(want<v.speed-1)v.braking=true}}
  v.speed+=(want-v.speed)*Math.min(1,dt*2);let old=v.z;v.z+=(v.speed-speed)*dt;
  if(!v.counted&&old>0&&v.z<=0&&Math.abs(v.x-player.x)>1.9){v.counted=true;passed++;reward(3);if(flash<.8){$('feedback').textContent='+1 ÜBERHOLT · +3';$('feedback').style.opacity='1';flash=.6}}
  const pd=dims(player),half=(vd.length+pd.length)*.5-.14,wide=(vd.width+pd.width)*.5-.12;if(Math.abs(v.x-player.x)<wide&&Math.abs(v.z-player.z)<half){crash(v);return}
 }
 cars=cars.filter(v=>v.z>-40&&v.z<290);spawnTimer-=dt;
 if(spawnTimer<=0){spawnTimer=rand(.68-p*.40,1.12-p*.62);spawnTraffic(p);if(p>.62&&Math.random()<p*.55)spawnTraffic(p)}
 missionRewards();persistBest();let lv=stage();if(lv!==lastStage){lastStage=lv;if(flash<.8){$('feedback').textContent='LEVEL '+lv+' · VERKEHR WIRD DICHTER';$('feedback').style.opacity='1';flash=1.5}}
 flash-=dt;if(flash<=0)$('feedback').style.opacity='0';updateHud()
}
const alpine={asphalt:rgb('57534f'),shoulder:rgb('88827a'),grass:rgb('87934d'),dry:rgb('afa267'),earth:rgb('8d765a'),rock:rgb('8a8983'),pine:rgb('354f34'),pineSun:rgb('5f7241'),snow:rgb('d8dfe0'),mountain:rgb('777a83'),sign:rgb('2b6b65')};
function mixColor(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function terrainHeight(x,z){
 let a=Math.abs(x),edge=clamp((a-9.65)/10,0,1),warp=(noise2(x*.027,z*.027)-.5)*12;
 let rolling=fbm((x+warp)*.042,z*.038),ridge=1-Math.abs(2*fbm(x*.039+7,(z+warp)*.035)-1);
 // Erosion-like channels break up slopes while keeping the road embankment smooth.
 let drainage=Math.pow(1-Math.abs(2*noise2((x+warp)*.074,z*.034)-1),5),slope=Math.pow(clamp((a-15)/45,0,1),1.2);
 return -.18+edge*(rolling*2.7+slope*(3.2+ridge*7+rolling*8-drainage*1.65)+.26*noise2(x*.34,z*.32))
}
function rock(x,y,z,w,h,l,col){let base=[],middle=[],top=[x+w*.15,y+h,z+l*.15];for(let i=0;i<7;i++){let a=i*Math.PI*2/7,r=.83+noiseHash(x+i,z)*.32;base.push([x+Math.cos(a)*w,y+noiseHash(i+x,z)*.12,z+Math.sin(a)*l]);middle.push([x+Math.cos(a)*w*.77,y+h*(.47+noiseHash(i,z)*.24),z+Math.sin(a)*l*.72])}for(let i=0;i<7;i++){let n=(i+1)%7;quad(base[i],base[n],middle[n],middle[i],shade(col,.82+i*.043));tri(middle[i],middle[n],top,col)}}
function mountainHeight(x,z){
 let warp=(noise2(x*.026,z*.026)-.5)*10,f=fbm((x+warp)*.061,z*.059),ridge=1-Math.abs(2*fbm(x*.085+7,(z+warp)*.052)-1),a=Math.abs(x);
 const peak=(px,pz,w,l,h)=>h*Math.pow(Math.max(0,1-Math.abs(x-px)/w),.83)*Math.exp(-Math.pow((z-pz)/l,2));
 let mass=Math.max(peak(-72,292,69,55,53),peak(72,311,65,56,72),peak(-133,325,65,55,46),peak(136,330,64,55,51));
 let channel=Math.pow(1-Math.abs(2*noise2((x+warp)*.095,z*.054)-1),5);
 return 2+mass*(.79+f*.42)+Math.min(8,a*.10)*ridge*ridge+f*3-channel*mass*.105
}
function smoothGridPoint(cache,x,z,offset,heightFn,kind){
 const key=x.toFixed(3)+','+z.toFixed(3);if(cache.has(key))return cache.get(key);
 const h=heightFn(x,z),dx=(heightFn(x+.65,z)-heightFn(x-.65,z))/1.3,dz=(heightFn(x,z+.65)-heightFn(x,z-.65))/1.3;
 const nl=Math.hypot(dx,1,dz),normal=[-dx/nl,1/nl,-dz/nl];let col;
 if(kind==='mountain'){let snow=clamp((h-39+noise2(x*.12,z*.13)*8)/17,0,1);col=mixColor(shade(alpine.mountain,.78+fbm(x*.13,z*.10)*.37),alpine.snow,snow)}
 else{let f=fbm(x*.18,z*.09),stone=clamp((Math.hypot(dx,dz)-.60)*.52,0,.57);col=mixColor(mixColor(alpine.grass,alpine.dry,f*.60),alpine.rock,stone);col=shade(col,.83+f*.35)}
 let p={pos:[x,h,z-offset],col,normal};cache.set(key,p);return p
}
function terrainQuad(a,b,c,d){for(let p of [a,b,c,a,c,d])verts.push(...p.pos,...p.col,...p.normal,1)}
let mountainCache=new Map(),routeCache=new Map();
const ROUTE_CHUNK=18,ROUTE_FAR=355,ROUTE_OVERHANG=7;
function mountainMesh(){
 if(mountainCache.has(highQuality))return mountainCache.get(highQuality);
 const old=verts;verts=[];let mstep=highQuality?4.8:7.5,points=new Map();
 for(let x=-190;x<190;x+=mstep)for(let z=215;z<361;z+=mstep){let x2=x+mstep,z2=z+mstep;if(Math.abs(x)<10&&z<304)continue;terrainQuad(smoothGridPoint(points,x,z,0,mountainHeight,'mountain'),smoothGridPoint(points,x2,z,0,mountainHeight,'mountain'),smoothGridPoint(points,x2,z2,0,mountainHeight,'mountain'),smoothGridPoint(points,x,z2,0,mountainHeight,'mountain'))}
 let mesh=new Float32Array(verts);verts=old;mountainCache.set(highQuality,mesh);return mesh
}
function appendMesh(mesh,shift=0,rear=-Infinity){
 // Each triangle has three interleaved vertices. Skip geometry entirely behind the view.
 for(let i=0;i<mesh.length;i+=30){
  if(Math.max(mesh[i+2],mesh[i+12],mesh[i+22])+shift<rear)continue;
  for(let j=i;j<i+30;j+=10)verts.push(mesh[j],mesh[j+1],mesh[j+2]+shift,mesh[j+3],mesh[j+4],mesh[j+5],mesh[j+6],mesh[j+7],mesh[j+8],mesh[j+9]);
 }
}
function terrain(rear=-13){
 appendMesh(mountainMesh());
 buildRoad(rear);
 const first=Math.floor((world+rear-ROUTE_OVERHANG)/ROUTE_CHUNK),last=Math.floor((world+ROUTE_FAR)/ROUTE_CHUNK),active=new Set();
 for(let id=first;id<=last;id++){
  const anchor=id*ROUTE_CHUNK,relative=anchor-world,distance=Math.max(0,relative+ROUTE_CHUNK*.5);
  const lod=distance<80?0:distance<170?1:2,key=id+':'+Number(highQuality)+':'+lod;
  active.add(key);
  if(!routeCache.has(key)){
   const old=verts;verts=[];try{buildRouteChunk(id,lod);routeCache.set(key,new Float32Array(verts))}finally{verts=old}
  }
  appendMesh(routeCache.get(key),relative,relative<rear+ROUTE_OVERHANG?rear:-Infinity);
 }
 // Discard all retired chunks, including stale quality/LOD variants.
 for(const key of routeCache.keys())if(!active.has(key))routeCache.delete(key);
 currentMat=6;
}
function buildRouteChunk(id,lod){
 const anchor=id*ROUTE_CHUNK,spacing=highQuality?6:9,points=new Map(),lodDistance=lod===0?0:lod===1?120:240;
 for(let side of [-1,1])for(let x=9.6;x<115;x+=spacing*1.6)for(let j=0;j<ROUTE_CHUNK/spacing;j++){
  const z=anchor+j*spacing,x2=x+spacing*1.6,z2=z+spacing,x1=side===1?x:-x2,xx=side===1?x2:-x;
  terrainQuad(smoothGridPoint(points,x1,z,anchor,terrainHeight,'ground'),smoothGridPoint(points,xx,z,anchor,terrainHeight,'ground'),smoothGridPoint(points,xx,z2,anchor,terrainHeight,'ground'),smoothGridPoint(points,x1,z2,anchor,terrainHeight,'ground'));
 }
 for(let side of [-1,1]){
  const f=noiseHash(id,side),x=side*(13+noiseHash(id,side*7)*22),y=terrainHeight(x,anchor);
  if(f>.18)conifer(x,y,0,5+noiseHash(id,side*11)*11,id*2+side,lodDistance);else rock(x,y,0,1.7,1.15,1.8,alpine.rock);
  const x2=side*(30+noiseHash(id,side*27)*27),y2=terrainHeight(x2,anchor+5);
  if(f>.32)conifer(x2,y2,5,7+noiseHash(id,side*37)*12,id*3+side,lodDistance);
  if(f>.48){let rx=side*(11+noiseHash(id,side*16)*5);rock(rx,terrainHeight(rx,anchor+8),8,.7+f*.7,.42+f*.65,.8+f*.9,alpine.rock)}
  currentMat=1;const grassCount=highQuality?13:7;
  for(let k=0;k<grassCount;k++){let gx=side*(10.0+noiseHash(id*9+k,side*13)*5.5),gz=k*ROUTE_CHUNK/grassCount,gy=terrainHeight(gx,gz+anchor),gh=.18+noiseHash(id,k)*.38;tri([gx-.10,gy,gz],[gx,gy+gh,gz+.12],[gx+.10,gy,gz],shade(alpine.grass,.88+noiseHash(k,id)*.28));tri([gx,gy,gz-.08],[gx+.08,gy+gh*.9,gz],[gx,gy,gz+.08],alpine.dry)}
 }
 currentMat=6;
}
function buildRoad(rear){
 // Dry asphalt, worn pavement markings and subtle repairs without a mirror surface.
 currentMat=6;rect(-9.65,9.65,rear,ROUTE_FAR,0,alpine.shoulder);currentMat=0;rect(-8.1,8.1,rear,ROUTE_FAR,.006,alpine.asphalt);
 // Sparse irregular resurfacing patches and narrow sealed cracks, anchored to the route.
 const patchStep=44,patchFirst=Math.floor((world+rear-25)/patchStep),patchLast=Math.floor((world+ROUTE_FAR)/patchStep);
 for(let idx=patchFirst;idx<=patchLast;idx++){
  const z=idx*patchStep-world,x=lanes[Math.floor(noiseHash(idx,15)*4)]+(noiseHash(idx,6)-.5)*.8,w=.6+noiseHash(idx,4)*1.1,l=3+noiseHash(idx,5)*11;
  if(z+l+10<rear)continue;const col=shade(alpine.asphalt,.95+noiseHash(idx,8)*.075),y=.009;
  const outline=[[-w*.77,0],[w*.73,.15],[w,l*.18],[w*.87,l*.94],[w*.45,l],[-w*.87,l*.96],[-w,l*.62]];
  for(let j=0;j<outline.length;j++){let a=outline[j],b=outline[(j+1)%outline.length];tri([x,y,z+l*.5],[x+a[0],y,z+a[1]],[x+b[0],y,z+b[1]],col,[0,1,0])}
  if(noiseHash(idx,34)>.18){let cx=x+(noiseHash(idx,21)-.5)*2,cz=z+l+5;for(let j=0;j<5;j++){let nx=cx+(noiseHash(idx,j+31)-.5)*.23,nz=cz+.45+noiseHash(idx,j+45)*.55;const tw=.012+noiseHash(idx,j+9)*.009;quad([cx-tw,.012,cz],[cx+tw,.012,cz],[nx+tw,.012,nz],[nx-tw,.012,nz],shade(alpine.asphalt,.77+noiseHash(idx,j+55)*.12),[0,1,0]);cx=nx;cz=nz}}
 }
 currentMat=6;rect(-7.94,-7.80,rear,ROUTE_FAR,.014,C.paint);rect(7.80,7.94,rear,ROUTE_FAR,.014,C.paint);
 const markFirst=Math.floor((world+rear)/12),markLast=Math.floor((world+ROUTE_FAR)/12);
 for(let id=markFirst;id<=markLast;id++)for(let x of [-3.6,0,3.6]){let z=id*12-world,a=Math.max(rear,z),b=Math.min(ROUTE_FAR,z+5.4);if(b>a)rect(x-.065,x+.065,a,b,.015,shade(C.paint,.90+noiseHash(id,x)*.10))}
 // Only the visible guardrail and posts remain in the frame.
 const railEnd=282,railLength=railEnd-rear,railCenter=(railEnd+rear)*.5;
 for(let side of [-1,1]){
  box(side*9.24,.49,railCenter,.13,.28,railLength,C.rail);box(side*9.24,.25,railCenter,.12,.08,railLength,C.rail);
  for(let i=Math.ceil((world+rear)/8);i*8-world<280;i++){
   let z=i*8-world;box(side*9.24,0,z,.13,.61,.15,C.rail);
   if(i%3===0){box(side*9.58,0,z,.13,1.08,.16,C.paint);box(side*9.58,.79,z-.09,.14,.18,.035,C.black)}
  }
 }
}
function contactPatch(v){let {width,length}=dims(v),cx=v.x,cz=v.z;currentMat=7;let n=12,cr=rgb('343330');for(let i=0;i<n;i++){let a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;tri([cx,.020,cz],[cx+Math.cos(a)*width*.48,.020,cz+Math.sin(a)*length*.46],[cx+Math.cos(b)*width*.48,.020,cz+Math.sin(b)*length*.46],cr,[0,1,0])}currentMat=6}
let renderScale=1,avgFrame=.016,lastScaleCheck=0,lastDraw=0;
function resize(){
 let dpr=Math.min(devicePixelRatio||1,highQuality?2.45:1.9)*renderScale;
 let maxPixels=highQuality?3100000:1800000;
 const area=Math.max(1,canvas.clientWidth*canvas.clientHeight);
 dpr=Math.min(dpr,Math.sqrt(maxPixels/area));
 const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
}
function renderShowroom(ratio){
 verts=[];currentMat=0;rect(-35,35,-40,40,0,rgb('4c5462'));
 currentMat=6;let platformR=3.35;for(let i=0;i<64;i++){let a=i*2*Math.PI/64,b=(i+1)*2*Math.PI/64;tri([0,.027,0],[Math.cos(a)*platformR,.027,Math.sin(a)*platformR],[Math.cos(b)*platformR,.027,Math.sin(b)*platformR],rgb('2a303a'),[0,1,0]);quad([Math.cos(a)*platformR,.012,Math.sin(a)*platformR],[Math.cos(b)*platformR,.012,Math.sin(b)*platformR],[Math.cos(b)*platformR,.035,Math.sin(b)*platformR],[Math.cos(a)*platformR,.035,Math.sin(a)*platformR],C.neon)}
 currentMat=6;box(-4.25,.04,1.1,.12,4.7,1.2,C.black);box(-4.20,.44,1.1,.10,3.8,.075,C.light);box(4.25,.04,1.1,.12,4.7,1.2,C.black);box(4.20,.44,1.1,.10,3.8,.075,C.light);
 const preview={...getLook(true),x:0,z:0,type:'player',braking:false};
 contactPatch(preview);const start=verts.length/10;
 vehicle(preview,true);
 // Slowly rotate the actual mesh on the showroom platform, including its normals.
 let a=.36+Math.max(0,performance.now()-garageOpenedAt)*.00038,cs=Math.cos(a),sn=Math.sin(a);
 for(let i=start*10;i<verts.length;i+=10){let x=verts[i],z=verts[i+2],nx=verts[i+6],nz=verts[i+8];verts[i]=x*cs+z*sn;verts[i+2]=z*cs-x*sn;verts[i+1]+=.04;verts[i+6]=nx*cs+nz*sn;verts[i+8]=nz*cs-nx*sn}
 renderPipeline(new Float32Array(verts),start,ratio,0,ratio<.85?3.35:3.05,ratio<.85?-10.6:-8.5,.65,true,[]);
}
function render(){
 resize();let ratio=canvas.width/canvas.height;if(garageActive){renderShowroom(ratio);return}
 const camZ=ratio<.85?-9.7:-7.9,camY=ratio<.85?3.0:2.8,rear=camZ-2.5;
 verts=[];terrain(rear);const objectStart=verts.length/10;
 for(let v of cars)if(v.z+dims(v).length*.5>=rear){contactPatch(v);vehicle(v)}
 contactPatch(player);vehicle(player,true);drawParticles();
 let shake=mode==='wreck'?Math.sin(wreckTime*53)*Math.max(0,.17-wreckTime*.14):0;
 let rayCars=cars.filter(v=>v.z>-8&&v.z<35).sort((a,b)=>Math.hypot(a.x-player.x,a.z)-Math.hypot(b.x-player.x,b.z)).slice(0,4);
 renderPipeline(new Float32Array(verts),objectStart,ratio,camX+shake,camY+shake*.45,camZ,.098,false,rayCars)
}
function tick(now){let real=Math.max(.001,(now-last)/1000),dt=Math.min(.05,real);last=now;avgFrame=avgFrame*.96+Math.min(.1,real)*.04;if(!highQuality&&now-lastScaleCheck>2400){lastScaleCheck=now;if(avgFrame>.048)renderScale=Math.max(.74,renderScale-.08);else if(avgFrame<.029)renderScale=Math.min(1,renderScale+.05)}if(highQuality)renderScale=1;if(mode==='running')step(dt);else if(mode==='wreck')stepWreck(dt);if(mode==='running'||mode==='wreck'||garageActive||now-lastDraw>90){render();lastDraw=now}requestAnimationFrame(tick)}
$('start').onclick=start;$('pause').onclick=pause;$('quality').onclick=qualityChange;$('quality').textContent=highQuality?'ULTRA':'MOBIL';$('quality').setAttribute('aria-pressed',String(highQuality));window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(e.defaultPrevented)return;if(['arrowleft','arrowright',' ','a','d','escape','p'].includes(k))e.preventDefault();if(e.repeat)return;if(k==='arrowleft'||k==='a')steer(-1);if(k==='arrowright'||k==='d')steer(1);if(k==='escape'||k==='p'||k===' '){if(document.querySelector('#garage:not(.hidden)'))return;if(mode==='menu'||mode==='crash')start();else pause()}});
window.addEventListener('blur',()=>{if(mode==='running')pause()});window.addEventListener('pagehide',()=>persistBest(true));
for(let [id,d] of [['left',-1],['right',1]]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();steer(d)})}
let touchX=null;canvas.addEventListener('pointerdown',e=>{touchX=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointerup',e=>{if(touchX!==null&&Math.abs(e.clientX-touchX)>25)steer(Math.sign(e.clientX-touchX));touchX=null});reset();requestAnimationFrame(tick);
