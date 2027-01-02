'use strict';
let verts=[];function rgb(h){let n=parseInt(h.replace('#',''),16);return [(n>>16)/255,(n>>8&255)/255,(n&255)/255]}const shade=(c,k)=>c.map(x=>Math.min(1,x*k));const C=Object.fromEntries(Object.entries({road:'363c43',grass:'67804d',darkgrass:'556b42',shoulder:'73777a',white:'d6d8d0',rail:'a5aeb0',glass:'253b49',window:'406270',tire:'151b20',chrome:'a2adb2',black:'151f27',red:'f72d38',brightred:'ff6253',amber:'ffbf29',shadow:'252c30',player:'d4f747',tree:'355b43',trunk:'6d5641',neon:'31d8ec',light:'ffd59a',paint:'e8e7d4',wet:'4e555e'}).map(([k,v])=>[k,rgb(v)]));
let currentMat=6,carTransform=null;
const clampColor=c=>c.map(x=>Math.max(0,Math.min(1,x)));
function material(c){if(c===C.red||c===C.brightred||c===C.amber||c===C.neon||c===C.light)return 5;if(c===C.glass||c===C.window)return 3;if(c===C.tire||c===C.black)return 4;if(c===C.chrome||c===C.rail)return 8;return currentMat}
function transform(p){if(!carTransform)return p;let t=carTransform,dx=p[0]-t.x,dz=p[2]-t.z,dy=p[1];if(t.dent){let hit=Math.max(0,1-Math.abs(dz-t.hitZ)/2.5)*Math.max(0,1-Math.abs(dx-t.hitX)/2.0);dz-=Math.sign(t.hitZ||1)*hit*t.dent;dy-=hit*t.dent*.24;}let c=Math.cos(t.yaw||0),si=Math.sin(t.yaw||0),r=t.roll||0;return[t.x+dx*c+dz*si,Math.max(-.04,dy*Math.cos(r)+dx*Math.sin(r)+(t.lift||0)),t.z+dz*c-dx*si]}
function surfaceNormal(u,v) {
 const n = [u[2]*v[1]-u[1]*v[2],u[0]*v[2]-u[2]*v[0],u[1]*v[0]-u[0]*v[1]];
 const length = Math.hypot(...n)||1;
 return n.map(value=>value/length);
}
function delta(a,b) { return b.map((value,i)=>value-a[i]); }
function tri(a,b,c,col,normal=null) {
 const points = [transform(a),transform(b),transform(c)];
 const smooth = normal && Array.isArray(normal[0]) && !carTransform;
 const face = (normal && !smooth && !carTransform) ? normal : surfaceNormal(delta(points[0],points[1]),delta(points[0],points[2]));
 const color = clampColor(col), mat = material(col);
 for (let i=0;i<points.length;i++) verts.push(...points[i],...color,...(smooth ? normal[i] : face),mat);
}
function quad(a,b,c,d,col,normal=null){tri(a,b,c,col,normal);tri(a,c,d,col,normal)}
function rect(x1,x2,z1,z2,y,col){quad([x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2],col,[0,1,0])}
function box(x,y,z,w,h,l,col){let a=x-w/2,b=x+w/2,d=z-l/2,e=z+l/2,t=y+h;quad([a,y,d],[b,y,d],[b,t,d],[a,t,d],col);quad([b,y,e],[a,y,e],[a,t,e],[b,t,e],col);quad([a,y,e],[a,y,d],[a,t,d],[a,t,e],col);quad([b,y,d],[b,y,e],[b,t,e],[b,t,d],col);quad([a,t,d],[b,t,d],[b,t,e],[a,t,e],col);quad([a,y,e],[b,y,e],[b,y,d],[a,y,d],col)}

const VEHICLE_DIMS = {
 sport: {width: 2.12, length: 4.86},
 gt911: {width: 1.94, length: 4.52},
 huracan: {width: 2.03, length: 4.78},
 p1: {width: 1.99, length: 4.59},
 laferrari: {width: 1.99, length: 4.70},
 sedan: {width: 1.84, length: 4.72},
 hatchback: {width: 1.76, length: 4.08},
 suv: {width: 2.02, length: 4.78},
 wagon: {width: 1.87, length: 4.86},
 coupe: {width: 1.91, length: 4.52},
 van: {width: 2.05, length: 5.34},
 truck: {width: 2.52, length: 10.36}
};

// Longitudinal positions are fractions of body length, with the rear at the negative end.
const vehicleProfiles = {
 sedan:     {belt:.98,sill:.32,radius:.33,tire:.23,axle:.30,cabin:[-.34,-.16,.11,.31],height:.61,roof:.70,tail:'split'},
 hatchback: {belt:1.00,sill:.32,radius:.32,tire:.22,axle:.31,cabin:[-.48,-.39,.13,.31],height:.66,roof:.73,tail:'pillar'},
 suv:       {belt:1.18,sill:.42,radius:.41,tire:.30,axle:.30,cabin:[-.48,-.41,.17,.34],height:.75,roof:.77,tail:'split'},
 wagon:     {belt:1.00,sill:.33,radius:.34,tire:.24,axle:.31,cabin:[-.48,-.37,.11,.31],height:.64,roof:.74,tail:'pillar'},
 coupe:     {belt:.88,sill:.30,radius:.33,tire:.25,axle:.29,cabin:[-.40,-.15,.02,.22],height:.49,roof:.65,tail:'blade'},
 van:       {belt:1.16,sill:.39,radius:.36,tire:.26,axle:.31,cabin:[-.495,-.46,.29,.43],height:1.03,roof:.87,tail:'pillar'}
};

const trim = {
 panel: rgb('35424a'), rim: rgb('657a87'), alloy: rgb('c5d3d8'), lens: rgb('4b1620'),
 glassLight: rgb('33545f'), reflect: rgb('638794'), darkRubber: rgb('0c1116'), innerWheel: rgb('283036')
};

const shellOutline = [[-.5,.82],[-.475,.93],[-.418,.99],[-.31,1],[-.09,.94],[.09,.94],[.30,.98],[.40,.95],[.471,.87],[.5,.77]];
const uprightOutline = [[-.5,.91],[-.475,.98],[-.40,1],[-.30,1],[.09,.99],[.30,1],[.421,.98],[.476,.93],[.5,.82]];

function sampleOutline(outline, z) {
 const next = outline.findIndex(point => point[0] >= z);
 if (next < 1) return outline[next === 0 ? 0 : outline.length - 1][1];
 const [z0,w0] = outline[next-1], [z1,w1] = outline[next];
 return w0 + (w1-w0)*(z-z0)/(z1-z0);
}

function sidePanel(side, a, b, c, d, col) {
 if (side > 0) quad(a,b,c,d,col);
 else quad(d,c,b,a,col);
}

function endPanel(z, points, col, front = false) {
 const corners = points.map(([x,y]) => [x,y,z]);
 if (front) corners.reverse();
 quad(...corners,col);
}

function endBand(z, x0, x1, y0, y1, col, front = false) {
 endPanel(z,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],col,front);
}

