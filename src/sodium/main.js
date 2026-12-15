/* =========================== boot, menus, render loop =========================== */
const G = { st: 'boot', ending: false };
let CANVAS, REN, ZONEM = null;
const TIPS = [
  ['FIELD NOTE', 'Crouching tightens your spread and steadies recoil.'],
  ['FIELD NOTE', 'Hold Shift while scoped to steady your breath for a few seconds.'],
  ['FIELD NOTE', 'Plate carriers soak body shots. They do nothing for your head.'],
  ['FIELD NOTE', 'Shots you hear show the shooter on everyone\'s radar for a moment.'],
  ['FIELD NOTE', 'Smoke blocks sight lines for bots and people alike.'],
  ['FIELD NOTE', 'Turn away from a flashbang and it only dazzles you.'],
  ['FIELD NOTE', 'Lean with Q and E to peek without stepping out.'],
  ['FIELD NOTE', 'A knife to the back is always lethal.'],
  ['DEPOT 9', 'The orange container in the yard has stairs. The high ground covers the middle.'],
  ['DEPOT 9', 'The warehouse has a door on every side. Watch your back inside.'],
  ['FIELD NOTE', 'Three kills in one life calls a recon drone. Seven calls artillery.'],
  ['FIELD NOTE', 'Health comes back after six seconds out of the fight.'],
];

