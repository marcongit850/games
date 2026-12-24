// A shared 2-foot-deep dig site. The render cutout and the wheel-contact
// sampler use the same world coordinates and elliptical footprint.
export const DIG_SITE=Object.freeze({x:4.08,z:-66.5,rx:1.03,rz:1.16,depth:.6096});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(v)=>{v=clamp(v,0,1);return v*v*(3-2*v)};
export const holeCutGLSL=`if(length((p-vec2(${DIG_SITE.x},${DIG_SITE.z}))/vec2(${DIG_SITE.rx},${DIG_SITE.rz}))<1.0)discard;`;
export function holeDepthAt(x,z){
  const h=DIG_SITE,r=Math.hypot((x-h.x)/h.rx,(z-h.z)/h.rz);
  if(r>=1)return 0;
  return h.depth*(1-smooth((r-.43)/.57));
}
export function createDigHole(T,atlas,texReady){
  const h=DIG_SITE,segments=72,rings=18,vertices=[],indices=[];
  // The outer ring sits at grade, while the interior slopes to a true
  // recessed bottom. Small irregular raised sand ridges at the lip.
  for(let j=0;j<=rings;j++){
    const r=j/rings*1.18;
    for(let i=0;i<=segments;i++){
      const a=i/segments*Math.PI*2,x=h.x+h.rx*r*Math.cos(a),z=h.z+h.rz*r*Math.sin(a);
      const rim=r> .88?.105*Math.exp(-Math.pow((r-1.045)/.065,2))*(.62+.21*Math.sin(a*5)+.11*Math.cos(a*9)):0;
      vertices.push(x,-holeDepthAt(x,z)+rim+(r>.99?.004:0),z);
      if(j<rings&&i<segments){
        const k=j*(segments+1)+i,n=k+segments+1;indices.push(k,n,k+1,k+1,n,n+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{atlas:{value:atlas},texReady},
    vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 w;uniform sampler2D atlas;uniform float texReady;
    void main(){
      vec2 p=w.xz,u=fract(p*.44);
      vec3 dry=texture2D(atlas,vec2(.007,.507)+u*.486).rgb;
      vec3 sand=mix(vec3(.966,.935,.876),dry*vec3(1.04,1.035,1.02),texReady*.85);
      float depth=clamp(-w.y/${h.depth},0.,1.);
      vec2 radial=(p-vec2(${h.x},${h.z}))/vec2(${h.rx},${h.rz});
      float side=.30+.70*(.5+.5*dot(normalize(radial+vec2(.0001)),normalize(vec2(-.7,.45))));
      float shade=1.-depth*.48-depth*(1.-side)*.18;
      sand*=shade;
      float haze=smoothstep(44.,250.,length(w-cameraPosition))*.80;
      gl_FragColor=vec4(mix(sand,vec3(.76,.88,.91),haze),1.);
    }`
  });
  const m=new T.Mesh(g,material);m.name='Two-foot recessed sand hole with raised rim';return m;
}
export function suspensionState(){return {heave:0,roll:0,pitch:0,heaveV:0,rollV:0,pitchV:0,depth:0,x:null,z:null,yaw:null};}
export function resetRide(s){Object.assign(s,suspensionState());return s;}
export function tireDepths(x,z,yaw,r){
  const wheelX=r.halfW*.84,axle=r.halfL*.68,c=Math.cos(yaw),sn=Math.sin(yaw),d=[];
  // Front-left, front-right, rear-left, rear-right. Each uses its own
  // physical wheel contact, never the overall vehicle bounding box.
  for(const f of [1,-1])for(const side of [-1,1]){
    const lx=side*wheelX,lz=f*axle;
    d.push(holeDepthAt(x+lx*c+lz*sn,z+lx*sn-lz*c));
  }
  return d;
}
export function stepRide(s,x,z,yaw,r,dt){
  if(dt<=0)return s;
  // Substep both travel and spring integration so even a fast tire
  // crossing at low frame rate does not tunnel through the depression.
  let px=s.x??x,pz=s.z??z,pa=s.yaw??yaw;
  if(Math.hypot(x-px,z-pz)>6){resetRide(s);px=x;pz=z;pa=yaw;}
  const delta=Math.atan2(Math.sin(yaw-pa),Math.cos(yaw-pa));
  const n=Math.max(1,Math.ceil(dt/.017),Math.ceil(Math.hypot(x-px,z-pz)/.12));
  const h=dt/n;
  for(let i=1;i<=n;i++){
    const t=i/n,d=tireDepths(px+(x-px)*t,pz+(z-pz)*t,pa+delta*t,r);
    const [fl,fr,rl,rr]=d,front=(fl+fr)*.5,rear=(rl+rr)*.5,left=(fl+rl)*.5,right=(fr+rr)*.5;
    const maxDepth=Math.max(...d),avg=(fl+fr+rl+rr)*.25;
    const targets={heave:-(maxDepth*.36+avg*.46),pitch:clamp(Math.atan2(rear-front,r.halfL*1.36),-.26,.26),roll:clamp(Math.atan2(left-right,r.halfW*1.68),-.36,.36)};
    for(const key of ['heave','pitch','roll']){
      const vel=key+'V';s[vel]+=(targets[key]-s[key])*105*h-s[vel]*12*h;s[key]+=s[vel]*h;
    }
    s.depth=maxDepth;
  }
  s.x=x;s.z=z;s.yaw=yaw;return s;
}
