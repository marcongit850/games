// A coherent photographic turnaround is projected onto fitted, full-volume
// anatomy. The photo coordinates are attached to the mesh, NOT the camera;
// arbitrary camera angles and steering use the same person's appearance.
export function createLifeguardRider(T,parent){
 const root=new T.Group();root.name='Photographic anatomical lifeguard';parent.add(root);
 const PI=Math.PI,clamp=T.MathUtils.clamp;
 const yAnchors=[[8,2.04],[110,1.76],[272,1.285],[405,1.095],[600,.425]];
 function piece(anchors,x){for(let i=1;i<anchors.length;i++){if(x<=anchors[i][0]){let a=anchors[i-1],b=anchors[i];return T.MathUtils.lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))}}let a=anchors.at(-2),b=anchors.at(-1);return T.MathUtils.lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))}
 const py=v=>piece(yAnchors,v),pz=u=>(316-u)*.003;
 const pxscale=y=>T.MathUtils.lerp(.00365,.0030,T.MathUtils.smoothstep(y,1.08,1.28));
 const p=(x,v,u)=>[x*pxscale(py(v)),py(v),pz(u)];
 const atlas=new T.Texture();atlas.colorSpace=T.SRGBColorSpace;
 const ready={value:0},photo={value:atlas};
 if(typeof Image!=='undefined'){
  const pic=new Image();pic.onload=()=>{atlas.image=pic;atlas.needsUpdate=true;atlas.anisotropy=8;ready.value=1};
  pic.src=new URL('./assets/rider-photo-turnaround.webp?v=1',document.baseURI).href;
 }
 function mat(color,kind=0){
  let m=new T.MeshStandardMaterial({color,roughness:.84,metalness:0,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
   s.uniforms.riderPhoto=photo;s.uniforms.riderPhotoReady=ready;s.uniforms.riderMaterialKind={value:kind};
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 photoPosition; attribute vec3 photoNormal; varying vec3 vRiderPhotoPosition; varying vec3 vRiderPhotoNormal;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvRiderPhotoPosition=photoPosition; vRiderPhotoNormal=photoNormal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D riderPhoto;
    uniform float riderPhotoReady;
    uniform float riderMaterialKind;
    varying vec3 vRiderPhotoPosition;
    varying vec3 vRiderPhotoNormal;
    float mp(float x,float a,float b,float c,float d){return mix(c,d,(x-a)/(b-a));}
    // Inverse physical scale: photo coordinates are in the same frozen pose.
    float pictureY(float y){
     if(y>=1.76)return mp(y,2.04,1.76,8.,110.);
     if(y>=1.285)return mp(y,1.76,1.285,110.,272.);
     if(y>=1.095)return mp(y,1.285,1.095,272.,405.);
     return mp(y,1.095,.425,405.,600.);
    }
    float frontY(float v){
     if(v<110.)return mp(v,8.,110.,12.,117.);
     if(v<272.)return mp(v,110.,272.,117.,284.);
     if(v<320.)return mp(v,272.,320.,284.,321.);
     if(v<405.)return mp(v,320.,405.,321.,411.);
     return mp(v,405.,600.,411.,600.);
    }
    float rearY(float v){
     if(v<110.)return mp(v,8.,110.,11.,113.);
     if(v<272.)return mp(v,110.,272.,113.,276.);
     if(v<320.)return mp(v,272.,320.,276.,352.);
     if(v<405.)return mp(v,320.,405.,352.,415.);
     return mp(v,405.,600.,415.,600.);
    }
    vec4 fromPhoto(vec2 xy){return texture2D(riderPhoto,vec2(xy.x/1254.,1.-xy.y/1254.));}
    float certainty(vec4 v){
     float a=smoothstep(.12,.88,v.a);
     // Bare skin may not inherit adjacent red fabric from the projected sleeve.
     if(riderMaterialKind==2.){
       float isRed=smoothstep(.06,.2,v.r-v.g)*smoothstep(.07,.2,v.r-v.b);
       float isCloth=isRed*(1.-smoothstep(.065,.18,v.g));
       a*=1.-isCloth*.92;
     }
     return a;
    }
   `).replace('#include <color_fragment>',`#include <color_fragment>
    if(riderPhotoReady>.5){
      vec3 p=vRiderPhotoPosition,n=normalize(vRiderPhotoNormal);
      float v=pictureY(p.y),sx=mix(.00365,.003,smoothstep(1.08,1.28,p.y));
      float u=316.-p.z/.003;
      vec4 f=fromPhoto(vec2(314.-p.x/sx,frontY(v)));
      vec4 b=fromPhoto(vec2(940.+p.x/sx,rearY(v)));
      vec4 r=fromPhoto(vec2(u,627.+v));
      vec4 l=fromPhoto(vec2(1254.-u,627.+v));
      vec4 w=pow(max(vec4(-n.z,n.z,n.x,-n.x),vec4(0.)),vec4(4.));
      // Prefer the coherent rear photograph across the shirt's printed
      // lettering instead of blending it into the sleeve photographs.
      if(riderMaterialKind==1. && v>125. && v<228.){
       w.y+=pow(max(n.z,0.),2.)*2.0;
       w.x+=pow(max(-n.z,0.),2.)*.7;
      }
      w*=vec4(certainty(f),certainty(b),certainty(r),certainty(l));
      float total=dot(w,vec4(1.));
      vec3 tex=(f.rgb*w.x+b.rgb*w.y+r.rgb*w.z+l.rgb*w.w)/max(total,.0001);
      vec3 fallback=diffuseColor.rgb;
      if(riderMaterialKind==3. && v<70.){
       // The top of the crown is hidden from the horizontal cameras.
       // Its fallback must be white helmet plastic rather than skin.
       fallback=vec3(.63,.66,.70);
       if(tex.r>tex.b*1.28 && tex.r>tex.g*1.16)tex=fallback;
      }
      diffuseColor.rgb=mix(fallback,tex,smoothstep(.012,.13,total));
    }
   `);
  };
  m.userData.riderKind=kind;m.customProgramCacheKey=()=> 'rider-photo-revision-7-'+kind;
  return m;
 }
 let red=mat(0xb91c27,1),tan=mat(0xb3a079,0),skin=mat(0xbe8158,0),face=mat(0xc9916d,3),shoe=mat(0x393c42,4),helmet=mat(0xd4d7d9,3);
 const equipment=new T.MeshStandardMaterial({color:0x22272b,roughness:.6});
 function add(geo,material){
  // These attributes are invariant when the arm bends for steering, so the
  // projected photographic skin and uniform travel with the 3D surface.
  geo.computeVertexNormals();
  geo.setAttribute('photoPosition',new T.BufferAttribute(new Float32Array(geo.attributes.position.array),3));
  geo.setAttribute('photoNormal',new T.BufferAttribute(new Float32Array(geo.attributes.normal.array),3));
  const o=new T.Mesh(geo,material);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;
 }
 function indices(rows,cols){const a=[];for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){let q=j*(cols+1)+k;a.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1)}return a}
 // Cross-sections fitted to the width of the front photograph and the
 // depth and lean of the side photograph. Noncircular cross-sections keep
 // the shoulders, chest, hips and shoes from looking like stacked spheres.
 function body(rows,material,offset=0,shape=1){
  rows=rows.map(([v,w,back,front])=>[py(v),w*pxscale(py(v)),pz(back),pz(front)]).sort((a,b)=>a[0]-b[0]);
  const N=material===red?108:64,M=rows.length*(material===red?8:5),pos=[];
  for(let j=0;j<=M;j++){
   const y=T.MathUtils.lerp(rows[0][0],rows.at(-1)[0],j/M);
   const [w,back,front]=[1,2,3].map(k=>piece(rows.map(r=>[r[0],r[k]]),y));
   for(let i=0;i<=N;i++){
    const a=2*PI*i/N,ss=Math.sin(a),cc=Math.cos(a);
    const x=offset+w*Math.sign(ss)*Math.pow(Math.abs(ss),shape),z=(back+front)/2+(back-front)/2*Math.sign(cc)*Math.pow(Math.abs(cc),shape);
    pos.push(x,y,z);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices(M,N));return add(g,material);
 }
 // Photo-derived silhouette of the helmet and face. Front and side
 // photography supplies eyes, nose, lips, real helmet vents and straps.
 body([[8,0,300.5,300.5],[13,27,275,330],[21,37,262,344],[36,43,250,356],[53,44,244,362],[67,41,248,355],[74,36,253,350],[85,34,259,358],[94,33,265,351],[105,30,270,345],[116,25,276,335],[126,22,269,324],[139,5,269,280]],face,0,.91);
 // Fitted collar, shoulders, chest, and bent lower back.
 body([[116,23,263,324],[126,31,230,319],[139,62,219,321],[153,78,209,320],[173,82,199,313],[196,77,190,303],[223,73,183,294],[248,72,174,289],[274,72,169,284],[298,75,164,284],[320,75,161,279],[333,61,169,268]],red,0,.78);
 // Seated pelvis meets the real seat surface. The knees and shorts are
 // separately shaped, overlapping continuously at the hip.
 body([[307,62,165,279],[326,78,158,297],[344,94,160,314],[369,91,161,306],[390,86,171,284],[402,70,184,252],[406,1,216,220]],tan,0,.81);
 // Lofted limbs along anatomical centerlines with smooth muscular profiles.
 // The shape is sculpted, not a pair of uniform cylinders.
 function limb(points,profile,material){
  const N=32,M=42,pos=new Float32Array((N+1)*(M+1)*3),g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(indices(M,N));
  function update(pts){
   const c=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)),false,'centripetal');
   for(let j=0;j<=M;j++){
    const t=j/M,center=c.getPointAt(t),dir=c.getTangentAt(t).normalize(),ref=Math.abs(dir.y)>.92?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
    const h=ref.cross(dir).normalize(),v=dir.clone().cross(h).normalize(),a=piece(profile.map(q=>[q[0],q[1]]),t),b=piece(profile.map(q=>[q[0],q[2]]),t);
    for(let i=0;i<=N;i++){let a0=i/N*2*PI,q=(j*(N+1)+i)*3;const P=center.clone().addScaledVector(h,Math.cos(a0)*a).addScaledVector(v,Math.sin(a0)*b);pos.set([P.x,P.y,P.z],q)}
   }
   g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  }
  update(points);const mesh=add(g,material);return {mesh,update};
 }
 for(let s of [-1,1]){
  const hip=p(s*43,341,215),thigh=p(s*70,352,274),knee=p(s*94,376,363),calf=p(s*106,449,350),ankle=p(s*113,543,321);
  // Radius changes are anchored at the glute, quadriceps, knee, calf and ankle.
  limb([hip,thigh,knee,calf,ankle,p(s*113,552,323)],[[0,.092,.102],[.13,.116,.108],[.27,.115,.097],[.39,.080,.083],[.49,.074,.077],[.66,.083,.065],[.83,.054,.047],[.95,.040,.043],[1,.037,.035]],tan);
  // Low-top shoe follows the real reference's heel and toe silhouette and sits on footrest.
  body([[539,6,318,353],[548,17,305,373],[562,23,301,397],[576,25,297,425],[588,26,296,428],[597,23,300,423],[601,1,353,355]],shoe,s*.411,.60);
 }
 const arms=[];
 for(let s of [-1,1]){
  const shoulder=p(s*73,161,270),upper=p(s*94,192,306),elbow=p(s*110,234,355),wrist=p(s*128,267,449);
  const grip=[s*.385,1.285,-.48],tip=[s*.385,1.278,-.525];
  const a=limb([shoulder,upper,elbow,wrist,grip,tip],[[0,.079,.085],[.12,.086,.082],[.26,.080,.075],[.38,.063,.062],[.49,.064,.056],[.64,.057,.047],[.79,.034,.037],[.88,.052,.039],[.95,.059,.041],[1,.008,.008]],skin);
  arms.push({s,a,shoulder,upper,elbow,wrist,grip,tip});
 }
 // Actual raised radio casing, not part of the flat projection.
 const radio=new T.Mesh(new T.BoxGeometry(.066,.13,.042),equipment);radio.position.set(.22,py(307),pz(219));radio.rotation.set(.10,Math.PI/2,-.16);root.add(radio);
 const antenna=new T.Mesh(new T.CylinderGeometry(.005,.005,.11,10),equipment);antenna.position.copy(radio.position);antenna.position.y+=.105;root.add(antenna);
 let last=NaN;
 function pose(steer=0){
  if(Number.isFinite(last)&&Math.abs(last-steer)<.002)return;last=steer;
  const sn=Math.sin(-steer),cs=Math.cos(-steer);
  for(const {s,a,shoulder,upper,elbow,wrist,grip,tip} of arms){
   function swing(q){const x=q[0],z=q[2]+.48;return [x*cs+z*sn,q[1],.0-x*sn+z*cs-.48]}
   const w=swing(wrist),e=[elbow[0]+(w[0]-wrist[0])*.38,elbow[1]+.012*Math.abs(steer),elbow[2]+(w[2]-wrist[2])*.38];
   a.update([shoulder,upper,e,w,swing(grip),swing(tip)]);
  }
 }
 pose();return {root,pose};
}
