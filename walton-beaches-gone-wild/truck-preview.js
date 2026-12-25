import * as T from './three.module.min.js';
import {createSheriffTruck} from './sheriff-prototype-model.js?v=3';
import {createLifeguardATV} from './lifeguard-prototype-model.js?v=3';
import {DIG_SITE,holeCutGLSL,createDigHole,tireDepths,suspensionState,stepRide,resetRide} from './beach-hole.js';
import {attachRollingWheels} from './rolling-wheels.js';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status'),clamp=T.MathUtils.clamp,pi=Math.PI;
const fleet={
 sheriff:{label:'Sheriff pickup',key:'sheriff',rear:'pickup',width:2.92,length:6.02,height:2.68,halfW:1.12,halfL:2.55,radius:.466,distance:9,eye:3.55,aim:1.14},
 code:{label:'Code Compliance pickup',key:'code',rear:'code',width:2.92,length:5.92,height:2.68,halfW:1.12,halfL:2.55,radius:.466,distance:9,eye:3.55,aim:1.14},
 lifeguard:{label:'Lifeguard ATV',key:'lifeguard',rear:'lifeguard',width:1.60,length:2.85,height:2.08,halfW:.714,halfL:1.206,radius:.405,distance:6.2,eye:2.51,aim:.97}
};
let r=fleet.sheriff,selected='sheriff';
let R;
try{R=new T.WebGLRenderer({antialias:true,alpha:false,highPerformance:true});}catch(e){status.textContent='This device does not support WebGL.';throw e}
R.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1:1.25));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.94;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.autoClear=false;
stage.prepend(R.domElement);
const loader=new T.TextureLoader(),clock={value:0};
function load(path,color=T.SRGBColorSpace){
  const t=loader.load('./assets/'+path+'.webp',()=>{t.colorSpace=color;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;},undefined,e=>console.error(path,e));
  t.colorSpace=color;return t;
}
const texReady={value:0},skyReady={value:0};
const atlas=loader.load('./assets/surfaces.webp',()=>texReady.value=1);atlas.colorSpace=T.NoColorSpace;
const skyMap=loader.load('./assets/sky.webp',()=>skyReady.value=1);skyMap.colorSpace=T.NoColorSpace;
const dunesTexture=load('dunes');
const previewTextures={};
function vehicleKeys(v){return ['front-'+v.key,'quarter-front-'+v.key,'side-'+v.key,'quarter-rear-'+v.key,v.rear]}
function loadVehiclePhotos(v){for(const n of vehicleKeys(v))if(!previewTextures[n])previewTextures[n]=load(n)}
loadVehiclePhotos(r);
function reflectionMap(){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#4e8dc3');g.addColorStop(.24,'#91c7e7');g.addColorStop(.5,'#e2f0ee');g.addColorStop(.55,'#f4eedb');g.addColorStop(1,'#c5ae83');
  ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
  const glow=ctx.createRadialGradient(200,113,3,200,113,130);glow.addColorStop(0,'#ffffff');glow.addColorStop(.18,'#fff9dc');glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;ctx.fillRect(65,0,270,250);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;
  const gen=new T.PMREMGenerator(R);gen.compileEquirectangularShader();const result=gen.fromEquirectangular(t).texture;t.dispose();gen.dispose();return result;
}
const env=reflectionMap();
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.26*n(p*2.11)+.13*n(p*4.23)+.07*n(p*8.5);}
`;

function makeScene(shadows=true){
 const S=new T.Scene();S.environment=env;S.environmentIntensity=.70;
 const sun=new T.DirectionalLight(0xfff3d9,2.2);sun.position.set(-10,18,DIG_SITE.z+10);sun.target.position.set(4,0,DIG_SITE.z);
 sun.castShadow=shadows;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=20;sun.shadow.camera.bottom=-20;sun.shadow.camera.near=.2;sun.shadow.camera.far=55;sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;
 S.add(sun,sun.target,new T.HemisphereLight(0xc7e8ff,0xe6d4b0,1.05));
 function surface(geo,frag,vert){
  const m=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:clock,atlas:{value:atlas},texReady,skyMap:{value:skyMap},skyReady},vertexShader:vert||'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform float t;uniform sampler2D atlas;uniform float texReady;uniform sampler2D skyMap;uniform float skyReady;'+noise+'void main(){'+frag+'gl_FragColor=vec4(col,1.);}'}));S.add(m);return m;
 }
let sky=surface(new T.SphereGeometry(180,36,24),`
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
let beach=surface(new T.PlaneGeometry(240,300,60,75),`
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
col+=(grain-.5)*.028+(sand-.5)*.045+(broad-.5)*.045;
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
sea+=sparkle*.48;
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
S.add(createDigHole(T,atlas,texReady));

 // The old and new scenes share the existing beach visual assets.
 const dunesMat=new T.MeshBasicMaterial({map:dunesTexture,transparent:true,alphaTest:.02,depthWrite:false,side:T.DoubleSide});
 for(let z=DIG_SITE.z-100;z<=DIG_SITE.z+90;z+=49){
   const d=new T.Mesh(new T.PlaneGeometry(55,18),dunesMat);d.rotation.y=-pi/2;d.position.set(37,8.5,z);S.add(d);
 }
 const shadowPlane=new T.Mesh(new T.PlaneGeometry(28,55).rotateX(-pi/2),new T.ShadowMaterial({opacity:.22,depthWrite:false}));
 shadowPlane.position.set(12,.012,DIG_SITE.z);shadowPlane.receiveShadow=true;S.add(shadowPlane);
 const c=new T.PerspectiveCamera(47,1,.08,300);
 return {S,C:c,sky,shadowPlane};
}
const old=makeScene(false),modern=makeScene(true);
const models={sheriff:createSheriffTruck(T)};let model=models.sheriff;modern.S.add(model.root);
// A secondary contact shadow is useful even in photographic mode.
function contactShadow(scene){
 const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'#18231c96');g.addColorStop(.55,'#1d211f63');g.addColorStop(1,'#15201a00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,opacity:.84});
 const m=new T.Mesh(new T.PlaneGeometry(3.65,6.2).rotateX(-pi/2),mat);m.position.y=.017;scene.add(m);return m;
}
const oldShadow=contactShadow(old.S),newShadow=contactShadow(modern.S);
const spriteMat=new T.SpriteMaterial({map:previewTextures.pickup,transparent:true,alphaTest:.03,depthWrite:true,toneMapped:false});
const oldTruck=new T.Sprite(spriteMat);oldTruck.center.set(.5,0);old.S.add(oldTruck);
const wheelFX=attachRollingWheels(T,spriteMat);wheelFX.setAsset('pickup');
const reversed={};
function oldTexture(name,flip){
 const a=previewTextures[name];
 if(!flip)return a;
 if(!reversed[name]){const t=a.clone();t.repeat.x=-1;t.offset.x=1;t.needsUpdate=true;reversed[name]=t}
 return reversed[name];
}
let view=.72,targetView=.72,elevation=3.55,orbit=false,running=false,steering=false,done=false,last=performance.now(),wheelPhase=0,manual=false,autoDrive=false,freeDirty=false;
const keysDown=new Set();
const state=suspensionState();let pos={x:DIG_SITE.x-r.halfW*.84,z:DIG_SITE.z+8.0},yaw=0,driveSpeed=0,driveDistance=0,steerAngle=0;
const views={rear:.72,side:pi/2,front:pi-.72};
function buttonState(name){for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('active',b.dataset.view===name);}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
 orbit=b.dataset.view==='orbit';if(!orbit)targetView=views[b.dataset.view];
 buttonState(b.dataset.view);
};
function updateStatus(){
 $('manual').classList.toggle('active',manual);$('manual').textContent=manual?'Exit free drive':'Free drive';$('manualPad').hidden=!manual;
 if(running)$('drive').textContent='Pause test';
 else if(done)$('drive').textContent='Repeat driving test';
 else $('drive').textContent='Drive over the hole';
}
function reset(){
 running=false;done=false;steering=false;manual=false;autoDrive=false;freeDirty=false;keysDown.clear();driveSpeed=0;driveDistance=0;wheelPhase=0;yaw=0;steerAngle=0;
 pos={x:DIG_SITE.x-r.halfW*.84,z:DIG_SITE.z+8.0};resetRide(state);status.textContent='Drag to compare · Ready to drive';$('steer').classList.remove('active');updateStatus();
}
$('drive').onclick=()=>{
 if(done||manual||freeDirty)reset();manual=false;autoDrive=false;running=!running;steering=false;$('steer').classList.remove('active');updateStatus();
 status.textContent=running?'Driving toward the two-foot hole…':'Driving test paused';
};
$('reset').onclick=reset;
$('steer').onclick=()=>{
 steering=!steering;running=false;manual=false;autoDrive=false;driveSpeed=0;$('steer').classList.toggle('active',steering);status.textContent=steering?'Front wheels steering independently':'Steering demo paused';updateStatus();
};
function chooseVehicle(name){
 if(!fleet[name]||selected===name)return;
 modern.S.remove(model.root);selected=name;r=fleet[name];loadVehiclePhotos(r);
 if(!models[name])models[name]=name==='lifeguard'?createLifeguardATV(T):createSheriffTruck(T,name);
 model=models[name];modern.S.add(model.root);elevation=r.eye;
 const isATV=name==='lifeguard';oldShadow.scale.set(isATV?.53:1,1,isATV?.48:1);newShadow.scale.copy(oldShadow.scale);
 for(const b of document.querySelectorAll('[data-vehicle]')){const active=b.dataset.vehicle===name;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
 $('oldLabel').textContent='Current '+r.label;$('newLabel').textContent='3D '+r.label;
 $('riderNote').hidden=!isATV;
 sector=-1;view=targetView=views.rear;orbit=false;buttonState('rear');reset();oldTruck.material.map=previewTextures[r.rear];oldTruck.material.needsUpdate=true;wheelFX.setAsset(r.rear);
}
for(const b of document.querySelectorAll('[data-vehicle]'))b.onclick=()=>chooseVehicle(b.dataset.vehicle);
function toggleManual(){
 if(manual){manual=false;autoDrive=false;keysDown.clear();driveSpeed=0;status.textContent='Free driving paused'}
 else{running=false;steering=false;done=false;autoDrive=false;manual=true;freeDirty=true;driveSpeed=0;status.textContent='Free drive · W A S D / arrow keys'}
 $('steer').classList.remove('active');updateStatus();
}
$('manual').onclick=toggleManual;
const directionKeys={ArrowUp:'forward',KeyW:'forward',ArrowDown:'reverse',KeyS:'reverse',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
window.addEventListener('keydown',e=>{if(!manual)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)autoDrive=!autoDrive;return}if(directionKeys[e.code]){e.preventDefault();keysDown.add(directionKeys[e.code])}});
window.addEventListener('keyup',e=>{const key=directionKeys[e.code];if(key)keysDown.delete(key)});
window.addEventListener('blur',()=>{keysDown.clear();autoDrive=false});
for(const b of document.querySelectorAll('[data-drive]')){
 const key=b.dataset.drive;const end=()=>keysDown.delete(key);
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keysDown.add(key)});
 b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('lostpointercapture',end);
}
let drag=false,dragX=0,dragY=0;
stage.addEventListener('pointerdown',e=>{drag=true;dragX=e.clientX;dragY=e.clientY;orbit=false;buttonState('');stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!drag)return;targetView+=(e.clientX-dragX)*.009;elevation=clamp(elevation+(e.clientY-dragY)*.018,1.85,6.2);dragX=e.clientX;dragY=e.clientY});
stage.addEventListener('pointerup',()=>drag=false);stage.addEventListener('pointercancel',()=>drag=false);
function resize(){R.setSize(stage.clientWidth,stage.clientHeight,false)}
new ResizeObserver(resize).observe(stage);resize();reset();
function renderPanel(obj,el){
 const a=el.getBoundingClientRect(),br=stage.getBoundingClientRect();
 const x=a.left-br.left,y=br.bottom-a.bottom,w=a.width,h=a.height;
 obj.C.aspect=w/h;obj.C.fov=w/h<1.1?53:47;obj.C.updateProjectionMatrix();
 const d=w/h<1.1?r.distance*1.075:r.distance;
 const angle=view-yaw;obj.C.position.set(pos.x+Math.sin(angle)*d,elevation,pos.z+Math.cos(angle)*d);
 obj.C.lookAt(pos.x,r.aim,pos.z);
 obj.sky.position.copy(obj.C.position);
 R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);R.setScissorTest(true);R.clear(true,true,true);R.render(obj.S,obj.C);
}
let sector=-1;
function loop(now){
 const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.12,elapsed);last=now;clock.value+=Math.min(.5,elapsed);
 if(orbit)targetView+=dt*.34;
 view+=(targetView-view)*(1-Math.exp(-dt*8));
 if(running){
  driveSpeed=Math.min(3.25,driveSpeed+dt*2.0);
  driveDistance+=driveSpeed*dt;pos.z-=driveSpeed*dt;wheelPhase+=driveSpeed*dt/r.radius;
  if(driveDistance>17){running=false;done=true;driveSpeed=0;status.textContent='Both vehicles cleared the hole';updateStatus();}
 }
 if(manual){
  const forward=keysDown.has('forward')||autoDrive,reverse=keysDown.has('reverse');
  const turn=(keysDown.has('right')?1:0)-(keysDown.has('left')?1:0);
  const target=reverse?-2.6:forward?5.0:0;
  driveSpeed+=(target-driveSpeed)*(1-Math.exp(-dt*(forward||reverse?2.2:4.0)));
  const aim=turn*.40;steerAngle+=(aim-steerAngle)*(1-Math.exp(-dt*7));
  yaw+=steerAngle*driveSpeed*dt/(r.key==='lifeguard'?1.0:2.0);
  pos.x=clamp(pos.x+Math.sin(yaw)*driveSpeed*dt,-1.4,27);
  pos.z=clamp(pos.z-Math.cos(yaw)*driveSpeed*dt,-134,125);
  wheelPhase+=driveSpeed*dt/r.radius;
  status.textContent='Free drive · '+Math.round(Math.abs(driveSpeed)*2.237)+' mph'+(autoDrive?' · Auto drive on':'');
 }else if(steering)steerAngle=.36*Math.sin(clock.value*1.9);else steerAngle*=Math.exp(-dt*6);
 stepRide(state,pos.x,pos.z,yaw,r,dt);
 const depths=tireDepths(pos.x,pos.z,yaw,r);
 if(running&&state.depth>.08)status.textContent='Tire in hole · Independent suspension active';
 else if(running&&driveDistance>12)status.textContent='Rear wheels clear · Suspension settling';
 model.root.position.set(pos.x,0,pos.z);model.root.rotation.y=-yaw;
 model.pose({heave:state.heave,pitch:state.pitch,roll:state.roll,depths,wheelPhase,steer:steerAngle});
 oldShadow.position.set(pos.x,.019,pos.z);newShadow.position.set(pos.x,.019,pos.z);
 oldTruck.position.set(pos.x,.015+state.heave,pos.z);
 const a=Math.acos(clamp(-Math.cos(view),-1,1)),candidate=clamp(Math.round(a/(pi/4)),0,4);
 if(sector<0||Math.abs(a-sector*pi/4)>pi/8+.08)sector=candidate;
 const keys=vehicleKeys(r);
 const key=keys[sector],flip=sector!==0&&sector!==4&&Math.sin(view)<0;
 const map=oldTexture(key,flip);
 if(oldTruck.material.map!==map){oldTruck.material.map=map;oldTruck.material.needsUpdate=true;wheelFX.setAsset(key);}
 oldTruck.scale.set(Math.hypot(r.width*Math.cos(a),r.length*Math.sin(a))*1.07,r.height,1);
 oldTruck.material.rotation=state.roll*Math.cos(view)-state.pitch*Math.sin(view);wheelFX.setPhase(wheelPhase);
 R.setScissorTest(false);R.setClearColor(0x102329,1);R.clear(true,true,true);
 renderPanel(old,$('oldPanel'));renderPanel(modern,$('newPanel'));R.setScissorTest(false);
 const active=running||manual||steering||orbit||drag||Math.abs(targetView-view)>.008;
 // Idle previews do not need to monopolize a GPU. Keep the canvas responsive.
 setTimeout(()=>requestAnimationFrame(loop),active?12:240);
}
const initialVehicle=new URLSearchParams(location.search).get('vehicle');
if(initialVehicle&&fleet[initialVehicle])chooseVehicle(initialVehicle);
window.__truckPrototype={get model(){return model},get vehicle(){return selected},get pos(){return pos},state,views,reset,chooseVehicle,get running(){return running},get manual(){return manual},get driveDistance(){return driveDistance},get sector(){return sector}};
requestAnimationFrame(loop);
