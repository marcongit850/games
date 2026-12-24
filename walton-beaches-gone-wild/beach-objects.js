// Sculpted photo-textured sleepers and genuinely oriented rental furniture.
// Shapes are mapped to the existing overhead photographs, in normalized UVs.
const contours={
  'sleep-1':[
    [.51,.078,.51,.128,.083,.052,.195],
    [.49,.218,.50,.405,.225,.095,.255],
    [.50,.452,.50,.526,.218,.080,.220],
    [.32,.253,.225,.371,.081,.065,.115],
    [.225,.365,.205,.49,.051,.062,.105],
    [.205,.49,.208,.55,.054,.030,.080],
    [.68,.255,.767,.37,.082,.065,.115],
    [.767,.37,.785,.49,.051,.062,.105],
    [.785,.49,.778,.55,.054,.030,.080],
    [.385,.555,.380,.675,.084,.085,.157],
    [.38,.68,.355,.86,.057,.059,.105],
    [.355,.86,.34,.927,.057,.039,.08],
    [.615,.55,.622,.675,.084,.085,.157],
    [.622,.68,.65,.87,.057,.059,.105],
    [.65,.87,.68,.934,.058,.039,.08],
  ],
  'sleep-2':[
    [.34,.14,.35,.195,.125,.067,.24],
    [.39,.24,.51,.42,.15,.078,.285],
    [.51,.44,.56,.54,.19,.09,.32],
    [.33,.26,.245,.39,.07,.05,.15],
    [.245,.39,.204,.205,.047,.08,.115],
    [.21,.18,.22,.24,.058,.037,.105],
    [.51,.535,.25,.633,.102,.065,.185],
    [.25,.633,.48,.80,.064,.085,.145],
    [.48,.80,.53,.91,.067,.051,.09],
    [.55,.58,.35,.65,.079,.060,.155],
    [.35,.66,.57,.81,.061,.077,.11],
    [.57,.81,.555,.902,.055,.04,.085],
    [.72,.18,.72,.18,.16,.102,.045], // sun hat next to her
  ],
  'sleep-3':[
    [.52,.075,.52,.13,.115,.062,.20],
    [.50,.245,.50,.403,.23,.084,.24],
    [.50,.465,.50,.54,.22,.088,.225],
    [.31,.26,.185,.135,.079,.06,.14],
    [.185,.135,.37,.106,.071,.047,.125],
    [.69,.26,.815,.135,.079,.06,.14],
    [.815,.135,.65,.106,.071,.047,.125],
    [.38,.55,.36,.68,.081,.084,.155],
    [.36,.68,.34,.87,.06,.064,.12],
    [.34,.87,.335,.956,.059,.04,.09],
    [.62,.55,.64,.68,.081,.084,.155],
    [.64,.68,.66,.87,.06,.064,.12],
    [.66,.87,.675,.956,.059,.04,.09],
  ]
};
function raisedProfile(u,v,parts){
  let h=0;
  for(const [ax,ay,bx,by,rx,ry,height] of parts){
    const px=(u-ax)/rx,py=(v-ay)/ry,dx=(bx-ax)/rx,dy=(by-ay)/ry;
    const den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,(px*dx+py*dy)/den)):0;
    const dist=(px-dx*t)**2+(py-dy*t)**2;
    if(dist<1)h=Math.max(h,height*Math.sqrt(1-dist));
  }
  return h;
}
export function sculptSleeper(T,texture,kind,length){
  const width=length*texture.image.width/texture.image.height;
  // The towel edges are at sand height; body silhouettes are raised continuously
  // into a rounded surface instead of using an upright sprite or flat decal.
  const g=new T.PlaneGeometry(width,length,64,96),pos=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++)pos.setZ(i,raisedProfile(uv.getX(i),1-uv.getY(i),contours[kind]||contours['sleep-1']));
  pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();
  const n=g.attributes.normal,colors=new Float32Array(pos.count*3),sun=new T.Vector3(-.42,-.31,.85).normalize();
  for(let i=0;i<pos.count;i++){
    const directional=Math.max(0,n.getX(i)*sun.x+n.getY(i)*sun.y+n.getZ(i)*sun.z);
    const light=.66+.34*directional;
    colors.set([light,light,light],i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  const m=new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,alphaTest:.055,depthWrite:true,toneMapped:false,side:T.DoubleSide});
  const mesh=new T.Mesh(g,m);mesh.name='Dimensional sleeping beachgoer';mesh.rotation.x=-Math.PI/2;
  return mesh;
}

// Each chair is an actual freestanding wooden frame with shaped canvas panels.
// Model forward is local +Z, rotated toward world -X (the Gulf).
export function makeRentalChair(T){
  const model=new T.Group();model.name='Blue rental beach chair';
  const timber=new T.MeshStandardMaterial({color:0xb88045,roughness:.8});
  const edge=new T.MeshStandardMaterial({color:0xe1b373,roughness:.82});
  const fabric=new T.MeshStandardMaterial({color:0x174789,roughness:.95,side:T.DoubleSide});
  const seam=new T.MeshStandardMaterial({color:0x2f67a8,roughness:1});
  const metal=new T.MeshStandardMaterial({color:0x817a70,roughness:.55,metalness:.3});
  const vertical=new T.Vector3(0,1,0);
  function beam(a,b,w,d,mat=timber){
    const av=new T.Vector3(...a),bv=new T.Vector3(...b),diff=bv.clone().sub(av);
    const mesh=new T.Mesh(new T.BoxGeometry(w,diff.length(),d),mat);
    mesh.position.copy(av).add(bv).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(vertical,diff.normalize());model.add(mesh);return mesh;
  }
  function panel(a,b,width,sag){
    const nx=14,ny=8,verts=[],uvs=[],indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const t=j/ny,u=i/nx,curve=(1-(u*2-1)**2)*Math.sin(Math.PI*t);
      verts.push((u-.5)*width,a[1]+(b[1]-a[1])*t-sag*curve,a[2]+(b[2]-a[2])*t);
      uvs.push(u,t);
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=j*(nx+1)+i;indices.push(p,p+1,p+nx+1,p+1,p+nx+2,p+nx+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
    model.add(new T.Mesh(g,fabric));
  }
  for(const x of [-.38,.38]){
    beam([x,.035,.43],[x,.47,-.24],.07,.07);
    beam([x,.035,-.48],[x,.47,.44],.065,.065);
    beam([x,.45,.44],[x,.45,-.28],.064,.06,edge);
    beam([x,.44,-.24],[x,1.03,-.64],.077,.065,edge);
    beam([x,.44,.36],[x,.64,.35],.054,.054);
    beam([x,.64,.46],[x,.64,-.45],.105,.058,edge);
    const bolt=new T.Mesh(new T.SphereGeometry(.026,8,6),metal);bolt.position.set(x,.305,.03);model.add(bolt);
  }
  beam([-.38,.065,-.48],[.38,.065,-.48],.055,.055);
  beam([-.38,.44,.44],[.38,.44,.44],.068,.065,edge);
  beam([-.38,1.03,-.64],[.38,1.03,-.64],.07,.056,edge);
  beam([-.36,.43,-.24],[.36,.43,-.24],.06,.052);
  panel([0,.46,-.24],[0,.47,.43],.68,.046);
  panel([0,.45,-.24],[0,1.01,-.63],.68,.023);
  for(const x of [-.333,.333]){
    beam([x,.461,-.24],[x,.475,.43],.019,.015,seam);
    beam([x,.455,-.24],[x,1.015,-.63],.019,.015,seam);
  }
  return model;
}
