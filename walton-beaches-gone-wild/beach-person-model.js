// Four-angle photographic textures, real 3D geometry, and skinned limbs.
// Positions/normals for the texture projection are in the bind pose, so the
// same face and clothes stay attached to the character during every step.
const DATA={
 girl:{
 height:1.25,size:[1254,1254],views:[[313,9,594],[937,11,593],[309,636,1230],[947,636,1230]],
 colors:{skin:0xc18a6f,shirt:0xd45a58,shorts:0x31b4af,feet:0xb89378,head:0xb9876d,hat:0x493728},
 head:[[9,1,308,310],[18,20,286,349],[28,31,276,358],[42,36,274,361],[57,38,273,360],[70,35,274,365],[85,34,279,359],[100,24,285,350],[109,14,294,333],[119,9,298,328]],
 torso:[[105,17,289,336],[120,33,279,333],[132,47,275,340],[150,49,271,346],[175,47,276,353],[200,44,284,357],[225,40,288,359],[250,40,283,359],[275,46,276,355],[288,47,277,354],[302,29,284,344]],
 pelvis:[[281,47,275,355],[294,53,269,353],[316,61,271,351],[335,59,276,347],[345,44,282,344],[352,17,293,332]],
 arms:[[47,138,301],[65,181,305],[86,231,313],[106,286,317],[118,320,320],[120,345,322]],
 legs:[[32,338,312],[35,391,308],[42,456,299],[42,515,299],[42,571,299],[43,580,302]],
 feet:[[569,11,279,317],[579,15,278,337],[586,20,279,363],[592,20,281,372],[594,2,303,313]]
 },
 boy:{
 height:1.34,size:[1254,1254],views:[[313,11,608],[940,12,607],[307,636,1238],[938,637,1237]],
 colors:{skin:0xc18c70,shirt:0x1756ab,shorts:0x202d50,feet:0xb58f75,head:0xb78a70,hat:0x493728},
 head:[[11,1,303,307],[19,20,279,342],[30,33,266,351],[45,36,261,354],[61,37,263,357],[75,35,275,354],[90,25,284,351],[104,16,292,341],[117,10,297,328]],
 torso:[[104,16,290,335],[120,35,283,332],[135,49,274,335],[153,52,270,341],[175,48,270,348],[200,45,273,350],[225,42,277,352],[250,42,280,353],[275,49,273,352],[295,48,269,351],[310,30,278,342]],
 pelvis:[[288,48,269,352],[312,57,268,351],[340,63,268,347],[365,61,270,343],[390,55,277,341],[400,16,289,329]],
 arms:[[50,142,300],[67,187,304],[88,236,308],[107,286,312],[121,320,315],[122,351,319]],
 legs:[[32,374,309],[36,419,304],[43,482,296],[44,539,294],[44,584,294],[46,593,298]],
 feet:[[579,10,275,334],[588,14,272,350],[598,20,272,365],[607,20,273,366],[608,1,292,301]]
 },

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
 },
 swimmer:{
 height:1.82,size:[1218,1292],views:[[307,7,598],[911,7,595],[301,653,1246],[911,653,1246]],
 colors:{skin:0xb17b52,shirt:0xb17b52,shorts:0x172438,feet:0xad7956,head:0xb27f5b,hat:0x392f29},
 head:[[7,1,304,310],[13,16,287,322],[25,24,278,334],[42,26,274,342],[56,26,278,348],[68,22,288,340],[80,17,294,332],[91,17,288,326],[100,9,293,315]],
 torso:[[85,17,286,323],[98,42,278,326],[113,58,274,338],[133,64,273,348],[156,57,273,350],[179,49,276,351],[208,46,275,352],[236,46,272,350],[255,48,268,345],[264,24,281,332]],
 pelvis:[[248,46,267,345],[263,52,265,354],[290,64,266,354],[325,66,271,349],[349,65,280,342],[375,20,292,316]],
 arms:[[58,120,295],[71,175,296],[90,225,300],[100,281,311],[101,315,323],[98,348,326]],
 legs:[[34,304,300],[37,364,296],[42,438,284],[46,498,281],[51,568,278],[51,575,280]],
 feet:[[568,11,272,301],[577,15,270,322],[587,18,270,345],[595,19,271,355],[599,1,293,300]],
 },
 code:{
 height:1.83,size:[1218,1292],views:[[294,7,608],[907,7,614],[286,653,1275],[905,653,1277]],
 colors:{skin:0xb48669,shirt:0x192b47,shorts:0xbbaa8a,feet:0x27282a,head:0xb98c70,hat:0x17263e},
 head:[[7,1,285,290],[15,17,269,307],[27,25,259,321],[41,28,260,337],[53,26,265,336],[66,25,269,337],[80,21,274,329],[93,14,273,317],[105,13,268,311],[112,6,282,303]],
 torso:[[86,18,268,315],[98,42,255,317],[115,63,248,330],[137,78,245,342],[160,73,246,348],[184,60,247,348],[211,57,249,348],[242,67,248,350],[262,66,248,351],[278,55,250,341],[287,28,262,318]],
 pelvis:[[261,58,249,349],[276,68,248,351],[307,72,248,350],[340,75,251,348],[380,73,254,334],[408,20,273,312]],
 arms:[[78,134,275],[95,184,280],[108,232,289],[120,285,304],[123,316,315],[119,350,318]],
 legs:[[37,325,286],[43,391,281],[47,459,268],[57,508,268],[65,569,274],[65,581,279]],
 feet:[[556,14,252,301],[564,18,245,312],[580,22,243,328],[598,23,241,340],[608,20,243,336],[611,1,278,285]],
 cap:[[23,21,290,338],[29,26,287,350],[35,26,289,352],[40,14,297,344]]
 },
 fisherman:{
 height:1.78,size:[1254,1254],views:[[307,10,594],[938,9,591],[304,634,1223],[947,634,1223]],
 colors:{skin:0xb6835f,shirt:0x83baa9,shorts:0xb3b1a8,feet:0x283037,head:0xb3896e,hat:0x67734d},
 head:[[10,1,297,308],[18,16,282,321],[30,24,278,333],[45,28,276,345],[55,26,282,345],[66,25,285,348],[78,21,284,339],[91,16,283,325],[103,8,295,318]],
 torso:[[88,17,278,316],[101,38,268,325],[120,61,263,341],[141,72,261,355],[165,64,262,357],[191,57,264,357],[220,55,263,358],[253,57,263,357],[282,60,263,357],[310,59,264,359],[318,26,279,333]],
 pelvis:[[308,54,267,355],[326,61,267,353],[350,65,271,348],[381,65,273,340],[405,17,291,318]],
 arms:[[67,119,290],[79,168,290],[91,234,299],[103,290,310],[105,320,318],[100,350,322]],
 legs:[[35,342,303],[39,400,300],[42,451,284],[43,508,279],[46,566,276],[46,576,280]],
 feet:[[553,14,267,294],[563,17,262,312],[575,23,261,343],[589,23,261,360],[594,17,263,352],[596,1,285,291]],
 cap:[[25,20,303,346],[30,25,299,360],[35,26,301,366],[40,13,309,359]]
 }

};
const lerp=(a,b,t)=>a+(b-a)*t;
const piece=(a,x)=>{for(let j=1;j<a.length;j++)if(x<=a[j][0]){let p=a[j-1],q=a[j];return lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]||1))}return a.at(-1)[1]};
const PHOTO_CACHE=new Map(),GEOMETRY_CACHE=new Map();
export function makeBeachPerson(T,id='man',detail='full'){
 const D=DATA[id],root=new T.Group();root.name='Beachgoer '+id;
 const [base,back,right,left]=D.views,H=D.height,S=H/(base[2]-base[1]),SS=H/(right[2]-right[1]);
 const py=v=>(base[2]-v)*S,pz=u=>(right[0]-u)*SS,p=(x,v,z)=>new T.Vector3(x*S,py(v),pz(z));
 // Shared texture, downloaded only once per character.
 let shared=PHOTO_CACHE.get(id);
 if(!shared){const photo=new T.Texture();photo.colorSpace=T.SRGBColorSpace;const ready={value:0};shared={photo,ready,sampler:{value:photo}};PHOTO_CACHE.set(id,shared);
  if(typeof Image!=='undefined'){const img=new Image();img.onload=()=>{photo.image=img;photo.needsUpdate=true;photo.anisotropy=8;ready.value=1};img.src=new URL('assets/beach-person-'+id+'.webp?v=1',document.baseURI).href}}
 const {ready,sampler}=shared;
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
 const spine=bone('spine',hip,p(0, D.torso[7][0], id==='man'?299:id==='woman'?320:right[0]));
 const neck=bone('head',spine,p(0,id==='man'?102:id==='woman'?119:D.torso[0][0]+12,id==='man'?298:id==='woman'?313:right[0]));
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
  const cacheKey=id+'|'+detail+'|'+meshes.length;let geo=GEOMETRY_CACHE.get(cacheKey);if(!geo){geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();
  geo.setAttribute('photoPosition',new T.Float32BufferAttribute(pos,3));geo.setAttribute('photoNormal',new T.Float32BufferAttribute(geo.attributes.normal.array.slice(),3));
  const ids=[],weights=[];
  for(let i=0;i<pos.length;i+=3){const w=weightFn(pos[i],pos[i+1],pos[i+2]);let sum=w.reduce((a,b)=>a+b[1],0)||1;
   for(let j=0;j<4;j++){ids.push(w[j]?.[0]??0);weights.push((w[j]?.[1]??0)/sum)}
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));GEOMETRY_CACHE.set(cacheKey,geo);}
  const mesh=new T.SkinnedMesh(geo,material(k));mesh.name=id+' '+k;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);mesh.bind(skeleton);meshes.push(mesh);return mesh;
 }
 function smooth(a,b,x){let t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
 function bodyRows(rows,k,weights,xOffset=0,exponent=.88,N=56){
  if(GEOMETRY_CACHE.has(id+'|'+detail+'|'+meshes.length))return add(null,null,k,weights);
  if(detail==='crowd')N=Math.max(24,Math.floor(N*.60));
  const R=rows.map(([v,w,b,f])=>[py(v),w*S,pz(b),pz(f)]).sort((a,b)=>a[0]-b[0]),M=R.length*(detail==='crowd'?3:5),P=[];
  for(let j=0;j<=M;j++){const y=lerp(R[0][0],R.at(-1)[0],j/M),[w,b,f]=[1,2,3].map(i=>piece(R.map(q=>[q[0],q[i]]),y));
   for(let i=0;i<=N;i++){let a=2*Math.PI*i/N,ss=Math.sin(a),cc=Math.cos(a),x=xOffset+w*Math.sign(ss)*Math.pow(Math.abs(ss),exponent),z=(b+f)/2+(b-f)/2*Math.sign(cc)*Math.pow(Math.abs(cc),exponent);P.push(x,y,z)}
  }return add(P,idx(N,M),k,weights);
 }
 const full=b=>()=>[[b.index,1]];
 bodyRows(D.head,'head',full(neck),0,.93,72);
 // The cap brim is actual geometry sticking out from the forehead.
 if(id==='man'||D.cap){
  const rows=D.cap||[[33,23,302,349],[37,25,298,352],[42,24,300,350],[43,12,312,343]];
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
  if(GEOMETRY_CACHE.has(id+'|'+detail+'|'+meshes.length))return add(null,null,k,skeletonWeights);
  const c=new T.CatmullRomCurve3(points,false,'centripetal'),N=detail==='crowd'?24:36,M=detail==='crowd'?36:64,P=[],Ts=[];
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
  limb(armPoints,[[0,0.5,0.5],[.045,12,14],[.11,20,19],[.20,19,18],[.33,16,16],[.47,14,13],[.59,15,13],[.70,12,10],[.80,8,8],[.89,11,9],[.96,10,8],[1,.5,.5]],['fisherman','girl','boy'].includes(id)?'shirt':'skin',(x,y,z)=>{
   let w=1-smooth(e.pos.y-.04,e.pos.y+.04,y),hW=1-smooth(h.pos.y-.028,h.pos.y+.025,y),attach=smooth(u.pos.y-.04,u.pos.y+.055,y);
   return [[spine.index,attach],[u.index,(1-attach)*(1-w)],[e.index,(1-attach)*w*(1-hW)],[h.index,(1-attach)*w*hW]];
  });
 }
 for(const l of legs){
  const {s,q,t,k,f}=l,pr=id!=='woman'?[[0,29,33],[.16,31,27],[.28,26,24],[.43,20,20],[.50,19,20],[.63,22,20],[.77,16,15],[.91,11,10],[1,9,9]]:[[0,28,29],[.16,28,24],[.29,24,23],[.43,21,19],[.51,18,18],[.63,19,18],[.76,15,14],[.92,10,10],[1,8,8]];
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
 function poseActivity(type,time){
  animate(0,false);
  const tt=time*2*Math.PI;
  if(type==='swim'){
   // Freestyle is a hand path with a high-elbow catch, power phase, exit,
   // bent-elbow recovery and fingertip entry. Solve the real two-bone arm
   // rather than spinning the shoulder through a complete circle.
   const phase=time*.60,roll=.18*Math.sin(phase*Math.PI*2);
   spine.b.rotation.set(-.025,roll,0,'YXZ');
   neck.b.rotation.set(-.095,-roll*.65,0,'YXZ');
   const keys=[
    // phase, hand (outside, toward head, dorsal), elbow guide
    [0,   .015,.502,-.095, .25,.16,.075],
    [.13, .065,.365,-.237, .22,.28,.015],
    [.28, .075,.090,-.392, .22,.04,-.145],
    [.43, .035,-.338,-.249,.20,-.18,-.06],
    [.54, .060,-.495,.012, .14,-.27,.10],
    [.66, .195,-.255,.185, .44,-.10,.14],
    [.80, .170,.070,.235,  .44,.04,.12],
    [.92, .040,.365,.100,  .37,.10,.12],
    [1,   .015,.502,-.095, .25,.16,.075]
   ];
   function sample(phase,col){
    let i=0;while(i<keys.length-2&&phase>=keys[i+1][0])i++;
    const p=keys[i],q=keys[i+1],a=keys[i===0?keys.length-2:i-1],b=keys[i+2===keys.length?1:i+2];
    const t=(phase-p[0])/(q[0]-p[0]),h=q[0]-p[0],at=i===0?a[0]-1:a[0],bt=i+2===keys.length?b[0]+1:b[0];
    const m0=(q[col]-a[col])/(q[0]-at),m1=(b[col]-p[col])/(bt-p[0]);
    return (2*t*t*t-3*t*t+1)*p[col]+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*q[col]+(t*t*t-t*t)*h*m1;
   }
   function frame(axis,normal){
    const x=axis.clone().normalize(),z=normal.clone().addScaledVector(x,-normal.dot(x)).normalize(),y=z.clone().cross(x).normalize();
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
   }
   for(const a of arms){
    const f=((phase+(a.s>0?.5:0))%1+1)%1;
    const upper=a.e.pos.clone().sub(a.u.pos),lower=a.h.pos.clone().sub(a.e.pos);
    const L1=upper.length(),L2=lower.length(),scale=(L1+L2)/.525;
    const target=new T.Vector3(a.s*sample(f,1),sample(f,2),sample(f,3)).multiplyScalar(scale);
    const guide=new T.Vector3(a.s*sample(f,4),sample(f,5),sample(f,6));
    const dir=target.clone().normalize(),reach=T.MathUtils.clamp(target.length(),Math.abs(L1-L2)+.015,L1+L2-.006);
    const bend=guide.clone().addScaledVector(dir,-guide.dot(dir)).normalize();
    const along=(L1*L1-L2*L2+reach*reach)/(2*reach),out=Math.sqrt(Math.max(0,L1*L1-along*along));
    const elbow=dir.clone().multiplyScalar(along).addScaledVector(bend,out),wrist=dir.clone().multiplyScalar(reach);
    const upperDir=elbow.clone().normalize(),lowerDir=wrist.clone().sub(elbow).normalize();
    const restNormal=upper.clone().cross(lower).normalize(),normal=upperDir.clone().cross(lowerDir).normalize();
    const upperRot=frame(upperDir,normal).multiply(frame(upper,restNormal).invert());
    const lowerRot=frame(lowerDir,normal).multiply(frame(lower,restNormal).invert());
    a.u.b.quaternion.copy(upperRot);
    a.e.b.quaternion.copy(upperRot.clone().invert().multiply(lowerRot));
    // Keep the wrist aligned with the forearm, with a small relaxed flick at exit.
    a.h.b.rotation.set(.10*Math.sin(f*Math.PI*2),0,0);
   }
   for(const l of legs){const q=tt*1.35+(l.s>0?0:Math.PI);l.t.b.rotation.x=.16*Math.sin(q);l.k.b.rotation.x=-.12-.095*Math.cos(q);l.f.b.rotation.x=.18;}
  }else if(type==='castle'){
   spine.b.rotation.x=-.31;neck.b.rotation.x=.14;for(const l of legs){l.t.b.rotation.set(1.52,0,l.s*.24);l.k.b.rotation.set(-1.64,0,0);l.f.b.rotation.x=.20;}for(const a of arms){a.u.b.rotation.set(.48+.12*Math.sin(tt*.5+a.s),0,-a.s*.08);a.e.b.rotation.set(.55+.16*Math.sin(tt*.5+a.s),0,0);}
  }else if(type==='sit'){
   spine.b.rotation.x=-.10;neck.b.rotation.x=.06+.025*Math.sin(tt*.20);
   for(const l of legs){l.t.b.rotation.set(1.62,0,l.s*.05);l.k.b.rotation.set(-1.08,0,0);l.f.b.rotation.x=-.54;}
   for(const a of arms){a.u.b.rotation.set(.25,0,-a.s*.12);a.e.b.rotation.set(.82,0,0);a.h.b.rotation.set(-.06,0,0);}
  }else if(type==='relax'){
   spine.b.rotation.x=0;neck.b.rotation.x=.045;
   for(const a of arms){a.u.b.rotation.set(-.02,0,a.s*.085);a.e.b.rotation.set(.14,0,0);a.h.b.rotation.set(0,0,0);}
   for(const l of legs){l.t.b.rotation.set(0,0,l.s*.02);l.k.b.rotation.set(-.055,0,0);l.f.b.rotation.set(.08,0,0);}
  }else if(type==='detect'){
   spine.b.rotation.x=.07;neck.b.rotation.x=.23+.035*Math.sin(tt*.4);
   arms[0].u.b.rotation.set(.23,0,.10);arms[0].e.b.rotation.set(.48,0,0);
   arms[1].u.b.rotation.set(.10,0,-.08);arms[1].e.b.rotation.x=.17;
  }else if(type==='board'){
   spine.b.rotation.x=-.08;neck.b.rotation.x=-.24;
   for(const a of arms){a.u.b.rotation.set(.38,0,a.s*.15);a.e.b.rotation.set(1.22,0,0);a.h.b.rotation.x=-.10}
   for(const l of legs){l.t.b.rotation.x=.045*Math.sin(tt*.4);l.k.b.rotation.x=-.06;}
  }else if(type==='fish'){
   const twitch=.08*Math.sin(tt*.32),rightArm=arms[0],leftArm=arms[1];
   spine.b.rotation.y=.04*Math.sin(tt*.23);neck.b.rotation.x=.06;
   rightArm.u.b.rotation.set(.48+twitch,0,.12);rightArm.e.b.rotation.set(.93+twitch,0,0);
   leftArm.u.b.rotation.set(.40,0,-.17);leftArm.e.b.rotation.set(.73+.05*Math.sin(tt*.8),0,.16);
  }else if(type==='leash'){
   neck.b.rotation.x=.09;arms[0].u.b.rotation.set(.39,0,.10);arms[0].e.b.rotation.set(.30+.035*Math.sin(tt*.42),0,0);arms[1].u.b.rotation.set(.04,0,-.15);arms[1].e.b.rotation.x=.10;
  }else if(type==='measure'){
   neck.b.rotation.x=.27+.045*Math.sin(tt*.38);
   arms[0].u.b.rotation.set(.34+.12*Math.sin(tt*.38),0,.10);arms[0].e.b.rotation.x=.83;
   arms[1].u.b.rotation.set(.16,0,-.12);arms[1].e.b.rotation.x=.36;
  }
  root.updateMatrixWorld(true);
 }
 // Position a hand by solving the upper and lower arm against the actual target.
 function reachHand(side,targetWorld){
  const a=arms.find(a=>a.s===side);if(!a)return;
  root.updateMatrixWorld(true);
  const target=spine.b.worldToLocal(targetWorld.clone()).sub(a.u.b.position);
  const upper=a.e.b.position.clone(),lower=a.h.b.position.clone(),L1=upper.length(),L2=lower.length();
  const dir=target.clone().normalize(),dist=T.MathUtils.clamp(target.length(),Math.abs(L1-L2)+.004,L1+L2-.004);
  const guide=new T.Vector3(side*.5,-.5,.18),bend=guide.addScaledVector(dir,-guide.dot(dir)).normalize();
  const along=(L1*L1-L2*L2+dist*dist)/(2*dist),out=Math.sqrt(Math.max(0,L1*L1-along*along));
  const elbow=dir.clone().multiplyScalar(along).addScaledVector(bend,out),wrist=dir.clone().multiplyScalar(dist);
  const upQ=new T.Quaternion().setFromUnitVectors(upper.normalize(),elbow.clone().normalize());
  const lowQ=new T.Quaternion().setFromUnitVectors(lower.normalize(),wrist.sub(elbow).normalize());
  a.u.b.quaternion.copy(upQ);a.e.b.quaternion.copy(upQ.clone().invert().multiply(lowQ));a.h.b.rotation.set(0,0,0);root.updateMatrixWorld(true);
 }
 return {root,animate,poseActivity,reachHand,speed,bones,meshes,descriptor:D};
}
export {DATA as BEACH_PERSON_REFERENCE_DATA};