/* ---------- loading screen ---------- */
const BOOT = { t0: performance.now(), raf: 0, pct: 0 };
function bootLog(s) { const el = $('#ldlog'), d = document.createElement('div'), t = ((performance.now() - BOOT.t0) / 1000).toFixed(3).padStart(6, '0'); d.innerHTML = `[${t}] <span>${s}</span>`; el.append(d); while (el.children.length > 4) el.firstChild.remove() }
function bootStage(name, pct) { $('#ldst').textContent = name; BOOT.pct = pct; $('#ldbar').style.width = pct + '%'; $('#ldpc').textContent = Math.round(pct) + '%' }
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
function topo() {
  const c = $('#topo'), q = c.getContext('2d'), n = vnoise(7); let t = 0, tip = 0, tipT = 0;
  const loop = () => {
    if ($('#boot').hidden) return; BOOT.raf = requestAnimationFrame(loop);
    const W = c.clientWidth, H = c.clientHeight; if (c.width !== W) { c.width = W; c.height = H }
    t += .004; tipT -= 1 / 60; if (tipT <= 0) { tipT = 4.5; const [a, b] = TIPS[tip++ % TIPS.length]; $('#ldtip').innerHTML = `<b>${a}</b>${b}` }
    if ((t * 250 | 0) % 2) return;
    q.clearRect(0, 0, W, H); const cs = 14, nx = Math.ceil(W / cs) + 1, ny = Math.ceil(H / cs) + 1, f = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[j * nx + i] = fbm(n, i * .045 + t, j * .045 - t * .6, 3);
    for (let L = 0; L < 9; L++) {
      const lv = .3 + L * .05; q.strokeStyle = L % 3 === 0 ? 'rgba(255,138,30,.55)' : 'rgba(255,138,30,.2)'; q.lineWidth = L % 3 === 0 ? 1.4 : 1; q.beginPath();
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = f[j * nx + i], b = f[j * nx + i + 1], cc = f[(j + 1) * nx + i + 1], d = f[(j + 1) * nx + i], k = (a > lv) | (b > lv) << 1 | (cc > lv) << 2 | (d > lv) << 3; if (!k || k === 15) continue;
        const x = i * cs, y = j * cs, e = [[x + cs * (lv - a) / (b - a), y], [x + cs, y + cs * (lv - b) / (cc - b)], [x + cs * (lv - d) / (cc - d), y + cs], [x, y + cs * (lv - a) / (d - a)]];
        const segs = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [0, 2], 10: [0, 1, 2, 3], 11: [1, 2], 12: [1, 3], 13: [0, 1], 14: [0, 3] }[k];
        for (let s = 0; s < segs.length; s += 2) { q.moveTo(...e[segs[s]]); q.lineTo(...e[segs[s + 1]]) }
      }
      q.stroke();
    }
    const sy = (t * 900) % (H + 200) - 100, g = q.createLinearGradient(0, sy - 60, 0, sy); g.addColorStop(0, 'rgba(255,138,30,0)'); g.addColorStop(1, 'rgba(255,138,30,.12)'); q.fillStyle = g; q.fillRect(0, sy - 60, W, 60);
    q.fillStyle = 'rgba(255,179,92,.7)'; q.font = '11px IBM Plex Mono'; q.fillText('GRID 34T · DEPOT 9 · ELEV ' + (120 + Math.sin(t * 3) * 4).toFixed(1) + ' M', 24, 30);
  };
  loop();
}
async function boot() {
  topo(); persist();
  const q = SAVE.set.q;
  bootStage('Initialising renderer', 3); await frame();
  CANVAS = $('#gl');
  try { REN = new THREE.WebGLRenderer({ canvas: CANVAS, antialias: q !== 'low', powerPreference: 'high-performance', stencil: false }) }
  catch (e) { bootStage('This browser cannot run WebGL', 0); $('#ldlog').innerHTML = '<div>Sodium needs WebGL. Try another browser, or turn on hardware acceleration.</div>'; return }
  REN.outputColorSpace = THREE.SRGBColorSpace; REN.toneMapping = THREE.ACESFilmicToneMapping; REN.autoClear = false;
  REN.shadowMap.enabled = q !== 'low'; REN.shadowMap.type = THREE.PCFSoftShadowMap; applyQuality();
  SCENE = new THREE.Scene(); CAM = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .05, 600); CAM.rotation.order = 'YXZ';
  bootLog('WebGL ' + (REN.capabilities.isWebGL2 ? '2' : '1') + ' · ' + (REN.capabilities.maxTextureSize) + ' max texture');
  bootStage('Generating surfaces', 8); await frame();
  const names = ['concrete', 'asphalt', 'corrugated steel', 'cinder block', 'timber', 'sandbags', 'ground cover']; let ni = 0, steps = [];
  genTextures(() => { steps.push(names[ni++]) });
  for (const s of steps) { bootLog(s + ' 256² · normal map baked'); }
  bootStage('Surveying Depot 9', 38); await frame();
  buildMap(); prepCollision(); bootLog(BOX.length + ' solids · ' + CYL.length + ' tanks · ' + LAMPS.length + ' sodium lamps');
  bootStage('Raising structures', 48); await frame();
  buildGeometry(q); bootLog('static mesh merged into ' + STATIC.children.length + ' draw calls');
  bootStage('Lighting the yard', 58); await frame();
  setupLights('dusk', q); lampGlows(); REN.toneMappingExposure = LIGHTING.dusk.exp; bootLog('sun 1,950 K · hemisphere · ' + LAMPL.length + ' point lights');
  bootStage('Baking navigation', 68); await frame();
  buildNav(); bootLog('nav grid ' + NAV.nx + '×' + NAV.nz + ' · ' + NAV.cells.length + ' walkable cells');
  bootStage('Arming the depot', 78); await frame();
  gunMats(); initVM(); vmLighting(LIGHTING.dusk); initFX(); camoTex(0); camoTex(1); menuSquad(); bootLog(Object.keys(GUNS).length + ' firearms · ' + 4 + ' grenade types · ' + Object.keys(GEAR).length + ' gear');
  bootStage('Compiling shaders', 88); await frame();
  CAM.position.set(-30, 12, 30); CAM.lookAt(0, 0, 0);
  try { REN.compile(SCENE, CAM); REN.compile(VM.scene, VM.cam) } catch (e) {}
  REN.clear(); REN.render(SCENE, CAM); bootLog('programs linked · first frame drawn');
  bindInput(); bindTouch(); bindMenus(); grain(); addEventListener('resize', resize); resize();
  bootStage('Ready', 100); bootLog('<b style="color:#ff8a1e">all systems nominal</b>');
  requestAnimationFrame(loop);
  const go = $('#ldgo'); go.hidden = false; go.focus();
  const deploy = () => { AU.init(); AU.ui(700); $('#boot').style.transition = 'opacity .5s'; $('#boot').style.opacity = 0; setTimeout(() => { $('#boot').hidden = true; cancelAnimationFrame(BOOT.raf) }, 500); showMenu() };
  go.onclick = deploy;
  if (location.hash === '#demo') deploy();
}
function applyQuality() { const q = SAVE.set.q; REN.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'high' ? 2 : q === 'med' ? 1.25 : .85)) }
function resize() { if (!REN) return; REN.setSize(innerWidth, innerHeight, false); CAM.aspect = innerWidth / innerHeight; CAM.updateProjectionMatrix() }
function grain() { const c = $('#grain'), q = c.getContext('2d'), im = q.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 } q.putImageData(im, 0, 0) }
let GLOWS = [];
function lampGlows() {
  for (const g of GLOWS) SCENE.remove(g); GLOWS = [];
  const night = LIGHT === 'night', tex = softTex(255, 170, 90), cm = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: night ? .07 : .03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const l of LAMPS) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffa050, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: night ? .9 : .55, fog: false })); s.position.set(l.x, l.y + .1, l.z); s.scale.setScalar(night ? 3.4 : 2.2); SCENE.add(s); GLOWS.push(s);
    if (!l.inside) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.8, l.y - .05, 24, 1, true), cm); c.position.set(l.x, l.y / 2, l.z); SCENE.add(c); GLOWS.push(c) }
  }
}
function setLighting(v) { if (LIGHT === v) return; setupLights(v, SAVE.set.q); lampGlows(); REN.toneMappingExposure = LIGHTING[v].exp; vmLighting(LIGHTING[v]); try { REN.compile(SCENE, CAM) } catch (e) {} }

/* ---------- menu backdrop: idle soldiers + slow flyover ---------- */
let SQUAD = [];
function menuSquad() {
  for (const [x, z, y, t, w] of [[-19.5, 6.5, 1.2, 0, 'kr16'], [-18.2, 8.3, 1.2, 0, 'm14'], [-21, 9.2, 1.2, 1, 'hl60']]) {
    const a = newActor('m' + x, '', t, 0, { ...DEF.lo, p: w }); a.pos.set(x, y, z); a.yaw = Math.atan2(x + 30, z - 30) + rnd(-.3, .3); a.alive = true; buildSoldier(a); a.pitch = -.15; a.crouch = w === 'hl60' ? .6 : 0; SQUAD.push(a); animSoldier(a, 0);
  }
}
function clearSquad() { for (const a of SQUAD) killSoldierModel(a); SQUAD = [] }

