// V2 retains the original game's photographic sky and sand/surf atlas,
// with a full-width extended course, real landscaped dunes and live shadows.
import {batchStaticMeshes} from './vehicle-batching.js';
import {createDigHole,holeCutGLSL} from './beach-hole.js';
export function createV2World(T,renderer){
 const scene=new T.Scene(),clock={value:0},pi=Math.PI;
 scene.background=new T.Color(0x9fd7e8);scene.fog=new T.FogExp2(0xd1e9ed,.0043);
 const loader=new T.TextureLoader();
 const texReady={value:0},skyReady={value:0};
 const atlas=loader.load('/assets/surfaces.webp',()=>texReady.value=1);atlas.colorSpace=T.NoColorSpace;atlas.anisotropy=8;
 const skyMap=loader.load('/assets/sky.webp',()=>{skyReady.value=1;try{const tex=skyMap.clone();tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;const env=new T.PMREMGenerator(renderer);scene.environment=env.fromEquirectangular(tex).texture;scene.environmentIntensity=.52;env.dispose();tex.dispose()}catch{}});skyMap.colorSpace=T.NoColorSpace;
 const light=new T.HemisphereLight(0xc2e6ff,0xf3dfbe,1.66);scene.add(light);
 const sun=new T.DirectionalLight(0xfff2da,2.75);sun.position.set(-11,18,-7);sun.target.position.set(9,0,0);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<700?1024:2048,innerWidth<700?1024:2048);sun.shadow.camera.left=-23;sun.shadow.camera.right=23;sun.shadow.camera.top=23;sun.shadow.camera.bottom=-23;sun.shadow.camera.near=.5;sun.shadow.camera.far=80;sun.shadow.bias=-.00018;sun.shadow.normalBias=.018;scene.add(sun,sun.target);
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.26*n(p*2.11)+.13*n(p*4.23)+.07*n(p*8.5);}
`;
function surface(geo,frag,vert){let m=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:clock,atlas:{value:atlas},texReady,skyMap:{value:skyMap},skyReady},vertexShader:vert||'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform float t;uniform sampler2D atlas;uniform float texReady;uniform sampler2D skyMap;uniform float skyReady;'+noise+'void main(){'+frag+'gl_FragColor=vec4(col,1.);}'}));scene.add(m);return m}
let sky=surface(new T.SphereGeometry(520,64,40),`
vec3 d=normalize(w-cameraPosition);float h=max(0.,d.y);
vec3 col=mix(vec3(.82,.94,.99),vec3(.18,.53,.86),pow(smoothstep(0.,.75,h),.55));
vec2 uv=d.xz/(h+.13)*1.9+vec2(t*.002,0.);
float a=fb(uv)+.22*fb(uv*2.8);
float cloud=smoothstep(.64,.79,a)*smoothstep(.015,.12,h);
vec3 shading=mix(vec3(.74,.82,.88),vec3(1.,.99,.96),smoothstep(.68,.91,a));
col=mix(col,shading,cloud);
float glow=pow(max(0.,dot(d,normalize(vec3(-.75,.75,.22)))),36.);
col+=vec3(.25,.2,.12)*glow;
vec2 skyUV=vec2(fract(.52+atan(d.x,-d.z)/6.283185+t*.00012),clamp(.405+asin(clamp(d.y,-1.,1.))*.83,0.01,.99));
vec3 photo=texture2D(skyMap,skyUV).rgb;
col=mix(col,photo,skyReady);
col=mix(col,vec3(.72,.86,.92),1.-smoothstep(-.015,.05,d.y));`)
let beach=surface(new T.PlaneGeometry(620,860,170,210),`
vec2 p=w.xz;
${holeCutGLSL}
float dist=length(w-cameraPosition);float x=p.x;
float grain=hash(floor(p*300.));float broad=fb(p*.36),sand=fb(p*1.45);
vec2 uv=fract(p*.44);vec2 uv2=fract(mat2(.82,-.57,.57,.82)*p*.23);
vec2 dryUV=vec2(.007,.507)+uv*.486;vec2 wetUV=vec2(.507,.507)+uv*.486;
vec2 e=min(uv,1.-uv);float seam=max(.35,1.-smoothstep(.0,.12,min(e.x,e.y)));vec3 dry=mix(texture2D(atlas,dryUV).rgb,texture2D(atlas,vec2(.007,.507)+uv2*.486).rgb,seam);
vec3 wet=mix(texture2D(atlas,wetUV).rgb,texture2D(atlas,vec2(.507,.507)+uv2*.486).rgb,seam);
float wetness=1.-smoothstep(.75,4.9,x+.55*broad);
vec3 base=mix(vec3(.80,.741,.64),vec3(.99,.971,.922),1.-wetness);
vec3 col=mix(base,mix(wet,dry,1.-wetness)*vec3(1.04,1.035,1.02),texReady*.85);
col+=(grain-.5)*.025+(sand-.5)*.055+(broad-.5)*.048;
float wind=sin(p.x*11.4+p.y*.58+fb(p*.42)*6.5);
col+=.019*wind*(1.-smoothstep(10.,48.,dist))*(1.-wetness);
float wetGlint=pow(max(0.,dot(normalize(cameraPosition-w),normalize(vec3(-.65,.14,.54)))),26.);
col+=vec3(.09,.08,.05)*wetGlint*wetness;
float surf=x-.42*sin(t*1.2+p.y*.21)-.24*sin(p.y*.61+t*.8)-.39*fb(p*.65);
if(surf<1.3){
float wave=p.x*1.47+t*1.54+sin(p.y*.12)*1.2+1.4*fb(p*.21)+.35*sin(p.x*.65+p.y*.13);
float ripple=fb(p*vec2(2.4,4.1)+vec2(t*.19,t*.16));
vec2 aUV=fract(p*.15+vec2(t*.07,t*.008)+vec2(.02*sin(wave),.015*sin(p.x*.9)));
vec3 aqua=texture2D(atlas,vec2(.007,.007)+aUV*.486).rgb;
vec3 sea=mix(vec3(.35,.82,.68),vec3(.015,.38,.49),smoothstep(-.1,40.,-x));
sea=mix(sea,aqua*vec3(.82,1.04,1.01),texReady*.48*(1.-smoothstep(12.,58.,-x)));
sea+=(ripple-.5)*.16+vec3(.015,.075,.085)*sin(wave);
float crest=sin(wave-.4);
float thin=smoothstep(.92,.995,crest)*smoothstep(1.6,3.,-surf)*(1.-smoothstep(6.,15.,-surf))*(.3+.7*fb(p*.50));
float wash=1.-smoothstep(.04,.53,abs(surf+.19*fb(p*4.)));
vec2 fUV=fract(p*.32+vec2(t*.032,0.));
float ftex=texture2D(atlas,vec2(.507,.007)+fUV*.486).r;
float lace=mix(smoothstep(.32,.74,fb(p*vec2(8.,11.)+t*.12)),smoothstep(.41,.86,ftex),texReady*.68);
float rolling=smoothstep(.65,.98,crest)*smoothstep(.05,1.,-surf)*(1.-smoothstep(9.,20.,-surf));
float foam=clamp((thin*.55+wash*1.15+rolling*.25)*(.4+.85*lace),0.,1.);
float fres=pow(1.-abs(normalize(cameraPosition-w).y),5.);
sea=mix(sea,vec3(.48,.72,.80),fres*.44*smoothstep(12.,80.,-x));
float sparkle=pow(max(0.,sin(p.x*8.+ripple*14.+t*1.8)),20.)*smoothstep(.75,.94,ripple);
sea+=sparkle*.54;
float gloss=pow(max(0.,sin(wave*.82+ripple*7.)),19.)*.035;sea+=vec3(.55,.86,.91)*gloss;
col=mix(col,sea,smoothstep(.45,1.8,-surf));
col=mix(col,vec3(.99,1.,.98),foam);
}

