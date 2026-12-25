import * as T from './three.module.min.js';
import {createV2World} from './beach-v2-world.js?v=2';
import {makeBeachGulls} from './beach-v2-gulls.js?v=1';
import {createSheriffTruck} from './sheriff-prototype-model.js?v=5';
import {createLifeguardATV} from './lifeguard-prototype-model.js?v=7';
import {makeBeachPerson} from './beach-person-model.js?v=6';
import {makeBeachLife} from './beach-life-models.js?v=5';
import {makeBeachProps} from './beach-prop-models.js?v=2';
import {batchStaticMeshes} from './vehicle-batching.js';
import {DIG_SITE,stepRide,resetRide,suspensionState,tireDepths,holeDepthAt} from './beach-hole.js';

const $=id=>document.getElementById(id),clamp=T.MathUtils.clamp,PI=Math.PI,TAU=PI*2;
// Reuse the original, user-supplied soundtrack already used in V1.
const soundtrack=typeof Audio==='function'?new Audio('/assets/soundtrack.mp3'):null,bark=typeof Audio==='function'?new Audio('/assets/dog-bark.mp3'):null;
let soundEnabled=true,soundStarted=false,barkEvents=0;
if(soundtrack){soundtrack.loop=true;soundtrack.volume=.63;soundtrack.preload='auto';}
if(bark){bark.preload='auto';bark.volume=.52;}
function soundStatus(){for(const id of ['sound','menuSound','pauseSound']){const b=$(id);if(b){b.textContent=!soundEnabled?'Sound off':soundStarted?'Sound on':'Enable sound';b.setAttribute('aria-pressed',String(soundEnabled&&soundStarted));}}}
function startSound(){if(!soundtrack||!soundEnabled)return;soundtrack.play().then(()=>{soundStarted=true;soundStatus()}).catch(()=>{soundStarted=false;soundStatus()});}
function toggleSound(){if(soundEnabled&&soundStarted){soundEnabled=false;soundtrack?.pause();bark?.pause();soundStarted=false;}else{soundEnabled=true;startSound();}soundStatus();}
function patrolBark(g,distance){barkEvents++;if(bark&&soundEnabled){bark.currentTime=0;bark.volume=Math.max(.22,.65-distance*.045);bark.play().catch(()=>{});}}
const stage=$('stage');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch(error){stage.innerHTML='<div class="error">This device needs WebGL to play the V2 preview.<br><a style="color:white" href="/">Play the original game</a></div>';throw error}
const mobile=matchMedia('(max-width: 750px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const world=createV2World(T,renderer),scene=world.scene,camera=new T.PerspectiveCamera(60,1,.08,750);
const ZSTART=42,ZEND=-205,LANES=[2.25,5.40],props=makeBeachProps(T),equipment=[],adults=[],activities=[],vehicles={};
const faceWater=PI/2,gulls=makeBeachGulls(T,scene,ZEND,ZSTART);
function makeShadow(w,d){
 const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(30,35,29,.29)');g.addColorStop(.55,'rgba(40,43,35,.18)');g.addColorStop(1,'rgba(50,47,35,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
 const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.85}));m.position.y=.007;m.renderOrder=.5;scene.add(m);return m;
}
const personShadowTexture=(()=>{const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(43,37,24,.26)');g.addColorStop(.55,'rgba(43,37,24,.12)');g.addColorStop(1,'rgba(43,37,24,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
function personShadow(w=.85,d=.68){const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI/2),new T.MeshBasicMaterial({map:personShadowTexture,transparent:true,depthWrite:false,opacity:.8}));o.position.y=.006;scene.add(o);return o}
function put(o,x,z,yaw=0,r=.45,kind='gear'){
 batchStaticMeshes(T,o);o.position.set(x,.004,z);o.rotation.y=yaw;scene.add(o);
 const a={root:o,x,z,yaw,r,kind,hit:false,tip:0};equipment.push(a);return a;
}
// First landmark, then beach groups rather than a line of repeated assets.
put(props.sign('welcome'),8.5,31.5,0,.9,'sign');
function chairs(x,z,colors=['blue','blue'],rental=false){
 const arr=[];colors.forEach((c,i)=>arr.push(put(props.chair(rental?'rental':'portable',c),x,z+i*.92,faceWater,.43,'chair')));
 put(props.umbrella(colors[0],1.13),x+.82,z+.40,.10,.35,'umbrella');put(props.cooler(),x+.85,z+colors.length*.89,faceWater,.35,'cooler');return arr;
}
const seatGroups=[];
for(const [x,z,colors,rental] of [
 [8.2,24.2,['blue','turquoise'],true],[18.5,15,['orange','blue']],[7.9,3.1,['blue','turquoise'],true],
 [21.6,-5,['blue','orange','turquoise']],[11.8,-12.2,['orange','turquoise']],[6.9,-24.8,['orange','blue']],
 [15,-37,['blue','turquoise','orange']],[8.8,-52.5,['blue','orange']],[6.9,-62,['turquoise','blue']],
 [18,-73,['orange','turquoise']],[9.8,-83,['blue','orange','blue']],[14.2,-100,['turquoise','blue']],
 [20.1,-112,['orange','turquoise','orange']],[11.2,-126,['blue','blue']],[15.7,-143,['turquoise','orange']],
 [7.1,-160,['blue','turquoise']]])seatGroups.push(chairs(x,z,colors,rental));
for(const [x,z,yaw,color] of [[15,27,.15,'blue'],[16.8,-1.6,.13,'turquoise'],[20.2,-49.5,-.16,'orange'],[23,-87,.2,'blue'],[16,-117,-.1,'turquoise'],[23,-151,.2,'orange']]){
 put(props.canopy(),x,z,yaw,1.1,'canopy');put(props.chair('portable',color),x,z-.4,faceWater,.4,'chair');put(props.chair('portable','blue'),x,z+.6,faceWater,.4,'chair');
}
const castleSites=[[4.9,19],[3.9,-7.8],[7.7,-17.1],[5.4,-31.6],[9.1,-43],[3.8,-55],[8.3,-64],[4.5,-88],[12.5,-105],[5.5,-119],[9.2,-139],[4.3,-153]];
for(const [x,z] of castleSites)put(props.castle(),x,z,.22,.53,'castle');
const towelSites=[[4.9,12.3,'pink'],[13.4,6,'blue'],[4.4,-12.3,'pink'],[9.6,-20.8,'blue'],[3.35,-40.6,'blue'],[7.8,-57.8,'pink'],[5.1,-93,'pink'],[15.1,-123,'blue'],[4.6,-149,'pink']];
for(const [x,z,c] of towelSites)put(props.towel(c),x,z,faceWater,.45,'towel');
put(props.sign('private'),11.7,-169.8,0,.65,'sign');put(props.sign('trespass'),23.5,-173.7,-.15,.55,'sign');
for(let row=0;row<2;row++)for(let i=0;i<10;i++)put(props.chair('rental','blue'),6.1+row*2.6,-176-i*2.4,faceWater,.41,'chair');
put(props.sign('onewalton'),11.2,-202.2,0,.9,'sign');
for(const layout of [
 {swimX:-3.5,swimZ:24,fishZ:13,codeX:5.6,codeZ:7},
 {swimX:-4.5,swimZ:-3,fishZ:-14,codeX:5.6,codeZ:-20},
 {swimX:-5.6,swimZ:-47,fishZ:-53.8,codeX:6.3,codeZ:-61.8,chairMeasure:true},
 {swimX:-3.8,swimZ:-112,fishZ:-118,codeX:7.2,codeZ:-105},
 {swimX:-4.6,swimZ:-177,fishZ:-151,codeX:6.2,codeZ:-164,chairMeasure:true}
]){const life=makeBeachLife(T,layout);scene.add(life.root);activities.push({life,centers:[layout.swimZ,layout.fishZ,layout.codeZ]})}
function spawnAdult(id,x,z,kind='walk',extra={}){
 const p=makeBeachPerson(T,id,'crowd');scene.add(p.root);
 const scale=extra.scale??1;p.root.scale.setScalar(scale);
 const a={p,root:p.root,kind,x,z,baseX:x,baseZ:z,heading:extra.heading??0,baseHeading:extra.heading??0,phase:extra.phase??0,scale,speed:extra.speed??p.speed,hit:false,fall:0,seat:extra.seat??null,shadow:personShadow(kind==='relax'?1.5:.85,kind==='relax'?.72:.62)};
 adults.push(a);placeAdult(a);return a
}
function placeAdult(a){
 const o=a.root;
 if(a.kind==='relax'){o.rotation.set(PI/2,faceWater,0,'YXZ');o.position.set(a.x-.86*a.scale,.178*a.scale,a.z);a.p.poseActivity('relax',0)}
 else if(a.kind==='sit'){o.rotation.set(0,faceWater,0);o.position.set(a.x+.07,.34-a.scale*a.p.descriptor.height*.48,a.z);/* hip height corrected below */o.position.y=.39-a.scale*a.p.bones[0].position.y;a.p.poseActivity('sit',0)}
 else{o.rotation.set(0,-a.heading,0);o.position.set(a.x,0,a.z);a.p.animate(0,false)}
 o.scale.setScalar(a.scale);a.shadow.position.set(a.x,.007,a.z);
}
for(const [i,[x,z,c]] of towelSites.entries())spawnAdult(i%2?'woman':'man',x,z,'relax',{scale:.92+(i%5)*.015});
for(const [i,seats] of seatGroups.entries()){
 const chair=seats[i%seats.length];spawnAdult(i%2?'man':'woman',chair.x,chair.z,'sit',{scale:i%2?.94:.96,seat:chair,phase:i*.37});
 if(i%3===0&&seats.length>1){const other=seats[(i+1)%seats.length];spawnAdult(i%2?'woman':'man',other.x,other.z,'sit',{scale:.95,seat:other,phase:i*.41})}
}
for(const [i,[x,z,h]] of [[4.2,28,0],[10.7,17,PI],[4.2,3,0],[5.8,-10,PI],[9.1,-16,0],[4.1,-28,PI],[6.9,-39,0],[4.6,-50,PI],[9.5,-62,0],[3.9,-72,PI],[12.6,-81,0],[5.2,-96,PI],[9.7,-110,0],[4.2,-123,PI],[17,-135,0],[6.2,-148,PI],[3.95,-162,0],[14.1,-181,PI]].entries()){
 spawnAdult(i%2?'woman':'man',x,z,'walk',{heading:h,scale:.90+(i%4)*.041,phase:i*.17,speed:.83+(i%3)*.11});
}
// Real child-sized, separately textured 3D castle builders. They stand
// and move aside when patrols approach, retaining their identity and clothing.
const castleKids=[];
for(const [i,site] of castleSites.entries()){
 if(i%3===2)continue;
 const [x,z]=site;
 for(let j=0;j<(i%3===0?2:1);j++){
  const model=makeBeachPerson(T,(i+j)%2?'boy':'girl','crowd');scene.add(model.root);
  const bx=x+(j?-.63:.68),bz=z+(j?.38:-.47);
  const kid={model,root:model.root,x:bx,z:bz,bx,bz,heading:Math.atan2(x-bx,bz-z),dodging:false,shadow:personShadow(.52,.48)};
  castleKids.push(kid);
 }
}
function updateCastleKids(center,dt){
 for(const k of castleKids){
  const near=Math.abs(center-k.z)<48;k.root.visible=k.shadow.visible=near;if(!near)continue;
  const danger=playing&&Object.values(vehicles).some(v=>v.active!==false&&Math.abs(v.z-k.z)<8&&Math.abs(v.x-k.x)<2.25&&Math.abs(v.speed)>.5);
  const tx=danger?Math.min(28,k.bx+3.1):k.bx,tz=k.bz,dx=tx-k.x,dz=tz-k.z,dist=Math.hypot(dx,dz);
  if(dist>.045){const step=Math.min(dist,dt*(danger?1.95:.85));k.x+=dx/dist*step;k.z+=dz/dist*step;k.root.position.set(k.x,0,k.z);k.root.rotation.set(0,-Math.atan2(dx,-dz),0);k.model.animate(time*(danger?1.55:1),true);}
  else if(danger){k.root.position.set(k.x,0,k.z);k.model.animate(0,false);}
  else{k.root.position.set(k.x,.31-k.model.bones[0].position.y,k.z);k.root.rotation.set(0,-k.heading,0);k.model.poseActivity('castle',time+k.bx);}
  k.shadow.position.set(k.x,.008,k.z);
 }
}
// A seated beachgoer looks different from a walker without swapping models.
// Far groups are hidden rather than running skinning for the whole course.
// A metal detector with a swinging coil and a prone surfer on a true board.
const detector=makeBeachPerson(T,'man','crowd');scene.add(detector.root);detector.root.position.set(10.1,0,-32.8);detector.root.rotation.y=.32;
const detectGroup=new T.Group();scene.add(detectGroup);
const black=new T.MeshStandardMaterial({color:0x303b3c,roughness:.75}),steel=new T.MeshStandardMaterial({color:0x828e91,roughness:.45,metalness:.3});
const shaft=new T.Mesh(new T.CylinderGeometry(.019,.015,1,12),steel);detectGroup.add(shaft);shaft.castShadow=true;
const searchCoil=new T.Mesh(new T.TorusGeometry(.155,.018,12,40).rotateX(-PI/2),black);detectGroup.add(searchCoil);searchCoil.castShadow=true;
const controlBox=new T.Mesh(new T.BoxGeometry(.12,.06,.17),black);detectGroup.add(controlBox);
const boardGroup=new T.Group();scene.add(boardGroup);
const board=new T.Mesh(new T.SphereGeometry(1,48,24).scale(.39,.064,1.16),new T.MeshStandardMaterial({color:0xf5eee0,roughness:.37}));board.position.y=.115;board.castShadow=true;boardGroup.add(board);
const boardStripe=new T.Mesh(new T.SphereGeometry(1,36,18).scale(.055,.009,1.06),new T.MeshStandardMaterial({color:0x187c9c,roughness:.5}));boardStripe.position.y=.175;boardGroup.add(boardStripe);
// The original photographic offshore activity art is retained at a distance;
 // close-to-shore swimmers and the board rider remain rigged 3D characters.
 const waterScenes=[];
 for(const [asset,x,z,h] of [
 ['water-raft',-11,29,.62],['water-family',-8,9,.86],['water-couple',-12,-20,.66],
 ['water-ring',-9,-42,.53],['water-family',-12,-77,.83],['water-raft',-8,-93,.62],
 ['water-couple',-10,-134,.66],['water-ring',-11,-155,.53],['water-family',-8,-185,.83]
 ]){const tex=world.loader.load('/assets/'+asset+'.webp',()=>{if(tex.image?.width)sprite.scale.x=h*tex.image.width/tex.image.height});tex.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.06}));sprite.center.set(.5,0);sprite.scale.set(h*1.65,h,1);sprite.position.set(x,.025,z);scene.add(sprite);waterScenes.push({sprite,x,z,h})}