/* ---------- main loop ---------- */
let last = performance.now(), fpsN = 0, fpsT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  tick(dt); render(dt);
}
function tick(dt) {
  NOW += dt;
  if (G.st === 'play' && M) {
    if (NET.host) hostTick(dt);
    updatePlayer(dt); interpActors(dt); tickNades(dt); tickArty(dt);
    for (const a of ACT.values()) animSoldier(a, dt);
    updateHUD(dt); AU.listener(CAM);
    if (ZONEM) { ZONEM.visible = M.mode === 'hp'; if (ZONEM.visible) { const Zn = M.zone, c = Zn.cont || (Zn.hold >= 0 && Zn.hold !== ME?.team) ? 0xe5484d : Zn.hold === ME?.team ? 0x7fc77a : 0xff8a1e; ZONEM.children.forEach(m => m.material.color.setHex(c)); ZONEM.children[1].material.opacity = .22 + Math.sin(NOW * 3) * .06 } }
    $('#lockhint').hidden = TOUCH || LOCKED() || !$('#pause').hidden || !$('#end').hidden || !$('#menu').hidden || G.ending || document.activeElement === $('#chatin');
  } else if (G.st === 'menu' || G.st === 'boot') {
    const a = NOW * .03; CAM.position.set(Math.sin(a) * 40, 11 + Math.sin(NOW * .1) * 2, Math.cos(a) * 30); CAM.lookAt(-6, 1.5, 4); CAM.fov = 55; CAM.updateProjectionMatrix();
    for (const s of SQUAD) { s.ph = (s.ph || 0); animSoldier(s, dt); s.model.visible = true }
  }
  updateFX(dt);
}
function render(dt) {
  REN.clear(); REN.render(SCENE, CAM);
  if (G.st === 'play' && ME && ME.alive && VM.root.visible) { REN.clearDepth(); REN.render(VM.scene, VM.cam) }
  fpsN++; fpsT += dt; if (fpsT > .5) { if (SAVE.set.fps) $('#fps').textContent = Math.round(fpsN / fpsT) + ' FPS · ' + REN.info.render.calls + ' calls'; fpsN = 0; fpsT = 0 }
}

/* ---------- hardpoint marker ---------- */
function setZoneMesh() {
  if (!ZONEM) {
    ZONEM = new THREE.Group(); const c = document.createElement('canvas'); c.width = 4; c.height = 64; const q = c.getContext('2d'), g = q.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); q.fillStyle = g; q.fillRect(0, 0, 4, 64);
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.85, 5, 64), new THREE.MeshBasicMaterial({ color: 0xff8a1e, side: THREE.DoubleSide, transparent: true, opacity: .9, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 2.4, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a1e, map: new THREE.CanvasTexture(c), transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); wall.position.y = 1.2;
    ZONEM.add(ring, wall); SCENE.add(ZONEM);
  }
  if (M) { const [x, z] = ZONES[M.zone.i]; let y = 0; const h = navHeightAt(x, z); if (!isNaN(h)) y = h; ZONEM.position.set(x, y, z); ZONEM.visible = M.mode === 'hp' }
}

/* ---------- starting and leaving matches ---------- */
function myId() { const f = NET.online ? FB() : null; return f ? f.uid : 'me' }
function myName() { const f = FB(); return (f && f.name) || 'You' }
function startQuick(S) {
  leaveOnline(); NET.online = false; NET.host = true;
  const m = hostCreateMatch(S, [{ id: 'me', name: myName(), lo: { ...SAVE.lo } }]);
  NET.bcast({ t: 'match', m });
}
function startMatchClient(m) {
  clearSquad(); setLighting(m.light);
  applyMatch(m, myId()); if (!ME) { toMenu('Could not join that match.'); return }
  G.st = 'play'; G.ending = false; Object.assign(STAT, { k: 0, d: 0, hs: 0, streak: 0, best: 0 });
  $('#menu').hidden = true; $('#menu').classList.remove('inpause'); $('#panel').innerHTML = ''; $('#hud').hidden = false; $('#end').hidden = true; $('#pause').hidden = true; $('#feed').innerHTML = ''; $('#notes').innerHTML = ''; $('#chat').innerHTML = '';
  $('#touch').hidden = !TOUCH; ME.pos.set(0, 0, 0); hudDead(false); P.slots = { 1: { id: ME.lo.p, mag: 0, res: 0 }, 2: { id: ME.lo.s, mag: 0, res: 0 } }; P.slot = 1; setVM(ME.lo.p, ME.lo.opt);
  RADBG = null; KILLER = null;
  if (NET.host) for (const a of ACT.values()) if (!a.alive) hostSpawn(a);
  if (!TOUCH) lockPointer();
  hudNote(MODES[m.mode].n, m.mode === 'hp' ? 'hold the zone' : 'first to ' + m.lim);
  if (NET.host && NET.online) updateLobbyDoc();
}
function toMenu(msg) {
  for (const a of ACT.values()) killSoldierModel(a); ACT.clear(); M = null; ME = null;
  NADES.splice(0).forEach(n => SCENE.remove(n.m)); SMOKES.length = 0; ARTY.length = 0;
  G.st = 'menu'; G.ending = false; $('#hud').hidden = true; $('#end').hidden = true; $('#pause').hidden = true; $('#dead').hidden = true; $('#board').hidden = true; $('#touch').hidden = true; $('#scope').hidden = true; $('#lockhint').hidden = true; $('#flash').style.opacity = 0; $('#hurt').style.opacity = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  if (ZONEM) ZONEM.visible = false; if (!SQUAD.length) menuSquad(); setLighting('dusk');
  try { parent.jfAfterGame && parent.jfAfterGame() } catch (e) {}
  showMenu(); if (msg) panelMsg(msg);
}
function openPause() { if (G.st !== 'play' || G.ending) return; $('#pause').hidden = false; MOUSE.l = MOUSE.r = false; for (const k in KEYS) KEYS[k] = false; $('#presume').focus() }
function resume() { $('#pause').hidden = true; $('#menu').hidden = true; $('#menu').classList.remove('inpause'); if (!TOUCH) lockPointer() }
function openChat() { const c = $('#chatin'); c.hidden = false; c.value = ''; c.focus(); for (const k in KEYS) KEYS[k] = false }

