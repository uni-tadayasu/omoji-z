// Glazing is defined in body coordinates so its seals stay crisp on both
// meshes. The glass follows the original surface, even under magnification.
const common = `
varying vec3 coach;
varying vec3 eyeLocal;
uniform float ambience;
float roundJoin(float a,float b,float r){
 float h=max(r-abs(a-b),0.);
 return max(a,b)+h*h*.25/r;
}
float pane(float d,float e){return 1.-smoothstep(-e,e,d);}
float edge(float d,float w,float aa){return pane(abs(d)-w,aa);}
`
const finish = `
 vec3 sight=normalize(eyeLocal);
 float x=abs(coach.x),y=coach.y,z=coach.z;
 vec3 dd=fwidth(coach);
 float aa=clamp(.48*max(dd.x,max(dd.y,dd.z)),.0007,.012);
 // Roll off direct studio highlights on broad painted panels.
 float crown=smoothstep(.81,.90,y)*smoothstep(.89,1.20,abs(z));
 outgoingLight/=1.+2.75*crown*dot(outgoingLight,vec3(.22,.71,.07));
 float h=y-.92;
 float sideTop=1.279-.031*(z-.09)*(z-.09)-.009*max(0.,z);
 float sideBottom=.926-.006*z;
 float forward=(-.88+1.55*h-z)*.54;
 float aft=(z-1.164+.72*h+.22*h*h)*.79;
 float side=roundJoin(y-sideTop,forward,.16);
 side=roundJoin(side,aft,.069);
 side=roundJoin(side,sideBottom-y,.024);
 float bPost=abs(z-.009-h*.23)-.047;
 float cPost=abs(z-.883+h*.295)-.032;
 float panels=min(bPost,cPost);
 float glassSide=max(side+.023,-panels);
 float fWindow=roundJoin(y-1.291+.105*x*x,x-.668+.382*(y-.97),.043);
 fWindow=roundJoin(fWindow,.982-.054*x*x-y,.018);
 float bWindow=roundJoin(y-1.245+.083*x*x,x-.552+.154*(y-1.),.049);
 bWindow=roundJoin(bWindow,1.002-.022*x*x-y,.016);
 float frontMask=1.-smoothstep(-.414,-.351,z);
 float backMask=smoothstep(1.175,1.225,z);
 float frame=1.;
 if(x>.615-.36*(y-1.14)&&x<.759)frame=side;
 if(frontMask>.5&&x<.735-.38*(y-.965))frame=min(frame,fWindow);
 if(backMask>.5&&x<.60)frame=min(frame,bWindow);
 if(y>.895&&y<1.337&&frame<.032){
   bool sideView=abs(frame-side)<.0001;
   float paneCut=sideView?glassSide:frame+.017;
   float glass=pane(paneCut,aa);
   float metal=edge(frame+.006,.007,aa);
   float alpha=pane(frame-.004,aa);
   float loc=sideView?z:coach.x;
   vec3 n=sideView?vec3(sign(coach.x),.35,.103*loc):
     vec3(.5*coach.x,z<0.?1.47:1.86,sign(z));
   vec3 reflected=reflect(-sight,normalize(n));
   float t=clamp((y-.917)*2.83,0.,1.);
   float sky=smoothstep(-.23,.71,reflected.y);
   float fresnel=pow(1.-clamp(dot(normalize(n),sight),0.,1.),3.);
   float band=loc+.29*t+.54*reflected.x-.26*reflected.z;
   float strip=1.-smoothstep(.0,.34,abs(band-.06));
   float light=mix(.2,1.,ambience);
   vec3 tint=mix(vec3(.009,.016,.028),vec3(.052,.091,.138),.24+.76*t);
   tint*=.42+.76*sky;
   tint+=vec3(.047,.062,.083)*(strip*.59+fresnel*.69);
   tint+=vec3(.024,.025,.026)*smoothstep(.11,.18,t)*pane(t-.77,.19);
   if(!sideView){
    // Subtle silhouettes behind the smoked glass, and the heated rear screen.
    float seat=roundJoin(abs(x-.314)-.109,y-1.092+.068*x,.045);
    tint*=1.-.32*pane(seat,.016);
    if(z>0.&&aa<.005)tint+=vec3(.016,.013,.011)*edge(fract(y*62.)-.5,.042,max(.06,aa*58.))*.52;
   }
   vec3 rubber=vec3(.006,.009,.014)+vec3(.022,.026,.030)*strip;
   vec3 rim=vec3(.21,.239,.28)+vec3(.45,.50,.56)*(.4*strip+.5*t);
   vec3 windowColor=mix(rubber,tint,glass);
   windowColor=mix(windowColor,rim,metal);
   outgoingLight=mix(outgoingLight,windowColor*light,alpha);
 }
 // Recessed gaps and a brushed sill under the doors, antialiased in screen space.
 if(x>.708&&y>.15&&y<.93&&z> -1.30&&z<1.26){
   float s=clamp((y-.212)/.706,0.,1.);
   float frontDoor=abs(z+1.043-.122*s+.016*sin(s*3.14159));
   float midDoor=abs(z+.009-.015*s);
   float rearDoor=abs(z-.823-.30*s+.067*sin(s*3.14159));
   float span=smoothstep(-1.06,-1.029,z)*pane(z-.841,.019);
   float shut=edge(min(midDoor,min(frontDoor,rearDoor)),.0037,aa)*smoothstep(.211,.242,y)*pane(y-.911,.009);
   outgoingLight*=1.-.78*shut;
   float sill=edge(y-.214-.008*z,.008,aa)*span;
   outgoingLight=mix(outgoingLight,vec3(.12,.143,.17)*ambience,sill*.81);
   float belt=edge(y-.878+.005*z,.0025,aa)*smoothstep(-1.27,-.86,z)*pane(z-1.,.17);
   outgoingLight+=vec3(.043,.051,.057)*belt*ambience;
   float seal=edge(y-sideBottom+.013,.009,aa)*smoothstep(-.892,-.858,z)*pane(z-1.155,.018);
   outgoingLight=mix(outgoingLight,vec3(.016,.020,.024)*ambience,seal*.94);
   float bounce=edge(y-.312+.013*z,.015,.13)*span;
   outgoingLight+=vec3(.003,.004,.006)*ambience*bounce;
 }
`

export function coat(paint,exposure){
 paint.onBeforeCompile=shader=>{
  shader.uniforms.ambience={value:exposure}
  shader.vertexShader='varying vec3 coach; varying vec3 eyeLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    coach=position;
    eyeLocal=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;`)
  shader.fragmentShader=common+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float trim = smoothstep(.038,.24,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
      roughnessFactor=max(roughnessFactor,mix(.45,.29,trim));`)
    .replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.indirectSpecular*=mix(.27,.70,trim);
      reflectedLight.directSpecular*=mix(.59,.88,trim);`)
    .replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance*=smoothstep(.035,.55,diffuseColor.r-1.8*diffuseColor.g);`)
    .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
 }
}
