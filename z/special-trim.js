// 黒曜Z. Dimensions in millimetres, with positive local depth facing the viewer.
// All metalwork and all shadowed insets share just two draw calls.
export function addTrim(T, car, geo, quality) {
  const pos = geo.attributes.position;
  // Retire the three flat placeholder badges at the end of this mesh.
  if (geo.index.count === 35094 * 3 || geo.index.count === 74094 * 3)
    geo.setDrawRange(0, geo.index.count - 96 * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
    if (z > -2.1) continue;
    if (x < .056 && y > .884) pos.setY(i, .883);
    if (x < .293 && y > .475 && y < .777 && z < -2.21)
      pos.setZ(i, Math.max(z, -2.25 + .12 * (y - .63)));
  }
  pos.needsUpdate = true;

  const silver = 0xa9b0b6, bright = 0xf4f5f3, steel = 0x647383, gunmetal = 0x343c47;
  const black = 0x171e28, voidColor = 0x020406;
  const batches = [{ xyz: [], rgb: [] }, { xyz: [], rgb: [] }];
  const color = new T.Color(), transform = new T.Matrix4();
  const detail = quality === 0 ? 2 : 4;
  function origin(x, y, z, pitch = 0, yaw = 0) {
    transform.makeRotationFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')).setPosition(x, y, z);
  }
  function point(x,y,z) {
    return new T.Vector3(x,y,z).applyMatrix4(transform);
  }
  function face(c, a, b, d, e) {
    const { xyz, rgb } = batches[+(c > 0x252525)];
    color.setHex(c);
    for (const v of e ? [a,b,d,a,d,e] : [a,b,d]) {
      xyz.push(v.x / 1000, v.y / 1000, v.z / 1000);
      rgb.push(color.r, color.g, color.b);
    }
  }
  // Counterclockwise contours. A sequence of contours describes a machined
  // profile with separate colours for its rim, bevels and recessed walls.
  function rim(x,y,layers,fill,steps = detail) {
    let prev;
    for (const [w,h,r,z,c] of layers) {
      const next = [];
      for (let k=0; k<4; k++) {
        const u = x + (k===0 || k===3 ? 1 : -1)*(w/2-r);
        const v = y + (k<2 ? 1 : -1)*(h/2-r);
        for (let j=0; j<=steps; j++) {
          const t = (k+j/steps)*Math.PI/2;
          next.push(point(u+r*Math.cos(t),v+r*Math.sin(t),z));
        }
      }
      if (prev) next.forEach((p,i) => {
        const j = (i+1)%next.length;
        face(c,prev[i],prev[j],next[j],p);
      });
      prev = next;
    }
    if (fill) {
      const o = point(x,y,layers[layers.length-1][3]);
      prev.forEach((p,i) => face(fill,o,p,prev[(i+1)%prev.length]));
    }
  }

  origin(0,629,-2295,-.115,Math.PI);
  rim(0,0,[
    [631,329,17,-51],[631,329,17,6,gunmetal],[621,319,13,14,steel],
    [598,297,8,14,silver],[586,285,6,9,bright],[582,281,5,-10,gunmetal]
  ],voidColor);
  // Each vane has a narrow highlight face and two darker folded sides.
  for (let i=-12; i<=12; i++) {
    const x = i * 23;
    let a = point(x-6,-143,-10), b = point(x-6,143,-10);
    for (const [u,z,c] of [[-4.5,8,0x252525],[-1.5,10,silver],[4.5,9,steel],[6,-10,0x252525]]) {
      const d=point(x+u,143,z), e=point(x+u,-143,z);
      face(c,a,e,d,b);
      a=e; b=d;
    }
  }

  function mark(w,h,z) {
    const outline = [[-.40,.50],[.50,.50],[.45,.27],[-.12,-.25],[.41,-.25],
      [.36,-.50],[-.50,-.50],[-.45,-.27],[.11,.25],[-.45,.25]];
    const layer = d => outline.map(([x,y])=>point(x*w,y*h,d));
    const a=layer(z), b=layer(z+2);
    b.forEach((p,i) => {
      const j=(i+1)%b.length;
      face(steel,a[j],a[i],p,b[j]);
    });
    for (const [i,j,k,l] of [[0,9,8,1],[1,8,3,2],[3,8,7,6],[3,6,5,4]])
      face(bright,b[i],b[j],b[k],b[l]);
  }
  function crest() {
    rim(0,0,[[65,76,10,-22],[65,76,10,2,gunmetal],[65,76,10,6,steel],[61,72,8,8,silver],
      [55,66,6,8,bright],[52,63,5,6,steel]],black);
    mark(43,41,6.2);
  }
  origin(0,839,-2262,-.24,Math.PI);
  crest();
  // Bowed trunk moulding follows the curvature of the upper tailgate.
  origin(0,818,2278);
  for (let i=-9; i<9; i++) {
    if (i === -1 || i === 0) continue;
    const x = 29*i;
    const line = (u,y,z) => point(u,y*(1-.68*Math.pow(u/261,4)),z-.00019*u*u);
    face(gunmetal,line(x,-6,-35),line(x+29,-6,-35),line(x+29,-6,0),line(x,-6,0));
    face(steel,line(x,-6,0),line(x+29,-6,0),line(x+29,1,0),line(x,1,0));
    face(silver,line(x,1,0),line(x+29,1,0),line(x+29,5,-4),line(x,5,-4));
    face(gunmetal,line(x,5,-4),line(x+29,5,-4),line(x+29,5,-35),line(x,5,-35));
    if (i===-9 || i===8) {
      const u = i===-9 ? -261 : 261, dz = i===-9 ? -35 : 0;
      face(gunmetal,line(u,-6,dz),line(u,-6,-35-dz),line(u,5,-35-dz),line(u,5,dz));
    }
  }
  origin(0,846,2273,-.12);
  rim(0,0,[[111,79,12,-40],[91,79,12,-17,black],[74,77,9,-1,black]],black);
  crest();

  // Low swept central fin seated on the original hood.
  origin(0,883,-2180,-Math.PI/2,Math.PI);
  rim(0,0,[[44,82,21,-11],[44,82,21,4,gunmetal],[39,77,18,7,silver]],steel);
  const fin = [[-32,6],[-3,39],[27,50],[13,6]];
  const ridge = fin.map(([y,z])=>point(0,y,z));
  for (const s of [-1,1]) {
    const side=fin.map(([y])=>point(s*6,y,6));
    const seam=point(s*5,3,25);
    const edge=[side[0],ridge[1],ridge[2],side[3]];
    edge.forEach((p,i)=>{
      const q=edge[(i+1)%4];
      face(i===1?bright:steel,seam,s>0?q:p,s>0?p:q);
    });
  }
  face(gunmetal,point(6,13,6),point(-6,13,6),ridge[2]);
  face(silver,point(-6,-32,6),point(6,-32,6),ridge[1]);

  // Recessed rear plate with enamel insert, fasteners and a raised logotype.
  origin(0,709,2249,-.284);
  rim(0,0,[[304,125,11,-50],[304,125,11,4,gunmetal],[299,120,9,7,steel],
    [289,110,6,7,silver],[284,105,5,5,gunmetal]],black);
  mark(83,65,5.2);
  for (const s of [-1,1]) {
    rim(s*124,0,[[10,10,4.9,5],[8,8,3.9,7,steel]],silver,2);
    rim(s*80,0,[[46,3,1,5.4]],steel,1);
  }
  // Paired inset exhaust outlets. Outer lips follow the taper of the valance.
  for (const s of [-1,1]) {
    origin(s*462,277,2267,.17,s*.23);
    rim(0,0,[[194,87,28,-62],[194,87,28,0,black],[189,80,24,5,gunmetal],
      [178,69,19,9,steel],[166,57,15,9,steel],[160,51,13,6,silver],
      [155,46,11,-7,gunmetal]],voidColor);
  }

  // Coach doors and vertical fender crests. The scan's centreline sits
  // 3.5 mm to the right of the chassis origin.
  for (const side of [-1,1]) {
    const angle = side*Math.PI/2;
    origin(side*839+3.5,776,2,.18,angle);
    rim(0,0,[[501,49,17,-46],[501,49,17,0,black]],black,2);
    for (const door of [-1,1]) {
      rim(door*124,0,[[243,46,15,-4],[243,46,15,2,gunmetal],
        [239,40,13,7,steel],[228,28,11,11,silver],[222,16,7,12,bright]],silver);
    }
    origin(side*820+3.5,715,-38,.05,angle);
    rim(0,0,[[43,43,21,-17],[42,42,20,4,steel],[32,32,15,6,silver]],black,3);
    rim(0,0,[[4,16,1,7]],silver,1);

    origin(side*809+3.5,528,-1091,.115,angle);
    transform.multiply(new T.Matrix4().makeRotationZ(-side*.085));
    rim(0,0,[[55,132,9,-22],[55,132,9,3,gunmetal],[51,128,8,6,silver],
      [42,119,6,6,bright],[38,115,5,5,steel]],black);
    mark(32,35,5.2);
    for (const d of [-1,1]) rim(0,d*36,[[22,3,1,5.4]],steel,1);
  }

  batches.forEach(({xyz,rgb},metal) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    const m = metal
      ? new T.MeshStandardMaterial({vertexColors:true, roughness:.36, metalness:.63, envMapIntensity:.62})
      : new T.MeshLambertMaterial({vertexColors:true});
    car.add(new T.Mesh(g,m));
  });
}
