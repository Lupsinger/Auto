/* Highway Rush — real-time rendering pipeline */
const vertexSource=`
attribute vec3 aPos,aColor,aNormal;attribute float aMat;
uniform vec3 uCam;uniform float uAspect,uPitch,uMirror,uShadowPass;
varying vec3 vWorld,vColor,vNormal,vLight;varying float vMat,vDepth;
vec3 lightSpace(vec3 p){
 return vec3(dot(p,vec3(.984,0.,.179))/42.,dot(p,vec3(.080,.893,-.442))/65.+.42,dot(p,vec3(.16,-.45,-.88))/150.+.35);
}
void main(){
 vWorld=aPos;vColor=aColor;vNormal=aNormal;vMat=aMat;vLight=lightSpace(aPos);
 vec3 wp=aPos;wp.y*=uMirror;
 vec3 p=wp-uCam;float c=cos(uPitch),s=sin(uPitch);float y=p.y*c+p.z*s,z=p.z*c-p.y*s;
 vDepth=z;
 if(uShadowPass>.5)gl_Position=vec4(vLight,1.);
 else gl_Position=vec4(p.x*1.48/uAspect,y*1.48,(z-.18)*1.00045,z);
}`;
const fragmentSource=`
precision highp float;
varying vec3 vWorld,vColor,vNormal,vLight;varying float vMat,vDepth;
uniform vec3 uCam;uniform float uShadowPass,uReflectPass,uWorld,uShadowSize,uHigh,uGarage;
uniform vec4 uRayBoxes[4],uRayColors[4];uniform float uRayCount;
uniform vec2 uRes;uniform sampler2D uShadow,uReflection,uMaps;
const vec3 lightDir=vec3(-.16,.45,.88);const float PI=3.14159265;
vec3 unpack(float x){return vec3(x);}
float depthAt(vec2 uv){vec4 d=texture2D(uShadow,uv);return d.r+d.g/255.+d.b/65025.;}
float shadow(vec3 n){
 vec3 p=vLight*.5+.5;if(p.x<.006||p.x>.994||p.y<.006||p.y>.994||p.z<0.||p.z>1.)return 1.;
 float bias=.00026+.00088*(1.-max(0.,dot(n,lightDir)));
 vec2 t=vec2(1./uShadowSize);float z=p.z-bias;float s=0.;
 if(uHigh>.5){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){s+=step(z,depthAt(p.xy+vec2(float(i),float(j))*t*1.35));}s/=9.;}
 else {s=(step(z,depthAt(p.xy+t*vec2(-.65,-.65)))+step(z,depthAt(p.xy+t*vec2(.65,-.65)))+step(z,depthAt(p.xy+t*vec2(-.65,.65)))+step(z,depthAt(p.xy+t*vec2(.65,.65))))*.25;}
 float border=smoothstep(.0,.04,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
 return mix(1.,.26+.74*s,border);
}
float rayBox(vec3 origin,vec3 ray,vec4 box,vec4 info){
 vec3 lo=vec3(box.x-box.z,.1,box.y-box.w),hi=vec3(box.x+box.z,info.w,box.y+box.w);
 vec3 rd=sign(ray)*max(abs(ray),vec3(.0002))+vec3(.00001);
 vec3 a=(lo-origin)/rd,b=(hi-origin)/rd;
 vec3 mn=min(a,b),mx=max(a,b);
 float nearT=max(max(mn.x,mn.y),mn.z),farT=min(min(mx.x,mx.y),mx.z);
 if(farT<max(nearT,0.)||nearT<.14)return 1e4;return nearT;
}
vec3 environment(vec3 r,float material){
 vec3 sky=mix(vec3(.79,.43,.22),vec3(.17,.28,.48),smoothstep(-.05,.75,r.y));
 float sun=pow(max(0.,dot(r,lightDir)),180.);sky+=vec3(2.2,1.22,.43)*sun;
 if(r.y<-.01){float t=-vWorld.y/r.y;vec3 p=vWorld+r*t;float stripe=1.-smoothstep(.06,.18,abs(abs(p.x)-7.88));sky=mix(vec3(.112,.107,.099),vec3(.62,.60,.55),stripe*.42);}
 // Ray-traced bounding volumes provide local vehicle reflections (not full-mesh path tracing).
 if(material>1.5&&material<3.5&&uReflectPass<.5){float bestT=28.;vec3 c=sky;for(int i=0;i<4;i++){if(float(i)<uRayCount){float t=rayBox(vWorld+r*.035,r,uRayBoxes[i],uRayColors[i]);if(t<bestT){bestT=t;c=mix(sky,pow(uRayColors[i].rgb,vec3(1.55))*.58,.64*(1.-t/28.));}}}sky=c;}
 float strip=pow(max(0.,dot(r,normalize(vec3(-.8,.65,.2)))),28.);
 sky+=vec3(.16,.27,.39)*strip;
 if(uGarage>.5){float softbox=pow(max(0.,dot(r,normalize(vec3(-.65,.8,-.25)))),18.);float key=pow(max(0.,dot(r,normalize(vec3(.6,.9,.15)))),24.);sky=mix(vec3(.14,.16,.20),vec3(.45,.48,.54),smoothstep(-.2,.9,r.y))+vec3(1.4,1.5,1.7)*softbox+vec3(1.4,1.18,.92)*key;}
 return sky;
}
void main(){
 if(uShadowPass>.5){float d=gl_FragCoord.z;vec3 enc=fract(d*vec3(1.,255.,65025.));enc-=enc.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(enc,1.);return;}
 vec3 n=normalize(vNormal);vec3 v=normalize(uCam-vWorld);vec3 ld=uGarage>.5?normalize(vec3(-.5,.9,-.35)):lightDir;vec3 h=normalize(v+ld);float depthValue=clamp(1.-2./max(2.,vDepth),0.,1.);
 float m=vMat;vec3 base=pow(max(vColor,vec3(.001)),vec3(1.7));float rough=.68,metal=0.,ao=1.;
 vec2 uv=vec2(vWorld.x,vWorld.z+uWorld);
 vec4 map=texture2D(uMaps,uv*.24);vec4 grain=texture2D(uMaps,uv*2.35);
 if(m<.5){
  rough=mix(.82,.96,map.g);
  base*=mix(.88,1.14,map.r)*mix(.91,1.09,grain.r);
  // Longitudinal wheel-polished strips, subtle aggregate and weathered hairline cracks.
  float lane=mod(uv.x+7.2,3.6)-1.8;
  float tracks=exp(-pow((abs(lane)-.77)/.22,2.));
  float wear=.48+.52*texture2D(uMaps,uv*vec2(.13,.009)).r;
  float crack=(1.-smoothstep(.009,.042,map.b))*smoothstep(.33,.69,map.r);
  base*=1.-.065*tracks*wear-.085*crack;
  rough-=.025*tracks*wear;
  n=normalize(n+vec3((grain.a-.5)*.045,0.,(grain.r-.5)*.045));
  if(uGarage>.5){rough=.36;base*=.64;}
 }
 else if(m<1.5){base*=.76+map.r*.46;rough=.91;n=normalize(n+vec3((grain.a-.5)*.028,0.,(grain.r-.5)*.028));}
 else if(m<2.5){rough=.29;metal=.34;ao=mix(.64,1.,smoothstep(.24,1.45,vWorld.y));}
 else if(m<3.5){rough=.085;metal=.47;base*=.42;}
 else if(m<4.5){rough=.87;base*=.84;ao=.77;}
 else if(m<5.5){gl_FragColor=vec4(pow(vColor,vec3(.83))*1.38,depthValue);return;}
 else if(m>7.5&&m<8.5){rough=.26;metal=.75;}
 if(m>6.5&&m<7.5){gl_FragColor=vec4(base*.60,depthValue);return;}
 float nv=max(dot(n,v),.001),nl=max(dot(n,ld),0.),nh=max(dot(n,h),.001),vh=max(dot(v,h),0.);
 float a=rough*rough,a2=a*a,den=nh*nh*(a2-1.)+1.;float D=a2/(PI*den*den+.0001);
 float k=(rough+1.)*(rough+1.)/8.;float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k+.0001);
 vec3 F0=mix(vec3(.04),base,metal),F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 spec=D*G*F/(4.*nv*nl+.001);vec3 diffuse=(1.-F)*(1.-metal)*base/PI;
 float sh=shadow(n);vec3 keyLight=uGarage>.5?vec3(2.45,2.37,2.20):vec3(2.73,1.97,1.37);vec3 col=(diffuse+spec)*nl*keyLight*sh;
 vec3 reflected=reflect(-v,n);vec3 env=environment(reflected,m);vec3 fres=F0+(1.-F0)*pow(1.-nv,5.);
 col+=base*vec3(.42,.46,.54)*ao+env*fres*(1.-rough*.68)*ao;
 if(m>1.5&&m<2.5){
  // Separate dielectric GGX clearcoat lobe above metallic base paint.
  // Fresnel transmission attenuates the base instead of adding unrestricted energy.
  float cv=.04+.96*pow(1.-nv,5.),cl=.04+.96*pow(1.-nl,5.);
  float cf=.04+.96*pow(1.-vh,5.);
  float peel=texture2D(uMaps,vWorld.xz*1.65+vWorld.y*.3).a;
  float cr=mix(.115,.155,peel),ca=cr*cr,ca2=ca*ca;
  float cd=nh*nh*(ca2-1.)+1.;
  float cD=ca2/max(PI*cd*cd,.000002);
  float ck=(cr+1.)*(cr+1.)/8.;
  float cG=nv/(nv*(1.-ck)+ck)*nl/max(nl*(1.-ck)+ck,.0001);
  float directCoat=min(2.4,cD*cG*cf/max(4.*nv*nl,.002));
  col*= (1.-cv)*(1.-cl);
  col+=keyLight*directCoat*nl*sh+env*cv*(.96-cr*.15)*ao;
 }
 // A very weak, rough planar sheen on dry asphalt; stronger on the polished garage platform.
 if(m<.5&&uReflectPass<.5){vec2 suv=gl_FragCoord.xy/uRes;vec2 jitter=vec2(grain.r-.5,grain.g-.5)*.012;vec4 rf=texture2D(uReflection,suv+jitter);float str=uGarage>.5?.24:.014;col+=rf.rgb*str*(.5+.5*pow(1.-nv,2.))*step(.001,rf.a);}
 float mist=uGarage>.5?0.:.55*smoothstep(85.,330.,vDepth);col=mix(col,vec3(.59,.47,.38),mist);
 gl_FragColor=vec4(col,depthValue);
}`;
const screenVS=`attribute vec2 aXY;varying vec2 vUV;void main(){vUV=aXY*.5+.5;gl_Position=vec4(aXY,0.,1.);}`;
const skyFS=`
precision highp float;varying vec2 vUV;uniform float uAspect,uWorld,uPitch,uHigh,uGarage;
float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .57*noise(p)+.28*noise(p*2.03)+.15*noise(p*4.12);}
void main(){
 vec2 uv=vUV*2.-1.;vec3 r=normalize(vec3(uv.x*uAspect/1.48,uv.y/1.48-uPitch,1.));
 float y=max(0.,r.y);vec3 col=mix(vec3(.97,.54,.27),vec3(.18,.23,.37),smoothstep(.015,.42,y));
 if(uGarage>.5){vec3 c=mix(vec3(.035,.045,.065),vec3(.14,.18,.24),smoothstep(.1,.8,vUV.y));c+=vec3(.07,.09,.13)*exp(-dot(uv,uv)*2.);gl_FragColor=vec4(c,1.);return;}
 float sun=max(0.,dot(r,normalize(vec3(-.10,.077,1.))));col+=vec3(.80,.40,.10)*pow(sun,35.)+vec3(1.,.75,.32)*smoothstep(.9991,.99945,sun);
 // Raymarch several samples through a procedural cloud layer, front to back.
 if(r.y>.025){float opacity=0.;vec3 clouds=vec3(0.);for(int i=0;i<9;i++){if(uHigh<.5&&i>=6)break;float height=2.1+float(i)*.20;vec3 p=r*(height/max(.04,r.y));float f=fbm(p.xz*.19+vec2(uWorld*.00036,1.7));float den=smoothstep(.46,.72,f)*.28;clouds+=(1.-opacity)*den*mix(vec3(.30,.32,.46),vec3(.90,.53,.27),pow(sun,6.));opacity+=(1.-opacity)*den;}col=mix(col,clouds/max(opacity,.001),opacity*.92*smoothstep(.025,.12,r.y));}
 gl_FragColor=vec4(col,1.);
}`;
const postFS=`
precision highp float;varying vec2 vUV;uniform sampler2D uScene;uniform vec2 uPixel;uniform float uSpeed,uHigh,uGarage;
vec4 sampleScene(vec2 p){return texture2D(uScene,clamp(p,vec2(0.),vec2(1.)));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 glow(vec2 p){vec3 c=sampleScene(p).rgb;return max(c-vec3(.67),vec3(0.));}
float occ(float d,float v){float delta=d-v;return smoothstep(.001,.017,delta)*(1.-smoothstep(.04,.16,delta));}
void main(){
 vec2 uv=vUV,d=uv-vec2(.5,.46),px=uPixel;
 vec4 center=sampleScene(uv);vec3 nw=sampleScene(uv+vec2(-px.x,px.y)).rgb,ne=sampleScene(uv+px).rgb,sw=sampleScene(uv-px).rgb,se=sampleScene(uv+vec2(px.x,-px.y)).rgb;
 float l0=lum(center.rgb),l1=lum(nw),l2=lum(ne),l3=lum(sw),l4=lum(se);
 float minL=min(l0,min(min(l1,l2),min(l3,l4))),maxL=max(l0,max(max(l1,l2),max(l3,l4)));
 vec2 dir=vec2(-((l1+l2)-(l3+l4)),(l1+l3)-(l2+l4));
 float reduce=max((l1+l2+l3+l4)*.03125,.0078);
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-6.),vec2(6.))*px;
 vec3 aa=.5*(sampleScene(uv+dir*(-.1667)).rgb+sampleScene(uv+dir*.1667).rgb);
 vec3 wide=aa*.5+.25*(sampleScene(uv+dir*(-.5)).rgb+sampleScene(uv+dir*.5).rgb);
 vec3 col=(lum(wide)<minL||lum(wide)>maxL)?aa:wide;
 col=mix(center.rgb,col,smoothstep(.025,.11,maxL-minL));
 // Depth-aware screen-space contact occlusion, restrained to avoid halos.
 float z=center.a,ao=0.;vec2 a=px*4.;
 if(z<.995){ao+=occ(z,sampleScene(uv+vec2(a.x,0.)).a)+occ(z,sampleScene(uv-vec2(a.x,0.)).a)+occ(z,sampleScene(uv+vec2(0.,a.y)).a)+occ(z,sampleScene(uv-vec2(0.,a.y)).a);if(uHigh>.5){ao+=occ(z,sampleScene(uv+a).a)+occ(z,sampleScene(uv-a).a)+occ(z,sampleScene(uv+vec2(-a.x,a.y)).a)+occ(z,sampleScene(uv+vec2(a.x,-a.y)).a);ao*=.125;}else ao*=.25;col*=1.-ao*.25;}
 // Speed-dependent peripheral motion blur. The player's central silhouette stays crisp.
 float motion=clamp((uSpeed-30.)/32.,0.,1.);float blur=motion*.018;
 float peripheral=smoothstep(.12,.45,length((uv-vec2(.5,.30))*vec2(1.,.85)));
 col=mix(col,sampleScene(uv-d*blur).rgb,.16*peripheral*motion);col=mix(col,sampleScene(uv-d*blur*1.8).rgb,.12*peripheral*motion);
 vec2 p=px*5.;vec3 b=glow(uv+vec2(p.x,0.))+glow(uv-vec2(p.x,0.))+glow(uv+vec2(0.,p.y))+glow(uv-vec2(0.,p.y));
 if(uHigh>.5){vec2 q=p*2.;b+=glow(uv+q)+glow(uv-q)+glow(uv+vec2(q.x,-q.y))+glow(uv+vec2(-q.x,q.y));}
 col+=b*(uHigh>.5?.105:.16);
 // Filmic color grading; preserve sunset warmth without crushing shadow detail.
 col=col*(2.03*col+.18)/(col*(2.02*col+.48)+.12);
 col=pow(max(col,vec3(0.)),vec3(.87,.90,.94));col=mix(col,col*vec3(1.035,1.,.977),1.-uGarage);
 col*=1.-.15*dot(d,d);gl_FragColor=vec4(col,1.);
}`;
function makeProgram(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const meshProgram=makeProgram(vertexSource,fragmentSource),skyProgram=makeProgram(screenVS,skyFS),postProgram=makeProgram(screenVS,postFS);
const meshBuffer=gl.createBuffer(),screenBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const locations=new Map();function loc(p,n){if(!locations.has(p))locations.set(p,new Map());let l=locations.get(p);if(!l.has(n))l.set(n,gl.getUniformLocation(p,n));return l.get(n)}
function uf(p,n,v){gl.uniform1f(loc(p,n),v)}function u2(p,n,x,y){gl.uniform2f(loc(p,n),x,y)}function u3(p,n,x,y,z){gl.uniform3f(loc(p,n),x,y,z)}
function bindTex(p,n,tex,unit){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(loc(p,n),unit)}
function makeTarget(w,h,filter=gl.LINEAR){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);let fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);let r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Grafikpuffer nicht verfügbar');gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {tex,fb,r,w,h}}
function delTarget(t){if(t){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb);gl.deleteRenderbuffer(t.r)}}
function noiseHash(x,z){let a=Math.sin(x*127.1+z*311.7)*43758.5453;return a-Math.floor(a)}
function noise2(x,z){let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (noiseHash(a,b)*(1-u)+noiseHash(a+1,b)*u)*(1-v)+(noiseHash(a,b+1)*(1-u)+noiseHash(a+1,b+1)*u)*v}
function fbm(x,z){let s=0,w=.55;for(let i=0;i<4;i++){s+=w*noise2(x,z);x=x*2.03+10;z=z*2.03-3;w*=.5}return s}
function voronoiDistance(x,y){let a=Math.floor(x),b=Math.floor(y),d1=99,d2=99;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let cx=a+i,cy=b+j,d=Math.hypot(cx+noiseHash(cx,cy)-x,cy+noiseHash(cy+43,cx)-y);if(d<d1){d2=d1;d1=d}else d2=Math.min(d2,d)}return d2-d1}
const mapTexture=gl.createTexture(),M=512,mapBytes=new Uint8Array(M*M*4);
for(let y=0;y<M;y++)for(let x=0;x<M;x++){let i=(x+y*M)*4;mapBytes[i]=Math.round(255*(.48*noiseHash(x,y)+.52*fbm(x*.18,y*.18)));mapBytes[i+1]=Math.round(255*fbm(x*.048,y*.048));mapBytes[i+2]=Math.min(255,Math.round(voronoiDistance(x*.047,y*.047)*760));mapBytes[i+3]=Math.round(255*(.72*noiseHash(x+837,y+114)+.28*noise2(x*.42,y*.42)))}
gl.bindTexture(gl.TEXTURE_2D,mapTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,M,M,0,gl.RGBA,gl.UNSIGNED_BYTE,mapBytes);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
let highQuality=!matchMedia('(pointer:coarse)').matches,sceneTarget=null,reflectionTarget=null,shadowTarget=null,shadowResolution=0;
function qualityChange(){highQuality=!highQuality;const b=document.getElementById('quality');b.textContent=highQuality?'ULTRA':'MOBIL';b.setAttribute('aria-pressed',String(highQuality))}
function setTargets(w,h){let ss=highQuality?2048:1280,rw=Math.max(1,Math.floor(w*(highQuality?.52:.32))),rh=Math.max(1,Math.floor(h*(highQuality?.52:.32)));if(!sceneTarget||sceneTarget.w!==w||sceneTarget.h!==h){delTarget(sceneTarget);sceneTarget=makeTarget(w,h)}if(!reflectionTarget||reflectionTarget.w!==rw||reflectionTarget.h!==rh){delTarget(reflectionTarget);reflectionTarget=makeTarget(rw,rh)}if(!shadowTarget||shadowResolution!==ss){delTarget(shadowTarget);shadowTarget=makeTarget(ss,ss,gl.NEAREST);shadowResolution=ss}}
function target(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.fb:null);gl.viewport(0,0,t?t.w:canvas.width,t?t.h:canvas.height)}
function screen(p){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);let a=gl.getAttribLocation(p,'aXY');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(a)}
function setupMesh(p){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,meshBuffer);for(let [n,size,off] of [['aPos',3,0],['aColor',3,12],['aNormal',3,24],['aMat',1,36]]){let a=gl.getAttribLocation(p,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,40,off)}}
function disableMesh(p){for(let n of ['aPos','aColor','aNormal','aMat'])gl.disableVertexAttribArray(gl.getAttribLocation(p,n))}
function renderPipeline(data,objectStart,ratio,cx,cy,cz,cp,studio=false,rayCars=[]){
 const w=canvas.width,h=canvas.height;setTargets(w,h);const p=meshProgram;setupMesh(p);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 const count=data.length/10;gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 u3(p,'uCam',cx,cy,cz);uf(p,'uAspect',ratio);uf(p,'uPitch',cp);uf(p,'uWorld',world);uf(p,'uHigh',highQuality?1:0);uf(p,'uShadowSize',shadowResolution);uf(p,'uGarage',studio?1:0);let boxes=new Float32Array(16),cs=new Float32Array(16);rayCars.slice(0,4).forEach((v,i)=>{const d=VEHICLE_DIMS[v.model]||VEHICLE_DIMS.sedan;boxes.set([v.x,v.z,d.width*.5,d.length*.5],i*4);cs.set([...v.col,v.model==='truck'?3.5:1.5],i*4)});gl.uniform4fv(loc(p,'uRayBoxes[0]'),boxes);gl.uniform4fv(loc(p,'uRayColors[0]'),cs);uf(p,'uRayCount',Math.min(rayCars.length,highQuality?4:2));
 target(shadowTarget);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);uf(p,'uShadowPass',1);uf(p,'uMirror',1);bindTex(p,'uShadow',mapTexture,0);bindTex(p,'uReflection',mapTexture,1);bindTex(p,'uMaps',mapTexture,2);gl.drawArrays(gl.TRIANGLES,0,count);
 target(reflectionTarget);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);uf(p,'uShadowPass',0);uf(p,'uReflectPass',1);uf(p,'uMirror',-1);u2(p,'uRes',reflectionTarget.w,reflectionTarget.h);bindTex(p,'uShadow',shadowTarget.tex,0);if(count>objectStart)gl.drawArrays(gl.TRIANGLES,objectStart,count-objectStart);disableMesh(p);
 target(sceneTarget);gl.clearColor(.27,.29,.34,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.useProgram(skyProgram);uf(skyProgram,'uAspect',ratio);uf(skyProgram,'uWorld',world);uf(skyProgram,'uPitch',cp);uf(skyProgram,'uHigh',highQuality?1:0);uf(skyProgram,'uGarage',studio?1:0);screen(skyProgram);
 gl.enable(gl.DEPTH_TEST);setupMesh(p);uf(p,'uShadowPass',0);bindTex(p,'uShadow',shadowTarget.tex,0);uf(p,'uReflectPass',0);uf(p,'uMirror',1);u2(p,'uRes',w,h);bindTex(p,'uReflection',reflectionTarget.tex,1);gl.drawArrays(gl.TRIANGLES,0,count);disableMesh(p);
 target(null);gl.disable(gl.DEPTH_TEST);gl.useProgram(postProgram);bindTex(postProgram,'uScene',sceneTarget.tex,0);u2(postProgram,'uPixel',1/w,1/h);uf(postProgram,'uSpeed',mode==='running'&&!studio?speed:0);uf(postProgram,'uGarage',studio?1:0);uf(postProgram,'uHigh',highQuality?1:0);screen(postProgram);
}
