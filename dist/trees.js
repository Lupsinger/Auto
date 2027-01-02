function conifer(x,y,z,h,seed,lodDistance=z){
 const near=Math.abs(lodDistance)<80,mid=Math.abs(lodDistance)<170;
 let state=((Math.floor(seed*1009)^0x9e3779b9)>>>0)||1;
 const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296};
 const wood=[rgb('594432'),rgb('72583b'),rgb('806342')],pine=[rgb('183d32'),rgb('214b3b'),rgb('2d5943'),rgb('3b654a'),rgb('527451')];
 const point=(a,b,c)=>[x+a,y+b,z+c],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const tiers=near?(highQuality?10:9):mid?(highQuality?7:6):(highQuality?5:5);
 const branchN=near?(highQuality?8:7):mid?(highQuality?7:6):(highQuality?5:5);
 const twigs=near?3:mid?2:1, needles=near?(highQuality?6:6):mid?(highQuality?6:5):(highQuality?6:5);
 currentMat=6;
 // A tapered, slightly crooked trunk remains visible between the whorls.
 const rings=[],trunkSides=near?8:5,trunkSteps=near?7:4;
 for(let j=0;j<=trunkSteps;j++){
  const t=j/trunkSteps,yy=h*t*.98,r=h*(.019*(1-t)*Math.pow(1-t,.18)+.0015),lx=Math.sin(t*5+seed)*h*.007*t,lz=Math.cos(t*4+seed)*h*.006*t;
  const ring=[];for(let i=0;i<trunkSides;i++){const a=i*2*Math.PI/trunkSides;ring.push(point(lx+Math.cos(a)*r,yy,lz+Math.sin(a)*r))}rings.push(ring)
 }
 for(let j=0;j<trunkSteps;j++)for(let i=0;i<trunkSides;i++){let k=(i+1)%trunkSides;quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],wood[(i+j)%3])}
 // Small polygonal, tapered wood tubes: branch geometry remains visible in gaps.
 function limb(a,b,r0,r1,angle,col,sides=4){
  const u=[-Math.sin(angle),0,Math.cos(angle)],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1;
  let v=[(dy*u[2]-dz*u[1])/len,(dz*u[0]-dx*u[2])/len,(dx*u[1]-dy*u[0])/len];
  let at=(p,r,t)=>p.map((q,i)=>q+r*(u[i]*Math.cos(t)+v[i]*Math.sin(t)));
  for(let i=0;i<sides;i++){let q=i*Math.PI*2/sides,w=(i+1)*Math.PI*2/sides;quad(at(a,r0,q),at(a,r0,w),at(b,r1,w),at(b,r1,q),shade(col,.82+i*.065))}
 }
 // Open whorls of uneven limbs; each limb forks into visible woody sprays.
 for(let ti=0;ti<tiers;ti++){
  const t=(ti+.35)/tiers,by=h*(.20+t*.64),topFactor=1-t*.80;
  for(let bi=0;bi<branchN;bi++){
   const angle=(bi/branchN)*Math.PI*2+ti*2.399+rand()*.34+(rand()-.5)*.12;
   const ca=Math.cos(angle),sa=Math.sin(angle),radius=h*(.22*topFactor)*(.78+rand()*.36),rise=h*(.008+rand()*.055)*(1-t*.42)+(t-.4)*h*.025;
   const root=point(ca*h*.018,by,sa*h*.018),end=point(ca*radius,by+rise,sa*radius);
   const side=point(-sa*h*.014,by+h*.012,ca*h*.014),endSide=point(ca*radius-sa*h*.007,by+rise,sa*radius+ca*h*.007);
   currentMat=6;limb(root,end,h*.010*topFactor,h*.0021*topFactor,angle,wood[(ti+bi)%3],near?5:3);
   currentMat=1;
   // Overlapping flattened branch sprays bridge the empty inner crown without a cone shell.
   for(let k=0;k<2;k++){
    const u=.26+k*.31, bx=ca*radius*u,bz=sa*radius*u,yy=by+rise*u;
    const spread=h*(.055+rand()*.028)*topFactor, reach=h*(.073+rand()*.027)*topFactor;
    const center=point(bx+ca*reach*.55,yy+h*.014,bz+sa*reach*.55);
    for(let sign of [-1,1]){
     const p0=point(bx,yy,bz), p1=point(bx+ca*reach*.6-sa*spread*sign,yy+h*.018,bz+sa*reach*.6+ca*spread*sign);
     const p2=point(bx+ca*reach,yy+h*(.032+rand()*.025),bz+sa*reach);
     const p3=point(bx+ca*reach*.28-sa*spread*.72*sign,yy-h*.009,bz+sa*reach*.28+ca*spread*.72*sign);
     const color=shade(pine[(ti+bi+k+sign+5)%pine.length],.88+rand()*.20);
     tri(p0,p3,center,color);tri(p3,p1,center,color);tri(p1,p2,center,shade(color,1.08));
    }
   }
   for(let wi=0;wi<twigs;wi++){
    const u=.34+wi*.27+(rand()-.5)*.11, bx=ca*radius*u, bz=sa*radius*u, yy=by+rise*u;
    const spread=h*(.060+rand()*.030)*topFactor, up=h*(.030+rand()*.032)*(1-t*.25);
    const dir=(wi-(twigs-1)/2)*.34+(rand()-.5)*.18, wc=Math.cos(angle+dir),ws=Math.sin(angle+dir);
    const base=point(bx,yy,bz),tip=point(bx+wc*spread,yy+up,bz+ws*spread),across=point(bx-sa*spread*.22,yy+up*.18,bz+ca*spread*.22);
    currentMat=6;if(near)limb(base,tip,h*.0027*topFactor,h*.0007*topFactor,angle+dir,wood[(ti+bi+wi)%3],3);else tri(base,tip,across,wood[(ti+bi+wi)%3]);currentMat=1;
    // Needles fan around the twig, each a distinct tapered triangular blade.
    for(let ni=0;ni<needles;ni++){
     const f=(ni+.24)/needles,fan=(rand()-.5)*1.75+(ni%2?-.22:.22);
     const radial=point(bx+wc*spread*f,yy+up*f,bz+ws*spread*f);
     const na=angle+dir+fan, len=h*(.045+rand()*.027)*topFactor*(1-f*.30), lift=h*(.025+rand()*.025)*topFactor;
     const start=point(radial[0]-x,radial[1]-y,radial[2]-z);
     const baseNeedle=point(start[0],start[1],start[2]);
     const outer=point(start[0]-Math.sin(na)*len*.27,start[1]+lift*.19,start[2]+Math.cos(na)*len*.27);
     const tipNeedle=point(start[0]+Math.cos(na)*len,start[1]+lift,start[2]+Math.sin(na)*len);
     const color=pine[Math.min(pine.length-1,Math.floor(rand()*pine.length))];
     tri(baseNeedle,tipNeedle,outer,shade(color,.87+rand()*.26));
     if(near||mid&&ni%2===0){const opposite=point(start[0]+Math.sin(na)*len*.23,start[1]-lift*.08,start[2]-Math.cos(na)*len*.23);tri(baseNeedle,opposite,tipNeedle,shade(color,.92));}
    }
   }
  }
 }
 // Dense tapered leader sprays hide the bare tip of the trunk.
 currentMat=1;
 for(let tier=0;tier<3;tier++){let yy=h*(.82+tier*.053),len=h*(.075-tier*.019);for(let k=0;k<(near?8:5);k++){
  let a=k*2.399+tier*.87+seed*.1, ca=Math.cos(a),sa=Math.sin(a);
  let p=point(0,yy,0),tip=point(ca*len,yy+h*.042,sa*len);
  let l=point(ca*len*.38-sa*len*.30,yy+h*.014,sa*len*.38+ca*len*.30),r=point(ca*len*.38+sa*len*.30,yy+h*.009,sa*len*.38-ca*len*.30);
  tri(p,l,tip,pine[(k+tier)%5]);tri(p,tip,r,pine[(k+tier+1)%5]);
 }}
 currentMat=6;
}
