/* =========================== world: textures, map, collision, nav =========================== */
const TEX = {};
function vnoise(seed) {
  const r = mulberry(seed), P = new Float32Array(256 * 256); for (let i = 0; i < P.length; i++) P[i] = r();
  const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v) };
}
function fbm(n, x, y, oct = 4) { let a = 0, f = 1, s = .5, t = 0; for (let i = 0; i < oct; i++) { a += n(x * f, y * f) * s; t += s; f *= 2; s *= .5 } return a / t }
// build colour + normal map from a function returning [r,g,b,height]
function makeTex(name, S, fn, strength = 2) {
  const c = document.createElement('canvas'); c.width = c.height = S; const q = c.getContext('2d'), im = q.createImageData(S, S), H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [r, g, b, h] = fn(x, y), i = (y * S + x) * 4; im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = 255; H[y * S + x] = h }
  q.putImageData(im, 0, 0);
  const nc = document.createElement('canvas'); nc.width = nc.height = S; const nq = nc.getContext('2d'), nm = nq.createImageData(S, S), hh = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (hh(x + 1, y) - hh(x - 1, y)) * strength, dy = (hh(x, y + 1) - hh(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4; nm.data[i] = (-dx / l * .5 + .5) * 255; nm.data[i + 1] = (dy / l * .5 + .5) * 255; nm.data[i + 2] = (1 / l * .5 + .5) * 255; nm.data[i + 3] = 255 }
  nq.putImageData(nm, 0, 0);
  const map = new THREE.CanvasTexture(c), nrm = new THREE.CanvasTexture(nc);
  for (const t of [map, nrm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4 }
  map.colorSpace = THREE.SRGBColorSpace; TEX[name] = { map, nrm, canvas: c };
}
function genTextures(step) {
  const n1 = vnoise(1), n2 = vnoise(2), n3 = vnoise(3);
  makeTex('concrete', 256, (x, y) => { const a = fbm(n1, x / 26, y / 26), b = fbm(n2, x / 6, y / 6, 3), st = Math.max(0, fbm(n3, x / 60, y / 40, 3) - .52) * 2.2, seam = (x % 128 < 2 || y % 128 < 2) ? -.25 : 0, pit = n2(x * 1.7, y * 1.7) > .93 ? -.3 : 0;
    const v = 128 + a * 40 + b * 18 - st * 60 + seam * 80 + pit * 60; return [v * 1.02, v * .98, v * .91, a * .4 + b * .3 + seam + pit] }, 3);
  step();
  makeTex('asphalt', 256, (x, y) => { const a = fbm(n1, x / 12, y / 12, 3), sp = n2(x * 2.3, y * 2.3), oil = Math.max(0, fbm(n3, x / 70, y / 70, 2) - .55) * 3, cr = Math.abs(fbm(n3, x / 40, y / 9, 3) - .5) < .008 ? 1 : 0;
    const v = 58 + a * 22 + (sp > .8 ? 26 : sp < .15 ? -12 : 0) - oil * 22 - cr * 25; return [v, v * .98, v * .95, sp * .5 - cr] }, 3);
  step();
  makeTex('metal', 256, (x, y) => { const rib = Math.sin(x / 256 * Math.PI * 2 * 12), a = fbm(n1, x / 30, y / 30, 3), rust = Math.max(0, fbm(n2, x / 18, y / 70 + x / 300, 4) - .5) * 2.4, scr = n3(x * .5, y * 4) > .9 ? .2 : 0;
    const v = 150 + rib * 22 + a * 30 + scr * 60; return [v - rust * 40, v - rust * 70, v - rust * 95, rib * .9 + a * .2] }, 2.2);
  step();
  makeTex('block', 256, (x, y) => { const bx = (x + (Math.floor(y / 32) % 2) * 32) % 64, by = y % 32, mort = bx < 2 || by < 2, a = fbm(n1, x / 10, y / 10, 3), d = fbm(n3, x / 50, y / 30, 3);
    const v = mort ? 96 : 120 + a * 30 - Math.max(0, d - .55) * 80; return [v, v * .97, v * .92, mort ? -.6 : a * .3] }, 3);
  step();
  makeTex('wood', 256, (x, y) => { const pl = y % 64, gap = pl < 3, gr = Math.sin((x / 7) + fbm(n1, x / 40, y / 8, 3) * 9), a = fbm(n2, x / 20, y / 20, 3), nail = ((x % 128) - 10) ** 2 + (pl - 32) ** 2 < 6;
    const v = gap ? 50 : 135 + gr * 14 + a * 22; return nail ? [70, 70, 72, .5] : [v, v * .78, v * .55, gap ? -.7 : gr * .15] }, 2.5);
  step();
  makeTex('sandbag', 256, (x, y) => { const row = Math.floor(y / 42), bx = (x + row * 40) % 80, by = y % 42, e = ((bx - 40) / 40) ** 2 + ((by - 21) / 21) ** 2, a = fbm(n1, x / 5, y / 5, 2);
    const h = Math.max(0, 1 - e), v = 92 + h * 55 + a * 20; return [v * 1.05, v * .97, v * .78, h + a * .1] }, 3);
  step();
  makeTex('dirt', 256, (x, y) => { const a = fbm(n1, x / 14, y / 14, 4), s = n3(x * 2.1, y * 2.1); const v = 88 + a * 40 + (s > .85 ? 30 : 0); return [v * 1.05, v * .93, v * .78, a + (s > .85 ? .4 : 0)] }, 2.5);
  makeTex('plate', 128, (x, y) => { const d = ((x % 16) - 8) ** 2 + ((y % 16) - 8) ** 2 < 5 && (Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? .6 : 0, a = fbm(n2, x / 12, y / 12, 3); const v = 120 + a * 30 + d * 30; return [v, v, v * 1.02, d] }, 2);
  step();
}

/* ---------- materials ---------- */
const MATS = {};
function mat(name, tex, tile, color, rough = .9, metal = 0, extra = {}) { MATS[name] = { tex, tile, color, rough, metal, extra } }
mat('concrete', 'concrete', 4, 0xc9c2b4, .95); mat('ground', 'asphalt', 6, 0xb8b4ae, .97); mat('dirt', 'dirt', 5, 0xb39c80, 1);
mat('block', 'block', 3, 0xb5ada0, .95); mat('wall', 'concrete', 5, 0x9d958a, .95);
mat('metalwall', 'metal', 4, 0x8c8f8a, .6, .35); mat('roof', 'metal', 5, 0x5f615e, .7, .3);
mat('cont_red', 'metal', 3, 0x8c3a2c, .65, .3); mat('cont_blue', 'metal', 3, 0x3f5a72, .65, .3); mat('cont_olive', 'metal', 3, 0x5b5f3e, .7, .3); mat('cont_orange', 'metal', 3, 0xb3622a, .65, .3); mat('cont_white', 'metal', 3, 0xb9b8ae, .65, .3);
mat('crate', 'wood', 1.6, 0xb39065, .85); mat('sandbag', 'sandbag', 1.6, 0xc9b691, 1); mat('jersey', 'concrete', 2, 0xd3cdbf, .9);
mat('steel', 'plate', 1.5, 0x6b6d6e, .45, .7); mat('stairs', 'plate', 1.2, 0x7d7a72, .5, .6); mat('yellow', 'metal', 2, 0xc19a2b, .55, .3);
mat('truck', 'metal', 3, 0xd8d4ca, .55, .25); mat('cab', 'metal', 2, 0x2f4a5c, .5, .35); mat('tire', null, 1, 0x161616, .95);
mat('rail', 'plate', 1, 0x8a6a22, .5, .6); mat('trim', 'plate', 2, 0x3a3c3e, .6, .5);
mat('lamp', null, 1, 0xffd2a0, .4, 0, { emissive: 0xff9a3c, emissiveIntensity: 3 }); mat('paint', null, 1, 0xd8b84a, .8);

/* ---------- the map: Depot 9 (point symmetric) ---------- */
const BOX = [], CYL = [], LAMPS = [], DECOR = [];
const SPAWNS = [[], []], ZONES = [[0, 0], [3, -20], [-3, 20]];
const WB = { x0: -46, x1: 46, z0: -34, z1: 34 };
function addBox(x0, z0, x1, z1, y0, y1, m, o = {}) { BOX.push({ min: V3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: V3(Math.max(x0, x1), y1, Math.max(z0, z1)), m, ...o }) }
function cb(cx, cz, w, d, h, m, y0 = 0, o) { addBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0, y0 + h, m, o) }
function both(f) { f(1); f(-1) }
function buildMap() {
  BOX.length = 0; CYL.length = 0; LAMPS.length = 0; DECOR.length = 0; SPAWNS[0].length = SPAWNS[1].length = 0;
  // perimeter
  addBox(-46, -34, 46, -33, 0, 5, 'block'); addBox(-46, 33, 46, 34, 0, 5, 'block'); addBox(-46, -34, -45, 34, 0, 5, 'block'); addBox(45, -34, 46, 34, 0, 5, 'block');
  for (let x = -44; x <= 44; x += 8) { cb(x, -33.2, .6, .6, 5.6, 'concrete'); cb(x, 33.2, .6, .6, 5.6, 'concrete') }
  // central warehouse 24 x 16, doors on all four sides
  const H = 6.5, T = .4;
  both(s => {
    const W = (x0, z0, x1, z1, y0 = 0, y1 = H, m = 'metalwall') => addBox(x0 * s, z0 * s, x1 * s, z1 * s, y0, y1, m);
    W(-12, -8, -5, -8 + T); W(-1, -8, 12, -8 + T); W(-5, -8, -1, -8 + T, 4, H);           // north wall, door x -5..-1
    W(-12, -8, -12 + T, -2); W(-12, 2, -12 + T, 8); W(-12, -2, -12 + T, 2, 4, H);           // west wall, door z -2..2
    cb(-3 * s, -8.2 * s, 4.4, .2, .25, 'trim', 4);
    cb(-4 * s, -3.6 * s, 7, 1.1, 2.4, 'steel'); for (let i = 0; i < 3; i++) cb((-6.5 + i * 2.5) * s, -3.6 * s, 1.1, .9, .9, 'crate', 2.4);
    cb(-9 * s, 4.5 * s, 1.4, 1.4, 1.4, 'crate'); cb(-9 * s, 5.9 * s, 1.4, 1.4, 1.4, 'crate'); cb(-9 * s, 4.5 * s, 1.4, 1.4, 1.4, 'crate', 1.4);
    cb(8.8 * s, -5.6 * s, 2.2, 1.2, 1.1, 'crate'); cb(-1.5 * s, 5.4 * s, 1.2, 1.2, 1.2, 'crate');
    LAMPS.push({ x: -5 * s, y: 5.6, z: 0, inside: 1 }); cb(-5 * s, 0, .6, .6, .18, 'lamp', 5.85, { noCol: 1 }); cb(-5 * s, 0, .05, .05, .5, 'steel', 6, { noCol: 1 });
  });
  addBox(-12, -8, 12, 8, H, H + .3, 'roof', { roof: 1 });
  cb(0, 0, 1.4, 2.6, 1.3, 'yellow'); cb(0, -1.45, 1.2, .2, 2.8, 'steel'); cb(0, -1.9, 1.1, .7, .15, 'steel', .2);
  // painted floor lines
  DECOR.push({ t: 'line', x0: -11, z0: -1.2, x1: 11, z1: -1.2 }, { t: 'line', x0: -11, z0: 1.2, x1: 11, z1: 1.2 });
  both(s => {
    const C = (cx, cz, w, d, h, m, y0, o) => cb(cx * s, cz * s, w, d, h, m, y0, o);
    // container yard
    C(24, -27, 6.1, 2.44, 2.6, 'cont_red'); C(24, -27, 6.1, 2.44, 2.6, 'cont_white', 2.6);
    C(33, -23, 2.44, 6.1, 2.6, 'cont_olive');
    C(22, -18, 6.1, 2.44, 2.6, 'cont_orange');
    for (let i = 0; i < 5; i++) C(18.6 - i * .7, -18, .7, 2, .52 * (5 - i) - .0, 'stairs');   // stairs up onto the orange container
    C(29, -14, 6.1, 2.44, 2.6, 'cont_blue'); C(38.5, -29.5, 6.1, 2.44, 2.6, 'cont_red');
    C(14, -24, 2.44, 6.1, 2.6, 'cont_blue');
    // fuel tanks
    CYL.push({ x: 34 * s, z: 12 * s, r: 2.1, h: 4.2 }, { x: 34 * s, z: 19 * s, r: 2.1, h: 4.2 });
    C(34, 12, 3.4, 3.4, 4.2, null, 0, { ghostVis: 1 }); C(34, 19, 3.4, 3.4, 4.2, null, 0, { ghostVis: 1 });
    C(30.5, 15.5, .4, 9, .4, 'steel', 2.6); C(30.5, 11.5, .3, .3, 2.6, 'steel'); C(30.5, 19.5, .3, .3, 2.6, 'steel');
    // loading dock + truck
    C(-20, 10, 8, 12, 1.2, 'concrete');
    for (let i = 0; i < 2; i++) C(-24.4 - i * .7, 10, .7, 4, .4 * (2 - i), 'stairs');
    C(-16.2, 10, .3, 12, .15, 'rail', 1.2);
    C(-27.5, 8, 2.6, 7.2, 2.8, 'truck', .95); C(-27.5, 12.9, 2.6, 2.2, 2.4, 'cab', .6);
    for (const dz of [5.4, 10.3, 12.9]) { C(-28.8, dz, .3, 1, 1, 'tire'); C(-26.2, dz, .3, 1, 1, 'tire') }
    // guard tower with stairs and railings
    C(-38, -27, 3, 3, 3.2, 'block');
    for (let i = 0; i < 6; i++) C(-36.15 + i * .7, -27, .7, 1.4, 3.2 - .53 * (i + 1) + .0, 'stairs');
    C(-39.4, -27, .2, 3, 1, 'rail', 3.2); C(-38, -28.4, 3, .2, 1, 'rail', 3.2); C(-38, -25.6, 3, .2, 1, 'rail', 3.2);
    for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) C(-38 + dx, -27 + dz, .15, .15, 2.4, 'steel', 4.2);
    C(-38, -27, 3.4, 3.4, .2, 'roof', 6.6, { roof: 1 });
    // pump house
    C(-26, -27.5, 5, 4, 3.2, 'block'); C(-26, -27.5, 5.4, 4.4, .25, 'trim', 3.2);
    // mid-lane cover
    C(-6, -17, 3.2, .6, 1, 'jersey'); C(6, -23, 3.2, .6, 1, 'jersey'); C(-1, -27.5, 2.2, 2.2, 2.2, 'concrete'); C(12, -16, .8, 3, 1.1, 'sandbag');
    C(-15, -22, .8, 3.4, 1.1, 'sandbag'); C(-18, -14, 1.2, 1.2, 1.2, 'crate'); C(-18, -12.8, 1.2, 1.2, 1.2, 'crate'); C(-18.2, -13.4, 1.2, 1.2, 1.2, 'crate', 1.2);
    C(16, -6, 1.4, 1.4, 1.4, 'crate'); C(17.4, -6.4, 1.4, 1.4, 1.4, 'crate'); C(18, 1, 3.2, .6, 1, 'jersey'); C(26, -3, .8, 3.4, 1.1, 'sandbag');
    // spawn cover
    C(-38, 2, .8, 4, 1.1, 'sandbag'); C(-34, 8, 1.4, 1.4, 1.4, 'crate'); C(-33, -5, 2.6, 1.2, 1.2, 'crate'); C(-40, 15, 3.2, .6, 1, 'jersey');
    // light poles
    for (const [px, pz] of [[-22, -20], [14, -29], [-10, 13], [40, -6]]) { C(px, pz, .25, .25, 7, 'steel'); C(px, pz + .7, .4, 1.6, .15, 'steel', 6.9); C(px, pz + 1.3, .35, .5, .18, 'lamp', 6.75, { noCol: 1 }); LAMPS.push({ x: px * s, y: 6.5, z: (pz + 1.3) * s }) }
    // ground paint: lanes and parking bays
    DECOR.push({ t: 'line', x0: -44 * s, z0: -10 * s, x1: -14 * s, z1: -10 * s }, { t: 'line', x0: 14 * s, z0: -31 * s, x1: 14 * s, z1: -28 * s });
    for (let i = 0; i < 4; i++) DECOR.push({ t: 'line', x0: (-31 + i * 3.2) * s, z0: 22 * s, x1: (-31 + i * 3.2) * s, z1: 27 * s });
    DECOR.push({ t: 'patch', x: -30 * s, z: -8 * s, w: 14, d: 10 }, { t: 'patch', x: 8 * s, z: -28 * s, w: 12, d: 7 });
  });
  for (let i = 0; i < 8; i++) { const z = -28 + i * 8; SPAWNS[0].push([-42, z]); SPAWNS[1].push([42, -z]) }
  for (const [x, z] of [[-30, 0], [-22, -2], [-34, 24]]) { SPAWNS[0].push([x, z]); SPAWNS[1].push([-x, -z]) }
}