function bodyShell(profile, dimensions, col, model) {
 const {width,length} = dimensions;
 const {belt,sill,radius,axle} = profile;
 const isUpright = model === 'van' || model === 'suv' || model === 'wagon' || model === 'hatchback';
 const outline = isUpright ? uprightOutline : shellOutline;
 const arch = radius+.056;
 const archHalf = Math.sqrt(arch**2-(sill-radius)**2);
 const stations = new Set(outline.map(([z]) => z*length));
 const axlePositions = [-axle*length,axle*length];
 const archSteps = highQuality ? 8 : 5;
 for (const center of axlePositions) {
  for (let i=0;i<=archSteps;i++) stations.add(center+archHalf*(i*2/archSteps-1));
  stations.add(center);
 }

 const shoulderColor = shade(col,1.08), rockerColor = shade(col,.67);
 const rings = [...stations].sort((a,b)=>a-b).map(z => {
  const pos = z/length;
  const half = width*.5*sampleOutline(outline,pos);
  const x = Math.min(...axlePositions.map(center=>Math.abs(center-z)));
  const opening = x<archHalf ? radius+Math.sqrt(Math.max(0,arch**2-x**2)) : sill;
  const drop = Math.max(0,(Math.abs(pos)-.33)/.17);
  const upper = belt-drop*(pos>0 ? .13 : .055);
  return {z,half,opening,upper,crown:upper+.035};
 });

 for (let i=1;i<rings.length;i++) {
  const a = rings[i-1], b = rings[i];
  for (const side of [-1,1]) {
   const lower = r => [side*(r.half-.045),r.opening,r.z];
   const edge = r => [side*r.half,Math.max(r.upper-.105,r.opening+.013),r.z];
   const shoulder = r => [side*(r.half-.027),r.upper,r.z];
   const deck = r => [side*(r.half-.095),r.crown,r.z];
   sidePanel(side,lower(a),lower(b),edge(b),edge(a),col);
   sidePanel(side,edge(a),edge(b),shoulder(b),shoulder(a),shoulderColor);
   sidePanel(side,shoulder(a),shoulder(b),deck(b),deck(a),col);
   if (a.opening>sill+.001 || b.opening>sill+.001) {
    const inset = r => [side*(r.half-.13),r.opening-.014,r.z];
    sidePanel(-side,lower(a),lower(b),inset(b),inset(a),trim.darkRubber);
   } else if (Math.abs((a.z+b.z)*.5)<length*.21) {
    const fascia = r => [side*(r.half-.019),sill+.087,r.z];
    sidePanel(side,lower(a),lower(b),fascia(b),fascia(a),rockerColor);
   }
  }
  const top = (r,x) => [x,r.crown,r.z];
  quad(top(a,-a.half+.095),top(a,a.half-.095),top(b,b.half-.095),top(b,-b.half+.095),col);

 }

 for (const [r,front] of [[rings[0],false],[rings[rings.length-1],true]]) {
  endPanel(r.z,[[-r.half+.05,sill],[r.half-.05,sill],[r.half,r.upper-.08],[-r.half,r.upper-.08]],col,front);
  endPanel(r.z,[[-r.half,r.upper-.08],[r.half,r.upper-.08],[r.half-.095,r.crown],[-r.half+.095,r.crown]],shoulderColor,front);
 }
}

function tireMesh(side, z, center, radius, width, sport = false, spokes = sport ? 5 : 6) {
 const count = highQuality ? (sport ? 20 : 14) : (sport ? 12 : 9);
 const outer = side*(center+width/2), inner = side*(center-width/2);
 const wheelPoint = (x,r,a) => [x,radius+Math.cos(a)*r,z+Math.sin(a)*r];
 for (let i=0;i<count;i++) {
  const a = 2*Math.PI*i/count, b = 2*Math.PI*(i+1)/count;
  const tread = side*(center+width*.38), near = side*(center-width*.38);
  sidePanel(side,wheelPoint(near,radius,a),wheelPoint(tread,radius,a),wheelPoint(tread,radius,b),wheelPoint(near,radius,b),C.tire);
  sidePanel(side,wheelPoint(tread,radius,a),wheelPoint(outer,radius*.92,a),wheelPoint(outer,radius*.92,b),wheelPoint(tread,radius,b),C.tire);
  sidePanel(side,wheelPoint(inner,radius*.91,a),wheelPoint(near,radius,a),wheelPoint(near,radius,b),wheelPoint(inner,radius*.91,b),C.tire);
  sidePanel(side,wheelPoint(outer,radius*.92,a),wheelPoint(outer,radius*.70,a),wheelPoint(outer,radius*.70,b),wheelPoint(outer,radius*.92,b),trim.darkRubber);
  const face = outer+side*.006;
  const hub = [face,radius,z];
  const spoke = Math.floor(i*spokes/count)!==Math.floor((i+1)*spokes/count);
  const a1 = wheelPoint(face,radius*.69,a), b1 = wheelPoint(face,radius*.69,b);
  if (side > 0) tri(hub,b1,a1,spoke ? trim.alloy : trim.innerWheel);
  else tri(hub,a1,b1,spoke ? trim.alloy : trim.innerWheel);
  sidePanel(side,wheelPoint(face,radius*.70,a),wheelPoint(face,radius*.62,a),wheelPoint(face,radius*.62,b),wheelPoint(face,radius*.70,b),trim.rim);
 }
 box(outer+side*.020,radius-.043,z,.024,.086,.092,sport ? trim.alloy : trim.rim);
}

function greenhouse(profile, dimensions, col, model) {
 const {width,length} = dimensions;
 const {belt,height,roof,cabin} = profile;
 const [rear,rearRoof,frontRoof,front] = cabin.map(z=>z*length);
 const low = belt+.012, high = belt+height;
 const lowerWidth = width*.425, upperWidth = width*.5*roof;
 const darkPaint = shade(col,.78);
 const cross = (z,y,w) => ({z,y,w});
 const ends = [
  cross(rear,low,lowerWidth*.97),
  cross(rearRoof,high-.014,upperWidth),
  cross(rearRoof+.12,high,upperWidth*.96),
  cross(frontRoof-.12,high,upperWidth*.96),
  cross(frontRoof,high-.012,upperWidth),
  cross(front,low,lowerWidth)
 ];
 const at = (section,frac) => [section.w*frac,section.y+.048*(1-frac*frac),section.z];
 const lerp = (a,b,t) => a.map((n,i)=>n+(b[i]-n)*t);
 const roofWidths = [-1,-.77,0,.77,1];
 for (let i=1;i<ends.length;i++) {
  const a = ends[i-1], b = ends[i];
  const glass = i===1 || i===ends.length-1;
  for (let j=1;j<roofWidths.length;j++) {
   const x0 = roofWidths[j-1], x1 = roofWidths[j];
   quad(at(a,x0),at(a,x1),at(b,x1),at(b,x0),glass && (j===2 || j===3) ? C.glass : col);
  }

  if (glass) {
   const band = i===1 ? .13 : .84;
   const bandPoint = (x,t) => lerp(at(a,x),at(b,x),t).map((value,k)=>k===1 ? value+.004 : value);
   quad(bandPoint(-.73,band),bandPoint(.73,band),bandPoint(.73,band+.022),bandPoint(-.73,band+.022),trim.glassLight);

  }
 }

 for (const side of [-1,1]) {
  const upper = ends.slice(1,-1).map(r=>at(r,side));
  const lower = z => [side*lowerWidth,low,z];
  const rearEnd = at(ends[0],side), frontEnd = at(ends[ends.length-1],side);
  const [a,b,c,d] = upper;
  const windowFills = model === 'van' ? [darkPaint,darkPaint,C.glass] : [C.glass,C.glass,C.glass];
  tri(rearEnd,...(side>0 ? [lower(a[2]),a] : [a,lower(a[2])]),darkPaint);
  tri(lower(d[2]),...(side>0 ? [frontEnd,d] : [d,frontEnd]),darkPaint);
  const midpoint = lerp(b,c,model === 'wagon' ? .61 : .50);
  const pillars = [a,b,midpoint,c,d];
  for (let i=1;i<pillars.length;i++) {
   const topA = pillars[i-1], topB = pillars[i];
   const baseA = lower(topA[2]), baseB = lower(topB[2]);
   sidePanel(side,baseA,baseB,topB,topA,darkPaint);
   if (i===1 || i===pillars.length-1) continue;
   const baseL = lerp(baseA,baseB,.08), baseR = lerp(baseA,baseB,.93);
   const upperL = lerp(topA,topB,.09), upperR = lerp(topA,topB,.92);
   const glassPoint = (lo,hi,t) => lerp(lo,hi,t).map((value,k)=>k===0 ? value+side*.006 : value);
   sidePanel(side,glassPoint(baseL,upperL,.11),glassPoint(baseR,upperR,.11),
    glassPoint(baseR,upperR,.89),glassPoint(baseL,upperL,.89),windowFills[i-1]);
  }

  const mirrorZ = front-.13;
  box(side*(lowerWidth+.07),low+.048,mirrorZ,.18,.083,.177,C.black);
  box(side*(lowerWidth+.104),low+.095,mirrorZ+.008,.19,.08,.173,col);
  box(side*(lowerWidth+.108),low+.108,mirrorZ-.083,.147,.05,.016,trim.reflect);
 }
}

