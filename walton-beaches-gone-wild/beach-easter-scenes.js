// Three original satirical beach vignettes. Character artwork is kept
// camera-facing, while the fire pits, tape and football are world-space 3D.
export function createExtraBeachScenes({T,group,add,tapeTexture,shadow}){
  const decoration=new T.Group();
  decoration.name='Beach Easter egg scenes';
  group.add(decoration);
  const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
  let sound=null,bonfire=null,catchGame=null;
  const materials=(color,roughness=.86)=>new T.MeshStandardMaterial({color,roughness});
  function mesh(parent,geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
  }
  function makeFootball(){
    const ball=new T.Group();ball.name='Airborne football';
    const skin=new T.MeshStandardMaterial({color:0x843b21,roughness:.76});
    const white=new T.MeshStandardMaterial({color:0xf2e9dc,roughness:.82});
    const shell=mesh(ball,new T.SphereGeometry(1,24,16),skin,0,0,0);shell.scale.set(.156,.085,.085);
    for(const x of [-.095,.095]){
      const radius=.085*Math.sqrt(1-(x/.156)**2);
      const stripe=mesh(ball,new T.TorusGeometry(radius,.006,5,28),white,x,0,0);
      stripe.rotation.y=Math.PI/2;
    }
    for(let j=0;j<4;j++)mesh(ball,new T.BoxGeometry(.009,.004,.024),white,-.03+j*.02,.085,0);
    mesh(ball,new T.BoxGeometry(.080,.004,.006),white,0,.087,0);
    decoration.add(ball);return ball;
  }
  const flameVertex='varying vec2 flameUV;void main(){flameUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const flameFragment=`
uniform float flameTime;varying vec2 flameUV;
void main(){
 vec2 v=flameUV;float y=v.y;
 float sway=.12*sin(y*7.0-flameTime*4.5)+.065*sin(y*16.0+flameTime*5.5);
 float width=.41*pow(max(0.,1.-y),.74);
 float tongue=abs(v.x-.5-sway*y);
 float edge=1.-smoothstep(width*.65,width+.04,tongue);
 float flicker=.75+.25*sin(flameTime*6.3+y*13.+v.x*9.);
 float tips=1.-smoothstep(.70+sin(flameTime*4.+v.x*12.)*.08,1.,y);
 float alpha=edge*smoothstep(.0,.11,y)*tips*flicker*.88;
 vec3 rgb=mix(vec3(1.,.88,.38),vec3(1.,.29,.035),smoothstep(.18,.92,y));
 gl_FragColor=vec4(rgb,alpha);
}`;
  function firePit(x,z){
    const pit=new T.Group();pit.position.set(x,0,z);pit.name='Dimensional beach bonfire';decoration.add(pit);
    const steel=materials(0x493e35,.98),ash=materials(0x2a211a,1),wood=materials(0x563825,.96),char=materials(0x291b16,.99);
    const ring=mesh(pit,new T.CylinderGeometry(.58,.60,.14,32,1,true),steel,0,.09,0);ring.material.side=T.DoubleSide;
    const base=mesh(pit,new T.CircleGeometry(.54,32),ash,0,.018,0);base.rotation.x=-Math.PI/2;
    for(let j=0;j<5;j++){
      const log=mesh(pit,new T.CylinderGeometry(.062,.075,.76,9),j%2?char:wood,0,.09+j*.023,0);
      log.rotation.set(Math.PI/2,j*Math.PI/5+.18,0,'YXZ');
    }
    const ember=mesh(pit,new T.SphereGeometry(.13,14,9),new T.MeshBasicMaterial({color:0xd75c20}),.01,.12,0);ember.scale.y=.22;
    const flameMat=new T.ShaderMaterial({uniforms:{flameTime:{value:0}},vertexShader:flameVertex,fragmentShader:flameFragment,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
    for(let i=0;i<3;i++){
      const plane=mesh(pit,new T.PlaneGeometry(.87,.90),flameMat,0,.56,0);
      plane.rotation.y=i*Math.PI/3+.22;
    }
    if(shadow){const shade=mesh(pit,new T.PlaneGeometry(1.45,1.35),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.55,toneMapped:false}),0,.011,0);shade.rotation.x=-Math.PI/2;}
    return {pit,flameMat};
  }
  function clear(){
    for(const child of [...decoration.children]){
      child.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose()}});
      decoration.remove(child);
    }
    sound=bonfire=catchGame=null;
  }
  function populate(){
    // Sound inspection sits on the dry sand, visible after the first
    // shoreline-tape inspection. The fictional little speaker is silent.
    sound=add('sound-inspection-0',8.9,-39.2,1.84,{type:'extra-scene-person',radius:1.05,extraRole:'sound'});
    // Father and son play across the patrol lane at the middle of the beach.
    const dad=add('football-dad-throw',1.10,-50.5,1.83,{type:'football-player',radius:.38,footballRole:'dad'});
    const son=add('football-son-catch',9.55,-50.5,1.52,{type:'football-player',radius:.34,footballRole:'son'});
    const ball=makeFootball();
    catchGame={dad,son,ball,clock:0};
    // Two visible fire pits exactly 15.24m apart, on the dry sand. The
    // fictional officer checks the spacing and two adults wait nearby.
    const x=7.5,zA=-64.25,zB=zA-15.24,middle=(zA+zB)/2;
    const fires=[firePit(x,zA),firePit(x,zB)];
    const officer=add('bonfire-officer-0',x+.45,middle,1.15,{type:'extra-scene-person',radius:.40,extraRole:'bonfire-officer'});
    const guests=add('bonfire-guests',x+3.0,middle-.7,1.80,{type:'extra-scene-person',radius:.77,extraRole:'bonfire-guests'});
    const tape=mesh(decoration,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tapeTexture,toneMapped:false}),x,.043,middle);
    tape.rotation.set(-Math.PI/2,0,Math.PI/2);tape.scale.set(15.24,.084,1);
    bonfire={fires,officer,guests,tape,zA,zB};
    update(0,0,[],1);
  }
  function personStill(o,image){
    if(o.hit>0)return;
    o.x=o.homeX;o.z=o.homeZ;o.h=o.baseH;o.y=.018;o.flip=false;o.image=image;
  }
  function update(dt,elapsed,threats,rightX){
    if(sound)personStill(sound,'sound-inspection-'+[0,1,2,3,2,1][Math.floor(elapsed*1.6)%6]);
    if(bonfire){
      const {fires,officer,guests,tape}=bonfire;
      personStill(officer,'bonfire-officer-'+[0,1,1,0,2,2,0][Math.floor(elapsed*1.45)%7]);
      personStill(guests,'bonfire-guests');
      tape.visible=!(officer.hit>0||guests.hit>0);
      fires.forEach((f,i)=>{f.flameMat.uniforms.flameTime.value=elapsed+i*3.7});
    }
    if(!catchGame)return;
    const {dad,son,ball}=catchGame;
    let clearing=false;
    for(const o of [dad,son]){
      const near=threats.find(t=>Math.abs(t.x-o.x)<t.w+1.0&&Math.abs(t.z-o.z)<5.5);
      if(near){
        const side=o.x<near.x?-1:1;
        o.dodgeX=clamp(near.x+side*(near.w+1.4),-.85,28.3);
        o.forceDodge=1.8;
      }
      o.forceDodge=Math.max(0,(o.forceDodge||0)-dt);
      const target=o.forceDodge>0?o.dodgeX:o.homeX;
      o.x+=clamp(target-o.x,-dt*3,dt*3);
      o.z=o.homeZ;o.h=o.baseH;o.y=.018;
      if(Math.abs(rightX)>.15)o.flip=rightX<0;
      if(o.forceDodge>0||Math.abs(o.x-o.homeX)>.2)clearing=true;
    }
    // The pair steps out of the way if a vehicle approaches either of them;
    // the football game waits until the two are back in their spots.
    if(!clearing)catchGame.clock+=dt;
    const period=3.4,phase=catchGame.clock%period,leg=Math.floor(catchGame.clock/period)%2;
    const thrower=leg===0?dad:son,receiver=leg===0?son:dad;
    dad.image=leg===0?'football-dad-throw':'football-dad-catch';
    son.image=leg===0?'football-son-catch':'football-son-throw';
    const dir=Math.sign(receiver.x-thrower.x)||1;
    const t=clamp((phase-.42)/2.46,0,1);
    const sx=thrower.x+dir*.36,ex=receiver.x-dir*.36;
    const sy=thrower.baseH*.84,ey=receiver.baseH*.84;
    ball.position.set(lerp(sx,ex,t),lerp(sy,ey,t)+4*2.9*t*(1-t),lerp(thrower.z,receiver.z,t));
    ball.rotation.set(t*9,dir*.23,t*4.8*dir);
  }
  return {populate,clear,update,get catchGame(){return catchGame},get bonfire(){return bonfire},get sound(){return sound}};
}