float haze=smoothstep(44.,250.,dist)*.80;
col=mix(col,vec3(.76,.88,.91),haze);`,`
varying vec3 w;uniform float t;
void main(){w=(modelMatrix*vec4(position,1.)).xyz;
float aa=smoothstep(.1,6.,-w.x);
w.y+=aa*(.09*sin(w.x*1.55+t*1.68+sin(w.z*.085)*.75)+.045*sin(w.z*.6+w.x*2.5+t*2.1));
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
`);beach.rotation.x=-pi/2;
scene.add(createDigHole(T,atlas,texReady));

// The shadow receiver sits on the photographic sand, not in the water.
const shadowMat=new T.ShadowMaterial({opacity:.35,transparent:true,depthWrite:false});
shadowMat.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 digShadowWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\ndigShadowWorld=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 digShadowWorld;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length((digShadowWorld.xz-vec2(4.08,-66.5))/vec2(1.03,1.16))<1.0) discard;');
};
shadowMat.customProgramCacheKey=()=> 'v2-shadow-sand-v2';
const projection=new T.Mesh(new T.PlaneGeometry(31,360).rotateX(-pi/2),shadowMat);projection.position.set(15.6,.004,-80);projection.receiveShadow=true;projection.renderOrder=1;scene.add(projection);
// Low rolling dunes with actual irregular sloped foreground, then the same
// photographic coastal homes and palms that give V1 its Walton County look.
const sandTex=loader.load('/assets/dry-sand.webp');sandTex.colorSpace=T.SRGBColorSpace;sandTex.wrapS=sandTex.wrapT=T.RepeatWrapping;sandTex.repeat.set(14,135);sandTex.anisotropy=8;
function duneHeight(x,z){
 const inland=x-30.2,edge=Math.max(0,Math.min(1,inland/2.3));
 const a=Math.max(0,1-Math.abs(x-37.6)/8.7),b=Math.max(0,1-Math.abs(x-44.6)/5.6);
 return edge*(Math.pow(a,1.38)*(2.1+.50*Math.sin(z*.085)+.48*Math.sin(z*.27)+.23*Math.sin(z*.67))+Math.pow(b,1.6)*1.65);
}
const duneGeo=new T.PlaneGeometry(25,365,70,245).rotateX(-pi/2);const dpos=duneGeo.attributes.position;
for(let i=0;i<dpos.count;i++){let x=dpos.getX(i)+42,z=dpos.getZ(i)-75;dpos.setY(i,duneHeight(x,z)-.018)}
duneGeo.computeVertexNormals();const dunes=new T.Mesh(duneGeo,new T.MeshStandardMaterial({map:sandTex,color:0xfcf2dc,roughness:.98}));dunes.position.set(42,0,-75);dunes.receiveShadow=true;scene.add(dunes);
const coast=loader.load('/assets/dunes.webp');coast.colorSpace=T.NoColorSpace;coast.anisotropy=8;
const houseMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{img:{value:coast}},vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec2 v;varying vec3 w;uniform sampler2D img;void main(){vec4 sampleColor=texture2D(img,v);vec3 col=sampleColor.rgb;float a=sampleColor.a*smoothstep(0.,.055,v.x)*(1.-smoothstep(.945,1.,v.x))*smoothstep(0.,.07,v.y);if(a<.012)discard;float haze=smoothstep(45.,250.,length(w-cameraPosition))*.8;col=mix(col,vec3(.75,.87,.90),haze);gl_FragColor=vec4(col,a);}'});
for(let z=130;z>-305;z-=58.5){const panel=new T.Mesh(new T.PlaneGeometry(66,22),houseMat);panel.rotation.y=-pi/2;panel.position.set(46,10.4,z);scene.add(panel)}
// Sea oats with olive and straw-coloured blades, varied natural clumps and
// real seed heads rather than a flat wall of grass.
let seed=731;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const stalkGeo=new T.BufferGeometry();
stalkGeo.setAttribute('position',new T.Float32BufferAttribute([-.018,0,0,.018,0,0,.075,.48,.035,.018,0,0,.105,.80,.085,.075,.48,.035,-.018,0,0,.075,.48,.035,-.032,.41,.065],3));stalkGeo.computeVertexNormals();
const clumps=470,per=11,grasses=new T.InstancedMesh(stalkGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.98,side:T.DoubleSide}),clumps*per);
const oats=new T.InstancedMesh(new T.CylinderGeometry(.018,.009,.12,5),new T.MeshStandardMaterial({color:0xbda463,roughness:1}),clumps*3);
const dummy=new T.Object3D();let count=0,seedCount=0;
for(let i=0;i<clumps;i++){
 let gx=31.3+rand()*9.0,gz=-246+rand()*354;
 for(let j=0;j<per;j++){
  const x=gx+(rand()-.5)*1.28,z=gz+(rand()-.5)*1.28,y=duneHeight(x,z);if(y<.04)continue;
  const h=.45+rand()*.88;dummy.position.set(x,y,z);dummy.rotation.set((rand()-.5)*.40,rand()*2*pi,(rand()-.5)*.52);dummy.scale.set(.7+rand()*.5,h,1);dummy.updateMatrix();grasses.setMatrixAt(count,dummy.matrix);grasses.setColorAt(count,new T.Color().setHSL(.105+rand()*.12,.23+rand()*.21,.32+rand()*.34));count++;
  if(j<3){dummy.position.set(x+.055,y+.7*h,z);dummy.rotation.set(.17,rand()*pi,.22);dummy.scale.set(1,.65+h*.25,1);dummy.updateMatrix();oats.setMatrixAt(seedCount++,dummy.matrix)}
 }
}grasses.count=count;oats.count=seedCount;grasses.instanceMatrix.needsUpdate=true;oats.instanceMatrix.needsUpdate=true;scene.add(grasses,oats);
// Boardwalks are built out of individual planks and robust timber railings.
const wood=new T.MeshStandardMaterial({color:0xa49a86,roughness:.92}),rail=new T.MeshStandardMaterial({color:0xc7beb0,roughness:.92});
const boardwalks=new T.Group();
function box(parent,w,h,d,x,y,z,m=wood){const p=new T.Mesh(new T.BoxGeometry(w,h,d),m);p.position.set(x,y,z);p.castShadow=true;p.receiveShadow=true;parent.add(p);return p}
function bar(parent,a,b,r,m=rail){const direction=new T.Vector3().subVectors(b,a),p=new T.Mesh(new T.BoxGeometry(r,direction.length(),r),m);p.position.copy(a).addScaledVector(direction,.5);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());p.castShadow=true;parent.add(p)}
for(const z of [33,-12,-52,-92,-131,-176]){
 const g=new T.Group();g.position.z=z;boardwalks.add(g);
 const points=[];for(let i=0;i<=33;i++){
  const x=28.7+i*.51,y=Math.max(.10+i*.053,duneHeight(x,z)+.17);box(g,.49,.095,1.75,x,y,0);points.push([x,y]);
  if(i%4===0)for(const side of [-1,1]){const ground=duneHeight(x,z);box(g,.105,y-ground+.92,.105,x,ground+(y-ground+.92)/2,side*.85,rail);if(i>0){let [px,py]=points[i-4];bar(g,new T.Vector3(px,py+.90,side*.85),new T.Vector3(x,y+.90,side*.85),.075);bar(g,new T.Vector3(px,py+.43,side*.85),new T.Vector3(x,y+.43,side*.85),.047)}}
 }
 batchStaticMeshes(T,g);
}scene.add(boardwalks);
function update(t,position){
 clock.value=t;
 const z=position.z-7;sun.position.set(-11,18,z-7);sun.target.position.set(8,0,z);
 // Shadow coverage follows the player while the full beach remains continuous.
}
return {scene,update,boardwalks,loader,clock};
}