function exhaust(x,y,z,radius,length=.15) {
 const count = highQuality ? 10 : 7;
 const point = (angle,r,depth) => [x+Math.cos(angle)*r,y+Math.sin(angle)*r,z+depth];
 for (let i=0;i<count;i++) {
  const a = i*2*Math.PI/count, b = (i+1)*2*Math.PI/count;
  const outerA = point(a,radius,0), outerB = point(b,radius,0);
  const innerA = point(a,radius*.73,0), innerB = point(b,radius*.73,0);
  quad(outerA,outerB,innerB,innerA,C.chrome);
  quad(outerB,outerA,point(a,radius,length),point(b,radius,length),C.chrome);
  quad(innerA,innerB,point(b,radius*.73,.035),point(a,radius*.73,.035),C.black);
  tri([x,y,z+.035],point(a,radius*.73,.035),point(b,radius*.73,.035),trim.darkRubber);
 }
}

function licensePlate(z,y) {
 endBand(z,-.215,.215,y,y+.126,C.black);
 endBand(z-.006,-.199,.199,y+.009,y+.117,C.white);
 endBand(z-.009,-.195,-.160,y+.016,y+.110,rgb('264a9b'));
 for (const x of [-.123,-.079,-.033,.035,.080,.125]) {
  endBand(z-.009,x,x+.019,y+.047,y+.083,C.black);
 }
}

function carFascia(profile, dimensions, accent, model, braking, signal) {
 const {width,length} = dimensions;
 const {belt,sill,tail} = profile;
 const z = -length*.5;
 const half = width*.5;
 const tailY = belt-.215;
 const bumperY = sill+.025;
 const trimZ = z-.012;
 const lampColor = braking ? C.brightred : C.red;
 const y = tailY+.040;
 const lowerDiffuser = half*.69;
 endPanel(trimZ,[[-lowerDiffuser,bumperY],[lowerDiffuser,bumperY],
  [lowerDiffuser+.047,bumperY+.155],[-lowerDiffuser-.047,bumperY+.155]],C.black);
 endBand(trimZ-.009,-lowerDiffuser*.86,lowerDiffuser*.86,bumperY+.076,bumperY+.092,trim.panel);
 licensePlate(trimZ-.016,bumperY+.18);

 if (tail === 'blade') {
  endPanel(trimZ,[[-half*.78,y+.010],[half*.78,y+.010],[half*.81,y+.118],[-half*.81,y+.118]],trim.lens);
  endBand(trimZ-.008,-half*.73,half*.73,y+.030,y+.055,lampColor);
 }

 for (const side of [-1,1]) {
  const a = side*half*.52, b = side*half*.82;
  const lo = Math.min(a,b), hi = Math.max(a,b);
  if (tail !== 'blade') {
   endBand(trimZ,lo,hi,y-.024,y+.115,trim.lens);
   endBand(trimZ-.009,lo+.021,hi-.019,y+.017,y+.082,lampColor);
  } else {
   endPanel(trimZ-.010,[[lo,y+.065],[hi,y+.065],[hi,y+.110],[lo,y+.091]],lampColor);
  }
  if (tail === 'pillar') {
   const towerZ = profile.cabin[0]*length-.015;
   const x = side*width*.365;
   endBand(towerZ,x-.052,x+.052,y+.068,belt+.245,trim.lens);
   endBand(towerZ-.006,x-.030,x+.030,y+.098,belt+.205,lampColor);
  }
  if (signal===side) endBand(trimZ-.016,lo+.008,hi-.008,y+.047,y+.099,C.amber);

  if (model === 'coupe' || side === 1) {
   exhaust(side*half*.57,bumperY+.048,trimZ-.024,.036,.10);
  }
 }

 const frontY = belt-.185;
 const front = length*.5+.013;
 endPanel(front,[[-half*.59,sill+.037],[half*.59,sill+.037],[half*.54,frontY],[-half*.54,frontY]],C.black,true);
 for (const side of [-1,1]) {
  const x = side*half*.60;
  endBand(front+.007,x-.111,x+.111,frontY+.028,frontY+.084,C.light,true);
  box(side*half*.48,sill+.06,front-.078,.19,.04,.18,accent || C.black);
 }

 if (model === 'suv' || model === 'wagon' || model === 'van') {
  const [rearRoof,frontRoof] = profile.cabin.slice(1,3);
  const railsZ = (rearRoof+frontRoof)*length*.5;
  for (const side of [-1,1]) {
   box(side*half*profile.roof*.78,belt+profile.height+.012,railsZ,.047,.061,(frontRoof-rearRoof)*length*.78,trim.panel);
  }
 }
}

function chamferedTruckBox(z,bottom,width,length,height,bevel,col) {
 const ring = (y,inset) => {
  const w = width/2-inset, l = length/2-inset, b = bevel-inset*.43;
  return [[-w+b,y,z-l],[w-b,y,z-l],[w,y,z-l+b],[w,y,z+l-b],
   [w-b,y,z+l],[-w+b,y,z+l],[-w,y,z+l-b],[-w,y,z-l+b]];
 };
 const rings = [ring(bottom,bevel*.46),ring(bottom+bevel,0),
  ring(bottom+height-bevel,0),ring(bottom+height,bevel*.50)];
 for (let i=1;i<rings.length;i++) {
  const lo = rings[i-1], hi = rings[i];
  for (let j=0;j<lo.length;j++) {
   const n = (j+1)%lo.length;
   quad(lo[j],lo[n],hi[n],hi[j],col);
  }
 }
 const top = rings[rings.length-1];
 for (let i=1;i<top.length-1;i++) tri(top[0],top[i],top[i+1],col);
}