/* ---------- geometry ---------- */
let SCENE, SUN, HEMI, SKY, LAMPL = [], STATIC = new THREE.Group();
function buildGeometry(quality) {
  const acc = {};
  const A = m => acc[m] || (acc[m] = { p: [], n: [], u: [], i: [] });
  function quad(m, a, b, c, d, nrm, uv) { const g = A(m), o = g.p.length / 3; for (const v of [a, b, c, d]) g.p.push(v[0], v[1], v[2]); for (let k = 0; k < 4; k++) g.n.push(nrm[0], nrm[1], nrm[2]); for (const t of uv) g.u.push(t[0], t[1]); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  for (const b of BOX) {
    if (!b.m) continue; const t = MATS[b.m].tile, x0 = b.min.x, y0 = b.min.y, z0 = b.min.z, x1 = b.max.x, y1 = b.max.y, z1 = b.max.z;
    const U = (a, c) => [a / t, c / t];
    quad(b.m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [U(x0, z1), U(x1, z1), U(x1, z0), U(x0, z0)]);
    if (y0 > .01) quad(b.m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [U(x0, z0), U(x1, z0), U(x1, z1), U(x0, z1)]);
    quad(b.m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [U(x0, y0), U(x1, y0), U(x1, y1), U(x0, y1)]);
    quad(b.m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [U(-x1, y0), U(-x0, y0), U(-x0, y1), U(-x1, y1)]);
    quad(b.m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [U(z1, y0), U(z0, y0), U(z0, y1), U(z1, y1)].map(([a, c]) => [-a, c]));
    quad(b.m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [U(z0, y0), U(z1, y0), U(z1, y1), U(z0, y1)]);
  }
  // ground
  const gt = MATS.ground.tile; quad('ground', [WB.x0, 0, WB.z1], [WB.x1, 0, WB.z1], [WB.x1, 0, WB.z0], [WB.x0, 0, WB.z0], [0, 1, 0], [[WB.x0 / gt, WB.z1 / gt], [WB.x1 / gt, WB.z1 / gt], [WB.x1 / gt, WB.z0 / gt], [WB.x0 / gt, WB.z0 / gt]]);
  for (const d of DECOR) {
    if (d.t === 'line') { const dx = d.x1 - d.x0, dz = d.z1 - d.z0, l = Math.hypot(dx, dz), nx = -dz / l * .07, nz = dx / l * .07, y = .012; quad('paint', [d.x0 - nx, y, d.z0 - nz], [d.x0 + nx, y, d.z0 + nz], [d.x1 + nx, y, d.z1 + nz], [d.x1 - nx, y, d.z1 - nz], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]) }
    else { const y = .008, t = MATS.dirt.tile, x0 = d.x - d.w / 2, x1 = d.x + d.w / 2, z0 = d.z - d.d / 2, z1 = d.z + d.d / 2; quad('dirt', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0 / t, z1 / t], [x1 / t, z1 / t], [x1 / t, z0 / t], [x0 / t, z0 / t]]) }
  }
  const shadows = quality !== 'low';
  for (const m in acc) {
    const g = acc[m], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setIndex(g.i);
    const mesh = new THREE.Mesh(geo, matFor(m)); mesh.castShadow = shadows && m !== 'ground' && m !== 'paint' && m !== 'dirt'; mesh.receiveShadow = shadows; mesh.matrixAutoUpdate = false; STATIC.add(mesh);
  }
  for (const c of CYL) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, c.h, 28, 1), new THREE.MeshStandardMaterial({ color: 0xc7c1b3, roughness: .55, metalness: .4, map: TEX.metal.map, normalMap: TEX.metal.nrm }));
    m.position.set(c.x, c.h / 2, c.z); m.castShadow = m.receiveShadow = shadows; STATIC.add(m);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(c.r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.material); cap.scale.y = .25; cap.position.set(c.x, c.h, c.z); cap.castShadow = shadows; STATIC.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(c.r + .02, c.r + .02, .5, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xa8401f, roughness: .7 })); band.position.set(c.x, 2.6, c.z); STATIC.add(band);
  }
  SCENE.add(STATIC);
}
const MATCACHE = {};
function matFor(m) {
  if (MATCACHE[m]) return MATCACHE[m]; const M = MATS[m], o = { color: M.color, roughness: M.rough, metalness: M.metal, ...M.extra };
  if (M.tex) { o.map = TEX[M.tex].map; o.normalMap = TEX[M.tex].nrm; o.normalScale = new THREE.Vector2(.9, .9) }
  return MATCACHE[m] = new THREE.MeshStandardMaterial(o);
}

