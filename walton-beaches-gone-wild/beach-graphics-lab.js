import * as T from './three.module.min.js';
import {makeLabPeople} from './beach-people-lab.js?v=2';
import {RGBELoader} from './RGBELoader.js';
import {createSheriffTruck} from './sheriff-prototype-model.js?v=5';
import {makeBeachProps} from './beach-prop-models.js?v=2';
import {batchStaticMeshes} from './vehicle-batching.js';
import {makeBeachGulls} from './beach-v2-gulls.js?v=1';
const $=id=>document.getElementById(id), PI=Math.PI,clamp=T.MathUtils.clamp,time={value:0};
const scene=new T.Scene();scene.background=new T.Color(0xadddef);scene.fog=new T.FogExp2(0xa9cbd9,.0027);
const compact=innerWidth<650||(typeof location!=='undefined'&&new URLSearchParams(location.search).has('lite'));
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
const maxPixelRatio=Math.min(devicePixelRatio,compact?1.0:1.25);let pixelRatio=maxPixelRatio;renderer.setPixelRatio(pixelRatio);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;$('stage').appendChild(renderer.domElement);
const camera=new T.PerspectiveCamera(57,1,.07,950);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const loader=new T.TextureLoader();
function tex(url,repeat=1,color=false){const m=loader.load(url);m.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(repeat,repeat);m.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return m}
const sun=new T.DirectionalLight(0xfff5e5,2.45);sun.position.set(-11,20,7);sun.target.position.set(6,0,0);sun.castShadow=true;sun.shadow.mapSize.set(compact?768:1536,compact?768:1536);sun.shadow.camera.left=-26;sun.shadow.camera.right=26;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;sun.shadow.camera.near=1;sun.shadow.camera.far=80;sun.shadow.bias=-.00014;sun.shadow.normalBias=.015;sun.shadow.radius=2;scene.add(sun,sun.target,new T.HemisphereLight(0xc8e5ff,0xc6b99e,.58));
new RGBELoader().load('/assets/lab/daylight.hdr',hdr=>{hdr.mapping=T.EquirectangularReflectionMapping;const p=new T.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(hdr).texture;scene.environmentIntensity=.40;p.dispose();hdr.dispose()},undefined,e=>console.warn('HDR fallback',e));
const skyReady={value:0},sky=loader.load('/assets/sky.webp',()=>skyReady.value=1);
sky.colorSpace=T.SRGBColorSpace;
const skySphere=new T.Mesh(new T.SphereGeometry(820,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{photo:{value:sky},ready:skyReady},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform sampler2D photo;uniform float ready;void main(){vec3 d=normalize(w-cameraPosition);float h=max(0.,d.y);vec3 c=mix(vec3(.62,.82,.94),vec3(.075,.35,.75),pow(h,.7));vec2 uv=vec2(fract(.55+atan(d.x,-d.z)/6.283185),clamp(.405+asin(clamp(d.y,-1.,1.))*.82,0.0,1.0));c=mix(c,texture2D(photo,uv).rgb,ready);gl_FragColor=vec4(c,1.);#include <colorspace_fragment>}`.replace(';#include',';\n#include').replace('fragment>}','fragment>\n}')}));skySphere.renderOrder=-10;scene.add(skySphere);
// Sloping tidal sand and actual irregular dunes, in meters.
// Wind-scoured white sand, a shallow tidal slope and two uneven dune ridges.
const clamp01=x=>Math.max(0,Math.min(1,x));
function ground(x,z){
 let y=x<0?Math.max(-4,x*.135):-.115*Math.exp(-x*.63);
 if(x>2)y+=.013*Math.sin(z*1.7+x*.8)+.009*Math.sin(x*7+z*.36)+.023*Math.sin(x*.42+z*.19);
 const inland=x-25.8,ridge=32.5+.8*Math.sin(z*.105)+.45*Math.sin(z*.24);
 const d=Math.max(0,1-Math.abs(x-ridge)/8.1);
 const d2=Math.max(0,1-Math.abs(x-41-.6*Math.cos(z*.18))/7.5);
 if(inland>0)y+=clamp01(inland/2.5)*(Math.pow(d,1.55)*(2.35+.62*Math.sin(z*.13)+.28*Math.cos(z*.38))+Math.pow(d2,1.7)*(1.65+.32*Math.sin(z*.21)));
 return y;
}
const dry=tex('/assets/dry-sand.webp',1,true),normal=tex('/assets/lab/sand-normal.webp',1),wet=tex('/assets/lab/wet-albedo.webp',1,true),rough=tex('/assets/lab/sand-rough.webp',1),micro=tex('/assets/lab/sand-albedo.webp',1,true);
const g=new T.PlaneGeometry(83,390,compact?95:145,compact?180:260).rotateX(-PI/2),p=g.attributes.position,uv=g.attributes.uv;
for(let i=0;i<p.count;i++){const x=p.getX(i)+9,z=p.getZ(i);p.setX(i,x);p.setY(i,ground(x,z));uv.setXY(i,x*.48,z*.48)}g.computeVertexNormals();
const noise=`float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.54+n(p*2.1)*.27+n(p*4.2)*.13+n(p*8.5)*.06;}`;
const contact={value:new T.Vector2(5.5,6)},heading={value:0};
const sandMat=new T.MeshStandardMaterial({map:dry,normalMap:normal,normalScale:new T.Vector2(.65,.65),roughnessMap:rough,roughness:1,metalness:0,color:0xf0e9de,envMapIntensity:.32});
sandMat.onBeforeCompile=s=>{
 s.uniforms.wet={value:wet};s.uniforms.micro={value:micro};s.uniforms.carContact=contact;s.uniforms.carHeading=heading;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 worldSand;').replace('#include <begin_vertex>','#include <begin_vertex>\nworldSand=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 worldSand;uniform sampler2D wet;uniform sampler2D micro;uniform vec2 carContact;uniform float carHeading;'+noise).replace('#include <map_fragment>',`#include <map_fragment>
 vec2 u=worldSand.xz;
 float wetness=1.-smoothstep(.30,3.55,u.x+.21*sin(u.y*.73)+.12*fb(u*.8));
 vec3 damp=texture2D(wet,u*.44).rgb;
 vec3 grit=texture2D(micro,u*1.7).rgb;
 float macro=fb(u*.20),dist=length(worldSand-cameraPosition);
 diffuseColor.rgb*=.88+.17*macro;
 diffuseColor.rgb*=.88+.36*grit;
 diffuseColor.rgb=mix(diffuseColor.rgb,damp*.63+vec3(.085,.065,.045),wetness*.83);
 // subtle old tire paths, broken up and softened by wind; grooves fade into the surf
 float bend=5.25+.33*sin(u.y*.063)+.14*sin(u.y*.22);
 float trackX=abs(abs(u.x-bend)-.96);
 float track=(1.-smoothstep(.07,.22,trackX))*(.34+.66*fb(u*vec2(1.3,.19)));
 float tread=.50+.5*sin(u.y*25.+u.x*11.);
 diffuseColor.rgb*=1.-track*(.095+.07*tread)*(1.-wetness)*(.32+.68*smoothstep(.12,.65,macro));
 // Small areas of granular sand and strand-line debris rather than tiled white.
 diffuseColor.rgb*=1.-.07*smoothstep(.65,.9,fb(u*vec2(3.,1.1)))*(1.-wetness);
 vec2 delta=u-carContact;float angle=carHeading;vec2 local=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*delta;
 float occlusion=exp(-pow(local.x/1.12,4.)-pow(local.y/2.4,4.));
 diffuseColor.rgb*=1.-occlusion*.32;
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.52,1.-smoothstep(.25,3.3,worldSand.x));')
};
sandMat.customProgramCacheKey=()=> 'walton-lab-sand-2';
const beach=new T.Mesh(g,sandMat);beach.receiveShadow=true;scene.add(beach);
// Use the original photographic water atlas for real irregular caustics / foam,
// alongside animated wave geometry, directional reflected sunlight and surf.
const waterAtlas=tex('/assets/surfaces.webp',1,false),swimWake={value:new T.Vector2(-1000,-1000)};
const wave=`float wave(vec2 p){float a=smoothstep(.10,2.5,-p.x);float f=1.-smoothstep(22.,31.,-p.x);return a*f*(.11*sin(p.x*1.82-t*2.18+sin(p.y*.32)*.85)+.035*sin(p.x*3.65+p.y*.78-t*3.4)+.018*sin(p.x*6.2-p.y*1.18-t*4.7));}`;
const waterMat=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:{t:time,atlas:{value:waterAtlas},swimWake},vertexShader:`uniform float t;varying vec3 w; ${wave} void main(){w=(modelMatrix*vec4(position,1.)).xyz;float edgeOffset=.42+.26*sin(t*1.28+w.z*.19)+.10*sin(w.z*.86-t*.83);float bed=w.x<0.?max(-4.,w.x*.135):-.115*exp(-w.x*.63);w.y=max(bed+.024,-.075+wave(w.xz)+.06*exp(-pow((w.x-edgeOffset)/.86,2.)));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`uniform float t;uniform sampler2D atlas;uniform vec2 swimWake;varying vec3 w;${noise}${wave}
vec2 tiled(vec2 x){return fract(x);}
vec3 sampleAqua(vec2 uv){return texture2D(atlas,vec2(.008,.008)+tiled(uv)*.484).rgb;}
float sampleFoam(vec2 uv){return texture2D(atlas,vec2(.508,.008)+tiled(uv)*.484).r;}
void main(){
 vec2 p=w.xz;float d=max(0.,-p.x);
 float edge=.42+.26*sin(t*1.28+p.y*.19)+.10*sin(p.y*.86-t*.83)+.16*(fb(p*.85)-.5);
 if(p.x>edge)discard;
 float e=.075;vec3 N=normalize(vec3(wave(p-vec2(e,0))-wave(p+vec2(e,0)),2.*e,wave(p-vec2(0,e))-wave(p+vec2(0,e))));
 vec2 r=p*vec2(1.8,2.8);
 float f1=fb(r+vec2(-t*.42,t*.08)),f2=fb(r*.71+vec2(t*.16,-t*.18));
 N=normalize(N+vec3((f1-.5)*.22,0.,(f2-.5)*.19));
 vec3 V=normalize(cameraPosition-w),light=normalize(vec3(-.49,.84,.3));
 float fres=pow(1.-clamp(dot(V,N),0.,1.),4.5),spec=pow(max(0.,dot(reflect(-light,N),V)),85.);
 vec3 shallow=vec3(.45,.80,.68),middle=vec3(.035,.54,.45),deep=vec3(.015,.26,.35);
 vec3 col=mix(shallow,middle,smoothstep(.1,11.,d));col=mix(col,deep,smoothstep(15.,125.,d));
 float flow=p.x*1.85-t*2.12+sin(p.y*.25)*.9+fb(p*.34)*1.2;
 vec2 aUV=p*.21+vec2(-t*.069,.015*t)+vec2(.041*sin(flow),.025*sin(p.x*1.1-t*.68));
 vec3 aqua=sampleAqua(aUV),aqua2=sampleAqua(p*.14+vec2(-t*.05,-t*.011));
 float detail=clamp((aqua.g*.60+aqua2.g*.40-.58)*1.5,-.32,.38);
 col+=vec3(.36,.65,.53)*detail*(1.-smoothstep(5.,55.,d));
 col+=(f1-.5)*vec3(.07,.12,.11);
 col+=.035*sin(flow)*vec3(.35,.94,.87)*(1.-smoothstep(10.,55.,d));
 vec3 reflection=mix(vec3(.38,.64,.73),vec3(.58,.76,.83),.3+f2*.24);
 col=mix(col,reflection,fres*.32);col+=spec*.58;
 float crest=sin(flow+.13);
 float breaker=smoothstep(.89,.993,crest)*smoothstep(.45,1.8,d)*(1.-smoothstep(4.5,12.,d));
 float lace=smoothstep(.40,.77,sampleFoam(p*.42+vec2(t*.041,-t*.008)));
 lace=mix(lace,smoothstep(.41,.72,fb(p*vec2(8.,11.)+vec2(-t*.3,t*.1))),.35);
 float fragmented=smoothstep(.36,.61,fb(p*vec2(.5,1.3)+t*.04));
 float wash=(1.-smoothstep(.025,.34,abs(p.x-edge+.12*fb(p*5.))))*(.40+.8*lace);
 float froth=clamp(breaker*(.38+.62*lace)*fragmented*.86+wash,0.,1.);
 vec2 fromSwim=p-swimWake;
 float wakeDist=length(fromSwim*vec2(1.65,.75));
 float wake=(1.-smoothstep(.20,1.3,wakeDist))*smoothstep(.20,.40,wakeDist)*(.45+.55*lace);
 float pulse=.5+.5*sin(wakeDist*18.-t*5.2);
 froth=clamp(froth+wake*pulse*.44,0.,1.);
 col=mix(col,vec3(.98,.99,.97),froth);
 float haze=smoothstep(80.,800.,length(w-cameraPosition));col=mix(col,vec3(.30,.56,.65),haze*.60);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`});
const nearWater=new T.Mesh(new T.PlaneGeometry(34,390,compact?51:92,compact?180:330).rotateX(-PI/2).translate(-16,0,0),waterMat);scene.add(nearWater);
// The distant water shares the same shader but does not spend vertices on surf.
const seaFar=new T.Mesh(new T.PlaneGeometry(742,1800,11,38).rotateX(-PI/2).translate(-404,0,0),waterMat);scene.add(seaFar);
for(const side of [-1,1]){const endSea=new T.Mesh(new T.PlaneGeometry(34,705,12,14).rotateX(-PI/2).translate(-16,0,side*547.5),waterMat);scene.add(endSea);}
// Sea oats grow in dense irregular patches. Curved blades, small branching
// seed spikes and a gentle synchronized breeze give the dune a natural silhouette.
let seed=9124;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const verts=[],cols=[],indices=[],oatPositions=[],oatColors=[];
const pathZ=[-48,-6,41];
const clumps=compact?510:850;
for(let i=0;i<clumps;i++){
 const cz=-125+rand()*250,cx=26.9+rand()*12.4;
 if(pathZ.some(z=>Math.abs(z-cz)<1.1))continue;
 // patches of open sand between taller clumps
 const patch=.58+.21*Math.sin(cz*.32+cx*1.1)+.2*Math.cos(cz*.63-cx*.76);if(rand()>patch+.19)continue;
 const baseHeight=.40+rand()*.65,bladeCount=compact?10:16;
 for(let j=0;j<bladeCount;j++){
 let x=cx+(rand()-.5)*1.12,z=cz+(rand()-.5)*1.18,y=ground(x,z);const h=baseHeight*(.55+rand()*.66),a=rand()*PI*2,width=.015+rand()*.019,lean=.20+rand()*.49;
 let c=new T.Color().setHSL(.115+rand()*.105,.32+rand()*.30,.22+rand()*.20);let start=verts.length/3;
 for(let k=0;k<6;k++){const t=k/5,dx=Math.cos(a)*lean*t*t,dz=Math.sin(a)*lean*t*t,wid=width*(1-t*.95);for(let side of [-1,1]){verts.push(x+dx+Math.sin(a)*wid*side,y+h*t,z+dz-Math.cos(a)*wid*side);cols.push(c.r,c.g,c.b)}if(k<5){let q=start+2*k;indices.push(q,q+1,q+2,q+1,q+3,q+2)}}
 if(j<3){oatPositions.push(x+Math.cos(a)*lean,y+h,z+Math.sin(a)*lean,a,h);oatColors.push(new T.Color().setHSL(.115+rand()*.035,.40,.38+rand()*.16))}
 }
}
const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));grassGeo.setAttribute('color',new T.Float32BufferAttribute(cols,3));grassGeo.setIndex(indices);grassGeo.computeVertexNormals();
const grassMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
grassMat.onBeforeCompile=s=>{s.uniforms.breeze=time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float breeze;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.012*sin(breeze*2.1+position.z*.44)*sin(position.y*2.0);')};grassMat.customProgramCacheKey=()=> 'walton-lab-grass-2';
const grass=new T.Mesh(grassGeo,grassMat);grass.castShadow=false;grass.receiveShadow=true;scene.add(grass);
const oatGeo=new T.SphereGeometry(1,5,4),oatMat=new T.MeshStandardMaterial({color:0xc6ae68,roughness:1});
const oats=new T.InstancedMesh(oatGeo,oatMat,oatPositions.length/5*3);const dummy=new T.Object3D();let oi=0;
for(let i=0;i<oatPositions.length;i+=5){const [x,y,z,a,h]=oatPositions.slice(i,i+5);for(let j=0;j<3;j++){dummy.position.set(x+Math.cos(a)*.032*j,y-.03+j*.055,z+Math.sin(a)*.032*j);dummy.scale.set(.029,.073,.021);dummy.rotation.set(.27*Math.sin(a),a,.23*Math.cos(a));dummy.updateMatrix();oats.setMatrixAt(oi,dummy.matrix);oats.setColorAt(oi++,oatColors[i/5])}}
oats.instanceMatrix.needsUpdate=true;scene.add(oats);
// Beach cottage kit: detailed lap siding, standing-seam metal roofs,
// framed sash windows, shaded porches, railings, stairs and timber walkovers.
function architecturalMaterial(color,kind){
 const m=new T.MeshStandardMaterial({color,roughness:kind==='roof'?.63:.86,metalness:kind==='roof'?.13:0});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 archWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\narchWorld=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 archWorld;'+noise).replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=archWorld;
 ${kind==='siding'?`float joint=fract(p.y*6.4);float seam=smoothstep(.0,.034,joint)*(1.-smoothstep(.92,.995,joint));diffuseColor.rgb*=.77+.23*seam;diffuseColor.rgb*=.96+.08*fb(p.xz*2.+vec2(p.y*2.,0.));`:kind==='roof'?`float seam=1.-smoothstep(.025,.08,abs(fract(p.z*2.35)-.50));diffuseColor.rgb*=.91+.15*seam+.05*fb(p.xz*2.);`:`float grain=fb(vec2(p.x*17.+p.z*15.,p.y*1.3));diffuseColor.rgb*=.78+.34*grain;`}
 `);
 };m.customProgramCacheKey=()=> 'walton-architecture-'+kind;return m;
}
const wood=architecturalMaterial(0xb1a28b,'wood'),deck=architecturalMaterial(0xa29884,'wood'),trim=new T.MeshStandardMaterial({color:0xf0ecdf,roughness:.79}),windowFrame=new T.MeshStandardMaterial({color:0xd0d6d0,roughness:.77}),glass=new T.MeshPhysicalMaterial({color:0x254958,roughness:.17,metalness:.25,clearcoat:.7,envMapIntensity:.95}),interior=new T.MeshStandardMaterial({color:0x273b3b,roughness:1});
function box(parent,w,h,d,x,y,z,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function beam(parent,a,b,w,m,d=w){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=box(parent,w,v.length(),d,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,m);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function endGable(parent,x,h,z,half,peak,m){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([x,h,z-half,x,h,z+half,x,h+peak,z],3));q.computeVertexNormals();const mesh=new T.Mesh(q,m);mesh.material.side=T.DoubleSide;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)}
const houseColors=[0x9bb5b8,0xd4d0ba,0xc1d1d4,0xbfc4b3,0x9eacbb,0xe0d1bc,0xa5bcbc];
const roofColors=[0x6c858b,0x777b78,0x84989f];
const houses=[-111,-78,-48,-20,10,41,76,109];
function makeHouse(z,i){
 const H=new T.Group();const bx=37.8+(i%3)*1.4;H.position.set(bx,.10,z);scene.add(H);let W=7.0+(i%3)*.5,D=10.2+(i%2)*1.1,F=2.6+(i%3)*.23,base=3.05+(i%2)*.42,floors=(i===1||i===4)?3:2;
 const siding=architecturalMaterial(houseColors[i%houseColors.length],'siding'),roof=architecturalMaterial(roofColors[i%3],'roof');
 const face=-W/2;const porchX=face-1.1,porchD=D+.4;
 for(const x of [face+.4,0,W/2-.4])for(const q of [-D/2+.5,0,D/2-.5]){box(H,.32,base,.32,x,base/2,q,wood);box(H,.52,.45,.52,x,.25,q,deck)}
 for(const q of [-D/2+.5,D/2-.5]){beam(H,[face-.1,.7,q],[face-.1,base-.25,q*.38],.17,wood);}
 box(H,W+.35,.32,D+.25,0,base,0,deck);
 function windowAt(y,z,w=1.1,h=1.7){
  box(H,.10,h+.22,w+.24,face-.04,y,z,trim);box(H,.12,h,w,face-.11,y,z,interior);
  box(H,.13,h-.10,w-.10,face-.16,y,z,glass);
  box(H,.19,.10,w+.22,face-.21,y-h/2,z,trim);box(H,.17,.061,w,face-.22,y,z,windowFrame);box(H,.17,h,.045,face-.22,y,z,windowFrame);
 }
 for(let f=0;f<floors;f++){
  const y=base+.22+f*F;box(H,W,F,D,0,y+F/2,0,siding);box(H,W+.12,.13,D+.10,0,y+.04,0,trim);
  // Corner boards and side windows make this a finished house from the road / water.
  for(const side of [-1,1])for(const q of [-1,1])box(H,.11,F,.14,side*(W/2+.04),y+F/2,q*(D/2-.04),trim);
  for(const q of [-D*.32,0,D*.32])windowAt(y+1.17,q,q===0?1.36:1.12,1.73);
  for(const side of [-1,1])for(const xx of [-W*.25,W*.27]){
   box(H,1.24,1.52,.12,xx,y+1.28,side*(D/2+.035),trim);box(H,1.02,1.31,.15,xx,y+1.28,side*(D/2+.09),glass);box(H,.049,1.31,.17,xx,y+1.28,side*(D/2+.16),windowFrame);
  }
  // Deck edges, floor boards, support posts and vertical white railings.
  box(H,2.26,.20,porchD,porchX,y-.03,0,deck);box(H,.20,.27,porchD+.06,face-2.16,y-.04,0,trim);
  for(let q=-porchD/2+.14;q<porchD/2;q+=.18)box(H,2.17,.035,.16,porchX,y+.09,q,wood);
  for(const q of [-porchD/2+.12,-porchD/6,porchD/6,porchD/2-.12]){box(H,.15,F,.15,face-2.13,y+F/2,q,trim);box(H,.22,.16,.22,face-2.13,y+.15,q,trim)}
  for(let q=-porchD/2+.30;q<porchD/2-.1;q+=.28)box(H,.045,.84,.047,face-2.13,y+.56,q,trim);
  box(H,.09,.09,porchD,face-2.13,y+1.00,0,trim);box(H,.055,.06,porchD,face-2.13,y+.15,0,trim);
  for(const side of [-1,1]){for(let x=face-2.05;x<face-.06;x+=.27)box(H,.045,.84,.045,x,y+.56,side*(porchD/2-.1),trim);box(H,2.13,.09,.09,porchX,y+1,side*(porchD/2-.1),trim)}
 }
 const top=base+.22+floors*F;
 // Roof ridge runs along the beach-depth axis. Triangular gable ends have actual walls.
 const rise=1.52+(i%3)*.20, half=D/2+.43, slant=Math.hypot(half,rise),angle=Math.atan2(rise,half);
 endGable(H,face,top,0,D/2,rise,siding);endGable(H,W/2,top,0,D/2,rise,siding);
 for(const side of [-1,1]){
  const o=box(H,W+.9,.20,slant,0,top+rise*.5,side*half*.5,roof);o.rotation.x=side*angle;
  const fascia=box(H,W+1.0,.27,.12,0,top+.01,side*half,trim);
  beam(H,[face-.48,top,side*half],[face-.48,top+rise,0],.12,trim);
 }
 box(H,W+1.0,.14,.18,0,top+rise,0,roof);
 // Separate sloped porch awning to give the top story genuine shade and depth.
 const awning=box(H,2.7,.15,porchD+.38,face-1.13,top-.14,0,roof);awning.rotation.z=.11;
 for(const q of [-D/2+.3,D/2-.3]){box(H,.22,.23,.22,face-2.13,top-.26,q,trim);}
 // Gable attic vent, lintel and side access stair.
 box(H,.12,.66,.84,face-.075,top+.46,0,trim);box(H,.15,.48,.67,face-.16,top+.46,0,interior);for(let k=0;k<4;k++)box(H,.17,.035,.67,face-.19,top+.27+.11*k,0,trim);
 const stairZ=D/2+.8;
 for(let k=0;k<16;k++){let xx=face-3.7+k*.33,yy=.22+k*(base/16);box(H,.33,.11,1.2,xx,yy,stairZ,wood);if(k%4===0)for(const ss of [-1,1])box(H,.075,.88,.075,xx,yy+.42,stairZ+ss*.54,wood)}
 for(const ss of [-1,1])beam(H,[face-3.7,1.05,stairZ+ss*.54],[face-3.7+15*.33,base+1.04,stairZ+ss*.54],.09,wood);
 batchStaticMeshes(T,H);
}
houses.forEach(makeHouse);
// Small stands of native palms on the landward side of the dunes, not on
// the protected foredune. Real feathered fronds and bark rings cast shadows.
const palmBark=architecturalMaterial(0x81766b,'wood'),palmLeaves=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
function palm(x,z,h){
 const P=new T.Group();P.position.set(x,ground(x,z),z);scene.add(P);
 const top=new T.Vector3(.30,h,.18);
 const path=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.04,h*.35,-.08),new T.Vector3(.18,h*.72,.06),top]);
 const trunk=new T.Mesh(new T.TubeGeometry(path,15,.16,7,false),palmBark);trunk.castShadow=true;P.add(trunk);
 for(let j=0;j<13;j++){const q=path.getPointAt((j+.4)/13);const ring=new T.Mesh(new T.CylinderGeometry(.168,.176,.045,7),palmBark);ring.position.copy(q);P.add(ring)}
 const pp=[],cc=[],ix=[];let k=0;
 for(let n=0;n<13;n++){
  let a=n*PI*2/13+(rand()-.5)*.38,L=1.7+rand()*.8,arch=.53+rand()*.35;
  const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),perp=new T.Vector3(-Math.sin(a),0,Math.cos(a));
  const point=t=>top.clone().addScaledVector(dir,L*t).add(new T.Vector3(0,Math.sin(t*PI)*arch-.47*t*t,0));
  const c=new T.Color().setHSL(.20+rand()*.06,.42,.24+rand()*.11);
  for(let j=1;j<10;j++){const t=j/10,base=point(t),end=(.39+.22*Math.sin(t*PI))*(1.-t*.63);for(const sign of [-1,1]){
   const tip=base.clone().addScaledVector(perp,end*sign).addScaledVector(dir,.20+.17*t).add(new T.Vector3(0,-.11-.22*t,0));
   const mid=base.clone().lerp(tip,.54).addScaledVector(dir,.056).add(new T.Vector3(0,.04,0));
   const mid2=mid.clone().addScaledVector(dir,-.11);
   for(const v of [base,mid,tip,mid2]){pp.push(v.x,v.y,v.z);cc.push(c.r,c.g,c.b)}
   ix.push(k,k+1,k+2,k,k+2,k+3);k+=4;
  }}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));geo.setIndex(ix);geo.computeVertexNormals();const crown=new T.Mesh(geo,palmLeaves);crown.castShadow=true;P.add(crown);batchStaticMeshes(T,P);
}
for(const [x,z,h] of [[40,-98,5.5],[40,-62,6.5],[39,-36,5.6],[39,-5,6.7],[40,25,6.3],[39,59,5.6],[40,93,6.4]])palm(x,z,h);
// Raised walkovers cross the dune on timber pilings, with actual stairs and rails.
for(const z of pathZ){
 const B=new T.Group();scene.add(B);const points=[];
 for(let i=0;i<41;i++){const x=25.3+i*.36,y=Math.max(.14,ground(x,z)+.17);box(B,.35,.09,1.65,x,y,z,deck);points.push([x,y]);
 if(i%4===0){for(const side of [-1,1]){const zg=z+side*.78,gnd=ground(x,z);box(B,.10,y-gnd+1.0,.10,x,gnd+(y-gnd+1.)/2,zg,wood);if(i>0){let [px,py]=points[i-4];beam(B,[px,py+.98,zg],[x,y+.98,zg],.075,wood);beam(B,[px,py+.48,zg],[x,y+.48,zg],.055,wood)}}}}
 batchStaticMeshes(T,B);
}
// Low drifted sand clumps, sea-shell fragments and a few bleached timber pieces.
const shellGeo=new T.SphereGeometry(1,6,4),shellMat=new T.MeshStandardMaterial({color:0xe9dfcb,roughness:.92}),shells=new T.InstancedMesh(shellGeo,shellMat,compact?180:360);
for(let i=0;i<shells.count;i++){let x=1.6+rand()*7.8,z=-95+rand()*190;dummy.position.set(x,ground(x,z)+.013,z);dummy.scale.set(.014+rand()*.033,.008+rand()*.009,.018+rand()*.033);dummy.rotation.y=rand()*PI;dummy.updateMatrix();shells.setMatrixAt(i,dummy.matrix);shells.setColorAt(i,new T.Color().setHSL(.08+rand()*.07,.12,.50+rand()*.25))}shells.instanceMatrix.needsUpdate=true;scene.add(shells);
// Props, vehicle and rigged character movement.
const props=makeBeachProps(T);function addProp(o,x,z,yaw=0){o.position.set(x,ground(x,z)+.015,z);o.rotation.y=yaw;batchStaticMeshes(T,o);scene.add(o);return o}
addProp(props.sign('welcome'),10.8,2.0,0);for(const [x,z,color] of [[10.5,-5.8,'blue'],[16,-16.0,'orange'],[11.4,18,'blue'],[21,2,'blue'],[14,-32,'orange'],[17,-49,'blue'],[12,-62,'blue'],[20,36,'orange'],[16,55,'blue']]){addProp(props.umbrella(color),x,z);addProp(props.chair('portable',color),x-.3,z-.65,PI/2);addProp(props.chair('portable',color),x-.3,z+.5,PI/2);addProp(props.cooler(),x+.5,z+1.0)}
addProp(props.towel('pink'),9,-3,.4);addProp(props.castle(),8.7,-12,.4);
const truck=createSheriffTruck(T,'sheriff');scene.add(truck.root);truck.root.position.set(5.5,0,6);
const crowd=makeLabPeople(scene,ground,{mobile:compact});
const people=crowd.people,loadErrors=crowd.errors;
$('status').hidden=true;
crowd.ready.then(()=>{if(loadErrors.length)console.warn('Some character assets were unavailable',loadErrors);$('people').disabled=!people.length;});
const gulls=makeBeachGulls(T,scene,-48,45);let shoreCount=0,airCount=0;for(let i=gulls.birds.length-1;i>=0;i--){const b=gulls.birds[i],keep=b.permanent?airCount++<5:shoreCount++<5;if(!keep){scene.remove(b.root);gulls.birds.splice(i,1)}}
let player={x:5.5,z:6,yaw:0,speed:0,wheel:0},auto=false,camMode=0,subject=-1,orbit=0,drag=null;const keys=new Set();
function reset(){player={x:5.5,z:6,yaw:0,speed:0,wheel:0};auto=false;orbit=0;camMode=0;subject=-1;$('camera').textContent='Camera: follow';$('people').textContent='View people';$('hint').textContent='WASD / arrows · Space to toggle auto · Drag to orbit';syncAuto()}
function syncAuto(){$('auto').setAttribute('aria-pressed',String(auto));$('auto').textContent=auto?'Auto drive ON':'Auto drive'}
let jumpCamera=false;
function toggle(){if(camMode===3){camMode=0;$('camera').textContent='Camera: follow';$('people').textContent='View people';$('hint').textContent='WASD / arrows · Space to toggle auto · Drag to orbit';}auto=!auto;syncAuto()}
$('auto').onclick=toggle;$('reset').onclick=reset;
$('camera').onclick=()=>{camMode=camMode===3?0:(camMode+1)%3;orbit=0;$('camera').textContent=['Camera: follow','Camera: side','Camera: shoreline'][camMode];$('people').textContent='View people';$('hint').textContent='WASD / arrows · Space to toggle auto · Drag to orbit';};
$('people').onclick=()=>{if(!people.length)return;subject=(subject+1)%people.length;camMode=3;auto=false;player.speed=0;orbit=0;jumpCamera=true;syncAuto();$('camera').textContent='Back to driving';$('people').textContent='Next person';$('hint').textContent=people[subject].spec.name+' · '+(subject+1)+' of '+people.length+' · Drag to orbit';};

