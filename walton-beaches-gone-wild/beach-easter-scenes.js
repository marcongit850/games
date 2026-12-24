import {DIG_SITE} from './beach-hole.js';
// Beach sound inspection and football catch. Character artwork is kept
// camera-facing, while the football is world-space 3D.
export function createExtraBeachScenes({T,group,add}){
  const decoration=new T.Group();
  decoration.name='Beach Easter egg scenes';
  group.add(decoration);
  const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
  let sound=null,catchGame=null,detector=null,diggers=null;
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
  function clear(){
    for(const child of [...decoration.children]){
      child.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose()}});
      decoration.remove(child);
    }
    sound=catchGame=detector=diggers=null;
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
    // Metal detecting, and a supervised sand-digging scene at the
    // inland lip of the real recessed hole. Keep people off the wheel path.
    detector=add('detector-0',11.65,-46.2,1.80,{type:'detector',radius:.43,searchStep:0});
    diggers=add('digging-0',DIG_SITE.x+2.04,DIG_SITE.z+.08,1.24,{type:'diggers',radius:.90});
    update(0,0,[],1,0);
  }
  function personStill(o,image){
    if(o.hit>0)return;
    o.x=o.homeX;o.z=o.homeZ;o.h=o.baseH;o.y=.018;o.flip=false;o.image=image;
  }
  function update(dt,elapsed,threats,rightX,rightZ=0){
    if(detector&&detector.hit<=0){
      const phase=elapsed*.27;
      const tx=detector.homeX+2.15*Math.sin(phase),tz=detector.homeZ+1.15*Math.sin(phase*.55);
      const dx=tx-detector.x,dz=tz-detector.z,dist=Math.hypot(dx,dz);
      const step=Math.min(dist,dt*.78);
      if(dist>.0001){detector.x+=dx/dist*step;detector.z+=dz/dist*step;}
      detector.searchStep+=step*4.8;
      detector.image='detector-'+[0,1,2,1][Math.floor(detector.searchStep)%4];
      const horizontal=dx*rightX+dz*rightZ;
      if(Math.abs(horizontal)>.012)detector.flip=horizontal<0;
      detector.h=detector.baseH;detector.y=.018+Math.abs(Math.sin(detector.searchStep*Math.PI*.5))*.014;
    }
    if(diggers){
      const t=threats.find(t=>Math.abs(t.x-diggers.x)<t.w+1.35&&Math.abs(t.z-diggers.z)<7.0);
      if(t){
        diggers.forceDodge=2.4;
        diggers.dodgeX=clamp(Math.max(diggers.homeX+2.0,t.x+t.w+2.5),6.0,28.25);
      }
      diggers.forceDodge=Math.max(0,(diggers.forceDodge||0)-dt);
      const target=diggers.forceDodge>0?diggers.dodgeX:diggers.homeX;
      diggers.x+=clamp(target-diggers.x,-dt*2.2,dt*2.6);
      diggers.z=diggers.homeZ;diggers.y=.018;diggers.flip=false;
      if(diggers.forceDodge>0||Math.abs(diggers.x-diggers.homeX)>.12){
        diggers.image='digging-stand';diggers.h=1.82;
      }else{
        diggers.image='digging-'+(Math.floor(elapsed*1.25)%2);diggers.h=diggers.baseH;
      }
    }
    if(sound)personStill(sound,'sound-inspection-'+[0,1,2,3,2,1][Math.floor(elapsed*1.6)%6]);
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
  return {populate,clear,update,get catchGame(){return catchGame},get sound(){return sound},get detector(){return detector},get diggers(){return diggers}};
}
