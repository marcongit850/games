import {batchStaticMeshes} from './vehicle-batching.js';
// Original procedural beach-patrol pickup, built for Walton Beaches Gone Wild.
// All body panels, wheels, glazing, markings and suspension geometry are generated in code.
export function createSheriffTruck(T,kind='sheriff'){
  const isCode=kind==='code';
  const root=new T.Group();root.name=isCode?'Walton Code Compliance pickup':'Walton sheriff patrol pickup';
  const body=new T.Group();root.add(body);
  const mats={
    paint:new T.MeshPhysicalMaterial({color:0xd4d8db,metalness:.10,roughness:.34,clearcoat:.45,clearcoatRoughness:.22}),
    black:new T.MeshStandardMaterial({color:0x151a1c,metalness:.20,roughness:.61}),
    rubber:new T.MeshStandardMaterial({color:0x18191a,roughness:.94}),
    tread:new T.MeshStandardMaterial({color:0x242525,roughness:.91}),
    alloy:new T.MeshStandardMaterial({color:0x969da1,metalness:.88,roughness:.29}),
    polished:new T.MeshStandardMaterial({color:0xc1c6c9,metalness:.95,roughness:.22}),
    darkMetal:new T.MeshStandardMaterial({color:0x333b3e,metalness:.75,roughness:.36}),
    glass:new T.MeshPhysicalMaterial({color:0x182a35,metalness:.22,roughness:.17,clearcoat:.65,clearcoatRoughness:.08,side:T.DoubleSide}),
    seal:new T.MeshStandardMaterial({color:0x151c20,roughness:.63}),
    bed:new T.MeshStandardMaterial({color:0x222728,roughness:.91}),
    red:new T.MeshPhysicalMaterial({color:0xaf101b,metalness:.2,roughness:.19,clearcoat:.8}),
    clear:new T.MeshPhysicalMaterial({color:0xd5ebf5,metalness:.57,roughness:.16,clearcoat:1}),
    amber:new T.MeshPhysicalMaterial({color:0xd89126,roughness:.18,clearcoat:1}),
    blue:new T.MeshPhysicalMaterial({color:0x1d4cac,roughness:.18,clearcoat:.9}),
    green:new T.MeshPhysicalMaterial({color:0x164e31,roughness:.34,clearcoat:.7}),
    gold:new T.MeshStandardMaterial({color:0xcaa044,metalness:.45,roughness:.33}),
    silver:new T.MeshStandardMaterial({color:0x525d67,roughness:.3,metalness:.83})
  };
  const pi=Math.PI;
  // Reference photographs already present in the game's own asset library.
  // Each photo is used as a surface texture on separate 3D components,
  // never as a billboard. The original panel shading/trim is preserved.
  // Redraw the key words inside their source livery, at twice the
  // original texture resolution. Preserve the photo's badge, stripe,
  // panel lines, light and reflections while making the lettering legible.
  function referencePhoto(name,w,h,mirrorLettering=false){
    const scale=2,canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.scale(scale,scale);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.fillStyle='#d0d4d5';c.fillRect(0,0,w,h);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    function lettering(rect,words,style,fill,mirror=false){
      const [x,y,rw,rh]=rect;
      // Recover the paint color immediately above and below the original
      // lettering. Smooth interpolation retains the underlying panel tone.
      const sx=Math.round(x*scale),sy=Math.round(y*scale),sw=Math.round(rw*scale),sh=Math.round(rh*scale);
      if(sw<2||sh<2)return;
      const sampleY1=Math.max(0,sy-6),sampleY2=Math.min(canvas.height-1,sy+sh+5);
      const top=c.getImageData(sx,sampleY1,sw,1).data,bot=c.getImageData(sx,sampleY2,sw,1).data;
      const old=c.getImageData(sx,sy,sw,sh),fresh=c.createImageData(sw,sh),fallback=[199,203,205];
      function neutral(row,q){let r=0,g=0,b=0,count=0;for(let d=-8;d<=8;d++){const k=Math.max(0,Math.min(sw-1,q+d))*4,R=row[k],G=row[k+1],B=row[k+2];if((R+G+B)/3>112&&Math.max(R,G,B)-Math.min(R,G,B)<55){r+=R;g+=G;b+=B;count++}}return count?[r/count,g/count,b/count]:fallback}
      // Cache one estimate per column, then blend over a two-pixel margin.
      const a=[],b=[];for(let i=0;i<sw;i++){a.push(neutral(top,i));b.push(neutral(bot,i))}
      for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){
        const q=(j*sw+i)*4,t=j/(sh-1),edge=Math.min(1,i/2,(sw-1-i)/2,j/2,(sh-1-j)/2);
        for(let k=0;k<3;k++)fresh.data[q+k]=old.data[q+k]+(a[i][k]*(1-t)+b[i][k]*t-old.data[q+k])*edge;
        fresh.data[q+3]=255;
      }
      c.save();c.setTransform(1,0,0,1,0,0);c.putImageData(fresh,sx,sy);c.restore();
      c.save();c.translate(x+rw/2,y+rh/2);if(mirror)c.scale(-1,1);
      c.textAlign='center';c.textBaseline='middle';c.font=style;c.fillStyle=fill;
      c.fillText(words,0,0,rw-3);c.restore();
    }
    if(typeof Image!=='undefined'){
      const pic=new Image();
      pic.onload=()=>{
        c.fillStyle='#d0d4d5';c.fillRect(0,0,w,h);c.drawImage(pic,0,0,w,h);
        const green='#114529',navy='#102443';
        if(name==='side-sheriff'){
          lettering([214,137,193,36],'SHERIFF','italic bold 36px Liberation Sans, Arial, Helvetica, sans-serif',green,mirrorLettering);
          lettering([250,182,140,19],'WALTON COUNTY','italic bold 15px Liberation Sans, Arial, Helvetica, sans-serif',green,mirrorLettering);
        }else if(name==='side-code'){
          lettering([242,138,234,29],'CODE COMPLIANCE','bold 27px Liberation Sans, Arial, Helvetica, sans-serif',navy,mirrorLettering);
          lettering([291,176,147,20],'WALTON COUNTY','bold 15px Liberation Sans, Arial, Helvetica, sans-serif',navy,mirrorLettering);
        }else if(name==='pickup'){
          lettering([283,532,455,73],'SHERIFF','italic bold 84px Liberation Sans, Arial, Helvetica, sans-serif',green);
          lettering([303,607,355,34],'WALTON COUNTY','bold 31px Liberation Sans, Arial, Helvetica, sans-serif',green);
        }else if(name==='code'){
          lettering([162,550,575,78],'CODE COMPLIANCE','bold 72px Liberation Sans, Arial, Helvetica, sans-serif',navy);
          lettering([275,629,350,33],'WALTON COUNTY','bold 32px Liberation Sans, Arial, Helvetica, sans-serif',navy);
        }else if(name==='front-code'){
          lettering([226,249,184,22],'CODE','bold 20px Liberation Sans, Arial, Helvetica, sans-serif',navy);
          lettering([226,273,184,22],'COMPLIANCE','bold 20px Liberation Sans, Arial, Helvetica, sans-serif',navy);
        }
        if(mirrorLettering){const [x,y,pw,ph]=[52,109,45,17];c.save();c.translate(x+pw,y);c.scale(-1,1);c.drawImage(pic,x,y,pw,ph,0,0,pw,ph);c.restore()}
        map.needsUpdate=true;
      };
      pic.src=new URL('./assets/',document.baseURI).href+name+'.webp';
    }
    return {map,w,h};
  }
  // Absolute paths ensure the same materials work on /demo and the game root.
  const sidePhoto=referencePhoto(isCode?'side-code':'side-sheriff',640,290);
  const otherSidePhoto=referencePhoto(isCode?'side-code':'side-sheriff',640,290,true);
  const frontPhoto=referencePhoto(isCode?'front-code':'front-sheriff',626,640);
  const tailPhoto=referencePhoto(isCode?'code':'pickup',889,960);

  function photographic(ref,roughness=.38,gloss=.25){
    const mat=new T.MeshStandardMaterial({map:ref.map,color:0xf6f6f6,roughness,metalness:.06,envMapIntensity:gloss,
      emissive:0xffffff,emissiveMap:ref.map,emissiveIntensity:.18,side:T.DoubleSide});
    return mat;
  }
  const sideMats=[photographic(otherSidePhoto),photographic(sidePhoto)];
  const rearMat=photographic(tailPhoto,.43),frontMat=photographic(frontPhoto,.40),sideGlassMat=[photographic(otherSidePhoto,.25,.18),photographic(sidePhoto,.25,.18)];
  const frontGlassMat=photographic(frontPhoto,.23,.20),rearGlassMat=photographic(tailPhoto,.23,.20);
  const wheelMat=photographic(sidePhoto,.79,.06);wheelMat.emissiveIntensity=.09;
  const bedPhotoMat=photographic(tailPhoto,.81,.05);
  function interpolate(anchors,x){
    for(let i=1;i<anchors.length;i++){const a=anchors[i-1],b=anchors[i];if(x<=b[0])return T.MathUtils.lerp(a[1],b[1],T.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1))}
    return anchors.at(-1)[1];
  }
  // A bidirectionally curved patch. Vertices (metres) are paired with image
  // coordinates in the corresponding photograph, then subdivided for a real UV surface.
  function photoPatch(g,ref,mat,corners,uvs,detail=5){
    const v=[],uv=[],idx=[];
    for(let j=0;j<=detail;j++)for(let i=0;i<=detail;i++){
      const u=i/detail,t=j/detail,weights=[(1-u)*(1-t),u*(1-t),u*t,(1-u)*t];
      const a=[0,0,0],b=[0,0];
      for(let k=0;k<4;k++){for(let d=0;d<3;d++)a[d]+=weights[k]*corners[k][d];b[0]+=weights[k]*uvs[k][0];b[1]+=weights[k]*uvs[k][1]}
      v.push(...a);uv.push(b[0]/ref.w,1-b[1]/ref.h);
      if(i<detail&&j<detail){const q=j*(detail+1)+i;idx.push(q,q+1,q+detail+1,q+1,q+detail+2,q+detail+1)}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const m=mesh(g,geo,mat);m.castShadow=false;m.receiveShadow=true;return m;
  }
  function face(g,ref,mat,x,y,z,w,h,rect,flip=false){
    const [a,b,c,d]=rect;
    const corners=[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]];
    const uv=flip?[[c,d],[a,d],[a,b],[c,b]]:[[a,d],[c,d],[c,b],[a,b]];
    return photoPatch(g,ref,mat,corners,uv,4);
  }

  function mesh(g,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
  }
  function roundBox(g,m,x,y,z,w,h,l,b=.035){
    b=Math.min(b,w*.25,h*.25,l*.25);if(!(b>0))return mesh(g,new T.BoxGeometry(w,h,l),m,x,y,z);
    const a=w/2-b,c=h/2-b,s=new T.Shape();
    s.moveTo(-a,-c-b);s.lineTo(a,-c-b);s.quadraticCurveTo(a+b,-c-b,a+b,-c);
    s.lineTo(a+b,c);s.quadraticCurveTo(a+b,c+b,a,c+b);s.lineTo(-a,c+b);
    s.quadraticCurveTo(-a-b,c+b,-a-b,c);s.lineTo(-a-b,-c);s.quadraticCurveTo(-a-b,-c-b,-a,-c-b);
    const geo=new T.ExtrudeGeometry(s,{depth:Math.max(.01,l-2*b),bevelEnabled:true,bevelSize:b*.48,bevelThickness:b,bevelSegments:3,steps:1,curveSegments:6});
    geo.translate(0,0,-(l-2*b)/2);geo.computeVertexNormals();
    return mesh(g,geo,m,x,y,z);
  }
  function pointPanel(points,mat,g=body){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    const indices=[];for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
    geo.setIndex(indices);geo.computeVertexNormals();return mesh(g,geo,mat);
  }
  function tube(points,r,mat,g=body){
    return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(12,points.length*5),r,10,false),mat);
  }
  function rod(a,b,r,mat,g=body,segments=14){
    const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va),m=mesh(g,new T.CylinderGeometry(r,r,d.length(),segments),mat);
    m.position.copy(va.add(vb).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
  }
  // Smooth longitudinal loft. Cross sections specify their overall width,
  // top/bottom height and the shoulders, making the bonnet and roof curved.
  function loft(sections,mat){
    const v=[],idx=[],n=12;
    for(const [z,w,lo,hi] of sections){
      const q=[[-w*.82,lo],[-w*.97,lo+(hi-lo)*.16],[-w,lo+(hi-lo)*.49],[-w*.94,hi-.035],[-w*.74,hi-.012],[-w*.36,hi],[w*.36,hi],[w*.74,hi-.012],[w*.94,hi-.035],[w,lo+(hi-lo)*.49],[w*.97,lo+(hi-lo)*.16],[w*.82,lo]];
      for(const [x,y] of q)v.push(x,y,z);
    }
    for(let j=0;j<sections.length-1;j++)for(let i=0;i<n;i++){
      const k=j*n+i,l=j*n+(i+1)%n;idx.push(k,k+n,l,l,k+n,l+n);
    }
    for(let j=1;j<n-1;j++){idx.push(0,j,j+1);const k=(sections.length-1)*n;idx.push(k,k+j+1,k+j)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    return mesh(body,g,mat);
  }
  // Ladder frame and drivetrain sit in the gap under the body rather
  // than a single solid box across the wheels.
  for(const x of [-.53,.53])roundBox(body,mats.darkMetal,x,.52,.05,.14,.25,4.72,.025);
  for(const z of [-1.68,-.1,1.75])roundBox(body,mats.darkMetal,0,.49,z,1.3,.17,.18,.02);
  roundBox(body,mats.black,0,.65,-.60,1.45,.32,3.0,.06);
  roundBox(body,mats.darkMetal,0,.57,1.72,.54,.25,.37,.025);
  rod([0,.57,-1.48],[0,.57,1.72],.062,mats.silver);
  // A shaped side shell includes actual openings for the four wheels.
  const sideShape=new T.Shape();
  sideShape.moveTo(-2.76,1.25);sideShape.lineTo(-2.55,1.40);sideShape.lineTo(-2.17,1.44);sideShape.lineTo(-.88,1.48);
  sideShape.lineTo(1.18,1.42);sideShape.lineTo(2.59,1.39);sideShape.lineTo(2.77,1.29);sideShape.lineTo(2.77,.69);
  const archR=.565,archY=.49,axles=[-1.76,1.79],aa=Math.asin((.69-archY)/archR);
  function arch(z){
    for(let k=0;k<=20;k++){const a=aa+(pi-2*aa)*k/20;sideShape.lineTo(z+archR*Math.cos(a),archY+archR*Math.sin(a));}
  }
  arch(1.79);sideShape.lineTo(-1.76+archR*Math.cos(aa),.69);arch(-1.76);sideShape.lineTo(-2.76,.69);sideShape.closePath();
  function sideSkin(side){
    const shape=new T.ShapeGeometry(sideShape,32),positions=shape.attributes.position,index=shape.index;
    const pos=[],uv=[];
    const sideX=z=>interpolate(isCode?[[-2.77,622],[-2.55,607],[-2.17,572],[-1.76,535],[-1.03,467],[-.10,357],[.08,334],[.9,235],[1.18,198],[1.79,137],[2.59,29],[2.77,11]]:[[-2.77,609],[-2.55,590],[-2.17,559],[-1.76,524],[-1.03,452],[-.10,351],[.08,327],[.9,232],[1.18,194],[1.79,132],[2.59,26],[2.77,10]],z);
    const sideTop=z=>interpolate([[-2.77,1.25],[-2.55,1.40],[-2.17,1.44],[-.88,1.48],[1.18,1.42],[2.59,1.39],[2.77,1.29]],z);
    const photoTop=z=>interpolate([[-2.77,140],[-2.55,112],[-2.17,106],[-.88,114],[.86,115],[1.18,96],[2.59,98],[2.77,111]],z);
    function vertex(z,y){
      const top=sideTop(z),frac=T.MathUtils.clamp((y-1.055)/(top-1.055),0,1);
      const py=y<=1.055?T.MathUtils.lerp(218,153,T.MathUtils.clamp((y-.69)/.365,0,1)):T.MathUtils.lerp(153,photoTop(z),frac);
      // Gently crowned surfaces are narrower at the rocker and upper beltline.
      const smooth=.016*Math.sin(Math.PI*T.MathUtils.clamp((y-.69)/.79,0,1));
      const x=side*(1.044+smooth);
      pos.push(x,y,z);uv.push(sideX(z)/640,1-py/290);
    }
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    function triangle(a,b,c,d=0){
      const longest=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(a[0]-c[0],a[1]-c[1]),Math.hypot(b[0]-c[0],b[1]-c[1]));
      if(longest>.21&&d<7){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);triangle(a,ab,ca,d+1);triangle(ab,b,bc,d+1);triangle(ca,bc,c,d+1);triangle(ab,bc,ca,d+1)}
      else {vertex(...a);vertex(...b);vertex(...c)}
    }
    const get=i=>[positions.getX(i),positions.getY(i)];
    for(let i=0;i<index.count;i+=3)triangle(get(index.getX(i)),get(index.getX(i+1)),get(index.getX(i+2)));
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    const m=mesh(body,geo,sideMats[side===1?1:0]);m.castShadow=false;
    shape.dispose();
  }
  for(const side of [-1,1]){
    const geo=new T.ExtrudeGeometry(sideShape,{depth:.085,bevelEnabled:true,bevelSegments:3,bevelThickness:.014,bevelSize:.019,curveSegments:14});
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++){const z=a.getX(i),y=a.getY(i),d=a.getZ(i);a.setXYZ(i,side*(.94+d),y,z);}
    if(side===1)geo.applyMatrix4(new T.Matrix4().makeScale(1,1,1));
    geo.computeVertexNormals();
    const panelMat=mats.paint.clone();panelMat.side=T.DoubleSide;
    mesh(body,geo,panelMat);sideSkin(side);
    for(const z of axles){
      const pts=[];for(let k=0;k<=24;k++){const a=aa+(pi-2*aa)*k/24;pts.push([side*1.075,archY+(archR+.014)*Math.sin(a),z+(archR+.036)*Math.cos(a)])}
      tube(pts,.016,mats.darkMetal);
    }
    roundBox(body,mats.black,side*1.01,.64,-.16,.16,.09,2.18,.035);
    // Subtle recessed door seams and working-looking handles.
    // Door seams and handles use the original reference photograph.
    // Separate running boards and step texture.
    roundBox(body,mats.black,side*1.095,.48,-.05,.25,.09,2.06,.027);
    for(let i=0;i<9;i++)roundBox(body,mats.darkMetal,side*1.103,.53,-.87+i*.21,.17,.017,.047,.01);
  }
  // Bonnet/fenders and central cabin floor: a rounded contour instead
  // of the angular blocks used in the original placeholder.
  const hood=loft([[-2.78,.88,1.13,1.25],[-2.62,.96,1.14,1.38],[-2.28,.99,1.17,1.43],[-1.30,.99,1.19,1.51],[-.93,.98,1.20,1.47]],mats.paint);
  const hoodRows=[[-2.78,.88,1.25],[-2.62,.96,1.38],[-2.28,.99,1.43],[-1.30,.99,1.51],[-.93,.98,1.47]];
  for(let j=0;j<hoodRows.length-1;j++){
    const [z1,w1,h1]=hoodRows[j],[z2,w2,h2]=hoodRows[j+1];
    const t1=(z1+2.78)/1.85,t2=(z2+2.78)/1.85;
    const y1=T.MathUtils.lerp(319,211,t1),y2=T.MathUtils.lerp(319,211,t2);
    const xl1=T.MathUtils.lerp(70,85,t1),xl2=T.MathUtils.lerp(70,85,t2);
    const xr1=T.MathUtils.lerp(563,545,t1),xr2=T.MathUtils.lerp(563,545,t2);
    const xs=[-.94,-.74,-.36,.36,.74,.94],dy=[-.035,-.012,0,0,-.012,-.035];
    for(let i=0;i<xs.length-1;i++){
      const k=i+1,x=xs[i],xx=xs[k];
      photoPatch(body,frontPhoto,frontMat,[[w1*x,h1+dy[i]+.009,z1],[w1*xx,h1+dy[k]+.009,z1],[w2*xx,h2+dy[k]+.009,z2],[w2*x,h2+dy[i]+.009,z2]],
       [[T.MathUtils.lerp(xr1,xl1,(x+.94)/1.88),y1],[T.MathUtils.lerp(xr1,xl1,(xx+.94)/1.88),y1],[T.MathUtils.lerp(xr2,xl2,(xx+.94)/1.88),y2],[T.MathUtils.lerp(xr2,xl2,(x+.94)/1.88),y2]],2);
    }
  }
  roundBox(body,mats.paint,0,1.20,.05,1.92,.36,2.13,.09);
  // Narrow raised feature lines on the hood.
  for(const s of [-1,1])tube([[s*.58,1.408,-2.54],[s*.62,1.462,-2.02],[s*.64,1.508,-1.34]],.011,mats.paint);
  // Four-door cabin: glazed surfaces are individually shaped, with
  // substantial pillars and a white gently crowned roof.
  for(const s of [-1,1]){
    const a=[s*.985,1.455,-1.015],b=[s*.857,2.055,-.51],c=[s*.849,2.065,.93],d=[s*.983,1.45,1.13];
    // Photographic trim and reflections on the true sloped side glass.
    const photo=s===1?sidePhoto:otherSidePhoto,mat=sideGlassMat[s===1?1:0];
    photoPatch(body,photo,mat,[d,a,b,c],isCode?[[202,115],[479,117],[407,34],[224,31]]:[[199,117],[471,117],[395,34],[221,31]],8);
    tube([a,b,c,d],.018,mats.paint);
    tube([[s*.98,1.455,-1.01],[s*.988,1.455,.02],[s*.983,1.455,1.14]],.014,mats.seal);

    // Door mirror arms, housings and reflective backs.
    rod([s*.95,1.58,-.84],[s*1.14,1.61,-.84],.047,mats.black);
    roundBox(body,mats.black,s*1.20,1.64,-.86,.24,.18,.31,.047);
    roundBox(body,mats.paint,s*1.20,1.71,-.89,.24,.066,.29,.025);
    roundBox(body,mats.polished,s*1.20,1.642,-.704,.194,.118,.013,.013);
  }
  photoPatch(body,frontPhoto,frontGlassMat,[[.98,1.472,-1.034],[-.98,1.472,-1.034],[-.857,2.055,-.516],[.857,2.055,-.516]],[[96,213],[531,213],[480,82],[152,82]],10);
  photoPatch(body,tailPhoto,rearGlassMat,[[-.982,1.464,1.141],[.982,1.464,1.141],[.85,2.055,.936],[-.85,2.055,.936]],isCode?[[142,306],[755,306],[694,145],[199,145]]:[[142,278],[748,278],[675,124],[213,124]],10);
  tube([[-.98,1.472,-1.034],[0,1.465,-1.06],[.98,1.472,-1.034]],.018,mats.seal);
  for(const s of [-1,1]){
    rod([s*.12,1.50,-1.04],[s*.77,1.60,-.947],.014,mats.black);
    rod([s*.36,1.535,-1.01],[s*.8,1.61,-.944],.012,mats.black);
  }
  loft([[-.62,.78,2.008,2.07],[-.45,.88,2.018,2.112],[.30,.90,2.025,2.132],[.83,.88,2.012,2.105],[1.02,.77,2.002,2.050]],mats.paint);
  roundBox(body,mats.red,0,1.945,1.02,.47,.055,.034,.012);
  // The cargo bed is genuinely hollow with rails, liner grooves and tailgate.
  roundBox(body,mats.bed,0,.89,1.94,1.70,.12,1.67,.031);
  for(let i=0;i<14;i++)roundBox(body,mats.black,-.74+i*.112,.966,1.94,.038,.025,1.54,.005);
  roundBox(body,mats.bed,0,1.15,1.20,1.78,.48,.11,.027);
  face(body,tailPhoto,bedPhotoMat,0,1.165,1.269,1.65,.42,(isCode?[167,318,726,421]:[205,315,683,401]));
  for(const s of [-1,1]){
    roundBox(body,mats.bed,s*.86,1.16,1.95,.10,.48,1.50,.018);
    roundBox(body,mats.black,s*.94,1.455,1.96,.19,.066,1.56,.022);
    roundBox(body,mats.bed,s*.77,1.025,1.79,.23,.22,.83,.06);
  }
  roundBox(body,mats.paint,0,1.20,2.70,2.0,.48,.15,.055);
  roundBox(body,mats.black,0,1.455,2.69,1.96,.072,.17,.022);
  face(body,tailPhoto,rearMat,0,1.195,2.804,1.75,.484,(isCode?[74,446,816,736]:[72,433,815,680]));
  // The reference texture includes the recessed handle.
  // Grille, bumper, headlamps, tail lamps and grille protection.
  roundBox(body,mats.black,0,1.03,-2.77,1.37,.41,.14,.065);
  roundBox(body,mats.darkMetal,0,1.04,-2.853,1.20,.33,.035,.024);
  for(let j=0;j<5;j++)roundBox(body,mats.polished,0,.897+j*.068,-2.883,1.16,.025,.025,.008);
  for(let j=0;j<14;j++)roundBox(body,mats.black,-.52+j*.08,1.04,-2.899,.019,.28,.012,.004);
  roundBox(body,mats.paint,0,.70,-2.78,2.06,.25,.24,.07);
  roundBox(body,mats.darkMetal,0,.63,-2.90,1.95,.105,.16,.033);
  roundBox(body,mats.black,0,.765,-2.928,1.09,.12,.042,.017);
  face(body,frontPhoto,frontMat,0,1.048,-2.913,1.22,.32,(isCode?[133,325,498,447]:[205,331,430,443]),true);
  photoPatch(body,frontPhoto,frontMat,[[1.00,.65,-2.90],[.59,.65,-2.925],[.59,.86,-2.925],[1.00,.86,-2.90]],[[54,536],[159,536],[159,444],[66,444]],5);
  photoPatch(body,frontPhoto,frontMat,[[-.59,.65,-2.925],[-1.0,.65,-2.90],[-1.0,.86,-2.90],[-.59,.86,-2.925]],[[467,536],[569,536],[560,444],[467,444]],5);
  for(const s of [-1,1]){
    roundBox(body,mats.black,s*.832,1.16,-2.737,.36,.36,.105,.06);
    roundBox(body,mats.clear,s*.832,1.19,-2.80,.29,.29,.092,.033);
    face(body,frontPhoto,frontMat,s*.832,1.165,-2.86,.292,.327,s===1?[67,322,118,428]:[520,324,567,429],true);
    roundBox(body,mats.red,s*.925,1.16,2.76,.23,.43,.11,.035);
    face(body,tailPhoto,rearMat,s*.932,1.16,2.841,.211,.415,isCode?(s===1?[818,500,873,697]:[15,501,71,697]):(s===1?[823,469,874,648]:[14,470,64,648]));
  }
  roundBox(body,mats.darkMetal,0,.70,2.77,2.06,.24,.31,.066);
  face(body,tailPhoto,rearMat,0,.703,2.941,1.98,.228,(isCode?[27,751,861,867]:[35,702,856,797]));
  roundBox(body,mats.black,0,.82,2.81,1.98,.06,.23,.025);
  // Receiver hitch and tow hardware.
  roundBox(body,mats.darkMetal,0,.53,2.824,.26,.14,.32,.018);
  roundBox(body,mats.black,0,.53,3.00,.128,.096,.019,.012);
  if(!isCode){
  // Push bar bends around the front rather than a single black plane.
  for(const s of [-1,1]){
    tube([[s*.55,.61,-2.95],[s*.55,.83,-3.02],[s*.55,1.21,-3.00],[s*.55,1.45,-2.91]],.057,mats.black);
    tube([[s*.55,.76,-2.99],[s*.92,.78,-2.93],[s*1.01,.94,-2.79],[s*.95,1.17,-2.77]],.035,mats.black);
  }
  rod([-.55,1.42,-2.91],[.55,1.42,-2.91],.048,mats.black);
  rod([-.56,.86,-3.01],[.56,.86,-3.01],.049,mats.black);
  roundBox(body,mats.black,0,.78,-3.035,.42,.11,.06,.015);
  }
  // Light bar and antenna.
  roundBox(body,mats.black,0,2.165,.05,1.43,.085,.27,.025);
  for(const s of [-1,1]){
    roundBox(body,isCode?mats.amber:(s===-1?mats.red:mats.blue),s*.47,2.237,.05,.42,.102,.26,.031);
    for(let j=0;j<4;j++)roundBox(body,mats.clear,s*(.30+j*.102),2.237,-.093,.036,.062,.014,.005);
  }
  roundBox(body,isCode?mats.amber:mats.clear,0,2.237,.05,.40,.10,.26,.025);
  rod([.59,2.095,.72],[.62,2.46,.79],.012,mats.black);
  // Roof light bar lenses have textured LED detail mounted on the
  // original solid bar, seen correctly from the front and rear.
  face(body,frontPhoto,frontMat,0,2.237,-.098,1.37,.085,(isCode?[176,19,452,48]:[176,14,452,36]),true);
  face(body,tailPhoto,rearMat,0,2.237,.196,1.37,.085,(isCode?[256,5,638,36]:[240,23,650,42]));
  // Each wheel has its own steer pivot, rolling axis, tire tread, hub and
  // suspension. The tread geometry is instanced to stay inexpensive.
  const tires=[];
  const tireProfile=[
    [.258,-.153],[.302,-.18],[.391,-.177],[.437,-.134],[.461,-.079],[.464,.079],
    [.437,.134],[.391,.177],[.302,.18],[.258,.154],[.258,-.153]
  ];
  const tireGeo=new T.LatheGeometry(tireProfile.map(([r,y])=>new T.Vector2(r,y)),56).rotateZ(pi/2);
  const treadGeo=new T.BoxGeometry(.114,.022,.073);
  const axleGeo=new T.CylinderGeometry(.22,.22,.045,32).rotateZ(pi/2);
  const wheelBox=new T.BoxGeometry(.035,.16,.029);
  for(const [front,z] of [[true,axles[0]],[false,axles[1]]])for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.975,.466,z);root.add(arm);
    const pivot=new T.Group();arm.add(pivot);
    const spin=new T.Group();pivot.add(spin);
    mesh(spin,tireGeo,mats.rubber);
    const tread=new T.InstancedMesh(treadGeo,mats.tread,48*3);
    const d=new T.Object3D();let k=0;
    for(let i=0;i<48;i++)for(let l=-1;l<=1;l++){
      const a=(i+(l===0?.5:0))*pi/24;
      d.position.set(l*.099,.463*Math.cos(a),.463*Math.sin(a));d.rotation.set(a,0,l*.19);d.updateMatrix();tread.setMatrixAt(k++,d.matrix);
    }
    tread.castShadow=true;tread.receiveShadow=true;spin.add(tread);
    mesh(spin,new T.CylinderGeometry(.245,.245,.052,48).rotateZ(pi/2),mats.darkMetal,side*.139,0,0);
    mesh(spin,new T.TorusGeometry(.246,.021,8,48).rotateY(pi/2),mats.alloy,side*.172,0,0);
    mesh(spin,axleGeo,mats.black,side*.176,0,0);
    for(let j=0;j<6;j++){
      const a=j*pi/3;
      for(const off of [-.10,.10]){
        const q=mesh(spin,wheelBox,mats.alloy,side*.181,.146*Math.cos(a+off),.146*Math.sin(a+off));
        q.rotation.x=a+off;
      }
      mesh(spin,new T.CylinderGeometry(.014,.014,.024,10).rotateZ(pi/2),mats.polished,side*.214,.056*Math.cos(a),.056*Math.sin(a));
    }
    mesh(spin,new T.CylinderGeometry(.083,.083,.035,28).rotateZ(pi/2),mats.alloy,side*.206,0,0);
    // The image of the original tire and alloy rim is fitted to a
    // convex, radial wheel skin. It rotates with each independent 3D wheel.
    const wheelPositions=[],wheelUV=[],wheelIndices=[],segments=72;
    const rings=[[0,.233],[.085,.235],[.22,.221],[.285,.187],[.38,.189],[.432,.148],[.453,.113]];
    const cx=isCode?(front?535:137):(front?524:132),cy=229,pr=51;
    for(let j=0;j<rings.length;j++)for(let i=0;i<=segments;i++){
      const [rr,xx]=rings[j],a=i*2*pi/segments,yy=rr*Math.cos(a),zz=rr*Math.sin(a);
      wheelPositions.push(side*xx,yy,zz);
      wheelUV.push((cx-zz/.453*pr)/sidePhoto.w,1-(cy-yy/.453*pr)/sidePhoto.h);
      if(i<segments&&j<rings.length-1){const q=j*(segments+1)+i;wheelIndices.push(q,q+1,q+segments+1,q+1,q+segments+2,q+segments+1)}
    }
    const wheelGeo=new T.BufferGeometry();wheelGeo.setAttribute('position',new T.Float32BufferAttribute(wheelPositions,3));wheelGeo.setAttribute('uv',new T.Float32BufferAttribute(wheelUV,2));wheelGeo.setIndex(wheelIndices);wheelGeo.computeVertexNormals();
    const wheelSkin=mesh(spin,wheelGeo,wheelMat);wheelSkin.castShadow=false;
    // Visible spring and shock mounted behind the tire.
    const springPts=[];for(let j=0;j<=90;j++){const a=j/90*pi*12;springPts.push([side*.66+.086*Math.cos(a),.54+j/90*.38,z+.086*Math.sin(a)])}
    tube(springPts,.017,mats.gold,body);
    rod([side*.66,.44,z],[side*.66,.93,z],.027,mats.darkMetal,body);
    batchStaticMeshes(T,spin);
    tires.push({arm,pivot,spin,front,side,z});
  }
  // Apply chassis springs and individual wheel contacts; model remains
  // fully dimensional at every viewing angle.
  function pose({heave=0,pitch=0,roll=0,depths=[0,0,0,0],wheelPhase=0,steer=0}={}){
    body.position.y=heave;body.rotation.set(pitch,0,roll,'YXZ');
    for(let i=0;i<tires.length;i++){
      const t=tires[i];t.arm.position.y=.466-(depths[i]??0)*.98;
      t.pivot.rotation.y=t.front?-steer:0;t.spin.rotation.x=-wheelPhase;
    }
  }
  batchStaticMeshes(T,body);
  return {root,body,tires,pose,materials:mats};
}
