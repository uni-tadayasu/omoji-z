// Each row is a body shell. Distances in metres, forward is -Z.
// Length, half-width, wheelbase, bonnet, roof, A foot/top, C top/foot, deck,
// headlight, taillight, wing, rear doors.
const shells = [
 [4.48,.942,2.64,.705,1.326,-.94,-.285,.555,1.405,.902,0,0,1,0],
 [3.94,.883,2.49,.748,1.435,-1.03,-.451,1.002,1.754,.954,1,2,3,0],
 [4.55,.928,2.67,.790,1.410,-1.09,-.383,.706,1.456,1.02,0,3,2,1],
 [4.45,.958,2.62,.613,1.250,-.887,-.148,.430,1.708,.855,2,0,1,0],
 [4.31,.889,2.49,.780,1.348,-.80,-.331,.390,1.671,.805,3,3,0,0],
 [4.72,.946,2.80,.776,1.465,-1.13,-.375,1.368,2.074,1.01,1,2,3,1],
 [3.97,.896,2.42,.623,1.204,-.69,-.105,.474,1.041,.798,3,0,0,0],
 [4.55,.979,2.72,.698,1.298,-1.03,-.24,.546,1.621,1.04,1,1,2,0],
 [4.48,1.00,2.64,.532,1.155,-1.36,-.42,.388,1.184,.858,2,1,0,0],
 [4.73,.985,2.77,.80,1.348,-.805,-.11,.615,1.566,.99,0,3,0,0],
 [4.67,.958,2.83,.773,1.425,-1.068,-.373,.746,1.495,1.00,1,1,0,1],
 [4.65,.955,2.75,.678,1.269,-.746,.025,.63,1.658,.892,3,1,0,0],
 [4.11,.932,2.56,.718,1.419,-1.138,-.476,1.122,1.833,1.05,2,2,3,1],
 [4.54,.987,2.70,.587,1.213,-1.248,-.324,.356,1.486,.941,1,3,1,0],
 [4.73,.960,2.856,.726,1.354,-.88,-.145,1.138,2.036,.975,2,1,3,0],
 [4.65,1.015,2.786,.525,1.132,-1.395,-.491,.293,1.396,.882,2,0,2,0]
];