/* ---------- menus ---------- */
function showMenu() { G.st = 'menu'; $('#menu').hidden = false; $('#menu').classList.remove('sub', 'inpause'); opCard(); onlineLabel(); const cur = $('.mi[aria-current=true]'); if (!cur) $('.mi[data-m=quick]').focus() }
function opCard() {
  const r = rankOf(SAVE.xp), kd = (SAVE.kills / Math.max(1, SAVE.deaths)).toFixed(2);
  $('#opcard').innerHTML = `<div class="r"><b>${esc(myName() === 'You' ? 'Operator' : myName())}</b><span>RANK ${r.l + 1}</span></div><div class="r"><span>${esc(r.name.toUpperCase())}</span><span>${r.x} / ${r.need} XP</span></div><div class="xp"><i style="width:${r.x / r.need * 100}%"></i></div><div class="stats3"><div><b>${kd}</b><span>K/D</span></div><div><b>${SAVE.wins}</b><span>WINS</span></div><div><b>${SAVE.matches}</b><span>MATCHES</span></div></div>`;
}
function onlineLabel() { const s = onlineState(); $('#onl').textContent = s.ok ? 'LOBBIES' : s.sign ? 'SIGN IN' : 'OFFLINE' }
function bindMenus() {
  $$('#menu .mi').forEach(b => b.onclick = () => { AU.init(); AU.ui(); $$('#menu .mi').forEach(x => x.setAttribute('aria-current', x === b)); openPanel(b.dataset.m) });
  $('#presume').onclick = resume; $('#pleave').onclick = () => { if (NET.online) leaveOnline(); toMenu() };
  $('#pset').onclick = () => { $('#pause').hidden = true; $('#menu').hidden = false; $('#menu').classList.add('inpause'); openPanel('settings', true) };
  $('#pload').onclick = () => { $('#pause').hidden = true; $('#menu').hidden = false; $('#menu').classList.add('inpause'); openPanel('loadout', true) };
  $('#lockhint').onclick = () => lockPointer();
  $('#endgo').onclick = () => { if (NET.online && !NET.host) { leaveOnline() } else if (NET.online) leaveOnline(); toMenu() };
  const ci = $('#chatin'); ci.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const v = ci.value.trim(); if (v) NET.toHost({ t: 'chat', m: v }); ci.hidden = true; ci.blur() } else if (e.key === 'Escape') { ci.hidden = true; ci.blur() } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && G.st === 'play' && TOUCH) openPause() });
  addEventListener('message', e => { if (e.data === 'jf-pause' && G.st === 'play') openPause() });
}
function panelMsg(msg) { $('#panel').innerHTML = `<div class="ph"><h2>Notice</h2><button class="x" onclick="closePanel()">CLOSE</button></div><div class="pb"><p class="note">${esc(msg)}</p></div>` }
function closePanel() { if ($('#menu').classList.contains('inpause')) { $('#menu').hidden = true; $('#menu').classList.remove('inpause'); $('#panel').innerHTML = ''; $('#pause').hidden = false; return } $('#panel').innerHTML = ''; $('#menu').classList.remove('sub'); $$('#menu .mi').forEach(x => x.setAttribute('aria-current', false)); disposePrev() }
const head = (t, extra = '') => `<div class="ph"><h2>${t}</h2><div class="row">${extra}<button class="x" data-close>${$('#menu').classList.contains('inpause') ? 'BACK' : 'CLOSE'}</button></div></div>`;
function openPanel(k) {
  disposePrev(); $('#menu').classList.add('sub'); const P2 = $('#panel');
  if (k === 'quick') quickPanel(P2); else if (k === 'online') onlinePanel(P2); else if (k === 'loadout') loadoutPanel(P2); else if (k === 'settings') settingsPanel(P2); else if (k === 'controls') controlsPanel(P2);
  P2.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel);
}
function seg(name, opts, cur, dis = {}) { return `<div><div class="lbl">${name}</div><div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}" ${dis[v] ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>` }
function segBind(root, name, fn) { root.querySelectorAll(`[data-seg="${name}"] button`).forEach(b => b.onclick = () => { AU.ui(); root.querySelectorAll(`[data-seg="${name}"] button`).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v) }) }
function sizeOpts(mode) { return mode === 'ffa' ? [[4, '4 players'], [8, '8 players'], [12, '12 players']] : [[2, '2 v 2'], [4, '4 v 4'], [6, '6 v 6']] }
function quickPanel(el) {
  const S = SAVE.qm || (SAVE.qm = { mode: 'tdm', size: 4, diff: 1, light: 'dusk' });
  if (S.mode === 'ffa' ? ![4, 8, 12].includes(+S.size) : ![2, 4, 6].includes(+S.size)) S.size = S.mode === 'ffa' ? 8 : 4;
  el.innerHTML = head('Quick match') + `<div class="pb">${seg('Mode', Object.entries(MODES).map(([k, v]) => [k, v.n]), S.mode)}<p class="note" id="mdesc">${MODES[S.mode].d}</p>${seg('Size', sizeOpts(S.mode), S.size)}${seg('Bot skill', DIFF.map((d, i) => [i, d.n]), S.diff)}${seg('Time of day', [['dusk', 'Dusk'], ['night', 'Night']], S.light)}<div class="row"><button class="go" id="qgo">Deploy</button><span class="note">Map: Depot 9 · ${MODES[S.mode].team ? 'squads filled with bots' : 'bots fill the field'}</span></div></div>`;
  segBind(el, 'Mode', v => { S.mode = v; persist(); quickPanel(el); el.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel) });
  segBind(el, 'Size', v => { S.size = +v; persist() }); segBind(el, 'Bot skill', v => { S.diff = +v; persist() }); segBind(el, 'Time of day', v => { S.light = v; persist() });
  $('#qgo').onclick = () => { AU.init(); startQuick({ ...S, bots: true }) };
}

