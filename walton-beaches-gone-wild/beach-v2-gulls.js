// Animated full-volume laughing/ring-billed style coastal gulls.
// No sprites: wings, feather edges, webbed feet, beaks and eyes have depth.
import {batchStaticMeshes} from './vehicle-batching.js';
export function makeBeachGulls(T,scene,zMin=-205,zMax=42){
 const PI=Math.PI;
 const white=new T.MeshStandardMaterial({color:0xf2f1e8,roughness:.92}),grey=new T.MeshStandardMaterial({color:0x8995a0,roughness:.94}),lightGrey=new T.MeshStandardMaterial({color:0xc2c9cb,roughness:.92}),black=new T.MeshStandardMaterial({color:0x292e33,roughness:.9}),beakMat=new T.MeshStandardMaterial({color:0xe2af4e,roughness:.74}),legMat=new T.MeshStandardMaterial({color:0xc29a79,roughness:.88}),eyeMat=new T.MeshStandardMaterial({color:0x171a1b,roughness:.4});
 function sphere(parent,mat,x,y,z,rx,ry,rz){
  const o=new T.Mesh(new T.SphereGeometry(1,18,14).scale(rx,ry,rz),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
 }
 function cone(parent,mat,a,b,r1,r2){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),m=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),mat);m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;parent.add(m);return m;
 }
 // Lofted tapered feather with a curved leading edge and thin solid profile.
 function feather(parent,mat,from,to,width,thickness=.018){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a).normalize(),side=new T.Vector3(-dir.z,0,dir.x),len=a.distanceTo(b),pos=[],idx=[],rings=7,n=10;
  for(let j=0;j<=rings;j++){let t=j/rings,w=width*(.18+.82*Math.sin(Math.PI*Math.pow(t,.63)))*(1-.47*t),center=a.clone().addScaledVector(dir,len*t);for(let i=0;i<=n;i++){let ang=i/n*PI*2,p=center.clone().addScaledVector(side,w*Math.cos(ang));p.y+=thickness*Math.sin(ang)*Math.sin(PI*t);pos.push(p.x,p.y,p.z)}}
  for(let j=0;j<rings;j++)for(let i=0;i<n;i++){let k=j*(n+1)+i;idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();let m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);
 }
 function makePrototype(){
  const root=new T.Group(),body=new T.Group();body.name='body';root.add(body);
  // A sleek white breast and slightly darker grey mantle.
  sphere(body,white,0,.255,.015,.100,.113,.227);sphere(body,grey,0,.309,.055,.103,.072,.176);sphere(body,white,0,.326,-.132,.068,.085,.09);
  const head=new T.Group();head.name='head';head.position.set(0,.370,-.178);body.add(head);sphere(head,white,0,0,0,.071,.077,.083);
  cone(head,beakMat,[0,-.016,-.056],[0,-.027,-.155],.023,.002);
  // A small dark ring near the beak, unlike a duck bill.
  cone(head,black,[0,-.022,-.125],[0,-.024,-.128],.010,.010);
  for(const s of [-1,1]){sphere(head,eyeMat,s*.058,.014,-.032,.009,.010,.009);sphere(head,white,s*.063,.017,-.036,.0025,.0025,.0025)}
  batchStaticMeshes(T,head);
  // Tail fan, softly offset feather lengths.
  for(let i=-3;i<=3;i++)feather(body,white,[i*.012,.265,.157],[i*.024,.242,.350-Math.abs(i)*.009],.020,.009);
  batchStaticMeshes(T,body);
  for(const s of [-1,1]){
   const wing=new T.Group();wing.name='wing'+s;wing.position.set(s*.075,.315,-.025);root.add(wing);
   // broad shoulder, elbow, wrist, and swept taper. Grey dorsal coverts,
   // pale trailing secondaries, and individually layered black primaries.
   sphere(wing,grey,s*.129,-.006,-.02,.158,.032,.102);
   for(let i=0;i<6;i++)feather(wing,i<4?lightGrey:grey,[s*(.02+i*.039),-.006,-.036],[s*(.095+i*.042),-.012,.145+i*.006],.037,.012);
   for(let i=0;i<7;i++){
    const t=i/6,x=.20+t*.14;feather(wing,i>1?black:grey,[s*x,0,-.03+t*.022],[s*(.32+t*.21),-.015,.115-t*.075],.035-t*.009,.010);
    if(i>3)feather(wing,white,[s*(.36+t*.09),-.012,.064-t*.028],[s*(.405+t*.10),-.017,.084-t*.038],.009,.004);
   }
   batchStaticMeshes(T,wing);
   const folded=new T.Group();folded.name='folded'+s;root.add(folded);
   sphere(folded,grey,s*.081,.288,.06,.054,.063,.181);
   for(let i=0;i<4;i++)feather(folded,i>1?black:grey,[s*(.075-i*.006),.303,.0],[s*(.052-i*.006),.267,.29+i*.016],.028,.011);
   batchStaticMeshes(T,folded);
   const leg=new T.Group();leg.name='leg'+s;leg.position.set(s*.044,.196,.045);root.add(leg);
   cone(leg,legMat,[0,0,0],[0,-.131,.008],.012,.009);cone(leg,legMat,[0,-.131,.008],[0,-.179,-.008],.010,.008);
   sphere(leg,legMat,0,-.184,-.031,.030,.008,.047);
   for(const k of [-1,0,1])cone(leg,legMat,[0,-.179,-.021],[k*.025,-.182,-.085],.008,.003);
   batchStaticMeshes(T,leg);
  }
  root.updateMatrixWorld(true);return root;
 }
 const proto=makePrototype(),birds=[];let seed=827;const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 function spawn(x,z,flying=false){
  const root=proto.clone(true);scene.add(root);const scale=.83+rng()*.25;root.scale.setScalar(scale);
  const b={root,x,z,homeX:x,homeZ:z,height:flying?4+rng()*4:0,flying,permanent:flying,phase:rng()*PI*2,speed:.45+rng()*.42,yaw:rng()*PI*2,takeoff:-1,scale,head:root.getObjectByName('head'),wings:[root.getObjectByName('wing-1'),root.getObjectByName('wing1')],folded:[root.getObjectByName('folded-1'),root.getObjectByName('folded1')],legs:[root.getObjectByName('leg-1'),root.getObjectByName('leg1')]};
  birds.push(b);return b;
 }
 for(let z=zMax-10;z>zMin+6;z-=20){const x=.8+rng()*1.6;spawn(x,z);if(rng()>.34)spawn(x+1.8,z+1.3)}
 for(const z of [zMax-22,zMax-75,zMax-135,zMin+27])for(let j=0;j<3;j++)spawn(-5-j*3,z+j*3,true);
 function update(t,dt,player,playing){
  const center=playing?player.z:15;
  for(const b of birds){
   const near=Math.abs(b.z-center)<92;b.root.visible=near;
   if(!near&&!b.permanent)continue;
   const distance=playing?Math.hypot(player.x-b.x,player.z-b.z):999;
   if(!b.flying&&distance<3.7&&Math.abs(player.speed??0)>.12){b.flying=true;b.takeoff=t;b.yaw=Math.atan2(-3,player.z>b.z?2:-2);b.height=.04}
   if(b.permanent){
    const ang=t*.095+b.phase;b.x=b.homeX+4.5*Math.sin(ang);b.z=b.homeZ+13.5*Math.cos(ang);b.height=4.1+1.6*Math.sin(ang*.8+b.phase)+((b.phase/PI)%1)*1.3;
    b.yaw=Math.atan2(4.5*Math.cos(ang),13.5*Math.sin(ang));
   }else if(b.flying){
    const age=t-b.takeoff,flightSpeed=2.4+Math.min(age,1.8)*1.5;
    b.x-=dt*flightSpeed*.69;b.z+=dt*Math.cos(b.phase)*flightSpeed*.63;b.height=Math.min(4.9,b.height+dt*1.8);
    b.yaw=Math.atan2(-.69,-Math.cos(b.phase)*.63);
    if(age>7.8){b.flying=false;b.takeoff=-1;b.height=0;b.x=b.homeX;b.z=b.homeZ;}
   }else{
    const a=t*.28+b.phase;b.x=b.homeX+.48*Math.sin(a);b.z=b.homeZ+.65*Math.cos(a);
    b.yaw=Math.atan2(.48*Math.cos(a),.65*Math.sin(a));b.height=0;
   }
   const flight=b.flying,phase=t*(flight?11.6:5.4)+b.phase;
   b.root.position.set(b.x,b.height,b.z);b.root.rotation.set(flight?-.07:0,-b.yaw,flight?.09*Math.sin(phase*.12):0,'YXZ');
   for(let i=0;i<2;i++){const s=i===0?-1:1;b.wings[i].visible=flight;b.folded[i].visible=!flight;
    const glide=b.permanent&&Math.sin(t*.72+b.phase)>.18;
    b.wings[i].rotation.z=s*(glide?.13:.16+.53*Math.sin(phase));b.wings[i].rotation.y=s*(glide?.08:.12+.12*Math.cos(phase));
    b.legs[i].rotation.x=flight?-.58:.19*Math.sin(phase+(i?PI:0));
   }
   b.head.rotation.x=flight?-.05:.08*Math.sin(phase*2);
  }
 }
 function reset(){for(const b of birds){b.x=b.homeX;b.z=b.homeZ;b.flying=b.permanent;b.takeoff=-1;if(!b.permanent)b.height=0;}}
 return {birds,update,reset};
}
