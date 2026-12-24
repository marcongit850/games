// Small in-world signs at the dry-sand/dune boundary and the rental-chair area.
export function addBeachSigns(T, scene){
  const group=new T.Group();
  group.name='Dune-side beach signs';
  const styles=[
    {top:'PRIVATE',bottom:'BEACH',header:'#f8f4e9',paper:'#f8f4e9',band:'#0d4056',ink:'#0d4056'},
    {top:'NO',bottom:'TRESPASSING',header:'#fff9ef',paper:'#fff9ef',band:'#a92b26',ink:'#9a221e'},
    {top:'PRIVATE',bottom:'BEACH',header:'#fff7e6',paper:'#fff7e6',band:'#8d3529',ink:'#4b372c'},
  ];
  function faceTexture(style){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=420;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=style.paper;ctx.fillRect(0,0,768,420);
    ctx.fillStyle=style.band;ctx.fillRect(14,14,740,392);
    ctx.fillStyle=style.paper;ctx.fillRect(28,28,712,364);
    ctx.fillStyle=style.band;ctx.fillRect(28,28,712,147);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=style.header;ctx.font='900 133px Arial, sans-serif';
    ctx.fillText(style.top,384,107,650);
    ctx.fillStyle=style.ink;ctx.font='900 116px Arial, sans-serif';
    ctx.fillText(style.bottom,384,278,650);
    // Small worn edges and visible metal fasteners, like a printed beach sign.
    for(let i=0;i<170;i++){
      const x=(i*181.7)%768,y=(i*97.1)%420;
      ctx.fillStyle=i%3?'rgba(110,100,80,0.035)':'rgba(255,255,255,0.14)';
      ctx.fillRect(x,y,2+(i%5),1+(i%3));
    }
    for(const x of [50,718])for(const y of [50,370]){
      ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle='#9b9a91';ctx.fill();
      ctx.beginPath();ctx.arc(x-1.5,y-1.5,2.2,0,Math.PI*2);ctx.fillStyle='#d9d7ce';ctx.fill();
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;return tex;
  }
  const faces=styles.map(style=>new T.MeshBasicMaterial({map:faceTexture(style),toneMapped:false}));
  const postMat=new T.MeshStandardMaterial({color:0x9e8c6f,roughness:1});
  const backMat=new T.MeshStandardMaterial({color:0xb0ada3,roughness:.85});
  const locations=[
    [29.96,-24,0, .33,1.23,1.65],
    [30.17,-51,1,-.45,1.36,1.72],
    [29.84,-83,2, .25,1.19,1.58],
    [30.35,-111,1,-.28,1.30,1.68],
    [29.88,-139,0, .41,1.31,1.70],
    // Face the approaching player before the reserved rental-chair row.
    [7.7,-114.4,0,Math.PI/2,1.72,1.94],
    [30.08,20,1,-.37,1.24,1.65],
    [30.31,51,2, .35,1.27,1.62],
  ];
  for(const [x,z,kind,angle,width,top] of locations){
    const sign=new T.Group();sign.position.set(x,0,z);sign.rotation.y=-Math.PI/2+angle;
    sign.name=kind===1?'NO TRESPASSING':'PRIVATE BEACH';sign.userData.collisionWidth=width;
    const height=width*420/768;
    const post=new T.Mesh(new T.BoxGeometry(.087,top-.09,.09),postMat);
    post.position.set(0,(top-.09)/2,0);sign.add(post);
    const backing=new T.Mesh(new T.BoxGeometry(width,height,.036),backMat);
    backing.position.set(0,top-height/2,.041);sign.add(backing);
    const face=new T.Mesh(new T.PlaneGeometry(width,height),faces[kind]);
    face.position.set(0,top-height/2,.061);sign.add(face);
    group.add(sign);
  }
  scene.add(group);
  return group;
}

// Dune crossovers: raised timber deck, individual stairs, posts and handrails.
// Actual 3D scenery begins beyond the dune toe, outside the driveable sand.
export function addBeachWalkovers(T,scene){
  const group=new T.Group();group.name='Wooden beach walkovers';
  const boardGeo=new T.BoxGeometry(1,1,1);
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.91});
  const wood=['#a28d74','#b39d82','#a99277','#bcab92','#94836e','#a99d88'];
  function build(z0){
    const rows=[];
    function board(x,y,z,dx,dy,dz,tilt=0,shade=0){
      rows.push({x,y,z,dx,dy,dz,tilt,c:wood[(shade+rows.length)%wood.length]});
    }
    const n=16,run=.32,rise=.16,start=29.6,deckX=start+n*run,deckY=.10+n*rise,w=1.52;
    for(let i=0;i<n;i++){
      const x=start+(i+.5)*run,y=.10+(i+1)*rise;
      board(x,y-.039,z0,run+.025,.078,w,0,i%3);
      board(x+run/2-.02,y-.105,z0,.035,.15,w-.035,0,3);
    }
    for(let x=deckX+.12;x<44.2;x+=.24)board(x,deckY-.039,z0,.245,.075,w,0,2);
    const rampLength=Math.hypot(n*run,n*rise),tilt=Math.atan2(rise,run);
    for(const side of [-1,1]){
      const z=z0+side*(w/2-.09);
      // Two long structural stringers and deck joists.
      board(start+n*run/2,.10+n*rise/2-.13,z,rampLength,.25,.11,tilt,4);
      board((deckX+44.2)/2,deckY-.18,z,44.2-deckX,.25,.115,0,4);
      for(let i=0;i<=n;i+=4){
        const x=start+i*run,y=.10+i*rise;
        board(x,y+.48,z,.105,1.03,.105,0,5);
      }
      board(start+n*run/2,.10+n*rise/2+1.0,z,rampLength+.06,.10,.13,tilt,1);
      board(start+n*run/2,.10+n*rise/2+.48,z,rampLength,.065,.075,tilt,2);
      for(let x=deckX+1.3;x<44.25;x+=1.3)board(x,deckY+.48,z,.10,1.03,.105,0,4);
      board((deckX+44.2)/2,deckY+1,z,44.2-deckX+.06,.10,.13,0,1);
      board((deckX+44.2)/2,deckY+.48,z,44.2-deckX,.065,.075,0,2);
      for(let x=deckX+.7;x<43.8;x+=3.15)board(x,deckY/2-.08,z,.14,deckY+.05,.14,0,4);
    }
    const mesh=new T.InstancedMesh(boardGeo,mat,rows.length);
    const pose=new T.Object3D();
    rows.forEach((r,i)=>{
      pose.position.set(r.x,r.y,r.z);pose.rotation.set(0,0,r.tilt);pose.scale.set(r.dx,r.dy,r.dz);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,new T.Color(r.c));
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.name='Dune crossover';group.add(mesh);
  }
  build(-39);build(-102);
  scene.add(group);
  return group;
}