/* ---------- online ---------- */
let LOBBIES = [];
function onlinePanel(el) {
  const s = onlineState();
  if (!s.ok) { el.innerHTML = head('Online') + `<div class="pb"><div class="warn">${esc(s.why)}</div>${s.sign ? '<div class="row"><button class="go" id="osign">Sign in</button></div>' : ''}<p class="note">Bots are always available in <b>Quick match</b>.</p></div>`; if (s.sign) $('#osign').onclick = () => { try { FB().ask() } catch (e) {} setTimeout(() => { if (!$('#panel').innerHTML.includes('Lobbies')) onlinePanel(el); el.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel) }, 2500) }; return }
  if (NET.online && NET.lobby) { renderLobbyRoom(NET.lobby); return }
  const C = SAVE.ol || (SAVE.ol = { mode: 'tdm', size: 4, diff: 1, light: 'dusk', pub: true, bots: true, name: '' });
  el.innerHTML = head('Online', '<button class="x" id="oref">REFRESH</button>') + `<div class="pb"><div class="two"><div><div class="lbl">Public lobbies</div><div class="lobs" id="lobs"><p class="note">Looking for lobbies…</p></div><div class="lbl" style="margin-top:16px">Join with a code</div><div class="row"><input type="text" id="jcode" maxlength="5" placeholder="CODE" aria-label="Lobby code"><button class="ghost" id="jgo">Join</button></div><p class="note" id="jmsg"></p></div>
  <div><div class="lbl">Host a lobby</div><div style="display:grid;gap:12px">${seg('Mode', Object.entries(MODES).map(([k, v]) => [k, v.n]), C.mode)}${seg('Size', sizeOpts(C.mode), C.size)}${seg('Visibility', [['1', 'Public'], ['0', 'Friends with code']], C.pub ? '1' : '0')}${seg('Empty slots', [['1', 'Fill with bots'], ['0', 'Players only']], C.bots ? '1' : '0')}${seg('Bot skill', DIFF.map((d, i) => [i, d.n]), C.diff)}${seg('Time of day', [['dusk', 'Dusk'], ['night', 'Night']], C.light)}<div class="row"><button class="go" id="hgo">Create lobby</button></div><p class="note" id="hmsg"></p></div></div></div>
  <p class="note">Matches connect players directly to the host's browser. If a friend cannot connect, one of your networks may block direct connections; try another network.</p></div>`;
  const re = () => { onlinePanel(el); el.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel) };
  segBind(el, 'Mode', v => { C.mode = v; if (v === 'ffa' ? ![4, 8, 12].includes(+C.size) : ![2, 4, 6].includes(+C.size)) C.size = v === 'ffa' ? 8 : 4; persist(); re() });
  segBind(el, 'Size', v => { C.size = +v; persist() }); segBind(el, 'Visibility', v => { C.pub = v === '1'; persist() }); segBind(el, 'Empty slots', v => { C.bots = v === '1'; persist() }); segBind(el, 'Bot skill', v => { C.diff = +v; persist() }); segBind(el, 'Time of day', v => { C.light = v; persist() });
  $('#oref').onclick = () => loadLobbies();
  $('#jgo').onclick = () => doJoin($('#jcode').value);
  $('#jcode').onkeydown = e => { if (e.key === 'Enter') doJoin($('#jcode').value) };
  $('#hgo').onclick = async () => { const b = $('#hgo'); b.disabled = true; $('#hmsg').textContent = 'Opening a lobby…'; try { await hostLobby({ ...C, name: '' }); pushLobby() } catch (e) { console.warn(e); b.disabled = false; $('#hmsg').textContent = 'Could not open a lobby. Check your connection and try again.'; leaveOnline() } };
  loadLobbies();
}
async function loadLobbies() {
  const box = $('#lobs'); if (!box) return;
  try { LOBBIES = await listLobbies() } catch (e) { console.warn(e); box.innerHTML = '<p class="note">Could not load lobbies. Try refreshing.</p>'; return }
  if (!$('#lobs')) return;
  box.innerHTML = LOBBIES.length ? LOBBIES.map(l => `<div class="lob"><div><b>${esc(l.name)}</b><small>${esc(MODES[l.mode]?.n || l.mode)} · ${l.state === 'play' ? 'in progress' : 'in lobby'}</small></div>${l.fr ? '<span class="fr">FRIEND</span>' : '<span></span>'}<span class="n">${l.n}/${l.max}</span><button class="ghost" data-j="${esc(l.code)}">Join</button></div>`).join('') : '<p class="note">No public lobbies right now. Host one, or play Quick match against bots.</p>';
  box.querySelectorAll('[data-j]').forEach(b => b.onclick = () => doJoin(b.dataset.j));
}
async function doJoin(code) {
  code = String(code || '').toUpperCase().trim(); const msg = $('#jmsg'); if (!/^[A-Z0-9]{5}$/.test(code)) { if (msg) msg.textContent = 'Lobby codes are 5 letters and numbers.'; return }
  if (msg) msg.textContent = 'Connecting to ' + code + '…';
  try { await joinLobby(code); if (msg && !M) msg.textContent = 'Connected. Waiting for the lobby…' } catch (e) { console.warn(e); leaveOnline(); if ($('#jmsg')) $('#jmsg').textContent = e.message && !/^[a-z-]+\//.test(e.message) ? e.message : 'Could not join that lobby.' }
}
function renderLobbyRoom(l) {
  if (G.st === 'play' || !l) return; const el = $('#panel'); if ($('#menu').hidden) return;
  const S = l.S, tm = MODES[S.mode].team, me = myId(), mine = l.members.find(x => x.id === me);
  const list = t => l.members.filter(x => !tm || (x.team ?? 0) === t).map(x => `<div class="pl ${tm && x.team ? 't1' : ''}"><b>${esc(x.name)}</b><span>${[l.members[0] && x.id === l.members[0].id ? 'HOST' : '', x.id === me ? 'YOU' : ''].filter(Boolean).join(' · ')}</span></div>`).join('') || '<p class="note">Empty</p>';
  el.innerHTML = head('Lobby ' + esc(l.code)) + `<div class="pb"><div class="row" style="justify-content:space-between"><div><div class="lbl">Share this code</div><div class="mono" style="font:600 44px 'IBM Plex Mono';letter-spacing:.3em;color:var(--na2)">${esc(l.code)}</div></div><div class="note">${esc(MODES[S.mode].n)} · ${S.mode === 'ffa' ? S.size + ' players' : S.size + ' v ' + S.size}<br>${S.pub ? 'Public' : 'Code only'} · ${S.bots !== false ? 'bots fill empty slots' : 'players only'} · ${esc(DIFF[S.diff].n)} bots</div></div>
  ${tm ? `<div class="two"><div><div class="lbl" style="color:var(--ash)">Ash</div>${list(0)}</div><div><div class="lbl" style="color:var(--iron)">Iron</div>${list(1)}</div></div>` : `<div><div class="lbl">Players</div>${list(0)}</div>`}
  <div class="row">${NET.host ? '<button class="go" id="lstart">Start match</button>' : '<span class="note">Waiting for the host to start…</span>'}${tm ? '<button class="ghost" id="lteam">Switch team</button>' : ''}<button class="ghost" id="lleave">Leave</button></div></div>`;
  el.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel);
  $('#lleave').onclick = () => { leaveOnline(); onlinePanel(el); el.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel) };
  if ($('#lteam')) $('#lteam').onclick = () => { const t = mine && mine.team ? 0 : 1; if (NET.host) { mine.team = t; pushLobby() } else NET.raw(NET.hc, { t: 'team', v: t }) };
  if ($('#lstart')) $('#lstart').onclick = () => { AU.init(); const hm = NET.lobby.members.map(x => ({ id: x.id, name: x.name, lo: x.id === me ? { ...SAVE.lo } : x.lo, team: tm ? x.team ?? undefined : undefined })); const m = hostCreateMatch({ ...S, name: 'Lobby ' + l.code }, hm); NET.bcast({ t: 'match', m }) };
}

