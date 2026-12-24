// Separate photo-textured towels, dimensional sleeping adults, and rental chairs.
// The alpha-derived depth samples follow the exact isolated human silhouettes.
import {sleeperProfiles} from './sleeper-depths.js';

function depthAt(profile,u,v){
  const x=Math.max(0,Math.min(profile.cols-1,u*(profile.cols-1)));
  const y=Math.max(0,Math.min(profile.rows-1,v*(profile.rows-1)));
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(x0+1,profile.cols-1),y1=Math.min(y0+1,profile.rows-1);
  const fx=x-x0,fy=y-y0;
  const at=(xx,yy)=>profile.heights[yy*profile.cols+xx]/1000;
  return (at(x0,y0)*(1-fx)+at(x1,y0)*fx)*(1-fy)+(at(x0,y1)*(1-fx)+at(x1,y1)*fx)*fy;
}

export function makeSleeper(T,bodyTexture,towelTexture,kind,blanketLength){
  const profile=sleeperProfiles[kind],g=new T.Group();
  g.name='Beach towel and separate sleeping beachgoer';
  const bodyLength=blanketLength*profile.lengthRatio,bodyWidth=bodyLength*bodyTexture.image.width/bodyTexture.image.height;
  const towelWidth=blanketLength*towelTexture.image.width/towelTexture.image.height;
  // Separate fabric geometry stays perfectly flat on the sand.
  const towel=new T.Mesh(new T.PlaneGeometry(towelWidth,blanketLength),new T.MeshBasicMaterial({map:towelTexture,transparent:true,alphaTest:.045,depthWrite:true,toneMapped:false,side:T.DoubleSide}));
  towel.name='Separate flat beach towel';g.add(towel);
  // A subtly enlarged, offset silhouette makes the contact with the fabric obvious.
  const contact=new T.Mesh(new T.PlaneGeometry(bodyWidth*1.04,bodyLength*1.018),new T.MeshBasicMaterial({map:bodyTexture,color:0x17232b,transparent:true,opacity:.29,depthWrite:false,toneMapped:false,alphaTest:.008,side:T.DoubleSide}));
  contact.position.set(.038,-.025,.007);contact.name='Body contact shadow';contact.renderOrder=1;g.add(contact);
  const geometry=new T.PlaneGeometry(bodyWidth,bodyLength,profile.cols-1,profile.rows-1),pos=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<pos.count;i++)pos.setZ(i,depthAt(profile,uv.getX(i),1-uv.getY(i)));
  pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();
  // Modelled contours get direction-dependent shading, independent of towel.
  const n=geometry.attributes.normal,colors=new Float32Array(pos.count*3),sun=new T.Vector3(-.42,-.31,.85).normalize();
  for(let i=0;i<pos.count;i++){
    const directional=Math.max(0,n.getX(i)*sun.x+n.getY(i)*sun.y+n.getZ(i)*sun.z);
    const light=.80+.20*directional;colors.set([light,light,light],i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const body=new T.Mesh(geometry,new T.MeshBasicMaterial({map:bodyTexture,vertexColors:true,transparent:true,alphaTest:.06,depthWrite:true,toneMapped:false,side:T.DoubleSide}));
  body.name='Raised isolated human body';body.position.z=.026;body.renderOrder=2;g.add(body);
  g.rotation.x=-Math.PI/2;
  return g;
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
