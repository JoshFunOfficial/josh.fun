/* =========================== weapons, gear, models, effects =========================== */
// m: model spec. rl receiver length, rh height, hg handguard length, bl barrel length, mag type, stock type, col colour scheme
const GUNS = {
  kr16: { n: 'KR-16', cat: 'Assault rifle', cls: 'ar', slot: 1, dmg: 27, hs: 1.9, rpm: 780, modes: ['auto', 'semi'], mag: 30, res: 150, rl: 2.1, rle: 2.7, sp: [.05, .006], mv: .03, rec: [.021, .007], rng: [32, 70, .72], ads: .22, spd: .95, opts: ['iron', 'dot', 'x3'], snd: { f: 1150, body: .12, th: 95, crack: 1, vol: 1 }, lvl: 0,
    m: { rl: .3, rh: .075, hg: .26, bl: .16, br: .011, mag: 'curved', stock: 'fixed', col: 'black', rail: 1 } },
  vks47: { n: 'VKS-47', cat: 'Assault rifle', cls: 'ar', slot: 1, dmg: 33, hs: 1.9, rpm: 600, modes: ['auto', 'semi'], mag: 30, res: 150, rl: 2.4, rle: 3, sp: [.055, .008], mv: .035, rec: [.03, .011], rng: [30, 65, .7], ads: .24, spd: .93, opts: ['iron', 'dot', 'x3'], snd: { f: 900, body: .15, th: 80, crack: 1.1, vol: 1.1 }, lvl: 2,
    m: { rl: .32, rh: .08, hg: .22, bl: .2, br: .012, mag: 'curved2', stock: 'wood', col: 'wood' } },
  br308: { n: 'BR-308', cat: 'Battle rifle', cls: 'ar', slot: 1, dmg: 44, hs: 1.8, rpm: 470, modes: ['semi', 'auto'], mag: 20, res: 100, rl: 2.4, rle: 3, sp: [.055, .004], mv: .04, rec: [.042, .012], rng: [40, 90, .75], ads: .27, spd: .9, opts: ['iron', 'dot', 'x3'], snd: { f: 800, body: .17, th: 75, crack: 1.3, vol: 1.25 }, lvl: 4,
    m: { rl: .34, rh: .085, hg: .3, bl: .2, br: .013, mag: 'straight', stock: 'fixed', col: 'tan', rail: 1 } },
  mpk9: { n: 'MPK-9', cat: 'Submachine gun', cls: 'smg', slot: 1, dmg: 22, hs: 1.6, rpm: 900, modes: ['auto', 'semi'], mag: 30, res: 180, rl: 1.9, rle: 2.3, sp: [.04, .012], mv: .015, rec: [.016, .009], rng: [12, 30, .55], ads: .16, spd: 1.04, opts: ['iron', 'dot'], snd: { f: 1500, body: .08, th: 110, crack: .6, vol: .8 }, lvl: 0,
    m: { rl: .24, rh: .07, hg: .1, bl: .07, br: .01, mag: 'straight', stock: 'skeleton', col: 'black', rail: 1 } },
  vx45: { n: 'VX-45', cat: 'Submachine gun', cls: 'smg', slot: 1, dmg: 30, hs: 1.6, rpm: 640, modes: ['auto', 'semi'], mag: 25, res: 150, rl: 2, rle: 2.4, sp: [.042, .01], mv: .016, rec: [.02, .008], rng: [14, 32, .58], ads: .17, spd: 1.03, opts: ['iron', 'dot'], snd: { f: 1250, body: .1, th: 90, crack: .5, vol: .85 }, lvl: 3,
    m: { rl: .27, rh: .085, hg: .06, bl: .05, br: .012, mag: 'straight', stock: 'skeleton', col: 'tan', boxy: 1 } },
  hl60: { n: 'HL-60', cat: 'Light machine gun', cls: 'lmg', slot: 1, dmg: 31, hs: 1.7, rpm: 640, modes: ['auto'], mag: 100, res: 200, rl: 5.2, rle: 5.8, sp: [.07, .009], mv: .05, rec: [.024, .012], rng: [35, 75, .72], ads: .38, spd: .84, opts: ['iron', 'dot', 'x3'], snd: { f: 950, body: .15, th: 80, crack: 1.1, vol: 1.15 }, lvl: 5,
    m: { rl: .38, rh: .1, hg: .26, bl: .26, br: .014, mag: 'box', stock: 'fixed', col: 'black', bipod: 1 } },
  b870: { n: 'Breacher 870', cat: 'Shotgun', cls: 'sg', slot: 1, dmg: 15, pel: 9, hs: 1.3, rpm: 72, modes: ['pump'], mag: 7, res: 35, rl: .55, shell: 1, sp: [.07, .055], mv: .02, rec: [.07, .02], rng: [7, 20, .25], ads: .2, spd: .97, opts: ['iron', 'dot'], snd: { f: 600, body: .22, th: 70, crack: 1.4, vol: 1.35 }, lvl: 0,
    m: { rl: .3, rh: .07, hg: .2, bl: .3, br: .016, mag: 'tube', stock: 'fixed', col: 'black', pump: 1 } },
  sas12: { n: 'SAS-12', cat: 'Shotgun', cls: 'sg', slot: 1, dmg: 11, pel: 8, hs: 1.3, rpm: 230, modes: ['semi'], mag: 8, res: 40, rl: 2.6, rle: 3.1, sp: [.075, .06], mv: .02, rec: [.055, .02], rng: [6, 16, .25], ads: .22, spd: .95, opts: ['iron', 'dot'], snd: { f: 650, body: .2, th: 70, crack: 1.3, vol: 1.3 }, lvl: 4,
    m: { rl: .34, rh: .09, hg: .16, bl: .2, br: .017, mag: 'straight', stock: 'fixed', col: 'tan', boxy: 1 } },
  m14: { n: 'M14 EBR', cat: 'Marksman rifle', cls: 'dmr', slot: 1, dmg: 58, hs: 1.9, rpm: 330, modes: ['semi'], mag: 15, res: 75, rl: 2.5, rle: 3.1, sp: [.06, .002], mv: .05, rec: [.05, .012], rng: [50, 110, .8], ads: .3, spd: .91, opts: ['dot', 'x3', 'x8'], snd: { f: 780, body: .18, th: 72, crack: 1.4, vol: 1.3 }, lvl: 3,
    m: { rl: .34, rh: .085, hg: .3, bl: .28, br: .012, mag: 'straight', stock: 'fixed', col: 'tan', rail: 1 } },
  lb338: { n: 'Longbow .338', cat: 'Sniper rifle', cls: 'sr', slot: 1, dmg: 115, hs: 2.2, rpm: 46, modes: ['bolt'], mag: 5, res: 30, rl: 3, rle: 3.6, sp: [.12, .0006], mv: .1, rec: [.09, .015], rng: [100, 200, .9], ads: .4, spd: .88, opts: ['x8', 'x3'], snd: { f: 600, body: .26, th: 60, crack: 1.8, vol: 1.6 }, lvl: 6,
    m: { rl: .38, rh: .08, hg: .32, bl: .38, br: .012, mag: 'box5', stock: 'sniper', col: 'olive', bolt: 1, bipod: 1 } },
  p9: { n: 'P9', cat: 'Pistol', cls: 'pistol', slot: 2, dmg: 25, hs: 1.8, rpm: 420, modes: ['semi'], mag: 15, res: 60, rl: 1.4, rle: 1.7, sp: [.03, .01], mv: .01, rec: [.03, .01], rng: [12, 30, .55], ads: .13, spd: 1.06, opts: ['iron', 'dot'], snd: { f: 1300, body: .09, th: 120, crack: .6, vol: .8 }, lvl: 0,
    m: { pistol: 1, rl: .19, rh: .035, col: 'black' } },
  r357: { n: 'R-357', cat: 'Revolver', cls: 'pistol', slot: 2, dmg: 60, hs: 1.7, rpm: 150, modes: ['semi'], mag: 6, res: 30, rl: 2.6, sp: [.035, .006], mv: .012, rec: [.08, .02], rng: [18, 40, .6], ads: .15, spd: 1.05, opts: ['iron'], snd: { f: 850, body: .16, th: 80, crack: 1.2, vol: 1.2 }, lvl: 2,
    m: { revolver: 1, rl: .22, rh: .04, col: 'steel' } },
  mp18: { n: 'MP-18', cat: 'Machine pistol', cls: 'pistol', slot: 2, dmg: 18, hs: 1.5, rpm: 1050, modes: ['auto', 'semi'], mag: 20, res: 80, rl: 1.6, rle: 1.9, sp: [.045, .02], mv: .012, rec: [.018, .013], rng: [8, 22, .5], ads: .13, spd: 1.06, opts: ['iron', 'dot'], snd: { f: 1500, body: .07, th: 120, crack: .5, vol: .75 }, lvl: 5,
    m: { pistol: 1, rl: .2, rh: .04, col: 'black', ext: 1 } },
};
// global tuning pass: hip spread and recoil scaled into a controllable range
for (const W of Object.values(GUNS)) { W.sp = [W.sp[0] * (W.pel ? 1 : .6), W.sp[1]]; W.rec = [W.rec[0] * (W.cls === 'sr' || W.cls === 'sg' ? .8 : .42), W.rec[1] * .55] }
const KNIFE = { n: 'Combat knife', cls: 'knife', dmg: 55, back: 120, range: 2.1, rate: .55 };
const OPTICS = { iron: { n: 'Iron sights', z: .82 }, dot: { n: 'Red dot', z: .76 }, x3: { n: '3x scope', z: .34 }, x8: { n: '8x scope', z: .12 } };
const LETHAL = { frag: { n: 'Frag grenade', d: 'Bounces, then explodes after 3 seconds.' }, none: { n: 'None', d: '' } };
const TACT = { smoke: { n: 'Smoke grenade', d: 'Thick smoke for 15 seconds. Blocks sight lines.' }, flash: { n: 'Flashbang', d: 'Blinds and deafens anyone facing it.' }, none: { n: 'None', d: '' } };
const GEAR = { vest: { n: 'Plate carrier', d: '+60 armour that soaks body shots.' }, helmet: { n: 'Ballistic helmet', d: 'Headshots deal 40% less damage to you.' }, medkit: { n: 'Field medkit', d: 'Press H to heal 70 HP over 2 seconds. Two uses.' }, adren: { n: 'Adrenaline', d: 'Move 10% faster and aim down sights quicker.' } };
const PRIMS = Object.keys(GUNS).filter(k => GUNS[k].slot === 1), SECS = Object.keys(GUNS).filter(k => GUNS[k].slot === 2);
const STREAKS = { 3: { n: 'Recon drone', d: 'Enemies show on the radar for 20 seconds.' }, 5: { n: 'Resupply', d: 'Full armour, ammo and grenades.' }, 7: { n: 'Artillery', d: 'Shells land on enemy positions.' } };