// The beach entrance has a readable, physical, double-sided welcome board.
// It's on the dry sand just to the right of the opening patrol lane.
export function addWelcomeSign(T,scene){
  const group=new T.Group();group.name='Welcome to Walton County Beaches';
  group.position.set(7.9,0,-11.8);group.rotation.y=-.22;
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=560;
  const ctx=canvas.getContext('2d');
  // Painted coastal signage with a cream inset border and nautical colors.
  ctx.fillStyle='#123e50';ctx.fillRect(0,0,1200,560);
  ctx.fillStyle='#f1e7c4';ctx.fillRect(21,21,1158,518);
  ctx.fillStyle='#154e61';ctx.fillRect(33,33,1134,494);
  for(let i=0;i<110;i++){
    ctx.fillStyle=i%2?'rgba(255,255,255,0.045)':'rgba(0,0,0,0.035)';
    ctx.fillRect((i*173.3)%1145+25,(i*89.7)%490+36,14+i%17,2);
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff2cf';ctx.font='700 67px Arial, sans-serif';ctx.fillText('WELCOME TO',600,112,1050);
  ctx.fillStyle='#ffffff';ctx.font='900 109px Arial, sans-serif';ctx.fillText('WALTON COUNTY',600,236,1070);
  ctx.fillStyle='#fff2cf';ctx.font='900 131px Arial, sans-serif';ctx.fillText('BEACHES',600,366,1030);
  ctx.strokeStyle='#63dbdb';ctx.lineWidth=13;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(295,459);ctx.bezierCurveTo(365,428,400,490,470,459);ctx.bezierCurveTo(540,428,575,490,645,459);ctx.bezierCurveTo(715,428,750,490,820,459);ctx.stroke();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const faceMat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const wood=new T.MeshStandardMaterial({color:0xa79579,roughness:.94});
  const trim=new T.MeshStandardMaterial({color:0x214c52,roughness:.86});
  const w=3.7,h=w*560/1200,top=2.78,y=top-h/2;group.userData.collisionWidth=w;
  for(const x of [-w*.38,w*.38]){
    // Posts terminate behind the panel, fully recessed between the two sign faces.
    const postHeight=top-.07;
    const post=new T.Mesh(new T.BoxGeometry(.17,postHeight,.14),wood);
    post.position.set(x,postHeight/2,0);group.add(post);
  }
  const backing=new T.Mesh(new T.BoxGeometry(w+.08,h+.08,.19),trim);
  backing.position.set(0,y,0);group.add(backing);
  for(const side of [-1,1]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),faceMat);
    panel.position.set(0,y,side*.102);
    if(side===-1)panel.rotation.y=Math.PI;
    panel.name='Welcome to Walton County Beaches';
    group.add(panel);
  }
  scene.add(group);return group;
}


