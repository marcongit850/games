// Bake immutable vehicle components into a small set of draw calls. Movable
// wheel, steering and suspension groups remain separate.
export function batchStaticMeshes(T,group){
  const buckets=new Map();
  for(const m of [...group.children]){
    if(!m.isMesh||m.isInstancedMesh||Array.isArray(m.material)||!m.geometry?.attributes?.position||m.material.transparent)continue;
    const key=[m.material.uuid,m.castShadow,m.receiveShadow,m.renderOrder].join(':');
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m);
  }
  for(const meshes of buckets.values()){
    if(meshes.length<2)continue;
    let vertices=0,indices=0;
    for(const m of meshes){vertices+=m.geometry.attributes.position.count;indices+=m.geometry.index?.count??m.geometry.attributes.position.count}
    const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3),uvs=new Float32Array(vertices*2),ix=new Uint32Array(indices);
    let vo=0,io=0;const v=new T.Vector3(),n=new T.Vector3(),normalMatrix=new T.Matrix3();
    for(const m of meshes){
      m.updateMatrix();normalMatrix.getNormalMatrix(m.matrix);
      const geo=m.geometry,p=geo.attributes.position,no=geo.attributes.normal,uv=geo.attributes.uv;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m.matrix);positions.set([v.x,v.y,v.z],(vo+i)*3);
        if(no)n.fromBufferAttribute(no,i).applyMatrix3(normalMatrix).normalize();else n.set(0,1,0);
        normals.set([n.x,n.y,n.z],(vo+i)*3);
        if(uv){uvs[(vo+i)*2]=uv.getX(i);uvs[(vo+i)*2+1]=uv.getY(i)}
      }
      if(geo.index){for(let i=0;i<geo.index.count;i++)ix[io++]=vo+geo.index.getX(i)}
      else for(let i=0;i<p.count;i++)ix[io++]=vo+i;
      vo+=p.count;
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setAttribute('uv',new T.BufferAttribute(uvs,2));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingSphere();
    const sample=meshes[0],combined=new T.Mesh(geo,sample.material);combined.name='Batched fixed surfaces';combined.castShadow=sample.castShadow;combined.receiveShadow=sample.receiveShadow;combined.renderOrder=sample.renderOrder;
    for(const m of meshes)group.remove(m);group.add(combined);
  }
}
