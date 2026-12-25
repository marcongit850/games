import * as T from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
import {makeBeachPerson} from './beach-person-model.js?v=6';
let angle=0, walking=false,zoom=false, mixer=null,actions={},drag=null;
const $=id=>document.getElementById(id);
const views=[];
function makeView(id){
 const el=$(id),r=new T.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.28;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.domElement.style.touchAction='none';el.appendChild(r.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0xc9eaf3);scene.fog=new T.Fog(0xc9eaf3,12,40);
 const camera=new T.PerspectiveCamera(36,1,.03,60);scene.add(new T.HemisphereLight(0xd8f5ff,0xb5a082,2));
 const sun=new T.DirectionalLight(0xffedcf,3.2);sun.position.set(-3,6,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-3;sun.shadow.camera.right=3;sun.shadow.camera.top=3;sun.shadow.camera.bottom=-3;sun.shadow.bias=-.0002;scene.add(sun);const fill=new T.DirectionalLight(0xd7e9ff,.6);fill.position.set(3,2,-2);scene.add(fill);
 const floor=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xe8dbc4,roughness:1}));floor.receiveShadow=true;scene.add(floor);
 const root=new T.Group();scene.add(root);
 function size(){const w=el.clientWidth,h=el.clientHeight;r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(size).observe(el);size();
 el.addEventListener('pointerdown',e=>{drag={x:e.clientX,angle};el.setPointerCapture(e.pointerId)});el.addEventListener('pointermove',e=>{if(drag)angle=drag.angle+(e.clientX-drag.x)*.012});el.addEventListener('pointerup',()=>drag=null);el.addEventListener('pointercancel',()=>drag=null);
 views.push({scene,camera,r,root});return root;
}
const oldRoot=makeView('old'),newRoot=makeView('new');
const old=makeBeachPerson(T,'woman','full');oldRoot.add(old.root);old.root.rotation.y=Math.PI;old.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
async function load(){
 try{
  const parts=await Promise.all(Array.from({length:11},async(_,i)=>{const r=await fetch('/assets/mpfb-beachgoer/part-'+String(i).padStart(2,'0')+'?v=1');if(!r.ok)throw Error('Model download failed');return r.arrayBuffer()}));
  let bytes=await new Blob(parts).arrayBuffer();if(new Uint8Array(bytes)[0]===31){bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
  const gltf=await new GLTFLoader().parseAsync(bytes,'/assets/');
  newRoot.add(gltf.scene);gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  const box=new T.Box3().setFromObject(gltf.scene);gltf.scene.position.y=-box.min.y;
  mixer=new T.AnimationMixer(gltf.scene);for(const clip of gltf.animations)actions[clip.name.toLowerCase()]=mixer.clipAction(clip);
  (actions.idle||Object.values(actions)[0])?.play();$('status').hidden=true;
  window.__characterPreview={gltf,mixer,actions,old,views};
 }catch(e){$('status').textContent='Character failed to load. Please refresh.';console.error(e)}
}
function mode(w){walking=w;$('idle').setAttribute('aria-pressed',String(!w));$('walk').setAttribute('aria-pressed',String(w));if(mixer){const a=actions[w?'walk':'idle'];if(a){mixer.stopAllAction();a.reset().play()}}}
$('idle').onclick=()=>mode(false);$('walk').onclick=()=>mode(true);$('front').onclick=()=>angle=0;$('side').onclick=()=>angle=Math.PI/2;$('back').onclick=()=>angle=Math.PI;$('zoom').onclick=()=>{zoom=!zoom;$('zoom').setAttribute('aria-pressed',String(zoom))};
load();let last=performance.now(),t=0;function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;old.animate(t,walking);mixer?.update(dt);for(const {camera,r,scene} of views){const target=zoom?1.48:.81,dist=zoom?1.03:3.25;camera.position.set(Math.sin(angle)*dist,target+(zoom?.04:.08),Math.cos(angle)*dist);camera.lookAt(0,target,0);r.render(scene,camera)}requestAnimationFrame(frame)}requestAnimationFrame(frame);