/* ---------- lighting ---------- */
const LIGHTING = {
  dusk: { sun: [-.62, .38, -.3], sunC: 0xffad72, sunI: 3.4, hemS: 0x8fa3c2, hemG: 0x5a4a3c, hemI: 1.05, fog: 0xa18d7f, fogD: .0105, top: 0x24304a, mid: 0x8f7c86, hor: 0xf0a366, lampI: 40, exp: 1.15 },
  night: { sun: [.3, .75, .45], sunC: 0x9fb3d6, sunI: .38, hemS: 0x2a3550, hemG: 0x0d0c0b, hemI: .6, fog: 0x10141b, fogD: .021, top: 0x05070c, mid: 0x0d1220, hor: 0x2a2630, lampI: 220, exp: 1.25 },
};
let LIGHT = 'dusk', ENVT = null;
function setupLights(variant, quality) {
  LIGHT = variant; const L = LIGHTING[variant];
  if (SUN) { SCENE.remove(SUN, SUN.target, HEMI, SKY); for (const l of LAMPL) SCENE.remove(l) }
  SCENE.fog = new THREE.FogExp2(L.fog, L.fogD); SCENE.background = new THREE.Color(L.fog);
  HEMI = new THREE.HemisphereLight(L.hemS, L.hemG, L.hemI); SCENE.add(HEMI);
  SUN = new THREE.DirectionalLight(L.sunC, L.sunI); const sd = V3(...L.sun).normalize(); SUN.position.copy(sd).multiplyScalar(90); SUN.target.position.set(0, 0, 0); SCENE.add(SUN, SUN.target);
  if (quality !== 'low') { SUN.castShadow = true; const S = quality === 'high' ? 4096 : 2048; SUN.shadow.mapSize.set(S, S); const c = SUN.shadow.camera; c.left = -58; c.right = 58; c.top = 58; c.bottom = -58; c.near = 10; c.far = 200; SUN.shadow.bias = -.0004; SUN.shadow.normalBias = .03 }
  // sky dome
  const sg = new THREE.SphereGeometry(500, 32, 16), sm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(L.top) }, mid: { value: new THREE.Color(L.mid) }, hor: { value: new THREE.Color(L.hor) }, sun: { value: sd }, night: { value: variant === 'night' ? 1 : 0 } },
    vertexShader: 'varying vec3 vd;void main(){vd=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: 'uniform vec3 top,mid,hor,sun;uniform float night;varying vec3 vd;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float y=vd.y;vec3 c=mix(hor,mid,smoothstep(-.02,.18,y));c=mix(c,top,smoothstep(.15,.7,y));float s=max(dot(vd,sun),0.);c+=vec3(1.,.62,.32)*pow(s,8.)*.55*(1.-night)+vec3(1.,.8,.55)*pow(s,900.)*4.*(1.-night);c+=vec3(.75,.82,1.)*pow(s,2000.)*3.*night;if(night>.5){vec2 g=floor(vd.xz/(vd.y+.4)*260.);float st=step(.997,h(g))*smoothstep(.05,.4,y);c+=vec3(st)*.8;}c=mix(c,hor*.55,smoothstep(.0,-.25,y));gl_FragColor=vec4(c,1.);}' });
  SKY = new THREE.Mesh(sg, sm); SKY.renderOrder = -1; SCENE.add(SKY);
  // image-based light from the same sky, so metal reads as metal
  if (typeof REN !== 'undefined' && REN) {
    const pm = new THREE.PMREMGenerator(REN), es = new THREE.Scene(); es.add(new THREE.Mesh(sg, sm));
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.hemG).multiplyScalar(.6) })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -3; es.add(gnd);
    if (ENVT) ENVT.dispose(); ENVT = pm.fromScene(es, .04, .1, 600); SCENE.environment = ENVT.texture; if (VM.scene) VM.scene.environment = ENVT.texture; pm.dispose();
  }
  // sodium lamps: only the outdoor poles get real lights, kept to a handful
  LAMPL = [];
  const want = quality === 'low' ? 2 : 6;
  LAMPS.slice(0, 64).forEach((p, i) => { if (LAMPL.length >= want) return; const l = new THREE.PointLight(0xff9a3c, p.inside ? L.lampI * .5 : L.lampI, 26, 2); l.position.set(p.x, p.y, p.z); SCENE.add(l); LAMPL.push(l) });
  matFor('lamp').emissiveIntensity = variant === 'night' ? 6 : 2.5;
}

