// Original, reusable full-volume beach props, with physical fabric and timber
// and signs that have solid thickness and properly recessed posts.
export function makeBeachProps(T){
 const mat=(color,r=.78,m=0)=>new T.MeshStandardMaterial({color,roughness:r,metalness:m});
 const naturalWood=mat(0xae8450,.84),lightWood=mat(0xe0c7a1,.86),grayWood=mat(0x9c9788,.95),metal=mat(0xc4c8c9,.37,.67),rubber=mat(0x242c2e,.94),plastic=mat(0xf2f1e9,.45),sand=mat(0xd8c8a4,.93),bucketBlue=mat(0x1977c4,.48);
 // A subtle long-grain timber texture, used on every physical frame and
 // signpost. Variations are deliberately restrained at normal game distance.
 function grain(bg,grainColor){
  const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,128,512);
  let s=39;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
  for(let i=0;i<145;i++){let at=r()*128,f=r()*8+2,phase=r()*6.28;x.beginPath();x.strokeStyle=grainColor;x.globalAlpha=.035+r()*.10;x.lineWidth=.4+r()*1.2;for(let y=0;y<=512;y+=12){let q=at+Math.sin(y/70+phase)*f*.35+Math.sin(y/21+phase)*.6;if(y===0)x.moveTo(q,y);else x.lineTo(q,y)}x.stroke()}
  x.globalAlpha=1;let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
 }
 naturalWood.map=grain('#b9905d','#694a2d');naturalWood.color.setHex(0xffffff);grayWood.map=grain('#a6a08f','#625e50');grayWood.color.setHex(0xffffff);

 let textureCache=new Map();
 function woven(color,stripes=null){
  const key=color+JSON.stringify(stripes);if(textureCache.has(key))return textureCache.get(key);
  const c=document.createElement('canvas');c.width=512;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
  if(stripes){let y=0;for(const [clr,span] of stripes){ctx.fillStyle=clr;ctx.fillRect(0,y,512,span*512);y+=span*512}}
  // Fine woven threads; much less visible than the physical stitched borders.
  for(let i=0;i<512;i+=3){ctx.fillStyle='rgba(255,255,255,.065)';ctx.fillRect(i,0,1,512);ctx.fillStyle='rgba(10,20,30,.06)';ctx.fillRect(0,i,512,1)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshStandardMaterial({map:t,roughness:.97,side:T.DoubleSide});textureCache.set(key,m);return m;
 }
 const blue=woven('#1259aa'),ivory=woven('#f4eddc'),orange=woven('#e97b35'),turquoise=woven('#259e9d'),navy=woven('#14375f'),white=woven('#f5f4ee');
 function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 function box(g,m,x,y,z,w,h,d,rot=0){const o=mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);o.rotation.x=rot;return o}
 function rod(g,m,a,b,r=.012,r2=r){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=mesh(g,new T.CylinderGeometry(r2,r,d.length(),12),m);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
 function beam(g,m,a,b,w,h){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=mesh(g,new T.BoxGeometry(w,d.length(),h),m);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
 function sphere(g,m,x,y,z,sx,sy,sz){const o=mesh(g,new T.SphereGeometry(1,16,10),m,x,y,z);o.scale.set(sx,sy,sz);return o}
 // Sagging rectangular fabric panels, not billboards. Subdivided cloth
 // has thickness suggested by stitched hems and a curved tension profile.
 function cloth(g,m,a,b,w,sag=.016){
  const V=[],U=[],I=[],N=12,M=16;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const u=i/N,v=j/M,x=(u-.5)*w;
   V.push(x,T.MathUtils.lerp(a[0],b[0],v)-sag*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),T.MathUtils.lerp(a[1],b[1],v));U.push(u,v);
   if(j<M&&i<N){const q=j*(N+1)+i;I.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}
  }const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();return mesh(g,geo,m);
 }
 function chair(style='rental',color='blue'){
  const g=new T.Group();g.name=style==='rental'?'Folding blue rental beach chair':'Aluminum beach chair';
  const frame=style==='rental'?naturalWood:metal,clothmat=color==='blue'?blue:color==='orange'?orange:turquoise,half=.30;
  const bar=(a,b,w=.035,d=.04)=>style==='rental'?beam(g,frame,a,b,w,d):rod(g,frame,a,b,w*.43);
  for(const s of [-1,1]){
   const x=s*half;
   bar([x,.05,.32],[x,.45,-.30]);bar([x,.05,-.34],[x,.5,.23]);
   bar([x,.32,-.31],[x,.37,.22]);bar([x,.34,.24],[x,.98,.47],.036,.04);
   bar([x,.61,-.24],[x,.70,.30],.055,.036);bar([x,.37,-.23],[x,.61,-.24],.022,.023);
   // Hinge fasteners and sand-spreading feet.
   sphere(g,metal,x+s*.024,.34,.04,.015,.015,.015);
   box(g,rubber,x,.025,.32,.055,.034,.065);box(g,rubber,x,.025,-.34,.055,.034,.06);
  }
  for(const [y,z] of [[.32,-.31],[.365,.22],[.98,.47],[.095,-.25]])bar([-half,y,z],[half,y,z],.033,.04);
  cloth(g,clothmat,[.337,-.305],[.37,.22],.56,.022);
  cloth(g,clothmat,[.37,.22],[.98,.47],.56,.014);
  // Reinforced canvas hems appear as a narrow matching fabric rod.
  for(const s of [-1,1]){
   rod(g,clothmat,[s*.275,.338,-.305],[s*.275,.371,.221],.011);
   rod(g,clothmat,[s*.275,.371,.221],[s*.275,.98,.47],.011);
  }
  return g;
 }
 function umbrella(color='orange',radius=1.12){
  const g=new T.Group();g.name='Ribbed beach umbrella';const pole=2.06,tip=2.12,edge=1.73,N=8;rod(g,metal,[0,0,0],[0,tip+.08,0],.018);sphere(g,plastic,0,tip+.07,0,.028,.038,.028);
  const colored=color==='blue'?blue:color==='turquoise'?turquoise:orange;
  for(let k=0;k<N;k++){const v=[],uv=[],ix=[],n=12,m=10,a0=k/N*Math.PI*2,a1=(k+1)/N*Math.PI*2;
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const r=j/m,ang=T.MathUtils.lerp(a0,a1,i/n),rr=r*radius*(.98+.02*Math.cos(Math.PI*(i/n-.5))),yy=tip-(tip-edge)*Math.pow(r,1.62)+.025*Math.sin(Math.PI*i/n)*Math.sin(Math.PI*r);
    v.push(Math.cos(ang)*rr,yy,Math.sin(ang)*rr);uv.push(i/n,r);if(j<m&&i<n){let q=j*(n+1)+i;ix.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
   }let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();mesh(g,geo,k%2?ivory:colored);
   let a=[Math.cos(a0)*radius*.98,edge,Math.sin(a0)*radius*.98];rod(g,metal,[0,tip-.025,0],a,.008);rod(g,metal,[0,1.47,0],[a[0]*.58,1.94,a[2]*.58],.006);
   // Scalloped valance and piping, with real folds visible from below.
   const points=[],cols=14,attr=[],ti=[];for(let j=0;j<=cols;j++){let b=T.MathUtils.lerp(a0,a1,j/cols),rr=radius*.98,y=edge-.115-.022*Math.sin(Math.PI*j/cols);points.push(rr*Math.cos(b),edge,rr*Math.sin(b),rr*Math.cos(b),y,rr*Math.sin(b));attr.push(j/cols,1,j/cols,0);if(j<cols){let q=j*2;ti.push(q,q+1,q+2,q+1,q+3,q+2)}}
   let val=new T.BufferGeometry();val.setAttribute('position',new T.Float32BufferAttribute(points,3));val.setAttribute('uv',new T.Float32BufferAttribute(attr,2));val.setIndex(ti);val.computeVertexNormals();mesh(g,val,k%2?ivory:colored);
  }return g;
 }
 function canopy(){
  const g=new T.Group(),w=1.55,h=1.88,top=2.38;g.name='Folding beach canopy';
  for(let x of [-w,w])for(let z of [-w,w]){rod(g,metal,[x,0,z],[x,h,z],.018);let innerX=x*.98,innerZ=z*.98;rod(g,metal,[innerX,h*.73,innerZ],[x,h,z],.008);box(g,grayWood,x,.06,z,.17,.12,.18)}
  const corners=[[-w,h,-w],[w,h,-w],[w,h,w],[-w,h,w]];
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4],v=[],uv=[],ix=[];for(let j=0;j<=10;j++)for(let k=0;k<=16;k++){
   let u=k/16,t=j/10,bx=T.MathUtils.lerp(a[0],b[0],u),bz=T.MathUtils.lerp(a[2],b[2],u);
   v.push(bx*(1-t),h+(top-h)*t-.025*Math.sin(Math.PI*u)*Math.sin(Math.PI*t),bz*(1-t));uv.push(u,t);if(j<10&&k<16){let q=j*17+k;ix.push(q,q+1,q+17,q+1,q+18,q+17)}
  }const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();mesh(g,ge,blue);
  rod(g,metal,a,b,.014);rod(g,metal,a,[0,top,0],.009);rod(g,metal,[a[0],1.83,a[2]],[b[0],1.58,b[2]],.009);rod(g,metal,[a[0],1.58,a[2]],[b[0],1.83,b[2]],.009);
  const o=box(g,blue,(a[0]+b[0])/2,h-.075,(a[2]+b[2])/2,Math.abs(a[0]-b[0])||.05,.16,Math.abs(a[2]-b[2])||.05);
  }return g;
 }
 function cooler(){
  const g=new T.Group();g.name='Hard-sided beach cooler';const deep=mat(0x1a5599,.5);
  box(g,deep,0,.23,0,.59,.44,.37);box(g,plastic,0,.47,0,.62,.064,.40);box(g,plastic,0,.05,0,.59,.07,.37);
  for(let s of [-1,1]){rod(g,plastic,[s*.327,.34,-.11],[s*.327,.34,.11],.018);rod(g,plastic,[s*.29,.38,-.11],[s*.327,.34,-.11],.011);rod(g,plastic,[s*.29,.38,.11],[s*.327,.34,.11],.011)}
  box(g,grayWood,0,.406,-.197,.11,.06,.018);return g;
 }
 function towel(color='pink'){
  const g=new T.Group();g.name='Striped woven beach towel';let stripe=color==='pink'?[['#f1bbab',.2],['#e4446d',.11],['#ffe1ce',.13],['#e4446d',.11],['#e8b0aa',.45]]:[['#65b2c6',.32],['#e9ebd7',.07],['#1e7f99',.2],['#e9ebd7',.07],['#65b2c6',.34]];
  const m=woven('#ae9baa',stripe),v=[],u=[],ix=[],N=14,M=30;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){let a=i/N,b=j/M,x=(a-.5)*.76,z=(b-.5)*1.65;v.push(x,.019+.012*Math.sin(a*12+b*5)*Math.pow(Math.abs(2*a-1),4),z);u.push(a,b);if(j<M&&i<N){let q=j*(N+1)+i;ix.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}}
  let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.setAttribute('uv',new T.Float32BufferAttribute(u,2));ge.setIndex(ix);ge.computeVertexNormals();mesh(g,ge,m);
  for(const side of [-1,1])for(let i=0;i<22;i++){let x=-.35+i*.034;rod(g,ivory,[x,.02,side*.825],[x+.009,.019,side*.858],.0018)}
  return g;
 }
 function castle(){
  const g=new T.Group();g.name='Sandcastle and pail';const base=mesh(g,new T.CylinderGeometry(.38,.44,.085,32),sand,0,.04,0);
  const tower=(x,z,r,h)=>{mesh(g,new T.CylinderGeometry(r*.86,r,h,24),sand,x,.08+h/2,z);
   mesh(g,new T.CylinderGeometry(r*1.10,r*.87,.055,24),sand,x,.08+h,z);
   for(let k=0;k<6;k++){let a=k*Math.PI/3;box(g,sand,x+Math.cos(a)*r*.86,.13+h,z+Math.sin(a)*r*.86,.055,.074,.055)}
  };tower(0,0,.15,.37);for(let i=0;i<4;i++){let a=i*Math.PI/2+.7;tower(.255*Math.cos(a),.255*Math.sin(a),.095,.20)}
  mesh(g,new T.CylinderGeometry(.105,.078,.17,24,1,true),bucketBlue,.57,.085,.16);mesh(g,new T.CylinderGeometry(.078,.078,.016,24),bucketBlue,.57,.014,.16);rod(g,plastic,[.475,.155,.16],[.57,.24,.16],.008);rod(g,plastic,[.57,.24,.16],[.665,.155,.16],.008);box(g,orange,-.49,.045,.29,.075,.025,.23);rod(g,orange,[-.49,.043,.23],[-.54,.08,.05],.012);return g;
 }
 function sign(type){
  const g=new T.Group(),c=document.createElement('canvas');
  let w=1.2,h=.68,y=1.44,style={bg:'#f1f1e6',border:'#244557',text:'#15384d',lines:['PRIVATE BEACH','NO TRESPASSING']};
  if(type==='welcome'){w=2.42;h=1.22;y=1.82;style={bg:'#f2e5ce',border:'#226b78',text:'#174d63',lines:['WELCOME TO','WALTON COUNTY','BEACHES']}}
  if(type==='onewalton'){w=1.6;h=.82;y=1.54;style={bg:'#133b47',border:'#87c7b4',text:'#ffffff',lines:['ONE WALTON','onewalton.com']}}
  if(type==='trespass'){w=.82;h=.62;y=1.27;style={bg:'#f6f3e7',border:'#af262e',text:'#9b2226',lines:['NO','TRESPASSING','PRIVATE PROPERTY']}}
  c.width=1024;c.height=Math.round(1024*h/w);const ctx=c.getContext('2d');ctx.fillStyle=style.bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle=style.border;ctx.lineWidth=17;ctx.strokeRect(22,22,c.width-44,c.height-44);ctx.strokeStyle=style.border;ctx.lineWidth=4;ctx.strokeRect(39,39,c.width-78,c.height-78);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.text;
  const rows=style.lines;
  rows.forEach((txt,i)=>{const size=type==='welcome'?(i===0?95:i===1?121:108):type==='trespass'?(i===2?66:135):type==='onewalton'?(i===0?105:98):i===0?108:85;ctx.font='bold '+size+'px Arial, Helvetica, sans-serif';ctx.fillText(txt,c.width/2,c.height*(.5+(i-(rows.length-1)/2)*(rows.length===3?.225:.24)),c.width*.88)});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const f=new T.MeshStandardMaterial({map:t,roughness:.72});const edge=mat(type==='onewalton'?0x234651:0xd9d2c0,.82);
  box(g,edge,0,y,0,w,h,.055);
  // The face sits in front of the board and the posts sit entirely behind it.
  mesh(g,new T.PlaneGeometry(w*.996,h*.996),f,0,y,.0291);
  const n=type==='welcome'||type==='onewalton'?2:1;
  for(let i=0;i<n;i++){let x=n===1?0:(i===0?-1:1)*w*.34;
    box(g,grayWood,x,(y+h*.43)/2,-.088,.10,y+h*.43,.10);
    for(let b of [-1,1])sphere(g,metal,x,y+b*h*.31,.035,.009,.009,.007);
  }g.name=style.lines.join(' ');return g;
 }
 return {chair,umbrella,canopy,cooler,towel,castle,sign,materials:{blue,ivory,orange,turquoise,naturalWood,metal,sand}};
}