export function makeCar(T,id=0,color='#e1e6ea',low=false){
 const fam=(id>>4)&15, trim=id&15, kit=trim&3, spec=trim>>2;
 const [length,width,base,hood,height,af,at,ct,cf,deck,head,tail,spoiler,four]=shells[fam];
 const root=new T.Group();
 root.name='Z-'+String(id+1).padStart(3,'0');
 const wheels=root.userData.wheels=[];
 const half=length/2+spec*.023, W=width+.013*kit+.005*spec;
 const H=height-.011*kit, R=.329+(fam===1||fam===6?-.018:0)+.002*kit;
 const F=-base*.5-.014*spec, B=base*.5+.014*spec;
 const foot=af-.018*spec, aft=cf+.018*spec, rise=at-.008*spec, fall=ct+.009*spec;
 const classic=(fam===0||fam===4||fam===9)&&kit<2;
 const ultra=height<1.24, boxy=[0,2,4,9].includes(fam);
 const clearance=.124-.009*kit, arch=R+.038-.005*kit;
 const pi=Math.PI,{sin,cos,abs,sqrt,max,min}=Math, tau=2*pi;
 const mix=(x,y,t)=>x+(y-x)*t;
 function clamp(v){return max(0,min(1,v))}
 function ramp(x,a,b){const v=clamp((x-a)/(b-a)); return v*v*(3-2*v)}
 function steps(n,a=0,b=1){return Array.from({length:n+1},(_,i)=>mix(a,b,i/n))}
 const sides=[-1,1], mid=0x303942, dark=0x11151a, black=0x07090c, alloy=0x919ca4, silver=0xcbd2dc;
 const accent=[0xe64126,0xff9c31,0x1b97c6,0xc1d024][spec];
 const paint=new T.MeshStandardMaterial({color,metalness:.42,roughness:.237,envMapIntensity:1.03});
 const glass=new T.MeshStandardMaterial({color:0x111c26,metalness:.48,roughness:.094,envMapIntensity:.77});
 const brake=new T.MeshStandardMaterial({color:0xd30412,metalness:.19,roughness:.20,emissive:0xff0007,emissiveIntensity:.54});
 const trimMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.47});
 const white=new T.MeshBasicMaterial({color:0xe3f7ff});
 root.userData.brakes=brake;
 root.userData.paint=paint;
 const cache=new Map();
 function color3(c){if(!cache.has(c))cache.set(c,new T.Color(c).toArray());return cache.get(c)}
 const body=1, windowMat=2, red=3, led=4;
 const mats=[trimMat,paint,glass,brake,white];
 mats.forEach(m=>{m.side=T.DoubleSide});
 let batches=new Map();
 // All panels sharing a material submit together. Split only where a hard edge or moving part is needed.
 function grid(c,rows){
   let k=c>4?0:c;
   if(low&&k===windowMat){k=0;c=0x11202c}
   if(low&&k===led){k=0;c=0xf1faff}
   if(!batches.has(k))batches.set(k,{p:[],ix:[],rgb:[]});
   const {p,ix,rgb}=batches.get(k), n=rows[0].length, start=p.length/3;
   const cc=k===0?color3(c):null;
   for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
     const xyz=rows[i][j]; p.push(xyz[0],xyz[1],xyz[2]);
     if(cc)rgb.push(cc[0],cc[1],cc[2]);
     if(i&&j){let t=start+i*n+j;ix.push(t-n-1,t-n,t,t-n-1,t,t-1)}
   }
 }
 function surface(c,U,V,f){grid(c,V.map(v=>U.map(u=>f(u,v))))}
 function quad(c,a,b,d,e){grid(c,[[a,b],[e,d]])}
 function flush(target){
   for(const [k,{p,ix,rgb}] of batches){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));
     if(!k)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     g.setIndex(ix);g.computeVertexNormals();
     const mesh=new T.Mesh(g,mats[k]);mesh.castShadow=!low;mesh.receiveShadow=true;
     target.add(mesh);
   }
   batches=new Map();
 }
 function box(c,x,y,z,w,h,d){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z-d/2,a=z+d/2;
   quad(c,[l,b,f],[r,b,f],[r,t,f],[l,t,f]);quad(c,[l,b,a],[r,b,a],[r,t,a],[l,t,a]);
   quad(c,[l,t,f],[r,t,f],[r,t,a],[l,t,a]);quad(c,[l,b,f],[r,b,f],[r,b,a],[l,b,a]);
   quad(c,[l,b,f],[l,t,f],[l,t,a],[l,b,a]);quad(c,[r,b,f],[r,t,f],[r,t,a],[r,b,a]);
 }
 function ellipse(c,fn,n=24,r1=0,r2=1){
   surface(c,steps(n,0,tau),[r1,r2],(a,r)=>fn(cos(a)*r,sin(a)*r))
 }
 const distance=z=>min(abs(z-F),abs(z-B));
 const fender=z=>ramp(distance(z),.77,.095);
 const endT=z=>ramp(abs(z),half-.52,half);
 const flare=.016+.006*kit;
 function widthAt(z){return W-.023-flare*(1-fender(z))-(boxy?.058:.087)*endT(z)-.035*ramp(abs(z),half-.142,half)}
 function belt(z){
   const cowl=ultra?.831:fam===4?.854:.913;
   const curve=boxy?.72:.94;
   if(z<foot){
     const v=clamp((z+half)/(half+foot));
     return mix(hood,cowl,1-(1-v)**(curve*2.47))+.016*sin(pi*v);
   }
   return mix(cowl,deck+.037,ramp(z,foot,half-.42))-.037*ramp(z,half-.52,half)
 }
 function longitude(u,z){return z-Math.sign(z)*endT(z)*(boxy?.133:.207)*(.41*u*u+.59*u**9)}
 function top(s,u,z,lift=0){
   const h=belt(z);
   const bonnet=ramp(z,foot+.15,foot-.43)*ramp(z,-half,-half+.25);
   const contour=.014*bonnet*(1-ramp(abs(u),.484,.639));
   return [s*widthAt(z)*u, h+contour+fender(z)*(.027+(ultra?.074:.00)+.006*kit)*ramp(abs(u),.49,.861)-.035*u*u-.049*ramp(abs(u),.896,1)+lift,longitude(u,z)]
 }
 function archY(z){const d=distance(z);return d>=arch-.000001?clearance:R+sqrt(max(0,arch**2-d*d))}
 function molding(y,h){
   return .017*ramp(y,h-.133,h-.157)-.029*ramp(y,h-.252,h-.37)+.024*ramp(y,clearance+.076,clearance+.016)-.025*ramp(y,clearance+.019,clearance)
 }
 function flank(s,z,y,offset=0){
   const upper=top(1,1,z)[1], f=ramp(distance(z),arch+.157,arch-.014)*ramp(y,R+arch+.164,R+arch);
   const t=clamp((upper-y)/max(.095,upper-clearance));
   const depth=upper-y;
   const crease=(.019*ramp(depth,0,.071)-.026*ramp(depth,.074,.145)-.017*sin(t*pi)+.013*ramp(t,.57,.81)-.031*ramp(t,.85,1))*(1-endT(z))*(1-.87*fender(z));
   const swage=.011*sin(3.76*t)-.018*t*t+(.016+.007*kit)*f;
   const sculpt=molding(y,z>0?deck-.149:hood-.132)*ramp(abs(z),half-.774,half-.407);
   const chisel=.014*ramp(z,F+arch+.03,F+arch+.19)*ramp(z,B-arch-.02,B-arch-.18)*ramp(y,.36,.32)*ramp(y,.24,.28);
   return [s*(widthAt(z)+crease+swage*(1-endT(z))+offset+sculpt-chisel),y,longitude(1,z)]
 }
 const Zs=[-half,-half+.04,-half+.08,-half+.135,-half+.258,half-.245,half-.135,half-.079,half-.04,half,foot,aft];
 for(const z of [F,B]){
   Zs.push(z-arch-.10,z-arch,z+arch,z+arch+.10);
   for(let a of steps(low?8:26,0,pi))Zs.push(z+cos(a)*(arch-.00001))
 }
 for(let z of steps(low?7:19,F+arch+.08,B-arch-.08))Zs.push(z);
 const zs=[...new Set(Zs)].sort((a,b)=>a-b);
 const us=low?[0,.58,.818,.948,1]:[0,.23,.45,.59,.67,.735,.81,.871,.905,.946,.977,1];
 const seat=low?[0,.2,.46,.82,1]:[0,.084,.152,.215,.243,.28,.342,.388,.44,.52,.594,.643,.714,.762,.837,.89,.95,.982,1];
 for(const s of sides){
   surface(body,us,zs,(u,z)=>top(s,u,z));
   surface(body,seat,zs,(v,z)=>{
     const topY=top(s,1,z)[1],lowY=archY(z);
     const v2=v<.23?v/(.215)*min(.144,topY-lowY):mix(min(.144,topY-lowY),topY-lowY,(v-.215)/.785);
     return flank(s,z,topY-v2)
   });
   if(!low){
     grid(black,zs.map(z=>[flank(s,z,archY(z)),flank(s,z,archY(z),-.305)]));
     for(const axle of [F,B]){
       grid(black,steps(24,pi,0).map(a=>{
         const z=axle+(arch+.01)*cos(a);
         return [[s*(W-.27),R+(arch+.01)*sin(a),z],[s*(W-.27),clearance,z]]
       }))
     }
     for(let wheel of [F,B]){
       const arc=steps(28,pi,0);
       surface(kit===3?mid:body,arc,[0,.01,.022,.034,.046,.060],(a,o)=>{
         const z=wheel+(arch+o)*cos(a);
         return flank(s,z,R+(arch+o)*sin(a),.004+.024*ramp(o,.06,.005))
       });
       if(classic)for(const a of steps(6,.15,pi-.15)){
         const z=wheel+(arch+.034)*cos(a),y=R+(arch+.034)*sin(a);
         ellipse(mid,(dx,dy)=>flank(s,z+.007*dx,y+.007*dy,.020),8)
       }
       for(const k of sides){
         grid(body,steps(6).map(v=>[0,.012,.035,.06].map(o=>{
           const z=wheel+k*(arch+o);
           return flank(s,z,mix(R,clearance,v),.004+.024*ramp(o,.06,.005))
         })))
       }
       surface(black,arc,[0,-.078],(a,o)=>flank(s,wheel+(arch-.006)*cos(a),R+(arch-.006)*sin(a),o));
     }
   }
   const za=F+arch+.006,zb=B-arch-.006;
   grid(body,[za,za+.157,zb-.108,zb].map((z,i)=>{
     const h=clearance+(i===0||i===3?.186:.102);
     return [flank(s,z,h,-.005),flank(s,z,clearance+.092,.017),flank(s,z,clearance+.047,.05),flank(s,z,clearance+.025,.064),flank(s,z,clearance,.068)]
   }));
   box(dark,s*(W-.058),clearance-.013,(za+zb)/2,.16,.032,zb-za+.026);
   if(kit===3)box(accent,s*(W+.022),clearance-.009,(za+zb)/2,.006,.008,zb-za);
   if(!low){
     // A shut line and two sculpted crease lines along the rocker and belt.
     surface(mid,[0,.003],steps(12,za+.114,zb-.072),(o,z)=>flank(s,z,top(s,1,z)[1]-.076+o,.002));
     const z2=zb-.070, z1=four?(za+zb)/2+.08:z2, z0=za+.115;
     for(const z of four?[z0,z1,z2]:[z0,z1]){
       surface(mid,[0,.0055],steps(11),(o,v)=>{
         const d=z+o-.05*v+.04*sin(v*pi);
         return flank(s,d,mix(top(s,1,d)[1],clearance+.098,v),.003)
       })
     }
     for(const z of four?[z1,z2]:[z1]){
       const y=top(s,1,z-.153)[1]-.127;
       ellipse(dark,(x,t)=>flank(s,z-.157+x*.094,y+t*.024,.006),12);
       box(kit===1?mid:body,flank(s,z-.157,y,.009)[0],y+.007,z-.157,.017,.024,.151);
     }
     if(s===1){
       // Fuel door, set into the rear quarter panel.
       const pos=B+.381,cy=top(s,1,pos)[1]-.094;
       surface(mid,steps(28,0,tau),[.935,1],(a,t)=>{
         const oval=v=>Math.sign(v)*abs(v)**.41;
         return flank(s,pos+.087*oval(cos(a))*t,cy+.073*oval(sin(a))*t,.005)
       })
     }
     for(const end of sides){
       const cut=(end===1?deck:hood)-(end===1?.281:.252);
       surface(mid,steps(7,half-.333,half),[0,.004],(z,o)=>flank(s,z*end,cut+o,.004))
     }
     const L=steps(14,-half+.036,foot+.015);
     surface(mid,[.619,.625],L,(u,z)=>top(s,u+.079*ramp(z,-half,foot),z,.003));
     if(kit===2||fam===2||fam===15||fam===8){
       for(let i=0;i<4;i++){
         const z=-half+.348+i*.082;
         surface(dark,steps(4,.224,.524),[0,.055],(u,d)=>top(s,u,z+d-.15*u,.005))
       }
     }
     if(spec===3){
       for(let [a,b] of [[-half,foot],[aft,half]])surface(dark,[.036,.192],steps(14,a,b),(u,z)=>top(s,u,z,.004))
     }
     if([8,13,15].includes(fam)||kit>=2){
       const c=zb-.034;
       grid(dark,[0,.22,.68,1].map(v=>{
         const z=c-.24+.239*v, m=.046+.18*v;
         return [flank(s,z,.455-m,.009),flank(s,z,.47+m,.009)]
       }))
       grid(kit===2?accent:body,[0,1].map(q=>[flank(s,c-.027,.27+.4*q,.014),flank(s,c+.027,.253+.422*q,.055)]))
     }
   }
 }
 box(black,0,clearance+.024,0,1.484,.096,half*2-.27);

 // Glasshouse. Shared edge functions keep roof rails, pillars and glass flush.
 const toes=ultra?.842:.869, roofW=boxy?.739:ultra?.647:.682;
 function roof(s,u,t,dy=0){
   const x=u*roofW*(1-.048*t+.041*sin(t*pi)), z=mix(rise+.063*u*u,fall-.073*u*u,t);
   return [s*x,H+(boxy?.036:.059)*(sin(t*pi)-1)-.038*u*u-.019*u**8+dy,z]
 }
 function edge(s,q){
   const z=mix(foot+.183,aft-.200,q);
   return top(s,toes,z)
 }
 function interpolate(a,b,v){return [mix(a[0],b[0],v),mix(a[1],b[1],v),mix(a[2],b[2],v)]}
 for(let end of [0,1]){
   const sgn=end?1:-1;
   function screen(u,v,lift=0){
     const z=end?aft-.2*u*u:foot+.183*u*u;
     const p=interpolate(top(1,u*toes,z),roof(1,u,end),v);
     const offset=.027*sin(v*pi)+lift;
     p[1]+=offset;p[2]+=sgn*offset;
     return p
   }
   const U=low?steps(6,-1,1):steps(18,-1,1);
   surface(windowMat,U,steps(low?2:6),screen);
   if(!low){
     surface(black,U,[.003,.065],(u,v)=>screen(u,v,.002));
     surface(black,U,[.948,1],(u,v)=>screen(u,v,.003));
     if(end){
       surface(red,steps(10,-.26,.26),[.088,.117],(u,v)=>screen(u,v,.003));
       for(let j=1;j<9;j++)surface(mid,U,[.071+j*.081,.075+j*.081],(u,v)=>screen(u,v,.002));
     }else for(let s of [-.88,-.051]){
       surface(dark,steps(10),[0,.025],(u,v)=>screen(s+.819*u,.03+.071*u+v,.008))
     }
   }
 }
 surface(spec===1||ultra?dark:body,steps(low?6:18,-1,1),steps(low?3:8),(u,t)=>roof(1,u,t));
 if(!low&&spec===3)for(const s of sides)surface(dark,[.042,.264],steps(8),(u,t)=>roof(s,u,t,.0035));
 for(const s of sides){
   function side(q,v,lift=0){
     const p=interpolate(edge(s,q),roof(s,1,q),v);
     p[0]+=s*(.013*sin(pi*v)+lift);p[1]+=.027*sin(pi*v);
     p[2]+=(2*q-1)*.027*sin(v*pi);return p
   }
   const U=steps(low?5:12),V=steps(low?2:5);
   surface(body,U,[0,.037],side);
   surface(black,U,[.037,.095],side);
   surface(windowMat,U,[.094,...V.slice(1,-1),.908],side);
   surface(black,U,[.906,.94],side);
   surface(body,U,[.94,1],side);
   const last=four?.87:boxy?.79:.772;
   for(const [c,a,b] of [[body,0,.052],[black,.052,.071],[black,.589,.635],[black,last-.021,last],[body,last,1]]){
     surface(c,[a,(a+b)/2,b],c===black?V.map(v=>mix(.036,.948,v)):V,(q,v)=>side(q,v,.005))
   }
   // A/C-pillar outer returns follow the windshield curvature.
   for(let e of [0,1]){
     grid(body,V.map(t=>{
       const p=side(e,t,.003);
       return [p,[p[0]+s*.002,p[1]+.003,p[2]+(e?1:-1)*.031]]
     }));
     {
       const a=roof(s,1,e),z=e?aft-.106:foot+.116;
       grid(body,steps(6).map(t=>{
         const s1=side(e,t,.003), b=interpolate(top(s,.810,z),a,t);
         b[1]+=.032*sin(t*pi);b[2]+=(e?1:-1)*.030*sin(t*pi);
         return [s1,b]
       }));
     }
   }
   const anchor=side(.08,.165);
   const x=s*(W+.045),y=anchor[1]+.018,z=anchor[2]+.024;
   box(dark,s*(W-.066),y-.033,z,.185,.033,.075);
   if(low)box(body,x,y,z,.196,.087,.11);
   else{
     surface(kit===2?dark:body,steps(14,0,tau),[-1,-.89,-.42,0,.17],(a,v)=>{
       const r=sqrt(1-v*v);
       return [x+.117*cos(a)*r,y+.061*sin(a)*r,z+.139*v]
     });
     ellipse(dark,(p,q)=>[x+p*.117,y+q*.061,z+.024],14);
     ellipse(alloy,(p,q)=>[x+p*.101,y+q*.049,z+.026],14)
   }
 }

 // The two fascias wrap into the fenders. Features are projected onto the same
 // surface as the bumper, so lamp housings follow the curvature of each shell.
 for(const e of sides){
   const front=e<0, z=half*e, h=front?hood:deck, w=widthAt(z), lamp=h-(front?.132:.149);
   function face(t,y,depth=0){
     const hh=top(1,abs(t),z)[1];
     const ledge=.033*ramp(hh-y,.013,.061)+.016*ramp(y,lamp-.122,lamp-.068)*ramp(hh-y,0,.03)-.028*ramp(y,.222,clearance);
     const m=molding(y,lamp);
     return [t*(w+m),y,longitude(abs(t),z)+e*(depth+ledge*(1-t*t)+m*1.17*(1-t**6))]
   }
   const cross=us.slice(1).reverse().map(u=>-u).concat(us);
   const cuts=low?[lamp+.034,lamp-.088,lamp-.16,clearance+.09,clearance]:[lamp+.071,lamp+.027,lamp-.075,lamp-.123,lamp-.134,lamp-.149,lamp-.158,lamp-.181,lamp-.258,lamp-.29,lamp-.352,lamp-.387,lamp-.424,clearance+.085,clearance+.061,clearance+.043,clearance+.023,clearance+.01,clearance].filter(y=>y>=clearance).sort((a,b)=>b-a);
   grid(body,cross.map(u=>{
     const height=top(1,abs(u),z)[1];
     return [height,height-.007,height-.027,...cuts.map(h=>min(h,height-.027))].map(y=>face(u,y))
   }));
   // Narrow corner returns close the bumper seams under angled lighting.
   for(const s of sides){
     const upper=top(s,1,z)[1];
     grid(body,steps(low?8:20,clearance,upper).map(y=>[
       face(s*.974,y,-.005),flank(s,z-e*.054,y,-.005)
     ]))
   }
   const lip=kit===2?accent:dark;
   grid(!front&&classic?body:lip,cross.map(u=>[face(u,clearance+.026,.006),face(u,clearance+.014,.037),face(u,clearance-.002,.048),face(u,clearance-.018,.044),face(u,clearance-.025,-.107)]));
   function band(s,c,a,b,y1,y2,d,taper=0,dy=0){
     surface(c,steps(low?4:10),low?[0,1]:[0,.16,.72,1],(u,v)=>{
       const x=mix(a+taper*(1-v),b-taper*(1-v),u);
       return face(s*x,mix(y1,y2,v)+dy*u,d)
     })
   }
   function circle(s,c,x,y,r,d,a=0,b=1){
     ellipse(c,(u,v)=>face(s*(x+u*r/w),y+v*r,d),low?10:28,a,b)
   }
   if(front){
     const opening=kit===1?.61:kit===3?.704:.546;
     const y0=clearance+.041, y1=max(y0+.081,min(lamp-.145,.416));
     const lampH=min(.072,(h-.401)*.2+.011);
     for(const s of sides){
       band(s,black,-.052,opening,y0,y1,.012,kit===1?.04:-.049);
       band(s,dark,opening+.096,.931,y0+.009,y1,.018,.022);
       if(!low){
         for(let line of steps(6,y0+.022,y1-.018)){
           band(s,line<y1-.037?mid:dark,0,opening-.055,line,line+.009,.019);
         }
         for(let q of [.34,.67]){const ly=mix(y0,y1,q);band(s,mid,opening+.114,.915,ly,ly+.012,.026)}
         if(kit!==3){
           const span=head===0?.304:.321;
           band(s,black,-.041,span,lamp-.061,lamp+.042,.022,.026);
           for(let j=0;j<3;j++)band(s,mid,0,span-.031,lamp-.041+j*.024,lamp-.036+j*.024,.029)
         }
         if(kit===1||fam===7)band(s,led,opening+.135,.878,y1-.028,y1-.010,.028);
       }
       if(head===3){
         const r=lampH*1.19;
         for(const [c,k,d] of [[dark,1.20,.014],[alloy,1.05,.019],[black,.88,.024],[led,.704,.028]])circle(s,c,.719,lamp+.005,r*k,d);
         if(!low)circle(s,silver,.719,lamp+.018,r*.472,.031)
       }else{
         const a=head===2?.469:head===1?.384:.325;
         const y=lamp-(head===0?0:.027);
         const mh=head===2?.69*lampH:lampH;
         const sl=head===2?.085:head===1?.063:.011;
         band(s,dark,a,.945,y-mh,y+mh,.014,.018,sl);
         band(s,alloy,a+.027,.916,y-mh*.68,y+mh*.703,.022,.03,sl);
         if(!low){
           band(s,black,a+.04,.901,y-mh*.57,y+mh*.588,.027,.027,sl);
           for(let i of [0,1]){
             const u=.341+.314*i, x=mix(a,.883,u),ly=y+sl*u;
             circle(s,silver,x,ly,mh*.59,.034);
             circle(s,led,x,ly,mh*.416,.035)
           }
           band(s,0xff9b38,.868,.918,y-mh*.662+sl,y+mh*.684+sl,.036,.011);
         }
         band(s,led,a+.042,.865,y+mh*.45,y+mh*.721,.038,0,sl*.87)
       }
     }
     if(!low)quad(silver,face(-.04,lamp+.032,.042),face(.04,lamp+.032,.042),face(.018,lamp-.012,.042),face(-.018,lamp-.012,.042));
   }else{
     const diffuser=clearance+(classic?.038:kit===0?.175:.219);
     if(!classic)band(1,dark,-.911,.911,clearance,diffuser,.024,-.05);
     if(!low){
       band(1,mid,-.996,.996,lamp-.129,lamp-.124,.011);
       band(1,black,-.132,.132,lamp-.011,lamp+.025,.023,.007);
       for(let i=-2;i<=2;i++)band(1,alloy,i*.042-.013,i*.042+.013,lamp-.003,lamp+.017,.026,.004);
       if(tail===0||tail===3)for(const s of sides){
         band(s,mid,.391,.919,lamp-.11,lamp-.097,.022,.014);
         band(s,silver,.398,.69,lamp-.106,lamp-.1,.026,.012)
       }
     }
     if(!low&&!classic)for(let u of [-.509,-.255,0,.255,.509]){
       const [x,,p]=face(u,clearance,.034);
       for(const dx of [-.009,.009])quad(black,[x+dx,clearance-.028,p-.124],[x+dx,clearance-.028,p+.088],[x+dx,clearance+.008,p+.083],[x+dx,diffuser-.009,p-.011]);
       quad(mid,[x-.009,clearance+.008,p+.083],[x+.009,clearance+.008,p+.083],[x+.009,diffuser-.009,p-.011],[x-.009,diffuser-.009,p-.011])
     }
     for(const s of sides){
       if(tail===0){
         band(s,0x17171b,-.024,.985,lamp-.118,lamp+.103,.019,.005);
         band(s,0x411115,.436,.984,lamp-.107,lamp+.096,.022,.004);
         band(s,black,-.017,.988,lamp-.114,lamp-.107,.026,.001);
         if(!low){
           band(s,mid,0,.981,lamp-.009,lamp-.006,.025);
           band(s,0x6a1518,.867,.979,lamp-.055,lamp-.039,.026);
           band(s,0x631011,.867,.979,lamp+.019,lamp+.036,.026);
           surface(mid,steps(9,.706,.947),[0,.005],(u,o)=>top(s,u,half-.139+o,.004));
           surface(dark,[.806,.813],steps(6,half-.142,half),(u,k)=>top(s,u,k,.004));
         }
       }
       if(tail===0){
         const r=.083+kit*.002;
         
         for(const x of [.551,.798]){
           circle(s,0x510919,x,lamp,r+.009,.03);
           circle(s,red,x,lamp,r,.035,.419,.934);
           if(!low){
             circle(s,0x930412,x,lamp,r,.039,0,.418);
             circle(s,red,x,lamp,r,.043,.304,.34);
             circle(s,0xee031c,x,lamp,r*.248,.049);
             circle(s,0xd60e0a,x,lamp,r,.041,.724,.748);
             for(let a of steps(17,0,tau-0.37)){
               const r1=.036,r2=.073,t=.018;
               const q=(k,r)=>face(s*(x+cos(k)*r/w),lamp+sin(k)*r,.043);
               quad(0xb00217,q(a,r1),q(a+t,r1),q(a+t,r2),q(a,r2))
             }
           }
         }
       }else if(tail===1){
         band(s,black,-.015,.952,lamp-.069,lamp+.059,.017,.021,.022);
         band(s,red,-.009,.921,lamp+.019,lamp+.043,.027,0,.017);
         band(s,red,.482,.93,lamp-.025,lamp+.001,.027,.024,.022)
       }else if(tail===2){
         band(s,dark,.583,.941,lamp-.17,lamp+.08,.016,.055);
         band(s,red,.627,.895,lamp-.097,lamp+.058,.021,.055);
         band(s,led,.691,.832,lamp-.125,lamp-.098,.027)
       }else{
         band(s,black,.312,.934,lamp-.085,lamp+.082,.016,.038);
         for(let u of [.387,.56,.735])band(s,red,u,u+.125,lamp-.059,lamp+.054,.024,.011)
       }
       if(classic&&s===1&&kit===0)continue;
       if(!classic)band(s,0xbb0a10,.719,.903,diffuser+.028,diffuser+.051,.022);
       if(!low)for(let x of kit>1?[.676,.814]:[.747]){
         const y=clearance+(classic?.025:.083);
         const p=face(s*x,y,.072),rad=classic?.078:.054;
         surface(mid,steps(24,0,tau),[-.119,.037],(a,t)=>[p[0]+rad*cos(a),y+rad*sin(a),p[2]+t]);
         ellipse(alloy,(u,v)=>[p[0]+u*rad,y+v*rad,p[2]+.037],24);
         ellipse(black,(u,v)=>[p[0]+u*(rad-.007),y+v*(rad-.007),p[2]+.038],24)
       }
     }
     const plateY=mix(diffuser,lamp-.071,.516);
     if(classic){
       const py=plateY-.041;
       // Original showroom registration. The 7-segment numerals are drawn, no font or texture.
       box(dark,0,py+.011,z+.038,.419,.228,.048);
       box(alloy,0,py,z+.065,.359,.206,.016);
       box(0xe2e7e6,0,py,z+.074,.344,.192,.004);
       if(!low){
         const piece=(x,y,a,b)=>quad(0x0a2b25,[x,y,z+.078],[x+a,y,z+.078],[x+a,y+b,z+.078],[x,y+b,z+.078]);
         for(const side of sides){
           ellipse(mid,(x,y)=>[.12*side+x*.008,py+.071+y*.008,z+.080],9)
         }
         for(let k of [-.064,.016]){
           piece(k,py+.053,.048,.005);
           piece(k,py+.063,.048,.005)
         }
         piece(-.011,py+.046,.022,.005);piece(-.011,py+.07,.022,.005);
         for(let j=0;j<8;j++)piece(-.012+.0028*j,py+.05+.0028*j,.006,.005)
         for(const [x,segments] of [[-.094,'01236'],[-.037,'02356'],[.049,'0123456'],[.106,'0123456']]){
           const y=py-.074;
           for(let digit of segments){
             const [dx,dy,a,b]=[[0,.077,.046,.009],[.036,.044,.01,.036],[.036,.007,.01,.033],[0,0,.046,.009],[0,.006,.01,.034],[0,.045,.01,.035],[0,.038,.046,.01]][digit];
             piece(x+dx,y+dy,a,b)
           }
         }
         piece(.018,py-.033,.023,.008)
       }
       continue
     }
     band(1,black,-.238,.238,plateY-.086,plateY+.086,.028,.022);
     band(1,0xcdd2d1,-.188,.188,plateY-.067,plateY+.067,.047);
     if(!low){
       const blackZ=(x,y)=>face(x,plateY+y,.051);
       for(let y of [-.038,.022])band(1,black,-.074,.074,plateY+y,plateY+y+.016,.053);
       quad(black,blackZ(-.074,-.031),blackZ(-.03,-.031),blackZ(.074,.032),blackZ(.029,.032));
       for(const s of sides)band(s,black,.107,.15,plateY-.005,plateY+.004,.053)
     }
   }
 }
 let wing=spoiler===3?3:spec===2?2:kit===3?1:spec===1?0:spoiler;
 if(wing){
   const z=wing===3?fall-.025:half-.201;
   const y=wing===3?H-.057:deck+(wing===2?.291:.157)+kit*.012;
   const extent=wing===3?.766:wing===2?W+.013:classic?.744:W-.077;
   const mat=wing===2||kit===3?dark:body;
   for(let s of sides){
     if(wing!==3){
       const h=y-deck+.021;
       if(wing===1&&classic){
         const y0=deck-.088;
         grid(body,steps(8).map(t=>{
           const x=s*mix(.781,.663,t),a=mix(.141,.095,t),b=mix(.054,.045,t);
           const d=mix(z-.091,z+.005,t),ht=mix(y0,y+.017,t);
           return [[x-b,ht,d-a],[x+b,ht,d-a],[x+b,ht,d+a],[x-b,ht,d+a],[x-b,ht,d-a]]
         }))
       }else box(mat,s*(wing===2?.515:.678),y-h/2-.018,z-.036,.041,h+.077,.127)
     }
     if(wing===2)box(dark,s*extent,y+.019,z,.021,.143,.321)
   }
   grid(mat,steps(low?4:12,-1,1).map(u=>{
     const x=extent*u,t=y+(classic&&wing===1?-.014:.027)*u**4;
     return [[x,t-.026,z-.108],[x,t+.013,z-.064],[x,t+.04,z+.137],[x,t+.013,z+.134],[x,t-.026,z-.108]]
   }));
   if(wing!==2&&!classic)box(red,0,y+.022,z+.139,.313,.016,.008);
 }
 flush(root);
 // Wheel profiles are revolved around X. All rotating surfaces use a single
 // vertex-coloured material, including the brake disc and polished rim lip.
 const rim=R*(.759+.021*kit+.008*spec), n=low?12:40, tireWidth=.229+kit*.011;
 const angle=steps(n,0,tau),metal=[0x424b53,0x90969e,0x95805a,0x212830][kit];
 let wheelMesh;
 for(const s of sides)for(const z of [F,B]){
   const x=s*(W-tireWidth*.5-.008);
   if(wheelMesh){
     const cp=wheelMesh.clone();cp.position.set(x,R,z);cp.scale.x=s;
     wheels.push(cp);root.add(cp);continue
   }
   function point(a,d,r){return low?[x+s*d,R+cos(a)*r,z+sin(a)*r]:[d,cos(a)*r,sin(a)*r]}
   function ring(c,profile){grid(c,profile.map(([d,r])=>angle.map(a=>point(a,d,r))))}
   const hw=tireWidth/2;
   ring(dark,low?[[-hw,R],[hw,R],[hw,rim]]:[
     [-hw,rim],[-hw-.003,R-.028],[-hw+.011,R-.007],[-hw+.021,R],
     [hw-.021,R],[hw-.01,R-.006],[hw+.004,R-.023],[hw+.007,rim+.023],[hw,rim-.009]
   ]);
   ring(black,[[hw-.067,0],[hw-.067,rim],[hw,rim]]);
   ring(metal,[[hw,rim+.005],[hw+.004,rim-.016]]);
   if(!low){
     for(let t of [-.076,-.031,.031,.076])ring(black,[[t-.004,R+.0006],[t+.004,R+.0006]]);
     ring(0x4e5457,[[hw-.042,.01],[hw-.042,rim-.043]]);
     ring(0x303337,[[hw-.04,.023],[hw-.04,.112]]);
     ring(alloy,[[hw+.003,rim+.004],[hw+.007,rim-.003]]);
     ring(black,[[hw+.005,R-.029],[hw+.006,R-.033]]);
     ring(accent,[[hw-.035,.132],[hw-.035,.137]]);
     for(let a of steps(17,0,tau*17/18)){
       ellipse(black,(u,v)=>point(a+u*.035,hw-.038,rim-.068+v*.005),6)
     }
   }
   const count=[6,5,7,9,5,8,6,10,7,5,9,8,6,5,10,7][(fam+trim)%16];
   for(let i=0;i<count;i++){
     const a=i*tau/count,b=a+(.014+.045*kit);
     const o=.075+spec*.015;
     const a1=point(a-.315,hw-.018,.038),a2=point(a+.315,hw-.018,.038),a3=point(b+o,hw+.006,rim-.012),a4=point(b-o,hw+.006,rim-.012);
     quad(metal,a1,a2,a3,a4);
     if(!low){
       quad(mid,a2,point(a+.32,hw-.048,.044),point(b+o,hw-.017,rim-.012),a3);
       quad(mid,a1,point(a-.32,hw-.048,.044),point(b-o,hw-.017,rim-.012),a4);
       if(kit===1||kit===3)quad(alloy,point(a+.24,hw-.014,.038),a2,a3,point(b+o-.022,hw+.008,rim-.01));
     }
   }
   ring(metal,[[hw-.008,0],[hw-.008,.058],[hw-.029,.065]]);
   if(!low){
     ring(black,[[hw-.006,0],[hw-.006,.023]]);
     for(let j=0;j<5;j++)ellipse(silver,(a,b)=>point(j*tau/5+a*.13,hw-.005,.04+b*.006),8);
     wheelMesh=new T.Group();flush(wheelMesh);wheelMesh.position.set(x,R,z);wheelMesh.scale.x=s;
     wheels.push(wheelMesh);root.add(wheelMesh)
   }
 }
 if(low)flush(root);
 else{
   for(const s of sides)for(const z of [F,B]){
     box(accent,s*(W-.044),R,z+rim-.082,.024,.194,.068)
   }
   flush(root);
 }
 return root
}