/* ---------- loadout ---------- */
let PREV = null, LOCAT = 'p';
function disposePrev() { if (PREV) { cancelAnimationFrame(PREV.raf); PREV.r.dispose(); PREV = null } }
function loadoutPanel(el) {
  const lo = SAVE.lo, lvl = rankOf(SAVE.xp).l, pmode = $('#menu').classList.contains('inpause');
  const catBtn = (slot, k, name, sub, locked) => `<button class="wpn ${locked ? 'lock' : ''}" data-s="${slot}" data-k="${k}" aria-current="${lo[slot] === k}"><b>${esc(name)}</b><span>${locked ? 'RANK ' + (locked + 1) : sub}</span></button>`;
  const groups = {}; for (const k of PRIMS) (groups[GUNS[k].cat] = groups[GUNS[k].cat] || []).push(k);
  let cat = '<div class="cath">PRIMARY</div>' + Object.entries(groups).map(([c, ks]) => ks.map(k => catBtn('p', k, GUNS[k].n, c.toUpperCase(), GUNS[k].lvl > lvl ? GUNS[k].lvl : 0)).join('')).join('');
  cat += '<div class="cath">SECONDARY</div>' + SECS.map(k => catBtn('s', k, GUNS[k].n, GUNS[k].cat.toUpperCase(), GUNS[k].lvl > lvl ? GUNS[k].lvl : 0)).join('');
  cat += '<div class="cath">LETHAL</div>' + Object.entries(LETHAL).map(([k, v]) => catBtn('l', k, v.n, '')).join('');
  cat += '<div class="cath">TACTICAL</div>' + Object.entries(TACT).map(([k, v]) => catBtn('t', k, v.n, '')).join('');
  cat += '<div class="cath">GEAR</div>' + Object.entries(GEAR).map(([k, v]) => catBtn('g', k, v.n, '')).join('');
  el.innerHTML = head('Loadout', pmode ? '<span class="note">Applies on your next spawn</span>' : '') + `<div class="lo"><div class="cat">${cat}</div><div class="det" id="det"></div></div>`;
  el.querySelectorAll('.wpn').forEach(b => b.onclick = () => { if (b.classList.contains('lock')) { AU.ui(300); return } AU.ui(); lo[b.dataset.s] = b.dataset.k; if (b.dataset.s === 'p' && !GUNS[lo.p].opts.includes(lo.opt)) lo.opt = GUNS[lo.p].opts[0]; persist(); el.querySelectorAll(`.wpn[data-s="${b.dataset.s}"]`).forEach(x => x.setAttribute('aria-current', x === b)); LOCAT = b.dataset.s; detail(); if (ME) { ME.lo = { ...lo }; NET.toHost({ t: 'lo', lo: { ...lo } }) } if (NET.online && !NET.host && NET.hc && !M) NET.raw(NET.hc, { t: 'lo', lo }) });
  const detail = () => {
    const d = $('#det'), s = LOCAT;
    if (s === 'p' || s === 's') {
      const k = lo[s], W = GUNS[k], dps = W.dmg * (W.pel || 1) * W.rpm / 60, bar = (n, v, t) => `<div class="st">${n}<i style="--v:${clamp(v, 0, 1) * 100}%"></i><b>${t}</b></div>`;
      d.innerHTML = `<canvas id="prev"></canvas><div><div class="cls">${esc(W.cat.toUpperCase())} · ${W.modes.join(' / ').toUpperCase()}</div><h3>${esc(W.n)}</h3></div>
      ${bar('Damage', W.dmg * (W.pel || 1) / 120, Math.round(W.dmg * (W.pel || 1)))}${bar('Fire rate', W.rpm / 1050, W.rpm + ' rpm')}${bar('Range', W.rng[1] / 200, W.rng[1] + ' m')}${bar('Control', 1 - W.rec[0] / .09, Math.round((1 - W.rec[0] / .09) * 100))}${bar('Mobility', (W.spd - .8) / .28, Math.round(W.spd * 100))}${bar('Handling', 1 - (W.ads - .12) / .3, (W.ads * 1000 | 0) + ' ms')}${bar('Magazine', W.mag / 100, W.mag + ' + ' + W.res)}
      ${seg('Optic', W.opts.map(o => [o, OPTICS[o].n]), s === 'p' ? lo.opt : (W.opts.includes(lo.opt) ? lo.opt : 'iron'), {})}`;
      if (s === 'p') segBind(d, 'Optic', v => { lo.opt = v; persist(); prev(k, v); if (ME) { ME.lo = { ...lo }; NET.toHost({ t: 'lo', lo: { ...lo } }) } }); else d.querySelectorAll('[data-seg=Optic] button').forEach(b => b.disabled = true);
      prev(k, s === 'p' ? lo.opt : 'iron');
    } else { disposePrev(); const T = s === 'l' ? LETHAL : s === 't' ? TACT : GEAR, v = T[lo[s]]; d.innerHTML = `<div class="cls">${s === 'l' ? 'LETHAL' : s === 't' ? 'TACTICAL' : 'GEAR'}</div><h3>${esc(v.n)}</h3><p class="note">${esc(v.d || 'Nothing in this slot.')}</p>` }
    d.insertAdjacentHTML('beforeend', `<div class="slots">${[['p', 'PRIMARY', GUNS[lo.p].n], ['s', 'SECONDARY', GUNS[lo.s].n], ['l', 'LETHAL', LETHAL[lo.l].n], ['t', 'TACTICAL', TACT[lo.t].n], ['g', 'GEAR', GEAR[lo.g].n]].map(([k, a, b]) => `<button class="slot" data-sl="${k}" aria-current="${k === s}"><span>${a}</span><b>${esc(b)}</b></button>`).join('')}</div>`);
    d.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { LOCAT = b.dataset.sl; detail() });
  };
  detail();
}
function prev(id, opt) {
  const c = $('#prev'); if (!c) return; disposePrev();
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(c.clientWidth, c.clientHeight, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, c.clientWidth / c.clientHeight, .01, 10); cam.position.set(0, .05, 1.6);
  s.add(new THREE.HemisphereLight(0xc9d3e6, 0x3a3128, 2.4)); const k = new THREE.DirectionalLight(0xffb27a, 4); k.position.set(-1, 1.2, 1); s.add(k); const rim = new THREE.DirectionalLight(0x86b3a8, 2); rim.position.set(1, .4, -1.2); s.add(rim);
  const g = buildGun(id, opt); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness *= .25; o.material.color.multiplyScalar(1.6) } }); const box = new THREE.Box3().setFromObject(g), ctr = box.getCenter(V3()), L = box.getSize(V3()).length(); g.position.sub(ctr); const pv = new THREE.Group(); pv.add(g); pv.scale.setScalar(.95 / L * 1.4); s.add(pv);
  PREV = { r, raf: 0 }; let a = .9;
  const spin = () => { PREV.raf = requestAnimationFrame(spin); a += .006; pv.rotation.y = Math.PI / 2 + Math.sin(a) * .5; pv.rotation.x = .05; r.render(s, cam) }; spin();
}

