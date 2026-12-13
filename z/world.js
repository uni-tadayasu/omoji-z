// A rolling window of deterministic 144 m sections. No full-course mesh allocation.
const PI=Math.PI, {sin,cos,abs,min,max,floor}=Math
function rng(i){let n=(i+761)*457179|0;return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}
function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function randField(r){
  const v=Float32Array.from({length:65536},r)
  function line(x,y,t){return v[(x&255)+(y&255)*256]*(1-t)+v[((x+1)&255)+(y&255)*256]*t}
  return (x,y)=>{
    const X=floor(x),Y=floor(y)
    x-=X;y-=Y;x*=x*(3-2*x);y*=y*(3-2*y)
    return line(X,Y,x)*(1-y)+line(X,Y+1,x)*y
  }
}
const palettes={
 // zenith, horizon, low sun, far hills, nearby hills, fog, key light, lamp light
 dusk:['#152952','#ffd598','#ffa04a','#996875','#14283d','#8297ac','#ffe1c7','#ffab4a'],
 dawn:['#425589','#f9dcbe','#ff9a7a','#b6899c','#364968','#9babc6','#ffd9d3','#ffcb6d'],
 night:['#03091a','#355688','#91c0ff','#203354','#061123','#172842','#9bbdff','#ffb555'],
 day:['#2473c5','#f3f9ff','#ffffeb','#a5c4d8','#385e6b','#bfd7e5','#fffadb','#fff9db']
}
function backdrop(p,course,high){
  const {type,time}=course, r=rng(course.id+77), f=randField(r)
  const c=surface(high?3072:2048,high?768:512)
  c.scale(c.canvas.width/3072,c.canvas.height/768)
  // Cylindrical projection. One radian at the horizon is 489 units.
  const horizon=536,sun=1630+sin(course.id*13.47)*366
  const day=time==='day',night=time==='night',sea=type==='coast'
  const cy=horizon-(day?177:night?122:time==='dawn'?63:73)
  let g=c.createLinearGradient(0,0,0,horizon)
  g.addColorStop(0,p[0]);g.addColorStop(.49,p[0]);g.addColorStop(.82,day?'#65ace5':night?'#102140':'#616f90');g.addColorStop(1,p[1])
  c.fillStyle=g;c.fillRect(0,0,3072,768)
  g=c.createRadialGradient(sun,cy,0,sun,cy,day?192:night?155:372)
  g.addColorStop(0,'#ffffff');g.addColorStop(.11,p[2]+'dc');g.addColorStop(1,p[2]+'00')
  c.fillStyle=g;c.fillRect(0,0,3072,600)
  if(night){
    for(let i=0;i<2300;i++){
      c.fillStyle='rgba(246,249,255,'+r()*.65+')';c.fillRect(r()*3072,r()*460,1.3,1.3)
    }
  }
  c.fillStyle='#fffee8';c.beginPath();c.arc(sun,cy,night?12:15,0,PI*2);c.fill()
  const cc=surface(1536,256), pixels=cc.createImageData(1536,256)
  for(let y=0;y<256;y++)for(let x=0;x<1536;x++){
    const u=x*.014,v=y*.04
    const h=f(u,v)*.53+f(u*2.8,v*3.3)*.25+f(u*6.9,v*7)*.13+f(u*18,v*19)*.07+r()*.03
    const bright=(day?.7:night?.13:.18)+max(0,1-abs(x*2-sun)/225)*(night?.18:.48)+(night?.09:.44)*max(0,min(1,1-(h-.49)*7))
    const i=(x+y*1536)*4
    pixels.data[i]=bright*(night?120:240)
    pixels.data[i+1]=bright*(night?160:day?248:188)
    pixels.data[i+2]=bright*(night?215:day?255:148)+30
    pixels.data[i+3]=min(166,(h-.47)*1450)*min(1,y/44,(256-y)/44)
  }
  cc.putImageData(pixels,0,0);c.drawImage(cc.canvas,0,19,3072,512)
  const peaks=type==='alpine'?187:type==='pass'?114:sea?39:84
  for(let j=0;j<5;j++){
    c.fillStyle=j<2?p[3]:p[4]
    c.globalAlpha=j===0?.57:j===4?1:.35
    c.beginPath();c.moveTo(0,768)
    for(let x=0;x<=3072;x++){
      const n=f(x*.006,j*13)*.63+f(x*.022,j*9)*.24+f(x*.07,j*19)*.1+r()*.03
      const valley=.33+.67*min(1,abs(sun-x)/326)
      c.lineTo(x,horizon+9+j*8-peaks*(n*1.36+.2-j*.05)*valley)
    }
    c.lineTo(3072,768);c.fill()
  }
  c.globalAlpha=1
  if(sea){c.fillStyle=night?'#10233a':day?'#3388ad':'#526689';c.fillRect(0,horizon,3072,230)
    for(let i=0;i<4000;i++){c.fillStyle='rgba(221,246,255,'+r()*.22+')';c.fillRect(r()*3072,horizon+r()*75,r()*26,.8)}
  }
  return c.canvas
}
function asphalt(r){
  const c=surface(512,512),pixels=c.createImageData(512,512), n=randField(r)
  for(let i=0;i<262144;i++){
    const x=(i%512)/512,y=floor(i/512)/512
    pixels.data[i*4]=(r()*.64+r()*.36)*255
    pixels.data[i*4+1]=(n(x*8,y*8)*.48+n(x*24,y*24)*.26+n(x*64,y*64)*.18+r()*.08)*255
    pixels.data[i*4+2]=255;pixels.data[i*4+3]=255
  }
  c.putImageData(pixels,0,0);c.strokeStyle='#28372c9c'
  for(let i=0;i<9;i++){
    let x=r()*448+32,y=r()*384,a=r()*PI
    c.beginPath();c.moveTo(x,y)
    for(let j=0;j<32;j++){a+=(r()-.5)*1.43;c.lineTo(x+=cos(a)*4,y+=sin(a)*4)}
    c.lineWidth=r()*1.4+.3;c.stroke()
  }
  return c.canvas
}
// Tree atlas. Each crown is built from branch clusters so the sky breaks through.
function vegetation(r,alpine,day){
  const c=surface(1536,512)
  for(let k=0;k<6;k++){
    c.save();c.translate(k*256+128,0)
    const pine=k<3, green=day?1:.64
    c.fillStyle=day?'#372f22':'#141c24'
    c.beginPath();c.moveTo(-6,512);c.lineTo(0,45);c.lineTo(6,512);c.fill()
    const leaf=(x,y,s,b)=>{
      c.fillStyle=alpine&&y<313&&b>1.13?'#b7c8cf':'rgb('+[green*41*b,green*74*b,green*50*b+15].join(',')+')'
      c.beginPath();c.arc(x,y,s,0,PI*2);c.fill()
    }
    for(let j=0;j<130;j++){
      const y=pine?24+j*3.22:97+r()*238
      const w=pine?(y/4+4)*(.46+.52*r()):100*Math.sqrt(1-((y-216)/132)**2)
      const x=(pine?(r()>.5?1:-1):r()*2-1)*w
      c.strokeStyle='#172220';c.lineWidth=pine?2:3
      c.beginPath();c.moveTo(0,y+13);c.lineTo(x,y);c.stroke()
      const b=(.36+r()*.91)*(x>0?1.16:.86)
      for(let h=0;h<18;h++){
        const m=h/18, bx=pine?x*m:x+r()*30-15,by=pine?y+(r()-.5)*22+m*6:y+r()*84-42
        leaf(bx,by,3+r()*(pine?4:10),b*(h/32+.52))
        for(let l=0;l<4;l++){
          const dx=r()*24-12,dy=r()*37-16
          leaf(bx+dx,by+dy+abs(dx)*1.07,r()*2.9+.65,b*(1+r()*.58))
        }
      }
    }
    c.restore()
  }
  return c.canvas
}
function signs(course){
  const c=surface(1024,1024)
  for(let j=0;j<2;j++){
    c.save();c.translate(0,j*256)
    c.fillStyle='#151a24';c.fillRect(0,0,1024,256)
    c.fillStyle='#f7ba16';c.fillRect(0,6,1024,12);c.fillRect(0,238,1024,12)
    for(let y=0;y<6;y++)for(let x=0;x<5;x++)if((x+y)%2){
      c.fillStyle='#eeeeee'
      for(let i=0;i<2;i++)c.fillRect(i*844+x*36,20+y*36,36,36)
    }
    c.textAlign='center';c.fillStyle='white';c.font='italic 1000 151px Arial, sans-serif'
    c.fillText(j?'FINISH':'START',503,182);c.restore()
  }
  c.fillStyle='#161a20';c.fillRect(0,512,256,256)
  c.fillStyle='#ffc013';c.beginPath();c.moveTo(29,525);c.lineTo(130,525);c.lineTo(230,640)
  c.lineTo(130,755);c.lineTo(29,755);c.lineTo(138,640);c.fill()
  c.fillStyle='#10579b';c.fillRect(260,512,764,256)
  c.strokeStyle='white';c.lineWidth=6;c.strokeRect(268,522,746,236)
  c.fillStyle='white';c.textAlign='left';c.font='bold 86px sans-serif';c.fillText(course.name,303,634,546)
  c.font='bold 50px sans-serif';c.fillText('ROUTE '+(course.id+1).toString().padStart(3,'0'),309,711)
  c.font='bold 141px sans-serif';c.fillText('↑',868,679)
  const g=c.createRadialGradient(128,896,0,128,896,127)
  for(const [stop,opacity] of [[0,1],[.08,.92],[.22,.36],[.47,.13],[1,0]])g.addColorStop(stop,'rgba(255,255,255,'+opacity+')')
  c.fillStyle=g;c.fillRect(0,768,256,256)
  c.fillStyle='#f7bd18';c.fillRect(260,768,764,256);c.fillStyle='#111722'
  c.font='italic 900 130px Arial, sans-serif';c.fillText('OMOJI  Z',311,943,649)
  return c.canvas
}
function windows(r,day){
  const c=surface(512,512)
  c.fillStyle=day?'#9eabb6':'#1b2940';c.fillRect(0,0,512,512)
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    c.fillStyle=day?r()>.6?'#4a6b89':'#315679':r()>.71?r()>.37?'#fae4aa':'#aadeff':r()>.35?'#22314b':'#0f1930'
    c.fillRect(32*x+2,32*y+2,28,21);c.fillStyle='#0002';c.fillRect(x*32+13,y*32,2,32)
  }
  return c.canvas
}
// Painted lines are filtered in road space. The puddle, aggregate and fracture
// channels use different scales so the repeat length isn't apparent at speed.
function roadSurface(T,course,p,noise,rho){
  const rgb=h=>new T.Color(h).convertLinearToSRGB()
  const day=course.time==='day',night=course.time==='night',wet=course.wet
  return new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{
      tex:{value:noise}, wet:{value:+wet},dark:{value:day?0:night?1:.55},operatorBrake:{value:-1},
      fogTint:{value:rgb(p[5])},density:{value:rho},
      lightTint:{value:rgb(p[7])},finish:{value:course.length},
      player:{value:new T.Vector2()},rivals:{value:Array.from({length:3},()=>new T.Vector2(0,-100))},sun:{value:.192+sin(course.id*13.47)*.75}
    },
    vertexShader:`
      varying vec2 road;
      varying vec3 ray;
      void main(){
        road=uv; ray=position-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 road;
      varying vec3 ray;
      uniform sampler2D tex;
      uniform vec3 fogTint,lightTint;
      uniform float density,wet,dark,finish,sun,operatorBrake;
      uniform vec2 player,rivals[3];
      float lineAt(float v,float radius,float aa){
        return 1.-smoothstep(radius-aa,radius+aa,abs(v));
      }
      void main(){
        float x=road.x,s=road.y,u=abs(x),ds=s-player.y;
        float d=length(ray),aa=max(fwidth(x)*.6,.007);
        vec3 fine=texture2D(tex,road*.23).rgb;
        vec3 rough=texture2D(tex,road*.081+.45).rgb;
        float streak=texture2D(tex,road*vec2(.51,.038)).g;
        float pool=smoothstep(.28,.66,rough.g*.6+fine.g*.4);
        float grain=fine.r-.5,pebble=rough.r-.5;
        float tire=abs(abs(u-2.77)-.87);
        float wear=1.-smoothstep(.0,.53,tire);
        float shadow=texture2D(tex,road*vec2(.023,.024)+.35).g;
        float sunGloss=pow(max(dot(normalize(ray.xz),vec2(sin(sun),-cos(sun))),0.),26.);
        float face=min(1.,d*.047);
        vec3 base=mix(vec3(.30,.312,.339),vec3(.054,.077,.117),dark);
        base+=.086*(rough.g-.5)+.037*(streak-.5)-.036*wear;
        base*=1.+.49*(shadow-.5)-smoothstep(4.7,6.5,u)*.33;
        vec3 shine=vec3(.23,.34,.46)*(1.-dark*.68)+vec3(.47,.27,.14)*sunGloss*(1.-dark);
        float fresnel=(wet*.68+.19)*face*(.39+.65*pool+.45*pebble);
        base+=shine*fresnel;
        float white=lineAt(u-5.59,.092,aa);
        float yellow=lineAt(x,.09,aa);
        float check=step(.5,fract(floor((x+7.)*2.)*.5+floor(s*2.)*.5));
        if(abs(s-18.)<.55||abs(s-finish)<.55){
          base=mix(vec3(.09),vec3(.79),check);white=0.;yellow=0.;
        }
        float fleck=min(1.,max(.0,.63+rough.r*.43+grain*.66));
        base=mix(base,vec3(.94,.96,.98)*(1.-dark*.54),fleck*white);
        base=mix(base,vec3(1.,.67,.044)*(1.-dark*.34),fleck*yellow);
        base+=grain*.171+pebble*.105;
        base*=.57+.43*rough.b;
        float lamp=floor((s+10.)/36.);
        float rem=s-lamp*36.-8.;
        float lampX=mix(-4.65,4.65,mod(lamp,2.));
        vec2 delta=vec2(x-lampX,rem*.68);
        base+=lightTint*dark*.34*exp(-.044*dot(delta,delta));
        float k=(s-8.+max(0.,ds+6.2)*2.24)/36.;
        float glow=1.-smoothstep(0.,.44,abs(fract(k+.5)-.5));
        float reflected=mix(-4.65,4.65,mod(floor(k+.5),2.));
        float band=x-mix(player.x,reflected,.32)+pebble*.4;
        base+=lightTint*wet*dark*glow*(.81+.46*pool+grain)*exp(-4.6*band*band);
        float lateral=abs(x-player.x);
        float beam=lateral-(operatorBrake < 0. ? .89 : .56);
        float head=exp(-.45*beam*beam-.011*(ds-9.)*(ds-9.))*smoothstep(1.8,4.3,ds);
        base+=vec3(.45,.52,.64)*dark*head;
        if(operatorBrake<0.){
          float tail=exp(-4.*beam*beam-.56*(ds+2.48)*(ds+2.48));
          base+=vec3(.71,.02,.005)*tail*dark*(wet+0.24);
        }else if(ds< -1.9 && ds> -8. && lateral<2.1){
          // Broad diffuse spill near the bumper. On wet asphalt the two
          // specular bands narrow toward the camera and break over puddles.
          float lampPower=(.075+.22*dark+operatorBrake*(.57+.32*dark))*(.22+.78*dark);
          float behind=-ds-2.26;
          float spill=exp(-4.8*beam*beam-1.7*behind*behind);
          float width=lateral-.56+.10*behind+.055*pebble+.03*grain;
          float strip=exp(-36.*width*width-.52*(behind-1.10)*(behind-1.10));
          float spec=strip*wet*(.20+.86*pool+.28*grain+.29*pebble);
          base+=vec3(1.,.074,.026)*lampPower*(.51*spill+spec)*smoothstep(-.36,.08,behind);
        }
        if(wet>.5&&d<87.){
          for(int i=0;i<3;i++){
            float dz=s-rivals[i].y;
            if(abs(dz)<14.){
              float bx=abs(x-rivals[i].x)-.66;
              float spill=exp(-.08*(dz+3.9)*(dz+3.9)-4.7*bx*bx);
              base+=vec3(.84,.048,.013)*spill*(.24+dark)*(.38+pebble+.44*pool);
              base+=vec3(.17,.2,.25)*exp(-.57*bx*bx-.062*(dz-6.)*(dz-6.))*dark;
            }
          }
        }
        gl_FragColor=vec4(mix(fogTint,base,exp(-density*density*d*d)),1.);
      }`
  })
}
function batch(T){
  const pos=[],colors=[],uv=[],idx=[]
  function quad(a,b,c,d,tint,l=0,bottom=0,right=1,top=1){
    const i=pos.length/3
    pos.push(...a,...b,...c,...d)
    colors.push(...tint,...tint,...tint,...tint)
    uv.push(l,bottom,right,bottom,right,top,l,top)
    idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Rectangular prism between two points, lit per face.
  function bar(a,b,w,tint){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const q=Math.hypot(dx,dz),len=Math.hypot(q,dy)
    const x=q?-dz/q:1,z=q?dx/q:0
    const m=dy*z/len, n=-q/len, k=-dy*x/len
    function corner(p,i,j){return [p[0]+(x*i+m*j)*w/2,p[1]+n*j*w/2,p[2]+(z*i+k*j)*w/2]}
    const c=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>corner(a,i,j))
    const d=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>corner(b,i,j))
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(c[i],c[j],d[j],d[i],tint.map(v=>v*[.38,.76,1.05,.58][i]))}
    quad(...d,tint)
  }
  function emit(parent,mat){
    if(!idx.length)return
    const g=new T.BufferGeometry()
    for(const [key,items,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(items,size))
    g.setIndex(idx);const m=new T.Mesh(g,mat);parent.add(m)
    return m
  }
  return {quad,bar,emit}
}
function local(p,x,h=0,front=0){
  return [p.x+cos(p.yaw)*x+sin(p.yaw)*front,p.y+h,p.z+sin(p.yaw)*x-cos(p.yaw)*front]
}
const white=[1,1,1],red=[1,.028,.004],gold=[1,.53,.015]
function texQuad(buf,a,b,c,d,tint,x,y,w,h){
  buf.quad(a,b,c,d,tint,(x+2)/1024,1-(y+h-2)/1024,(x+w-2)/1024,1-(y+2)/1024)
}
export function createWorld(T,scene,course,sample,quality=1){
  const group=new T.Group(), tex=[],mats=[], oldFog=scene.fog
  scene.add(group)
  const p=palettes[course.time],r=rng(course.id),day=course.time==='day',night=course.time==='night'
  const {type,id}=course,city=type==='city',factory=type==='industrial',snow=type==='alpine'
  const sea=type==='coast',pass=type==='pass',desert=type==='desert',forest=type==='forest'
  const density=(night?.008:course.wet?.0069:.0057)*(quality===0?1.31:1)
  const haze=new T.FogExp2(p[5],density)
  scene.fog=haze
  const hemi=new T.HemisphereLight(day?0xe1eeff:0xd9eaff,0x656674,day?1.93:night?.82:1.27)
  const key=new T.DirectionalLight(p[6],day?2.16:night?.78:1.51)
  key.position.set(4,8,-3);group.add(hemi,key)
  const rim=new T.DirectionalLight(0x9cb9e8,night?.48:.72)
  rim.position.set(-4,2,5);group.add(rim)
  function color(hex,mult=1){
    const c=new T.Color(hex).multiplyScalar(mult)
    return [c.r,c.g,c.b]
  }
  function texture(canvas,repeat=false){
    const t=new T.CanvasTexture(canvas)
    t.colorSpace=T.SRGBColorSpace
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
    tex.push(t);return t
  }
  function material(opt={}){
    const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,...opt})
    mats.push(m);return m
  }
  const grain=texture(asphalt(r),true)
  grain.colorSpace=T.NoColorSpace;grain.anisotropy=quality?4:1
  const road=roadSurface(T,course,p,grain,density)
  mats.push(road)
  const atlas=texture(signs(course));atlas.anisotropy=quality?4:1
  const sign=material({map:atlas})
  const ground=material({map:grain})
  // The multi-channel asphalt map also supplies neutral granularity to banks.
  ground.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 grain=texture2D(map,vMapUv).rg;
      diffuseColor.rgb*=clamp(grain.g*.92+grain.r*.28+.19,.08,1.2);
    `)
  }
  const plain=material(),glow=material({map:atlas,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,forceSinglePass:true})
  const leaf=city||factory||desert?null:material({map:texture(vegetation(r,snow,day)),alphaTest:.45})
  const wall=city||factory?material({map:texture(windows(r,day),true)}):null
  const skyMat=material({map:texture(backdrop(p,course,quality>0)),depthWrite:false,fog:false})
  const back=batch(T)
  function skyPoint(i,h){
    const a=(i/160-.5)*PI*2
    return [sin(a)*110,h*110,-cos(a)*110]
  }
  for(let i=0;i<160;i++){
    back.quad(skyPoint(i,-.475),skyPoint(i+1,-.475),skyPoint(i+1,1.096),skyPoint(i,1.096),white,i/160,0,(i+1)/160,1)
    back.quad(skyPoint(i,1.096),skyPoint(i+1,1.096),[0,121,0],[0,121,0],white,i/160,.999,(i+1)/160,1)
    back.quad(skyPoint(i,-.475),skyPoint(i+1,-.475),[0,-53,0],[0,-53,0],white,i/160,0,(i+1)/160,.001)
  }
  const sky=back.emit(group,skyMat)
  sky.renderOrder=-200;sky.frustumCulled=false
  const metal=color(day?'#82919f':night?'#384555':'#475566')
  const pale=color(day?'#ccd0d5':night?'#728193':'#879bac')
  const dark=color(day?'#3d4958':'#212d37'),lamp=color(p[7]),f=randField(r)
  function height(s,x){
    const t=abs(x)-6.3
    if(t<=0)return -.05
    if(city||factory)return -.06
    if(sea&&x<0)return -min(5,t*1.1)
    const w=sin(s*.015+id*.93)*Math.sign(x)
    const k=pass||snow?.15+w*.65:forest?.18:desert?.15:0
    // Fold the banks down past the tree line to leave a natural distant skyline.
    const width=min(t,21+f(x*.12,s*.025)*4)
    return -.05+width*(k+(f(x*.06,s*.034)-.5)*(pass?.47:.34))-max(0,t-26)*.48
  }
  const step=144
  function section(index){
    const start=index*step,end=start+step,random=rng(index*19831+id*213)
    const node=new T.Group()
    const mesh=batch(T),solid=batch(T),flora=batch(T),paint=batch(T),soil=batch(T),windows=batch(T),lights=batch(T)
    function pole(p,x,top,w=.13,tint=metal){
      solid.bar(local(p,x,-.72),local(p,x,top),w,tint)
    }
    function flare(p,x,y,w,h,col=lamp,front=-.1){
      const at=(a,b)=>local(p,x+a*w,y+b*h,front)
      texQuad(lights,at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5),col,0,768,256,256)
    }
    function board(p,x,y,w,h,tex,angle=0,front=0){
      const at=(a,b)=>local(p,x+a*w*cos(angle),y+b*h,front+a*w*sin(angle))
      texQuad(paint,at(-.5,0),at(.5,0),at(.5,1),at(-.5,1),white,...tex)
    }
    function tree(s,x,h,kind){
      const p=sample(s),y=height(s,x)-min(.93,abs(x)*.012),col=color('#ffffff',(.55+random()*.72)*(night?.49:1))
      const size=min(h*(kind<3?.52:.81),2*(abs(x)-6.69))
      for(let j=0;j<(quality&&abs(x)<15?2:1);j++){
        const theta=(j?1:-1)*.72+(random()-.5)*.4
        const at=(i,l)=>local(p,x+cos(theta)*i*size,y-.45+h*l,sin(theta)*i*size)
        flora.quad(at(-.5,0),at(.5,0),at(.5,1),at(-.5,1),col,(kind+.009)/6,0,(kind+.991)/6,1)
      }
    }
    function building(s,x,w,d,h){
      const p=sample(s),tint=.53+random()*.42
      const corners=[[-w,-d],[w,-d],[w,d],[-w,d]]
      const base=corners.map(([a,b])=>local(p,x+a*.5,-5,b*.5))
      const top=corners.map(([a,b])=>local(p,x+a*.5,h,b*.5))
      const wallColor=color(factory?'#92a0aa':'#ceddef',night?.39:.77)
      for(let i=0;i<4;i++){
        const j=(i+1)%4,intensity=tint*(i%2?.8:1)
        windows.quad(base[i],base[j],top[j],top[i],[intensity,intensity,intensity],0,0,(i%2?d:w)/31,(h+5)/45)
        solid.bar(top[i],top[j],.31,wallColor)
        if(city&&i===0&&quality){
          for(const corner of [i,j]){
            const sideLight=day?metal:random()<.5?color('#71aaca'):color('#f1cb78')
            solid.bar(base[corner],top[corner],.18,sideLight)
          }
        }
      }
      solid.quad(...top,metal)
      if(factory){
        const tip=h+15+random()*17
        solid.bar(local(p,x,h),local(p,x,tip),1.9,metal)
        for(let i=0;i<3;i++)solid.bar(local(p,x,tip-i*4-2),local(p,x,tip-i*4),2,color('#c24336'))
        flare(p,x,tip+1,2,1.4,red)
      }else if(random()<.43){
        solid.bar(local(p,x,h),local(p,x,h+7),.29,metal)
        if(!day)flare(p,x,h+7.1,1.6,1.4,red)
      }
    }
    const gap=quality?2:4
    const soilColor=desert?'#c57d52':snow?'#e5eff7':city||factory?'#606573':type==='country'?'#819033':'#273f2d'
    const patches=quality?[6.3,8.4,11,15,22,28,34,46,58]:[6.3,11,18,27,44]
    for(let s=start;s<end;s+=gap){
      const a=sample(s),b=sample(s+gap)
      mesh.quad(local(a,-6.32),local(a,6.32),local(b,6.32),local(b,-6.32),white,-6.32,s,6.32,s+gap)
      for(const j of [-1,1]){
        let old=6.3
        for(const x of patches.slice(1)){
          const pos=(p,t,u)=>local(p,t*j,height(u,t*j))
          const brightness=(.59+.53*f(x*.195,s*.079))*(day?1.12:night?.18:.75)
          const col=sea&&j===-1&&x>11?color(day?'#398bb1':'#314260',1.14):color(soilColor,brightness)
          soil.quad(pos(a,old,s),pos(a,x,s),pos(b,x,s+gap),pos(b,old,s+gap),col,old*.19,s*.19,x*.19,(s+gap)*.19)
          old=x
        }
        let y0=-.08,x0=6.28
        for(const [x,y,tint] of [[6.28,.13,metal],[6.53,.13,pale],[6.53,.43,null],[6.29,.51,dark],[6.28,.58,pale],[6.35,.66,metal],[6.27,.76,pale],[6.31,.83,metal],[6.49,.85,pale]]){
          if(tint)solid.quad(local(a,j*x0,y0),local(a,j*x,y),local(b,j*x,y),local(b,j*x0,y0),tint)
          x0=x;y0=y
        }
      }
    }
    for(let s=start;s<end;s+=4){
      const a=sample(s)
      for(const j of [-1,1]){
        if(quality||s%8===0)pole(a,6.49*j,.87,.156)
        if(s%12===0){
          const x=6.39*j
          pole(a,x,1.12,.086,pale)
          solid.bar(local(a,x,1.02),local(a,x,1.14),.14,j>0?gold:red)
          if(!day&&quality)flare(a,x,1.09,.72,.68,j>0?gold:red)
        }
        if(s%12===0&&abs(a.curve)>.0031&&j*a.curve<0&&abs(s-course.length)>6){
          pole(a,j*6.77,2.24)
          board(a,j*6.77,1.25,1.22,1.19,j===-1?[0,512,256,256]:[256,512,-256,256],j*.38,-.17)
        }
      }
    }
    for(let s=start+8;s<end;s+=36){
      const a=sample(s),j=((s-8)/36)%2===0?-1:1
      pole(a,j*6.72,6.4,.16)
      solid.bar(local(a,j*6.72,6.28),local(a,j*5.95,7.08),.15,metal)
      solid.bar(local(a,j*6.03,7.04),local(a,j*4.49,7.04),.126,metal)
      solid.bar(local(a,j*5.18,6.95),local(a,j*4.23,6.95),.25,dark)
      solid.bar(local(a,j*5.13,6.84),local(a,j*4.31,6.84),.12,day?pale:color('#fff3c8'))
      if(!day){flare(a,j*4.72,6.81,4.5,4.37,lamp,-.21);flare(a,j*4.72,6.81,2.47,.79,white,-.24)}
    }
    if(!city&&!snow&&quality){
      for(let s=start;s<end;s+=48){
        const p=sample(s),q=sample(s+48)
        const base=height(s,8.8),h=9.3
        solid.bar(local(p,8.8,base-1),local(p,8.8,h),.205,dark)
        solid.bar(local(p,7.65,h-.39),local(p,9.95,h-.39),.16,dark)
        for(const t of [7.9,8.8,9.7]){
          const a=local(p,t,h-.23),b=local(q,t,h-.23)
          let prev=a
          for(let k=1;k<=6;k++){
            const u=k/6,next=a.map((v,i)=>v*(1-u)+b[i]*u-(i===1?4*u*(1-u)*1.24:0))
            solid.quad(prev,next,[next[0],next[1]+.046,next[2]],[prev[0],prev[1]+.046,prev[2]],dark)
            prev=next
          }
        }
      }
    }
    for(const j of [-1,1]){
      if(city||factory){
        for(let s=start+13;s<end;s+=24){
          if(random()<.2)continue
          const w=12+random()*9
          building(s,j*(11+w*.5),w,14+random()*9,city?12+random()*52:7+random()*11)
          if(city&&quality&&random()<.7){
            const p=sample(s),shopColor=day?pale:random()<.5?color('#fc8b55'):color('#6ebde7')
            solid.bar(local(p,10.65*j,3.6,-6),local(p,10.65*j,3.6,6),.52,shopColor)
            if(!day)for(const k of [-4,0,4])flare(p,10.61*j,3.67,7,3,shopColor,k)
          }
          if(city&&quality)building(s+7,j*39,14,20,21+random()*73)
        }
      }else if(sea&&j<0){
        for(let s=start+18;s<end;s+=48){
          const p=sample(s),t=2+random()*2
          solid.bar(local(p,-23,-6),local(p,-23,t),.19,pale)
          solid.quad(local(p,-23,t),local(p,-23,-3),local(p,-26,-3),local(p,-23,t),white)
        }
      }else if(desert){
        for(let s=start+4;s<end;s+=12){
          const p=sample(s),x=(16+random()*22)*j,h=height(s,x)+4+random()*17
          const layers=6,radii=Array.from({length:8},()=>.79+random()*.55)
          const ring=(k)=>{
            const u=k/layers,y=(h+10)*u-10
            return radii.map((radius,i)=>{
              const theta=i*PI/4+u*.24,r=radius*(6.9-u*2.36+random()*.76)
              return local(p,x+r*cos(theta),y+random()*.7,r*sin(theta))
            })
          }
          let prev=ring(0)
          for(let k=1;k<=layers;k++){
            const next=ring(k)
            for(let i=0;i<8;i++){
              const j=(i+1)%8,shade=(.72+.32*sin(i*PI/4))*(night?.21:day?1:.62)
              soil.quad(prev[i],prev[j],next[j],next[i],color(k%2?'#bf6a43':'#d68a58',shade),0,k*.53,1.3,(k+1)*.53)
            }
            prev=next
          }
          solid.quad(prev[0],prev[1],prev[2],prev[3],metal)
          solid.quad(prev[4],prev[5],prev[6],prev[7],metal)
          solid.quad(prev[0],prev[3],prev[4],prev[7],metal)
        }
      }else{
        const spacing=type==='country'?13:sea?6:forest?1.6:2.5
        for(let s=start;s<end;s+=spacing*(quality?1:1.75)){
          const x=(10.35+random()*18)*j
          const h=(forest?13:7)+random()*12
          tree(s+random(),x,h,floor(random()*(snow?3:pass?4:6)))
          if(quality)tree(s+random()*2,(8.5+random()*3)*j,1.46+random()*3,3+floor(random()*3))
        }
        if(type==='country'){
          const p=sample(start+73),x=j*(19+random()*8)
          solid.bar(local(p,x,-5),local(p,x,22),.72,pale)
          const blades=batch(T)
          for(let i=0;i<3;i++){
            const a=2*PI*i/3
            const point=(len,off)=>[sin(a)*len+cos(a)*off,cos(a)*len-sin(a)*off,0]
            blades.quad(point(0,-.24),point(0,.32),point(10.4,.15),point(10.4,.01),pale)
            blades.quad(point(10.4,.01),point(10.4,.15),point(11,.15),point(11,.01),red)
          }
          const hub=blades.emit(node,plain)
          hub.position.set(...local(p,x,22,-.53))
          hub.rotation.y=-p.yaw
          hub.userData.phase=id+index+j
          ;(node.userData.rotors??=[]).push(hub)
        }
      }
    }
    if(index%3===0){
      const p=sample(start+63)
      pole(p,-6.91,7.27,.22)
      solid.bar(local(p,-7,5.53),local(p,-.96,5.53),.19,metal)
      board(p,-3.6,5,5.4,1.85,[260,512,764,256],0,-.13)
    }
    for(const s of [18,course.length]){
      if(s<start||s>=end)continue
      const p=sample(s)
      for(const j of [-1,1]){
        for(const x of [6.46,7.36])pole(p,j*x,7.19,.22,metal)
        for(let i=0;i<7;i++){
          for(const k of [-1,1])solid.bar(local(p,j*6.91-k*.44,i),local(p,j*6.91+k*.44,i+1),.085,pale)
        }
        board(p,j*6.91,1.2,1.36,2.52,j<0?[0,512,256,256]:[256,512,-256,256],0,-.2)
        board(p,j*5.93,5.11,2.88,1.38,[260,768,764,256],0,-.2)
        for(const x of [4.29,5.4,6.5]){
          solid.bar(local(p,x*j,4.7),local(p,x*j,5.04),.39,gold)
          flare(p,x*j,4.85,1.7,1.5,gold,-.28)
        }
      }
      for(const h of [4.61,7.1])solid.bar(local(p,-7.47,h),local(p,7.47,h),.19,metal)
      for(let k=-7;k<7;k++)solid.bar(local(p,k,k%2===0?4.6:7.1),local(p,k+1,k%2===0?7.1:4.6),.13,pale)
      board(p,0,4.56,8.9,2.65,[0,s===18?0:256,1024,256],0,-.26)
    }
    mesh.emit(node,road);solid.emit(node,plain);soil.emit(node,ground);paint.emit(node,sign)
    windows.emit(node,wall);flora.emit(node,leaf);lights.emit(node,glow)
    group.add(node)
    return node
  }
  const active=new Map()
  function trim(i){
    const n=active.get(i)
    group.remove(n)
    n.children.forEach(m=>m.geometry.dispose())
    active.delete(i)
  }
  function update(distance,time=0,lateral=0,ai){
    const loc=sample(distance)
    sky.position.set(loc.x,loc.y+2.6,loc.z)
    road.uniforms.player.value.set(lateral,distance)
    if(course.wet){
      const lights=road.uniforms.rivals.value
      for(let i=0;i<3;i++)lights[i].set(ai?.[i]?.x??0,ai?.[i]?.p??-100)
    }
    const near=floor((distance-28)/step),far=floor((distance+(quality?439:310))/step)
    for(const i of active.keys())if(i<near||i>far)trim(i)
    for(let i=near;i<=far;i++){
      if(!active.has(i))active.set(i,section(i))
      const rotors=active.get(i).userData.rotors
      if(rotors)for(const hub of rotors)hub.rotation.z=time*.81+hub.userData.phase
    }
  }
  update(0,0)
  function dispose(){
    for(const i of active.keys())trim(i)
    sky.geometry.dispose()
    for(const asset of [...mats,...tex])asset.dispose()
    if(scene.fog===haze)scene.fog=oldFog
    scene.remove(group)
  }
  function setOperatorLights(brake){
    road.uniforms.operatorBrake.value=max(0,min(1,+brake||0))
  }
  return {update,dispose,setOperatorLights}
}