function truckMesh(v,col,accent,signal) {
 const {width,length} = VEHICLE_DIMS.truck;
 const z = -length/2;
 const chassis = trim.panel;
 const cab = shade(col,.78);
 box(0,.40,0,2.24,.42,9.85,chassis);
 chamferedTruckBox(-1.29,.91,width,7.77,2.90,.12,col);
 chamferedTruckBox(3.96,.79,2.40,2.39,2.61,.19,cab);
 const doorZ = z-.004;
 const doorColor = shade(col,.75);
 endBand(doorZ,-1.147,1.147,1.017,3.718,doorColor);
 endBand(doorZ-.008,-1.165,1.165,1.028,1.091,C.chrome);
 endBand(doorZ-.008,-1.165,1.165,3.653,3.717,C.chrome);
 endBand(doorZ-.010,-.022,.022,1.032,3.697,chassis);
 const marking = accent || trim.alloy;
 for (const side of [-1,1]) {
  const wheelCenter = width*.5-.19;
  const cabWindowX = side*1.204;
  const y0 = 2.32, y1 = 3.05;
  sidePanel(side,[cabWindowX,y0,3.44],[cabWindowX,y0,4.90],
   [cabWindowX,y1,4.72],[cabWindowX,y1,3.47],C.glass);
  box(side*1.32,2.42,4.68,.22,.31,.16,C.black);
  box(side*width*.501,1.13,-1.29,.012,.07,7.19,marking);
  box(side*width*.506,3.57,-1.29,.012,.034,7.20,trim.alloy);
  const post = side*1.12;
  box(post,1.038,z-.027,.061,2.63,.042,trim.alloy);
  box(side*.48,1.15,z-.049,.037,2.44,.038,C.chrome);
  box(side*.60,1.71,z-.067,.25,.055,.033,C.chrome);
  for (const y of [1.207,2.393,3.516]) box(side*1.027,y,z-.048,.165,.058,.044,C.chrome);
  for (const axle of [-3.88,-2.71,3.89]) {
   box(side*wheelCenter,.86,axle,.38,.07,1.01,C.black);
   tireMesh(side,axle,wheelCenter,.46,.302);
  }
  const lampX = side*.91;
  box(lampX,.708,z-.031,.40,.206,.14,C.black);
  endBand(z-.112,lampX-.157,lampX+.157,.754,.854,v.braking ? C.brightred : C.red);
  if (signal===side) endBand(z-.113,lampX-.12,lampX+.12,.780,.868,C.amber);
 }
 const noseZ = 5.174;
 endBand(noseZ+.004,-.978,.978,2.367,3.026,C.glass,true);
 endBand(noseZ+.010,-.029,.029,2.366,3.028,cab,true);
 endBand(noseZ+.012,-.82,.82,1.05,1.63,C.black,true);
 for (const y of [1.14,1.25,1.36,1.47]) endBand(noseZ+.017,-.75,.75,y,y+.029,C.chrome,true);
 for (const x of [-.97,.97]) endBand(noseZ+.010,x-.115,x+.115,1.09,1.29,C.light,true);
 box(0,.561,z+.024,2.47,.113,.17,C.chrome);
 licensePlate(z-.067,.788);
}

function vehicleModel(v,isPlayer) {
 if (v.type === 'truck') return 'truck';
 if (Object.hasOwn(VEHICLE_DIMS,v.model)) return v.model;
 return isPlayer || v.type === 'player' ? 'sport' : 'sedan';
}

function vehicleRaw(v,model,signal) {
 const {col,accent} = v;
 currentMat = 2;
 if (model === 'truck') {
  truckMesh(v,col,accent,signal);
 } else if (Object.hasOwn(sportsProfiles,model)) {
  sportsMesh(v,model,signal);
 } else {
  const dimensions = VEHICLE_DIMS[model];
  const profile = vehicleProfiles[model];
  bodyShell(profile,dimensions,col,model);
  greenhouse(profile,dimensions,col,model);
  carFascia(profile,dimensions,accent,model,v.braking,signal);
  for (const side of [-1,1]) {
   const center = dimensions.width*.5-profile.tire*.5+.006;
   for (const axle of [-profile.axle,profile.axle]) {
    tireMesh(side,axle*dimensions.length,center,profile.radius,profile.tire);
   }
  }
 }
 currentMat = 6;
}

const vehicleCache = new Map();
const VEHICLE_CACHE_LIMIT = 90;

function vehicle(v,isPlayer=false) {
 const model = vehicleModel(v,isPlayer);
 const signal = v.signal && Math.floor(clock*6)%2===0 ? v.signal : 0;
 const {x,z,dent,hitX,hitZ,yaw,roll,lift} = v;
 const key = JSON.stringify([highQuality,model,v.skinId ?? null,v.col,v.accent ?? null,v.sticker ?? 'none',!!v.braking,signal]);
 let mesh = dent ? null : vehicleCache.get(key);
 if (!mesh) {
  const sceneVertices = verts;
  verts = [];
  if (dent) carTransform = {x:0,z:0,dent,hitX:hitX ?? 0,hitZ:hitZ ?? 0,yaw,roll,lift};
  try {
   vehicleRaw(v,model,signal);
   mesh = new Float32Array(verts);
  } finally {
   verts = sceneVertices;
   carTransform = null;
   currentMat = 6;
  }

  if (!dent) {
   if (vehicleCache.size >= VEHICLE_CACHE_LIMIT) vehicleCache.delete(vehicleCache.keys().next().value);
   vehicleCache.set(key,mesh);
  }
 }
 for (let i=0;i<mesh.length;i+=10) {
  verts.push(mesh[i]+x,mesh[i+1],mesh[i+2]+z,mesh[i+3],mesh[i+4],mesh[i+5],
   mesh[i+6],mesh[i+7],mesh[i+8],mesh[i+9]);
 }
}

// Width and deck height at the shared body stations, with cabin endpoints specified separately.
// Negative longitudinal positions are aft of the cabin.
const sportsStations = [-.50,-.45,-.32,-.17,.03,.20,.34,.45,.50];
const sportsProfiles = {
 sport: {
  widths:[.88,.97,1,.95,.94,.96,.99,.96,.91], deck:[.91,.97,.99,.99,1.02,1.07,1.04,.98,.92],
  cabin:[-.43,-.17,-.015,.19], roof:1.48, glassWidth:.79, roofWidth:.64, crown:.063,
  sill:.30,radius:.38,tire:.32,axles:[-.30,.32],pipes:[-.69,-.55,.55,.69],face:'triple',noseSweep:.040,shoulder:.012
 },
 gt911: {
  widths:[.80,.96,1,.94,.87,.91,.98,.89,.72], deck:[.82,.94,1.00,.96,.91,.91,.96,.86,.72],
  cabin:[-.47,-.22,.065,.26], roof:1.39, glassWidth:.85, roofWidth:.64, crown:.135,
  sill:.26,radius:.355,tire:.31,axles:[-.27,.27],pipes:[-.23,.23],face:'arc',noseSweep:.164,shoulder:.080
 },
 huracan: {
  widths:[.88,.99,1,.90,.83,.93,1,.98,.86], deck:[.97,1.01,1.00,.92,.86,.79,.74,.693,.655],
  cabin:[-.48,-.30,-.025,.32], roof:1.20, glassWidth:.78, roofWidth:.55, crown:.033,
  sill:.25,radius:.35,tire:.32,axles:[-.32,.29],pipes:[-.23,.23],face:'fork',noseSweep:.098,shoulder:.027
 },
 p1: {
  widths:[.72,.92,1,.95,.86,.91,.97,.85,.67], deck:[.81,.94,.985,.94,.88,.84,.83,.74,.645],
  cabin:[-.465,-.315,.025,.27], roof:1.24, glassWidth:.83, roofWidth:.61, crown:.101,
  sill:.25,radius:.352,tire:.31,axles:[-.30,.28],pipes:[0],face:'sweep',channel:.22,noseSweep:.192,shoulder:.077
 },
 laferrari: {
  widths:[.77,.94,1,.89,.84,.94,.99,.93,.75], deck:[.83,.93,.985,.945,.87,.83,.80,.72,.625],
  cabin:[-.46,-.29,-.035,.255], roof:1.235, glassWidth:.79, roofWidth:.555, crown:.078,
  sill:.245,radius:.352,tire:.32,axles:[-.31,.29],pipes:[-.64,-.52,.52,.64],face:'halo',channel:.13,noseSweep:.208,shoulder:.059
 },
};

const sportsRows = [
 [0,0],[.26,0],[.54,-.007],[.73,-.018],[.87,-.034],[.94,-.062],[.985,-.115],[1,-.169]
];

