// Animate only the photographed tires and hubs, keeping the original vehicle
// silhouettes, lettering and body art fixed. Coordinates are normalized image
// positions with top-left origin; front/rear views scroll the visible tread,
// side views rotate the actual hub texture within its ellipse.
const layouts={
  pickup:{mode:1,a:[.106,.904,.063,.071],b:[.896,.904,.065,.071]},
  code:{mode:1,a:[.083,.939,.055,.046],b:[.914,.939,.058,.046]},
  lifeguard:{mode:1,a:[.132,.846,.092,.119],b:[.876,.846,.092,.119]},
  'front-sheriff':{mode:1,a:[.124,.913,.054,.055],b:[.876,.913,.054,.055]},
  'front-code':{mode:1,a:[.147,.934,.050,.045],b:[.851,.934,.050,.045]},
  'front-lifeguard':{mode:1,a:[.156,.838,.076,.117],b:[.862,.838,.076,.117]},
  'quarter-front-sheriff':{mode:2,a:[.107,.649,.043,.118],b:[.567,.841,.065,.141]},
  'quarter-rear-sheriff':{mode:2,a:[.529,.830,.063,.140],b:[.911,.651,.047,.108]},
  'quarter-front-code':{mode:2,a:[.104,.648,.043,.119],b:[.559,.838,.063,.139]},
  'quarter-rear-code':{mode:2,a:[.528,.834,.061,.139],b:[.910,.650,.045,.104]},
  'quarter-front-lifeguard':{mode:2,a:[.110,.757,.073,.107],b:[.604,.858,.084,.117]},
  'quarter-rear-lifeguard':{mode:2,a:[.420,.858,.090,.118],b:[.882,.744,.065,.107]},
  'side-sheriff':{mode:2,a:[.204,.786,.051,.099],b:[.812,.786,.049,.099]},
  'side-code':{mode:2,a:[.216,.774,.049,.095],b:[.837,.774,.048,.095]},
  'side-lifeguard':{mode:2,a:[.214,.780,.092,.116],b:[.814,.780,.090,.116]}
};
const wheelShader=`
#ifdef USE_MAP
uniform float rollingMode;
uniform float rollingAngle;
uniform vec4 rollingA;
uniform vec4 rollingB;

vec4 rollingPatch(vec2 uv,vec4 box,vec4 original){
  vec2 center=box.xy;
  vec2 radius=max(box.zw,vec2(.001));
  vec2 q=(uv-center)/radius;
  if(rollingMode>1.5){
    float edge=1.-smoothstep(.75,1.,length(q));
    if(edge<=0.)return original;
    float c=cos(rollingAngle),s=sin(rollingAngle);
    vec2 q2=mat2(c,s,-s,c)*q;
    // The actual photographed spokes rotate; nothing outside the hub moves.
    return mix(original,texture2D(map,center+q2*radius),edge);
  }
  float edge=1.-smoothstep(.67,1.,max(abs(q.x),abs(q.y)));
  if(edge<=0.)return original;
  // Scroll the visible tire tread upwards for forward motion. Two offset
  // samples crossfade at the repeat boundary to avoid a hard jump.
  float progress=rollingAngle*.63661977;
  float a=fract(progress);
  float b=fract(progress+.5);
  float yy1=fract((q.y+1.)*.5-a)*2.-1.;
  float yy2=fract((q.y+1.)*.5-b)*2.-1.;
  vec4 tex1=texture2D(map,center+vec2(q.x,yy1)*radius);
  vec4 tex2=texture2D(map,center+vec2(q.x,yy2)*radius);
  float blend=1.-abs(a*2.-1.);
  return mix(original,mix(tex1,tex2,blend),edge*.87);
}
vec4 rollingVehicleSample(vec2 uv){
  vec4 color=texture2D(map,uv);
  if(rollingMode<.5)return color;
  color=rollingPatch(uv,rollingA,color);
  return rollingPatch(uv,rollingB,color);
}
#endif
`;
export function attachRollingWheels(T,material){
  const mode={value:0},angle={value:0},a={value:new T.Vector4()},b={value:new T.Vector4()};
  let active=null;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{rollingMode:mode,rollingAngle:angle,rollingA:a,rollingB:b});
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+wheelShader)
      .replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','rollingVehicleSample( vMapUv )'));
  };
  material.customProgramCacheKey=()=> 'rolling-photo-wheels-v1';
  material.needsUpdate=true;
  return {
    setAsset(asset){
      if(active===asset)return;active=asset;
      const l=layouts[asset];mode.value=l?.mode||0;
      if(l){a.value.set(l.a[0],1-l.a[1],l.a[2],l.a[3]);b.value.set(l.b[0],1-l.b[1],l.b[2],l.b[3])}
    },
    setPhase(phase){angle.value=phase%(Math.PI*2)},
    get phase(){return angle.value},get mode(){return mode.value}
  };
}
