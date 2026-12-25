// Solid, photo-textured models for the new beach activity studio.
import {makeBeachPerson} from './beach-person-model.js?v=6';
export function makeBeachDog(T){
 const root=new T.Group();root.name='Golden retriever';
 const photo=new T.Texture(),ready={value:0};photo.colorSpace=T.SRGBColorSpace;
 if(typeof Image!=='undefined'){const img=new Image();img.onload=()=>{photo.image=img;photo.needsUpdate=true;photo.anisotropy=8;ready.value=1};img.src='/assets/beach-person-dog.webp?v=1'}
 const fur=new T.MeshStandardMaterial({color:0xc18b49,roughness:.94,side:T.DoubleSide});
 fur.onBeforeCompile=s=>{
  s.uniforms.dogAtlas={value:photo};s.uniforms.dogReady=ready;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 photoPosition; attribute vec3 photoNormal; varying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=photoPosition;vN=photoNormal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  uniform sampler2D dogAtlas;uniform float dogReady;varying vec3 vP;varying vec3 vN;
  vec4 dogSample(vec2 q){return texture2D(dogAtlas,vec2(q.x/1254.,1.-q.y/1254.));}`).replace('#include <color_fragment>',`#include <color_fragment>
  if(dogReady>.5){vec3 n=normalize(vN+vec3(.00001));
  vec4 f=dogSample(vec2(313.-vP.x*727.,613.-vP.y*727.));
  vec4 b=dogSample(vec2(939.+vP.x*735.,615.-vP.y*735.));
  vec4 r=dogSample(vec2(314.-vP.z*554.,1153.-vP.y*554.));
  vec4 l=dogSample(vec2(940.+vP.z*554.,1153.-vP.y*554.));
  vec4 w=pow(max(vec4(-n.z,n.z,n.x,-n.x),vec4(0.)),vec4(4.))*smoothstep(vec4(.1),vec4(.8),vec4(f.a,b.a,r.a,l.a));
  float total=dot(w,vec4(1.));vec3 c=(w.x*f.rgb+w.y*b.rgb+w.z*r.rgb+w.w*l.rgb)/max(total,.000001);diffuseColor.rgb=mix(diffuseColor.rgb,c,smoothstep(.04,.3,total));}`);
 };
 fur.customProgramCacheKey=()=> 'retriever-photo-v1';fur.userData.character='dog';
 const dark=new T.MeshStandardMaterial({color:0x2e2b28,roughness:.82}),tongue=new T.MeshStandardMaterial({color:0xd17d78,roughness:.8}),collarMat=new T.MeshStandardMaterial({color:0x203b68,roughness:.85});
 function surface(geo,mat=fur,parent=root,pivot=new T.Vector3()){
  geo.computeVertexNormals();geo.setAttribute('photoPosition',geo.attributes.position.clone());geo.setAttribute('photoNormal',geo.attributes.normal.clone());geo.translate(-pivot.x,-pivot.y,-pivot.z);
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 function ellipsoid(x,y,z,rx,ry,rz,rotX=0,mat=fur,parent=root,pivot=new T.Vector3()){
  let g=new T.SphereGeometry(1,32,24);g.scale(rx,ry,rz);g.rotateX(rotX);g.translate(x,y,z);return surface(g,mat,parent,pivot)
 }
 // Smooth connected trunk loft: cross-sections are measured from the side
 // image. The larger front shoulder and smaller rear hips are actual volume.
 const rows=[[-.35,.53,.015,.05],[-.31,.51,.095,.14],[-.24,.48,.14,.16],[-.13,.46,.145,.155],[.05,.46,.136,.14],[.19,.46,.13,.145],[.29,.48,.112,.13],[.36,.48,.06,.09],[.39,.48,.005,.02]];
 const positions=[],indices=[],N=48;
 for(let j=0;j<rows.length;j++){const[z,y,rx,ry]=rows[j];for(let i=0;i<=N;i++){let a=i/N*Math.PI*2;positions.push(Math.cos(a)*rx,y+Math.sin(a)*ry,z)}}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<N;i++){let a=j*(N+1)+i;indices.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
 const body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(positions,3));body.setIndex(indices);surface(body);
 ellipsoid(0,.592,-.30,.118,.19,.127,-.43);
 ellipsoid(0,.72,-.365,.105,.105,.107,-.04);
 ellipsoid(0,.678,-.450,.075,.059,.102,.10); // muzzle
 ellipsoid(0,.634,-.453,.055,.028,.077,-.035,dark);
 ellipsoid(0,.623,-.460,.031,.011,.052,-.02,tongue);
 ellipsoid(0,.687,-.541,.038,.024,.016,0,dark);
 for(const s of [-1,1]){
  ellipsoid(s*.091,.701,-.350,.041,.092,.068,.28);
  ellipsoid(s*.064,.745,-.438,.013,.013,.015,0,dark);
 }
 let collar=new T.TorusGeometry(.11,.012,14,48);collar.rotateX(Math.PI/2-.43);collar.translate(0,.619,-.293);surface(collar,collarMat);
 const collarPoint=new T.Object3D();collarPoint.position.set(0,.71,-.28);root.add(collarPoint);
 function limb(points,radii,parent,pivot){const P=points.map(a=>new T.Vector3(...a)),curve=new T.CatmullRomCurve3(P),p=[],idx=[],n=28,m=30;
  for(let j=0;j<=m;j++){const t=j/m,c=curve.getPoint(t),dir=curve.getTangent(t).normalize(),h=new T.Vector3(1,0,0).cross(dir).normalize(),v=dir.clone().cross(h);let f=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(f)),q=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
   for(let i=0;i<=n;i++){let a=i/n*Math.PI*2,d=c.clone().addScaledVector(h,Math.cos(a)*q).addScaledVector(v,Math.sin(a)*q);p.push(d.x,d.y,d.z)}
  }for(let j=0;j<m;j++)for(let i=0;i<n;i++){let a=j*(n+1)+i;idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);surface(g,fur,parent,pivot);
 }
 const legs=[];
 for(const s of [-1,1])for(const front of [true,false]){
  const x=s*.092,z=front?-.235:.255,pivot=new T.Vector3(x,.47,z),g=new T.Group();g.position.copy(pivot);root.add(g);
  limb(front?[[x,.50,z],[x,.35,z+.02],[x,.20,z+.015],[s*.088,.045,z-.015]]:[[x,.49,z],[x,.34,z-.07],[x,.21,z+.04],[s*.096,.04,z+.01]],front?[.075,.071,.050,.034,.024]:[.092,.076,.051,.03,.023],g,pivot);
  ellipsoid(x,.038,front?z-.045:z-.02,.039,.038,.061,0,fur,g,pivot);legs.push({g,s,front});
 }
 const tailPivot=new T.Vector3(0,.535,.33),tail=new T.Group();tail.position.copy(tailPivot);root.add(tail);
 limb([[0,.535,.33],[0,.43,.42],[0,.30,.48],[0,.19,.49]],[.037,.067,.06,.009],tail,tailPivot);
 function animate(t){tail.rotation.y=.30*Math.sin(t*5.3);tail.rotation.x=.045*Math.sin(t*3);root.updateMatrixWorld(true)}
 return {root,collarPoint,animate};
}
export function makeBeachLife(T,placements={}){
 const root=new T.Group();root.name='Beach activity collection';
 const groups={swimmer:new T.Group(),fisherman:new T.Group(),code:new T.Group()};
 for(const g of Object.values(groups))root.add(g);
 const swimmer=makeBeachPerson(T,'swimmer'),fisher=makeBeachPerson(T,'fisherman'),officer=makeBeachPerson(T,'code'),dog=makeBeachDog(T),owner=placements.chairMeasure?null:makeBeachPerson(T,'woman','crowd');
 groups.swimmer.add(swimmer.root);groups.fisherman.add(fisher.root);groups.code.add(officer.root,dog.root);if(owner)groups.code.add(owner.root);
 const swimX=placements.swimX??-3.8,swimZ=placements.swimZ??-1.9,fishZ=placements.fishZ??-5.8,codeX=placements.codeX??5.5,codeZ=placements.codeZ??6.1;
 fisher.root.position.set(1.05,0,fishZ);fisher.root.rotation.y=Math.PI/2;
 officer.root.position.set(codeX,0,codeZ);officer.root.rotation.y=placements.chairMeasure?Math.PI/2:-.92;
 if(owner){owner.root.position.set(codeX+.85,0,codeZ+.25);owner.root.rotation.y=.06;}
 dog.root.position.set(codeX+.86,0,codeZ-2.5);dog.root.rotation.y=-.14;
 const graphite=new T.MeshStandardMaterial({color:0x27383b,roughness:.58}),cork=new T.MeshStandardMaterial({color:0xbba288,roughness:.85}),metal=new T.MeshStandardMaterial({color:0x979e9a,metalness:.55,roughness:.38}),tapeMat=new T.MeshStandardMaterial({color:0xffce31,roughness:.75});
 function cylinder(parent,r1,r2,material){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,1,12),material);mesh.castShadow=true;parent.add(mesh);return mesh}
 const shaft=cylinder(groups.fisherman,.005,.014,graphite),grip=cylinder(groups.fisherman,.024,.024,cork),reel=new T.Mesh(new T.CylinderGeometry(.035,.035,.06,16),metal);groups.fisherman.add(reel);
 function segment(o,a,b){let delta=b.clone().sub(a);o.position.copy(a).addScaledVector(delta,.5);o.scale.y=delta.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())}
 function rope(parent,color){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*25),3));const line=new T.Line(geo,new T.LineBasicMaterial({color,transparent:true,opacity:.92}));line.frustumCulled=false;parent.add(line);return line}
 const fishingLine=rope(groups.fisherman,0x879a92),leash=rope(groups.code,0x29323e);
 // A real thin yellow tape runs beside the lead, from the official to the collar.
 const tape=new T.Mesh(new T.BoxGeometry(.030,1,.010),tapeMat),caseMesh=new T.Mesh(new T.BoxGeometry(.085,.078,.045),tapeMat);groups.code.add(tape,caseMesh);tape.castShadow=true;
 const leashSegments=[];if(owner){for(let i=0;i<12;i++)leashSegments.push(cylinder(groups.code,.010,.010,new T.MeshStandardMaterial({color:0x202836,roughness:.95})));}
 leash.visible=false;dog.root.visible=!!owner;
 const bobber=new T.Mesh(new T.SphereGeometry(.055,12,10),new T.MeshStandardMaterial({color:0xf25339}));groups.fisherman.add(bobber);
 function curve(line,a,b,sag){const p=line.geometry.attributes.position;for(let i=0;i<p.count;i++){let t=i/(p.count-1),v=a.clone().lerp(b,t);v.y-=Math.sin(t*Math.PI)*sag;p.setXYZ(i,v.x,v.y,v.z)}p.needsUpdate=true}
 const hand=(person,s)=>{let bone=person.bones.find(b=>b.name==='hand'+s);return bone.localToWorld(new T.Vector3(0,-.07,-.015))};
 function animate(t){
  // Smooth forward/back swim path, with independent alternating arm strokes.
  swimmer.root.position.set(swimX,.025+.025*Math.sin(t*2.8),swimZ+1.2*Math.sin(t*.30));
  swimmer.root.rotation.set(-Math.PI/2+.035,0,0,'YXZ');
  // The path reverses along a gentle continuous oval instead of snapping direction.
  swimmer.root.position.x=swimX+.48*Math.cos(t*.30);
  swimmer.root.rotation.y=Math.atan2(.48*Math.sin(t*.30),-1.2*Math.cos(t*.30));
  swimmer.poseActivity('swim',t);
  fisher.poseActivity('fish',t);officer.poseActivity('measure',t);if(owner){owner.poseActivity('leash',t);dog.animate(t);}
  const h=hand(fisher,-1),direction=new T.Vector3(-1,.52+.08*Math.sin(t*1.1),-.045).normalize(),butt=h.clone().addScaledVector(direction,-.23),gripTop=h.clone().addScaledVector(direction,.18),tip=h.clone().addScaledVector(direction,2.55);
  segment(grip,butt,gripTop);segment(shaft,gripTop,tip);
  reel.position.copy(h).add(new T.Vector3(0,-.055,.018));reel.rotation.x=Math.PI/2;
  bobber.position.set(-5.5,.048+.021*Math.sin(t*2),fishZ-.16);curve(fishingLine,tip,bobber.position,.28);
  if(owner){
   // The owner alone holds the black lead. The officer holds only a distinct
   // yellow measuring tape, positioned next to the owner's hand and collar.
   const leadHand=hand(owner,-1),collar=dog.collarPoint.getWorldPosition(new T.Vector3());
   officer.reachHand(1,leadHand.clone().add(new T.Vector3(-.14,.06,-.06)));
   const tapeHand=hand(officer,1);
   caseMesh.position.copy(tapeHand);curve(leash,leadHand,collar,.075);
   const sagPoint=f=>leadHand.clone().lerp(collar,f).add(new T.Vector3(0,-Math.sin(f*Math.PI)*.075,0));
   leashSegments.forEach((m,i)=>segment(m,sagPoint(i/12),sagPoint((i+1)/12)));
   segment(tape,tapeHand,collar.clone().add(new T.Vector3(-.035,.028,0)));
   root.userData.leashCheck={ownerHand:leadHand.toArray(),officerHand:tapeHand.toArray(),collar:collar.toArray(),length:leadHand.distanceTo(collar)};
  }else{const tapeHand=hand(officer,-1);caseMesh.position.copy(tapeHand);segment(tape,tapeHand,new T.Vector3(.25,.06,codeZ));}
 }
 const layouts={swimmer:{title:'Swimmer',description:'Freestyle catch, pull, bent-elbow recovery and flutter kicks',distance:4.5,angle:.9,pitch:.36},fisherman:{title:'Fisherman',description:'Rod held in hand, line and floating bobber',distance:7.1,angle:.25,pitch:.20},code:{title:'Leash inspection',description:'Dog owner holds the black leash while the officer checks its length with a yellow tape',distance:4.8,angle:Math.PI+.3,pitch:.17}};
 function focus(id){return id==='swimmer'?swimmer.root.localToWorld(new T.Vector3(0,.9,0)).setY(.11):id==='fisherman'?new T.Vector3(-.8,.8,-5.8):new T.Vector3(codeX+.45,.80,codeZ-1.05)}
 animate(0);return {root,groups,swimmer,fisher,officer,dog,owner,animate,layouts,focus};
}