// The approved One Walton Easter egg, after both chair rows and before wrap.
export function addOneWaltonSign(T,scene){
  const group=new T.Group();group.name='ONE WALTON';
  group.position.set(9.8,0,-145.8);group.rotation.y=-.12;
  const tex=new T.TextureLoader().load('./assets/one-walton-sign.webp',map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true});
  const faceMat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const wood=new T.MeshStandardMaterial({color:0xb7a082,roughness:.94});
  const backingMat=new T.MeshStandardMaterial({color:0x153746,roughness:.87});
  const w=3.35,h=w*962/1635,top=2.84,y=top-h/2;group.userData.collisionWidth=w;
  for(const x of [-w*.38,w*.38]){
    const postHeight=top-.07;
    const post=new T.Mesh(new T.BoxGeometry(.17,postHeight,.14),wood);
    post.position.set(x,postHeight/2,0);group.add(post);
  }
  const backing=new T.Mesh(new T.BoxGeometry(w+.025,h+.025,.19),backingMat);
  backing.position.set(0,y,0);group.add(backing);
  for(const side of [-1,1]){
    const face=new T.Mesh(new T.PlaneGeometry(w,h),faceMat);face.position.set(0,y,side*.102);
    if(side===-1)face.rotation.y=Math.PI;
    group.add(face);
  }
  scene.add(group);return group;
}

// Standalone signs have physical contact footprints but never stop the vehicles.
export function createSignImpact(T,signs,notice){
  const up=new T.Vector3(0,1,0);
  const states=signs.map(sign=>({sign,rotation:sign.quaternion.clone(),position:sign.position.clone(),yaw:sign.rotation.y,width:sign.userData.collisionWidth||1.3,fallen:false}));
  function reset(){
    for(const o of states){o.fallen=false;o.sign.position.copy(o.position);o.sign.quaternion.copy(o.rotation)}
  }
  function contact(x,z,yaw,r,v){
    const c=Math.cos(yaw),s=Math.sin(yaw),travel=new T.Vector3(s*Math.sign(v),0,-c*Math.sign(v));
    for(const o of states){
      if(o.fallen)continue;
      const dx=o.position.x-x,dz=o.position.z-z;
      const ux=Math.cos(o.yaw),uz=-Math.sin(o.yaw),half=o.width/2;
      const w=Math.abs(ux*c+uz*s)*half+.14, l=Math.abs(ux*s-uz*c)*half+.14;
      if(Math.abs(dx*c+dz*s)>r.halfW+w ||Math.abs(dx*s-dz*c)>r.halfL+l)continue;
      o.fallen=true;
      const axis=new T.Vector3().crossVectors(up,travel).normalize();
      const tilt=new T.Quaternion().setFromAxisAngle(axis,Math.PI/2-.025);
      o.sign.quaternion.copy(tilt).multiply(o.rotation);
      o.sign.position.y=.13;
      notice(o.sign.name.startsWith('Welcome')?'Welcome sign knocked over!':o.sign.name==='PRIVATE BEACH'?'Private beach sign knocked over!':'Beach sign knocked over!');
    }
  }
  return {contact,reset};
}
