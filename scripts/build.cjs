'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist'),read=f=>fs.readFileSync(path.join(dist,f),'utf8');
const html=read('index.html'),scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(scripts,['init.js','graphics.js','models.js','trees.js','game.js','garage-ui.js'],'Script-Reihenfolge');
for(const f of [...scripts,...[...html.matchAll(/<link[^>]+href="([^"]+)"/g)].map(m=>m[1])])assert(fs.existsSync(path.join(dist,f)),'Asset fehlt: '+f);
for(const f of scripts){let r=spawnSync(process.execPath,['--check',path.join(dist,f)],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout)}
let ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size,'Doppelte HTML-ID');assert(!ids.includes('gas')&&!ids.includes('brake'),'Geschwindigkeits-Pedale noch vorhanden');assert(!ids.includes('skin-open'),'Separater Skins-Button noch vorhanden');
const elements=new Map(),storage=new Map(),events=new Map(),constants=new Map();let seq=1,drawCalls=0,shadowPasses=[];
const gl=new Proxy({}, {get(t,k){if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;if(k==='checkFramebufferStatus')return ()=>gl.FRAMEBUFFER_COMPLETE;if(k.startsWith('create'))return ()=>({id:seq++});if(k==='getUniformLocation')return (_,n)=>n;if(k==='uniform1f')return (n,v)=>{if(n==='uShadowPass')shadowPasses.push(v)};if(k==='bufferData')return (_,arr)=>{if(arr.some(x=>!Number.isFinite(x)))throw Error('Ungültiger Mesh-Vertex')};if(k==='drawArrays')return (_,start,count)=>{assert(count>0);drawCalls++};if(k.toUpperCase()===k){if(!constants.has(k))constants.set(k,seq++);return constants.get(k)}return ()=>0;}});
function element(id){assert(ids.includes(id),'Unbekannte HTML-ID: '+id);if(!elements.has(id)){let classes=new Set(id==='garage'||id==='results'||id==='err'?['hidden']:[]);elements.set(id,{style:{},classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},contains(x){return classes.has(x)},toggle(x,v){if(v)classes.add(x);else classes.delete(x)}},addEventListener(){},setAttribute(){},getContext(){return gl},querySelectorAll(){return[]},focus(){},clientWidth:412,clientHeight:800})}return elements.get(id)}
const document={body:{classList:{add(){},remove(){}}},querySelectorAll(){return[]},getElementById:element,querySelector(q){return q==='#garage:not(.hidden)'&&!element('garage').classList.contains('hidden')?element('garage'):null},addEventListener(n,f){if(!events.has(n))events.set(n,[]);events.get(n).push(f)},dispatchEvent(e){for(let f of events.get(e.type)||[])f(e)}};
const win={addEventListener(){}};const ctx={document,window:win,Event:class{constructor(type){this.type=type}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},performance:{now:()=>0},requestAnimationFrame(){},matchMedia:()=>({matches:true}),devicePixelRatio:1,console,assert};vm.createContext(ctx);
for(const file of scripts)vm.runInContext(read(file),ctx,{filename:file});
vm.runInContext(`
 render();
 // Streaming: no fully off-camera chunk remains, repeated frames reuse cache,
 // and a long forward jump discards all previously loaded sections.
 const originalWorld=world;let previousKeys=[...routeCache.keys()],previousMeshes=new Map(routeCache);
 assert(previousKeys.length>0&&previousKeys.length<=24);
 render();assert([...routeCache].every(([key,mesh])=>previousMeshes.get(key)===mesh));
 world=1250;verts=[];terrain(-12.2);
 assert(routeCache.size<=24);assert([...routeCache.keys()].every(key=>Number(key.split(':')[0])*ROUTE_CHUNK+ROUTE_CHUNK+ROUTE_OVERHANG>=world-12.2));
 assert([...routeCache.keys()].every(key=>!previousMeshes.has(key)));
 assert(verts.every(Number.isFinite));
 // Rear-culling skips triangles entirely behind the cutoff, retains crossing triangles.
 let testTriangle=new Float32Array(60);for(let i=0;i<30;i+=10)testTriangle[i+2]=-20;for(let i=30;i<60;i+=10)testTriangle[i+2]=-10;
 verts=[];appendMesh(testTriangle,0,-12.2);assert.equal(verts.length,30);
 world=originalWorld;
 assert.equal(window.rushGarage.getState().categories.car.length,5);assert.equal(window.rushGarage.getState().categories.color.length,9);assert.equal(window.rushGarage.getState().categories.sticker.length,7);
 assert.deepEqual(window.rushGarage.getState().categories.car.map(c=>c.id),['sport','p1','huracan','laferrari','gt911']);assert.equal(getLook().skinId,'sport|factory|none');
 assert.equal(window.rushGarage.getState().categories.car.filter(s=>s.owned).length,1);
 assert.equal(window.rushGarage.select('color','gold'),false);
 start();steer(1);const initial=speed;
 cars=[];spawnTimer=999;for(let i=0;i<20;i++)step(.016);assert(player.x>lanes[1]);
 clock=90;dist=1000;passed=10;for(let i=0;i<60;i++){cars=[];step(.016)};assert(speed>initial+10);assert(stage()>=6);assert(missionDone.every(Boolean));assert(coins>=225);
 assert.equal(window.rushGarage.open(),true);assert.equal(mode,'paused');assert.equal(window.rushGarage.select('color','glacier'),true);assert.equal(window.rushGarage.select('car','gt911'),true);assert.equal(window.rushGarage.select('sticker','twin'),true);assert.equal(player.model,'gt911');assert.equal(player.sticker,'twin');assert.equal(localStorage.getItem('autobahnRushSkin'),'glacier');assert.equal(window.rushGarage.preview('car','laferrari'),true);assert.equal(window.rushGarage.getState().previewed.car,'laferrari');assert.equal(player.model,'gt911');render();window.rushGarage.close();assert(Number(localStorage.getItem('autobahnRushBest'))>=1000);
 start();cars=[makeCar(targetLane,2)];cars[0].x=player.x;crash(cars[0]);for(let i=0;i<80;i++){if(mode==='wreck')stepWreck(.016)};assert.equal(mode,'crash');assert(player.dent>0.4);render();
 start();assert.equal(player.model,'gt911');assert.equal(player.sticker,'twin');assert(!player.dent);
 for(let m of ['sedan','hatchback','suv','wagon','coupe','van','truck','sport','gt911','huracan','p1','laferrari']){assert(VEHICLE_DIMS[m].width>1&&VEHICLE_DIMS[m].length>2);verts=[];vehicle({x:0,z:30,model:m,type:m==='truck'?'truck':'normal',col:C.player,accent:C.chrome,skinId:m},m==='sport');assert(verts.length>500,'Mesh fehlt '+m);assert(verts.every(Number.isFinite),'Ungültiges Mesh '+m)}
 verts=[];conifer(15,0,20,10,42);let closeTree=verts.length;assert(closeTree>4000,'Naher Baum zu einfach');assert(verts.every(Number.isFinite));verts=[];conifer(20,0,240,10,42);assert(verts.length<closeTree,'Baum-LOD fehlt');qualityChange();render();assert(highQuality);pause();start();assert.equal(mode,'running');
`,ctx);
assert(drawCalls>=6,'Rendering fehlt');for(let i=0;i<shadowPasses.length;i+=3){assert.equal(shadowPasses[i],1);assert.equal(shadowPasses[i+1],0);assert.equal(shadowPasses[i+2],0)}