/* ---------- materials for guns and people ---------- */
const GM = {};
function gunMats() {
  if (GM.black) return GM;
  GM.black = new THREE.MeshStandardMaterial({ color: 0x3b3c3f, roughness: .5, metalness: .3 });
  GM.metal = new THREE.MeshStandardMaterial({ color: 0x46494c, roughness: .38, metalness: .85 });
  GM.steel = new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: .28, metalness: .95 });
  GM.tan = new THREE.MeshStandardMaterial({ color: 0x8b7a5a, roughness: .78, metalness: .05 });
  GM.olive = new THREE.MeshStandardMaterial({ color: 0x4f5440, roughness: .75, metalness: .05 });
  GM.wood = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: .6, metalness: 0, map: TEX.wood && TEX.wood.map });
  GM.glass = new THREE.MeshStandardMaterial({ color: 0x1a2a2a, roughness: .05, metalness: .9, transparent: true, opacity: .55 });
  GM.dot = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  GM.glove = new THREE.MeshStandardMaterial({ color: 0x2c2b26, roughness: .9 });
  GM.sleeve = new THREE.MeshStandardMaterial({ color: 0x5c5544, roughness: .95, map: TEX.dirt && TEX.dirt.map });
  GM.blade = new THREE.MeshStandardMaterial({ color: 0x9a9da0, roughness: .25, metalness: 1 });
  return GM;
}
function bx(g, w, h, d, x, y, z, m, name) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (name) o.name = name; g.add(o); return o }
function cy(g, r, l, x, y, z, m, ax = 'z', seg = 12, name) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg), m); o.position.set(x, y, z); if (ax === 'z') o.rotation.x = Math.PI / 2; else if (ax === 'x') o.rotation.z = Math.PI / 2; if (name) o.name = name; g.add(o); return o }