/* ---------- settings + controls ---------- */
function settingsPanel(el) {
  const S = SAVE.set, row = (k, l, min, max, st, f) => `<div class="set"><label for="s_${k}">${l}</label><input type="range" id="s_${k}" min="${min}" max="${max}" step="${st}" value="${S[k]}"><output id="o_${k}">${f(S[k])}</output></div>`;
  el.innerHTML = head('Settings') + `<div class="pb">${row('sens', 'Mouse sensitivity', .2, 3, .05, v => (+v).toFixed(2))}${row('ads', 'Aim sensitivity', .3, 1.5, .05, v => (+v).toFixed(2))}${row('fov', 'Field of view', 70, 110, 1, v => v + '°')}${row('vol', 'Volume', 0, 1, .05, v => Math.round(v * 100) + '%')}
  ${seg('Graphics', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], S.q)}<p class="note">Low turns off shadows and lowers resolution. Shadow changes apply the next time Sodium loads.</p>${seg('Invert look', [['0', 'Off'], ['1', 'On']], S.inv ? '1' : '0')}${seg('Frame counter', [['0', 'Hidden'], ['1', 'Shown']], S.fps ? '1' : '0')}</div>`;
  for (const k of ['sens', 'ads', 'fov', 'vol']) { const i = $('#s_' + k); i.oninput = () => { S[k] = +i.value; $('#o_' + k).textContent = k === 'fov' ? i.value + '°' : k === 'vol' ? Math.round(i.value * 100) + '%' : (+i.value).toFixed(2); if (k === 'vol') AU.vol(S.vol); persist() } }
  segBind(el, 'Graphics', v => { S.q = v; persist(); applyQuality(); resize() }); segBind(el, 'Invert look', v => { S.inv = v === '1'; persist() }); segBind(el, 'Frame counter', v => { S.fps = v === '1'; $('#fps').hidden = !S.fps; persist() });
}
function controlsPanel(el) {
  const k = [['Move', 'W A S D'], ['Look', 'Mouse'], ['Fire', 'Left mouse'], ['Aim down sights', 'Right mouse'], ['Sprint', 'Shift'], ['Steady scope', 'Shift while scoped'], ['Crouch', 'C or Ctrl'], ['Jump', 'Space'], ['Lean', 'Q / E'], ['Reload', 'R'], ['Primary / secondary / knife', '1 2 3 or wheel'], ['Melee', 'V'], ['Frag grenade', 'G'], ['Smoke or flash', 'F'], ['Medkit', 'H'], ['Fire mode', 'B'], ['Scoreboard', 'Tab'], ['Chat (online)', 'Enter or T'], ['Pause', 'Esc']];
  el.innerHTML = head('Controls') + `<div class="pb"><div style="display:grid;grid-template-columns:1fr auto;gap:6px 20px">${k.map(([a, b]) => `<span style="font:600 17px Rajdhani">${a}</span><span class="mono" style="color:var(--na2);font-size:13px;text-align:right">${b}</span>`).join('')}</div><p class="note">On a phone or tablet: drag the left side to move, drag the right side to look, and use the on-screen buttons.</p></div>`;
}

