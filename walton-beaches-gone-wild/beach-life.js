import {DIG_SITE,suspensionState,stepRide} from './beach-hole.js';
import {createExtraBeachScenes} from './beach-easter-scenes.js';
import {attachRollingWheels} from './rolling-wheels.js';
import {makeSleeper,makeRentalChair} from './beach-objects.js';
// Original image-based beach scene, with independent crowd and traffic simulations.
export function createBeachLife({T,S,roles,shadow,notice,bark}){
  const rng=(a,b)=>a+Math.random()*(b-a),clamp=T.MathUtils.clamp;
  const names=['dog-inspection-0','dog-inspection-1','dog-inspection-2','dog-inspection-3','measure-late-officer-0','measure-late-officer-1','measure-late-officer-2','measure-late-guests','measure-officer-0','measure-officer-1','measure-officer-2','measure-guests','sleep-body-1','sleep-body-2','sleep-body-3','sleep-towel-1','sleep-towel-2','sleep-towel-3','private-security','ghost-chair','ghost-chair-back','seat1-empty','seat1-rise-1','seat1-rise-2','seat1-rise-3','dog-leash-inspection','npc-walk1','npc-walk2','npc-walk3','npc-walk4','npc-walk5','npc-walk6','npc-fish','npc-seat1','npc-seat2','npc-family','npc-carry','npc-build','npc-swim','prop-tent','prop-chairs','castle-intact','castle-damaged','castle-flat','pickup','code','lifeguard','front-sheriff','front-code','front-lifeguard','side-sheriff','side-code','side-lifeguard','gear-tent','gear-umbrella','gear-chairs','flat-person1','flat-person2','flat-person3','water-raft','water-family','water-couple','water-ring'];
  // Separate photographic views of each original seated group, not mirrored
  // or edge-on planes. Their world heading never changes.
  for(const n of ['measure-guests','measure-late-guests'])for(const angle of ['right','back','left'])names.push(n+'-'+angle);
  names.push('sound-inspection-0','sound-inspection-1','sound-inspection-2','sound-inspection-3','football-dad-throw','football-dad-catch','football-son-catch','football-son-throw');
  for(const role of ['sheriff','code','lifeguard'])for(const angle of ['front','rear'])names.push('quarter-'+angle+'-'+role);
  names.push('detector-0','detector-1','detector-2','digging-0','digging-1','digging-stand','water-surfer');
  const cycles=['fishing-cast','fisher2-walk','family2','family3','family4','family','family-front','family-back','carry','builder-walk','builder-run','run','stumble1','stumble2','stumble3','swim1','swim2','fisher','fisher-front','fisher-back','seat1-walk','seat2-walk'];
  for(let i=1;i<=6;i++)cycles.push('walk'+i,'walk'+i+'-front','walk'+i+'-back');
  for(const c of cycles)for(let i=0;i<4;i++)names.push(c+'-'+i);
  const textures={},mirrors={},loader=new T.TextureLoader();
  for(const n of names)loader.load('./assets/'+n+'.webp',map=>{map.colorSpace=T.SRGBColorSpace;textures[n]=map});
  const units=[],traffic=[],castles=[],flattenedSleepers=new Set();
  let viewCamera=null,viewRole=null;
  const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function guestTexture(o){
    const facing=o.facingYaw??-1.0;
    // A seated group is a single stable photographic tableau for walking.
    // Do not swap photographs at close range: alternate views vary in
    // silhouette, chair spacing and composition despite matched identities.
    if(viewRole==='beachgoer'||!viewCamera)return o.kind;
    const relative=wrapAngle(Math.atan2(viewCamera.position.x-o.x,viewCamera.position.z-o.z)-facing);
    let sector=(Math.round(relative/(Math.PI/2))+4)%4;
    // A small deadband keeps the view from flickering at the angle boundary.
    if(o.viewSector!==undefined&&Math.abs(wrapAngle(relative-o.viewSector*Math.PI/2))<Math.PI/4+.12)sector=o.viewSector;
    o.viewSector=sector;
    const asset=o.kind+['','-right','-back','-left'][sector];
    return textures[asset]?asset:o.kind;
  }
  const group=new T.Group();S.add(group);
  const chairPrototype=makeRentalChair(T);
  // A reusable striped measuring-tape texture, laid horizontally across the sand.
  const tapePixels=new Uint8Array(512*16*4);
  for(let y=0;y<16;y++)for(let x=0;x<512;x++){
    const tick=x%32<2&&y<10||x%8===0&&y<5||y===0||y===15;
    tapePixels.set(tick?[52,43,17,255]:[255,213,28,255],(y*512+x)*4);
  }
  const tapeTexture=new T.DataTexture(tapePixels,512,16,T.RGBAFormat);
  tapeTexture.colorSpace=T.SRGBColorSpace;tapeTexture.magFilter=T.LinearFilter;tapeTexture.minFilter=T.LinearFilter;tapeTexture.needsUpdate=true;
  const extras=createExtraBeachScenes({T,group,add});
  function measureScene(o,time){
    // Matches the two principal wave terms of the beach shader.
    const edge=.12+.42*Math.sin(time*1.2+o.homeZ*.21)+.24*Math.sin(o.homeZ*.61+time*.8);
    const target=o.measureGuests.homeX-1.5;
    o.x=edge+.55;o.z=o.homeZ;o.h=o.baseH;o.flip=false;o.y=.018;
    // Kneel, extend the tape, then look up at the seated adults.
    const pose=[0,1,1,0,2,2,0][Math.floor(time*1.65)%7];
    o.image=o.posePrefix+'-'+pose;
    o.line.position.set((edge+target)*.5,.045,o.homeZ+.13);
    o.line.scale.set(target-edge,.085,1);
    o.line.visible=!o.hit&&!o.measureGuests.hit;
  }
  function obj(kind,x,z,h,opts={}){
    let mat=new T.SpriteMaterial({transparent:true,alphaTest:.035,depthWrite:true,toneMapped:false,color:0xffffff});
    let sprite=new T.Sprite(mat);sprite.center.set(.5,0);group.add(sprite);sprite.visible=false;
    const o={kind,x,z,homeX:x,homeZ:z,h,baseH:h,sprite,mat,image:kind,step:Math.random()*7,phase:Math.random()*6,panic:0,hit:0,immune:0,flip:false,sideFlip:false,look:'side',route:null,routeWait:null,headingX:0,headingZ:0,radius:opts.radius||.43,swimType:Math.random()<.5?'swim1':'swim2',opts,...opts};
    if(opts.type==='vehicle'){o.wheelFx=attachRollingWheels(T,mat);o.wheelPhase=0;}
    if(opts.type!=='swim'){
      const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,toneMapped:false,opacity:.55}));
      sh.rotation.x=-Math.PI/2;group.add(sh);o.shadow=sh;
    }
    return o;
  }
  function display(o,image=o.image){
    if(o.oriented)o.oriented.visible=false;
    if(o.hidden){o.sprite.visible=false;if(o.shadow)o.shadow.visible=false;if(o.ground)o.ground.visible=false;if(o.model)o.model.visible=false;return}
    if(o.type==='sleeper'){
      const i=o.kind.slice(-1),body=textures['sleep-body-'+i],towel=textures['sleep-towel-'+i];
      if(!body||!towel)return;
      if(!o.ground){
        o.ground=makeSleeper(T,body,towel,o.kind,o.blanketLength);
        group.add(o.ground);
        o.sleepBody=o.ground.getObjectByName('Raised isolated human body');
        o.sleepShadow=o.ground.getObjectByName('Body contact shadow');
      }
      // Keep the towel and identity intact. Flatten the independent body mesh
      // permanently after a vehicle impact, until a fresh game is started.
      if(o.flattened){
        o.sleepBody.scale.set(1.15,1.06,.035);
        o.sleepBody.position.z=.012;
        o.sleepShadow.material.opacity=.10;
        if(o.sleepBody.material.vertexColors){o.sleepBody.material.vertexColors=false;o.sleepBody.material.needsUpdate=true}
      }
      o.ground.rotation.set(-Math.PI/2,0,o.blanketAngle);
      o.ground.position.set(o.x,.035,o.z);
      o.ground.visible=true;o.sprite.visible=false;if(o.shadow)o.shadow.visible=false;
      return;
    }
    if(o.ghostChair){
      if(!o.model){o.model=chairPrototype.clone(true);group.add(o.model)}
      o.model.visible=true;o.sprite.visible=false;
      o.model.rotation.set(o.broken?-Math.PI/2+.04:0,-Math.PI/2,0,'YXZ');
      o.model.position.set(o.x,o.broken?.65:0,o.z);
      if(o.shadow){o.shadow.visible=true;o.shadow.position.set(o.x,.014,o.z);o.shadow.scale.set(1.1,.86,1)}
      return;
    }
    if(o.shadow)o.shadow.visible=true;
    if(o.type==='measure-guests'&&o.hit<=0){
      image=guestTexture(o);
    }
    let t=textures[image]||textures[o.kind];if(!t)return;
    if(o.flip&&(cycles.some(c=>image.startsWith(c+'-'))||image.startsWith('flat-person')||image.startsWith('side-')||image.startsWith('quarter-')||image.startsWith('football-')||image.startsWith('detector-'))){
      if(!mirrors[image]){const m=t.clone();m.repeat.x=-1;m.offset.x=1;m.needsUpdate=true;mirrors[image]=m}
      t=mirrors[image];
    }
    if(o.wheelFx)o.wheelFx.setAsset(textures[image]?image:o.kind);
    if(o.mat.map!==t){o.mat.map=t;o.mat.needsUpdate=true}
    o.sprite.visible=true;
    const ratio=t.image.width/t.image.height;
    o.sprite.scale.set(o.width||o.h*ratio,o.h,1);
    o.sprite.position.set(o.x,o.y??.018,o.z);
    // Stationary gear and seated guests have a fixed world-space angle toward
    // the Gulf (negative x), rather than always billboarding at the camera.
    // Active walkers, inspectors, swimmers and cars keep their directional poses.
    const coastal=o.type==='prop'||o.type==='seat'&&image===o.kind;
    if(coastal){
      if(!o.oriented){
        o.oriented=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,alphaTest:.035,depthWrite:true,toneMapped:false,side:T.DoubleSide}));
        o.oriented.name='Stationary gear angled toward Gulf';group.add(o.oriented);
        const bias=o.kind==='prop-tent'?.43:.60+.10*Math.sin(o.homeZ*.27);
        o.facingYaw=-bias;
      }
      // The remaining single-angle equipment is kept as close to its fixed
      // Gulfward heading as possible, without becoming a paper-thin edge.
      // Preserve the alpha image's depth visibility from the player's path.
      let heading=o.facingYaw;
      if(viewCamera){
        const cameraAngle=Math.atan2(viewCamera.position.x-o.x,viewCamera.position.z-o.z);
        let delta=wrapAngle(cameraAngle-heading);
        const side= Math.abs(delta)>Math.PI/2 ? Math.PI : 0;
        delta=wrapAngle(delta-side);
        const maxOblique=Math.PI*.29;
        heading+=wrapAngle(delta-clamp(delta,-maxOblique,maxOblique));
      }
      o.oriented.rotation.y=heading;
      if(o.oriented.material.map!==t){o.oriented.material.map=t;o.oriented.material.needsUpdate=true}
      o.oriented.scale.set((o.width||o.h*ratio)*1.045,o.h,1);
      o.oriented.position.set(o.x,(o.y??.018)+o.h*.5,o.z);
      o.oriented.visible=true;o.sprite.visible=false;
    }
    if(o.shadow){
      o.shadow.position.set(o.x+.13,.014,o.z+.05);
      if(o.type==='measure-guests'){
        // Fixed chair-row footprint, independent of camera view and sprite width.
        const front=textures[o.kind],width=front?o.baseH*front.image.width/front.image.height:3;
        o.shadow.rotation.set(-Math.PI/2,0,o.facingYaw??-1);
        o.shadow.scale.set(width*.93,1.45,1);
      }else if(o.type==='vehicle'){
        o.shadow.rotation.set(-Math.PI/2,0,-(o.noseYaw??(o.dir===1?0:Math.PI)));
        o.shadow.scale.set((o.halfW*2)*1.15,o.length*1.1,1);
      }else o.shadow.scale.set((o.width||o.h*ratio)*.9,Math.max(.6,o.h*.5),1);
    }
  }
  function dispose(o){if(o.oriented){group.remove(o.oriented);o.oriented.geometry.dispose();o.oriented.material.dispose()}if(o.model)group.remove(o.model);group.remove(o.sprite);o.mat.dispose();if(o.shadow){group.remove(o.shadow);o.shadow.geometry.dispose();o.shadow.material.dispose()}if(o.ground){group.remove(o.ground);o.ground.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})}if(o.impactMark){group.remove(o.impactMark);o.impactMark.geometry.dispose();o.impactMark.material.dispose()}if(o.line){group.remove(o.line);o.line.geometry.dispose();o.line.material.dispose()}}
  function clear(){extras.clear();for(const o of [...units,...traffic,...castles])dispose(o);units.length=traffic.length=castles.length=0}
  function add(kind,x,z,h,opts={}){const o=obj(kind,x,z,h,opts);units.push(o);return o}
  function castle(x,z){if(Math.hypot(x-DIG_SITE.x,z-DIG_SITE.z)<2.3)z+=3.1;const o=obj('castle-intact',x,z,.62,{radius:.65,stage:0});castles.push(o);return o}
  function family(x,z){if(Math.hypot(x-DIG_SITE.x,z-DIG_SITE.z)<4.2)x+=5.2;add('npc-build',x,z,1.48,{kind:'npc-build',type:'build',radius:1.05});castle(x-.9,z+.45)}
  function water(kind,x,z,h){
    const active=kind==='npc-swim';
    return add(kind,x,z,h,{type:'swim',waterActivity:active?'stroke':kind==='water-raft'||kind==='water-ring'||kind==='water-surfer'?'float':'wade',amplitudeX:active?rng(.5,2.6):rng(.1,.45),amplitudeZ:active?rng(2.4,6.2):rng(.2,.8),rate:rng(.08,.24),waterDirection:Math.random()<.5?-1:1});
  }
  function sleeper(kind,x,z,angle,length=2.15){
    const sleepKey=kind+':'+x+':'+z;
    return add(kind,x,z,.05,{type:'sleeper',radius:.63,blanketAngle:angle,blanketLength:length,sleepKey,flattened:flattenedSleepers.has(sleepKey)});
  }
  function addInspection(x,z,guestAsset,posePrefix){
    const measureGuests=add(guestAsset,x,z,2.10,{type:'measure-guests',radius:1.5,facingYaw:-1.0});
    const inspector=add(posePrefix+'-0',.85,z,1.12,{type:'measure-officer',radius:.46,measureGuests,posePrefix});
    inspector.line=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tapeTexture,toneMapped:false}));
    inspector.line.rotation.x=-Math.PI/2;group.add(inspector.line);
    measureScene(inspector,0);
  }
  function populate(){
    clear();
    // A recognizable family beach, with varied activities close to the starting point.
    add('npc-family',5.5,-8,1.76,{type:'family',familyCycle:'family',radius:.83});
    add('dog-inspection-0',7.5,-5.6,2.0,{type:'activity',radius:1.55});
    add('family2-0',16,-35,1.82,{type:'family',familyCycle:'family2',radius:.83});
    add('family3-0',13,16,1.82,{type:'family',familyCycle:'family3',radius:.83});
    add('family4-0',9,-84,1.8,{type:'family',familyCycle:'family4',radius:.83});
    family(7.1,-17);
    add('npc-fish',1.2,-13,2.1,{type:'fish'});
    add('fishing-cast-0',1.6,-32,2.06,{type:'fish',castFishing:true,radius:.46});
    // Shoreline inspection: one recurring officer, one seated group and a real
    // tape whose length is updated with the surf. The same identities persist.
    addInspection(7.6,-23.5,'measure-guests','measure-officer');
    add('npc-walk1',14,-25,1.7,{type:'walk'});
    add('npc-walk2',12,-6,1.82,{type:'walk'});
    add('npc-walk4',19,-9,1.78,{type:'walk'});
    add('npc-walk5',11,-21,1.67,{type:'walk'});
    add('npc-walk6',16,-30,1.84,{type:'walk'});
    water('npc-swim',-5.5,-12,.64);
    water('water-raft',-3.7,-5,.82);
    water('water-family',-2.2,-23,.91);
    water('water-couple',-2.7,-36,.88);
    water('water-ring',-7,-30,.78);
    water('water-surfer',-7.8,-46.5,.83);
    add('prop-tent',14,-12,2.45,{type:'prop',radius:1.7});
    add('npc-seat2',12.3,-20,2.13,{type:'seat',radius:1.2});
    add('prop-chairs',10,-29,2.3,{type:'prop',radius:1.25});
    castle(3.5,-30);
    // Distinct adults napping on real ground-aligned beach blankets.
    sleeper('sleep-1',3.6,-12.3,.21,2.2);
    sleeper('sleep-2',10.1,-22.1,-.38,2.12);
    sleeper('sleep-3',4.45,-40.8,1.04,2.25);
    sleeper('sleep-2',3.1,-61.0,-.18,2.08);
    sleeper('sleep-1',14.2,-81.2,.56,2.20);
    sleeper('sleep-3',5.0,-98.7,-.62,2.23);
    // Select the least recently seen identity, excluding all nearby copies.
    let walkerBag=[1,2,3,4,5,6].sort(()=>Math.random()-.5);
    function uniqueWalker(z){const available=walkerBag.filter(i=>!units.some(o=>o.kind==='npc-walk'+i&&Math.abs(o.z-z)<52));const i=available[0]??walkerBag.reduce((best,n)=>{const distance=k=>Math.min(...units.filter(o=>o.kind==='npc-walk'+k).map(o=>Math.abs(o.z-z)),999);return distance(n)>distance(best)?n:best},walkerBag[0]);walkerBag=walkerBag.filter(k=>k!==i);walkerBag.push(i);return i}
    for(let z=-144;z<60;z+=17){
      if(z< -109||(z>-36&&z<10))continue;
      const j=()=>z+rng(-4,4);
      add('npc-walk'+uniqueWalker(z),rng(3,20),j(),rng(1.64,1.84),{type:'walk'});
      // The four family identities occur only once per lap; identical sandcastle groups and fishermen are separated.
      if(!units.some(o=>o.type==='build'&&Math.abs(o.z-z)<56)&&Math.random()<.85)family(rng(4,9),j()-4);
      if(!units.some(o=>o.type==='fish'&&Math.abs(o.z-z)<38)&&Math.random()<.77)add('npc-fish',rng(.7,1.5),j(),2.12,{type:'fish'});
      const waterKinds=['npc-swim','water-raft','water-family','water-couple','water-ring'];
      const wk=waterKinds[Math.floor(rng(0,waterKinds.length))];
      water(wk,wk==='npc-swim'?rng(-9,-4):rng(-5,-1.8),j(),wk==='npc-swim'?.65:.85);
      if(Math.random()<.45)water('npc-swim',rng(-12,-7),j()+3,.64);
      add(Math.random()<.42?'prop-tent':'prop-chairs',rng(12,23),j(),2.22,{type:'prop',radius:1.45});
      add(Math.random()<.5?'npc-seat1':'npc-seat2',rng(10,25),j(),2.1,{type:'seat',radius:1.25});
      if(Math.random()<.7)castle(rng(2.8,6.5),j());
    }
    extras.populate();
    // A second officer and an entirely different set of seated adults,
    // ahead of the private beach sign and before the rental chairs.
    addInspection(7.4,-109.6,'measure-late-guests','measure-late-officer');
    // Twenty empty chairs, two rows of ten, facing the Gulf. The first
    // row is 20 feet from the waterline; the second is directly behind it.
    for(const x of [6.1,8.8])for(let i=0;i<10;i++)add('ghost-chair',x,-119-i*2.65,1.03,{type:'prop',radius:.60,width:1.02,ghostChair:true});
    add('private-security',9.15,-114.4,1.88,{type:'security',radius:.44});
  }
  let queue=[],spawnTimer=0,elapsed=0,nextDirection=1,passCount=0;
  function shuffle(){queue=['sheriff','code','lifeguard'];for(let i=2;i>0;i--){let j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}}
  function nextRole(){if(!queue.length)shuffle();return queue.shift()}
  // Patrols follow their own beach lanes; they never chase the walker.
  const laneMin=1.75,laneMax=5.25,lanes=[2,3.55,4.95];
  const laneClamp=x=>clamp(x,laneMin,laneMax);
  // A consistent passing lane for each direction. Vehicles can still
  // move laterally when safe, but opposing traffic has priority.
  const patrolLane=dir=>dir===1?5.05:1.95;
  function overlapAt(o,x,z,q){
    return Math.max(0,o.halfW+q.halfW+.09-Math.abs(x-q.x))*Math.max(0,o.halfL+q.halfL+.25-Math.abs(z-q.z));
  }
  function carConflict(o,x,z){
    // If vehicles have somehow already overlapped, allow a maneuver
    // which reduces that overlap instead of freezing both forever.
    return traffic.some(q=>q!==o&&overlapAt(o,x,z,q)>1e-6&&overlapAt(o,x,z,q)>=overlapAt(o,o.x,o.z,q)-1e-6);
  }
  function roomBehind(o){
    return !traffic.some(q=>q!==o&&(q.z-o.z)*o.dir>0&&(q.z-o.z)*o.dir<o.halfL+q.halfL+2.7&&Math.abs(q.x-o.x)<q.halfW+o.halfW+.25);
  }
  function spawn(p,dir,dist,first=false){
    let z=p.z+dir*dist;
    if(z < -152 || z > 67){dir=-dir;z=p.z+dir*dist}
    z=clamp(z,-152,67);
    // Don't spawn the next truck immediately behind or inside a patrol.
    if(traffic.some(q=>Math.abs(q.z-z)<(q.dir===dir?11:7)))return false;
    const role=nextRole(),r=roles[role];
    const laneX=patrolLane(dir),x=first?laneX:laneClamp(laneX+rng(-.12,.12)),speed=rng(5.6,7.1);
    // Some drivers notice a pedestrian early, some react too late, and others simply hold their lane.
    const n=passCount++;const react=n%3===0?0:n%3===1?rng(6.5,9):rng(1.2,2.3);
    const o=obj(r.asset,x,z,r.height,{type:'vehicle',role,dir,v:speed,cruiseSpeed:speed,laneX,react,avoidX:null,width:r.width,length:r.halfL*2,halfW:r.halfW,halfL:r.halfL,playerContact:false,lateralSpeed:0,noseYaw:dir===1?0:Math.PI,viewSector:null,ride:suspensionState()});
    traffic.push(o);return true;
  }
  function reset(role,p,continueLap=false){viewRole=role;viewCamera=null;if(!continueLap)flattenedSleepers.clear();populate();shuffle();spawnTimer=6.6;elapsed=0;nextDirection=1;passCount=0;if(role==='beachgoer'){spawn(p,-1,21,true);spawn(p,1,30);nextDirection=-1;spawnTimer=4.2}}
  function safeSpot(p,car){
    const basis=car?.x??p.x, side=p.x>=basis?1:-1;
    for(const n of [side*4,-side*4,side*6,-side*6,side*9,-side*9]){
      for(const dz of [0,2,-2,4,-4]){
        const point={x:clamp(p.x+n,.65,28.7),z:clamp(p.z+dz,-147,62)};
        if(Math.abs(point.x-basis)>2.8&&!blocked(point.x,point.z,0,.35,.35,true))return point;
      }
    }
    return {x:clamp(p.x+(p.x<15?5:-5),.65,28.7),z:clamp(p.z+3,-147,62)};
  }
  function near(o,x,z,yaw,w,l){
    const dx=o.x-x,dz=o.z-z,s=Math.sin(yaw),c=Math.cos(yaw);
    return Math.abs(dx*c+dz*s)<w+o.radius&&Math.abs(dx*s-dz*c)<l+o.radius;
  }
  function nearSleeper(o,x,z,yaw,r){
    // Test the vehicle against the oriented footprint of the human, not the
    // full towel. All three vehicles can make contact from any approach.
    const id=o.kind.slice(-1),tex=textures['sleep-body-'+id];
    const len=o.sleepBody?.geometry.parameters.height??o.blanketLength*(id==='2'?.72:.83);
    const width=o.sleepBody?.geometry.parameters.width??len*(tex?tex.image.width/tex.image.height:.43);
    const a=o.blanketAngle,dx=o.x-x,dz=o.z-z;
    const u=[Math.cos(yaw),Math.sin(yaw)],v=[Math.sin(yaw),-Math.cos(yaw)];
    const b=[Math.cos(a),-Math.sin(a)],d=[Math.sin(a),Math.cos(a)];
    const dot=(m,n)=>m[0]*n[0]+m[1]*n[1];
    return [u,v,b,d].every(axis=>{
      const vehicle=r.halfW*Math.abs(dot(axis,u))+r.halfL*Math.abs(dot(axis,v));
      const human=width*.5*Math.abs(dot(axis,b))+len*.5*Math.abs(dot(axis,d));
      return Math.abs(dx*axis[0]+dz*axis[1])<vehicle+human;
    });
  }
  function blocked(x,z,yaw,w,l,includeVehicles=false){
    if(units.some(o=>!o.hidden&&!o.broken&&o.type!=='swim'&&near(o,x,z,yaw,w,l)))return true;
    return includeVehicles&&traffic.some(o=>near(o,x,z,yaw,w+o.halfW,l+o.halfL));
  }
  function trafficBlocked(x,z,yaw,w,l){return units.some(o=>(o.type==='family'||o.type==='build'||o.type==='diggers')&&near(o,x,z,yaw,w,l))}
  function seatGear(o){
    if(o.type!=='seat')return;
    const single=o.kind==='npc-seat1';
    if(!o.gear)o.gear=add(single?'seat1-empty':'prop-chairs',o.homeX,o.homeZ,single?o.baseH:2.15,{type:'prop',radius:1.2});
    o.gear.hidden=false;
    if(single){o.seatStanding=true;o.seatRise=0;o.seatReturn=0;}
  }
  function crushGear(x,z,yaw,r,byPlayer){
    for(const o of units){
      if(o.type!=='prop'||o.hidden||o.broken||!near(o,x,z,yaw,r.halfW,r.halfL))continue;
      if(o.ghostChair){
        o.broken=true;o.image='ghost-chair';o.h=.28;o.width=1.14;o.y=.019;
        if(byPlayer)notice('Rental chair knocked over');
        continue;
      }
      o.broken=true;o.image=o.kind==='prop-tent'?'gear-tent':o.kind==='seat1-empty'?'seat1-empty':'gear-umbrella';
      o.h=.39;o.width=2.45;o.y=.019;
      if(byPlayer)notice(o.kind==='prop-tent'?'Canopy collapsed':'Beach gear knocked over');
    }
  }
  function playerContact(x,z,yaw,r,v){
    crushGear(x,z,yaw,r,true);
    contactPeople(x,z,yaw,r,true);
  }
  function contactPeople(x,z,yaw,r,byPlayer){
    // Use the same adult-only, non-graphic knockdown on a vehicle's actual
    // footprint in both driver and walking modes. Traffic does not award
    // player notices or add impact marks, and families and football players evade.
    for(const o of units){
      if(o.type==='sleeper'){
        if(!o.hidden&&!o.flattened&&nearSleeper(o,x,z,yaw,r)){
          o.flattened=true;flattenedSleepers.add(o.sleepKey);display(o);
          if(byPlayer)notice('Sleeping beachgoer flattened!');
        }
        continue;
      }
      if(o.hidden||o.type==='swim'||o.type==='prop'||!near(o,x,z,yaw,r.halfW,r.halfL))continue;
      if(o.type==='diggers'){
        o.dodgeX=clamp(Math.max(o.homeX+2.0,x+r.halfW+2.5),6.0,28.25);
        o.x=o.dodgeX;o.forceDodge=2.6;continue;
      }
      if(o.type==='football-player'){
        const side=o.x<x?-1:1;
        o.dodgeX=clamp(x+side*(r.halfW+1.0),-.85,28.3);
        o.x=o.dodgeX;o.forceDodge=2.2;continue;
      }
      const side=(o.x-x)*Math.cos(yaw)+(o.z-z)*Math.sin(yaw);
      const sign=side<-.1?-1:1;
      const move=r.halfW+o.radius+.8;
      let outX=clamp(x+Math.cos(yaw)*sign*move,.65,28.4),outZ=clamp(z+Math.sin(yaw)*sign*move,-147,62);
      if(near({x:outX,z:outZ,radius:o.radius},x,z,yaw,r.halfW,r.halfL)){outX=clamp(x-Math.cos(yaw)*sign*move,.65,28.4);outZ=clamp(z-Math.sin(yaw)*sign*move,-147,62)}
      if(o.type==='family'||o.type==='build'){
        // Family groups always clear the path instead of receiving an impact.
        o.x=outX;o.z=outZ;o.panic=4;o.escapeX=clamp(x+(x>21?-1:1)*7,.8,28.2);o.escapeZ=outZ;continue;
      }
      if(o.immune>0)continue;
      seatGear(o);o.hit=5.2;o.hitByTraffic=!byPlayer;if(o.type==='measure-officer')o.line.visible=false;if(o.type==='measure-guests'){const officer=units.find(q=>q.measureGuests===o);if(officer)officer.line.visible=false;}o.immune=7.1;o.hitFromX=o.x;o.hitFromZ=o.z;
      // Set the prone footprint just beside the vehicle rather than leaving it obscured beneath it.
      o.hitToX=outX;o.hitToZ=outZ;o.hitYaw=yaw;o.panic=5.5;
      o.escapeX=clamp(x+(x>21?-1:1)*7,.8,28.2);o.escapeZ=outZ;
      if(byPlayer)notice(o.type==='activity'?'Leash inspection interrupted!':o.type==='security'?'Security guard knocked down!':'Beachgoer knocked down!');
    }
  }
  function crush(x,z,yaw,r,byPlayer){
    for(const c of castles){
      if(c.stage>=2||!near(c,x,z,yaw,r.halfW,r.halfL))continue;
      if(units.some(o=>o.type!=='swim'&&o.type!=='prop'&&Math.hypot(o.x-c.x,o.z-c.z)<2.5))continue;
      c.stage++;c.image=c.stage===1?'castle-damaged':'castle-flat';c.h=c.stage===1?.36:.12;
      c.width=.97;c.hitAt=elapsed;
      if(byPlayer)notice(c.stage===1?'Sandcastle crumbled!':'Sandcastle flattened!');
    }
  }
  // A walking player's foot contact changes only the sandcastle mesh/sprite.
  // No blocking, knockback or contact with nearby beachgoers is needed.
  function stepOnCastles(x,z){
    for(const c of castles){
      if(c.stage>=2||Math.hypot(c.x-x,c.z-z)>c.radius*.75+.22)continue;
      c.stage=2;c.image='castle-flat';c.h=.09;c.width=1.05;c.hitAt=elapsed;
      notice('Sandcastle flattened!');
    }
  }
  function update(dt,{player:p,role,yaw,v,state,camera,playerVulnerable=false,onPlayerHit,waterTime}){
    viewCamera=camera;viewRole=role;
    if(state==='pick'||state==='paused')dt=0;
    elapsed+=dt;waterTime=waterTime??elapsed;
    const threats=traffic.map(o=>({source:o,x:o.x,z:o.z,v:o.v,yaw:o.noseYaw??(o.dir===1?0:Math.PI),w:o.halfW}));
    if(role!=='beachgoer'&&state==='play'&&Math.abs(v)>.45)threats.push({source:'driver',x:p.x,z:p.z,yaw,v:Math.abs(v),w:roles[role].halfW});
    const viewX=camera.position.x-p.x,viewZ=camera.position.z-p.z,viewLen=Math.hypot(viewX,viewZ)||1;
    const rightX=viewZ/viewLen,rightZ=-viewX/viewLen;
    extras.update(dt,elapsed,threats,rightX,rightZ);
    // Four-direction sprite selection with a deadband: never show a front-facing
    // pose for somebody walking away from the camera, and don't flicker at angle boundaries.
    function face(o,dx,dz){
      const d=Math.hypot(dx,dz);
      if(d>.001){o.headingX=dx/d;o.headingZ=dz/d}
      if(!o.headingX&&!o.headingZ)return;
      const camX=camera.position.x-o.x,camZ=camera.position.z-o.z,camLen=Math.hypot(camX,camZ)||1;
      const dot=(o.headingX*camX+o.headingZ*camZ)/camLen;
      const horizontal=o.headingX*rightX+o.headingZ*rightZ;
      if(Math.abs(horizontal)>.16)o.sideFlip=horizontal<0;
      if(o.look==='front'&&dot>.54)o.look='front';
      else if(o.look==='back'&&dot<-.54)o.look='back';
      else o.look=dot>.76?'front':dot<-.76?'back':'side';
      o.flip=o.sideFlip;
    }
    function frame(cycle,phase,fallback){let k=cycle+'-'+(Math.floor(phase)%4+4)%4;return textures[k]?k:fallback}
    function adult(o){return Number(o.kind.match(/^npc-walk([1-6])$/)?.[1]||0)}
    function directed(o,cycle,phase,fallback){
      const variant=o.look==='side'?cycle:cycle+'-'+o.look;
      if(cycles.includes(variant)){o.flip=o.look==='side'?o.sideFlip:false;return frame(variant,phase,fallback)}
      o.flip=o.sideFlip;return frame(cycle,phase,fallback);
    }
    function gait(o,phase){
      const a=adult(o);
      if(o.type==='build'){o.h=1.78;return directed(o,o.panic>0?'builder-run':'builder-walk',phase,'npc-build')}
      if(o.type==='family'){o.h=o.baseH;const c=o.familyCycle||'family';return directed(o,c==='family'&&o.panic>0?'carry':c,phase,o.kind)}
      if(o.type==='fish'){o.h=o.castFishing?2.02:2.16;return directed(o,o.castFishing?'fisher2-walk':'fisher',phase,o.kind)}
      if(o.type==='seat'){o.h=1.76;return directed(o,o.kind==='npc-seat1'?'seat1-walk':'seat2-walk',phase,o.kind)}
      o.h=o.baseH;
      return directed(o,'walk'+(a||2),phase,o.kind);
    }
    function newRoute(o){
      let x,z;
      for(let k=0;k<6;k++){
        x=clamp(o.homeX+rng(-3.2,3.2),1.4,27.7);z=clamp(o.homeZ+rng(-7,7),-147,61);
        if(o.familyCycle&&o.familyCycle!=='family'){x=clamp(o.homeX+(o.x>o.homeX?-3.1:3.1),1.4,27.7);z=o.homeZ+rng(-.5,.5)}
        if(Math.hypot(x-o.x,z-o.z)>2)break;
      }
      o.route={x,z};o.routeWait=null;
    }
    for(const o of units){
      // A paused simulation retains the current animation frame rather than
      // switching to a mismatched still image.
      if(dt<=0){if(!o.ground?.visible)display(o);continue}
      if(o.oriented)o.oriented.visible=false;
      o.immune=Math.max(0,o.immune-dt);
      if(o.type==='sleeper'||o.ghostChair){display(o);continue}
      const mobile=['walk','family','build','fish','seat'].includes(o.type);
      if(o.line)o.line.visible=false;
      if(o.hit>0){
        o.hit=Math.max(0,o.hit-dt);
        const age=5.2-o.hit,fall=Math.min(1,age/.14),recover=o.hit<.34;
        o.x=T.MathUtils.lerp(o.hitFromX,o.hitToX,fall);
        o.z=T.MathUtils.lerp(o.hitFromZ,o.hitToZ,fall);
        face(o,o.hitToX-o.hitFromX,o.hitToZ-o.hitFromZ);
        o.h=o.baseH;o.width=undefined;o.y=.018;
        const inspection=o.type==='activity',guard=o.type==='security',measuring=o.type==='measure-officer'||o.type==='measure-guests',staticPerson=inspection||guard||measuring||o.type==='extra-scene-person'||o.type==='detector',a=adult(o),same=staticPerson?o.kind:gait(o,1);
        if(!recover){
          // A real horizontal plane, not a squashed upright billboard. Every adult
          // has a clearly visible ground footprint, even if new art lacks a prone pose.
          if(!o.ground){
            o.ground=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,alphaTest:.05,toneMapped:false,depthWrite:true,side:T.DoubleSide}));
            group.add(o.ground);
          }
          const prone=a>=1&&a<=3&&textures['flat-person'+a],tex=prone||textures[same]||textures[o.kind];
          if(tex){
            const ratio=tex.image.width/tex.image.height;
            o.ground.material.map=tex;o.ground.material.needsUpdate=true;
            o.ground.position.set(o.x,.037,o.z);
            o.ground.rotation.set(-Math.PI/2,0,prone?-o.hitYaw:-o.hitYaw+Math.PI/2);
            o.ground.scale.set(inspection?3.0:prone?2.0:1.87*ratio,inspection?3.0/ratio:prone?2.0/ratio:1.87,1);
            o.ground.visible=true;o.sprite.visible=false;if(o.shadow)o.shadow.visible=false;
            // A brief, small, stylized adult-only mark. No wounds or gore.
            if(!staticPerson&&!o.hitByTraffic&&!o.impactMark){
              o.impactMark=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x9c3737,transparent:true,opacity:.24,depthWrite:false}));
              o.impactMark.rotation.x=-Math.PI/2;group.add(o.impactMark);
            }
            if(!staticPerson&&!o.hitByTraffic&&o.impactMark){o.impactMark.position.set(o.x+.22,.028,o.z+.14);o.impactMark.scale.set(.30,.19,1);
            o.impactMark.material.opacity=.22*Math.max(0,1-age/2.9);o.impactMark.visible=age<2.9;}
          }
        }else{
          if(o.ground)o.ground.visible=false;if(o.impactMark)o.impactMark.visible=false;
          o.image=staticPerson?o.kind:a>=1&&a<=3?frame('stumble'+a,3,o.kind):same;
          o.h=o.baseH*(.45+.55*(1-o.hit/.34));display(o);
        }
        continue;
      }
      if(o.ground)o.ground.visible=false;if(o.impactMark)o.impactMark.visible=false;
      o.mat.rotation=0;o.sprite.center.set(.5,0);
      if(o.type==='extra-scene-person'||o.type==='football-player'||o.type==='detector'||o.type==='diggers'){display(o);continue}
      if(o.type==='measure-officer'){measureScene(o,waterTime);display(o);continue}
      if(o.type==='measure-guests'){o.x=o.homeX;o.z=o.homeZ;o.h=o.baseH;o.image=o.kind;o.flip=false;display(o);continue}
      if(o.type==='security'){o.x=o.homeX;o.z=o.homeZ;o.h=o.baseH;display(o);continue}
      if(o.type==='activity'){
        // The same owner, officer and retriever remain in place. A four-pose
        // ping-pong loop lets the officer adjust the leash and the dog wag/turn.
        o.x=o.homeX;o.z=o.homeZ;o.h=o.baseH;
        const leashFrame=[0,1,2,3,2,1][Math.floor(elapsed*2.1)%6];
        o.image='dog-inspection-'+leashFrame;o.flip=false;
        if(state==='play'){
          const close=Math.hypot(o.x-p.x,o.z-p.z)<8.5||traffic.some(q=>Math.hypot(o.x-q.x,o.z-q.z)<6.5);
          if(close&&!o.barked){o.barked=true;bark?.();}
          if(!close&&Math.hypot(o.x-p.x,o.z-p.z)>14)o.barked=false;
        }
        display(o);continue;
      }
      if(o.type==='prop'){display(o);continue}
      o.width=undefined;
      if(o.type==='swim'){
        const oldX=o.x,oldZ=o.z,stroke=o.waterActivity==='stroke';
        o.x=clamp(o.homeX+Math.sin(elapsed*o.rate+o.phase)*o.amplitudeX,-13.5,-1.15);
        o.z=clamp(o.homeZ+Math.sin(elapsed*o.rate*o.waterDirection+o.phase+1.8)*o.amplitudeZ,-148,63);
        o.y=.025+Math.sin(elapsed*1.9+o.phase)*.06;
        if(o.kind==='water-surfer'){o.y=.045+Math.sin(elapsed*1.8+o.phase)*.045;o.mat.rotation=.045*Math.sin(elapsed*1.4+o.phase);}
        if(stroke){o.step+=dt*4.1;face(o,o.x-oldX,o.z-oldZ);o.flip=o.sideFlip;o.image=frame(o.swimType,o.step,o.kind)}
        else{o.image=o.kind;o.flip=false}
        o.h=o.baseH;display(o);continue;
      }
      const wasPanic=o.panic>0;
      let threat=null,closest=Infinity;
      if(mobile)for(const t of threats){
        const dx=o.x-t.x,dz=o.z-t.z,d=Math.hypot(dx,dz);
        const familyProtected=o.type==='build'||o.type==='family';
        // Individual adults react at different distances, while families clear the corridor early.
        const reaction=familyProtected?11.5:t.source==='driver'?(o.reactDistance??=rng(1.4,5.8)):9;
        if(d<reaction&&Math.abs(dx)<5.4&&d<closest){closest=d;threat=t}
      }
      if(threat){
        if(!wasPanic||o.evadeSource!==threat.source||(closest<2.6&&Math.hypot(o.x-(o.escapeX??o.x),o.z-(o.escapeZ??o.z))<.4)){
          o.evadeSource=threat.source;
          o.escapeX=clamp(threat.x+(threat.x>21?-1:1)*7.3,.85,28.2);
          if(o.escapeX<1.8)o.escapeX=8.5;
          o.escapeZ=clamp(o.z+(o.z>threat.z?1:-1)*1.1,-147,62);
        }
        o.panic=3.4;
      }else o.panic=Math.max(0,o.panic-dt);
      if(wasPanic&&o.panic===0){o.route=null;o.evadeSource=null}
      let destX=o.homeX,destZ=o.homeZ,speed=.72;
      const wanders=o.type==='walk'||o.type==='family'||o.type==='seat'&&o.gear?.broken;
      if(wanders&&!o.panic){
        if(!o.route)newRoute(o);
        if(Math.hypot(o.x-o.route.x,o.z-o.route.z)<.10){
          if(o.routeWait===null)o.routeWait=rng(.4,1.3);
          o.routeWait-=dt;if(o.routeWait<=0)newRoute(o);
        }
        destX=o.route.x;destZ=o.route.z;speed=o.type==='family'?.97:1.20;
      }
      if(o.panic>0){destX=o.escapeX??o.x;destZ=o.escapeZ??o.z;speed=o.type==='fish'?2.05:o.type==='family'||o.type==='build'?3.25:2.48}
      if(mobile){
        const dx=destX-o.x,dz=destZ-o.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*speed);
        const moving=d>.075&&step>.0001;
        if(moving){
          // Keep the same single-chair beach setup and ease through three
          // matching stand-up poses before switching to her walking cycle.
          if(o.kind==='npc-seat1'&&!o.seatStanding&&Math.hypot(o.x-o.homeX,o.z-o.homeZ)<.15){
            o.seatRise=(o.seatRise||0)+dt;
            if(o.seatRise<.48){
              o.image='seat1-rise-'+Math.min(3,1+Math.floor(o.seatRise/.16));
              o.h=o.baseH;o.y=.018;o.flip=false;
              if(o.gear)o.gear.hidden=true;
              display(o);continue;
            }
          }
          seatGear(o);o.x+=dx/d*step;o.z+=dz/d*step;
          o.step+=step*(o.panic>0?3.3:4.15);face(o,dx,dz);
          o.y=.018+Math.abs(Math.sin(o.step*Math.PI/2))*(o.panic>0?.024:.012);
          o.image=gait(o,o.step);
        }else{
          o.y=.018;face(o,0,0);
          if(wanders||o.panic>0){
            // Hold a consistent pose from the same set while standing still.
            o.image=gait(o,1);
          }else{
            o.image=o.kind;o.h=o.baseH;o.flip=false;
            if(o.type==='seat'&&o.gear&&!o.gear.broken)o.gear.hidden=true;
            if(o.kind==='npc-seat1'&&o.seatStanding&&!o.gear?.broken){
              o.seatReturn=(o.seatReturn||0)+dt;
              if(o.seatReturn<.48)o.image='seat1-rise-'+Math.max(1,3-Math.floor(o.seatReturn/.16));
              else{o.seatStanding=false;o.seatReturn=0;o.seatRise=0;}
            }
          }
        }
      }
      if(o.castFishing&&!o.panic&&Math.hypot(o.x-o.homeX,o.z-o.homeZ)<.10){
        // Real line geometry from the rod's visible tip to the surf, with a gentle sag.
        o.image='fishing-cast-'+(Math.floor(elapsed*.85)%4);
        o.flip=rightX<0;o.h=2.06;o.sprite.center.set(o.flip?.28:.72,0);
        if(!o.line){
          o.line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(18),3)),new T.LineBasicMaterial({color:0x454b46,transparent:true,opacity:.77,depthWrite:false}));
          o.line.frustumCulled=false;group.add(o.line);
        }
        const a=o.line.geometry.attributes.position,d=o.flip?1:-1,rx=rightX*d,rz=rightZ*d;
        const tipX=o.x+rx*1.42,tipZ=o.z+rz*1.42,tipY=1.84;
        for(let j=0;j<6;j++){const u=j/5;a.setXYZ(j,T.MathUtils.lerp(tipX,-5.5,u),T.MathUtils.lerp(tipY,.08,u)-Math.sin(u*Math.PI)*.13,T.MathUtils.lerp(tipZ,o.z+.4,u))}
        a.needsUpdate=true;o.line.visible=true;
      }
      display(o);
    }
    if(role==='beachgoer'){
      const tick=state==='play'?dt:0;
      if(tick>0&&Math.abs(v)>.12)stepOnCastles(p.x,p.z);
      spawnTimer-=tick;
      if(spawnTimer<=0&&traffic.length<3){
        // Refill passing traffic every few seconds, alternating approaches.
        // Keep the active convoy small so the beach is not gridlocked.
        const dir=nextDirection;
        if(!traffic.some(q=>q.dir===dir&&(q.z-p.z)*dir>12)){if(spawn(p,dir,rng(22,31))){spawnTimer=rng(3.5,5.0);nextDirection=-dir}else{spawnTimer=1.1;nextDirection=-dir}}
        else{nextDirection=-dir;spawnTimer=1.2}
      }
      for(let i=traffic.length-1;i>=0;i--){
        const o=traffic[i],r=roles[o.role],baseHeading=o.dir===1?0:Math.PI;
        const ahead=(o.z-p.z)*o.dir, lateral=Math.abs(o.x-p.x);
        // Driver reactions differ, but lane changes are gradual and occur
        // only while the tires are rolling. No instant sideways shuffling.
        if(tick>0&&o.react>0&&o.avoidX===null&&ahead>0&&ahead<o.react&&lateral<o.halfW+.6){
          const sign=o.x>=p.x?1:-1;
          o.avoidX=laneClamp(o.x+sign*2.25);
          if(Math.abs(o.avoidX-p.x)<o.halfW+.9)o.avoidX=laneClamp(o.x-sign*2.25);
        }
        if(ahead<-6)o.avoidX=null;
        const opponents=traffic.filter(q=>q!==o&&q.dir!==o.dir&&(o.z-q.z)*o.dir>-8&&(o.z-q.z)*o.dir<36);
        if(opponents.length)o.meetingLane=patrolLane(o.dir);
        else o.meetingLane=null;
        const targetX=o.meetingLane??o.avoidX??o.laneX;
        let desired=o.cruiseSpeed;
        for(const q of traffic){
          if(q===o||Math.abs(q.x-o.x)>q.halfW+o.halfW+.16)continue;
          const gap=(o.z-q.z)*o.dir-o.halfL-q.halfL;
          if(gap<-.1||gap>12)continue;
          const safe=q.dir===o.dir?Math.max(0,q.v+gap*.65-.95):Math.max(0,gap*1.6);
          desired=Math.min(desired,safe);
        }
        for(const q of units){
          if(q.type!=='family'&&q.type!=='build'&&q.type!=='diggers')continue;
          const gap=(o.z-q.z)*o.dir-o.halfL-q.radius;
          if(gap>0&&gap<4.5&&Math.abs(q.x-o.x)<o.halfW+q.radius+.15)desired=Math.min(desired,gap*1.45);
        }
        const oldX=o.x,oldZ=o.z;
        if(tick>0){
          const faceToFace=opponents.find(q=>{
            const gap=(o.z-q.z)*o.dir-o.halfL-q.halfL;
            return gap>=-o.halfL-q.halfL&&gap<2.6&&Math.abs(q.x-o.x)<q.halfW+o.halfW+.36;
          });
          const mayRetreat=faceToFace&&!faceToFace.reversing&&roomBehind(o)&&(!roomBehind(faceToFace)||o.dir===-1||(faceToFace.stalledFor??0)<.6);
          if(!o.reversing&&mayRetreat&&(o.stalledFor??0)>1.1&&(o.reverseCooldown??0)<=elapsed){
            o.reversing=true;o.reverseStartZ=o.z;o.reverseSpeed=0;o.reverseUntil=elapsed+4.6;o.v=0;o.lateralSpeed=0;
          }
          if(o.reversing){
            // Back up slowly on a curved path, not a sideways translation.
            // Give the opposite driver room to reach their passing lane.
            const target=patrolLane(o.dir);
            o.reverseSpeed=Math.min(1.55,(o.reverseSpeed??0)+tick*1.8);
            const dx=clamp((target-o.x)*1.5,-o.reverseSpeed*.30,o.reverseSpeed*.30)*tick;
            const nx=laneClamp(o.x+dx),nz=o.z+o.dir*o.reverseSpeed*tick;
            const reverseYaw=baseHeading+Math.atan2(-(nx-o.x)*o.dir,Math.max(.0001,Math.abs(nz-o.z)));
            if(!carConflict(o,nx,nz)&&!trafficBlocked(nx,nz,reverseYaw,o.halfW+.03,o.halfL+.04)){
              o.x=nx;o.z=nz;o.noseYaw=baseHeading+wrapAngle(reverseYaw-baseHeading)*(1-Math.exp(-tick*8))+wrapAngle(o.noseYaw-baseHeading)*Math.exp(-tick*8);
            }else{o.reverseSpeed=0;}
            if(elapsed>=o.reverseUntil||(Math.abs(o.z-o.reverseStartZ)>2.8&&Math.abs(o.x-target)<.20)){
              o.reversing=false;o.reverseCooldown=elapsed+1.7;o.reverseSpeed=0;o.stalledFor=0;
            }
          }else{
          // Smooth throttle/brake. Restrict lateral speed by forward speed
          // so a vehicle cannot rotate or "crab walk" while stationary.
          const accel=desired>o.v?2.0:4.4;
          o.v=Math.max(0,o.v+clamp(desired-o.v,-accel*tick,accel*tick));
          const maxLat=Math.min(1.55,o.v*.32);
          const desiredLat=clamp((targetX-o.x)*1.7,-maxLat,maxLat);
          o.lateralSpeed=clamp((o.lateralSpeed??0)+(desiredLat-(o.lateralSpeed??0))*(1-Math.exp(-tick*5.0)),-maxLat,maxLat);
          const nx=laneClamp(o.x+o.lateralSpeed*tick),nz=o.z-o.dir*o.v*tick;
          const yawTarget=baseHeading+Math.atan2((nx-o.x)*o.dir,Math.max(.0001,Math.abs(nz-o.z)));
          const proposedYaw=baseHeading+clamp(wrapAngle((o.noseYaw??baseHeading)-baseHeading)+wrapAngle(yawTarget-(o.noseYaw??baseHeading))*(1-Math.exp(-tick*8)),-.32,.32);
          const carAhead=carConflict(o,nx,nz);
          const crowded=trafficBlocked(nx,nz,proposedYaw,o.halfW+.03,o.halfL+.04);
          if(!crowded&&!carAhead){
            o.x=nx;o.z=nz;o.noseYaw=proposedYaw;
            if(Math.hypot(o.x-oldX,o.z-oldZ)>.001){crush(o.x,o.z,o.noseYaw,r,false);crushGear(o.x,o.z,o.noseYaw,r,false);contactPeople(o.x,o.z,o.noseYaw,r,false)}
          }else{
            // Stop before a real obstruction, never drift sideways without
            // moving longitudinally. Resume automatically when it clears.
            o.v=Math.max(0,o.v-5.0*tick);o.lateralSpeed=0;
          }
          o.stalledFor=Math.abs(o.z-oldZ)<tick*.40?(o.stalledFor??0)+tick:0;
          }
        }
        const heading=o.noseYaw??baseHeading;
        // A brief hit is detected at the actual car footprint, independent of the
        // player's movement. Recovery and invulnerability belong to the player.
        if(tick>0&&playerVulnerable&&!o.playerContact&&Math.hypot(o.x-oldX,o.z-oldZ)>.001&&near({x:p.x,z:p.z,radius:.32},o.x,o.z,heading,o.halfW,o.halfL)){
          o.playerContact=true;playerVulnerable=false;onPlayerHit?.(o,safeSpot(p,o));
        }
        if(o.z<-151||o.z>66||(o.z-p.z)*o.dir<-33||Math.abs(o.z-p.z)>85){dispose(o);traffic.splice(i,1);continue}
        const dz=camera.position.z-o.z,dx=camera.position.x-o.x;
        const moveX=o.x-oldX,moveZ=o.z-oldZ;
        o.wheelPhase+=(moveZ*o.dir>0?-1:1)*Math.hypot(moveX,moveZ)/(o.role==='lifeguard'?.32:.43);
        o.wheelFx.setPhase(o.wheelPhase);
        // The patrol's real travel heading determines what part of the
        // vehicle is visible. Five matching photographic angles with a
        // deadband prevent a head-on image from snapping to broadside.
        const fx=Math.sin(heading),fz=-Math.cos(heading),range=Math.hypot(dx,dz)||1;
        const dot=clamp((fx*dx+fz*dz)/range,-1,1),angle=Math.acos(dot);
        let sector=clamp(Math.round(angle/(Math.PI/4)),0,4);
        if(o.viewSector!==null&&o.viewSector!==undefined&&Math.abs(angle-o.viewSector*Math.PI/4)<Math.PI/8+.105)sector=o.viewSector;
        o.viewSector=sector;
        const keys=['front-'+o.role,'quarter-front-'+o.role,'side-'+o.role,'quarter-rear-'+o.role,r.asset];
        let key=keys[sector];
        // If a new image is still loading, use the corresponding old asset.
        if(!textures[key])key=sector===1?'front-'+o.role:sector===3?r.asset:key;
        const screenHeading=fx*rightX+fz*rightZ;
        if(Math.abs(screenHeading)>.10)o.sideFlip=screenHeading<0;
        o.flip=sector!==0&&sector!==4&&o.sideFlip;
        // Continuous projected body size instead of jumping between a
        // narrow head-on billboard and a full vehicle-length billboard.
        const width=Math.hypot(r.width*Math.cos(angle),r.halfL*2*Math.sin(angle));
        o.width=tick>0?T.MathUtils.lerp(o.width??width,width,1-Math.exp(-tick*10)):o.width??width;
        stepRide(o.ride,o.x,o.z,heading,r,tick);
        o.y=.018+o.ride.heave;o.mat.rotation=-dot*o.ride.roll+screenHeading*o.ride.pitch;
        o.h=r.height;display(o,key);
      }
    }else if(Math.abs(v)>.5&&dt>0)crush(p.x,p.z,yaw,roles[role],true);
    for(const c of castles){if(c.stage===1&&elapsed-c.hitAt>1.1){c.image='castle-flat';c.stage=2;c.h=.09;c.width=1.05}display(c)}
  }
  return {reset,update,blocked,playerContact,safeSpot};
}