function sportsInterpolate(values,z) {
 let i = sportsStations.findIndex(value=>value>=z);
 if (i===0) return values[0];
 if (i<0) return values[values.length-1];
 const a = i-1, b = i, lo = sportsStations[a], hi = sportsStations[b];
 const t = (z-lo)/(hi-lo), d = values[b]-values[a];
 const slope = (index,l,r) => {
  const edge = index===a ? l : r;
  if (edge===index || (values[index]-values[edge])*d*(index===a ? 1 : -1)<=0) return 0;
  return (values[r]-values[l])*(hi-lo)/(sportsStations[r]-sportsStations[l]);
 };
 const ma = slope(a,Math.max(0,a-1),b), mb = slope(b,a,Math.min(values.length-1,b+1));
 return values[a]+d*(3*t*t-2*t*t*t)+ma*t*(1-t)*(1-t)-mb*t*t*(1-t);
}

function sportsSection(profile,dimensions,z) {
 const position = z/dimensions.length;
 const half = dimensions.width*.5*sportsInterpolate(profile.widths,position);
 const deck = sportsInterpolate(profile.deck,position);
 const archRadius = profile.radius+.048;
 const distance = Math.min(...profile.axles.map(axle=>Math.abs(z-dimensions.length*axle)));
 const cut = distance<archRadius ? Math.sqrt(archRadius**2-distance**2)+profile.radius : profile.sill;
 const foot = Math.max(profile.sill,cut);
 const noseFactor=Math.max(0,(position-.398)/.102)**2;
 const flare=profile.shoulder*Math.max(0,1-distance/.68)**2;
 const rows = sportsRows.map(([x,y])=>{
  const crown=Math.sin(Math.PI*x)**2*x*flare*4;
  return [x*half,Math.max(deck+y+crown,foot+.020+(.17+y)*.45),z-profile.noseSweep*noseFactor*x*x];
 });
 rows.push([half-.018,Math.max(foot+.015,deck-.245),z-profile.noseSweep*noseFactor],
  [half-.070,foot,z-profile.noseSweep*noseFactor]);
 if (profile.channel) {
  const within = Math.max(0,Math.min(1,(position+.26)/.53));
  const depth = profile.channel*Math.sin(within*Math.PI)**1.35;
  for (const [i,weight] of [[6,.17],[7,.68],[8,1],[9,.22]]) rows[i][0]-=depth*weight;
 }
 return rows;
}

function loftPoint(a,b,t) { return a.map((value,i)=>value+(b[i]-value)*t); }

function drawSmoothLoft(sections,col) {
 for (const side of [-1,1]) {
  const points = sections.map(section=>section.map(([x,y,z])=>[x*side,y,z]));
  const normals = points.map((section,i)=>section.map((point,j)=>{
   const previous = points[Math.max(0,i-1)], next = points[Math.min(points.length-1,i+1)];
   let across = delta(section[Math.max(0,j-1)],section[Math.min(section.length-1,j+1)]);
   if (j===0) across = [side,0,0];
   const along = delta(previous[j],next[j]);
   return side>0 ? surfaceNormal(across,along) : surfaceNormal(along,across);
  }));
  function face(i,j,shadeColor) {
   const a = points[i-1][j-1], b = points[i-1][j], c = points[i][j], d = points[i][j-1];
   const na = normals[i-1][j-1], nb = normals[i-1][j], nc = normals[i][j], nd = normals[i][j-1];
   if (side>0) {
    tri(a,b,c,shadeColor,[na,nb,nc]);
    tri(a,c,d,shadeColor,[na,nc,nd]);
   } else {
    tri(a,c,b,shadeColor,[na,nc,nb]);
    tri(a,d,c,shadeColor,[na,nd,nc]);
   }
  }
  for (let i=1;i<points.length;i++) {
   for (let j=1;j<points[i].length;j++) face(i,j,typeof col==='function' ? col(i,j) : col);
  }
 }
}

function sportsBody(profile,dimensions,col) {
 const {length} = dimensions;
 const coordinates = new Set(sportsStations.map(z=>z*length));
 if (highQuality) {
  for (let i=1;i<sportsStations.length;i++) coordinates.add((sportsStations[i-1]+sportsStations[i])*.5*length);
 }
 const arch = profile.radius+.048;
 const archWidth = Math.sqrt(arch**2-(profile.sill-profile.radius)**2);
 const segments = highQuality ? 8 : 5;
 for (const axle of profile.axles) {
  const center = axle*length;
  coordinates.add(center);
  for (let i=0;i<=segments;i++) coordinates.add(center+archWidth*(2*i/segments-1));
 }
 const z = [...coordinates].sort((a,b)=>a-b).filter((value,i,steps)=>i===0 || value-steps[i-1]>.0001);
 const sections = z.map(point=>sportsSection(profile,dimensions,point));
 const sillPaint = shade(col,.79);
 drawSmoothLoft(sections,(i,row)=>{
  const center=(z[i]+z[i-1])/(2*length);
  if (profile.channel && center>-.22 && center<.21 && row>=7 && row<=8) return trim.darkRubber;
  return row>=8 ? sillPaint : col;
 });
 for (const [section,front] of [[sections[0],false],[sections[sections.length-1],true]]) {
  const floor = profile.sill;
  for (const side of [-1,1]) {
   for (let j=1;j<section.length;j++) {
    const [xa,ya,za] = section[j-1], [xb,yb,zb] = section[j];
    const x0 = side*xa, x1 = side*xb;
    if (Math.abs(x0-x1)<.0001 || j>7) continue;
    const points = [[x0,floor,za],[x1,floor,zb],[x1,yb,zb],[x0,ya,za]];
    if ((side<0)!==front) points.reverse();
    quad(...points,col);
   }
  }
 }
 return sections;
}

function sportsCabin(profile,dimensions,col,model) {
 const {width,length} = dimensions;
 const [rear,rearRoof,frontRoof,front] = profile.cabin.map(z=>z*length);
 const cabinSections = [
  [rear,0],[rear+(rearRoof-rear)*.16,.19],[rear+(rearRoof-rear)*.44,.55],
  [rear+(rearRoof-rear)*.74,.84],[rearRoof,1],[rearRoof+.09,1],
  [(rearRoof+frontRoof)*.5-.042,1],[(rearRoof+frontRoof)*.5+.042,1],
  [frontRoof-.08,1],[frontRoof,1],[frontRoof+(front-frontRoof)*.20,.85],
  [frontRoof+(front-frontRoof)*.51,.54],[frontRoof+(front-frontRoof)*.83,.20],[front,0]
 ];
 const sections = cabinSections.map(([z,height])=>{
  const shell = sportsSection(profile,dimensions,z);
  const surfaceWidth = Math.min(width*.5*profile.glassWidth,shell[4][0]-.018);
  const bottom = shell[3][1]-.015, top = bottom+(profile.roof-bottom)*height;
  const roof = Math.min(width*.5*profile.roofWidth,surfaceWidth*.925)*(.87+height*.13);
  return [
   [0,top+profile.crown*height,z],[roof*.48,top+profile.crown*.83*height,z],
   [roof*.83,top+profile.crown*.43*height,z],[roof*.96,top+profile.crown*.13*height,z],
   [roof,top-.012*height,z],[roof+(surfaceWidth-roof)*.30,top-(top-bottom)*.24,z],
   [surfaceWidth-.016,bottom+(top-bottom)*.13,z],[surfaceWidth,bottom,z]
  ];
 });
 const roofCol = model==='laferrari' || model==='p1' ? C.black : col;
 drawSmoothLoft(sections,(i,j)=>{
  if (j<=3) return i<=3 || i>=11 ? C.glass : roofCol;
  if (j===4 || j===7 || i===1 || i===7 || i===13) return roofCol;
  return i>=4 && i<=11 ? C.glass : shade(col,.79);
 });
 for (const side of [-1,1]) {
  const x = side*width*.43;
  const z = front-.18;
  const y = sportsSection(profile,dimensions,z)[4][1];
  box(x,y,z,.19,.075,.16,C.black);
  box(x+side*.050,y+.049,z,.19,.078,.17,col);
  box(x+side*.053,y+.070,z-.089,.136,.049,.015,trim.reflect);
 }
 return sections.slice(4,10);
}

