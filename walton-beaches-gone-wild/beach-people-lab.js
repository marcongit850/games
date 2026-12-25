import * as T from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
// Standalone cast for the graphics lab. Independent skeletons, shared textures
// and geometry, lightweight local two-bone posing for beach activities.
const PI=Math.PI,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
function bonesOf(root){const d={};root.traverse(o=>{if(o.isBone)d[o.name.replace(/^mixamorig:?/,'')]=o});return d}
function cloneRig(source){
 const clone=source.clone(true),map=new Map(),back=new Map();
 const visit=(a,b)=>{map.set(a,b);back.set(b,a);a.children.forEach((c,i)=>visit(c,b.children[i]))};visit(source,clone);
 clone.traverse(o=>{if(!o.isSkinnedMesh)return;const old=back.get(o),sk=old.skeleton.clone();sk.bones=old.skeleton.bones.map(b=>map.get(b));o.bind(sk,old.bindMatrix);o.frustumCulled=false;});
 return clone;
}
async function loadRig(path,count){
 const parts=await Promise.all(Array.from({length:count},async(_,i)=>{const r=await fetch(path+'part-'+String(i).padStart(2,'0')+'?lab=1');if(!r.ok)throw Error('Missing model part '+i);return r.arrayBuffer()}));
 let bytes=await new Blob(parts).arrayBuffer();if(new Uint8Array(bytes)[0]===31)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return new GLTFLoader().parseAsync(bytes,'/assets/');
}
const palette={
 coral:{top:0xde7662,bottom:0xe0cbb0},
 sage:{top:0x5a8b83,bottom:0x556b7c},
 linen:{top:0xf4eee1,bottom:0x9f856d},
 navy:{top:0x304d63,bottom:0xbab7a6},
 blue:{top:0x517b9f,bottom:0x405667},
 pink:{top:0xc65978,bottom:0x98b0b9},
 red:{top:0xb43e40,bottom:0x314e63},
 teal:{top:0x38a4a2,bottom:0x28485b},
 yellow:{top:0xd9b459,bottom:0x657c90},
 gray:{top:0x9fa7a6,bottom:0xc8b49b}
};
// Subtle proportional mesh variants affect the actual face, not a flat
// photo overlay. Apply the same localized deformation to hair, lids and eyes.
function personalizeFace(root,spec){
 const n=CAST.indexOf(spec),head=spec.sex==='f'?1.5713:1.8594,chin=head-(spec.sex==='f'?.175:.206);
 const width=[.97,1.025,1.062,.96,1.035,1.06,.94,1.025,1.005,.965,1.04,1.01][n];
 const jaw=[-.045,.035,.060,-.035,.025,.070,-.070,.045,0,-.055,.045,.020][n];
 const nose=[.001,-.003,.004,.003,-.002,.004,-.004,.005,0,.003,-.004,.002][n];
 root.traverse(o=>{if(!o.isSkinnedMesh||/casualsuit/i.test(o.material.name))return;
  const g=o.geometry.clone(),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i);
   let a=clamp((y-chin+.025)/.055,0,1);a=a*a*(3-2*a);if(a<.001)continue;
   const jawWeight=Math.exp(-Math.pow((y-chin-.030)/.032,2));
   const noseRegion=Math.exp(-Math.pow(x/.022,2)-Math.pow((y-(head-.115))/.024,2))*clamp((z-.085)/.045,0,1);
   pos.setXYZ(i,x*(1+(width-1+jaw*jawWeight)*a),y,z+nose*noseRegion*a);
  }pos.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
 });
}
function dress(root,spec){
 const kit=palette[spec.color]||palette.blue;
 root.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material.clone(),name=m.name||'';o.material=m;
  const cutout=/eyebrow|eyelash|short03|ponytail/i.test(name);
  // Alpha-blending every whole body caused render order artifacts. Only
  // hair, eyelashes and eyebrows actually have alpha in their CC0 maps.
  m.transparent=false;m.depthWrite=true;m.alphaTest=cutout?(/eyelash|eyebrow/i.test(name)?.12:.21):0;
  o.castShadow=!/eyebrow|eyelash/i.test(name);o.receiveShadow=true;
  m.roughness=/low-poly/i.test(name)?.29:/body/i.test(name)?.73:.87;m.metalness=0;
  if(m.map)m.map.anisotropy=4;
  if(/body/i.test(name)){
   if(spec.skin)m.color.setRGB(...spec.skin);
   m.envMapIntensity=.33;m.roughness=.70;
  }else if(/ponytail|short03|eyebrow|eyelash/i.test(name)){
   if(spec.hair)m.color.setRGB(...spec.hair);
   m.envMapIntensity=.21;
  }else if(/casualsuit/i.test(name)){
   // Keep cloth weave, shadows and seams, but add distinct natural colors.
   // Both source atlases put the shirts at the top and shorts below.
   const top=new T.Color(kit.top),bottom=new T.Color(kit.bottom),female=/female/.test(name);
   m.color.set(0xffffff);
   m.onBeforeCompile=s=>{
    s.uniforms.shirtColor={value:top};s.uniforms.shortColor={value:bottom};s.uniforms.femaleCloth={value:female?1:0};s.uniforms.stripePattern={value:spec.striped?1:0};
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 shirtColor;uniform vec3 shortColor;uniform float femaleCloth;uniform float stripePattern;')
    .replace('#include <map_fragment>',`#include <map_fragment>
      float ycloth=vMapUv.y;
      float upper=1.-smoothstep(.415,.48,ycloth);
      float intensity=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      float shirtRef=mix(.52,.115,femaleCloth);
      float shade=clamp(intensity/mix(.142,shirtRef,upper),.47,1.48);
      vec3 clothBase=mix(shortColor,shirtColor,upper);
      float band=smoothstep(.44,.54,fract(ycloth*20.0));
      clothBase=mix(clothBase,clothBase*.60+vec3(.17),stripePattern*upper*band*.57);
      diffuseColor.rgb=clothBase*shade;
    `)
   };m.customProgramCacheKey=()=> 'walton-lab-cloth-v1';
  }
  m.needsUpdate=true;
 });
}
function mesh(parent,geometry,color,x=0,y=0,z=0,roughness=.75){let m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness}));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function rod(parent,a,b,r,color,r2=r){const dir=new T.Vector3(...b).sub(new T.Vector3(...a));const m=mesh(parent,new T.CylinderGeometry(r2,r,dir.length(),7),color);m.position.set(...a).addScaledVector(dir,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m}
function localAttachment(p,boneName,point){
 const b=p.bones[boneName];p.root.updateMatrixWorld(true);
 const anchor=new T.Group();anchor.position.copy(b.worldToLocal(p.root.localToWorld(new T.Vector3(...point))));
 const worldQ=p.root.getWorldQuaternion(Q()),boneQ=b.getWorldQuaternion(Q());
 anchor.quaternion.copy(boneQ.invert().multiply(worldQ));
 b.add(anchor);return anchor;
}
function addHat(p,type){
 // Fitted hats are attached to the head bone, not billboarded to the camera.
 const head=p.bones.Head;if(!head)return;
 // The idle pose gives the actual head height and forward direction.
 p.root.updateMatrixWorld(true);
 const headPos=p.root.worldToLocal(head.getWorldPosition(V()));
 const y= headPos.y+(p.spec.sex==='f'?.138:.174);
 const a=localAttachment(p,'Head',[headPos.x,y,headPos.z-.017]);
 const f=p.spec.sex==='f'?.92:1;
 if(type==='sun'){
  const brim=mesh(a,new T.CylinderGeometry(.226*f,.236*f,.014,40),0xdac399,0,0,0,.96);brim.scale.z=.91;
  mesh(a,new T.CylinderGeometry(.099*f,.117*f,.095*f,30),0xcbb48a,0,.050*f,0,.97);
  const top=mesh(a,new T.SphereGeometry(.099*f,24,12),0xdaca9d,0,.094*f,0,.95);top.scale.y=.30;
  mesh(a,new T.CylinderGeometry(.113*f,.116*f,.025*f,28),0x514743,0,.026*f,0,.95);
 }else{
  const cap=mesh(a,new T.SphereGeometry(.111*f,32,16,0,PI*2,0,PI/2),type==='navy'?0x233e54:0xedede4,0,-.041,0,.87);cap.scale.set(1,.90,1.12);
  const brim=mesh(a,new T.SphereGeometry(1,24,8),type==='navy'?0x233e54:0xd6d9d0,0,-.043,.10*f,.88);brim.scale.set(.100*f,.012,.115*f);
  // small stitched button on crown
  mesh(a,new T.SphereGeometry(.009,8,6),type==='navy'?0x263c4d:0xdbdeda,0,.062*f,0,.85);
 }
}
function addSunglasses(p){
 let eyes=null;p.root.traverse(o=>{if(o.isSkinnedMesh&&/low-poly/i.test(o.material.name))eyes=o});
 if(!eyes)return;
 p.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(eyes,true),center=p.root.worldToLocal(box.getCenter(V()));
 const size=p.spec.sex==='f'?.91:1;center.z+=.037*size;center.y+=.002;
 const a=localAttachment(p,'Head',center.toArray());
 for(const side of [-1,1]){
  const frame=mesh(a,new T.SphereGeometry(1,20,12),0x302b26,side*.033*size,0,0,.33);frame.scale.set(.032*size,.022*size,.010);
  const lens=mesh(a,new T.SphereGeometry(1,20,12),0x2b3b42,side*.033*size,0,.006,.16);lens.scale.set(.0275*size,.017*size,.006);
  rod(a,[side*.063*size,0,0],[side*.071*size,.007,-.105*size],.004,0x332f28);
 }
 rod(a,[-.010*size,.006,.003],[.010*size,.006,.003],.0037,0x40362b);
}
function addBag(p){
 const b=p.bones.Spine2;if(!b)return;const pos=p.root.worldToLocal(b.getWorldPosition(V()));
 const a=localAttachment(p,'Spine2',[pos.x-.18,pos.y-.20,pos.z-.13]);
 const bag=mesh(a,new T.BoxGeometry(.16,.28,.19,2,3,2),0xb79b73,0,-.12,.02,.96);
 const rim=mesh(a,new T.BoxGeometry(.163,.025,.194),0xcdb595,0,.02,.02,.9);
 // straps over shoulder and bag, move with the torso
 rod(a,[0,.02,-.05],[.04,.43,-.09],.013,0x694d38);
 rod(a,[0,.02,.10],[.04,.43,-.09],.013,0x694d38);
}
function orientChild(bone,child,target){
 if(!bone||!child)return;
 bone.updateWorldMatrix(true,false);child.updateWorldMatrix(true,false);
 const orig=child.getWorldPosition(V()).sub(bone.getWorldPosition(V())).normalize(),dest=target.clone().sub(bone.getWorldPosition(V())).normalize();
 if(orig.lengthSq()<.1||dest.lengthSq()<.1)return;
 const world=bone.getWorldQuaternion(Q());const delta=Q().setFromUnitVectors(orig,dest);const par=bone.parent.getWorldQuaternion(Q());
 bone.quaternion.copy(par.invert().multiply(delta.multiply(world))).normalize();bone.updateWorldMatrix(false,true);
}
function solve(root,upper,mid,end,localTarget,localPole){
 if(!upper||!mid||!end)return;root.updateMatrixWorld(true);
 const A=upper.getWorldPosition(V()),B=mid.getWorldPosition(V()),C=end.getWorldPosition(V());
 const goal=root.localToWorld(localTarget.clone()),pole=root.localToWorld(localPole.clone()).sub(root.getWorldPosition(V())).normalize();
 const a=A.distanceTo(B),b=B.distanceTo(C),raw=goal.clone().sub(A),l=clamp(raw.length(),Math.abs(a-b)+.005,a+b-.004);
 if(!a||!b||raw.lengthSq()<1e-5)return;
 const d=raw.normalize(),u=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();if(u.lengthSq()<.1)u.set(1,0,0).addScaledVector(d,-d.x).normalize();
 const q=(a*a-b*b+l*l)/(2*l),r=Math.sqrt(Math.max(0,a*a-q*q));
 const knee=A.clone().addScaledVector(d,q).addScaledVector(u,r),ankle=A.clone().addScaledVector(d,l);
 orientChild(upper,mid,knee);orientChild(mid,end,ankle);
}
const sideNames=['Left','Right'];
function arm(p,side,x,y,z){const b=p.bones,sg=side==='Left'?1:-1;solve(p.root,b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],new T.Vector3(x,y,z),new T.Vector3(sg*.65,-.4,.24))}
function foot(p,side,x,y,z){const b=p.bones;solve(p.root,b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],new T.Vector3(x,y,z),new T.Vector3(side==='Left'?.07:-.07,0,1));const toe=b[side+'ToeBase'],ankle=b[side+'Foot'];if(toe&&ankle){const at=ankle.getWorldPosition(V());const target=p.root.localToWorld(new T.Vector3(x,y-.042,z+.13));orientChild(ankle,toe,target)}}
function legAim(p,side,kick){const b=p.bones,u=b[side+'UpLeg'],m=b[side+'Leg'],f=b[side+'Foot'];if(!u||!m||!f)return;const aim=(bone,child,vec)=>{const d=p.root.localToWorld(new T.Vector3(...vec)).sub(p.root.getWorldPosition(V()));orientChild(bone,child,bone.getWorldPosition(V()).add(d))};aim(u,m,[side==='Left'?.045:-.045,-1,kick*.20]);aim(m,f,[0,-1,-Math.max(0,kick)*.22]);}
function rodAndLine(scene){
 const group=new T.Group();scene.add(group);
 const coords=[[0,0,0],[0,.37,0],[0,1.10,.014],[0,1.79,.065],[0,2.29,.13]];
 rod(group,[0,-.25,0],[0,.17,0],.024,0x514438,.019);
 for(let i=0;i<coords.length-1;i++){rod(group,coords[i],coords[i+1],.013-i*.0027,0x2b3b3f,Math.max(.003,.010-i*.0025));const ring=mesh(group,new T.TorusGeometry(.022-i*.004,.003,6,10),0x939a9a,...coords[i+1],.36);ring.rotation.x=PI/2}
 const reel=mesh(group,new T.CylinderGeometry(.042,.042,.045,16),0x343a3c,.035,.04,-.02,.45);reel.rotation.z=PI/2;
 rod(group,[.05,.04,-.02],[.085,.04,.015],.006,0xc1c2ba);mesh(group,new T.SphereGeometry(.012,8,8),0x1f242a,.086,.04,.015);
 const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9*3),3));
 const line=new T.Line(lineGeo,new T.LineBasicMaterial({color:0xd9e9df,transparent:true,opacity:.76}));line.frustumCulled=false;scene.add(line);
 const float=mesh(scene,new T.SphereGeometry(.045,10,7),0xde5d42,0,0,0,.65);
 return {group,line,float,tip:new T.Vector3(...coords.at(-1))};
}
function poseSeated(p,t){
 const b=p.bones,s=p.root.scale.y,H=p.height;
 // Pelvis sits on the actual canvas seat. Feet are IK grounded independently.
 b.Hips.position.y=.455/s;
 b.Hips.position.z=-.065/s;
 // Small upper-body movements retain the animation's natural breathing.
 p.root.updateMatrixWorld(true);
 const kneeSep=p.spec.sex==='f'?.102:.124,ankleZ=(.38+.02*Math.sin(p.phase))/s;
 for(let i=0;i<2;i++){const side=sideNames[i],sg=i===0?1:-1;foot(p,side,sg*kneeSep,.080/s,ankleZ+(i*.022)/s);}
 const h=.78/s,z=.16/s;arm(p,'Left',.22/s,h,z+.13/s);arm(p,'Right',-.22/s,h,z+.12/s);
 if(b.Head)b.Head.rotateY(.09*Math.sin(t*.75+p.phase));p.root.updateMatrixWorld(true);
}
function poseFishing(p,t){
 const h=p.height,b=p.bones;const wind=.025*Math.sin(t*1.55+p.phase);
 arm(p,'Right',-.18,h*.66+.016*Math.sin(t*1.1),.33+wind);arm(p,'Left',-.035,h*.66,.30+wind);
 b.Head?.rotateX(.065+.035*Math.sin(t*.75));
 p.root.updateMatrixWorld(true);
 const f=p.fishing,hand=b.RightHand.getWorldPosition(V());
 f.group.position.copy(hand);
 const dir=new T.Vector3(-.87,.42+.035*Math.sin(t*.95),.04*Math.sin(t*.60)).normalize();f.group.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);f.group.updateMatrixWorld(true);
 const tip=f.group.localToWorld(f.tip.clone());const bob=new T.Vector3(p.x-5.4,-.02+.032*Math.sin(t*2.4),p.z+.16*Math.sin(t*.6));
 const a=f.line.geometry.attributes.position;for(let i=0;i<9;i++){const k=i/8,pos=tip.clone().lerp(bob,k);pos.y-=.18*Math.sin(k*PI);a.setXYZ(i,pos.x,pos.y,pos.z)}a.needsUpdate=true;f.float.position.copy(bob);
}
function poseChat(p,t){
 const h=p.height,b=p.bones,gesture=Math.max(0,Math.sin(t*.65+p.phase));
 arm(p,'Left',.24*h/1.7,h*.57,.08+.15*gesture);arm(p,'Right',-.20*h/1.7,h*(.52+.15*gesture),.14+.16*gesture);b.Head?.rotateY(.09*Math.sin(t*.70+p.phase));
}
function seaHeight(x,z,t){
 const smooth=(a,b,v)=>{let q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q)};
 const amp=smooth(.10,2.5,-x)*(1-smooth(22,31,-x));
 return -.075+amp*(.11*Math.sin(x*1.82-t*2.18+Math.sin(z*.32)*.85)+.035*Math.sin(x*3.65+z*.78-t*3.4)+.018*Math.sin(x*6.2-z*1.18-t*4.7))
}
function poseSwim(p,t){
 const b=p.bones,h=p.height,phase=t*2.9+p.phase;
 // A continuous freestyle cycle: each hand reaches, pulls under water,
 // exits by the hip and recovers above the surface. Opposite arms alternate.
 for(let i=0;i<2;i++){const side=sideNames[i],sg=i===0?1:-1,a=phase+i*PI;const reach=Math.cos(a),stroke=Math.sin(a);
  const targetY=h*(.70+.28*reach),targetZ=.022+.24*stroke;
  arm(p,side,sg*(.19+.105*Math.abs(stroke)),targetY,targetZ);
  legAim(p,side,Math.sin(phase*2+i*PI));
 }
 b.Head?.rotateY(.38*Math.pow(Math.max(0,Math.sin(phase*.50)),4));b.Head?.rotateX(-.12);
}
function calibrate(gltf){
 const root=cloneRig(gltf.scene),mixer=new T.AnimationMixer(root),clip=gltf.animations.find(a=>a.name.toLowerCase()==='walk'),b=bonesOf(root);
 if(!clip)return 1.15;
 const action=mixer.clipAction(clip);action.play();let samples=[],min=1e6;const N=52,dt=clip.duration/N;
 for(let i=0;i<N;i++){mixer.setTime(i*dt);root.updateMatrixWorld(true);const v=b.LeftToeBase.getWorldPosition(V());samples.push(v);min=Math.min(min,v.y)}
 let sum=0,num=0;
 for(let i=0;i<N-1;i++){let a=samples[i],b=samples[i+1],v=-(b.z-a.z)/dt;if(a.y<min+.08&&b.y<min+.09&&v>.2&&v<3.2){sum+=v;num++}}
 mixer.stopAllAction();mixer.uncacheRoot(root);return clamp(num?sum/num:1.15,.75,1.65);
}
// Coordinates are selected to present the cast near the entrance and along
// the drive without a row of identical walkers. Each has its own wardrobe,
// stature, skin/hair finish, phase, route and activity.
const CAST=[
 {name:'Woman strolling',sex:'f',role:'walk',color:'coral',skin:[1,.96,.90],hat:'sun',glasses:true,size:1.08,build:.99,x:3.15,z:0,route:[[3.15,-9],[2.45,5]],pace:1.02,phase:.16},
 {name:'Man walking',sex:'m',role:'walk',color:'navy',skin:[1,.96,.94],hat:'navy',glasses:true,size:.97,build:1.02,x:7.5,z:-2.7,route:[[7.5,-14],[8.3,5]],pace:1.27,phase:.48},
 {name:'Woman with beach bag',sex:'f',role:'walk',color:'sage',skin:[.78,.67,.57],hair:[.56,.48,.42],bag:true,size:1.04,build:1.095,x:12.4,z:-13.6,route:[[10.5,-25],[13,1]],pace:1.13,phase:.79},
 {name:'Man fishing',sex:'m',role:'fish',color:'linen',skin:[1.28,1.14,1.02],hair:[.79,.72,.65],hat:'light',glasses:true,size:.93,build:1.12,x:.94,z:-5.6,yaw:-PI/2,phase:1.11},
 {name:'Woman relaxing in beach chair',sex:'f',role:'sit',color:'pink',skin:[1,.97,.91],hair:[1.24,1.17,.95],hat:'sun',glasses:true,size:1.045,build:1.025,x:10.2,z:-6.45,yaw:-PI/2,phase:.23},
 {name:'Man relaxing in beach chair',sex:'m',role:'sit',color:'blue',glasses:true,skin:[1.13,1.06,.99],size:.945,build:1.10,x:10.2,z:-5.3,yaw:-PI/2,phase:.88},
 {name:'Woman chatting',sex:'f',role:'chat',color:'yellow',hair:[.48,.43,.39],skin:[.83,.72,.60],size:1.13,build:.97,x:9.8,z:-18.5,yaw:.4,phase:.71},
 {name:'Man chatting',sex:'m',role:'chat',color:'sage',skin:[.91,.85,.81],hair:[.5,.49,.47],size:.90,build:1.15,x:10.25,z:-17.75,yaw:-2.65,phase:1.81},
 {name:'Rashguard swimmer',sex:'m',role:'swim',color:'red',skin:[1,.99,.98],size:.92,build:.98,x:-4.7,z:-2.3,yaw:0,phase:.97},
 {name:'Woman walking by the water',sex:'f',role:'walk',color:'teal',skin:[.92,.81,.72],hair:[.63,.59,.5],size:1.04,build:1.02,x:1.65,z:-24,route:[[1.8,-41],[1.35,-14]],pace:.97,phase:.37},
 {name:'Man in a striped beach shirt',sex:'m',role:'walk',color:'gray',striped:true,skin:[1.32,1.19,1.08],hair:[1.28,1.17,1.05],hat:'light',size:1.02,build:1.05,x:5.2,z:-33,route:[[5.2,-54],[6.5,-21]],pace:1.16,phase:.68},
 {name:'Woman in a linen shirt',sex:'f',role:'walk',color:'linen',skin:[.90,.78,.68],hair:[.83,.69,.51],size:1.09,build:1.04,x:11.4,z:21,route:[[10.6,8],[13,36]],pace:1.18,phase:.91}
];
export function makeLabPeople(scene,ground,{mobile=false}={}){
 const people=[],errors=[];let loaded=0;const rigs={};
 function spawn(spec,gltf,normalStride){
  const root=cloneRig(gltf.scene),b=bonesOf(root);root.name=spec.name;dress(root,spec);personalizeFace(root,spec);
  const meterScale=spec.size;root.scale.set(meterScale*spec.build,meterScale,meterScale*(.99+(spec.build-1)*.65));
  // The skin is animated in model space. A conservative whole-body bounding
  // sphere covers walking, seated and swim poses while allowing real camera
  // and shadow frustum culling, instead of drawing every skin behind the player.
  root.traverse(o=>{if(o.isSkinnedMesh){o.boundingSphere=new T.Sphere(new T.Vector3(0,.86,0),1.36);o.frustumCulled=true;}});

  const mixer=new T.AnimationMixer(root),clips={};for(const c of gltf.animations)clips[c.name.toLowerCase()]=mixer.clipAction(c);
  const idle=clips.idle,walk=clips.walk;idle?.play();walk?.play();idle?.setEffectiveWeight(1);walk?.setEffectiveWeight(0);mixer.setTime(spec.phase);
  root.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(root,true),height=(box.max.y-box.min.y)/meterScale;
  const p={spec,root,bones:b,mixer,idle,walk,height,x:spec.x,z:spec.z,yaw:spec.yaw??0,phase:spec.phase,role:spec.role,waypoint:0,speed:0,gait:normalStride*meterScale,visible:true,poseClock:.12,shadowState:null};
  if(spec.route){const target=spec.route[0];p.yaw=Math.atan2(target[0]-p.x,target[1]-p.z);}
  if(spec.hat)addHat(p,spec.hat);if(spec.glasses)addSunglasses(p);if(spec.bag)addBag(p);
  root.position.set(p.x,ground(p.x,p.z)+.027,p.z);root.rotation.order='YXZ';root.rotation.y=p.yaw;scene.add(root);
  if(p.role==='fish')p.fishing=rodAndLine(scene);
  people.push(p);return p;
 }
 const ready=Promise.allSettled([['f','/assets/mpfb-beachgoer/',11],['m','/assets/lab/male/',9]].map(async ([sex,path,num])=>{
  try{const gltf=await loadRig(path,num);rigs[sex]=gltf;const stride=calibrate(gltf);for(const spec of CAST.filter(x=>x.sex===sex))spawn(spec,gltf,stride);loaded++;}
  catch(e){errors.push(String(e));console.error('Beach character template',sex,e)}
 })).then(()=>{people.sort((a,b)=>CAST.indexOf(a.spec)-CAST.indexOf(b.spec));return people});
 function update(t,dt,focus,selected=-1,quality=1){
  // Retain the cast and routes even when too distant to draw. Limit the live
  // skinned actors on slower phones/GPUs without teleporting a visible person.
  const radius=quality<.78?25:mobile?31:46;
  const cap=quality<.78?7:mobile?9:12;
  const ranked=people.map((p,i)=>({i,d:Math.hypot(p.x-focus.x,p.z-focus.z)})).sort((a,b)=>(a.i===selected?-1:a.d)-(b.i===selected?-1:b.d));
  const visible=new Set(ranked.filter(q=>q.i===selected||q.d<radius).slice(0,cap).map(q=>q.i));

  for(let i=0;i<people.length;i++){
   const p=people[i],s=p.spec,b=p.bones;
   if(p.role==='walk'){
    const target=s.route[p.waypoint],dx=target[0]-p.x,dz=target[1]-p.z,dist=Math.hypot(dx,dz);
    if(dist<.43)p.waypoint=1-p.waypoint;
    const tx=s.route[p.waypoint][0]-p.x,tz=s.route[p.waypoint][1]-p.z,desired=Math.atan2(tx,tz);
    const delta=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw));p.yaw+=clamp(delta,-dt*2.8,dt*2.8);
    const turn=1.-clamp(Math.abs(delta)/1.15,0,1),want=s.pace*turn*clamp(dist+.20,.3,1);
    p.speed=lerp(p.speed,want,1-Math.exp(-dt*3.5));p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;
   }else if(p.role==='swim'){p.x=s.x+.42*Math.sin(t*.12);p.z=s.z+3.1*Math.sin(t*.12);const desired=Math.cos(t*.12)>=0?0:PI;const d=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw));p.yaw+=clamp(d,-dt*1.4,dt*1.4);}
   const near= Math.hypot(p.x-focus.x,p.z-focus.z);
   p.root.visible=visible.has(i);
   const shadow=i===selected||near<(quality<.78?8:mobile?11:19);
   if(shadow!==p.shadowState){p.root.traverse(o=>{if(o.isMesh)o.castShadow=shadow&&!/eyebrow|eyelash/i.test(o.material?.name||'');});p.shadowState=shadow;}

   if(p.fishing){p.fishing.group.visible=p.root.visible;p.fishing.line.visible=p.root.visible;p.fishing.float.visible=p.root.visible;}
   p.root.position.set(p.x,p.role==='swim'?seaHeight(p.x,p.z+Math.cos(p.yaw)*p.height*.45,t)+.012+.021*Math.sin(t*2.2):ground(p.x,p.z)+.027,p.z);
   p.root.rotation.set(p.role==='swim'?PI/2:0,p.yaw,0,'YXZ');
   if(!p.root.visible){p.poseClock=.12;continue;}
   p.poseClock=Math.min(.15,p.poseClock+dt);
   if(p.poseClock<(i===selected?0:(near>18||quality<.78)?1/16:mobile?1/24:1/30))continue;
   const poseDt=p.poseClock;p.poseClock=0;
   const w=p.role==='walk'?clamp(p.speed/.68,0,1):0;
   p.walk?.setEffectiveWeight(w);p.idle?.setEffectiveWeight(1-w);p.walk?.setEffectiveTimeScale(clamp(p.speed/Math.max(.5,p.gait),.2,1.35));
   // Static characters have shallow natural breathing rather than looped gait.
   p.mixer.update(poseDt*(p.role==='sit'?.72:1));p.root.updateMatrixWorld(true);
   if(p.role==='sit')poseSeated(p,t);else if(p.role==='fish')poseFishing(p,t);else if(p.role==='chat')poseChat(p,t);else if(p.role==='swim')poseSwim(p,t);
  }
 }
 return {people,ready,update,errors,get loaded(){return loaded}};
}
