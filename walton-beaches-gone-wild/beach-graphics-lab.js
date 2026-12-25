import * as T from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
import {RGBELoader} from './RGBELoader.js';
import {createSheriffTruck} from './sheriff-prototype-model.js?v=5';
import {makeBeachProps} from './beach-prop-models.js?v=2';
import {batchStaticMeshes} from './vehicle-batching.js';
import {makeBeachGulls} from './beach-v2-gulls.js?v=1';
const $=id=>document.getElementById(id), PI=Math.PI,clamp=T.MathUtils.clamp,time={value:0};
const scene=new T.Scene();scene.background=new T.Color(0xadddef);scene.fog=new T.FogExp2(0xd8eaee,.005);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<650?1.3:1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;$('stage').appendChild(renderer.domElement);
const camera=new T.PerspectiveCamera(57,1,.07,650);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const loader=new T.TextureLoader();
function tex(url,repeat=1,color=false){const m=loader.load(url);m.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(repeat,repeat);m.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return m}
const sun=new T.DirectionalLight(0xfff4df,3.25);sun.position.set(-11,20,7);sun.target.position.set(6,0,0);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<650?1024:2048,innerWidth<650?1024:2048);sun.shadow.camera.left=-26;sun.shadow.camera.right=26;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;sun.shadow.camera.near=1;sun.shadow.camera.far=80;sun.shadow.bias=-.00014;sun.shadow.normalBias=.015;sun.shadow.radius=2;scene.add(sun,sun.target,new T.HemisphereLight(0xc6e6ff,0xe9dcc7,1.07));
new RGBELoader().load('/assets/lab/daylight.hdr',hdr=>{hdr.mapping=T.EquirectangularReflectionMapping;const p=new T.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(hdr).texture;scene.environmentIntensity=.52;p.dispose();hdr.dispose()},undefined,e=>console.warn('HDR fallback',e));
const skyReady={value:0},sky=loader.load('/assets/sky.webp',()=>skyReady.value=1);
sky.colorSpace=T.SRGBColorSpace;
const skySphere=new T.Mesh(new T.SphereGeometry(490,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{photo:{value:sky},ready:skyReady},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform sampler2D photo;uniform float ready;void main(){vec3 d=normalize(w-cameraPosition);float h=max(0.,d.y);vec3 c=mix(vec3(.62,.82,.94),vec3(.075,.35,.75),pow(h,.7));vec2 uv=vec2(fract(.55+atan(d.x,-d.z)/6.283185),clamp(.405+asin(clamp(d.y,-1.,1.))*.82,0.0,1.0));c=mix(c,texture2D(photo,uv).rgb,ready);gl_FragColor=vec4(c,1.);#include <colorspace_fragment>}`.replace(';#include',';\n#include').replace('fragment>}','fragment>\n}')}));skySphere.renderOrder=-10;scene.add(skySphere);
// Sloping tidal sand and actual irregular dunes, in meters.
function ground(x,z){let low=x<0?Math.max(-3.5,x*.13):-.10*Math.exp(-x*.72);if(x>2)low+=.013*Math.sin(z*1.7+x*.8)+.009*Math.sin(x*7+z*.36);
 let inland=Math.max(0,x-26),d=Math.max(0,1-Math.abs(x-33)/8.3);if(inland>0)low+=Math.min(1,inland/2.2)*Math.pow(d,1.35)*(2.1+.35*Math.sin(z*.22)+.26*Math.sin(z*.43));return low}
const dry=tex('/assets/dry-sand.webp',1,true),normal=tex('/assets/lab/sand-normal.webp',1),wet=tex('/assets/lab/wet-albedo.webp',1,true),rough=tex('/assets/lab/sand-rough.webp',1),micro=tex('/assets/lab/sand-albedo.webp',1,true);
const g=new T.PlaneGeometry(83,260,innerWidth<650?95:135,innerWidth<650?125:165).rotateX(-PI/2),p=g.attributes.position,uv=g.attributes.uv;
for(let i=0;i<p.count;i++){const x=p.getX(i)+9,z=p.getZ(i);p.setX(i,x);p.setY(i,ground(x,z));uv.setXY(i,x*.37,z*.37)}g.computeVertexNormals();
const sandMat=new T.MeshStandardMaterial({map:dry,normalMap:normal,normalScale:new T.Vector2(.40,.40),roughnessMap:rough,roughness:1,metalness:0,color:0xfbf6ee,envMapIntensity:.50});
sandMat.onBeforeCompile=s=>{
 s.uniforms.wet={value:wet};s.uniforms.micro={value:micro};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 worldSand;').replace('#include <begin_vertex>','#include <begin_vertex>\nworldSand=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 worldSand;uniform sampler2D wet;uniform sampler2D micro;').replace('#include <map_fragment>',`#include <map_fragment>
 vec2 u=worldSand.xz;
 float w=1.-smoothstep(.25,3.9,worldSand.x+.25*sin(u.y*1.3));
 vec3 damp=texture2D(wet,u*.50).rgb;
 vec3 granular=texture2D(micro,u*1.35).rgb;
 diffuseColor.rgb*=mix(vec3(.94),vec3(.73)+granular*.68,.22);
 diffuseColor.rgb=mix(diffuseColor.rgb,damp*.67+vec3(.21,.19,.15),w*.80);
 diffuseColor.rgb*=.98+.035*sin(u.x*2.1+sin(u.y*1.6));`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,1.-smoothstep(.2,3.3,worldSand.x));')
};sandMat.customProgramCacheKey=()=> 'walton-lab-sand-1';
const beach=new T.Mesh(g,sandMat);beach.receiveShadow=true;scene.add(beach);
// Ocean: continuous shallow-depth colour, traveling three-dimensional waves, Fresnel and lace foam.
const noise=`float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.54+n(p*2.1)*.27+n(p*4.2)*.13+n(p*8.5)*.06;}`;
const wave=`float wave(vec2 p){float d=smoothstep(.1,7.,-p.x);return d*(.067*sin(p.x*2.6-t*2.24+sin(p.y*.35)*.7)+.039*sin(p.x*4.1+p.y*.83-t*3.6)+.024*sin(p.x*7.6-p.y*1.3-t*4.7));}`;
const waterGeo=new T.PlaneGeometry(365,500,innerWidth<650?95:145,innerWidth<650?120:175).rotateX(-PI/2).translate(-181.5,0,0);
const water=new T.Mesh(waterGeo,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:true,uniforms:{t:time},vertexShader:`uniform float t;varying vec3 w; ${wave} void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y=-.055+wave(w.xz)+.008*sin(w.z*.9-t*1.8);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`uniform float t;varying vec3 w;${noise}${wave}
void main(){vec2 p=w.xz;float d=max(0.,-p.x);float edge=.52+.38*sin(t*1.28+p.y*.22)+.10*sin(p.y*.9-t*.83)+.21*(fb(p*.7)-.5);if(p.x>edge)discard;
float e=.035;vec3 N=normalize(vec3(wave(p-vec2(e,0))-wave(p+vec2(e,0)),2.*e,wave(p-vec2(0,e))-wave(p+vec2(0,e))));
N=normalize(N+vec3(.055*sin(p.x*19.+p.y*7.+t*3.),0.,.046*sin(p.x*12.-p.y*17.-t*2.7)));
vec3 V=normalize(cameraPosition-w),light=normalize(vec3(-.49,.84,.3));float fres=pow(1.-clamp(dot(V,N),0.,1.),4.6);float spec=pow(max(0.,dot(reflect(-light,N),V)),100.);
float caustic=pow(max(0.,1.-abs(sin(3.0*p.x+sin(p.y*3.0)+t*.7)*sin(p.y*4.1+sin(p.x*3.3)-t*.8))),12.);
vec3 depthCol=mix(vec3(.34,.73,.55),vec3(.02,.49,.43),smoothstep(.4,13.,d));depthCol=mix(depthCol,vec3(.012,.22,.31),smoothstep(20.,105.,d));
depthCol+=vec3(.10,.14,.08)*caustic*(1.-smoothstep(.7,6.,d));depthCol+=.045*(fb(p*2.2+vec2(t*.1,0))-.5);
vec3 col=mix(depthCol,vec3(.35,.6,.77),fres*.72);col+=spec*.95;
float z=p.x*2.55-t*2.24+sin(p.y*.35)*.7+.35*fb(p*.8);float breaker=smoothstep(.87,.995,sin(z))*smoothstep(.2,1.2,d)*(1.-smoothstep(3.5,12.,d));
float lace=smoothstep(.37,.70,fb(p*vec2(7.5,10.)+vec2(-t*.3,t*.1)));float wash=(1.-smoothstep(.06,.38,abs(p.x-edge+.12*fb(p*5.))))*(.45+.84*lace);
float froth=clamp(breaker*(.35+.65*lace)*.75+wash,0.,1.);col=mix(col,vec3(.97,.99,.97),froth);
float fog=smoothstep(55.,170.,length(w-cameraPosition));col=mix(col,vec3(.59,.76,.83),fog*.85);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
scene.add(water);
// Wind-swept sea oats: tapered, curved blades and seed tufts with physically lit materials.
let seed=9124;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const verts=[],cols=[],indices=[];for(let i=0;i<(innerWidth<650?300:420);i++){const cx=26.3+rand()*8.1,cz=-107+rand()*214;for(let j=0;j<13;j++){let x=cx+(rand()-.5)*1.1,z=cz+(rand()-.5)*1.0,y=ground(x,z);const h=.33+rand()*.83,a=rand()*PI*2,width=.012+rand()*.018,lean=.12+rand()*.43;let c=new T.Color().setHSL(.12+rand()*.11,.24+rand()*.30,.30+rand()*.22);let start=verts.length/3;for(let k=0;k<6;k++){const t=k/5,dx=Math.cos(a)*lean*t*t,dz=Math.sin(a)*lean*t*t,wid=width*(1-t*.85);for(let s of [-1,1]){verts.push(x+dx+Math.sin(a)*wid*s,y+h*t,z+dz-Math.cos(a)*wid*s);cols.push(c.r,c.g,c.b)}if(k<5){let q=start+2*k;indices.push(q,q+1,q+2,q+1,q+3,q+2)}}}}
const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));grassGeo.setAttribute('color',new T.Float32BufferAttribute(cols,3));grassGeo.setIndex(indices);grassGeo.computeVertexNormals();const grassMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});const grass=new T.Mesh(grassGeo,grassMat);grass.castShadow=true;grass.receiveShadow=true;scene.add(grass);
// Real geometry for the coastal homes and walkovers, not camera-facing panels.
const wood=new T.MeshStandardMaterial({color:0xbcb4a5,roughness:.95}),siding=new T.MeshStandardMaterial({color:0xf3f0e7,roughness:.83}),roof=new T.MeshStandardMaterial({color:0x75898c,roughness:.82}),glass=new T.MeshPhysicalMaterial({color:0x315867,roughness:.2,metalness:.15,clearcoat:.7}),trim=new T.MeshStandardMaterial({color:0xfaf8ee,roughness:.64});
function box(parent,w,h,d,x,y,z,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
for(const z of [-43,-7,34]){const H=new T.Group();H.position.set(37,0,z);scene.add(H);
 for(const x of [-3,3])for(const q of [-4,0,4])box(H,.25,4.0,.25,x,2,q,wood);
 box(H,7.9,.35,10.2,0,3.75,0,wood);box(H,6.4,3.0,9.2,.55,5.4,0,siding);box(H,6.0,2.9,8.6,.75,8.3,0,siding);
 // Gabled metal roof with overhanging eaves
 const rg=new T.Group();rg.position.set(.75,10.05,0);H.add(rg);for(const s of [-1,1]){let r=box(rg,4.2,.17,9.9,s*1.57,.75,0,roof);r.rotation.z=-s*.44}
 for(const floor of [4.1,7.0]){for(const q of [-3.1,0,3.1]){box(H,.12,1.95,1.43,-2.72,floor+1.03,q,trim);box(H,.135,1.69,1.17,-2.81,floor+1.03,q,glass);box(H,.16,.052,1.19,-2.90,floor+1.03,q,trim);box(H,.16,1.68,.045,-2.90,floor+1.03,q,trim)}box(H,1.6,.13,9.9,-3.42,floor,0,wood);for(let q=-4.8;q<=4.9;q+=.6)box(H,.055,.87,.055,-4.14,floor+.48,q,trim);box(H,.075,.075,9.9,-4.14,floor+.95,0,trim)}
 batchStaticMeshes(T,H);
 const B=new T.Group();scene.add(B);for(let i=0;i<33;i++){const x=25.5+i*.36,y=Math.max(.14,ground(x,z)+.16);box(B,.35,.09,1.5,x,y,z,wood);if(i%4===0){for(const side of [-1,1]){box(B,.09,1.02,.09,x,y+.49,z+.72*side,wood);if(i>0){const x0=x-1.44,y0=Math.max(.14,ground(x0,z)+.16);const len=Math.hypot(1.44,y-y0),h=box(B,len,.075,.075,(x+x0)/2,(y+y0)/2+.99,z+.72*side,wood);h.rotation.z=Math.atan2(y-y0,1.44)}}}}batchStaticMeshes(T,B)
}
// Props, vehicle and rigged character movement.
const props=makeBeachProps(T);function addProp(o,x,z,yaw=0){o.position.set(x,ground(x,z)+.015,z);o.rotation.y=yaw;batchStaticMeshes(T,o);scene.add(o);return o}
addProp(props.sign('welcome'),10.8,10.3,0);for(const [x,z,color] of [[10.5,-5.8,'blue'],[16,-16.0,'orange'],[11.4,18,'blue'],[21,2,'blue']]){addProp(props.umbrella(color),x,z);addProp(props.chair('portable',color),x-.3,z-.65,PI/2);addProp(props.chair('portable',color),x-.3,z+.5,PI/2);addProp(props.cooler(),x+.5,z+1.0)}
addProp(props.towel('pink'),9,-3,.4);addProp(props.castle(),8.7,-12,.4);
const truck=createSheriffTruck(T,'sheriff');scene.add(truck.root);truck.root.position.set(5.5,0,6);
const people=[];let loaded=0,loadErrors=[];
async function model(path,count,locs){try{const parts=await Promise.all(Array.from({length:count},async(_,i)=>{const r=await fetch(path+'part-'+String(i).padStart(2,'0')+'?lab=1');if(!r.ok)throw Error('Missing part');return r.arrayBuffer()}));let bytes=await new Blob(parts).arrayBuffer();if(new Uint8Array(bytes)[0]===31)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const gltf=await new GLTFLoader().parseAsync(bytes,'/assets/');for(const loc of locs){const m=gltf.scene; m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});const p={root:m,mixer:new T.AnimationMixer(m),x:loc[0],z:loc[1],dir:loc[2],phase:loc[3],speed:loc[4],home:loc[1],yaw:loc[2]>0?0:PI};const clips={};for(const c of gltf.animations)clips[c.name.toLowerCase()]=p.mixer.clipAction(c);p.action=clips.walk;p.action?.play();p.mixer.setTime(loc[3]);p.root.position.set(p.x,.035,p.z);scene.add(m);people.push(p);break;}loaded++;}catch(e){console.error(e);loadErrors.push(e.message)}}
Promise.all([model('/assets/mpfb-beachgoer/',11,[[3.0,-1.8,1,.14,1.05]]),model('/assets/lab/male/',9,[[7.8,-4.6,-1,.65,.91]])]).then(()=>{$('status').hidden=loaded>0;if(!loaded)$('status').textContent='Beach loaded. Character download failed; refresh to retry.'});
const gulls=makeBeachGulls(T,scene,-48,45);let shoreCount=0,airCount=0;for(let i=gulls.birds.length-1;i>=0;i--){const b=gulls.birds[i],keep=b.permanent?airCount++<5:shoreCount++<5;if(!keep){scene.remove(b.root);gulls.birds.splice(i,1)}}
let player={x:5.5,z:6,yaw:0,speed:0,wheel:0},auto=false,camMode=0,orbit=0,drag=null;const keys=new Set();
function reset(){player={x:5.5,z:6,yaw:0,speed:0,wheel:0};auto=false;orbit=0;syncAuto()}
function syncAuto(){$('auto').setAttribute('aria-pressed',String(auto));$('auto').textContent=auto?'Auto drive ON':'Auto drive'}
function toggle(){auto=!auto;syncAuto()}$('auto').onclick=toggle;$('reset').onclick=reset;$('camera').onclick=()=>{camMode=(camMode+1)%3;orbit=0;$('camera').textContent=['Camera: follow','Camera: side','Camera: shoreline'][camMode]};
const kmap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};addEventListener('keydown',e=>{const k=kmap[e.key]||e.key.toLowerCase();if(['w','s','a','d',' '].includes(k)){e.preventDefault();if(k===' '&&!e.repeat)toggle();else keys.add(k)}});addEventListener('keyup',e=>keys.delete(kmap[e.key]||e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,o:orbit};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(drag)orbit=drag.o+(e.clientX-drag.x)*.005});for(const ev of ['pointerup','pointercancel'])renderer.domElement.addEventListener(ev,()=>drag=null);
let tm=0,last=performance.now(),frames=0;const target=new T.Vector3(),desired=new T.Vector3();
function step(dt){
 tm+=dt;time.value=tm;const go=keys.has('s')?-1:keys.has('w')||auto?1:0;const v=go>0?5.8:go<0?-2.7:0;
 player.speed=T.MathUtils.lerp(player.speed,v,1-Math.exp(-dt*(go?2.0:3.1)));
 let steering=(keys.has('a')?1:0)-(keys.has('d')?1:0);player.yaw+=steering*dt*Math.min(Math.abs(player.speed)*.28,.85)*(player.speed<0?-1:1);
 player.x=clamp(player.x-Math.sin(player.yaw)*player.speed*dt,.1,25.1);player.z-=Math.cos(player.yaw)*player.speed*dt;
 if(player.z<-39)player.z=36;if(player.z>39)player.z=-36;player.wheel+=player.speed*dt/.45;
 truck.root.position.set(player.x,ground(player.x,player.z)+.02,player.z);truck.root.rotation.y=player.yaw;truck.pose({wheelPhase:player.wheel,steer:steering*.33,heave:.014*Math.sin(tm*8)*Math.min(1,Math.abs(player.speed)),roll:steering*.011});
 for(const p of people){p.z+=p.speed*dt*p.dir;if(Math.abs(p.z-p.home)>8){p.dir=-p.dir;p.z=clamp(p.z,p.home-8,p.home+8)}p.root.position.set(p.x,ground(p.x,p.z)+.038,p.z);const face=p.dir>0?0:PI,delta=Math.atan2(Math.sin(face-p.yaw),Math.cos(face-p.yaw));p.yaw+=delta*(1-Math.exp(-dt*7));p.root.rotation.y=p.yaw;p.mixer.update(dt*.92)}
 gulls.update(tm,dt,player,true);
 const yaw=player.yaw+orbit,off=camMode===0?new T.Vector3(1.2,3.0,8.7):camMode===1?new T.Vector3(7.9,2.7,2.7):new T.Vector3(-5.6,2.14,6.4);off.applyAxisAngle(new T.Vector3(0,1,0),yaw);
 desired.copy(truck.root.position).add(off);target.copy(truck.root.position).add(camMode===0?new T.Vector3(0,1.10,-6).applyAxisAngle(new T.Vector3(0,1,0),player.yaw):new T.Vector3(0,.85,-.95));camera.position.lerp(desired,frames===0?1:1-Math.exp(-dt*6));camera.lookAt(target);sun.position.set(player.x-11,20,player.z+7);sun.target.position.set(player.x+1,0,player.z-4);$('speed').textContent=Math.round(Math.abs(player.speed)*2.237);
}
function frame(now){let dt=Math.min(.045,Math.max(.001,(now-last)/1000));last=now;step(dt);renderer.render(scene,camera);frames++;requestAnimationFrame(frame)}requestAnimationFrame(frame);
window.__waltonGraphics={scene,renderer,camera,people,get player(){return {...player}},get loaded(){return loaded},loadErrors,step,get frames(){return frames},reset};
