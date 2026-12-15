/* =========================== soldiers: models, animation, hit tests =========================== */
const TEAMS = [{ n: 'Ash', c: '#d2b07a', camo: [[0x9c8a66, 0x7f6d4e, 0xb7a682, 0x5d5140]], vest: 0x6a5c44, helm: 0x857553 },
               { n: 'Iron', c: '#86b3a8', camo: [[0x58625a, 0x434b44, 0x6f7a70, 0x2e342f]], vest: 0x333a35, helm: 0x4a534c }];
const CAMO = {};
function camoTex(t) {
  if (CAMO[t]) return CAMO[t];
  const [base, a, b, c] = TEAMS[t].camo[0], S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const q = cv.getContext('2d'), im = q.createImageData(S, S), n1 = vnoise(11 + t), n2 = vnoise(21 + t), n3 = vnoise(31 + t);
  const col = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let k = col(base); if (fbm(n1, x / 18, y / 18, 3) > .56) k = col(a); if (fbm(n2, x / 14, y / 22, 3) > .6) k = col(b); if (fbm(n3, x / 10, y / 10, 2) > .66) k = col(c);
    const g = (Math.random() - .5) * 14, i = (y * S + x) * 4; im.data[i] = k[0] + g; im.data[i + 1] = k[1] + g; im.data[i + 2] = k[2] + g; im.data[i + 3] = 255;
  }
  q.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(2, 2);
  return CAMO[t] = new THREE.MeshStandardMaterial({ map: tx, roughness: .95 });
}
const SKIN = [0xc69c7b, 0x8d5f43, 0xe0b899, 0x6b4630, 0xb48466];
function soldierMats(t, ffaIdx) {
  return { camo: camoTex(t), vest: new THREE.MeshStandardMaterial({ color: TEAMS[t].vest, roughness: .9 }), helm: new THREE.MeshStandardMaterial({ color: TEAMS[t].helm, roughness: .75, metalness: .05 }),
    boot: new THREE.MeshStandardMaterial({ color: 0x24211d, roughness: .8 }), glove: GM.glove, skin: new THREE.MeshStandardMaterial({ color: SKIN[(ffaIdx || 0) % SKIN.length], roughness: .7 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5, metalness: .3 }), band: new THREE.MeshStandardMaterial({ color: t ? 0x86b3a8 : 0xd2b07a, roughness: .6, emissive: t ? 0x122520 : 0x251a08 }) };
}
function buildSoldier(a) {
  gunMats(); const M = soldierMats(a.team, a.skin), g = new THREE.Group(), R = {};
  const B = (par, w, h, d, x, y, z, m) => bx(par, w, h, d, x, y, z, m);
  const hips = new THREE.Group(); hips.position.y = .95; g.add(hips); R.hips = hips;
  B(hips, .34, .2, .22, 0, 0, 0, M.camo);
  for (const s of [1, -1]) {
    const th = new THREE.Group(); th.position.set(.1 * s, -.04, 0); hips.add(th);
    B(th, .15, .46, .17, 0, -.23, 0, M.camo); B(th, .08, .12, .14, .09 * s, -.22, 0, M.vest); // thigh + pocket
    const kn = new THREE.Group(); kn.position.y = -.46; th.add(kn);
    B(kn, .13, .44, .14, 0, -.21, 0, M.camo); B(kn, .15, .1, .07, 0, 0, -.07, M.dark);           // shin + knee pad
    B(kn, .14, .1, .27, 0, -.45, -.04, M.boot);
    R['th' + s] = th; R['kn' + s] = kn;
  }
  const torso = new THREE.Group(); torso.position.y = .1; hips.add(torso); R.torso = torso;
  B(torso, .38, .5, .22, 0, .25, 0, M.camo);
  B(torso, .42, .36, .28, 0, .3, 0, M.vest);                                                    // plate carrier
  for (let i = 0; i < 3; i++) B(torso, .1, .12, .06, -.13 + i * .13, .2, -.16, M.vest);         // mag pouches
  B(torso, .12, .16, .06, .14, .36, .15, M.dark);                                               // radio
  B(torso, .44, .08, .3, 0, .5, 0, M.vest);                                                     // shoulders
  B(torso, .06, .05, .3, .23, .42, 0, M.band);                                                  // team armband
  const neck = new THREE.Group(); neck.position.y = .56; torso.add(neck); R.head = neck;
  B(neck, .09, .08, .09, 0, .02, 0, M.skin);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 10), M.skin); head.scale.set(.95, 1.12, 1.05); head.position.y = .15; neck.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(.135, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55), M.helm); helm.position.y = .17; helm.scale.set(1, .95, 1.08); neck.add(helm);
  B(neck, .2, .035, .05, 0, .16, -.1, M.dark);                                                  // goggles band
  B(neck, .05, .05, .04, 0, .27, -.11, M.dark);                                                 // NVG mount
  B(neck, .17, .08, .1, 0, .07, -.05, M.vest);                                                  // face wrap
  // arms holding the rifle; this group pitches with aim
  const arms = new THREE.Group(); arms.position.set(0, .44, 0); torso.add(arms); R.arms = arms;
  const ua = (x, ry, rx, l) => { const o = B(arms, .1, .1, l, x, -.06, -l / 2 + .04, M.camo); o.rotation.set(rx, ry, 0); return o };
  ua(.2, .25, .35, .32); ua(-.2, -.45, .3, .34);
  B(arms, .085, .085, .3, .14, -.16, -.3, M.camo).rotation.y = -.2;
  B(arms, .085, .085, .32, -.08, -.12, -.36, M.camo).rotation.y = .45;
  B(arms, .07, .07, .08, .08, -.17, -.42, M.glove); B(arms, .07, .07, .08, 0, -.12, -.55, M.glove);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false } });
  a.rig = R; a.model = g; g.userData.actor = a;
  setSoldierGun(a, a.w || a.lo.p);
  SCENE.add(g);
}
function setSoldierGun(a, id) {
  const R = a.rig; if (!R) return; if (R.gun) R.arms.remove(R.gun);
  const k = id === 'knife' ? a.lo.s : id; if (!GUNS[k]) return;
  const gun = buildGun(k, GUNS[k].slot === 1 ? (a.lo.opt === 'x3' || a.lo.opt === 'x8' ? a.lo.opt : 'dot') : 'iron'); gun.position.set(.08, -.13, -.3); if (GUNS[k].slot === 2) gun.position.set(.03, -.12, -.48);
  R.arms.add(gun); R.gun = gun; R.gunId = k;
}
const _hv = V3();
function animSoldier(a, dt) {
  const R = a.rig; if (!R) return; const g = a.model;
  g.position.copy(a.rpos || a.pos); g.rotation.y = a.ryaw ?? a.yaw;
  if (!a.alive) { a.dieT = (a.dieT || 0) + dt; const t = Math.min(1, a.dieT / .45); g.rotation.x = -t * t * 1.45 * (a.dieDir || 1); g.rotation.z = t * .3 * (a.dieSide || 1); R.hips.position.y = lerp(.95, .25, t); g.visible = a.dieT < 6; return }
  g.rotation.x = g.rotation.z = 0; g.visible = !a.me;
  const sp = Math.hypot(a.vel.x, a.vel.z), cr = a.crouch || 0;
  a.ph = (a.ph || 0) + sp * dt * 2.4; const sw = Math.sin(a.ph) * Math.min(1, sp / 4) * (1 - cr * .5);
  R.hips.position.y = lerp(.95, .62, cr) + Math.abs(Math.cos(a.ph)) * .03 * Math.min(1, sp / 3);
  for (const s of [1, -1]) { const ph = s * sw; R['th' + s].rotation.x = ph * .7 - cr * 1.25; R['kn' + s].rotation.x = Math.max(0, -Math.sin(a.ph * s + (s > 0 ? 0 : Math.PI))) * .9 * Math.min(1, sp / 3) + cr * 2.1 }
  R.torso.rotation.x = cr * .25; R.torso.rotation.y = 0;
  const p = a.rpitch ?? a.pitch; R.arms.rotation.x = p - cr * .25; R.head.rotation.x = p * .6 - cr * .2;
  R.torso.rotation.z = (a.lean || 0) * -.25;
  if (a.w !== R.gunId && !(a.w === 'knife' && R.gunId === a.lo.s)) setSoldierGun(a, a.w);
}
function killSoldierModel(a) { if (a.model) { SCENE.remove(a.model); a.model.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose() }); a.model = null; a.rig = null } }
function muzzleOf(a) { const R = a.rig; if (!R || !R.gun) return V3().copy(a.pos).setY(a.pos.y + 1.4); a.model.updateMatrixWorld(true); return R.gun.localToWorld(R.gun.userData.muzzle.clone()) }