/* ---------- collision ---------- */
let SOLID = [];
function prepCollision() { SOLID = BOX.filter(b => !b.noCol) }
function overlapAny(x0, y0, z0, x1, y1, z1) { for (const b of SOLID) if (x1 > b.min.x && x0 < b.max.x && y1 > b.min.y && y0 < b.max.y && z1 > b.min.z && z0 < b.max.z) return b; return null }
// move an upright box (feet at p, radius r, height h) with step-up; returns {ground}
function moveBody(p, v, dt, r, h, step = .55) {
  let ground = false;
  const tryAxis = (ax, d) => {
    if (!d) return; const o = p[ax]; p[ax] += d;
    let b = overlapAny(p.x - r, p.y + .01, p.z - r, p.x + r, p.y + h, p.z + r);
    if (!b) return;
    const up = b.max.y - p.y;
    if (up > 0 && up <= step && !overlapAny(p.x - r, b.max.y + .01, p.z - r, p.x + r, b.max.y + h, p.z + r)) { p.y = b.max.y + .001; return }
    p[ax] = o; v[ax] = 0;
  };
  tryAxis('x', v.x * dt); tryAxis('z', v.z * dt);
  p.y += v.y * dt;
  const b = overlapAny(p.x - r, p.y, p.z - r, p.x + r, p.y + h, p.z + r);
  if (b) { if (v.y <= 0) { p.y = b.max.y; ground = true } else p.y = b.min.y - h - .001; v.y = 0 }
  if (p.y <= 0) { p.y = 0; v.y = Math.max(0, v.y); ground = true }
  if (!ground && v.y <= 0 && overlapAny(p.x - r, p.y - .06, p.z - r, p.x + r, p.y, p.z + r)) ground = true;
  p.x = clamp(p.x, WB.x0 + 1.4, WB.x1 - 1.4); p.z = clamp(p.z, WB.z0 + 1.4, WB.z1 - 1.4);
  return ground;
}
// ray vs world boxes (slab). returns {t, n} or null
function rayBox(o, d, b, maxT) {
  let t0 = 0, t1 = maxT, ax = -1, sg = 0;
  for (let i = 0; i < 3; i++) {
    const k = i === 0 ? 'x' : i === 1 ? 'y' : 'z', inv = 1 / d[k]; let a = (b.min[k] - o[k]) * inv, c = (b.max[k] - o[k]) * inv, s = -1;
    if (a > c) { const t = a; a = c; c = t; s = 1 }
    if (a > t0) { t0 = a; ax = i; sg = s } if (c < t1) t1 = c; if (t0 > t1) return null;
  }
  if (ax < 0) return null; return { t: t0, ax, sg };
}
const _n = V3();
function rayWorld(o, d, maxT = 300) {
  let best = null, bt = maxT;
  for (const b of SOLID) { if (b.roof && o.y < b.min.y && d.y <= 0) continue; const r = rayBox(o, d, b, bt); if (r && r.t < bt) { bt = r.t; best = r; best.b = b } }
  if (d.y < 0) { const tg = -o.y / d.y; if (tg > 0 && tg < bt) { bt = tg; best = { t: tg, ax: 1, sg: 1, ground: 1 } } }
  if (!best) return null; const n = V3(); n.setComponent(best.ax, best.sg); return { t: bt, n, b: best.b, ground: best.ground };
}
function losClear(a, b) { const d = V3().subVectors(b, a), l = d.length(); d.divideScalar(l); const h = rayWorld(a, d, l); return !h; }

