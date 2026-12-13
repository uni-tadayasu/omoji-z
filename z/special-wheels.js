// The scan bakes the wheels into the body. These concentric parts fit just
// outside its hub faces. All four wheels share one draw and a tiny PBR palette.
export function addWheels(T,car,geo,quality=1){
 const slices=[32,56,80][quality]||56, tau=Math.PI*2
 const pos=[],norm=[],uv=[],color=[],ix=[]
 // Rubber, mould lines, deep recesses, steel, wheel barrel, cut edges, spokes.
 const palette=[
  [0x14161b,.82,0],[0x242730,.71,.03],[0x090b0e,.66,.15],[0x343941,.61,.46],
  [0x232937,.35,.67],[0x8a96a3,.31,.68],[0xeff4fb,.22,.76],[0x99a4b5,.27,.66],
  [0x161b23,.23,.36],[0xe0e7f0,.21,.55]
 ]
 const tints=palette.map(([rgb])=>new T.Color(rgb))
 const properties=new T.DataTexture(Uint8Array.from(palette.flatMap(([,r,m])=>[255,r*255,m*255,255])),palette.length,1)
 properties.needsUpdate=true
 function vertex(p,n,m){
  pos.push(...p);norm.push(...n);uv.push((m+.5)/palette.length,.5);color.push(...tints[m].toArray())
  return pos.length/3-1
 }
 function quad(a,b,c,d,m){
  const v=new T.Vector3(...a),n=new T.Vector3(...b).sub(v).cross(new T.Vector3(...d).sub(v)).normalize().toArray()
  const i=vertex(a,n,m);vertex(b,n,m);vertex(c,n,m);vertex(d,n,m)
  ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 // A radial profile in millimetres. The last value selects the band material.
 function lathe(points,N=slices,x=0,y=0){
  for(let j=1;j<points.length;j++){
   const [r,z]=points[j-1],[R,Z,m]=points[j]
   const L=Math.hypot(R-r,Z-z)
   for(let i=0;i<N;i++){
    const u=Math.cos(tau*i/N),v=Math.sin(tau*i/N),n=[u*(z-Z)/L,v*(z-Z)/L,(R-r)/L]
    const a=vertex([x+r*u,y+r*v,z],n,m)
    vertex([x+R*u,y+R*v,Z],n,m)
    const b=i===N-1?a-2*i:a+2
    ix.push(a,a+1,b+1)
    if(r>0)ix.push(a,b+1,b)
   }
  }
 }
 lathe([[0,1],[104,1,2],[112,2,4],[183,2,3],[187,2,5],[191,1,2],[219,1,2],
   [219,21,4],[223,25,7],[226,24,5],[230,25,6],[234,20,4],[240,15,0],
   [251,16,0],[278,18,0],[291,15,0],[307,6,0],[316,-14,0],[318,-38,0]])
 if(quality){
  lathe([[248,17],[250,18,1],[252,17,0]])
  lathe([[283,17],[285,18,1],[287,17,0]])
  lathe([[188,3],[190,3,5],[195,3,4]])
  // Ventilation ports on the recessed rotor.
  for(let j=0;j<32;j++){
   const a=j*tau/32,r=j%2?158:174
   lathe([[0,3],[4,3,2]],6,r*Math.cos(a),r*Math.sin(a))
  }
 }
 // Eight paired, tapered spokes with milled facets and contrasting flanks.
 for(let j=0;j<8;j++){
  const angle=tau*j/8,cs=Math.cos(angle),sn=Math.sin(angle)
  const point=(x,y,z)=>[x*cs-y*sn,y*cs+x*sn,z]
  for(const side of [-1,1]){

   const a=point(54,9*side-9,15),b=point(219,30*side-17,23)
   const c=point(219,30*side+17,23),d=point(54,9*side+9,15)
   const l=point(54,9*side-6,17),u=point(219,30*side-11,26)
   const v=point(219,30*side+11,26),h=point(54,9*side+6,17)
   quad(l,u,v,h,side>0?7:5)
   quad(a,b,u,l,side>0?5:6);quad(h,v,c,d,side>0?6:5)
   quad([a[0],a[1],2],[b[0],b[1],2],b,a,4)
   quad(d,c,[c[0],c[1],2],[d[0],d[1],2],4)
  }
 }
 lathe([[0,26],[43,26,8],[45,27,6],[49,26,7],[53,22,5],[74,19,4],[80,13,7],[82,3,4]],slices/2)
 if(quality)for(let j=0;j<6;j++){
  const a=tau*j/6
  lathe([[0,23],[6,23,7],[8,21,5],[11,21,2]],8,64*Math.cos(a),64*Math.sin(a))
 }
 // Original Z monogram, raised above the enamel centre cap.
 quad([-23,13,27],[22,13,27],[27,22,27],[-19,22,27],9)
 quad([-25,-15,27],[-10,-15,27],[24,15,27],[9,15,27],9)
 quad([-27,-22,27],[19,-22,27],[23,-13,27],[-23,-13,27],9)
 const wheel=new T.BufferGeometry()
 wheel.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 wheel.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 wheel.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 wheel.setAttribute('color',new T.Float32BufferAttribute(color,3))
 wheel.setIndex(ix);wheel.scale(.001,.001,.001)
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,roughnessMap:properties,metalnessMap:properties})
 const set=new T.InstancedMesh(wheel,mat,4)
 wheel.addEventListener('dispose',()=>set.dispose())
 set.instanceMatrix.setUsage(T.DynamicDrawUsage)
 car.add(set)
 const hubs=[[-.804,.330,-1.659],[.810,.328,-1.659],[-.803,.332,1.278],[.811,.336,1.283]]
 const hub=new T.Object3D()
 function update(distance,steer=0){
  for(let i=0;i<hubs.length;i++){
   const [x,y,z]=hubs[i],side=Math.sign(x)
   hub.position.set(x,y,z)
   hub.rotation.set(0,side*Math.PI/2-(i<2?steer*.018:0),-side*distance/.318,'YXZ')
   hub.updateMatrix()
   set.setMatrixAt(i,hub.matrix)
  }
  set.instanceMatrix.needsUpdate=true
 }
 update(0)
 return update
}
