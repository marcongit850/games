import {batchStaticMeshes} from './vehicle-batching.js';
// A seated, consistent, full-dimensional rider. Reference views are blended
// into UV atlases, not swapped according to the camera. The helmet, glasses,
 // arms, legs, shoes and safety equipment are modeled separately.
export function createLifeguardRider(T,parent){
 const rider=new T.Group();rider.name='Articulated lifeguard rider';parent.add(rider);
 const pi=Math.PI,clamp=T.MathUtils.clamp;
 const standard=(color,roughness=.75,metalness=.0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=standard(0xb67a59,.79),skinShadow=standard(0x965f45,.85),shirt=standard(0xae1521,.83),shorts=standard(0x9b1822,.88),
  black=standard(0x151b1e,.75),charcoal=standard(0x383c3e,.87),sole=standard(0xd9d9d2,.84),helmet=new T.MeshPhysicalMaterial({color:0xe5e8e8,roughness:.35,metalness:.07,clearcoat:.45}),
  glasses=new T.MeshPhysicalMaterial({color:0x101a20,metalness:.25,roughness:.15,clearcoat:.8}),hair=standard(0x2a231f,.83);
 function add(g,geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 function ell(g,m,x,y,z,w,h,d){const o=add(g,new T.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(w,h,d);return o}
 function box(g,m,x,y,z,w,h,d){return add(g,new T.BoxGeometry(w,h,d,1,1,1),m,x,y,z)}
 function rod(g,a,b,r,m){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),delta=bb.clone().sub(aa),o=add(g,new T.CylinderGeometry(r,r,delta.length(),12),m);o.position.copy(aa.add(bb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o}
 function curve(g,pts,r,m){return add(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(12,pts.length*5),r,10,false),m)}
 const torsoRings=[[1.12,.165,.116,.34],[1.17,.185,.127,.33],[1.23,.190,.136,.31],[1.29,.185,.143,.28],[1.36,.209,.152,.248],[1.43,.232,.148,.218],[1.50,.248,.132,.183],[1.55,.235,.120,.151],[1.595,.179,.105,.132],[1.625,.087,.080,.118]];
 const faceRings=[[1.668,.049,.061,.071],[1.690,.069,.077,.073],[1.718,.085,.094,.067],[1.75,.091,.101,.064],[1.78,.096,.107,.060],[1.815,.098,.107,.056],[1.845,.106,.108,.050],[1.875,.109,.109,.045],[1.906,.098,.101,.040],[1.925,.065,.070,.037]];
 function ringAt(rings,t){
  const y=T.MathUtils.lerp(rings[0][0],rings.at(-1)[0],clamp(t,0,1));
  for(let j=1;j<rings.length;j++)if(y<=rings[j][0]){const a=rings[j-1],b=rings[j],f=(y-a[0])/(b[0]-a[0]);return [y,...[1,2,3].map(i=>T.MathUtils.lerp(a[i],b[i],f))]}
  return rings.at(-1);
 }
 // Sample the same photographed rider from the existing three reference
 // pictures. Weight views by their facing direction and blend adjacent
 // views into one continuous wrapped texture, eliminating projection seams.
 function makeAtlas(type,rings){
  const w=type==='shirt'?1024:768,h=type==='shirt'?512:384,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  ctx.fillStyle=type==='shirt'?'#a91421':'#ad7352';ctx.fillRect(0,0,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  function insignia(){
   if(type!=='shirt')return;
   ctx.fillStyle='#fffdf3';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(h*.082)+'px Liberation Sans, Arial, Helvetica, sans-serif';ctx.fillText('LIFEGUARD',w*.25,h*.31,w*.235);
   const x=w*.783,y=h*.31,a=h*.043,b=a*.37;ctx.fillRect(x-a*.5,y-b*.5,a,b);ctx.fillRect(x-b*.5,y-a*.5,b,a);
  }
  insignia();
  if(typeof Image!=='undefined'){
   const paths=['lifeguard','side-lifeguard','front-lifeguard'];
   const specs=type==='shirt'?[[184,116,418,330],[213,81,335,238],[123,117,351,264]]:[[248,65,346,112],[268,45,337,103],[192,54,274,121]];
   const data=[];let done=0;
   function build(){
    const out=ctx.createImageData(w,h),base=type==='shirt'?[173,25,37]:[169,111,80],maxW=Math.max(...rings.map(x=>x[1])),maxD=Math.max(...rings.map(x=>x[2]));
    const views=[{im:0,a:0,side:false},{im:1,a:pi/2,side:true},{im:2,a:pi,side:false},{im:1,a:pi*1.5,side:true,flip:true}];
    for(let j=0;j<h;j++){
     const v=j/(h-1),ring=ringAt(rings,1-v);
     for(let i=0;i<w;i++){
      const angle=-pi/2+i/(w-1)*2*pi;let total=0,rr=0,gg=0,bb=0;
      for(const view of views){
       const d=angle-view.a,facing=Math.cos(d);if(facing<=.015)continue;
       const img=data[view.im],rect=specs[view.im];if(!img)continue;
       const radius=view.side?ring[2]/maxD:ring[1]/maxW;
       let sx=.5+.5*Math.sin(d)*radius;if(view.flip)sx=1-sx;
       const xx=clamp(Math.round(rect[0]+(rect[2]-rect[0])*sx),0,img.w-1),yy=clamp(Math.round(rect[1]+(rect[3]-rect[1])*v),0,img.h-1),q=(yy*img.w+xx)*4;
       const r=img.p[q],g=img.p[q+1],b=img.p[q+2],alpha=img.p[q+3]/255;
       if(alpha<.75)continue;
       // Exclude mismatched backgrounds, exposed skin and the original
       // lettering from the uniform. The same clean inscription is redrawn.
       if(type==='shirt'&&!(r>g*1.52&&r>b*1.18&&r-b>15&&g<b*1.38))continue;
       const weight=Math.pow(facing,5)*alpha;total+=weight;rr+=r*weight;gg+=g*weight;bb+=b*weight;
      }
      const q=(j*w+i)*4,soft=Math.min(1,total*4.5);
      const col=total>.0001?[rr/total,gg/total,bb/total]:base;
      out.data[q]=base[0]+(col[0]-base[0])*soft;out.data[q+1]=base[1]+(col[1]-base[1])*soft;out.data[q+2]=base[2]+(col[2]-base[2])*soft;out.data[q+3]=255;
     }
    }
    if(type==='shirt'){
     // Repair the original printed logo and rejected pixels using the nearby
     // shirt's red tone, preserving its torso shading.
     for(const [cx,cy,rx,ry] of [[.25,.295,.15,.15],[.783,.29,.042,.15]]){
       for(let j=Math.max(0,Math.floor((cy-ry)*h));j<Math.min(h,Math.ceil((cy+ry)*h));j++)for(let i=Math.max(0,Math.floor((cx-rx)*w));i<Math.min(w,Math.ceil((cx+rx)*w));i++){
         const a=Math.min(1,Math.max(0,(1-Math.max(Math.abs(i/w-cx)/rx,Math.abs(j/h-cy)/ry))*5)),q=(j*w+i)*4;
         let r=0,g=0,b=0,n=0;for(const dy of [-1,1]){const k=(clamp(Math.round((cy+dy*ry)*h),0,h-1)*w+i)*4;r+=out.data[k];g+=out.data[k+1];b+=out.data[k+2];n++}
         out.data[q]=out.data[q]*(1-a)+a*r/n;out.data[q+1]=out.data[q+1]*(1-a)+a*g/n;out.data[q+2]=out.data[q+2]*(1-a)+a*b/n;
       }
     }
    }
    ctx.putImageData(out,0,0);insignia();map.needsUpdate=true;
   }
   paths.forEach((n,k)=>{const pic=new Image();pic.onload=()=>{const cc=document.createElement('canvas');cc.width=pic.naturalWidth||pic.width;cc.height=pic.naturalHeight||pic.height;const ccx=cc.getContext('2d',{willReadFrequently:true});ccx.drawImage(pic,0,0);data[k]={w:cc.width,h:cc.height,p:ccx.getImageData(0,0,cc.width,cc.height).data};if(++done===3)build()};pic.onerror=()=>{if(++done===3)build()};pic.src=new URL('./assets/',document.baseURI).href+n+'.webp'});
  }
  return new T.MeshStandardMaterial({map,color:0xffffff,roughness:type==='shirt'?.83:.72,metalness:0,envMapIntensity:.1,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16,side:T.DoubleSide});
 }
 function wrap(g,rings,mat,face=false){
  const pos=[],uv=[],idx=[],n=64,rows=34;
  for(let j=0;j<=rows;j++){
   const t=j/rows,[y,wx,dz,zc]=ringAt(rings,t);
   for(let i=0;i<=n;i++){
    const u=i/n,a=-pi/2+u*2*pi;
    let z=zc+dz*Math.cos(a);
    if(face){const da=Math.atan2(Math.sin(a-pi),Math.cos(a-pi));z-=.027*Math.exp(-Math.pow((y-1.763)/.027,2)-Math.pow(da/.26,2))}
    pos.push(wx*Math.sin(a),y,z);uv.push(u,t);
    if(j<rows&&i<n){const q=j*(n+1)+i;idx.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  return add(g,geo,mat)
 }
 // Tailored fitted shirt with real folded fabric and readable back lettering.
 const shirtMat=makeAtlas('shirt',torsoRings);wrap(rider,torsoRings,shirtMat);
 ell(rider,shorts,0,1.113,.345,.22,.112,.165);
 // Neck and realistic chin, nose, ears, hairline, glasses.
 ell(rider,skin,0,1.635,.099,.070,.077,.070);
 const faceMat=makeAtlas('face',faceRings);wrap(rider,faceRings,faceMat,true);
 for(const s of [-1,1]){
  ell(rider,skin,s*.092,1.778,.065,.022,.037,.024);
  ell(rider,skinShadow,s*.106,1.781,.067,.008,.019,.013);
  const lens=ell(rider,glasses,s*.048,1.810,-.050,.050,.026,.015);lens.rotation.y=s*-.25;
  rod(rider,[s*.088,1.81,-.045],[s*.104,1.813,.066],.008,black);
 }
 rod(rider,[-.015,1.811,-.067],[.015,1.811,-.067],.009,black);
 // Separately molded bike helmet shell with a dark rim, rounded crown,
 // individual vents and chin straps. The face is no longer part of the helmet texture.
 const helmetRings=[[1.859,.112,.115,.044],[1.873,.133,.141,.038],[1.902,.141,.148,.035],[1.938,.135,.142,.035],[1.975,.116,.122,.035],[2.008,.077,.083,.035],[2.027,.028,.031,.035],[2.031,.003,.004,.035]];
 wrap(rider,helmetRings,helmet);const rim=[];for(let i=0;i<=48;i++){const a=i/48*2*pi;rim.push([.121*Math.sin(a),1.867,.041+.126*Math.cos(a)])}curve(rider,rim,.009,black);
 // Rounded black vent recesses follow the helmet surface normals.
 for(const [a,y,w,h] of [[0,1.94,.036,.016],[-.7,1.97,.035,.015],[.7,1.97,.035,.015],[pi,1.94,.036,.013],[pi-.8,1.974,.032,.016],[pi+.8,1.974,.032,.016],[pi/2,1.915,.029,.015],[-pi/2,1.915,.029,.015]]){
  const q=ringAt(helmetRings,(y-1.859)/(2.031-1.859)),x=q[1]*Math.sin(a),z=q[3]+q[2]*Math.cos(a);
  const normal=new T.Vector3(Math.sin(a),(y-1.88)*5,Math.cos(a)).normalize();
  const v=ell(rider,black,x+normal.x*.002,y+normal.y*.005,z+normal.z*.002,w,h,.009);v.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
 }
 for(const s of [-1,1]){
  curve(rider,[[s*.112,1.88,.045],[s*.111,1.80,.073],[s*.065,1.706,.009],[0,1.689,-.01]],.008,black);
  curve(rider,[[s*.113,1.88,.10],[s*.110,1.79,.08],[s*.075,1.72,.025]],.006,black);
 }
 // Continuous lofted anatomy, with smooth varying radii and distinct sleeve
 // and skin zones. Dynamic arm geometry follows the turning handlebars.
 function limb(g,points,profile,mats,split=.33){
  const n=20,N=18,pos=new Float32Array((n+1)*(N+1)*3),uv=new Float32Array((n+1)*(N+1)*2),indices=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=N;i++){const q=j*(N+1)+i;uv[q*2]=i/N;uv[q*2+1]=j/n;if(j<n&&i<N)indices.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(indices);
  const sleeveCount=Math.floor(n*split)*N*6;geo.addGroup(0,sleeveCount,0);geo.addGroup(sleeveCount,indices.length-sleeveCount,1);const o=add(g,geo,mats);
  function rad(t){for(let i=1;i<profile.length;i++)if(t<=profile[i][0]){const a=profile[i-1],b=profile[i],f=(t-a[0])/(b[0]-a[0]);return [T.MathUtils.lerp(a[1],b[1],f),T.MathUtils.lerp(a[2],b[2],f)]}return [profile.at(-1)[1],profile.at(-1)[2]]}
  function set(pts){
   const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal');
   for(let j=0;j<=n;j++){
    const t=j/n,center=c.getPointAt(t),tangent=c.getTangentAt(t).normalize(),ref=Math.abs(tangent.y)>.92?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
    const h=ref.cross(tangent).normalize(),v=tangent.clone().cross(h).normalize(),[rx,ry]=rad(t);
    for(let i=0;i<=N;i++){const a=i/N*pi*2,point=center.clone().addScaledVector(h,Math.cos(a)*rx).addScaledVector(v,Math.sin(a)*ry),q=(j*(N+1)+i)*3;pos[q]=point.x;pos[q+1]=point.y;pos[q+2]=point.z}
   }
   geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  }
  set(points);return set
 }
 // Bent realistic thighs and calves, both feet planted in the wells.
 for(const s of [-1,1]){
  limb(rider,[[s*.13,1.132,.32],[s*.24,1.079,.17],[s*.34,.954,-.13],[s*.38,.79,-.10],[s*.43,.49,.03]],[[0,.107,.105],[.24,.107,.095],[.42,.075,.077],[.49,.073,.074],[.65,.074,.063],[.85,.054,.052],[1,.045,.042]],[shorts,skin],.37);
  const sh=ell(rider,charcoal,s*.43,.469,-.077,.074,.055,.145);sh.rotation.x=-.045;
  ell(rider,sole,s*.43,.431,-.088,.077,.022,.147);
  ell(rider,black,s*.43,.491,.007,.065,.066,.071);
  for(let i=0;i<4;i++)rod(rider,[s*.43-.047,.514,-.12+i*.028],[s*.43+.047,.514,-.106+i*.028],.006,sole);
 }
 // Real radio harness over the right shoulder, radio on the chest and
 // a slim coiled cable. These give the photographed uniform more depth.
 curve(rider,[[-.16,1.19,.205],[-.19,1.38,.108],[-.145,1.56,.058],[-.119,1.56,.207],[-.15,1.38,.38]],.019,black);
 box(rider,black,-.159,1.36,.39,.064,.135,.041);
 rod(rider,[-.16,1.425,.40],[-.17,1.52,.40],.006,black);
 // Maintain exact grip positions with articulated arms. Hands curl around
 // the bar instead of hovering or separating from the forearms.
 const arms=[];
 for(const s of [-1,1]){
  const set=limb(rider,[[s*.218,1.51,.166],[s*.33,1.421,.065],[s*.40,1.34,-.177],[s*.385,1.285,-.48]],[[0,.088,.093],[.20,.080,.083],[.30,.071,.074],[.44,.060,.061],[.60,.065,.056],[.83,.048,.044],[1,.038,.034]],[shirt,skin],.28);
  const hand=new T.Group();rider.add(hand);ell(hand,skin,0,.014,.012,.052,.033,.049);
  for(let i=0;i<4;i++)ell(hand,skin,(-.032+i*.021),-.015,-.011,.013,.028,.028);
  ell(hand,skin,s*.046,.004,.021,.018,.017,.036);
  if(s===-1){const watch=ell(hand,black,-.052,.016,.049,.023,.041,.034);box(hand,metalLike(),-.053,.039,.053,.032,.013,.029)}
  arms.push({s,set,hand});
 }
 function metalLike(){return standard(0x31383c,.34,.6)}
 let previousSteer=NaN;
 function pose(steer=0){
  if(Number.isFinite(previousSteer)&&Math.abs(steer-previousSteer)<.002)return;previousSteer=steer;
  const ss=Math.sin(-steer),cc=Math.cos(-steer);
  for(const a of arms){const grip=[a.s*.385*cc,1.285,-.48-a.s*.385*ss];a.set([[a.s*.218,1.51,.166],[a.s*.33,1.421,.065],[a.s*.40+.025*steer,1.34,-.177],grip]);a.hand.position.set(...grip);a.hand.rotation.y=-steer}
 }
 // Static single-material meshes can be merged, but the articulated
 // two-material arms and their hand groups stay separate.
 batchStaticMeshes(T,rider);pose();return {root:rider,pose};
}