function projectedTop(section,q,rise=.011) {
 const x = q*section[6][0];
 const distance = Math.abs(x);
 const j = section.findIndex(point=>point[0]>=distance);
 if (j<=0) return [x,section[0][1]+rise,section[0][2]];
 const a=section[j-1], b=section[j];
 const point=loftPoint(a,b,(distance-a[0])/(b[0]-a[0]));
 return [x,point[1]+rise,point[2]];
}

function topDecal(sections,left,right,color,rise=.011) {
 for (let i=1;i<sections.length;i++) {
  const a=sections[i-1], b=sections[i];
  const t0=(i-1)/(sections.length-1), t1=i/(sections.length-1);
  const a0=left(t0), a1=right(t0), b0=left(t1), b1=right(t1);
  const p=projectedTop(a,a0,rise), q=projectedTop(a,a1,rise);
  const r=projectedTop(b,b1,rise), s=projectedTop(b,b0,rise);
  if (a0===a1) tri(p,r,s,color);
  else if (b0===b1) tri(p,q,r,color);
  else quad(p,q,r,s,color);
 }
}

function projectedSide(profile,dimensions,side,z,height,offset) {
 const row = sportsSection(profile,dimensions,z);
 const shoulder=row[6], outer=row[7], bevel=row[8], sill=row[9];
 const curve = height < .33 ? loftPoint(sill,bevel,height/.33) :
  height < .67 ? loftPoint(bevel,outer,(height-.33)/.34) : loftPoint(outer,shoulder,(height-.67)/.33);
 return [side*(curve[0]+offset),curve[1],curve[2]];
}

function sideDecal(profile,dimensions,side,coordinates,col,offset=.018) {
 const vertices = coordinates.map(([z,y])=>projectedSide(profile,dimensions,side,z*dimensions.length,y,offset));
 if (vertices.length===3) {
  if (side>0) tri(...vertices,col);
  else tri(...vertices.reverse(),col);
 } else {
  sidePanel(side,...vertices,col);
 }
}

function sportsNumber(profile,dimensions,side,col) {
 const base = -.065, width = .113, bottom = .18, height = .71;
 sideDecal(profile,dimensions,side,[[base-width,bottom],[base+width,bottom],
  [base+width,bottom+height],[base-width,bottom+height]],C.white);
 // Segmented, legible 07. Reverse the layout so both doors read left to right.
 const digits = [
  [[0,0,1,.14],[0,.86,1,1],[0,.09,.18,.91],[.82,.09,1,.91]],
  [[0,.86,1,1],[.81,.47,1,.90],[.57,.06,.75,.49]]
 ];
 for (let i=0;i<digits.length;i++) {
  const shift = (i-.5)*.084;
  for (const [x0,y0,x1,y1] of digits[i]) {
   const a = base+side*(shift+(x0-.5)*.057), b = base+side*(shift+(x1-.5)*.057);
   const p = bottom+.13+y0*(height-.26), q = bottom+.13+y1*(height-.26);
   const lo=Math.min(a,b), hi=Math.max(a,b);
   sideDecal(profile,dimensions,side,[[lo,p],[hi,p],[hi,q],[lo,q]],col,.032);
  }
 }
}

function sportsStickers(profile,dimensions,body,roof,v) {
 const {sticker} = v;
 if (sticker==='none' || !sticker) return;
 const color = v.accent || (v.col[0]*.21+v.col[1]*.72+v.col[2]*.07>.53 ? C.black : C.white);
 const [, , , front]=profile.cabin;
 const hood = body.filter(section=>section[0][2]>dimensions.length*(front+.012));
 const aft = body.filter(section=>section[0][2]<dimensions.length*(profile.cabin[0]-.012));
 const sections = [hood,roof,aft];
 const constant = n=>()=>n;
 if (sticker==='stripe' || sticker==='twin' || sticker==='race') {
  for (const section of sections) {
   if (sticker==='stripe') topDecal(section,constant(-.112),constant(.112),color);
   else {
    topDecal(section,constant(-.23),constant(-.083),color);
    topDecal(section,constant(.083),constant(.23),color);
   }
  }
  // The paint returns down the tail on models with more of the deck exposed.
  if (aft.length) {
   const z = -dimensions.length*.5-.006, y=profile.deck[0]-.058;
   for (const x of sticker==='stripe' ? [0] : [-.116,.116]) {
    endBand(z,x-.045,x+.045,y-.12,y,color);
   }
  }
 }
 if (sticker==='side' || sticker==='race' || sticker==='flame' || sticker==='number') {
  for (const side of [-1,1]) {
   if (sticker==='number' || sticker==='race') sportsNumber(profile,dimensions,side,trim.darkRubber);
   if (sticker==='side' || sticker==='race') {
    for (const [a,b] of [[-.25,-.16],[-.16,-.05],[-.05,.08],[.08,.24]]) {
     sideDecal(profile,dimensions,side,[[a,.15],[b,.15],[b,.28],[a,.37]],color);
    }
    sideDecal(profile,dimensions,side,[[-.27,.14],[-.23,.14],[-.22,.42]],color);
   }
   if (sticker==='flame') {
    const heat = rgb('ff7d32'), tip = rgb('ffd35a');
    for (const [a,b,c,h] of [[.23,.04,-.20,.42],[.25,.12,-.11,.70],[.26,.19,-.02,.91]]) {
     sideDecal(profile,dimensions,side,[[c,h*.74],[a,h*.40],[b,h]],heat);
     sideDecal(profile,dimensions,side,[[c+.090,h*.73],[a,h*.49],[b,h*.83]],tip,.027);
    }
   }
  }
 }
 if (sticker==='flame') {
  for (const side of [-1,1]) {
   const center = t=>side*(.42+.14*Math.sin(t*Math.PI));
   topDecal(hood,t=>center(t)-t*.14,t=>center(t)+t*.14,rgb('ff7d32'));
   topDecal(hood,t=>center(t)-t*.055,t=>center(t)+t*.055,rgb('ffd35a'),.020);
  }
 }
}

function roundTail(z,x,y,radius,light) {
 const steps = highQuality ? 14 : 9;
 const point = (r,a,depth) => [x+Math.cos(a)*r,y+Math.sin(a)*r,z-depth];
 for (let i=0;i<steps;i++) {
  const a = i*2*Math.PI/steps, b = (i+1)*2*Math.PI/steps;
  quad(point(radius,a,0),point(radius,b,0),point(radius*.66,b,.005),point(radius*.66,a,.005),light);
  tri([x,y,z+.004],point(radius*.66,a,.005),point(radius*.66,b,.005),trim.lens);
 }
}

