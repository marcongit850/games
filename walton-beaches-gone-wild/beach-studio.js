import * as T from './three.module.min.js';
import {makeBeachPerson} from './beach-person-model.js?v=2';
import {makeBeachProps} from './beach-prop-models.js?v=2';
import {makeBeachLife} from './beach-life-models.js?v=1';
import {batchStaticMeshes} from './vehicle-batching.js';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch(e){stage.innerHTML='<div class="error">This preview needs a browser with WebGL enabled.</div>';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.2:1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;stage.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9ed6e8);scene.fog=new T.FogExp2(0xc8e3e9,.0085);
const loader=new T.TextureLoader(),camera=new T.PerspectiveCamera(44,1,.05,350);
const sandTex=loader.load('/assets/dry-sand.webp');sandTex.colorSpace=T.SRGBColorSpace;sandTex.wrapS=sandTex.wrapT=T.RepeatWrapping;sandTex.repeat.set(68,105);sandTex.anisotropy=8;
const grassSand=new T.MeshStandardMaterial({map:sandTex,color:0xf3e8d7,roughness:.96,bumpMap:sandTex,bumpScale:.022});
const base=new T.Mesh(new T.PlaneGeometry(90,160,2,2).rotateX(-Math.PI/2),grassSand);base.position.set(23,-.016,0);base.receiveShadow=true;scene.add(base);
const sun=new T.DirectionalLight(0xfff0dc,2.3);sun.position.set(-13,19,-7);sun.target.position.set(9,0,0);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<700?1024:2048,innerWidth<700?1024:2048);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;sun.shadow.camera.near=2;sun.shadow.camera.far=65;sun.shadow.bias=-.00018;sun.shadow.normalBias=.02;scene.add(sun,sun.target,new T.HemisphereLight(0xc7e7ff,0xe7d4b3,1.35));
const skyTex=loader.load('/assets/sky.webp',()=>{skyTex.mapping=T.EquirectangularReflectionMapping;skyTex.colorSpace=T.SRGBColorSpace;scene.background=skyTex});skyTex.colorSpace=T.SRGBColorSpace;skyTex.mapping=T.EquirectangularReflectionMapping;
const surfaces=loader.load('/assets/surfaces.webp');surfaces.colorSpace=T.NoColorSpace;surfaces.anisotropy=8;let timer={value:0};
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.27*n(p*2.11)+.13*n(p*4.23)+.06*n(p*8.5);}
`;
const waterMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:timer,atlas:{value:surfaces}},vertexShader:`
varying vec3 w;uniform float time;void main(){w=(modelMatrix*vec4(position,1.)).xyz;float a=smoothstep(1.,6.,-w.x);w.y+=a*(.045*sin(w.x*1.54+time*1.65+w.z*.123)+.022*sin(w.z*.45+w.x*2.4+time*2.1));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`
varying vec3 w;uniform float time;uniform sampler2D atlas;
${noise}
void main(){
vec2 p=w.xz;float edge=p.x-.28*sin(time*1.30+p.y*.28)-.13*sin(time*.8+p.y*.79)-.22*fb(p*1.2);
float wave=p.x*1.62+time*1.95+.4*sin(p.y*.18)+1.22*fb(p*.35);
float ripple=fb(p*vec2(3.2,4.6)+vec2(time*.17,time*.13));
vec2 uv=fract(p*.21+vec2(time*.057,time*.008)+.018*vec2(sin(wave),cos(wave)));
vec3 tex=texture2D(atlas,vec2(.007,.007)+uv*.486).rgb;
vec3 shallow=mix(vec3(.51,.83,.74),vec3(.035,.39,.48),smoothstep(0.,33.,-p.x));
vec3 col=mix(shallow,tex*vec3(.86,1.03,1.015),.48*(1.-smoothstep(10.,50.,-p.x)));
col+=(ripple-.5)*.13+.06*sin(wave);
float crest=sin(wave-.45);float lace=smoothstep(.30,.74,fb(p*vec2(6.,10.)+time*.1));
float roll=smoothstep(.88,.99,crest)*smoothstep(.6,2.5,-edge)*(1.-smoothstep(7.,18.,-edge));
float wash=1.-smoothstep(.022,.25,abs(edge+.15*fb(p*4.)));
float foam=clamp((roll*.7+wash*1.2)*(.48+.72*lace),0.,1.);
col=mix(col,vec3(.99,.995,.98),foam);
col+=pow(max(0.,sin(p.x*8.+ripple*14.+time*1.8)),22.)*smoothstep(.68,.96,ripple)*.25;
col=mix(col,vec3(.72,.86,.90),smoothstep(50.,220.,length(w-cameraPosition))*.9);
float alpha=1.-smoothstep(.02,.45,edge);if(alpha<.01)discard;gl_FragColor=vec4(col,alpha);
}`});
const geom=new T.PlaneGeometry(130,220,108,130).rotateX(-Math.PI/2);const water=new T.Mesh(geom,waterMat);water.position.set(-64,.02,0);water.renderOrder=1;scene.add(water);
const wet=new T.Mesh(new T.PlaneGeometry(3.6,160).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xd9cdb8,map:sandTex,roughness:.75}));wet.position.set(.8,.001,0);wet.receiveShadow=true;scene.add(wet);
// Low sculpted dunes and actual clumps of coastal grass. These are a neutral
// backdrop for the asset test, not the final beach environment upgrade.
let duneGeo=new T.PlaneGeometry(25,160,55,110).rotateX(-Math.PI/2);let dpos=duneGeo.attributes.position;
for(let i=0;i<dpos.count;i++){let x=dpos.getX(i),z=dpos.getZ(i),ridge=Math.max(0,1-Math.abs(x+1)/9.4),height=Math.pow(ridge,1.55)*(2.6+.38*Math.sin(z*.25)+.19*Math.sin(z*.8));dpos.setY(i,height-.025)}
duneGeo.computeVertexNormals();const dunetex=sandTex.clone();dunetex.repeat.set(18,100);const dunes=new T.Mesh(duneGeo,new T.MeshStandardMaterial({map:dunetex,color:0xe4dfc7,roughness:.95}));dunes.position.x=27;dunes.receiveShadow=true;scene.add(dunes);
let randSeed=71;function rand(){randSeed=(randSeed*1664525+1013904223)>>>0;return randSeed/4294967296}
const blades=new T.BufferGeometry(),bp=[],bi=[];for(let k=0;k<260;k++){let x=20+rand()*13,z=-36+rand()*72,local=x-27;let ridge=Math.max(0,1-Math.abs(local+1)/9.4),y=Math.pow(ridge,1.55)*(2.6+.38*Math.sin(z*.25)+.19*Math.sin(z*.8));if(y<.12)continue;
 for(let j=0;j<6;j++){let a=rand()*Math.PI*2,h=.19+rand()*.32,r=.045+rand()*.13,b=bp.length/3;bp.push(x-.012*Math.sin(a),y,z+.012*Math.cos(a),x+.012*Math.sin(a),y,z-.012*Math.cos(a),x+Math.cos(a)*r,y+h,z+Math.sin(a)*r);bi.push(b,b+1,b+2)}
}blades.setAttribute('position',new T.Float32BufferAttribute(bp,3));blades.setIndex(bi);blades.computeVertexNormals();const grasses=new T.Mesh(blades,new T.MeshStandardMaterial({color:0x7f9063,side:T.DoubleSide,roughness:1}));scene.add(grasses);
const props=makeBeachProps(T),equipment=new T.Group(),signs=new T.Group(),ghosts=new T.Group();equipment.name='Beach gear collection';signs.name='Beach sign collection';ghosts.name='Two rows of blue ghost chairs';scene.add(equipment,signs,ghosts);
function put(group,o,x,z,rotation=0){o.position.set(x,0,z);o.rotation.y=rotation;batchStaticMeshes(T,o);group.add(o);return o}
const faceWater=Math.PI/2;
// Chairs actually face the shoreline (local chair front -Z -> world -X).
put(equipment,props.chair('rental','blue'),8.0,-1.45,faceWater);
put(equipment,props.chair('rental','blue'),8.0,-.62,faceWater);
put(equipment,props.umbrella('blue',1.15),8.7,-1.05,.19);
put(equipment,props.cooler(),8.65,.10,faceWater);
put(equipment,props.chair('portable','orange'),8.65,1.45,faceWater-.10);
put(equipment,props.umbrella('orange',1.08),9.27,1.65,.19);
put(equipment,props.chair('portable','turquoise'),8.7,2.30,faceWater+.08);
put(equipment,props.towel('pink'),6.5,1.6,faceWater);
put(equipment,props.towel('blue'),6.5,2.55,faceWater+.08);
put(equipment,props.castle(),5.9,-2.2,.3);
put(equipment,props.canopy(),12.1,-.45,.10);
put(equipment,props.chair('portable','blue'),11.75,-.9,faceWater);
put(equipment,props.chair('portable','turquoise'),11.75,.12,faceWater);
put(equipment,props.cooler(),12.5,.75,0);
// Each sign has independently modeled backing and posts. All are inland.
const signObjects={};signObjects.welcome=put(signs,props.sign('welcome'),17.35,-3.65,-Math.PI/2+.08);
signObjects.private=put(signs,props.sign('private'),17.1,-.95,-Math.PI/2);
signObjects.trespass=put(signs,props.sign('trespass'),17.1,1.15,-Math.PI/2+.03);
signObjects.onewalton=put(signs,props.sign('onewalton'),17.3,3.42,-Math.PI/2-.05);
for(let row=0;row<2;row++)for(let i=0;i<10;i++)put(ghosts,props.chair('rental','blue'),8.2+row*1.42,-7.8-i*.87,faceWater);
const people=[makeBeachPerson(T,'man'),makeBeachPerson(T,'woman')];people.forEach(a=>scene.add(a.root));
function contactShadow(){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(56,47,27,.26)');g.addColorStop(.6,'rgba(56,47,27,.12)');g.addColorStop(1,'rgba(56,47,27,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const m=new T.Mesh(new T.PlaneGeometry(.82,.60).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));m.position.y=.006;scene.add(m);return m}
const contact=people.map(contactShadow);
const life=makeBeachLife(T);scene.add(life.root);
const configs={walkers:{title:'Beachgoers',note:'Two distinct characters · rigged limbs and planted feet',distance:4.7,angle:Math.PI-.45,eye:1.55},equipment:{title:'Beach equipment',note:'Real chair frames, stitched fabric, canopy ribs and coolers',distance:8.9,angle:-Math.PI*.42,eye:3.0},signs:{title:'Beach signs',note:'Solid signboards · posts behind the sign faces',distance:9.4,angle:-Math.PI/2+.10,eye:2.55},ghosts:{title:'Ghost chairs',note:'Twenty blue rental chairs · two water-facing rows',distance:12.6,angle:-Math.PI/2+.25,eye:3.4},life:{title:'Beach life',note:'Animated swimming, fishing and leash inspection',distance:5.2,angle:.65,eye:1.8},scene:{title:'Full scene',note:'Walkers, fishing, swimmers, beach furniture, signs and ghost chairs',distance:19.5,angle:-Math.PI*.24,eye:7.5}};
let selectedLife='swimmer',selectedSign='welcome',mode='walkers',walking=true,orbit=false,sim=0,zoom=1,angle=configs.walkers.angle,pitch=.18,targetAngle=angle,targetPitch=.18,last=performance.now(),drag=new Map(),prevDistance=0,smoothedTarget=new T.Vector3(4,1,0),actualDist=5,frame=0;
function chooseSign(id){
 if(id!=='all'&&!signObjects[id])return;selectedSign=id;
 for(const [key,o] of Object.entries(signObjects))o.visible=mode!=='signs'||id==='all'||key===id;
 for(const b of document.querySelectorAll('[data-sign]'))b.classList.toggle('active',b.dataset.sign===id);
 if(mode!=='signs')return;
 let o=signObjects[id];$('title').innerHTML=(o?o.userData.sign.name:'All beach signs')+'<small>High-contrast painted faces · 3D frames and posts</small>';
 targetAngle=o?o.rotation.y:-Math.PI/2;targetPitch=.03;zoom=1;$('zoom').value='1';orbit=false;$('orbit').classList.remove('active');
}
function chooseLife(id){
 if(!life.layouts[id])return;selectedLife=id;
 for(const [key,g] of Object.entries(life.groups))g.visible=mode==='scene'||key===id;
 for(const b of document.querySelectorAll('[data-life]'))b.classList.toggle('active',b.dataset.life===id);
 if(mode!=='life')return;
 const c=life.layouts[id];$('title').innerHTML=c.title+'<small>'+c.description+'</small>';targetAngle=c.angle;targetPitch=c.pitch;zoom=1;$('zoom').value='1';orbit=false;$('orbit').classList.remove('active');
}
function choose(m){
 if(!configs[m])return;mode=m;const c=configs[m];$('title').innerHTML=c.title+'<small>'+c.note+'</small>';
 for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===m);
 orbit=false;$('orbit').classList.remove('active');targetAngle=c.angle;targetPitch=m==='scene'?.30:m==='equipment'||m==='ghosts'?.24:m==='signs'?.12:.10;zoom=1;$('zoom').value='1';
 ghosts.visible=m==='scene'||m==='ghosts';equipment.visible=m!=='signs'&&m!=='life';signs.visible=m!=='life';life.root.visible=m==='life'||m==='scene';
 for(let i=0;i<people.length;i++){people[i].root.visible=m!=='signs'&&m!=='life';contact[i].visible=people[i].root.visible}
 $('signPicker').hidden=m!=='signs';$('lifePicker').hidden=m!=='life';
 if(m==='life'||m==='scene')chooseLife(selectedLife);$('play').textContent=walking?'Pause animation':'Resume animation';
 if(m==='signs')chooseSign(selectedSign);else for(const o of Object.values(signObjects))o.visible=true;
 status.textContent=m==='signs'?'Choose a sign to see its lettering':walking?'Animation running':'Animation paused';
}
for(const b of document.querySelectorAll('[data-life]'))b.onclick=()=>chooseLife(b.dataset.life);
for(const b of document.querySelectorAll('[data-sign]'))b.onclick=()=>chooseSign(b.dataset.sign);
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>choose(b.dataset.mode);
$('play').onclick=()=>{walking=!walking;$('play').textContent=walking?'Pause animation':'Resume animation';status.textContent=walking?'Animation running':'Animation paused'};
$('reset').onclick=()=>{sim=0;choose(mode)};
$('orbit').onclick=()=>{orbit=!orbit;$('orbit').classList.toggle('active',orbit)};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{orbit=false;$('orbit').classList.remove('active');const sign=mode==='signs';const v=b.dataset.view;if(v==='detail'){zoom=1.48;$('zoom').value=zoom;return}const props=sign||mode==='equipment'||mode==='ghosts';const front=sign&&selectedSign!=='all'?signObjects[selectedSign].rotation.y:props?-Math.PI/2:mode==='life'?life.layouts[selectedLife].angle:Math.PI;targetAngle=v==='front'?front:v==='rear'?front+Math.PI:front+Math.PI/2;targetPitch=.08};
$('zoom').oninput=()=>zoom=Number($('zoom').value);
stage.addEventListener('pointerdown',e=>{drag.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);orbit=false;$('orbit').classList.remove('active');if(drag.size===2){const [a,b]=[...drag.values()];prevDistance=Math.hypot(a.x-b.x,a.y-b.y)}});
stage.addEventListener('pointermove',e=>{if(!drag.has(e.pointerId))return;let old=drag.get(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){let[a,b]=[...drag.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(prevDistance>0)zoom=T.MathUtils.clamp(zoom*d/Math.max(1,prevDistance),.65,1.6);prevDistance=d;$('zoom').value=zoom}else{targetAngle-=(e.clientX-old.x)*.008;targetPitch=T.MathUtils.clamp(targetPitch+(e.clientY-old.y)*.005,-.03,.80)}});
const end=e=>{drag.delete(e.pointerId);prevDistance=0};stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
stage.addEventListener('wheel',e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.65,1.6);$('zoom').value=zoom},{passive:false});
function resize(){renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(stage);resize();
// Continuous oval path with tangent-aligned heading and constant walking
// speed: no backwards motion, direction flips or position teleports.
function walkPath(t,i){let r=1.13,L=7.8,arc=Math.PI*r,period=2*L+2*arc,s=((t*people[i].speed+1.1+i*.25)%period+period)%period,baseX=3.35+i*1.0,baseZ=3.8-i*.3;
 if(s<L)return{x:baseX,z:baseZ-s,yaw:0};
 s-=L;if(s<arc){let a=s/r;return{x:baseX+r*(1-Math.cos(a)),z:baseZ-L-r*Math.sin(a),yaw:-a}}
 s-=arc;if(s<L)return{x:baseX+2*r,z:baseZ-L+s,yaw:Math.PI};
 s-=L;let a=s/r;return{x:baseX+r*(1+Math.cos(a)),z:baseZ+r*Math.sin(a),yaw:Math.PI-a}
}
window.__beachStudio={people,life,props,equipment,signs,ghosts,scene,camera,choose,get simulationTime(){return sim},get mode(){return mode},get walking(){return walking}};
let pathHeading=0;
function run(now){const dt=Math.min(.06,(now-last)/1000);last=now;timer.value+=dt;if(walking)sim+=dt;
 if(life.root.visible)life.animate(sim);
 for(let i=0;i<people.length;i++){if(!people[i].root.visible)continue;let p=walkPath(sim,i),a=people[i];a.root.position.set(p.x,0,p.z);a.root.rotation.y=p.yaw;a.animate(sim,true,i*.17);contact[i].position.x=p.x;contact[i].position.z=p.z;if(i===0)pathHeading=p.yaw}
 const focusedSign=mode==='signs'&&selectedSign!=='all'?signObjects[selectedSign]:null;const focus=focusedSign?focusedSign.position.clone().setY(focusedSign.userData.sign.y):mode==='life'?life.focus(selectedLife):mode==='walkers'?people[0].root.position.clone().add(people[1].root.position).multiplyScalar(.5).setY(.94):mode==='equipment'?new T.Vector3(9.2,.85,.15):mode==='signs'?new T.Vector3(17.2,1.35,.0):mode==='ghosts'?new T.Vector3(8.9,.55,-11.8):new T.Vector3(10.8,.8,-4.7);
 if(orbit)targetAngle+=dt*.35;angle+=(targetAngle-angle)*(1-Math.exp(-dt*8));pitch+=(targetPitch-pitch)*(1-Math.exp(-dt*7));
 smoothedTarget.lerp(focus,1-Math.exp(-dt*5));const vfov=Math.tan(camera.fov*Math.PI/360);let fit=focusedSign?Math.max(focusedSign.userData.sign.w/(2*vfov*camera.aspect)*1.25,focusedSign.userData.sign.h/(2*vfov)*1.58):(mode==='life'?life.layouts[selectedLife].distance:configs[mode].distance)*(camera.aspect<.9?1.34:1);let d=fit/zoom;actualDist+=(d-actualDist)*(1-Math.exp(-dt*6));let a=angle+(mode==='walkers'?pathHeading:0),h=actualDist*Math.cos(pitch);
 camera.position.set(smoothedTarget.x+Math.sin(a)*h,smoothedTarget.y+actualDist*Math.sin(pitch)+.12,smoothedTarget.z+Math.cos(a)*h);camera.lookAt(smoothedTarget);
 renderer.render(scene,camera);frame++;requestAnimationFrame(run)
}
const initial=new URLSearchParams(location.search).get('mode');choose(configs[initial]?initial:'walkers');const signRequested=new URLSearchParams(location.search).get('sign');if(mode==='signs'&&signRequested)chooseSign(signRequested);const lifeRequested=new URLSearchParams(location.search).get('activity');if(mode==='life'&&lifeRequested)chooseLife(lifeRequested);smoothedTarget.copy(mode==='life'?life.focus(selectedLife):mode==='walkers'?new T.Vector3(4,1,2.5):mode==='equipment'?new T.Vector3(9,.85,0):mode==='signs'&&selectedSign!=='all'?signObjects[selectedSign].position.clone().setY(signObjects[selectedSign].userData.sign.y):mode==='signs'?new T.Vector3(17,1.35,0):mode==='ghosts'?new T.Vector3(8.9,.55,-11.8):new T.Vector3(10,.8,-4.7));requestAnimationFrame(run);
