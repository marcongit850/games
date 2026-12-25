import {batchStaticMeshes} from './vehicle-batching.js';
// Original full-dimensional four-wheeler and rider. Photographic surface
// details are from this game's existing lifeguard artwork, not a billboard.
export function createLifeguardATV(T){
 const root=new T.Group(),body=new T.Group();root.name='Walton lifeguard rescue ATV';root.add(body);
 const pi=Math.PI;
 const mat=(color,roughness=.65,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const red=new T.MeshPhysicalMaterial({color:0xba1620,roughness:.35,metalness:.06,clearcoat:.65}),dark=mat(0x222729,.63,.15),rubber=mat(0x202122,.93),tread=mat(0x343533,.94),metal=mat(0x666f72,.35,.63),black=mat(0x14191b,.75),seat=mat(0x171c21,.82),orange=mat(0xe76618,.55),yellow=mat(0xe7b422,.45),strap=mat(0x222828,.86),skin=mat(0xb87951,.8),shirt=mat(0xb51524,.8),shorts=mat(0xae2028,.83),shoe=mat(0x39393c,.85),white=mat(0xe1e2df,.65),lamp=mat(0x965332,.30);
 function ref(name,w,h,flipText=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#676969';ctx.fillRect(0,0,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  if(typeof Image!=='undefined'){
   const i=new Image();i.onload=()=>{ctx.drawImage(i,0,0,w,h);if(flipText){ctx.save();ctx.translate(248,246);ctx.scale(-1,1);ctx.drawImage(i,76,246,172,48,0,0,172,48);ctx.restore()}map.needsUpdate=true};
   i.src=new URL('./assets/',document.baseURI).href+name+'.webp';
  }
  const m=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22,color:0xffffff,roughness:.62,metalness:.04,envMapIntensity:.2,side:T.DoubleSide});
  return {w,h,map,mat:m};
 }
 const side=ref('side-lifeguard',640,521),otherSide=ref('side-lifeguard',640,521,true),front=ref('front-lifeguard',480,640),rear=ref('lifeguard',588,886);
 const wheelMat=new T.MeshStandardMaterial({map:side.map,color:0xffffff,emissiveMap:side.map,emissive:0xffffff,emissiveIntensity:.18,roughness:.92,side:T.DoubleSide});
 function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 function box(g,m,x,y,z,w,h,d,b=.05){
  b=Math.min(b,w*.31,h*.31,d*.31);const a=w/2-b,c=h/2-b,q=new T.Shape();
  q.moveTo(-a,-c-b);q.lineTo(a,-c-b);q.quadraticCurveTo(a+b,-c-b,a+b,-c);q.lineTo(a+b,c);q.quadraticCurveTo(a+b,c+b,a,c+b);q.lineTo(-a,c+b);q.quadraticCurveTo(-a-b,c+b,-a-b,c);q.lineTo(-a-b,-c);q.quadraticCurveTo(-a-b,-c-b,-a,-c-b);
  const geo=new T.ExtrudeGeometry(q,{depth:d-2*b,bevelEnabled:true,bevelSize:b*.55,bevelThickness:b,bevelSegments:3,steps:1,curveSegments:6});geo.translate(0,0,-(d-2*b)/2);return mesh(g,geo,m,x,y,z)
 }
 function ellipsoid(g,m,x,y,z,rx,ry,rz){const o=mesh(g,new T.SphereGeometry(1,22,14),m,x,y,z);o.scale.set(rx,ry,rz);return o}
 function rod(g,a,b,r,m,r2=r){const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va),o=mesh(g,new T.CylinderGeometry(r2,r,dir.length(),12),m);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o}
 function tube(g,pts,r,m){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(12,pts.length*5),r,10,false),m)}
 function surface(g,r,pts,uv,detail=6,material=r.mat){
  const pos=[],tex=[],idx=[];for(let j=0;j<=detail;j++)for(let i=0;i<=detail;i++){const u=i/detail,v=j/detail,c=[(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],a=[0,0,0],b=[0,0];for(let k=0;k<4;k++){for(let d=0;d<3;d++)a[d]+=c[k]*pts[k][d];for(let d=0;d<2;d++)b[d]+=c[k]*uv[k][d]}pos.push(...a);tex.push(b[0]/r.w,1-b[1]/r.h);if(i<detail&&j<detail){const k=j*(detail+1)+i;idx.push(k,k+1,k+detail+1,k+1,k+detail+2,k+detail+1)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geo.setIndex(idx);geo.computeVertexNormals();const o=mesh(g,geo,material);o.castShadow=false;return o
 }
 function face(g,r,x,y,z,w,h,rect,flip=false){const [a,b,c,d]=rect;return surface(g,r,[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],flip?[[c,d],[a,d],[a,b],[c,b]]:[[a,d],[c,d],[c,b],[a,b]])}
 // Real ladder frame, engine/transmission, textured footwells and open suspension.
 for(const x of [-.26,.26])box(body,dark,x,.43,0,.12,.19,2.13,.025);
 box(body,black,0,.43,-.05,.48,.29,1.05,.07);
 box(body,metal,0,.47,.10,.43,.36,.52,.04);
 for(let i=0;i<8;i++)box(body,dark,0,.39+i*.027,.13,.46,.015,.34,.004);
 for(const s of [-1,1]){
  box(body,dark,s*.46,.37,.01,.33,.092,.83,.035);
  for(let j=0;j<9;j++)box(body,black,s*.47,.423,-.32+j*.08,.29,.016,.037,.004);
  rod(body,[s*.23,.43,-.83],[s*.56,.43,-.83],.037,metal);
  rod(body,[s*.23,.43,.83],[s*.56,.43,.83],.037,metal);
  for(const z of [-.83,.83]){
   tube(body,[[s*.22,.47,z],[s*.32,.35,z+.12],[s*.59,.43,z+.02]],.025,dark);
   const coil=[];for(let i=0;i<=60;i++){const f=i/60,a=f*pi*14;coil.push([s*.39+.053*Math.cos(a),.45+f*.34,z+.053*Math.sin(a)])}
   tube(body,coil,.012,metal);rod(body,[s*.39,.40,z],[s*.39,.82,z],.026,dark);
  }
 }
 // Real fender shells curved over each tire, open beneath each arch.
 function fender(s,z,forward){
  const p=[],uv=[],idx=[],pTop=[],idxTop=[],n=28,m=5;
  const photo=s===1?side:otherSide;
  for(let j=0;j<=n;j++){
   const t=j/n,delta=.51*(1-2*t),zz=z+delta,arch=.40+Math.sqrt(Math.max(0,.465*.465-delta*delta)),lo=Math.max(.60,arch),hi=.98+.055*Math.sin(pi*t);
   const outer=.67+.045*Math.sin(pi*t);
   for(let k=0;k<=m;k++){
    const a=k/m,yy=lo+(hi-lo)*a,xx=s*(outer-.035*Math.cos(a*pi/2));p.push(xx,yy,zz);
    const px=(forward?411:31)+(forward?217:232)*t,py=(forward?325:314)*(1-a)+(forward?244:238)*a;uv.push(px/photo.w,1-py/photo.h);
    if(j<n&&k<m){const h=j*(m+1)+k;idx.push(h,h+1,h+m+1,h+1,h+m+2,h+m+1)}
    const xt=s*(.19+(outer-.19)*a),yt=hi+.035*Math.sin(a*pi);pTop.push(xt,yt,zz);
    if(j<n&&k<m){const h=j*(m+1)+k;idxTop.push(h,h+1,h+m+1,h+1,h+m+2,h+m+1)}
   }
  }
  function geom(v,ids,tex){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ids);if(tex)g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.computeVertexNormals();return g}
  const f=mesh(body,geom(p,idx,uv),photo.mat);f.castShadow=false;
  const top=mesh(body,geom(pTop,idxTop),red);top.material.side=T.DoubleSide;
  const rim=[];for(let j=0;j<=24;j++){const t=j/24,d=.51*(1-2*t);rim.push([s*(.65+.052*Math.sin(pi*t)),Math.max(.60,.40+Math.sqrt(Math.max(0,.465*.465-d*d))),z+d])}
  tube(body,rim,.024,dark);
 }
 for(const s of [-1,1]){fender(s,.82,false);fender(s,-.82,true)}
 // Centre tank, red bodywork with cross emblem applied to actual 3D panels.
 box(body,red,0,.91,-.31,.70,.34,.83,.12);
 for(const s of [-1,1]){const r=s===1?side:otherSide;surface(body,r,[[s*.38,.73,.20],[s*.39,.73,-.65],[s*.35,1.05,-.60],[s*.34,1.04,.11]],[[341,317],[442,286],[424,226],[334,233]],7)}
 box(body,seat,0,1.055,.40,.48,.11,.95,.05);
 // Front fascia and independent lamp surfaces. The image's badges are UV
 // mapped to physical painted pieces; no entire-vehicle sprite is used.
 box(body,red,0,.87,-1.26,1.16,.27,.20,.075);
 face(body,front,0,.882,-1.378,.57,.22,[151,331,328,407],true);
 for(const s of [-1,1]){
  box(body,dark,s*.43,.81,-1.27,.31,.20,.16,.05);
  face(body,front,s*.43,.825,-1.365,.27,.165,s===1?[79,350,161,406]:[320,350,402,407],true);
 }
 box(body,dark,0,.57,-1.22,.64,.34,.18,.055);
 face(body,front,0,.58,-1.325,.30,.27,[194,442,285,525],true);
 tube(body,[[-.30,.42,-1.29],[-.36,.82,-1.38],[-.45,1.05,-1.24]],.046,dark);
 tube(body,[[.30,.42,-1.29],[.36,.82,-1.38],[.45,1.05,-1.24]],.046,dark);
 rod(body,[-.36,.81,-1.39],[.36,.81,-1.39],.037,dark);
 box(body,metal,0,.55,-1.372,.19,.115,.08,.015);rod(body,[0,.54,-1.42],[0,.32,-1.45],.025,red);
 // Rear painted fascia and lights.
 box(body,red,0,.88,1.26,1.29,.25,.18,.06);
 face(body,rear,0,.90,1.366,.79,.17,[145,523,451,578]);
 for(const s of [-1,1]){
  box(body,dark,s*.49,.81,1.27,.31,.18,.14,.04);
  face(body,rear,s*.49,.84,1.349,.25,.14,s===1?[452,530,548,581]:[46,530,141,581]);
 }
 box(body,dark,0,.65,1.25,.39,.25,.12,.03);face(body,rear,0,.65,1.324,.27,.19,[235,587,350,653]);
 const muffler=rod(body,[.31,.61,.68],[.36,.63,1.25],.081,metal);rod(body,[.36,.63,1.25],[.36,.63,1.31],.058,black);
 // Cargo racks are steel tubes with open spaces between cross-members.
 function rack(z,w,d){
  const y=1.07;
  tube(body,[[-w/2,y,z-d/2],[-w/2,y,z+d/2],[w/2,y,z+d/2],[w/2,y,z-d/2],[-w/2,y,z-d/2]],.031,dark);
  for(let i=1;i<=4;i++)rod(body,[-w/2,y,z-d/2+i*d/5],[w/2,y,z-d/2+i*d/5],.022,dark);
  for(const x of [-w*.42,w*.42])rod(body,[x,1.00,z-.20],[x,1.07,z-.20],.032,dark);
 }
 rack(-.98,1.10,.63);rack(.98,1.16,.62);
 // Actual lifeguard gear: a yellow float at the front, orange equipment
 // case and red rescue buoy at the back, with full 3D straps and handles.
 ellipsoid(body,yellow,0,1.19,-.98,.44,.115,.22);
 for(const s of [-1,1]){tube(body,[[s*.23,1.095,-1.17],[s*.23,1.29,-1.08],[s*.23,1.30,-.90],[s*.23,1.095,-.79]],.022,strap)}
 box(body,orange,-.32,1.225,.99,.37,.28,.43,.065);
 face(body,rear,-.32,1.223,1.224,.33,.24,[103,411,236,478]);
 ellipsoid(body,red,.25,1.195,1.00,.37,.125,.21);
 for(const x of [-.40,-.23,.10,.40])tube(body,[[x,1.10,.76],[x,1.33,.85],[x,1.34,1.10],[x,1.10,1.26]],.021,strap);
 rod(body,[-.45,1.17,1.06],[-.45,1.71,1.06],.015,dark);
 // Steering column and true handlebars, turning with the front wheels.
 const handlebars=new T.Group();handlebars.position.set(0,1.24,-.48);body.add(handlebars);
 rod(body,[0,.95,-.43],[0,1.28,-.49],.045,dark);
 box(handlebars,dark,0,.02,0,.28,.105,.22,.03);
 tube(handlebars,[[-.42,.045,0],[-.23,.06,.025],[0,0,0],[.23,.06,.025],[.42,.045,0]],.022,metal);
 for(const s of [-1,1]){
  rod(handlebars,[s*.30,.045,0],[s*.43,.045,0],.034,black);
  rod(handlebars,[s*.34,.063,.02],[s*.43,.074,.065],.012,metal);
  rod(handlebars,[s*.31,.075,.03],[s*.46,.23,-.045],.013,dark);
  const mirror=ellipsoid(handlebars,dark,s*.46,.24,-.045,.078,.044,.02);
  ellipsoid(handlebars,metal,s*.46,.24,-.023,.069,.035,.009);
 }
 // Four independently articulated treaded tires with photographically
 // textured sidewalls and hubs, retaining the actual 3D tread depth.
 const tires=[],profile=[[.16,-.135],[.24,-.16],[.33,-.163],[.39,-.126],[.402,-.085],[.402,.085],[.39,.126],[.33,.163],[.24,.16],[.16,.135],[.16,-.135]];
 const tireGeo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48).rotateZ(pi/2);
 const treadGeo=new T.BoxGeometry(.086,.028,.07),dummy=new T.Object3D();
 for(const z of [-.82,.82])for(const s of [-1,1]){
  const arm=new T.Group();arm.position.set(s*.60,.405,z);root.add(arm);
  const pivot=new T.Group(),spin=new T.Group();arm.add(pivot);pivot.add(spin);
  mesh(spin,tireGeo,rubber);
  const tm=new T.InstancedMesh(treadGeo,tread,42*3);let k=0;
  for(let i=0;i<42;i++)for(let l=-1;l<=1;l++){const a=(i+(l===0?.5:0))*2*pi/42;dummy.position.set(l*.083,.399*Math.cos(a),.399*Math.sin(a));dummy.rotation.set(a,0,l*.35);dummy.updateMatrix();tm.setMatrixAt(k++,dummy.matrix)}
  tm.castShadow=true;tm.receiveShadow=true;spin.add(tm);
  mesh(spin,new T.CylinderGeometry(.225,.225,.055,32).rotateZ(pi/2),dark,s*.145,0,0);
  const pos=[],uv=[],ix=[],n=64,rings=[[0,.181],[.13,.181],[.23,.175],[.31,.164],[.382,.133],[.40,.096]],cx=z<0?525:133,cy=405,pr=95;
  for(let j=0;j<rings.length;j++)for(let i=0;i<=n;i++){const [r,x]=rings[j],a=i*2*pi/n,y=r*Math.cos(a),zz=r*Math.sin(a);pos.push(s*x,y,zz);uv.push((cx-zz/.40*pr)/640,1-(cy-y/.40*pr)/521);if(j<rings.length-1&&i<n){const q=j*(n+1)+i;ix.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const wheel=mesh(spin,g,wheelMat);wheel.castShadow=false;
  batchStaticMeshes(T,spin);tires.push({arm,pivot,spin,front:z<0,side:s,z});
 }
 // Seated rider with consistent identity. Four textured curved surfaces
 // for torso and head approximate the source character without a flat sprite.
 const rider=new T.Group();body.add(rider);
 function wrap(rings,pics,rects){
  // 0=rear, 1=right side (source faces right), 2=front, 3=left side.
  for(let k=0;k<4;k++){
   const r=pics[k],[x1,y1,x2,y2]=rects[k],pos=[],uv=[],idx=[],n=16;
   for(let j=0;j<rings.length;j++)for(let i=0;i<=n;i++){
    const [y,wx,dz,zc]=rings[j],t=i/n,a=k*pi/2-pi/4+t*pi/2,xx=Math.sin(a)*wx,zz=Math.cos(a)*dz;
    pos.push(xx,y,zc+zz);
    let u=(Math.sin(a-k*pi/2)+.7071)/1.4142;
    if(k===3)u=1-u;
    const maxRadius=Math.max(...rings.map(r=>r[k%2===0?1:2]));u=.5+(u-.5)*(k%2===0?wx:dz)/maxRadius;
    uv.push((x1+(x2-x1)*u)/r.w,1-(y2+(y1-y2)*(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]))/r.h);
    if(j<rings.length-1&&i<n){const q=j*(n+1)+i;idx.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();mesh(rider,g,r.mat);
  }
 }
 ellipsoid(rider,shorts,0,1.127,.34,.26,.145,.185);
 const torsoRings=[[1.14,.19,.113,.32],[1.20,.20,.127,.31],[1.30,.21,.139,.26],[1.42,.242,.137,.20],[1.53,.25,.125,.145],[1.59,.19,.102,.12],[1.615,.108,.096,.10]];
 wrap(torsoRings,[rear,side,front,otherSide],[[181,132,420,332],[207,80,325,236],[126,124,348,256],[207,80,325,236]]);
 ellipsoid(rider,skin,0,1.63,.075,.075,.10,.076);
 const headRings=[[1.66,.062,.063,.070],[1.71,.088,.087,.06],[1.77,.106,.100,.055],[1.83,.116,.112,.04],[1.90,.13,.117,.04],[1.96,.12,.104,.038],[2.015,.071,.070,.037],[2.027,.015,.016,.037]];
 wrap(headRings,[rear,side,front,otherSide],[[247,1,350,110],[251,2,341,110],[188,8,273,122],[251,2,341,110]]);
 // Stable bent legs and feet on actual footrests.
 for(const s of [-1,1]){
  rod(rider,[s*.14,1.12,.31],[s*.36,.94,-.16],.105,shorts,.087);
  ellipsoid(rider,skin,s*.36,.936,-.16,.085,.088,.088);
  rod(rider,[s*.36,.94,-.16],[s*.43,.48,.00],.075,skin,.058);
  ellipsoid(rider,shoe,s*.45,.465,-.12,.075,.054,.14);
  box(rider,white,s*.45,.422,-.115,.144,.025,.26,.012);
  // Separate padded sleeves.
  ellipsoid(rider,shirt,s*.245,1.50,.12,.087,.13,.10);
 }
 // Arm segments reach the actual rotating handlebars; movement is not
 // accomplished by changing the reference picture.
 const arms=[];
 function limb(r1,r2,m){return mesh(rider,new T.CylinderGeometry(r2,r1,1,14),m)}
 for(const s of [-1,1]){
  const upper=limb(.070,.058,skin),fore=limb(.058,.040,skin),elbow=ellipsoid(rider,skin,0,0,0,.060,.061,.060),hand=ellipsoid(rider,skin,0,0,0,.052,.037,.057);
  arms.push({s,upper,fore,elbow,hand});
 }
 const axis=new T.Vector3(0,1,0);
 function placeLink(o,a,b){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),d=bb.clone().sub(aa);o.position.copy(aa.add(bb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(axis,d.clone().normalize());o.scale.y=d.length()}
 batchStaticMeshes(T,body);batchStaticMeshes(T,handlebars);
 function pose({heave=0,pitch=0,roll=0,depths=[0,0,0,0],wheelPhase=0,steer=0}={}){
  body.position.y=heave;body.rotation.set(pitch,0,roll,'YXZ');handlebars.rotation.y=-steer;
  const ss=Math.sin(-steer),cc=Math.cos(-steer);
  for(const a of arms){const grip=[a.s*.385*cc,1.285,-.48-a.s*.385*ss],shoulder=[a.s*.255,1.48,.12],elbow=[a.s*.39,1.34,-.18];placeLink(a.upper,shoulder,elbow);placeLink(a.fore,elbow,grip);a.elbow.position.set(...elbow);a.hand.position.set(...grip)}
  for(let i=0;i<tires.length;i++){const t=tires[i];t.arm.position.y=.405-(depths[i]??0)*.98;t.pivot.rotation.y=t.front?-steer:0;t.spin.rotation.x=-wheelPhase}
 }
 pose();return {root,body,tires,pose};
}
