// Static photography environment. A small, mirrored camera pass is used
// only when the operator preview changes, never by the racing renderer.
export function photoStudio(T,scene,car,cam,renderer,canvas,host,quality,size,draw,release){
 const uniforms={
  mirror:{value:null}, reflected:{value:quality>0?1:0}, spread:{value:new T.Vector2()},
  origin:{value:cam.position}, basis:{value:new T.Matrix3()},lens:{value:new T.Vector2()},shift:{value:0}
 }
 const floor=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,
  vertexShader:`
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,.9999,1.);}
  `,
  fragmentShader:`
    uniform vec3 origin;
    uniform mat3 basis;
    uniform vec2 lens,spread;
    uniform sampler2D mirror;
    uniform float reflected,shift;
    varying vec2 st;
    void main(){
      vec3 ray=normalize(basis*vec3((st*2.-1.+vec2(shift,0.))*lens,-1.));
      vec2 floorPt=(origin+ray*(origin.y/max(.0001,-ray.y))).xz;
      float r=length(floorPt);
      float horizon=1.-smoothstep(-.13,.16,ray.y);
      float cloud=exp(-2.1*dot(st-vec2(.45,.7),st-vec2(.45,.7)));
      vec3 wall=mix(vec3(.078,.113,.169),vec3(.39,.476,.565),cloud);
      vec3 base=mix(wall*1.1,vec3(.148,.185,.235),horizon);
      if(ray.y<0.){
        vec2 p=abs(floorPt);
        float pool=exp(-.023*r*r)*smoothstep(.0,.12,-ray.y);
        base+=vec3(.234,.245,.249)*pool;
        float rim=abs(r-2.74);
        float aa=clamp(fwidth(r),.001,.03);
        base+=.046*(1.-smoothstep(.002,.009+aa,rim));
        base-=.064*(1.-smoothstep(.003,.014+aa,abs(r-2.757)));
        vec2 o=max(p-vec2(.57,1.90),vec2(0.));
        float penumbra=exp(-1.92*dot(o,o));
        float contact=exp(-8.2*dot(o,o));
        float wheel=abs(p.x-.724);
        vec2 edge=vec2(wheel*4.21,min(abs(floorPt.y+1.66),abs(floorPt.y-1.28))*4.7);
        float tires=exp(-dot(edge,edge));
        base*=1.-.35*penumbra-.45*contact;
        if(reflected>.5&&r<7.){
          vec2 uv=vec2(st.x,1.-st.y);
          vec2 d=spread*(.4+min(1.,max(0.,r-1.4))*2.);
          vec4 coat=.30*texture2D(mirror,uv);
          coat+=.175*(texture2D(mirror,uv+d)+texture2D(mirror,uv-d)+
             texture2D(mirror,uv+d*vec2(.6,-2.))+texture2D(mirror,uv-d*vec2(.6,-2.)));
          float a=.33*(1.-smoothstep(1.,4.,r));
          base=base*(1.-coat.a*a)+sqrt(max(coat.rgb,vec3(0.)))*a;
        }
        base*=1.-.76*tires;
        float dust=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
        base+=(dust-.5)*.014;
      }
      gl_FragColor=vec4(base,1.);
    }
  `
 }))
 floor.frustumCulled=false
 floor.renderOrder=-1000
 scene.add(floor)
 const reflected=quality>0?new T.WebGLRenderTarget(1,1,{depthBuffer:true}):null
 const mirrorCam=cam.clone(),target=new T.Vector3()
 // Paired points on the ends, wings and mirrors of the shell.
 const contour=[[.39,-2.32],[.68,-2.15],[.82,-1.94],[.85,-1.65],[.91,-.59],
   [.84,1.42],[.79,1.93],[.61,2.18],[.34,2.31]]
 // Each preset uses an independent aim point rather than cropping an image.
 const presets={
   hero:[-.90,.172,0,.646,0],
   nose:[-.18,.095,0,.675,0],
   profile:[-Math.PI/2,.088,0,.663,0],
   rear:[2.65,.146,0,.676,0],
   wheel:[-1.92,.076,-.768,.34,-1.658],
   lamp:[-.37,.135,-.286,.71,-2.19]
 }
 let yaw,pitch,shot='hero',zoom=1,panel=host,request=0,dead=false
 function choose(name){
  if(name==='in'||name==='out')zoom=T.MathUtils.clamp(zoom*(name==='in'?1.26:1/1.26),.78,2.6)
  else if(presets[name]){
   shot=name;zoom=1
   const [a,p,x,y,z]=presets[name]
   yaw=a;pitch=p;target.set(x,y,z)
  }
  schedule()
 }
 function render(){
  if(dead||!panel.isConnected||!panel.clientWidth||!panel.clientHeight)return
  size()
  const detail=shot==='wheel'||shot==='lamp'
  const portrait=shot==='hero'?T.MathUtils.clamp(1-cam.aspect,0,.48):0
  const heading=yaw+portrait*.82,tilt=pitch+portrait*.19
  const ca=Math.cos(heading),sa=Math.sin(heading),cp=Math.cos(tilt),sp=Math.sin(tilt)
  const depth=Math.abs(sa)*.88+Math.abs(ca)*2.29
  // Long lenses limit perspective distortion in close-up and portrait views.
  cam.fov=detail?30:26
  const f=Math.tan(cam.fov*Math.PI/360)
  let distance=(.804+sp*depth*.88)/f+.71*depth,shift=0
  if(detail)distance=Math.max(1.95,2.13/cam.aspect)
  else{
   // Centre the projected silhouette, accounting for perspective at either end.
   for(const [w,z] of contour)for(const x of [-w,w]){
    distance=Math.max(distance,Math.abs(x*ca+z*sa)/(cam.aspect*f*.94)+(x*sa-z*ca)*cp+.07)
   }
   let l=0,r=0
   for(const [w,z] of contour)for(const x of [-w,w]){
    const u=-(x*ca+z*sa)/((distance-(x*sa-z*ca)*cp)*cam.aspect*f)
    l=Math.min(l,u);r=Math.max(r,u)
   }
   shift=(l+r)*.5
  }
  uniforms.shift.value=shift
  cam.setViewOffset(cam.aspect,1,cam.aspect*shift*.5,0,cam.aspect,1)
  distance=Math.max(detail?.82:depth+.32,distance/zoom)
  cam.position.set(sa*cp*distance,sp*distance,-ca*cp*distance).add(target)
  cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  uniforms.basis.value.setFromMatrix4(cam.matrixWorld)
  uniforms.lens.value.set(cam.aspect*f,f)
  if(reflected){
    const scale=Math.min(.59,760/canvas.width,490/canvas.height)
    const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale))
    reflected.setSize(w,h)
    mirrorCam.copy(cam);mirrorCam.position.y*=-1
    mirrorCam.lookAt(target.x,-target.y,target.z)
    floor.visible=false
    renderer.setRenderTarget(reflected)
    try{renderer.render(scene,mirrorCam)}
    finally{renderer.setRenderTarget(null);floor.visible=true}
    uniforms.mirror.value=reflected.texture
    uniforms.spread.value.set(1/w,1/h)
  }
  draw()
 }
 function schedule(){
  if(!request)request=requestAnimationFrame(()=>{request=0;render()})
 }
 const fingers=new Map()
 function separation(){
  const [a,b]=fingers.values()
  return Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 canvas.onpointermove=e=>{
  const p=fingers.get(e.pointerId)
  if(!p)return
  const pinch=fingers.size>1,dist=pinch?separation():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(pinch)zoom=T.MathUtils.clamp(zoom*separation()/dist,.78,2.6)
  else{
   yaw+=dx*Math.PI/Math.max(200,canvas.clientWidth*.63)
   pitch=T.MathUtils.clamp(pitch+dy*.005,.015,.57)
   if(shot==='lamp'||shot==='wheel'){
    const a=presets[shot][0]
    yaw=T.MathUtils.clamp(yaw,a-.66,a+.68)
   }
  }
  schedule()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 function wheel(e){
  if(panel===host)return
  e.preventDefault()
  zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0014),.78,2.6)
  schedule()
 }
 canvas.addEventListener('wheel',wheel,{passive:false})
 const resize=new ResizeObserver(schedule)
 function mount(where=host){
  fingers.clear();panel=where
  resize.disconnect();panel.replaceChildren(canvas);resize.observe(panel)
  choose('hero')
 }
 mount()
 return {render,mount,choose,dispose(){
  dead=true;resize.disconnect();cancelAnimationFrame(request)
  canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null
  canvas.removeEventListener('wheel',wheel)
  reflected?.dispose();release(scene);canvas.remove()
 }}
}
