// Extended preview beach: real 3D terrain, waves, and sloping dunes.
import {batchStaticMeshes} from './vehicle-batching.js';
import {createDigHole,DIG_SITE} from './beach-hole.js';
export function createV2World(T,renderer){
const scene=new T.Scene();scene.background=new T.Color(0x9ed6e8);scene.fog=new T.FogExp2(0xc8e3e9,.0085);
const loader=new T.TextureLoader();
const sandTex=loader.load('/assets/dry-sand.webp');sandTex.colorSpace=T.SRGBColorSpace;sandTex.wrapS=sandTex.wrapT=T.RepeatWrapping;sandTex.repeat.set(72,150);sandTex.anisotropy=8;
const grassSand=new T.MeshStandardMaterial({map:sandTex,color:0xf3e8d7,roughness:.96,bumpMap:sandTex,bumpScale:.022});
const base=new T.Mesh(new T.PlaneGeometry(90,240,2,2).rotateX(-Math.PI/2),grassSand);base.position.set(23,-.016,-35);base.receiveShadow=true;scene.add(base);
const sun=new T.DirectionalLight(0xfff0dc,2.3);sun.position.set(-13,19,-7);sun.target.position.set(9,0,0);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<700?1024:2048,innerWidth<700?1024:2048);sun.shadow.camera.left=-24;sun.shadow.camera.right=24;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-24;sun.shadow.camera.near=2;sun.shadow.camera.far=86;sun.shadow.bias=-.00018;sun.shadow.normalBias=.02;scene.add(sun,sun.target,new T.HemisphereLight(0xc7e7ff,0xe7d4b3,1.35));
const skyTex=loader.load('/assets/sky.webp',()=>{skyTex.mapping=T.EquirectangularReflectionMapping;skyTex.colorSpace=T.SRGBColorSpace;scene.background=skyTex;try{const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(skyTex).texture;scene.environmentIntensity=.5;pmrem.dispose()}catch{}});skyTex.colorSpace=T.SRGBColorSpace;skyTex.mapping=T.EquirectangularReflectionMapping;
const surfacesReady={value:0};const surfaces=loader.load('/assets/surfaces.webp',()=>surfacesReady.value=1);surfaces.colorSpace=T.NoColorSpace;surfaces.anisotropy=8;let timer={value:0};
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.27*n(p*2.11)+.13*n(p*4.23)+.06*n(p*8.5);}
`;
const waterMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:timer,atlas:{value:surfaces}},vertexShader:`
varying vec3 w;uniform float time;void main(){w=(modelMatrix*vec4(position,1.)).xyz;float a=smoothstep(1.,6.,-w.x);w.y+=a*(.045*sin(w.x*1.54+time*1.65+w.z*.123)+.022*sin(w.z*.45+w.x*2.4+time*2.1));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`
varying vec3 w;uniform float time;uniform sampler2D atlas;
${noise}
void main(){
vec2 p=w.xz;float edge=p.x-.28*sin(time*1.30+p.y*.28)-.13*sin(time*.8+p.y*.79)-.22*fb(p*1.2);
float wave=p.x*1.62+time*1.95+.4*sin(p.y*.18)+1.22*fb(p*.35);
float ripple=fb(p*vec2(3.2,4.6)+vec2(time*.17,time*.13));
vec2 uv=fract(p*.21+vec2(time*.057,time*.008)+.018*vec2(sin(wave),cos(wave)));
vec3 tex=texture2D(atlas,vec2(.007,.007)+uv*.486).rgb;
vec3 shallow=mix(vec3(.51,.83,.74),vec3(.035,.39,.48),smoothstep(0.,33.,-p.x));
vec3 col=mix(shallow,tex*vec3(.86,1.03,1.015),.48*(1.-smoothstep(10.,50.,-p.x)));
col+=(ripple-.5)*.13+.06*sin(wave);
float crest=sin(wave-.45);float lace=smoothstep(.30,.74,fb(p*vec2(6.,10.)+time*.1));
float roll=smoothstep(.88,.99,crest)*smoothstep(.6,2.5,-edge)*(1.-smoothstep(7.,18.,-edge));
float wash=1.-smoothstep(.022,.25,abs(edge+.15*fb(p*4.)));
float foam=clamp((roll*.7+wash*1.2)*(.48+.72*lace),0.,1.);
col=mix(col,vec3(.99,.995,.98),foam);
col+=pow(max(0.,sin(p.x*8.+ripple*14.+time*1.8)),22.)*smoothstep(.68,.96,ripple)*.25;
col=mix(col,vec3(.72,.86,.90),smoothstep(50.,220.,length(w-cameraPosition))*.9);
float alpha=1.-smoothstep(.02,.45,edge);if(alpha<.01)discard;gl_FragColor=vec4(col,alpha);
}`});
const geom=new T.PlaneGeometry(130,280,130,240).rotateX(-Math.PI/2);const water=new T.Mesh(geom,waterMat);water.position.set(-64,.02,-35);water.renderOrder=1;scene.add(water);
const wet=new T.Mesh(new T.PlaneGeometry(3.6,240).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xd9cdb8,map:sandTex,roughness:.75}));wet.position.set(.8,.001,-35);wet.receiveShadow=true;scene.add(wet);
// Low sculpted dunes and actual clumps of coastal grass. These are a neutral
// backdrop for the asset test, not the final beach environment upgrade.
let duneGeo=new T.PlaneGeometry(25,240,65,180).rotateX(-Math.PI/2);let dpos=duneGeo.attributes.position;
for(let i=0;i<dpos.count;i++){let x=dpos.getX(i),z=dpos.getZ(i),ridge=Math.max(0,1-Math.abs(x+1)/9.4),height=Math.pow(ridge,1.55)*(2.6+.38*Math.sin(z*.25)+.19*Math.sin(z*.8));dpos.setY(i,height-.025)}
duneGeo.computeVertexNormals();const dunetex=sandTex.clone();dunetex.repeat.set(18,150);const dunes=new T.Mesh(duneGeo,new T.MeshStandardMaterial({map:dunetex,color:0xe4dfc7,roughness:.95}));dunes.position.set(27,0,-35);dunes.receiveShadow=true;scene.add(dunes);
let randSeed=71;function rand(){randSeed=(randSeed*1664525+1013904223)>>>0;return randSeed/4294967296}
const blades=new T.BufferGeometry(),bp=[],bi=[];for(let k=0;k<1700;k++){let x=20+rand()*13,z=-144+rand()*218,local=x-27;let ridge=Math.max(0,1-Math.abs(local+1)/9.4),y=Math.pow(ridge,1.55)*(2.6+.38*Math.sin((z+35)*.25)+.19*Math.sin((z+35)*.8));if(y<.12)continue;
 for(let j=0;j<6;j++){let a=rand()*Math.PI*2,h=.19+rand()*.32,r=.045+rand()*.13,b=bp.length/3;bp.push(x-.012*Math.sin(a),y,z+.012*Math.cos(a),x+.012*Math.sin(a),y,z-.012*Math.cos(a),x+Math.cos(a)*r,y+h,z+Math.sin(a)*r);bi.push(b,b+1,b+2)}
}blades.setAttribute('position',new T.Float32BufferAttribute(bp,3));blades.setIndex(bi);blades.computeVertexNormals();const grasses=new T.Mesh(blades,new T.MeshStandardMaterial({color:0x7f9063,side:T.DoubleSide,roughness:1}));scene.add(grasses);