// builds a gun pointing down -z, grip at origin. returns group with .muzzle and .sight (local points)
function buildGun(id, opt) {
  const W = GUNS[id], M = W.m, G = gunMats(), g = new THREE.Group();
  const body = M.col === 'tan' ? G.tan : M.col === 'olive' ? G.olive : M.col === 'steel' ? G.steel : G.black, furn = M.col === 'wood' ? G.wood : body, met = G.metal;
  let sightY = 0, muzzleZ = 0, top = 0;
  if (M.pistol || M.revolver) {
    const L = M.rl;
    if (M.revolver) { bx(g, .03, .032, L * .5, 0, .055, -L * .25, G.steel); cy(g, .019, .045, 0, .05, -.03, G.steel, 'z', 6, 'cyl'); cy(g, .008, L * .55, 0, .065, -L * .55, G.steel); bx(g, .006, .012, .006, 0, .082, -L * .75, G.steel); bx(g, .028, .085, .045, 0, 0, .025, G.wood).rotation.x = -.25; muzzleZ = -L * .83; top = .076 }
    else { bx(g, .028, .03, L, 0, .062, -L * .4, body, 'slide'); bx(g, .026, .024, L * .85, 0, .036, -L * .38, G.black); bx(g, .027, .09, .04, 0, -.005, .015, G.black).rotation.x = -.22; if (M.ext) bx(g, .02, .06, .03, 0, -.06, .025, G.black); muzzleZ = -L * .9; top = .077; bx(g, .006, .008, .006, 0, top + .004, -L * .82, G.metal) }
    bx(g, .005, .02, .03, 0, .015, -.03, met);
    sightY = top + .006;
    if (opt === 'dot') { bx(g, .026, .02, .035, 0, top + .012, -.01, G.black); const d = bx(g, .004, .004, .002, 0, top + .016, -.025, G.dot); sightY = top + .016 }
  } else {
    const rl = M.rl, rh = M.rh, rw = M.boxy ? .052 : .046, rz0 = .1, rz1 = rz0 - rl;
    bx(g, rw, rh, rl, 0, .02 + rh / 2, (rz0 + rz1) / 2, body);                         // receiver
    bx(g, rw * .8, .018, rl * .8, 0, .02 + rh + .009, (rz0 + rz1) / 2, met);            // top rail
    top = .02 + rh + .018;
    const grip = bx(g, .03, .1, .045, 0, -.03, .03, M.col === 'wood' ? G.wood : G.black); grip.rotation.x = -.3;
    bx(g, .006, .03, .05, 0, .0, -.02, met);                                              // trigger guard
    // handguard
    const hgz0 = rz1, hgz1 = hgz0 - M.hg; if (M.hg > 0) { const hg = bx(g, rw * 1.05, rh * .85, M.hg, 0, .02 + rh * .45, (hgz0 + hgz1) / 2, M.pump ? G.black : furn, M.pump ? 'pump' : null); if (M.rail) for (let i = 0; i < 5; i++) bx(g, rw * 1.1, .006, .012, 0, .02 + rh * .9, hgz0 - M.hg * (i + .5) / 5, met) }
    // barrel
    cy(g, M.br, M.bl + M.hg * .9, 0, .02 + rh * .55, hgz0 - (M.bl + M.hg * .9) / 2, met); muzzleZ = hgz1 - M.bl;
    cy(g, M.br * 1.6, .05, 0, .02 + rh * .55, muzzleZ + .02, G.black);
    if (M.mag === 'tube') cy(g, .012, M.hg + .1, 0, .02 + rh * .1, hgz0 - (M.hg + .1) / 2, met);
    // magazine
    const mg = new THREE.Group(); mg.name = 'mag'; mg.position.set(0, .02, -.09); g.add(mg);
    if (M.mag === 'curved' || M.mag === 'curved2') { for (let i = 0; i < 4; i++) { const s = bx(mg, .026, .05, .062, 0, -.025 - i * .042, -i * .016, M.mag === 'curved2' ? G.metal : G.black); s.rotation.x = .18 + i * .06 } }
    else if (M.mag === 'straight') bx(mg, .026, .14, .055, 0, -.07, 0, G.black);
    else if (M.mag === 'box') { bx(mg, .09, .11, .1, .035, -.05, 0, G.olive); }
    else if (M.mag === 'box5') bx(mg, .03, .05, .07, 0, -.025, 0, G.black);
    // stock
    if (M.stock === 'fixed') { bx(g, .036, .06, .2, 0, .045, rz0 + .1, M.col === 'black' ? G.black : body); bx(g, .04, .1, .02, 0, .03, rz0 + .2, G.black) }
    else if (M.stock === 'wood') { const s = bx(g, .036, .07, .25, 0, .03, rz0 + .12, G.wood); s.rotation.x = .12; bx(g, .04, .11, .02, 0, .01, rz0 + .24, G.black) }
    else if (M.stock === 'skeleton') { bx(g, .01, .01, .2, .015, .07, rz0 + .1, met); bx(g, .01, .01, .2, -.015, .07, rz0 + .1, met); bx(g, .035, .07, .015, 0, .05, rz0 + .2, G.black) }
    else if (M.stock === 'sniper') { bx(g, .04, .07, .26, 0, .04, rz0 + .13, body); bx(g, .036, .03, .1, 0, .09, rz0 + .1, body); bx(g, .045, .12, .02, 0, .03, rz0 + .26, G.black) }
    if (M.bolt) { const b = new THREE.Group(); b.name = 'bolt'; b.position.set(.03, top - .02, rz0 - .05); cy(b, .006, .05, .025, 0, 0, G.steel, 'x'); const k = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), G.steel); k.position.x = .05; b.add(k); g.add(b) }
    if (M.bipod) { bx(g, .008, .008, .12, .02, .02, hgz1 + .06, met); bx(g, .008, .008, .12, -.02, .02, hgz1 + .06, met) }
    // sights
    sightY = top + .022;
    if (opt === 'iron' || !opt) { bx(g, .03, .022, .012, 0, top + .011, rz0 - .03, met); bx(g, .004, .028, .004, 0, top + .014, hgz1 + .02, met); bx(g, .02, .008, .01, 0, top + .004, hgz1 + .02, met) }
    else if (opt === 'dot') { const z = rz1 * .45; bx(g, .034, .006, .05, 0, top + .003, z, met); bx(g, .006, .03, .04, .016, top + .02, z, G.black); bx(g, .006, .03, .04, -.016, top + .02, z, G.black); bx(g, .034, .006, .04, 0, top + .036, z, G.black); bx(g, .026, .022, .002, 0, top + .021, z - .01, G.glass); bx(g, .004, .004, .002, 0, top + .021, z - .012, G.dot); sightY = top + .021 }
    else { const L = opt === 'x8' ? .3 : .14, R = opt === 'x8' ? .02 : .018, y = top + .035, z = rz1 * .4; cy(g, R, L, 0, y, z, G.black, 'z', 16); cy(g, R * 1.35, .05, 0, y, z - L / 2, G.black, 'z', 16); cy(g, R * 1.2, .035, 0, y, z + L / 2, G.black, 'z', 16); bx(g, .02, .028, .02, 0, top + .012, z - L * .25, met); bx(g, .02, .028, .02, 0, top + .012, z + L * .25, met); const lens = cy(g, R * 1.3, .002, 0, y, z - L / 2 - .026, G.glass, 'z', 16); sightY = y }
  }
  g.userData.muzzle = V3(0, (M.pistol || M.revolver) ? top - .012 : .02 + M.rh * .55, muzzleZ);
  g.userData.sight = sightY; g.userData.top = top;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true } });
  return g;
}
function buildKnife() { const G = gunMats(), g = new THREE.Group(); bx(g, .022, .028, .11, 0, 0, .04, G.black); bx(g, .045, .012, .012, 0, 0, -.017, G.metal); const b = bx(g, .004, .03, .17, 0, .003, -.1, G.blade); b.scale.y = 1; bx(g, .004, .012, .05, 0, .017, -.17, G.blade); return g }