function sportsRear(profile,dimensions,accent,braking,signal) {
 const {width,length}=dimensions;
 const half=width*.5, z=-length*.5;
 const [first]=sportsSection(profile,dimensions,z);
 const y=first[1]-.17, sill=profile.sill;
 const diffuserZ=z-.020;
 const diffuserWidth = half*({triple:.76,arc:.57,fork:.77,sweep:.82,halo:.76}[profile.face]);
 const diffuserTop = sill+({arc:.108,fork:.203,sweep:.177,halo:.181}[profile.face] || .146);
 endPanel(diffuserZ,[[-diffuserWidth*.87,sill],[diffuserWidth*.87,sill],[diffuserWidth,diffuserTop],[-diffuserWidth,diffuserTop]],C.black);
 endBand(diffuserZ-.006,-diffuserWidth*.85,diffuserWidth*.85,sill+.019,sill+.035,shade(accent||trim.panel,.62));
 licensePlate(z-.039,diffuserTop+.023);
 const lightZ = z-.012, light = braking ? C.brightred : C.red;
 const fasciaWidth = half*profile.widths[0]*.97;
 const {face} = profile;
 if (face==='triple') {
  endPanel(lightZ+.005,[[-fasciaWidth*.97,y-.080],[fasciaWidth*.97,y-.080],
   [fasciaWidth*.98,y+.115],[-fasciaWidth*.98,y+.115]],C.black);
 } else if (face==='sweep' || face==='halo' || face==='fork') {
  endPanel(lightZ+.005,[[-fasciaWidth*.92,y-.102],[fasciaWidth*.92,y-.102],
   [fasciaWidth,y+.100],[-fasciaWidth,y+.100]],trim.darkRubber);
 }
 if (face==='arc') {
  endBand(lightZ,-fasciaWidth,fasciaWidth,y-.024,y+.045,trim.lens);
  endBand(lightZ-.005,-fasciaWidth*.95,fasciaWidth*.95,y-.004,y+.019,light);
  endBand(lightZ-.009,-fasciaWidth*.55,fasciaWidth*.55,y+.019,y+.030,light);
 }

 for (const side of [-1,1]) {
  const tail = (points,color,offset=0) => {
   const shape = points.map(([x,yy])=>[side*x*fasciaWidth,y+yy]);
   if (side<0) shape.reverse();
   endPanel(lightZ-offset,shape,color);
  };
  const amber = offset => tail([[.64,-.036],[.925,-.036],[.925,-.019],[.64,-.019]],C.amber,offset);
  switch(face) {
   case 'triple':
    tail([[.39,-.074],[.98,-.074],[.98,.122],[.39,.122]],trim.lens);
    for (const x of [.48,.65,.82]) {
     tail([[x,-.052],[x+.090,-.052],[x+.105,.100],[x+.015,.100]],light,.009);
    }
    break;
   case 'sweep':
    tail([[.23,.036],[.72,.047],[1,.111],[.96,.072]],trim.lens);
    tail([[.27,.039],[.76,.054],[.98,.098],[.91,.069]],light,.009);
    break;
   case 'halo':
    roundTail(lightZ-.008,side*fasciaWidth*.78,y+.028,.075,light);
    break;
   case 'arc':
    tail([[.60,.010],[.89,.010],[.985,.046],[.66,.038]],light,.009);
    break;
   case 'fork':
    tail([[.27,.015],[.70,.022],[.97,.100],[.91,.065]],light,.007);
    tail([[.70,.022],[.98,-.041],[.99,-.011],[.76,.049]],light,.008);
    break;
  }
  if (signal===side) amber(.012);
  for (const factor of face==='fork' || face==='triple' ? [.27,.46,.66] : [.40,.67]) {
   const x = side*diffuserWidth*factor;
   sidePanel(side,[x,sill-.022,diffuserZ-.034],[x,sill-.067,z+.27],
    [x,diffuserTop-.018,z+.27],[x,diffuserTop-.024,diffuserZ-.034],trim.darkRubber);
  }
  endBand(z-.028,side>0 ? diffuserWidth*.86 : -diffuserWidth,
   side>0 ? diffuserWidth : -diffuserWidth*.86,sill+.09,sill+.103,trim.lens);
 }
 const highPipe=face==='sweep' || face==='fork';
 const pipeY=highPipe ? y-.064 : sill+.055;
 for (const pipe of profile.pipes) exhaust(pipe*half,pipeY,diffuserZ-.021,highPipe ? .062 : .045,.14);
 if (braking) endBand(lightZ-.013,-.27,.27,y+.053,y+.073,C.brightred);
}

function hoodLine(profile,dimensions,side,coordinates,pigment,lift=.014) {
 const points=coordinates.map(([x,z,width])=>{
  const section=sportsSection(profile,dimensions,z*dimensions.length);
  return [projectedTop(section,side*x-width,lift),projectedTop(section,side*x+width,lift)];
 });
 for (let i=1;i<points.length;i++) {
  quad(points[i-1][0],points[i-1][1],points[i][1],points[i][0],pigment);
 }
}

function hoodLamp(profile,dimensions,side) {
 const segments=highQuality ? 16 : 10;
 const centerZ=.410;
 const point=(angle,radius,raise)=>{
  const x=side*.79+Math.cos(angle)*radius*.165;
  const z=(centerZ+Math.sin(angle)*radius*.049)*dimensions.length;
  return projectedTop(sportsSection(profile,dimensions,z),x,raise);
 };
 const center=point(0,0,.033);
 for (let i=0;i<segments;i++) {
  const a=i*2*Math.PI/segments, b=(i+1)*2*Math.PI/segments;
  quad(point(a,1,.016),point(b,1,.016),point(b,.79,.026),point(a,.79,.026),trim.darkRubber);
  tri(center,point(a,.79,.026),point(b,.79,.026),C.light);
 }
}

function sportsNose(profile,dimensions,accent) {
 const {face,sill}=profile;
 const {width,length}=dimensions;
 const half=width*.5, z=length*.5+.013, y=profile.deck[8], low=sill+.038;
 const front=(points,pigment,depth=0)=>{
  const [a,b,c,d]=points;
  const span=Math.max(Math.abs(a[0]-b[0]),Math.abs(d[0]-c[0]));
  const segments=Math.max(1,Math.ceil(span/(highQuality ? .13 : .21)));
  const project=([x,y])=>[x,y,z+depth-profile.noseSweep*(x/(half*profile.widths[8]))**2];
  for (let i=0;i<segments;i++) {
   const t=i/segments, next=(i+1)/segments;
   quad(project(loftPoint(d,c,t)),project(loftPoint(d,c,next)),
    project(loftPoint(a,b,next)),project(loftPoint(a,b,t)),pigment);
  }
 };
 const mirrored=(side,points,pigment,height=0)=>{
  const mirroredPoints=points.map(([x,yy])=>[x*side*half,yy]);
  front(side<0 ? mirroredPoints.reverse() : mirroredPoints,pigment,height);
 };
 if (face==='triple') {
  const grille=half*.72;
  front([[-grille*.96,low+.09],[grille*.96,low+.09],[grille,y-.126],[-grille,y-.126]],C.black);
  front([[-grille*.55,low],[grille*.55,low],[grille*.66,low+.065],[-grille*.66,low+.065]],trim.darkRubber);
  for (const height of [.145,.202,.259,.316]) {
   const a=grille*.92, b=low+height;
   front([[-a,b],[a,b],[a,b+.013],[-a,b+.013]],trim.rim,.006);
  }
  for (const side of [-1,1]) {
   mirrored(side,[[.54,y-.165],[.89,y-.151],[.91,y-.093],[.55,y-.111]],trim.darkRubber,.011);
   mirrored(side,[[.57,y-.151],[.88,y-.137],[.89,y-.114],[.57,y-.126]],C.light,.017);
   for (const x of [.63,.72,.81]) {
    mirrored(side,[[x,y-.151],[x+.014,y-.150],[x+.034,y-.111],[x+.018,y-.113]],C.light,.021);
   }
  }
  return;
 }

 const opening=face==='arc' ? .42 : face==='fork' ? .26 : .30;
 const grille=opening*half;
 front([[-grille,low],[grille,low],[grille*.84,low+.091],[-grille*.84,low+.091]],C.black);
 for (const side of [-1,1]) {
  const lowerOuter=face==='fork' ? .79 : .69;
  mirrored(side,[[opening+.06,low+.018],[lowerOuter,low+.010],[lowerOuter+.04,y-.129],[opening+.17,y-.186]],trim.darkRubber,.009);
  mirrored(side,[[opening+.09,low+.032],[lowerOuter-.05,low+.028],[lowerOuter-.016,low+.073],[opening+.14,low+.075]],trim.panel,.016);
  if (face==='arc') {
   hoodLamp(profile,dimensions,side);
   mirrored(side,[[.55,y-.180],[.69,y-.176],[.70,y-.157],[.56,y-.158]],C.light,.013);
  } else if (face==='fork') {
   hoodLine(profile,dimensions,side,[[.83,.384,.023],[.76,.433,.024],[.71,.483,.020]],C.light,.020);
   hoodLine(profile,dimensions,side,[[.932,.417,.019],[.84,.439,.018],[.76,.458,.020]],C.light,.023);
  } else if (face==='sweep') {
   const outline=[[.92,.337,.036],[.885,.382,.083],[.76,.423,.086],[.62,.450,.059],[.45,.465,.025]];
   hoodLine(profile,dimensions,side,outline,trim.darkRubber,.019);
   hoodLine(profile,dimensions,side,[[.93,.346,.012],[.94,.377,.018],[.85,.416,.021],[.70,.446,.016],[.48,.464,.010]],C.light,.028);
  } else {
   const outline=[[.91,.307,.022],[.89,.361,.057],[.85,.408,.075],[.76,.448,.069],[.69,.485,.033]];
   hoodLine(profile,dimensions,side,outline,trim.darkRubber,.018);
   hoodLine(profile,dimensions,side,[[.91,.313,.010],[.89,.361,.015],[.865,.410,.020],[.79,.451,.023],[.72,.480,.019]],C.light,.028);
  }
  box(side*half*.53,low-.027,z-.096,half*.36,.032,.24,accent||trim.panel);
 }
}

