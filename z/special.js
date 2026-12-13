// This local entitlement opens only the encrypted model. It is not server authentication.
let download, cachedKey, cachedData;
function encrypted() {
  return download ??= fetch(new URL('./assets/special.bin', import.meta.url))
    .then(async response => {
      if (!response.ok) throw Error('専用車両の読み込みに失敗しました');
      return new Uint8Array(await response.arrayBuffer());
    }).catch(error => {
      download = undefined;
      throw error;
    });
}
async function decrypt(token) {
  if (token && token === cachedKey) return cachedData;
  const file = await encrypted();
  const raw = Uint8Array.from(atob(token), ch => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const data = await crypto.subtle.decrypt({name: 'AES-GCM', iv: file.subarray(16, 28)}, key, file.subarray(28));
  cachedKey = token;
  cachedData = data;
  return data;
}
export async function unlock(password) {
  const file = await encrypted();
  const input = new TextEncoder().encode(password);
  const secret = await crypto.subtle.importKey('raw', input, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: file.subarray(0, 16), hash: 'SHA-256', iterations: 600000
  }, secret, 256);
  const token = btoa(String.fromCharCode(...new Uint8Array(bits)));
  await decrypt(token);
  return token;
}
async function geometry(T, compressed) {
  // Delta-coded little-endian position (13-bit precision), UV and index streams.
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).arrayBuffer();
  const [count, total] = new Uint32Array(data, 0, 2);
  let offset = 8;
  function read(array, width, scale) {
    const buffer = new Int16Array(data, offset, array.length);
    let index = 0;
    for (let col = 0; col < width; ++col) {
      let value = 0;
      for (let pos = col; pos < array.length; pos += width) {
        value += buffer[index++];
        array[pos] = value * scale;
      }
    }
    offset += buffer.byteLength;
    return new T.BufferAttribute(array, width);
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', read(new Float32Array(count * 3), 3, 4.65 / 8192));
  mesh.setAttribute('uv', read(new Float32Array(count * 2), 2, 1 / 4096));
  mesh.setIndex(read(new Uint16Array(total), 1, 1));
  const packed = new Int8Array(data, offset);
  const normals = new Float32Array(count * 3);
  for (let i = 0; i < count; ++i) {
    for (let k = 0; k < 3; ++k) normals[3 * i + k] = packed[i + k * count] / 127;
  }
  mesh.setAttribute('normal', new T.BufferAttribute(normals, 3));
  mesh.normalizeNormals();
  mesh.rotateY(Math.PI);
  return mesh;
}
async function texture(T, data) {
  const url = URL.createObjectURL(new Blob([data], {type: 'image/webp'}));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const map = new T.Texture(image);
    map.flipY = false;
    map.needsUpdate = true;
    return map;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function specialCar(THREE, key) {
  const data = await decrypt(key);
  let offset = 16;
  const [geo, map, rm, normalMap] = await Promise.all(Array.from(new Uint32Array(data, 0, 4), (size, i) => {
    const part = new Uint8Array(data, offset, size);
    offset += size;
    return i ? texture(THREE, part) : geometry(THREE, part);
  }));
  map.colorSpace = THREE.SRGBColorSpace;
  const paint = new THREE.MeshStandardMaterial({
    map, roughnessMap: rm, metalnessMap: rm, normalMap, metalness: .63,
    roughness: 1.25, envMapIntensity: .64, normalScale: new THREE.Vector2(.55, .55),
    emissive: 0xff0018, emissiveIntensity: .54
  });
  // Reuse the red lenses in the supplied albedo, without a second draw or light map.
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= smoothstep(.035, .55, diffuseColor.r - 1.8 * diffuseColor.g);');
  };
  const car = new THREE.Group();
  car.userData.brakes = paint;
  const body = new THREE.Mesh(geo, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);
  return car;
}