/* ---------- view model: arms + current weapon, rendered in its own scene ---------- */
const VM = { scene: null, cam: null, root: null, gun: null, knife: null, arms: null, id: '', opt: '', flash: null, light: null, base: V3(), adsP: V3() };
function initVM() {
  VM.scene = new THREE.Scene(); VM.cam = new THREE.PerspectiveCamera(56, 1, .01, 10);
  VM.hemi = new THREE.HemisphereLight(0xb7c3d6, 0x3a3128, 1.2); VM.sun = new THREE.DirectionalLight(0xffb27a, 2.2); VM.sun.position.set(-.5, 1, .3); VM.scene.add(VM.hemi, VM.sun);
  VM.fill = new THREE.DirectionalLight(0xffe2c4, .8); VM.fill.position.set(.3, .2, 1); VM.scene.add(VM.fill);
  VM.root = new THREE.Group(); VM.scene.add(VM.root);
  const fl = flashTex(); VM.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: fl, color: 0xffc58a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); VM.flash.scale.set(.22, .22, 1); VM.flash.visible = false; VM.scene.add(VM.flash);
  VM.light = new THREE.PointLight(0xffa04a, 0, 3, 2); VM.scene.add(VM.light);
}
function vmLighting(L) { VM.hemi.color.set(L.hemS); VM.hemi.groundColor.set(L.hemG); VM.hemi.intensity = L.hemI * 1.3 + (L === LIGHTING.night ? .7 : 0); VM.sun.color.set(L.sunC); VM.sun.intensity = Math.max(.9, L.sunI * .7) }
function setVM(id, opt) {
  if (VM.gun) VM.root.remove(VM.gun); if (VM.arms) VM.root.remove(VM.arms);
  VM.id = id; VM.opt = opt; const G = gunMats();
  if (id === 'knife') { VM.gun = buildKnife(); VM.gun.userData.sight = 0; VM.gun.userData.muzzle = V3(0, 0, -.2) } else VM.gun = buildGun(id, opt);
  VM.gun.traverse(o => { if (o.isMesh) o.castShadow = false });
  // arms
  const a = new THREE.Group(), pist = id === 'knife' || GUNS[id].m.pistol || GUNS[id].m.revolver;
  const slv = ME ? camoTex(ME.team) : G.sleeve;
  const hand = (x, y, z, rx) => { const h = bx(a, .05, .048, .085, x, y, z, G.glove); h.rotation.x = rx; return h };
  const arm = (x, y, z, ry, rx, l) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.032, .039, l, 10), slv); s.rotation.order = 'YXZ'; s.rotation.set(Math.PI / 2 + rx, ry, 0); s.position.set(x, y, z); a.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .05, 10), G.glove); c.position.set(0, -l / 2 + .03, 0); s.add(c); return s };
  if (id === 'knife') { hand(0, -.01, .03, 0); arm(.03, -.04, .25, .1, .15, .4) }
  else if (pist) { hand(0, -.02, .02, -.25); hand(-.025, -.03, 0, -.2); arm(.04, -.07, .26, .15, .2, .42); arm(-.08, -.08, .24, -.3, .2, .42) }
  else { hand(0, -.035, .04, -.3); const fz = -.1 - GUNS[id].m.rl * .9; hand(-.008, -.005, fz, 0); arm(.05, -.08, .3, .12, .15, .45); arm(-.09, -.09, fz + .21, -.45, .2, .38) }
  VM.arms = a; VM.gun.add(a); VM.root.add(VM.gun);
  const pistol = pist;
  VM.base.set(pistol ? .13 : .13, pistol ? -.14 : -.15, pistol ? -.36 : -.36);
  VM.adsP.set(0, -VM.gun.userData.sight, id === 'knife' ? -.3 : pistol ? -.38 : (opt === 'x8' ? -.26 : -.33));
}
function flashTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.25, 'rgba(255,190,90,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); q.globalCompositeOperation = 'lighter'; q.strokeStyle = 'rgba(255,220,150,.8)'; q.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; q.beginPath(); q.moveTo(64, 64); q.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); q.stroke() } return new THREE.CanvasTexture(c) }
function softTex(r = 255, g = 255, b = 255) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.5, `rgba(${r},${g},${b},.45)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }

/* ---------- world effects ---------- */
const FX = { tracers: [], decals: [], parts: null, smoke: [], flashes: [], booms: [], light: null };
function initFX() {
  const tm = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, -.5);
  for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(tg, tm); m.visible = false; SCENE.add(m); FX.tracers.push({ m, life: 0 }) }
  // bullet holes
  const hc = document.createElement('canvas'); hc.width = hc.height = 32; const hq = hc.getContext('2d'); const hg = hq.createRadialGradient(16, 16, 0, 16, 16, 16); hg.addColorStop(0, 'rgba(10,10,10,1)'); hg.addColorStop(.35, 'rgba(25,22,20,.9)'); hg.addColorStop(.6, 'rgba(60,55,50,.35)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); hq.fillStyle = hg; hq.fillRect(0, 0, 32, 32);
  const dm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), dg = new THREE.PlaneGeometry(.09, .09);
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(dg, dm); m.visible = false; SCENE.add(m); FX.decals.push(m) } FX.di = 0;
  // particles: sparks / dust / blood share one points cloud each
  FX.parts = {};
  for (const [k, size, tex, blend] of [['spark', .05, softTex(255, 210, 140), THREE.AdditiveBlending], ['dust', .5, softTex(190, 175, 155), THREE.NormalBlending], ['blood', .16, softTex(120, 10, 8), THREE.NormalBlending], ['fire', 1.6, softTex(255, 150, 60), THREE.AdditiveBlending]]) {
    const N = k === 'spark' ? 300 : 160, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3).fill(-999); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size, map: tex, transparent: true, depthWrite: false, blending: blend, opacity: k === 'dust' ? .5 : .95, sizeAttenuation: true, fog: true }); const pts = new THREE.Points(geo, m); pts.frustumCulled = false; SCENE.add(pts);
    FX.parts[k] = { pts, pos, v: new Float32Array(N * 3), life: new Float32Array(N), N, i: 0, g: k === 'spark' ? 9 : k === 'blood' ? 6 : k === 'fire' ? -1.5 : -.4 };
  }
  const st = softTex(170, 168, 162); FX.smokeMat = new THREE.SpriteMaterial({ map: st, color: 0xb9b5ad, transparent: true, depthWrite: false, opacity: .0, fog: true });
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(FX.smokeMat.clone()); s.visible = false; SCENE.add(s); FX.smoke.push({ s, life: 0 }) }
  const fm = new THREE.SpriteMaterial({ map: flashTex(), color: 0xffc58a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(fm); s.visible = false; SCENE.add(s); FX.flashes.push({ s, life: 0 }) }
  FX.light = new THREE.PointLight(0xffa04a, 0, 14, 2); SCENE.add(FX.light); FX.lightT = 0;
}
function emit(k, p, n, spd, life, up = 0) { const P = FX.parts[k]; for (let j = 0; j < n; j++) { const i = P.i = (P.i + 1) % P.N; P.pos[i * 3] = p.x; P.pos[i * 3 + 1] = p.y; P.pos[i * 3 + 2] = p.z; P.v[i * 3] = rnd(-1, 1) * spd; P.v[i * 3 + 1] = rnd(-.2, 1) * spd + up; P.v[i * 3 + 2] = rnd(-1, 1) * spd; P.life[i] = life * rnd(.6, 1.2) } }
function tracer(a, b, kind = 1) {
  const t = FX.tracers.find(x => x.life <= 0); if (!t) return; const d = V3().subVectors(b, a), L = d.length(); if (L < 2) return;
  t.a = a.clone(); t.dir = d.divideScalar(L); t.L = L; t.s = 0; t.life = 1; t.m.visible = true; t.m.scale.set(.012 * kind, .012 * kind, Math.min(7, L)); t.m.position.copy(a); t.m.lookAt(b);
}
function impact(p, n, ground, mat) {
  emit('spark', p, mat === 'metal' ? 9 : 4, 3, .25, 1); emit('dust', p.clone().addScaledVector(n, .1), 2, .6, .9, .3);
  const d = FX.decals[FX.di = (FX.di + 1) % FX.decals.length]; d.visible = true; d.position.copy(p).addScaledVector(n, .006); d.lookAt(V3().copy(d.position).add(n)); d.rotateZ(Math.random() * 6);
}
function muzzleWorld(p, big = 1) { const f = FX.flashes.find(x => x.life <= 0); if (f) { f.s.position.copy(p); f.s.scale.setScalar(.5 * big); f.s.visible = true; f.life = .05 } FX.light.position.copy(p); FX.light.intensity = 25 * big; FX.lightT = .05 }
function smokePuff(p, R) { const s = FX.smoke.find(x => x.life <= 0); if (!s) return; s.s.position.set(p.x + rnd(-R, R) * .6, p.y + rnd(.3, 2.2), p.z + rnd(-R, R) * .6); s.s.scale.setScalar(rnd(2.5, 4.5)); s.s.material.opacity = 0; s.max = 15; s.life = 15; s.s.visible = true; s.v = V3(rnd(-.15, .15), rnd(.02, .12), rnd(-.15, .15)) }
function updateFX(dt) {
  for (const t of FX.tracers) { if (t.life <= 0) continue; t.s += 700 * dt; if (t.s > t.L) { t.life = 0; t.m.visible = false; continue } t.m.position.copy(t.a).addScaledVector(t.dir, t.s); t.m.scale.z = Math.min(6, t.L - t.s, t.s + 1) }
  for (const k in FX.parts) { const P = FX.parts[k]; for (let i = 0; i < P.N; i++) { if (P.life[i] <= 0) continue; P.life[i] -= dt; if (P.life[i] <= 0) { P.pos[i * 3 + 1] = -999; continue } P.v[i * 3 + 1] -= P.g * dt; const f = k === 'dust' || k === 'fire' ? .96 : 1; P.v[i * 3] *= f; P.v[i * 3 + 2] *= f; P.pos[i * 3] += P.v[i * 3] * dt; P.pos[i * 3 + 1] += P.v[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.v[i * 3 + 2] * dt; if (P.pos[i * 3 + 1] < .02 && k !== 'fire') { P.pos[i * 3 + 1] = .02; P.v[i * 3 + 1] *= -.3 } } P.pts.geometry.attributes.position.needsUpdate = true }
  for (const s of FX.smoke) { if (s.life <= 0) continue; s.life -= dt; const a = s.max - s.life; s.s.material.opacity = Math.min(.9, a * 1.2, s.life * .4); s.s.position.addScaledVector(s.v, dt); s.s.scale.multiplyScalar(1 + dt * .03); if (s.life <= 0) s.s.visible = false }
  for (const f of FX.flashes) { if (f.life <= 0) continue; f.life -= dt; if (f.life <= 0) f.s.visible = false }
  if (FX.lightT > 0) { FX.lightT -= dt; if (FX.lightT <= 0) FX.light.intensity = 0 }
}

/* ---------- grenades (physics shared by host and clients) ---------- */
const NADES = [];
const nadeGeo = () => NADES.geo || (NADES.geo = new THREE.CylinderGeometry(.035, .035, .1, 10));
function spawnNade(type, pos, vel, owner, id) {
  const m = new THREE.Mesh(nadeGeo(), type === 'frag' ? GM.olive : type === 'smoke' ? GM.tan : GM.steel); m.castShadow = true; m.position.copy(pos); SCENE.add(m);
  const n = { id: id || Math.random().toString(36).slice(2, 9), type, pos: pos.clone(), vel: vel.clone(), owner, t: type === 'frag' ? 3 : 1.6, m, done: false, smokeT: 0 }; NADES.push(n); return n;
}
function stepNade(n, dt) {
  if (n.done) return; n.vel.y -= 9.8 * dt; const d = n.vel.clone().multiplyScalar(dt), L = d.length();
  if (L > 0) { const h = rayWorld(n.pos, d.clone().divideScalar(L), L + .04); if (h) { n.pos.addScaledVector(d, Math.max(0, (h.t - .04) / L)); const ax = h.n.x ? 'x' : h.n.y ? 'y' : 'z'; n.vel[ax] *= -.35; for (const k of ['x', 'y', 'z']) if (k !== ax) n.vel[k] *= .72; if (n.vel.length() > 2) AU.click(n.pos, 1400, .35, .04) } else n.pos.add(d) }
  if (n.pos.y < .035) { n.pos.y = .035; n.vel.y = Math.abs(n.vel.y) * .3; n.vel.x *= .9; n.vel.z *= .9 }
  n.m.position.copy(n.pos); n.m.rotation.x += n.vel.length() * dt * 3; n.m.rotation.z += n.vel.length() * dt * 2;
}
function boomFX(type, p, camPos) {
  const dist = camPos.distanceTo(p);
  if (type === 'frag') { AU.boom(p, dist); emit('fire', p.clone().setY(p.y + .4), 14, 2.5, .45, 1); emit('dust', p, 26, 4, 2.2, 1.5); emit('spark', p, 40, 9, .6, 3); FX.light.position.copy(p).setY(p.y + 1); FX.light.intensity = 600; FX.lightT = .12; for (let i = 0; i < 4; i++) smokePuff(p, 1.5); for (const s of FX.smoke.slice(-4)) {} }
  else if (type === 'smoke') { AU.hiss(p); }
  else if (type === 'flash') { AU.pop(p, 1800); FX.light.position.copy(p).setY(p.y + 1); FX.light.intensity = 2500; FX.lightT = .1; emit('spark', p, 30, 6, .3, 2) }
}