function sportsAero(model,profile,dimensions,accent) {
 const half=dimensions.width*.5, length=dimensions.length;
 const nose=profile.deck[0], z=-length*.5;
 const aeroCol=accent || trim.panel;
 const tallWing=model==='gt911' || model==='huracan';
 if (model==='sport' || tallWing) {
  const wingHeight=nose+(tallWing ? (model==='gt911' ? .61 : .39) : .12);
  const bladeWidth=half*(tallWing ? .90 : .79);
  const baseZ=z+(tallWing ? .25 : .16);
  const wingCol=tallWing ? trim.panel : aeroCol;
  for (const side of [-1,1]) {
   const deck=sportsSection(profile,dimensions,baseZ);
   const support=side*bladeWidth*.76;
   if (tallWing) {
    for (const x of [support-.031,support+.031]) {
     sidePanel(side,[x,deck[4][1]-.020,baseZ+.24],[x,deck[4][1]-.020,baseZ+.39],
      [x,wingHeight-.011,baseZ+.033],[x,wingHeight+.019,baseZ-.052],C.black);
    }
    box(support,deck[4][1]-.015,baseZ+.300,.082,.031,.176,trim.panel);
   } else {
    box(support,deck[4][1]-.018,baseZ+.07,.056,wingHeight-deck[4][1]+.028,.105,trim.panel);
   }
   if (tallWing) {
    box(side*bladeWidth,wingHeight-.024,baseZ+.01,.038,.150,.32,trim.panel);
   }
  }
  quad([-bladeWidth,wingHeight,baseZ-.11],[bladeWidth,wingHeight,baseZ-.11],
   [bladeWidth*1.04,wingHeight-.036,baseZ+.14],[-bladeWidth*1.04,wingHeight-.036,baseZ+.14],wingCol);
  endBand(baseZ-.11,-bladeWidth,bladeWidth,wingHeight-.029,wingHeight,trim.panel);
 }
 if (model==='p1' || model==='laferrari') {
  const spoilerWidth=half*(model==='p1' ? .82 : .68);
  const dark=model==='p1' ? trim.panel : C.black;
  const height=nose+(model==='p1' ? .091 : .054);
  const wingZ=z+.129;
  quad([-spoilerWidth,height-.020,wingZ-.095],[spoilerWidth,height-.020,wingZ-.095],
   [spoilerWidth*.95,height-.046,wingZ+.125],[-spoilerWidth*.95,height-.046,wingZ+.125],dark);
  endPanel(wingZ-.095,[[-spoilerWidth*.90,height-.060],[spoilerWidth*.90,height-.060],
   [spoilerWidth,height-.020],[-spoilerWidth,height-.020]],dark);
 }
 if (model==='sport') {
  hoodLine(profile,dimensions,1,[[0,.275,.15],[0,.310,.19],[0,.360,.18],[0,.396,.125]],shade(aeroCol,.82));
  hoodLine(profile,dimensions,1,[[0,.294,.13],[0,.311,.16],[0,.341,.13]],trim.darkRubber,.022);
  for (const z of [.303,.319,.335]) {
   hoodLine(profile,dimensions,1,[[0,z-.003,.13],[0,z+.003,.13]],trim.rim,.030);
  }
 }
 if (model==='gt911') {
  for (const side of [-1,1]) {
   hoodLine(profile,dimensions,side,[[.37,.292,.064],[.42,.330,.106],[.38,.384,.079]],trim.darkRubber);
   for (const z of [.313,.334,.355]) {
    hoodLine(profile,dimensions,side,[[.40,z-.003,.075],[.40,z+.003,.075]],trim.rim,.024);
   }
   for (const z of [.239,.257,.275,.293]) {
    hoodLine(profile,dimensions,side,[[.86,z-.004,.077],[.88,z+.004,.081]],trim.darkRubber,.018);
   }
  }
 }
 if (model==='p1' || model==='laferrari') {
  for (const side of [-1,1]) {
   const opening=model==='p1' ? [[-.26,.60],[-.18,.98],[.07,.75],[.19,.47]] :
    [[-.31,.58],[-.23,.99],[.06,.68],[.17,.29]];
   sideDecal(profile,dimensions,side,opening,trim.darkRubber,.018);
   sideDecal(profile,dimensions,side,[[-.23,.73],[-.11,.75],[.09,.53],[.05,.51]],trim.panel,.025);
  }
 }
 if (model==='huracan') {
  for (const side of [-1,1]) {
   sideDecal(profile,dimensions,side,[[-.30,.26],[.01,.22],[-.12,.87],[-.225,.94]],trim.darkRubber);
   sideDecal(profile,dimensions,side,[[-.28,.30],[-.035,.25],[-.11,.39],[-.24,.43]],aeroCol);
   sideDecal(profile,dimensions,side,[[-.30,.12],[.19,.10],[.15,.22],[-.27,.22]],trim.panel);
   const rearDeck=[[-.408,.09],[-.382,.09],[-.356,.08]];
   for (const [zz,wide] of rearDeck) {
    hoodLine(profile,dimensions,side,[[.49,zz-.004,wide],[.49,zz+.006,wide]],trim.darkRubber,.021);
   }
  }
 }

}

function sportsMesh(v,model,signal) {
 const profile=sportsProfiles[model], dimensions=VEHICLE_DIMS[model];
 const {col,accent}=v;
 const body=sportsBody(profile,dimensions,col);
 const roof=sportsCabin(profile,dimensions,col,model);
 sportsRear(profile,dimensions,accent,v.braking,signal);
 sportsNose(profile,dimensions,accent);
 sportsAero(model,profile,dimensions,accent);
 sportsStickers(profile,dimensions,body,roof,v);
 const wheelSpokes={sport:5,gt911:8,huracan:7,p1:7,laferrari:5}[model];
 for (const side of [-1,1]) {
  const center=dimensions.width*.5-profile.tire*.5-.006;
  for (const axle of profile.axles) {
   tireMesh(side,axle*dimensions.length,center,profile.radius,profile.tire,true,wheelSpokes);
  }
 }
}