const kmap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};addEventListener('keydown',e=>{const k=kmap[e.key]||e.key.toLowerCase();if(['w','s','a','d',' '].includes(k)){e.preventDefault();if(k===' '&&!e.repeat)toggle();else keys.add(k)}});addEventListener('keyup',e=>keys.delete(kmap[e.key]||e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,o:orbit};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(drag)orbit=drag.o+(e.clientX-drag.x)*.005});for(const ev of ['pointerup','pointercancel'])renderer.domElement.addEventListener(ev,()=>drag=null);
let tm=0,last=performance.now(),frames=0;const target=new T.Vector3(),desired=new T.Vector3();
function step(dt){
 tm+=dt;time.value=tm;const go=keys.has('s')?-1:keys.has('w')||auto?1:0;const v=go>0?5.8:go<0?-2.7:0;
 player.speed=T.MathUtils.lerp(player.speed,v,1-Math.exp(-dt*(go?2.0:3.1)));
 let steering=(keys.has('a')?1:0)-(keys.has('d')?1:0);player.yaw+=steering*dt*Math.min(Math.abs(player.speed)*.28,.85)*(player.speed<0?-1:1);
 player.x=clamp(player.x-Math.sin(player.yaw)*player.speed*dt,.1,25.1);player.z-=Math.cos(player.yaw)*player.speed*dt;
 if(player.z<-39)player.z=36;if(player.z>39)player.z=-36;player.wheel+=player.speed*dt/.45;contact.value.set(player.x,player.z);heading.value=player.yaw;
 truck.root.position.set(player.x,ground(player.x,player.z)+.02,player.z);truck.root.rotation.y=player.yaw;truck.pose({wheelPhase:player.wheel,steer:steering*.33,heave:.014*Math.sin(tm*8)*Math.min(1,Math.abs(player.speed)),roll:steering*.011});
 const watching=camMode===3&&people[subject]?people[subject]:null;
 crowd.update(tm,dt,watching?{x:watching.x,z:watching.z}:player,watching?subject:-1,pixelRatio/maxPixelRatio);
 const swimmer=people.find(p=>p.role==='swim');if(swimmer)swimWake.value.set(swimmer.x+Math.sin(swimmer.yaw)*.65,swimmer.z+Math.cos(swimmer.yaw)*.65);

 gulls.update(tm,dt,player,true);
 if(watching){
  const yaw=watching.yaw+.50+orbit,height=watching.height*watching.root.scale.y;
  const swimming=watching.role==='swim',sitting=watching.role==='sit',distance=swimming?3.6:2.85;
  const tx=watching.x+(swimming?Math.sin(watching.yaw)*height*.43:0),tz=watching.z+(swimming?Math.cos(watching.yaw)*height*.43:0);
  target.set(tx,watching.root.position.y+(swimming?.12:sitting?.55:height*.49),tz);
  desired.set(tx+Math.sin(yaw)*distance,watching.root.position.y+(swimming?2.5:sitting?1.12:height*.78),tz+Math.cos(yaw)*distance);
  sun.position.set(watching.x-11,20,watching.z+7);sun.target.position.set(watching.x,0,watching.z);
 }else{
  const yaw=player.yaw+orbit,off=camMode===0?new T.Vector3(1.1,3.15,8.5):camMode===1?new T.Vector3(7.9,2.7,2.7):new T.Vector3(-5.6,2.14,6.4);off.applyAxisAngle(new T.Vector3(0,1,0),yaw);
  desired.copy(truck.root.position).add(off);target.copy(truck.root.position).add(camMode===0?new T.Vector3(0,1.1,-8).applyAxisAngle(new T.Vector3(0,1,0),player.yaw):new T.Vector3(0,.85,-.95));
  sun.position.set(player.x-11,20,player.z+7);sun.target.position.set(player.x+1,0,player.z-4);
 }
 camera.position.lerp(desired,frames===0||jumpCamera?1:1-Math.exp(-dt*6));jumpCamera=false;camera.lookAt(target);$('speed').textContent=Math.round(Math.abs(player.speed)*2.237);
}
let perfElapsed=0,perfFrames=0,stableWindows=0,contextLost=false;
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;$('status').hidden=false;$('status').textContent='Graphics paused. Reconnecting the renderer…';});
renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;pixelRatio=Math.max(.60,Math.min(pixelRatio,.75));renderer.setPixelRatio(pixelRatio);resize();$('status').hidden=true;});

function frame(now){const elapsed=Math.max(.001,(now-last)/1000);last=now;const dt=Math.min(.065,elapsed);
 if(!document.hidden&&!contextLost){step(dt);renderer.render(scene,camera);frames++;perfElapsed+=Math.min(1.5,elapsed);perfFrames++;
  if(perfElapsed>=1.8&&perfFrames>=3){const rate=perfFrames/perfElapsed;
   if(rate<25&&pixelRatio>.60){pixelRatio=Math.max(.60,pixelRatio*.78);renderer.setPixelRatio(pixelRatio);resize();stableWindows=0}
   else if(rate>54&&pixelRatio<maxPixelRatio){if(++stableWindows>=3){pixelRatio=Math.min(maxPixelRatio,pixelRatio*1.10);renderer.setPixelRatio(pixelRatio);resize();stableWindows=0}}
   else stableWindows=0;perfElapsed=0;perfFrames=0;
  }
 }requestAnimationFrame(frame)
}requestAnimationFrame(frame);
window.__waltonGraphics={scene,renderer,camera,people,get player(){return {...player}},get loaded(){return crowd.loaded},loadErrors,step,get frames(){return frames},reset};