const boardRider=makeBeachPerson(T,'swimmer','crowd');boardGroup.add(boardRider.root);boardRider.root.rotation.x=-PI/2+.035;boardRider.root.position.set(0,.247,.86);boardRider.poseActivity('board',0);
function updateExtras(center,t){
 for(const [i,w] of waterScenes.entries()){w.sprite.visible=Math.abs(w.z-center)<75;w.sprite.position.set(w.x+.25*Math.sin(t*.48+i),.025+.045*Math.sin(t*1.8+i),w.z+.55*Math.sin(t*.17+i))}
 const dVisible=Math.abs(center+32.8)<38,bVisible=Math.abs(center+29.3)<40;
 detector.root.visible=detectGroup.visible=dVisible;boardGroup.visible=bVisible;
 if(dVisible){detector.root.position.z=-32.8+.7*Math.sin(t*.21);detector.poseActivity('detect',t);let h=detector.bones.find(b=>b.name==='hand-1').localToWorld(new T.Vector3(0,-.065,0));const tip=new T.Vector3(detector.root.position.x+.48*Math.sin(t*2),.095,detector.root.position.z-.64);shaft.position.copy(h).add(tip).multiplyScalar(.5);const dir=tip.clone().sub(h);shaft.scale.y=dir.length();shaft.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());searchCoil.position.copy(tip);controlBox.position.copy(h).add(new T.Vector3(0,.04,-.08));controlBox.rotation.y=detector.root.rotation.y;}
 if(bVisible){boardGroup.position.set(-6.6,.027*Math.sin(t*2.3),-29.3+.30*Math.sin(t*.20));boardGroup.rotation.set(.025*Math.sin(t*2.2),.34,.04*Math.sin(t*2.1));boardRider.poseActivity('board',t)}
}
const walker=makeBeachPerson(T,'man');scene.add(walker.root);walker.root.visible=false;
const walkerShadow=personShadow();
const fleet={
 sheriff:{label:'Sheriff pickup',halfW:1.12,halfL:2.55,radius:.466,top:9,cam:7.8,eye:3.12,aim:1.16},
 code:{label:'Code Compliance',halfW:1.12,halfL:2.50,radius:.466,top:9,cam:7.8,eye:3.12,aim:1.12},
 lifeguard:{label:'Lifeguard ATV',halfW:.714,halfL:1.206,radius:.405,top:8.6,cam:6.6,eye:2.6,aim:.92}
};
function addVehicle(role,index){
 const data=fleet[role],model=role==='lifeguard'?createLifeguardATV(T):createSheriffTruck(T,role);scene.add(model.root);
 return {role,data,model,root:model.root,x:LANES[index%2],z:ZSTART-index*27-15,yaw:index%2?PI:0,speed:0,direction:index%2?-1:1,wheel:0,steer:0,ride:suspensionState(),shadow:makeShadow(data.halfW*3.1,data.halfL*2.45)}
}
vehicles.sheriff=addVehicle('sheriff',0);vehicles.code=addVehicle('code',1);vehicles.lifeguard=addVehicle('lifeguard',2);
// The two opposing lanes stay near the water. Each traffic vehicle maintains
// its own longitudinal spacing. No NPC may rotate sideways to change lanes.
const trafficOrder=['sheriff','code','lifeguard'];
let walkerPatrol=null,walkerNext=0,walkerSequence=0;
let role=null,playing=false,paused=false,auto=false,time=0,lap=0,player={x:3.6,z:ZSTART,yaw:0,speed:0,wheel:0,steer:0},walkerCycle=0,stumble=0,toastUntil=0,lastTrack=null;
const keys=new Set(),camPos=new T.Vector3(14,5.1,39),camLook=new T.Vector3(5.7,.8,16);
const treadTexture=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='rgba(106,91,68,.16)';ctx.fillRect(3,0,58,128);ctx.strokeStyle='rgba(100,88,69,.65)';ctx.lineWidth=5;for(let i=-10;i<128;i+=19){ctx.beginPath();ctx.moveTo(7,i);ctx.lineTo(27,i+7);ctx.moveTo(57,i);ctx.lineTo(37,i+7);ctx.stroke()}return new T.CanvasTexture(c)})();
const TRACK_LIMIT=850,tracks=new T.InstancedMesh(new T.PlaneGeometry(.25,.51).rotateX(-PI/2),new T.MeshBasicMaterial({map:treadTexture,transparent:true,opacity:.45,depthWrite:false}),TRACK_LIMIT);
tracks.count=0;tracks.instanceMatrix.setUsage(T.DynamicDrawUsage);tracks.frustumCulled=false;scene.add(tracks);let trackCount=0,trackNext=0;
const dummy=new T.Object3D();
function eraseTracks(){trackCount=0;trackNext=0;tracks.count=0;lastTrack=null}
function tireTracks(v){
 if(Math.abs(v.speed)<.2||v.x<.3||holeDepthAt(v.x,v.z)>0){lastTrack=null;return}
 if(lastTrack&&Math.hypot(v.x-lastTrack.x,v.z-lastTrack.z)<.43)return;
 lastTrack={x:v.x,z:v.z};const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
 for(const side of [-1,1]){
  let dx=side*v.data.halfW*.86,dz=-v.data.halfL*.69;dummy.position.set(v.x+dx*c+dz*s,.008,v.z+dx*s-dz*c);dummy.rotation.set(0,-v.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();tracks.setMatrixAt(trackNext,dummy.matrix);trackNext=(trackNext+1)%TRACK_LIMIT;trackCount=Math.min(trackCount+1,TRACK_LIMIT);
 }
 tracks.count=trackCount;tracks.instanceMatrix.needsUpdate=true;
}
function refreshTraffic(){
 walkerPatrol=null;walkerNext=time+.7;walkerSequence=Math.floor(Math.random()*3);
 if(role==='walker'){for(const v of Object.values(vehicles)){v.speed=0;v.root.visible=false;v.shadow.visible=false;v.direction=1;v.x=LANES[1];v.yaw=0;v.active=false;resetRide(v.ride);}return;}
 for(const v of Object.values(vehicles))v.active=true;
 let k=0;
 for(const type of trafficOrder){const v=vehicles[type];resetRide(v.ride);v.speed=0;v.wheel=0;v.steer=0;
  if(type===role){v.x=player.x;v.z=player.z;v.yaw=player.yaw;continue}
  // One vehicle initially ahead and another approaching from behind.
  const dirs=[-1,1,1],d=dirs[k];v.direction=d;v.x=LANES[d===1?1:0];v.z=[9,46,-27][k];v.yaw=d===1?0:PI;v.speed=[4.1,4.7,4.1][k];k++;
 }
}
function resetObjects(){
 for(const a of equipment){a.hit=false;a.tip=0;a.root.position.set(a.x,.004,a.z);a.root.rotation.set(0,a.yaw,0);a.root.scale.set(1,1,1)}
 for(const k of castleKids){k.x=k.bx;k.z=k.bz;}for(const g of activities)g.barkNear=false;
 for(const a of adults){a.hit=false;a.fall=0;a.x=a.baseX;a.z=a.baseZ;a.heading=a.baseHeading;placeAdult(a)}
}
function notice(msg,seconds=2.7){$('toast').textContent=msg;$('toast').hidden=false;toastUntil=time+seconds}
function setAuto(v){auto=!!v;$('auto').setAttribute('aria-pressed',String(auto));$('auto').textContent=(role==='walker'?'Auto walk':'Auto drive')+(auto?' · ON':'')}
function resetRun(resetLap=true){
 player={x:role==='walker'?3.8:4.35,z:ZSTART-3,yaw:0,speed:0,wheel:0,steer:0};time=0;if(resetLap)lap=0;stumble=0;walkerCycle=0;keys.clear();setAuto(false);resetObjects();refreshTraffic();eraseTracks();gulls.reset();
 camPos.set(player.x,role==='walker'?2.25:fleet[role].eye,player.z+(role==='walker'?4.5:fleet[role].cam));camLook.set(player.x,role==='walker'?1.1:fleet[role].aim,player.z-4);camera.position.copy(camPos);camera.lookAt(camLook);
 $('toast').hidden=true;$('speed').textContent='0';$('speedUnit').textContent=role==='walker'?'MPH':'MPH';
}
function chooseRole(r){
 startSound();role=r;playing=true;paused=false;walker.root.visible=r==='walker';walkerShadow.visible=r==='walker';
 $('picker').hidden=true;$('pauseMenu').hidden=true;$('hud').hidden=false;$('roleLabel').textContent=r==='walker'?'Beachgoer':fleet[r].label;resetRun();notice('Arrow keys or WASD · Space for auto',4);
}
function pause(){if(!playing)return;paused=true;keys.clear();$('pauseMenu').hidden=false}
function resume(){if(!playing)return;paused=false;keys.clear();$('pauseMenu').hidden=true}
function chooseAgain(){playing=false;paused=false;role=null;walker.root.visible=false;walkerShadow.visible=false;keys.clear();$('picker').hidden=false;$('hud').hidden=true;$('pauseMenu').hidden=true;refreshTraffic()}
for(const id of ['sound','menuSound','pauseSound']){const b=$(id);if(b)b.onclick=toggleSound;}soundStatus();startSound();
for(const b of document.querySelectorAll('[data-role]'))b.onclick=()=>chooseRole(b.dataset.role);
$('auto').onclick=()=>setAuto(!auto);$('pause').onclick=pause;$('resume').onclick=resume;$('restart').onclick=()=>{resetRun();resume()};$('changeRole').onclick=chooseAgain;
const map={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',w:'w',a:'a',s:'s',d:'d',W:'w',A:'a',S:'s',D:'d'};
addEventListener('keydown',e=>{if(!playing)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat&&!paused)setAuto(!auto);return}if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(!e.repeat){e.preventDefault();paused?resume():pause()}return}if(map[e.key]&&!paused){e.preventDefault();keys.add(map[e.key])}});
addEventListener('keyup',e=>{if(map[e.key])keys.delete(map[e.key])});
addEventListener('blur',()=>{keys.clear();for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('pressed')});
for(const b of document.querySelectorAll('[data-key]')){
 const key=b.dataset.key,on=e=>{e.preventDefault();if(!playing||paused)return;b.setPointerCapture(e.pointerId);keys.add(key);b.classList.add('pressed')},off=()=>{keys.delete(key);b.classList.remove('pressed')};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
}
function vehiclePose(v,dt){
 v.root.position.set(v.x,0,v.z);v.root.rotation.y=-v.yaw;
 const ride=stepRide(v.ride,v.x,v.z,v.yaw,v.data,dt);const depths=tireDepths(v.x,v.z,v.yaw,v.data);v.wheel+=v.speed*dt/v.data.radius;
 v.model.pose({heave:ride.heave,pitch:ride.pitch,roll:ride.roll,depths,wheelPhase:v.wheel,steer:v.steer});
 v.shadow.position.set(v.x,.011,v.z);v.shadow.rotation.y=-v.yaw;v.shadow.visible=v.root.visible;
}
function wrap(z){const len=ZSTART-ZEND+12;return z<ZEND-6?z+len:z>ZSTART+6?z-len:z}
function hitRect(v,x,z,r=0){
 const dx=x-v.x,dz=z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw),lx=dx*c+dz*s,lz=dx*s-dz*c;
 return Math.abs(lx)<v.data.halfW+r&&Math.abs(lz)<v.data.halfL+r;
}
function bumpObjects(v){
 if(Math.abs(v.speed)<.55)return;
 for(const o of equipment){
  if(o.hit||Math.abs(o.z-v.z)>v.data.halfL+1.75)continue;
  if(hitRect(v,o.x,o.z,o.r*.70)){o.hit=true;o.tip=v.yaw;}
 }
 for(const a of adults){
  if(a.hit||Math.abs(a.z-v.z)>v.data.halfL+1.8)continue;
  if(hitRect(v,a.x,a.z,a.kind==='relax'?.44:.20)){a.hit=true;a.fall=0;}
 }
}
function updateWalkerTraffic(dt){
 // Exactly one nearby patrol at a time. Cycle all three types, alternate
 // approaches from ahead/behind and give the beachgoer a break between passes.
 if(!walkerPatrol&&time>=walkerNext){
  const idx=walkerSequence++,v=vehicles[trafficOrder[idx%3]],forward=Math.cos(player.yaw)>=0?1:-1,d=idx%2===0?-forward:forward;
  v.direction=d;v.x=LANES[d===1?1:0];v.z=player.z+d*38;v.yaw=d===1?0:PI;v.speed=d===1?4.25:3.9;v.wheel=0;v.steer=0;v.active=true;v.root.visible=true;resetRide(v.ride);walkerPatrol=v;
 }
 const v=walkerPatrol;if(!v)return;
 v.z-=v.direction*v.speed*dt;v.yaw=v.direction===1?0:PI;v.root.visible=true;vehiclePose(v,dt);bumpObjects(v);
 if(stumble<=0&&hitRect(v,player.x,player.z,.12)){stumble=.8;player.speed=0;notice('Back on your feet',1.6);}
 if((v.z-player.z)*v.direction < -32){v.active=false;v.root.visible=false;v.shadow.visible=false;v.speed=0;walkerPatrol=null;walkerNext=time+5.2;}
}
function updateTraffic(dt){
 if(playing&&role==='walker'){updateWalkerTraffic(dt);return;}
 for(const type of trafficOrder){const v=vehicles[type];if(type===role&&playing)continue;
  const desired=v.direction===1?4.55:4.15;
  v.speed=T.MathUtils.lerp(v.speed,desired,1-Math.exp(-dt*1.6));
  const old=v.z;v.z=wrap(v.z-v.direction*v.speed*dt);if(Math.abs(v.z-old)>25)resetRide(v.ride);
  if(playing&&player.z<ZSTART-55&&player.z>ZEND+55&&((v.z-player.z)*v.direction)<-78){
   const target=player.z+v.direction*58;
   const clear=trafficOrder.every(type2=>{const other=vehicles[type2];return other===v||other.direction!==v.direction||Math.abs(other.z-target)>22});
   if(clear){v.z=target;resetRide(v.ride)}
  }
  v.yaw=v.direction===1?0:PI;v.x=LANES[v.direction===1?1:0];v.steer=0;
  // Cars do not aim at players, weave into dunes, or pile up at endpoints.
  v.root.visible=!playing||Math.abs(v.z-player.z)<62;vehiclePose(v,dt);
  if(playing){bumpObjects(v);if(role==='walker'&&stumble<=0&&hitRect(v,player.x,player.z,.12)){stumble=.8;player.speed=0;notice('Back on your feet',1.6)}}
 }
}
function loopCourse(){
 const direction=player.z<ZEND?1:-1;lap++;const x=player.x,yaw=player.yaw, speed=player.speed;player.z=direction===1?ZSTART-3:ZEND+4;player.x=x;player.yaw=yaw;player.speed=speed;resetObjects();refreshTraffic();eraseTracks();gulls.reset();
 if(role!=='walker')resetRide(vehicles[role].ride);
 const d=role==='walker'?4.5:fleet[role].cam,eye=role==='walker'?2.25:fleet[role].eye;camPos.set(player.x-Math.sin(player.yaw)*d,eye,player.z+Math.cos(player.yaw)*d);camLook.set(player.x,1,player.z-3*Math.cos(player.yaw));notice('New stretch of beach',1.8);
}
function updatePlayer(dt){
 const forward=keys.has('w'),reverse=keys.has('s'),steering=(keys.has('d')?1:0)-(keys.has('a')?1:0);
 let throttle=reverse?-1:forward||auto?1:0;
 if(role==='walker'){
  if(stumble>0){stumble-=dt;walker.root.scale.y=.20+Math.max(0,1-stumble/.8)*.80;player.speed=0}
  else{walker.root.scale.y=1;player.yaw+=steering*1.90*dt;let target=throttle*(throttle<0?1.0:2.05);
   if(steering&&!throttle){target=1.05;}player.speed=T.MathUtils.lerp(player.speed,target,1-Math.exp(-dt*8));}
  player.x=clamp(player.x+Math.sin(player.yaw)*player.speed*dt,-.65,29.2);player.z-=Math.cos(player.yaw)*player.speed*dt;
  walker.root.position.set(player.x,0,player.z);walker.root.rotation.y=-player.yaw+(player.speed<-.05?PI:0);walkerCycle+=Math.abs(player.speed)*dt/walker.speed;walker.animate(walkerCycle,Math.abs(player.speed)>.06);walkerShadow.position.set(player.x,.009,player.z);
  for(const a of equipment)if(a.kind==='castle'&&!a.hit&&Math.hypot(a.x-player.x,a.z-player.z)<.52){a.hit=true;a.tip=player.yaw}
 }else{
  const v=vehicles[role],d=v.data;
  let target=throttle*(throttle<0?3.5:d.top);if(!throttle)target=0;
  const smoothSpeed=1-Math.exp(-dt*(throttle?1.6:3.2));player.speed=T.MathUtils.lerp(player.speed,target,smoothSpeed);
  player.steer=T.MathUtils.lerp(player.steer,steering*.42,1-Math.exp(-dt*9));if(Math.abs(player.speed)>.12)player.yaw+=clamp(player.steer*player.speed/(role==='lifeguard'?1.65:2.8),role==='lifeguard'?-1.12:-.95,role==='lifeguard'?1.12:.95)*dt;
  const velocity=player.speed*dt;player.x=clamp(player.x+Math.sin(player.yaw)*velocity,-1.45,28.6);player.z-=Math.cos(player.yaw)*velocity;
  v.x=player.x;v.z=player.z;v.yaw=player.yaw;v.speed=player.speed;v.steer=player.steer;v.root.visible=true;vehiclePose(v,dt);tireTracks(v);bumpObjects(v)
 }
 if(player.z<ZEND||player.z>ZSTART+7)loopCourse();
 $('speed').textContent=Math.round(Math.abs(player.speed)*2.237);
}
function rotateToward(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k}
function updateAdults(dt){
 const center=playing?player.z:20;
 for(const a of adults){
  const near=Math.abs(a.z-center)<(mobile?32:47);a.root.visible=near;a.shadow.visible=near;if(!near)continue;
  if(a.hit){a.fall=Math.min(1,a.fall+dt*3.8);const f=a.fall;
   // A non-graphic arcade tumble leaves the character model down until the
   // new beach section begins; no character identity is swapped.
   if(a.kind==='relax'){a.root.scale.set(a.scale,a.scale,a.scale*(1-.88*f))}
   else{a.root.rotation.x=-PI*.48*f;a.root.position.y=.1*Math.sin(f*PI);a.root.scale.set(a.scale,a.scale*(1-.08*f),a.scale)}
   continue;
  }
  if(a.kind==='walk'){
   let tx=a.baseX+.45*Math.sin(time*.31+a.phase*TAU),tz=a.baseZ+3.9*Math.sin(time*.18+a.phase*TAU);
   let threat=null,dd=Infinity;
   for(const type of trafficOrder){let v=vehicles[type],distZ=Math.abs(v.z-a.z),distX=Math.abs(v.x-a.x);if(v.active!==false&&distZ<8.8&&distX<2.1&&Math.abs(v.speed)>.6&&distZ<dd){threat=v;dd=distZ}}
   if(threat){tx=clamp(a.x+(a.x>threat.x?2.6:-2.1),.65,27.6);tz=a.z}
   const dx=tx-a.x,dz=tz-a.z,dist=Math.hypot(dx,dz),speed=threat?1.86:a.speed,step=Math.min(dist,speed*dt);
   if(dist>.035){a.x+=dx/dist*step;a.z+=dz/dist*step;a.heading=rotateToward(a.heading,Math.atan2(dx,-dz),1-Math.exp(-dt*8));}
   a.root.position.set(a.x,0,a.z);a.root.rotation.set(0,-a.heading,0);a.p.animate(time*(threat?1.6:1),dist>.06,a.phase);a.shadow.position.set(a.x,.008,a.z);
  }else if(a.kind==='sit'){if(a.seat?.hit){a.hit=true;continue}a.p.poseActivity('sit',time+a.phase)}
  else a.p.poseActivity('relax',time);
 }
 updateExtras(center,time);updateCastleKids(center,dt);
 const activityKeys=['swimmer','fisherman','code'];
 for(const group of activities){
  let any=false;activityKeys.forEach((k,i)=>{const vis=Math.abs(group.centers[i]-center)<(mobile?31:45);group.life.groups[k].visible=vis;any ||= vis;});group.life.root.visible=any;if(any)group.life.animate(time);
  if(playing&&group.life.owner){
   const dogPos=group.life.dog.root.position,d=Math.hypot(player.x-dogPos.x,player.z-dogPos.z);
   if(d<7.0&&Math.abs(player.speed)>.15&&!group.barkNear){group.barkNear=true;patrolBark(group,d);}
   if(d>10.5)group.barkNear=false;
  }
 }
}
function updateProps(dt){
 const z=playing?player.z:20;
 for(const a of equipment){
  a.root.visible=Math.abs(a.z-z)<88;if(!a.root.visible||!a.hit)continue;
  // Furniture and signs tip down gradually; low sandcastles lose their height.
  const factor=1-Math.exp(-dt*10);
  if(a.kind==='castle'||a.kind==='towel')a.root.scale.y=T.MathUtils.lerp(a.root.scale.y,.10,factor);
  else{a.root.rotation.x=T.MathUtils.lerp(a.root.rotation.x,-PI*.46,factor);a.root.scale.y=T.MathUtils.lerp(a.root.scale.y,.78,factor)}
 }
}
function updateCamera(dt){
 if(!playing){
  camPos.lerp(new T.Vector3(14,5.1,39),1-Math.exp(-dt*2.5));camLook.lerp(new T.Vector3(5.7,.8,16),1-Math.exp(-dt*3));camera.position.copy(camPos);camera.lookAt(camLook);return;
 }
 const isPerson=role==='walker',d=isPerson?4.5:fleet[role].cam,h=isPerson?2.25:fleet[role].eye,aim=isPerson?1.04:fleet[role].aim;
 const dx=Math.sin(player.yaw),dz=-Math.cos(player.yaw);
 const targetPos=new T.Vector3(player.x-dx*d,h,player.z-dz*d),targetLook=new T.Vector3(player.x+dx*4.2,aim,player.z+dz*4.2);
 camPos.lerp(targetPos,1-Math.exp(-dt*8.5));camLook.lerp(targetLook,1-Math.exp(-dt*9));camera.position.copy(camPos);camera.lookAt(camLook);
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?73:60;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
addEventListener('resize',resize);resize();resetObjects();refreshTraffic();camera.position.copy(camPos);camera.lookAt(camLook);
let last=performance.now(),frames=0;
function frame(now){
 const dt=Math.min(.055,Math.max(.001,(now-last)/1000));last=now;
 if(!paused){
  time+=dt;
  if(playing)updatePlayer(dt);
  updateTraffic(dt);updateAdults(dt);updateProps(dt);
  gulls.update(time,dt,player,playing);world.update(time,playing?player:{x:7,z:20});updateCamera(dt);
  if(!$('toast').hidden&&time>toastUntil)$('toast').hidden=true;
 }
 renderer.render(scene,camera);frames++;requestAnimationFrame(frame);
}
window.__waltonV2={scene,camera,world,vehicles,adults,activities,equipment,gulls,castleKids,get currentPatrol(){return walkerPatrol?.role??null},get barkEvents(){return barkEvents},course:{start:ZSTART,end:ZEND,width:29.5},chooseRole,pause,resume,step(dt){if(playing){time+=dt;updatePlayer(dt);updateTraffic(dt);updateAdults(dt);updateProps(dt);gulls.update(time,dt,player,playing);world.update(time,player);updateCamera(dt)}},get player(){return {...player}},get role(){return role},get lap(){return lap},get frames(){return frames}};
requestAnimationFrame(frame);