/* ---------- nav grid for bots ---------- */
const NAV = { nx: 92, nz: 68, h: null, cells: [] };
function navHeightAt(x, z) {
  let top = 0; const hit = [];
  for (const b of SOLID) { if (b.roof) continue; if (x > b.min.x - .05 && x < b.max.x + .05 && z > b.min.z - .05 && z < b.max.z + .05) hit.push(b) }
  for (const b of hit) { if (b.min.y > 2.2) continue; if (b.max.y > 3.45) return NaN; if (b.max.y > top) top = b.max.y }
  for (const b of hit) if (b.min.y > top - .01 && b.min.y < top + 1.9) return NaN;
  return top;
}
function buildNav() {
  const { nx, nz } = NAV, H = new Float32Array(nx * nz); NAV.cells = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = WB.x0 + i + .5, z = WB.z0 + j + .5; let h = navHeightAt(x, z);
    if (!isNaN(h)) { for (const [dx, dz] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45], [.35, .35], [-.35, .35], [.35, -.35], [-.35, -.35]]) { const k = navHeightAt(x + dx, z + dz); if (isNaN(k) || k > h + .3) { h = NaN; break } } }
    if (x < WB.x0 + 1.6 || x > WB.x1 - 1.6 || z < WB.z0 + 1.6 || z > WB.z1 - 1.6) h = NaN;
    H[j * nx + i] = h;
  }
  NAV.h = H;
  // keep only cells reachable from the spawns
  const seen = new Uint8Array(nx * nz), q = [nearestWalk(cellOf(-42, 0))]; seen[q[0]] = 1;
  while (q.length) { const c = q.pop(), ci = c % nx, cj = Math.floor(c / nx); NAV.cells.push(c);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i; if (seen[k] || isNaN(H[k]) || Math.abs(H[k] - H[c]) > .6) continue; seen[k] = 1; q.push(k) } }
  for (let k = 0; k < H.length; k++) if (!seen[k]) H[k] = NaN;
}
const cellOf = (x, z) => { const i = clamp(Math.floor(x - WB.x0), 0, NAV.nx - 1), j = clamp(Math.floor(z - WB.z0), 0, NAV.nz - 1); return j * NAV.nx + i };
const cellPos = c => V3(WB.x0 + (c % NAV.nx) + .5, NAV.h[c], WB.z0 + Math.floor(c / NAV.nx) + .5);
function nearestWalk(c) { if (!isNaN(NAV.h[c])) return c; const i0 = c % NAV.nx, j0 = Math.floor(c / NAV.nx); for (let r = 1; r < 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= NAV.nx || j >= NAV.nz) continue; const k = j * NAV.nx + i; if (!isNaN(NAV.h[k])) return k } return -1 }
function findPath(from, to) {
  const { nx, nz, h } = NAV; let s = nearestWalk(cellOf(from.x, from.z)), e = nearestWalk(cellOf(to.x, to.z)); if (s < 0 || e < 0) return null;
  const g = new Float32Array(nx * nz).fill(1e9), came = new Int32Array(nx * nz).fill(-1), closed = new Uint8Array(nx * nz), heap = [];
  const ex = e % nx, ez = Math.floor(e / nx), hu = c => { const dx = Math.abs(c % nx - ex), dz = Math.abs(Math.floor(c / nx) - ez); return Math.max(dx, dz) + .414 * Math.min(dx, dz) };
  const push = (c, f) => { heap.push([f, c]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return top };
  g[s] = 0; push(s, hu(s)); let n = 0;
  while (heap.length && n++ < 9000) {
    const [, c] = pop(); if (c === e) break; if (closed[c]) continue; closed[c] = 1; const ci = c % nx, cj = Math.floor(c / nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i; if (isNaN(h[k]) || closed[k] || Math.abs(h[k] - h[c]) > .6) continue;
      if (di && dj && (isNaN(h[cj * nx + i]) || isNaN(h[j * nx + ci]) || Math.abs(h[cj * nx + i] - h[c]) > .6 || Math.abs(h[j * nx + ci] - h[c]) > .6)) continue;
      const ng = g[c] + (di && dj ? 1.414 : 1) + Math.abs(h[k] - h[c]) * 2; if (ng < g[k]) { g[k] = ng; came[k] = c; push(k, ng + hu(k)) }
    }
  }
  if (came[e] < 0 && s !== e) return null;
  const path = []; for (let c = e; c >= 0 && c !== s; c = came[c]) path.push(c); path.reverse();
  // string pulling
  const pts = path.map(cellPos), out = []; let a = cellPos(s);
  for (let i = 0; i < pts.length; i++) { if (i === pts.length - 1 || !walkLine(a, pts[i + 1])) { out.push(pts[i]); a = pts[i] } }
  return out;
}
function walkLine(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .4); let ph = NAV.h[cellOf(a.x, a.z)]; for (let k = 1; k <= n; k++) { const t = k / n, c = cellOf(lerp(a.x, b.x, t), lerp(a.z, b.z, t)), hh = NAV.h[c]; if (isNaN(hh) || Math.abs(hh - ph) > .6) return false; ph = hh } return true }