// The two-foot dig site has a true cutout in the dry sand, not a dark decal.
grassSand.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 digWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\ndigWorld=(modelMatrix*vec4(position,1.)).xyz;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 digWorld;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length((digWorld.xz-vec2(4.08,-66.5))/vec2(1.03,1.16))<1.0) discard;');
};
grassSand.customProgramCacheKey=()=> 'v2-dig-cut-v1';
scene.add(createDigHole(T,surfaces,surfacesReady));
// Photographic coastal houses sit beyond the actual terrain and sea oats.
const coast=loader.load('/assets/dunes.webp');coast.colorSpace=T.SRGBColorSpace;coast.anisotropy=8;
const houseMat=new T.MeshBasicMaterial({map:coast,transparent:true,alphaTest:.06,side:T.DoubleSide,depthWrite:true,toneMapped:false});
for(let z=-135;z<80;z+=51){const panel=new T.Mesh(new T.PlaneGeometry(54,18),houseMat);panel.rotation.y=-Math.PI/2;panel.position.set(35,10,z);scene.add(panel)}
// Genuine boardwalk geometry leading from the houses over the dunes.
const wood=new T.MeshStandardMaterial({color:0x9d9a88,roughness:.95}),rail=new T.MeshStandardMaterial({color:0xc4bdac,roughness:.95});
const boardwalks=new T.Group();
function box(parent,w,h,d,x,y,z,m=wood){const p=new T.Mesh(new T.BoxGeometry(w,h,d),m);p.position.set(x,y,z);p.castShadow=true;p.receiveShadow=true;parent.add(p);return p}
function bar(parent,a,b,r,m=rail){const direction=new T.Vector3().subVectors(b,a),p=new T.Mesh(new T.BoxGeometry(r,direction.length(),r),m);p.position.copy(a).addScaledVector(direction,.5);p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());p.castShadow=true;parent.add(p)}
for(const z of [-8,-45,-77]){
 const g=new T.Group();g.position.z=z;boardwalks.add(g);
 const points=[];for(let i=0;i<=33;i++){let x=16.5+i*.52,y=Math.min(2.85,.075+i*.13);box(g,.49,.095,1.65,x,y,0);points.push([x,y]);if(i%4===0){for(const side of [-1,1]){box(g,.105,y+.95,.105,x,(y+.95)/2,side*.82,rail);if(i>0){let [px,py]=points[i-4];bar(g,new T.Vector3(px,py+.90,side*.82),new T.Vector3(x,y+.90,side*.82),.075);bar(g,new T.Vector3(px,py+.45,side*.82),new T.Vector3(x,y+.45,side*.82),.045)}}}}
}
for(const g of boardwalks.children)batchStaticMeshes(T,g);scene.add(boardwalks);
function update(t,position){
 timer.value=t;
 const z=position.z-6;sun.position.set(-13,19,z-7);sun.target.position.set(8,0,z);
}
return {scene,update,boardwalks,loader,clock:timer};
}
