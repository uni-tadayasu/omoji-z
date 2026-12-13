// Curved optical inserts for the operator shell. Coordinates are in vehicle
// metres. Both lenses, recessed bezels and the high stop lamp share one draw.
export function addLamps(T,car,geo,quality=1){
 const pos=[],uv=[],lamp=[],idx=[]
 const point=(kind,s,u,v,rise=0)=>{
  if(kind===2)return [(u-.5)*.364,1.020+v*.014,1.682-v*.023+rise]
  if(kind===1){
   const x=.482+.064*v+(.146-.036*v)*u,y=.565+.20*v
   const z=2.244-.54*(x-.49)-(.14+1.5*(x-.49))*(y-.57)
   return [s*x,y,z+.012+.012*u+.007*v+.014*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+rise]
  }
  const x=.395-.017*v+(.28+.04*v)*u,y=.683+.011*u+(.114-.011*u)*v
  return [s*x,y,-(2.229-.405*(x-.38)-.06*(y-.74)+.019*u**6+rise)]
 }
 // Round over the cover and tuck its dark perimeter into the body shell.
 function lens(kind,s){
  const offset=lamp.length,n=kind===2?12:quality===0?24:48
  const rings=kind===2?[[1,0],[.9,.001],[.45,.001]]:[[1,-.042],[1,-.003],[.965,.001],[.915,.002],[.82,.001],[.6,.003],[.3,.005]]
  for(let j=0;j<=rings.length;j++){
   const [radius,dz]=rings[j]||[0,kind===2?.001:.005]
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n
    const curve=f=>Math.sign(f)*Math.abs(f)**(kind===2?.14:kind===1?.39:.285)
    const u=.5+.5*radius*curve(Math.cos(a)),v=.5+.5*radius*curve(Math.sin(a))
    pos.push(...point(kind,s,u,v,dz));uv.push(u,v);lamp.push(kind)
    if(j){
     const p=offset+(j-1)*n+i,q=offset+(j-1)*n+(i+1)%n
     if(s===(kind===0?-1:1))idx.push(p,q,p+n,q,q+n,p+n)
     else idx.push(p,p+n,q,q,p+n,q+n)
    }
   }
  }
 }
 for(const s of [-1,1]){lens(0,s);lens(1,s)}
 lens(2,1)
 function attribute(g,name,data,size){g.setAttribute(name,new T.Float32BufferAttribute(data,size))}
 const g=new T.BufferGeometry()
 attribute(g,'position',pos,3);attribute(g,'uv',uv,2);attribute(g,'kind',lamp,1)
 g.setIndex(idx)
 const uniforms={stopLight:{value:0},night:{value:0}}
 const vertexShader=`
  attribute float kind;
  varying vec2 st;
  varying float typeId;
  varying vec3 eye;
  void main(){
   st=uv; typeId=kind;
   eye=(modelViewMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*vec4(eye,1.);
  }`
 const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
  varying vec2 st;
  varying float typeId;
  varying vec3 eye;
  uniform float stopLight, night;
  float band(float d,float w){
   float aa=clamp(.45*fwidth(d),.001,.07);
   return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  float rim(vec2 p,float n){return pow(dot(pow(abs(p),vec2(n)),vec2(1.)),1./n);}
  void main(){
   vec2 p=st*2.-1.;
   float u=st.x,v=st.y;
   vec3 N=normalize(cross(dFdx(eye),dFdy(eye)));
   vec3 R=reflect(normalize(eye),N);
   float glint=smoothstep(.34,.7,R.y);
   vec3 chrome=mix(vec3(.26,.29,.34),vec3(.96,.98,1.),.42+.34*p.y+.22*sin(10.*p.y+R.x*2.));
   vec3 c;
   if(typeId>1.5){
    float dots=.88+.12*cos(170.*u);
    c=mix(vec3(.06,.045,.059),vec3(.2,.018,.025)+stopLight*vec3(.88,.18,.095)*dots,band(p.y,.61)*band(p.x,.965));
   }else if(typeId>.5){
    float d=rim(p,5.128);
    float strip=band(d-.742,.049)+.62*band(d-.558,.024);
    float prism=.5+.5*cos(84.*v);
    c=vec3(.41+.17*v+.09*prism,.022,.07);
    c+=vec3(.35,.03,.035)*band(d-.68,.17)+strip*vec3(.41,.19,.15);
    c+=vec3(.34,.25,.21)*band(v-.234,.03)*band(d,.68);
    c+=vec3(.38,.065,.03)*night*band(d-.74,.09);
    c+=vec3(.57,.14,.03)*stopLight*(.78+.22*prism)+stopLight*strip*vec3(.29,.25,.15);
    c=mix(c,vec3(.095,.026,.047),smoothstep(.824,.884,d));
    c=mix(c,chrome,band(d-.923,.032));
   }else{
    float d=rim(p,7.02);
    vec2 q=vec2((u-.751)*2.89,v-.511);
    float r=length(q);
    float core=1.-smoothstep(.03,.20,r);
    float bezel=band(r-.317,.032);
    float led=band(v-.18,.045)*band(u-.365,.235);
    vec2 jewel=vec2((u-.33)*2.8,v-.573);
    float cell=length(vec2(mod(jewel.x+.14,.28)-.14,jewel.y));
    c=vec3(.063,.082,.109)+vec3(.092,.115,.14)*v;
    c+=vec3(.43,.59,.75)*band(cell,.118)*band(jewel.x,.42);
    c+=vec3(.32)*band(cell,.057)*band(jewel.x,.42);
    c=mix(c,vec3(.09,.15,.25)+vec3(.13,.21,.30)*v+.5*band(r-.247,.017),band(r,.293));
    c+=vec3(.73,.88,1.)*(bezel+led+(.91+night)*core);
    c+=vec3(.43,.53,.64)*band(v-.81,.025)*band(u-.448,.33);
    c=mix(c,vec3(.042,.053,.063),smoothstep(.825,.89,d));
    c=mix(c,chrome,band(d-.92,.025));
   }
   c+=vec3(.12,.13,.14)*glint*(.8-.35*night);
   gl_FragColor=vec4(c*c,1.);
   #include <colorspace_fragment>
  }`})
 const shell=new T.Mesh(g,m)
 car.add(shell)
 if(quality>0){
  // Project soft halos from the actual lamp positions, depth-tested against
  // the car. No post-process, render targets, spot lights or texture reads.
  const halo=new T.BufferGeometry()
  const coords=[],ids=[],corners=[],tris=[]
  function flare(kind,s,x,y,w,h){
   const pt=point(kind,s,x,y,.018),k=ids.length
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    coords.push(...pt);corners.push(a*w,b*h,a,b);ids.push(kind)
   }
   tris.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(const s of [-1,1]){flare(0,s,.75,.51,.22,.146);flare(1,s,.52,.53,.233,.257)}
  flare(2,1,.5,.5,.26,.065)
  halo.setIndex(tris)
  attribute(halo,'position',coords,3);attribute(halo,'kind',ids,1);attribute(halo,'corner',corners,4)
  const bloom=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec4 corner;
    attribute float kind;
    varying vec2 st;
    varying float id;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     p.xy+=corner.xy;
     st=corner.zw;id=kind;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec2 st;
    varying float id;
    uniform float stopLight,night;
    void main(){
     float k=id>1.5?stopLight*.49:(id>.5?.035+night*.25+stopLight*.52:night*.63+.09);
     float a=max(0.,1.-length(st));
     gl_FragColor=vec4(id>.5?vec3(1.,.06,.025):vec3(.69,.85,1.),k*a*a);
    }`})
  car.add(new T.Mesh(halo,bloom))
 }
 return (brake,night)=>{
  uniforms.stopLight.value=brake?1:0
  uniforms.night.value=night?1:0
 }
}
