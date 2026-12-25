// Four-angle photographic textures, real 3D geometry, and skinned limbs.
// Positions/normals for the texture projection are in the bind pose, so the
// same face and clothes stay attached to the character during every step.
const DATA={
 man:{
  height:1.79,size:[1247,1261],views:[[298,10,579],[931,11,579],[296,637,1217],[945,637,1217]],
  colors:{skin:0xb68160,shirt:0x9abbd0,shorts:0xbca482,feet:0x554842,head:0xb68160,hat:0x263451},
  head:[[10,1,296,298],[16,16,276,317],[29,24,267,335],[41,26,266,346],[48,26,267,336],[57,25,269,335],[66,24,274,340],[76,23,277,333],[86,18,282,328],[96,14,279,319],[108,15,273,321],[115,7,283,303]],
  torso:[[87,17,275,319],[99,36,263,322],[112,58,255,329],[133,72,253,339],[156,69,254,345],[184,59,254,345],[208,54,254,348],[242,55,254,351],[277,60,252,356],[296,61,257,351],[305,54,261,339],[310,26,270,320]],
  pelvis:[[285,52,258,342],[304,61,257,344],[320,61,262,341],[340,54,266,335],[350,14,278,317]],
  arms:[[63,132,290],[76,183,294],[88,229,301],[100,285,316],[100,310,325],[96,340,332]],
  legs:[[34,308,296],[40,367,293],[41,421,284],[47,480,278],[49,548,278],[49,556,279]],
  feet:[[546,14,263,297],[552,17,260,315],[560,22,258,340],[571,23,257,353],[579,20,258,349],[580,1,288,293]]
 },
 woman:{
  height:1.68,size:[1254,1254],views:[[314,14,611],[937,14,612],[316,635,1234],[939,635,1233]],
  colors:{skin:0xc08c6a,shirt:0xe65a4e,shorts:0xf5f0e5,feet:0xb58d71,head:0xc08c6a,hat:0x382b26},
  head:[[14,1,315,317],[20,17,300,332],[32,24,285,344],[45,27,280,351],[57,27,284,353],[69,26,289,355],[82,22,299,347],[94,17,305,338],[109,13,297,328],[120,13,289,330],[125,6,299,319]],
  torso:[[105,15,288,334],[113,34,283,339],[127,52,277,347],[147,55,277,359],[170,54,278,367],[194,50,277,369],[222,48,276,368],[249,53,270,367],[277,61,261,368],[294,65,262,365],[301,53,269,354],[307,20,286,335]],
  pelvis:[[286,55,263,357],[303,65,262,360],[322,65,266,354],[340,61,270,350],[356,42,282,336],[362,5,305,314]],
  arms:[[56,131,304],[71,185,302],[83,232,304],[107,303,310],[114,334,314],[112,363,317]],
  legs:[[34,314,310],[36,377,307],[36,441,305],[40,501,299],[43,575,300],[43,584,301]],
  feet:[[574,10,284,317],[582,14,281,332],[591,17,280,357],[601,20,281,372],[610,19,285,369],[612,1,315,321]]
 }
};
const lerp=(a,b,t)=>a+(b-a)*t;
const piece=(a,x)=>{for(let j=1;j<a.length;j++)if(x<=a[j][0]){let p=a[j-1],q=a[j];return lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]||1))}return a.at(-1)[1]};
export function makeBeachPerson(T,id='man'){
 const D=DATA[id],root=new T.Group();root.name='Beachgoer '+id;
 const [base,back,right,left]=D.views,H=D.height,S=H/(base[2]-base[1]),SS=H/(right[2]-right[1]);
 const py=v=>(base[2]-v)*S,pz=u=>(right[0]-u)*SS,p=(x,v,z)=>new T.Vector3(x*S,py(v),pz(z));
 // Shared texture, downloaded only once per character.
 let photo=new T.Texture();photo.colorSpace=T.SRGBColorSpace;const ready={value:0},sampler={value:photo};
 if(typeof Image!=='undefined'){const img=new Image();img.onload=()=>{photo.image=img;photo.needsUpdate=true;photo.anisotropy=8;ready.value=1};img.src=new URL('assets/beach-person-'+id+'.webp?v=1',document.baseURI).href}
 const materials={};
 function material(k){if(materials[k])return materials[k];const m=new T.MeshStandardMaterial({color:D.colors[k]??D.colors.skin,roughness:.86,metalness:0,side:T.DoubleSide});m.userData.photoKind=k;m.userData.character=id;
  const kind=k==='head'?1:k==='hat'?2:0;
  m.onBeforeCompile=s=>{
   s.uniforms.turnaround=sampler;s.uniforms.photoReady=ready;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 photoPosition; attribute vec3 photoNormal; varying vec3 vPhotoP; varying vec3 vPhotoN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPhotoP=photoPosition; vPhotoN=photoNormal;');
   const float=n=>Number(n).toFixed(6);
   function viewSample(v,axis,sign){const sc=H/(v[2]-v[1]);return `samplePhotograph(vec2(${float(v[0])}${sign}p.${axis}/${float(sc)},${float(v[2])}-p.y/${float(sc)}))`;}
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D turnaround;uniform float photoReady;varying vec3 vPhotoP;varying vec3 vPhotoN;
    vec4 samplePhotograph(vec2 q){return texture2D(turnaround,vec2(q.x/${float(D.size[0])},1.-q.y/${float(D.size[1])}));}
   `).replace('#include <color_fragment>',`#include <color_fragment>
   if(photoReady>.5){
    vec3 p=vPhotoP,n=normalize(vPhotoN+vec3(.000001));
    vec4 f=${viewSample(base,'x','-')};vec4 b=${viewSample(back,'x','+')};vec4 r=${viewSample(right,'z','-')};vec4 l=${viewSample(left,'z','+')};
    vec4 w=pow(max(vec4(-n.z,n.z,n.x,-n.x),vec4(0.)),vec4(4.));
    w*=smoothstep(vec4(.12),vec4(.85),vec4(f.a,b.a,r.a,l.a));
    float t=dot(w,vec4(1.));
    vec3 tex=(f.rgb*w.x+b.rgb*w.y+r.rgb*w.z+l.rgb*w.w)/max(t,.00001);
    vec3 fallback=diffuseColor.rgb;
    ${kind===1?`if(p.y>${float(H*.945)})fallback=vec3(${id==='man'?'.036,.053,.10':'.075,.047,.032'});`:''}
    diffuseColor.rgb=mix(fallback,tex,smoothstep(.01,.13,t));
   }`);
  };m.customProgramCacheKey=()=>`beach-photo-v1-${id}-${k}`;materials[k]=m;return m;
 }
 // A single 15-joint skeleton for all surfaces. The entire character,
 // including limbs and clothes, deforms continuously through the skeleton.
 const bones=[],origins=[],boneBy={};
 function bone(name,parent,pos){let b=new T.Bone();b.name=name;let index=bones.length;bones.push(b);origins.push(pos.clone());boneBy[name]={b,index,pos:pos.clone(),parent};
  if(parent){parent.b.add(b);b.position.copy(pos).sub(parent.pos)}else{root.add(b);b.position.copy(pos)}return boneBy[name]}
 const hip=bone('pelvis',null,p(0,D.legs[0][1],D.legs[0][2]));
 const spine=bone('spine',hip,p(0, D.torso[7][0], id==='man'?299:320));
 const neck=bone('head',spine,p(0,id==='man'?102:119,id==='man'?298:313));
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const a=D.arms.map(([x,y,z])=>p(x*s,y,z));
  const u=bone('upperArm'+s,spine,a[0]),e=bone('forearm'+s,u,a[2]),h=bone('hand'+s,e,a[3]);arms.push({s,a,u,e,h});
  const q=D.legs.map(([x,y,z])=>p(x*s,y,z)),t=bone('thigh'+s,hip,q[0]),k=bone('shin'+s,t,q[2]),f=bone('foot'+s,k,q[4]);legs.push({s,q,t,k,f});
 }
 root.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
 const meshes=[];
 function idx(n,m){let a=[];for(let j=0;j<m;j++)for(let i=0;i<n;i++){let q=j*(n+1)+i;a.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}return a}
 function add(pos,index,k,weightFn){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();
  geo.setAttribute('photoPosition',new T.Float32BufferAttribute(pos,3));geo.setAttribute('photoNormal',new T.Float32BufferAttribute(geo.attributes.normal.array.slice(),3));
  const ids=[],weights=[];
  for(let i=0;i<pos.length;i+=3){const w=weightFn(pos[i],pos[i+1],pos[i+2]);let sum=w.reduce((a,b)=>a+b[1],0)||1;
   for(let j=0;j<4;j++){ids.push(w[j]?.[0]??0);weights.push((w[j]?.[1]??0)/sum)}
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,material(k));mesh.name=id+' '+k;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);mesh.bind(skeleton);meshes.push(mesh);return mesh;
 }
 function smooth(a,b,x){let t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
 function bodyRows(rows,k,weights,xOffset=0,exponent=.88,N=56){
  const R=rows.map(([v,w,b,f])=>[py(v),w*S,pz(b),pz(f)]).sort((a,b)=>a[0]-b[0]),M=R.length*5,P=[];
  for(let j=0;j<=M;j++){const y=lerp(R[0][0],R.at(-1)[0],j/M),[w,b,f]=[1,2,3].map(i=>piece(R.map(q=>[q[0],q[i]]),y));
   for(let i=0;i<=N;i++){let a=2*Math.PI*i/N,ss=Math.sin(a),cc=Math.cos(a),x=xOffset+w*Math.sign(ss)*Math.pow(Math.abs(ss),exponent),z=(b+f)/2+(b-f)/2*Math.sign(cc)*Math.pow(Math.abs(cc),exponent);P.push(x,y,z)}
  }return add(P,idx(N,M),k,weights);
 }
 const full=b=>()=>[[b.index,1]];
 bodyRows(D.head,'head',full(neck),0,.93,72);
 // The cap brim is actual geometry sticking out from the forehead.
 if(id==='man'){
  const rows=[[33,23,302,349],[37,25,298,352],[42,24,300,350],[43,12,312,343]];
  bodyRows(rows,'hat',full(neck),0,.6);
 }
 if(id==='woman'){
  // Ponytail has visible depth and moves with the head instead of changing
  // the photographic character as the camera rotates.
  bodyRows([[47,6,269,285],[65,12,260,288],[88,13,256,280],[120,12,257,280],[150,9,259,276],[177,1,265,266]],'hat',full(neck),0,1,40);
 }
 bodyRows(D.torso,'shirt',(x,y,z)=>{let w=smooth(spine.pos.y-.10,spine.pos.y+.19,y);return [[hip.index,1-w],[spine.index,w]]},0,.82,80);
 bodyRows(D.pelvis,'shorts',full(hip),0,.83,64);
 // Elliptical loft, with anatomy-specific widths at shoulder, elbow, calf,
 // ankle and hand rather than using a stick/cylinder model.
 function limb(points,profile,k,skeletonWeights){
  const c=new T.CatmullRomCurve3(points,false,'centripetal'),N=36,M=64,P=[],Ts=[];
  for(let j=0;j<=M;j++){let t=j/M,A=c.getPointAt(t),dir=c.getTangentAt(t).normalize(),ref=new T.Vector3(0,0,1);
   let h=ref.cross(dir).normalize(),v=dir.clone().cross(h).normalize(),rx=piece(profile.map(a=>[a[0],a[1]]),t)*S,ry=piece(profile.map(a=>[a[0],a[2]]),t)*S;
   for(let i=0;i<=N;i++){const a=2*Math.PI*i/N,Q=A.clone().addScaledVector(h,Math.cos(a)*rx).addScaledVector(v,Math.sin(a)*ry);P.push(Q.x,Q.y,Q.z);Ts.push(t)}
  }return add(P,idx(N,M),k,(x,y,z)=>skeletonWeights(x,y,z));
 }
 for(const a of arms){
  const {u,e,h}=a;
  // Rounded, closed shoulder cap begins inside the torso, and weights blend
  // into the spine across the deltoid. This keeps the shoulder attached as
  // the arm swings and avoids the visible open tube of an uncapped loft.
  const shoulderCap=a.a[0].clone();shoulderCap.x*=.70;shoulderCap.y+=.035;
  const armPoints=[shoulderCap,...a.a];
  limb(armPoints,[[0,0.5,0.5],[.045,12,14],[.11,20,19],[.20,19,18],[.33,16,16],[.47,14,13],[.59,15,13],[.70,12,10],[.80,8,8],[.89,11,9],[.96,10,8],[1,.5,.5]],'skin',(x,y,z)=>{
   let w=1-smooth(e.pos.y-.04,e.pos.y+.04,y),hW=1-smooth(h.pos.y-.028,h.pos.y+.025,y),attach=smooth(u.pos.y-.04,u.pos.y+.055,y);
   return [[spine.index,attach],[u.index,(1-attach)*(1-w)],[e.index,(1-attach)*w*(1-hW)],[h.index,(1-attach)*w*hW]];
  });
 }
 for(const l of legs){
  const {s,q,t,k,f}=l,pr=id==='man'?[[0,29,33],[.16,31,27],[.28,26,24],[.43,20,20],[.50,19,20],[.63,22,20],[.77,16,15],[.91,11,10],[1,9,9]]:[[0,28,29],[.16,28,24],[.29,24,23],[.43,21,19],[.51,18,18],[.63,19,18],[.76,15,14],[.92,10,10],[1,8,8]];
  limb(q,pr,'skin',(x,y,z)=>{let w=1-smooth(k.pos.y-.065,k.pos.y+.065,y),fw=1-smooth(f.pos.y-.02,f.pos.y+.035,y);return [[t.index,1-w],[k.index,w*(1-fw)],[f.index,w*fw]]});
  bodyRows(D.feet,'feet',full(f),q[4].x,.67,48);
 }
 // Bind all geometric surfaces to the same rest matrices.
 root.updateMatrixWorld(true);skeleton.calculateInverses();for(const m of meshes)m.bind(skeleton);
 const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),F=new T.Vector3(0,0,-1);
 const cycle=1.12,stance=.61,speed=.91;
 // A foot stays at world ground height for the full stance phase. The hip,
 // knee and ankle use analytical, two-bone inverse kinematics. In the swing
 // phase the foot follows a smooth lift rather than sliding along the sand.
 function animate(time,walking=true,offset=0){
  const phase=((time/cycle+offset)%1+1)%1,phaseAngle=phase*Math.PI*2,activity=walking?1:0;
  hip.b.position.copy(hip.pos);hip.b.position.y-=activity*(.036+.012*Math.cos(2*phaseAngle));
  hip.b.position.x+=activity*.017*Math.sin(phaseAngle);hip.b.quaternion.setFromAxisAngle(Y,activity*.045*Math.sin(phaseAngle));
  spine.b.rotation.set(activity*.035,-activity*.06*Math.sin(phaseAngle),activity*.014*Math.cos(phaseAngle),'YXZ');
  neck.b.rotation.set(-activity*.015,activity*.033*Math.sin(phaseAngle),0,'YXZ');
  for(const l of legs){
   const {s,t,k,f}=l,qq=((phase+(s>0?.5:0))%1),L1=l.q[0].distanceTo(l.q[2]),L2=l.q[2].distanceTo(l.q[4]);
   let rel=qq<stance?qq/stance:(qq-stance)/(1-stance),stride=speed*cycle*stance,shift=qq<stance?lerp(-stride*.5,stride*.5,rel):lerp(stride*.5,-stride*.5,rel*rel*(3-2*rel)),lift=qq<stance?0:.108*Math.pow(Math.sin(Math.PI*rel),1.5);
   const pelvisQ=hip.b.quaternion,hipPoint=t.pos.clone().sub(hip.pos).applyQuaternion(pelvisQ).add(hip.b.position);
   let target=f.pos.clone();target.z+=activity*shift;target.y+=activity*lift+.004;
   const delta=target.clone().sub(hipPoint),dist=T.MathUtils.clamp(delta.length(),Math.abs(L1-L2)+.0001,L1+L2-.001);const direction=delta.normalize(),bend=F.clone().addScaledVector(direction,-F.dot(direction)).normalize();
   const a=(L1*L1-L2*L2+dist*dist)/(2*dist),b=Math.sqrt(Math.max(0,L1*L1-a*a));
   const knee=hipPoint.clone().addScaledVector(direction,a).addScaledVector(bend,b);
   const thighWorld=new T.Quaternion().setFromUnitVectors(k.pos.clone().sub(t.pos).normalize(),knee.clone().sub(hipPoint).normalize());
   const actualTarget=hipPoint.clone().addScaledVector(direction,dist);
   const shinWorld=new T.Quaternion().setFromUnitVectors(f.pos.clone().sub(k.pos).normalize(),actualTarget.clone().sub(knee).normalize());
   t.b.quaternion.copy(pelvisQ.clone().invert().multiply(thighWorld));k.b.quaternion.copy(thighWorld.clone().invert().multiply(shinWorld));
   // Shoe sole remains flat in stance; the toes naturally lift during swing.
   const footWorld=new T.Quaternion().setFromAxisAngle(X,activity*(qq<stance?0:.14*Math.sin(Math.PI*rel)));
   f.b.quaternion.copy(shinWorld.clone().invert().multiply(footWorld));
  }
  for(const a of arms){let swing=activity*.31*Math.cos(phaseAngle+(a.s>0?0:Math.PI));
   // The reference is in a slight A-pose, so the upper arms relax inwards.
   a.u.b.rotation.set(swing,0,-a.s*.08,'XYZ');a.e.b.rotation.set(-.09-Math.max(0,swing)*.25,0,0);a.h.b.rotation.set(-.015,0,0);
  }
  root.updateMatrixWorld(true);
 }
 animate(0,false);
 return {root,animate,speed,bones,meshes,descriptor:D};
}
export {DATA as BEACH_PERSON_REFERENCE_DATA};