/* ---------- hit volumes: head sphere + body cylinder ---------- */
const eyeH = a => lerp(1.62, 1.12, a.crouch || 0);
function headPos(a, p = a.rpos || a.pos) { return V3(p.x, p.y + eyeH(a) + .04, p.z) }
// ray vs actor. returns {t, part} or null
function rayActor(o, d, a, maxT, p = a.rpos || a.pos) {
  let best = null;
  const h = headPos(a, p), oc = V3().subVectors(o, h), b = oc.dot(d), c = oc.lengthSq() - .17 * .17, disc = b * b - c;
  if (disc > 0) { const t = -b - Math.sqrt(disc); if (t > 0 && t < maxT) best = { t, part: 'head' } }
  // vertical cylinder radius .3 from feet to shoulders
  const top = p.y + eyeH(a) - .12, R = .3, ox = o.x - p.x, oz = o.z - p.z, A = d.x * d.x + d.z * d.z, B = 2 * (ox * d.x + oz * d.z), C = ox * ox + oz * oz - R * R, D = B * B - 4 * A * C;
  if (D > 0 && A > 1e-9) { const t = (-B - Math.sqrt(D)) / (2 * A); if (t > 0 && t < (best ? best.t : maxT)) { const y = o.y + d.y * t; if (y > p.y && y < top) best = { t, part: y - p.y < .85 * (top - p.y) / 1.5 ? 'legs' : 'body' } } }
  return best;
}