/* ---------- touch controls ---------- */
const TIN = { mx: 0, my: 0, fire: false, ads: false, crouch: false, sprint: false };
function bindTouch() {
  if (!TOUCH) return; const T = $('#touch'), st = $('#stick'), btns = [['FIRE', 'fire', 'right:28px;bottom:120px', 1], ['AIM', 'ads', 'right:128px;bottom:60px'], ['JUMP', 'jump', 'right:28px;bottom:30px'], ['RLD', 'rl', 'right:120px;bottom:150px'], ['CRCH', 'crouch', 'right:200px;bottom:40px'], ['NADE', 'nade', 'right:28px;bottom:226px'], ['SWAP', 'swap', 'right:110px;bottom:236px'], ['II', 'pause', 'right:12px;top:8px;width:44px;height:44px']];
  for (const [l, k, pos, big] of btns) { const b = document.createElement('button'); b.className = 'tb' + (big ? ' big' : ''); b.textContent = l; b.style.cssText = pos; b.dataset.k = k; T.append(b);
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); AU.init(); if (k === 'fire') { TIN.fire = true; P.fired = false } else if (k === 'ads') TIN.ads = !TIN.ads; else if (k === 'crouch') TIN.crouch = !TIN.crouch; else if (k === 'jump') onPress('Space'); else if (k === 'rl') onPress('KeyR'); else if (k === 'nade') onPress('KeyG'); else if (k === 'swap') switchTo(P.slot === 1 ? 2 : 1); else if (k === 'pause') openPause(); b.style.background = 'rgba(255,138,30,.35)' }, { passive: false });
    b.addEventListener('touchend', e => { e.preventDefault(); if (k === 'fire') TIN.fire = false; b.style.background = (k === 'ads' && TIN.ads) || (k === 'crouch' && TIN.crouch) ? 'rgba(255,138,30,.35)' : '' }, { passive: false }) }
  let mv = null, lk = null;
  CANVAS.addEventListener('touchstart', e => { if (G.st !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .45 && !mv) { mv = { id: t.identifier, x: t.clientX, y: t.clientY }; st.style.display = 'block'; st.style.left = (t.clientX - 60) + 'px'; st.style.top = (t.clientY - 60) + 'px' } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY } } }, { passive: false });
  CANVAS.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { const dx = clamp((t.clientX - mv.x) / 50, -1, 1), dy = clamp((t.clientY - mv.y) / 50, -1, 1); TIN.mx = dx; TIN.my = -dy; TIN.sprint = -dy > .95; st.firstChild.style.transform = `translate(${dx * 35}px,${dy * 35}px)` } else if (lk && t.identifier === lk.id) { look((t.clientX - lk.x) * 2.2, (t.clientY - lk.y) * 2.2); lk.x = t.clientX; lk.y = t.clientY } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { mv = null; TIN.mx = TIN.my = 0; TIN.sprint = false; st.style.display = 'none' } if (lk && t.identifier === lk.id) lk = null } };
  CANVAS.addEventListener('touchend', end); CANVAS.addEventListener('touchcancel', end);
}

boot();
