import * as T from './three.module.min.js';
import {DIG_SITE,holeCutGLSL,createDigHole,holeDepthAt,suspensionState,resetRide,stepRide} from './beach-hole.js';
import {attachRollingWheels} from './rolling-wheels.js';
import {createBeachLife} from './beach-life.js';
import {addBeachSigns,addBeachWalkovers,addWelcomeSign,addOneWaltonSign,createSignImpact} from './beach-signs.js';
const $=id=>document.getElementById(id),R=new T.WebGLRenderer({antialias:true}),S=new T.Scene,C=new T.PerspectiveCamera(58,1,.08,450);
document.body.append(R.domElement);
let renderScale=Math.min(devicePixelRatio,1.25);
function size(){R.setPixelRatio(renderScale);R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.fov=C.aspect<.9?74:62;C.updateProjectionMatrix()}size();onresize=size
const pi=Math.PI,rand=Math.random,clamp=T.MathUtils.clamp,clock={value:0};
S.fog=new T.FogExp2(0xd1e9ed,.004);
R.outputColorSpace=T.SRGBColorSpace; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.12;
S.add(new T.HemisphereLight(0xbce1ff,0xffe7c2,2.1));let sun=new T.DirectionalLight(0xfff6da,3.2);sun.position.set(-9,16,7);S.add(sun)
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.26*n(p*2.11)+.13*n(p*4.23)+.07*n(p*8.5);}
`;
const loader=new T.TextureLoader();
function loadTexture(path,done){const tex=loader.load(path,()=>{tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());tex.needsUpdate=true;done?.(tex)},undefined,()=>{});return tex}
const texReady={value:0}, atlas=loadTexture('./assets/surfaces.webp',()=>texReady.value=1);
const skyReady={value:0},skyMap=loadTexture('./assets/sky.webp',tex=>{tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;skyReady.value=1});
atlas.colorSpace=T.NoColorSpace;atlas.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
function surface(geo,frag,vert){let m=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:clock,atlas:{value:atlas},texReady,skyMap:{value:skyMap},skyReady},vertexShader:vert||'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform float t;uniform sampler2D atlas;uniform float texReady;uniform sampler2D skyMap;uniform float skyReady;'+noise+'void main(){'+frag+'gl_FragColor=vec4(col,1.);}'}));S.add(m);return m}
let sky=surface(new T.SphereGeometry(360,48,28),`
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
let beach=surface(new T.PlaneGeometry(520,650,104,130),`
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
let cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,24),mats={};
function part(g,color,x,y,z,a,b,c,geo=cube){let m=new T.Mesh(geo,mats[color]??=new T.MeshStandardMaterial({color,roughness:.62}));m.position.set(x,y,z);m.scale.set(a,b,c);g.add(m);return m}
function box(...args){return part(truck,...args)}
const truck=new T.Group();S.add(truck);
const white=0xfafcff,green=0x084633,black=0x151b22,glass=0x20394b,gold=0xf3be37,red=0xe22a25;
box(black,0,.49,0,1.75,.32,4.8);box(white,0,.89,0,2.04,.62,5.15);
box(white,0,1.23,-1.95,2.03,.21,1.24);box(glass,0,1.59,-.39,1.94,.77,2.03);box(white,0,2,-.39,2.02,.105,2.16)
box(black,0,2.12,-.3,1.63,.12,.29);box(black,0,1.22,1.55,1.84,.1,1.88)
box(white,0,1.35,2.51,2.03,.43,.14);box(black,0,1.57,2.51,2.04,.055,.15)
box(black,0,.61,2.62,2.15,.17,.25);box(black,0,1.49,2.59,.39,.085,.05)
let wheels=[];
for(let k of [-1,1]){
box(white,k*.966,1.36,1.54,.13,.42,1.85);box(black,k*.966,1.57,1.55,.15,.06,1.85)
box(white,k*.93,1.6,.58,.17,.82,.17);box(black,k*.99,1.59,-.43,.04,.77,.11)
box(black,k*1.12,1.57,-1.13,.33,.2,.19)
box(k<0?red:0x007aff,k*.5,2.2,-.3,.65,.08,.29)
box(red,k*.936,1.18,2.586,.17,.62,.06);box(white,k*.936,1.16,2.62,.17,.09,.03)
box(green,k*1.023,.83,0,.01,.26,5.1);box(gold,k*1.025,.982,0,.01,.033,5.1)
for(let z of [-1.64,1.86]){
let wheel=box(0x202127,k*.935,.443,z,.46,.39,.46,round);wheel.rotation.order='ZYX';wheel.rotation.z=pi/2;wheels.push(wheel)
box(0x87939c,k*1.14,.443,z,.27,.025,.27,round).rotation.z=pi/2
box(black,k*1.16,.443,z,.18,.026,.18,round).rotation.z=pi/2
for(let j=0;j<20;j++){let a=j*pi/10;part(wheel,black,Math.cos(a),0,Math.sin(a),.068,.95,.16).rotation.y=-a}
}}
function label(text,x,y,z,width,height,bg,fg){let cv=document.createElement('canvas');cv.width=1024;cv.height=200;let ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,200);ctx.font='1000 166px Arial';ctx.textAlign='center';ctx.fillStyle=fg;ctx.fillText(text,512,157,965);let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;let m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);truck.add(m)}
label('★ SHERIFF',0,1.213,2.59,1.65,.35,'#fafcff','#084633');label('WALTON COUNTY',0,.88,2.59,1.69,.24,'#084633','#fff');label('BEACH  20',0,.628,2.76,.4,.145,'#fff','#132e44')
box(gold,0,1.017,2.59,1.7,.032,.02)
const truckGeometry=[...truck.children];
const roles={
 sheriff:{label:'Sheriff',asset:'pickup',width:2.72,height:2.45,halfW:1.12,halfL:2.55,max:9,rev:3,acc:3.9,turn:.18,cam:7.65,camY:3.12},
 code:{label:'Code Compliance',asset:'code',width:2.65,height:2.45,halfW:1.12,halfL:2.55,max:9,rev:3,acc:3.9,turn:.18,cam:7.65,camY:3.12},
 lifeguard:{label:'Lifeguard ATV',asset:'lifeguard',width:1.36,height:2.08,halfW:.69,halfL:1.05,max:8,rev:2.7,acc:4.6,turn:.24,cam:6.6,camY:2.75},
 beachgoer:{label:'Beachgoer',asset:'beachgoer',width:.64,height:1.81,halfW:.35,halfL:.34,max:2.7,rev:1.3,acc:4.5,turn:1.9,cam:4.7,camY:2.25}
};
let role='sheriff',roleTextures={};
const photoVehicle=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,alphaTest:.025,depthWrite:true,toneMapped:false,side:T.DoubleSide}));
truck.add(photoVehicle);photoVehicle.visible=false;
const photoWheelFx=attachRollingWheels(T,photoVehicle.material);let playerWheelPhase=0;const ride=suspensionState();
for(const [id,r] of Object.entries(roles))loadTexture('./assets/'+r.asset+'.webp',tex=>{roleTextures[id]=tex;if(id===role)applyRole()});
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
const shctx=shadowCanvas.getContext('2d'),grad=shctx.createRadialGradient(64,64,6,64,64,64);
grad.addColorStop(0,'rgba(31,36,30,.72)');grad.addColorStop(.65,'rgba(31,36,30,.42)');grad.addColorStop(1,'rgba(31,36,30,0)');
shctx.fillStyle=grad;shctx.fillRect(0,0,128,128);
const shTex=new T.CanvasTexture(shadowCanvas);
let shade=new T.Mesh(new T.PlaneGeometry(3.65,5.0),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,toneMapped:false}));shade.rotation.x=-pi/2;shade.position.set(.26,.023,1.05);truck.add(shade);
const playerWalk=[];for(let i=0;i<4;i++)loadTexture('./assets/player-walk-'+i+'.webp',t=>playerWalk[i]=t);
let playerFlat=null;loadTexture('./assets/player-flat.webp',t=>playerFlat=t);
const contacts=[];
for(const sx of [-1.04,1.04]){const contact=new T.Mesh(new T.PlaneGeometry(.78,1.35),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.97}));contact.rotation.x=-pi/2;contact.position.set(sx,.026,1.22);truck.add(contact);contacts.push(contact);}
function applyRole(){
  const r=roles[role],walking=role==='beachgoer',tex=roleTextures[role];
  photoWheelFx.setAsset(r.asset);
  for(const obj of truckGeometry)obj.visible=!tex&&role==='sheriff';
  photoVehicle.visible=!!tex;
  if(tex){photoVehicle.material.map=tex;photoVehicle.material.needsUpdate=true;photoVehicle.scale.set(r.width,r.height,1)}
  photoVehicle.rotation.set(0,0,0);photoVehicle.material.opacity=1;shade.visible=true;
  photoVehicle.position.set(0,r.height*.5,walking?0:r.halfL*.41);
  shade.scale.set(walking?.24:r.halfW/1.12,walking?.18:r.halfL/2.55,1);shade.position.set(walking?.12:.26,.023,walking?0:r.halfL*.41);
  contacts.forEach((c,i)=>{c.visible=!walking;c.scale.setScalar(r.halfW/1.12);c.position.set((i?1:-1)*r.halfW*.93,.026,r.halfL*.48)});
}
// Natural dunes along the inland edge of the beach.
let dunes=new T.SphereGeometry(1,28,16);
const duneMat=new T.MeshStandardMaterial({color:0xe6d7c2,roughness:1});
loadTexture('./assets/dry-sand.webp',tex=>{tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,2);duneMat.map=tex;duneMat.needsUpdate=true;})
for(let i=0;i<79;i++){
  let z=126-i*4.6;let d=new T.Mesh(dunes,duneMat);d.position.set(39+rand()*2,-.45,z);d.scale.set(8+rand()*3,.85+rand()*1.55,8+rand()*4);S.add(d);
}
loadTexture('./assets/dunes.webp',tex=>{
  tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{img:{value:tex}},vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec2 v;varying vec3 w;uniform sampler2D img;void main(){vec4 sampleColor=texture2D(img,v);vec3 col=sampleColor.rgb;float a=sampleColor.a*smoothstep(0.,.04,v.x)*(1.-smoothstep(.96,1.,v.x))*smoothstep(0.,.065,v.y);if(a<.012)discard;float haze=smoothstep(45.,225.,length(w-cameraPosition))*.8;col=mix(col,vec3(.75,.87,.90),haze);gl_FragColor=vec4(col,a);}'});
  const span=66,height=22;
  for(let z=126;z>-260;z-=span*.90){let m=new T.Mesh(new T.PlaneGeometry(span,height),material);m.position.set(44,height*.5-.65,z);m.rotation.y=-pi/2;S.add(m);}
});
// Instanced sea oat stalks in scattered natural clumps rather than a uniform wall.
const stalkGeo=new T.BufferGeometry();
stalkGeo.setAttribute('position',new T.Float32BufferAttribute([-.019,0,0,.018,0,0,.045,.69,.08,.018,0,0,.085,.8,.12,.045,.69,.08,-.019,0,0,.045,.69,.08,-.032,.44,.06],3));stalkGeo.computeVertexNormals();
let grass=new T.InstancedMesh(stalkGeo,new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:1}),4200),dummy=new T.Object3D();
let ct=0;for(let c=0;c<300;c++){const gx=29+rand()*8,gz=115-rand()*365;for(let j=0;j<14;j++){dummy.position.set(gx+(rand()-.5)*1.15,.06,gz+(rand()-.5)*1.15);dummy.rotation.set((rand()-.5)*.45,rand()*pi*2,(rand()-.5)*.6);dummy.scale.set(.55+rand()*.5,.5+rand()*1.25,.9);dummy.updateMatrix();grass.setMatrixAt(ct,dummy.matrix);grass.setColorAt(ct,new T.Color().setHSL(.105+rand()*.075,.2+rand()*.18,.32+rand()*.32));ct++;}}
S.add(grass);
const privateSigns=addBeachSigns(T,S);
addBeachWalkovers(T,S);
const welcomeSign=addWelcomeSign(T,S);
const oneWaltonSign=addOneWaltonSign(T,S);

const tc=document.createElement('canvas');tc.width=64;tc.height=64;let tctx=tc.getContext('2d');
let tg=tctx.createLinearGradient(0,0,64,0);tg.addColorStop(0,'rgba(100,76,53,0)');tg.addColorStop(.2,'rgba(100,76,53,.48)');tg.addColorStop(.8,'rgba(100,76,53,.48)');tg.addColorStop(1,'rgba(100,76,53,0)');tctx.fillStyle=tg;tctx.fillRect(0,0,64,64);
tctx.fillStyle='rgba(52,41,28,.26)';for(let i=0;i<64;i+=16){tctx.beginPath();tctx.moveTo(8,i);tctx.lineTo(30,i+7);tctx.lineTo(56,i);tctx.lineTo(56,i+5);tctx.lineTo(30,i+12);tctx.lineTo(8,i+5);tctx.fill();}
let markTex=new T.CanvasTexture(tc);let markGeo=new T.PlaneGeometry(1,1).rotateX(-pi/2);
let marks=new T.InstancedMesh(markGeo,new T.MeshBasicMaterial({map:markTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.80}),1200);marks.count=0;marks.frustumCulled=false;S.add(marks)
// Free drive from the waterline to the dune toe. No timer or distance target.
const BEACH_TOE=29.5, SOUTH_END=65, NORTH_END=-150;
let cruise=false,keys={},state='pick',v=0,yaw=0,cameraYaw=0,lastX=3.1,lastZ=0,idx=0,noticeTimer=0,walkCycle=0,playerDown=0,playerImmune=0,respawnPoint=null,resumeAuto=false;
function notice(message){$('notice').textContent=message;$('notice').hidden=false;noticeTimer=2.5}
function playerHit(car,safe){
  if(role!=='beachgoer'||playerDown>0||playerImmune>0||state!=='play')return;
  respawnPoint=safe;resumeAuto=cruise;cruise=false;keys={};v=0;
  playerDown=2.6;playerImmune=5.6;
  notice('Knocked down! Back in a moment…');
}
const dogBark=new Audio('./assets/dog-bark.mp3');dogBark.preload='auto';dogBark.volume=.55;
function playDogBark(){if(!dogBark.paused)return;dogBark.currentTime=0;dogBark.play().catch(()=>{});}
const life=createBeachLife({T,S,roles,shadow:shTex,notice,bark:playDogBark});
const signImpact=createSignImpact(T,[...privateSigns.children,welcomeSign,oneWaltonSign],notice);
$('cruise').onclick=()=>{if(state!=='paused'&&state!=='pick'&&playerDown<=0)cruise=!cruise};
function reset(){
  playerWheelPhase=0;photoWheelFx.setPhase(0);resetRide(ride);
  cruise=false;playerDown=playerImmune=0;respawnPoint=null;resumeAuto=false;truck.position.set(role==='beachgoer'?3.55:3.1,0,0);yaw=cameraYaw=v=idx=marks.count=walkCycle=0;
  lastX=truck.position.x;lastZ=0;keys={};state='ready';$('end').hidden=true;$('tip').hidden=false;$('notice').hidden=true;
  const walking=role==='beachgoer';
  $('roleName').textContent=roles[role].label.toUpperCase();$('cruise').textContent=walking?'Auto Walk':'Auto Drive';
  $('msg').textContent=walking?'Explore the beach • Watch for traffic':'Explore the beach';
  $('tip').lastElementChild.textContent=walking?'SPACE TO AUTO WALK • ARROWS OR WASD':'SPACE TO AUTO DRIVE • ARROWS OR WASD';
  document.querySelector('[data-k=up]').setAttribute('aria-label',walking?'Walk forward':'Accelerate');
  document.querySelector('[data-k=down]').setAttribute('aria-label',walking?'Walk backward':'Brake and reverse');
  applyRole();life.reset(role,truck.position);signImpact.reset();
}
function menu(){cruise=false;keys={};state='pick';$('picker').hidden=false;document.body.classList.add('picking');$('end').hidden=true}
for(const button of document.querySelectorAll('[data-role]'))button.onclick=()=>{role=button.dataset.role;reset();$('picker').hidden=true;document.body.classList.remove('picking')};
$('changeRole').onclick=$('menuReturn').onclick=menu;
function stop(){if(state==='pick')return;cruise=false;keys={};state='paused';$('end').hidden=false;$('title').textContent='Paused';$('score').textContent=role==='beachgoer'?'Walk with the arrows or WASD.':'▲ drives forward. ▼ brakes, then reverses.';$('resume').hidden=false}
$('restart').onclick=reset;$('resume').onclick=()=>{state='play';$('end').hidden=true};$('pause').onclick=()=>{if(state==='paused')$('resume').click();else stop()};
let controls={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
onkeydown=e=>{if($('aboutDialog')?.open||e.target?.closest?.('form[data-signup]'))return;if(e.code==='Space'&&state!=='pick'){e.preventDefault();if(!e.repeat&&state!=='paused'&&playerDown<=0)cruise=!cruise;return}if(e.key==='Escape'&&!e.repeat&&state!=='pick')$('pause').click();if(controls[e.key]&&state!=='pick'){e.preventDefault();keys[controls[e.key]]=1}};
onkeyup=e=>{if(!$('aboutDialog')?.open)keys[controls[e.key]]=0};
for(let el of document.querySelectorAll('[data-k]')){el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys[el.dataset.k]=1};el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>keys[el.dataset.k]=0}
onblur=()=>{keys={};if(state==='play')stop()};
reset();menu();
let prev=performance.now(),frameSum=0,frameCount=0,perfCheck=prev;
function loop(now){
  const dt=Math.min(.15,(now-prev)/1000);frameSum+=now-prev;frameCount++;prev=now;clock.value+=dt;
  if(now-perfCheck>1700&&frameCount>3){let avg=frameSum/frameCount;if(avg>41&&renderScale>.75){renderScale=Math.max(.75,renderScale*.82);size()}perfCheck=now;frameSum=0;frameCount=0}
  const p=truck.position,r=roles[role],walking=role==='beachgoer';
  if(keys.down)cruise=false;
  if(state==='ready'&&(keys.up||keys.down||keys.left||keys.right||cruise)){state='play';$('tip').hidden=true}
  if(state==='play'&&walking){
    playerImmune=Math.max(0,playerImmune-dt);
    if(playerDown>0){
      playerDown=Math.max(0,playerDown-dt);
      if(playerDown===0&&respawnPoint){
        p.set(respawnPoint.x,0,respawnPoint.z);respawnPoint=null;playerImmune=3;
        cruise=resumeAuto;keys={};notice('Back on your feet!');
      }
    }
  }
  if(state==='play'&&playerDown<=0){
    const throttle=(keys.up||cruise||0)-(keys.down||0),steer=(keys.right||0)-(keys.left||0);
    v=throttle?clamp(v+dt*throttle*(v*throttle<0?10:r.acc),-r.rev,r.max):Math.sign(v)*Math.max(0,Math.abs(v)-dt*3.1);
    yaw+=steer*(walking?r.turn:v*r.turn)*dt;
    const sideExtent=r.halfW*Math.abs(Math.cos(yaw))+r.halfL*Math.abs(Math.sin(yaw));
    const longExtent=r.halfL*Math.abs(Math.cos(yaw))+r.halfW*Math.abs(Math.sin(yaw));
    const nextX=p.x+Math.sin(yaw)*v*dt,nextZ=p.z-Math.cos(yaw)*v*dt;
    const shore=.10+sideExtent,dune=BEACH_TOE-sideExtent;
    const nx=clamp(nextX,shore,dune);let nz=nextZ,wrapped=false;
    // Continue on the other end of the same coastal strip without resetting role, speed or audio.
    if(nz<NORTH_END+longExtent){nz=SOUTH_END-longExtent-.4;wrapped=true}
    else if(nz>SOUTH_END-longExtent){nz=NORTH_END+longExtent+.4;wrapped=true}
    // This is a free-roam game. Walking past people, gear and sandcastles
    // never traps the player; moving vehicles retain their impact interactions.
    if(!walking&&Math.abs(v)>.5&&!wrapped){life.playerContact(nx,nz,yaw,r,v);signImpact.contact(nx,nz,yaw,r,v)}
    p.x=nx;p.z=nz;
    if(wrapped){resetRide(ride);lastX=p.x;lastZ=p.z;idx=marks.count=0;life.reset(role,p,true);signImpact.reset();}
    const sideHit=Math.abs(nextX-nx)>.008;
    // Waterline and dune toe are sliding edges. Keep forward momentum and
    // steering so getting onto the sand again never requires reversing.
    if(sideHit&&!walking&&!steer&&Math.abs(v)>.2){
      const parallel=Math.round(yaw/pi)*pi;
      yaw+=clamp(parallel-yaw,-dt*1.3,dt*1.3);
    }
    for(let w of wheels)w.rotation.y+=v*dt/.45;
    if(!walking){playerWheelPhase+=v*dt/(role==='lifeguard'?.32:.43);photoWheelFx.setPhase(playerWheelPhase);}
    if(walking){walkCycle+=Math.abs(v)*dt*4.2;photoVehicle.position.y=r.height*.5+Math.abs(Math.sin(walkCycle*Math.PI/2))*.023}
    if(!walking&&Math.hypot(lastX-p.x,lastZ-p.z)>.22){lastX=p.x;lastZ=p.z;for(let k of [-1,1]){
      dummy.position.set(p.x+k*r.halfW*.84*Math.cos(yaw)-r.halfL*.67*Math.sin(yaw),.009,p.z+r.halfL*.67*Math.cos(yaw)+k*r.halfW*.84*Math.sin(yaw));if(holeDepthAt(dummy.position.x,dummy.position.z)>.02)continue;dummy.rotation.set(0,-yaw,0);dummy.scale.set(walking?.2:r.halfW*.35,1,Math.max(.24,Math.abs(v)*dt*1.15));dummy.updateMatrix();marks.setMatrixAt(idx++%1200,dummy.matrix)}
      marks.count=Math.min(idx,1200);marks.instanceMatrix.needsUpdate=true;
    }
  }
  // Simulated suspension remains frozen when paused and returns to
  // level sand naturally once the last wheel climbs out of the hole.
  if(!walking&&state==='play')stepRide(ride,p.x,p.z,yaw,r,dt);
  truck.rotation.y=-yaw;truck.rotation.z=0;
  cameraYaw+=(yaw-cameraYaw)*(1-Math.exp(-dt*6));
  const cx=Math.sin(cameraYaw),cz=Math.cos(cameraYaw),dist=r.cam*(C.aspect<.9?1.13:1);
  C.position.set(p.x-cx*dist,r.camY+(walking?0:ride.heave*.46),p.z+cz*dist);
  const off=C.aspect<.9?.35:walking?.50:1.05;
  const look=walking?4.0:7;
  C.lookAt(p.x+cx*look+cz*off,walking?.96:.90+ride.heave*.22,p.z-cz*look+cx*off);
  sky.position.copy(C.position);
  life.update(dt,{player:p,role,yaw,v,state,camera:C,waterTime:clock.value,playerVulnerable:walking&&playerDown<=0&&playerImmune<=0,onPlayerHit:playerHit});
  photoVehicle.rotation.set(walking?0:-.06,0,0);photoVehicle.material.opacity=1;
  if(walking){
    if(playerDown>0){
      const tex=playerFlat||roleTextures.beachgoer;
      if(tex&&photoVehicle.material.map!==tex){photoVehicle.material.map=tex;photoVehicle.material.needsUpdate=true}
      photoVehicle.rotation.x=-Math.PI/2;
      photoVehicle.position.set(0,.045,0);photoVehicle.scale.set(1.9,playerFlat?1.9*playerFlat.image.height/playerFlat.image.width:.8,1);
      shade.visible=false;
    }else{
      shade.visible=true;photoVehicle.position.set(0,r.height*.5+Math.abs(Math.sin(walkCycle*Math.PI/2))*.023,0);
      const tex=(Math.abs(v)>.12?playerWalk[Math.floor(walkCycle)%4]:null)||roleTextures.beachgoer;
      if(tex&&photoVehicle.material.map!==tex){photoVehicle.material.map=tex;photoVehicle.material.needsUpdate=true}
      if(tex)photoVehicle.scale.set(tex===roleTextures.beachgoer?r.width:r.height*tex.image.width/tex.image.height,r.height,1);
      if(playerImmune>0)photoVehicle.material.opacity=.75+.25*Math.cos(playerImmune*9)**2;
    }
  }else{
    shade.visible=true;
    photoVehicle.position.set(0,r.height*.5+ride.heave,r.halfL*.41);
    photoVehicle.rotation.set(-.06+ride.pitch,0,ride.roll);
    // The rear photographic vehicle remains grounded, with a pronounced
    // suspension lean/rock instead of the entire truck teleporting.
  }
  if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0)$('notice').hidden=true}
  $('speed').textContent=Math.round(Math.abs(v)*2.237);$('cruise').classList.toggle('on',cruise);
  for(let b of document.querySelectorAll('[data-k]'))b.classList.toggle('on',!!keys[b.dataset.k]);
  R.render(S,C);$('load').style.display='none';requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
