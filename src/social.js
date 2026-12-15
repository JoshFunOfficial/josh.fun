// josh.fun accounts, friends and leaderboards, on Firebase (Google sign-in + Firestore).
// FIREBASE_CONFIG is injected by build.py from src/firebase-config.json. With no config, all of this stays hidden.
{
const CFG = window.FIREBASE_CONFIG;
const SDK = 'https://www.gstatic.com/firebasejs/13.3.0/';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => Number(n || 0).toLocaleString();
const MET = [
  {k:'ll',  game:'lantern-lane', g:'Lantern Lane', s:'Best run',    f:num},
  {k:'sod', game:'sodium',       g:'Sodium',       s:'Best match',  f:num},
  {k:'kc',  game:'kapow-city',   g:'Kapow City',   s:'Best score',  f:num},
  {k:'bb1', game:'beat-block',   g:'Beat Block',   s:'Line',        f:v => (v||0) + '%'},
  {k:'bb2', game:'beat-block',   g:'Beat Block',   s:'Circle',      f:v => (v||0) + '%'},
  {k:'bb3', game:'beat-block',   g:'Beat Block',   s:'Triangle',    f:v => (v||0) + '%'},
  {k:'dd',  game:'deepdown',     g:'Deepdown',     s:'Deepest dig', f:v => num(v) + ' m'},
  {k:'koi', game:'koi-pond',     g:'Koi Pond',     s:'Koi raised',  f:v => num(v) + ' koi'}
];
const CARD = {'sodium':'sod','lantern-lane':'ll','kapow-city':'kc','beat-block':'bb1','deepdown':'dd','koi-pond':'koi'};
const MAX = {sod:1e5,bb1:100,bb2:100,bb3:100,ll:1e8,dd:1e5,koi:1e6,kc:1e9};
const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && (()=>{try{return localStorage.getItem('jf-emu')==='1'}catch(e){return false}})();

let A, F, auth, db, user = null, prof = undefined, friends = [], fp = {}, inReq = [], outReq = [], unsub = [];
let open = false, tab = 'board', metric = 'll', scope = 'friends', cmp = null, results = null, global = {}, armed = '';
const btn = $('#acct'), band = $('#band');

/* ---------- local scores from the games' own saves ---------- */
function get(k){ try { return localStorage.getItem(k) } catch(e){ return null } }
function localScores(){
  const s = {}, put = (k, v) => { v = Math.floor(Number(v) || 0); if (v > 0) s[k] = Math.min(MAX[k], v) };
  try { const b = JSON.parse(get('bb-best')); if (Array.isArray(b)) { put('bb1', b[0]); put('bb2', b[1]); put('bb3', b[2]) } } catch(e){}
  put('ll', get('ll-best')); put('kc', get('kc-best')); put('sod', get('sod-best'));
  try { const d = JSON.parse(get('dd-save')); const best = Math.max(Number(get('jf-dd-best')) || 0, d?.max || 0, d?.depth || 0); if (best) { try { localStorage.setItem('jf-dd-best', best) } catch(e){} put('dd', best) } } catch(e){}
  try { const k = JSON.parse(get('koi-save')); if (k?.f) put('koi', Object.values(k.f).reduce((a, b) => a + (Number(b) || 0), 0)) } catch(e){}
  return s;
}

/* ---------- toast ---------- */
function toast(t){ const el = $('#jtoast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, 4200) }
function oops(e){ console.warn(e); toast(e?.code === 'permission-denied' ? 'That was not allowed. Try reloading the page.' : 'Something went wrong. Check your connection and try again.') }

/* ---------- boot ---------- */
async function boot(){
  if (!CFG) { btn.hidden = true; band.hidden = true; return }
  btn.hidden = false; band.hidden = false;
  if (location.protocol === 'file:') { const msg = () => toast('Accounts work on the live website, not when the file is opened from your computer.'); btn.onclick = msg; $('#bandbtn').onclick = msg; return }
  try {
    const [app, a, f] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    A = a; F = f;
    const ap = app.initializeApp(CFG);
    auth = A.getAuth(ap); db = F.getFirestore(ap);
    if (EMU) {
      A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
      F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      window.__jfSignIn = (sub, email) => A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({sub, email, email_verified: true})));
    }
    A.onAuthStateChanged(auth, onUser);
    // bridge for games (same origin iframes): Sodium uses this for online lobbies
    // Games run in same-origin frames. Objects made in a frame are not "plain objects" to Firestore here,
    // so games pass JSON strings and all Firestore calls happen in this window.
    const L = c => F.doc(db, 'lobbies', c), J = (c, u) => F.doc(db, 'lobbies', c, 'joins', u), P = j => JSON.parse(j);
    window.jfNet = {
      get uid(){ return user?.uid || null }, get name(){ return prof?.name || null }, get friends(){ return friends.map(f => f.uid) },
      ask(){ if (user && !prof) askName(); else if (!user) signIn() },
      async lobbyExists(c){ return (await F.getDoc(L(c))).exists() },
      async lobbyGet(c){ const d = await F.getDoc(L(c)); return d.exists() ? JSON.stringify(d.data()) : null },
      lobbyCreate(c, j){ return F.setDoc(L(c), {...P(j), updated: F.serverTimestamp(), created: F.serverTimestamp()}) },
      lobbyUpdate(c, j){ return F.updateDoc(L(c), {...P(j), updated: F.serverTimestamp()}) },
      lobbyDelete(c){ return F.deleteDoc(L(c)) },
      async lobbyList(){ const s = await F.getDocs(F.query(F.collection(db, 'lobbies'), F.where('pub', '==', true), F.limit(40))); return JSON.stringify(s.docs.map(d => { const x = d.data(); return {...x, code: d.id, updated: x.updated ? x.updated.toMillis() : 0, created: 0} })) },
      onJoins(c, cb, err){ return F.onSnapshot(F.collection(db, 'lobbies', c, 'joins'), s => cb(JSON.stringify(s.docChanges().map(ch => ({type: ch.type, id: ch.doc.id, name: ch.doc.data().name, offer: ch.doc.data().offer, answer: ch.doc.data().answer || null})))), err) },
      answer(c, u, sdp){ return F.updateDoc(J(c, u), {answer: sdp}) },
      async join(c, u, name, offer){ try { await F.deleteDoc(J(c, u)) } catch(e){} return F.setDoc(J(c, u), {name, offer, created: F.serverTimestamp()}) },
      onJoin(c, u, cb, err){ return F.onSnapshot(J(c, u), s => cb(s.exists() ? (s.data().answer || null) : null), err) },
      dropJoin(c, u){ return F.deleteDoc(J(c, u)) }
    };
  } catch(e) {
    console.warn(e);
    const msg = () => toast('Accounts could not load here. Open josh.fun in your browser to sign in.');
    btn.onclick = msg; $('#bandbtn').onclick = msg;
  }
}
async function signIn(){
  try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()) }
  catch(e){ if (e.code === 'auth/popup-blocked') toast('Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'); else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') oops(e) }
}

/* ---------- live data ---------- */
function onUser(u){
  unsub.forEach(f => f()); unsub = [];
  user = u; prof = u ? undefined : null; friends = []; fp = {}; inReq = []; outReq = []; results = null; cmp = null; global = {};
  paint();
  if (!u) return;
  const me = F.doc(db, 'users', u.uid);
  unsub.push(F.onSnapshot(me, s => { prof = s.exists() ? s.data() : null; if (prof) { $('#namebox').hidden = true; sync() } else askName(); paint() }, oops));
  unsub.push(F.onSnapshot(F.collection(db, 'users', u.uid, 'friends'), async s => {
    friends = s.docs.map(d => ({uid: d.id, ...d.data()})).sort((a, b) => a.name.localeCompare(b.name));
    await Promise.all(friends.filter(f => !fp[f.uid]).map(f => F.getDoc(F.doc(db, 'users', f.uid)).then(d => { if (d.exists()) fp[f.uid] = d.data() }).catch(() => {})));
    paint();
  }, oops));
  unsub.push(F.onSnapshot(F.query(F.collection(db, 'requests'), F.where('to', '==', u.uid)), s => { inReq = s.docs.map(d => ({id: d.id, ...d.data()})); paint() }, oops));
  unsub.push(F.onSnapshot(F.query(F.collection(db, 'requests'), F.where('from', '==', u.uid)), s => { outReq = s.docs.map(d => ({id: d.id, ...d.data()})); paint() }, oops));
}
async function refreshFriend(uid){ try { const d = await F.getDoc(F.doc(db, 'users', uid)); if (d.exists()) fp[uid] = d.data() } catch(e){} }
async function sync(){
  if (!user || !prof) return;
  const loc = localScores(), sc = {...(prof.scores || {})}; let ch = false;
  for (const k in loc) if (loc[k] > (sc[k] || 0)) { sc[k] = loc[k]; ch = true }
  if (ch) try { await F.updateDoc(F.doc(db, 'users', user.uid), {scores: sc, updated: F.serverTimestamp()}) } catch(e){ console.warn(e) }
}
window.jfAfterGame = () => { sync(); cards() };
addEventListener('visibilitychange', () => { if (document.hidden) sync() });

/* ---------- username ---------- */
let nameTimer;
function askName(){ const b = $('#namebox'); if (!b.hidden) return; b.hidden = false; $('#nm').value = ''; $('#nmsg').textContent = ''; setTimeout(() => $('#nm').focus(), 50) }
$('#nm').addEventListener('input', () => {
  const v = $('#nm').value.trim(), m = $('#nmsg'); clearTimeout(nameTimer);
  if (!v) { m.textContent = ''; return }
  if (!/^[A-Za-z0-9_]{3,16}$/.test(v)) { m.textContent = 'Use 3 to 16 letters, numbers or underscores.'; m.dataset.ok = ''; return }
  m.textContent = 'Checking...'; m.dataset.ok = '';
  nameTimer = setTimeout(async () => { try { const d = await F.getDoc(F.doc(db, 'usernames', v.toLowerCase())); if ($('#nm').value.trim() !== v) return; m.textContent = d.exists() ? 'That username is taken.' : 'That username is free.'; m.dataset.ok = d.exists() ? '' : '1' } catch(e){ m.textContent = '' } }, 350);
});
$('#nameform').addEventListener('submit', async e => {
  e.preventDefault();
  const v = $('#nm').value.trim(), m = $('#nmsg');
  if (!/^[A-Za-z0-9_]{3,16}$/.test(v)) { m.textContent = 'Use 3 to 16 letters, numbers or underscores.'; return }
  const b = F.writeBatch(db);
  b.set(F.doc(db, 'usernames', v.toLowerCase()), {uid: user.uid});
  b.set(F.doc(db, 'users', user.uid), {name: v, nameLower: v.toLowerCase(), scores: localScores(), created: F.serverTimestamp(), updated: F.serverTimestamp()});
  $('#nsave').disabled = true;
  try { await b.commit(); toast(`You're ${v}. Add some friends.`); openDrawer('add') }
  catch(e){ m.textContent = e.code === 'permission-denied' ? 'That username is taken. Try another.' : 'Could not save. Check your connection.'; m.dataset.ok = '' }
  $('#nsave').disabled = false;
});
$('#nout').onclick = () => { $('#namebox').hidden = true; A.signOut(auth) };

/* ---------- friend actions ---------- */
async function request(uid, name){
  const back = inReq.find(r => r.from === uid);
  if (back) return accept(back);
  try { await F.setDoc(F.doc(db, 'requests', user.uid + '_' + uid), {from: user.uid, to: uid, fromName: prof.name, toName: name, created: F.serverTimestamp()}); toast(`Friend request sent to ${name}.`) } catch(e){ oops(e) }
}
async function accept(r){
  const b = F.writeBatch(db), t = F.serverTimestamp();
  b.set(F.doc(db, 'users', user.uid, 'friends', r.from), {name: r.fromName, since: t});
  b.set(F.doc(db, 'users', r.from, 'friends', user.uid), {name: prof.name, since: t});
  b.delete(F.doc(db, 'requests', r.id));
  try { await b.commit(); await refreshFriend(r.from); toast(`You and ${r.fromName} are friends now.`) } catch(e){ oops(e) }
}
async function drop(id){ try { await F.deleteDoc(F.doc(db, 'requests', id)) } catch(e){ oops(e) } }
async function unfriend(uid){
  const b = F.writeBatch(db);
  b.delete(F.doc(db, 'users', user.uid, 'friends', uid));
  b.delete(F.doc(db, 'users', uid, 'friends', user.uid));
  try { await b.commit(); cmp = null } catch(e){ oops(e) }
}
async function search(q){
  q = q.trim().toLowerCase();
  if (!/^[a-z0-9_]{1,16}$/.test(q)) { results = q ? [] : null; paint(); return }
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'usernames'), F.where(F.documentId(), '>=', q), F.where(F.documentId(), '<=', q + ''), F.limit(8)));
    const rows = await Promise.all(s.docs.filter(d => d.data().uid !== user.uid).map(async d => { const u = await F.getDoc(F.doc(db, 'users', d.data().uid)); return u.exists() ? {uid: d.data().uid, name: u.data().name} : null }));
    results = rows.filter(Boolean);
  } catch(e){ results = []; oops(e) }
  paint();
}
async function loadGlobal(k){
  global[k] = 'loading'; paint();
  try { const s = await F.getDocs(F.query(F.collection(db, 'users'), F.orderBy('scores.' + k, 'desc'), F.limit(25))); global[k] = s.docs.map(d => ({uid: d.id, name: d.data().name, v: d.data().scores?.[k] || 0})) }
  catch(e){ global[k] = []; oops(e) }
  paint();
}

/* ---------- drawing ---------- */
function myScores(){ const sc = {...(prof?.scores || {})}, loc = localScores(); for (const k in loc) sc[k] = Math.max(sc[k] || 0, loc[k]); return sc }
function paint(){
  const n = inReq.length;
  if (!user) { btn.innerHTML = 'Sign in'; $('#bandbtn').textContent = 'Sign in with Google' }
  else if (prof === null) { btn.innerHTML = 'Pick a username' }
  else if (prof) { btn.innerHTML = `Friends<span>${esc(prof.name)}</span>${n ? `<i aria-label="${n} friend requests">${n}</i>` : ''}`; $('#bandbtn').textContent = 'See leaderboards' }
  else btn.innerHTML = 'Loading';
  $('#bandt').textContent = prof ? `Signed in as ${prof.name}. ${friends.length ? `You have ${friends.length} friend${friends.length > 1 ? 's' : ''}.` : 'Add a friend by their username to start comparing.'}` : 'Sign in with Google, pick a username, add friends and compare high scores in every game.';
  cards();
  if (open && prof) drawer();
}
function cards(){
  document.querySelectorAll('.card').forEach(c => {
    let el = c.querySelector('.tf'); const k = CARD[c.getAttribute('href').slice(1)];
    const best = prof && friends.map(f => ({name: f.name, v: fp[f.uid]?.scores?.[k] || 0})).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0];
    if (!best) { if (el) el.remove(); return }
    if (!el) { el = document.createElement('div'); el.className = 'prog tf'; c.querySelector('.b').append(el) }
    const m = MET.find(x => x.k === k);
    el.textContent = `Top friend: ${best.name}, ${m.f(best.v)}${k === 'bb1' ? ' on Line' : ''}`;
  });
}
function openDrawer(t){
  if (!user) return signIn();
  if (prof === undefined) return toast('Loading your account...');
  if (!prof) return askName();
  if (t) tab = t; open = true; $('#soc').hidden = false; document.body.style.overflow = 'hidden'; sync(); drawer(); $('#sclose').focus();
}
function closeDrawer(){ open = false; $('#soc').hidden = true; document.body.style.overflow = ''; btn.focus() }
function drawer(){
  $('#sme').textContent = prof.name;
  document.querySelectorAll('.stabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  $('#sreq').textContent = inReq.length || ''; $('#sreq').hidden = !inReq.length;
  const body = $('#sbody');
  if (tab === 'board') body.innerHTML = board();
  else if (tab === 'friends') body.innerHTML = cmp ? compare(cmp) : friendList();
  else { if (!$('#fform')) body.innerHTML = `<div id="addreq"></div><h3>Find a friend</h3><form id="fform" role="search"><label for="fsearch" class="vh">Username</label><input id="fsearch" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type their username" maxlength="16"><button class="pbtn sm">Search</button></form><div id="addres"></div>`; adder() }
}
function bars(rows, m){
  const top = Math.max(1, ...rows.map(r => r.v));
  return `<ol class="lb">${rows.map((r, i) => `<li class="${r.uid === user.uid ? 'me' : ''}"><b>${i + 1}</b><span class="nm">${esc(r.name)}${r.uid === user.uid ? ' (you)' : ''}</span><span class="vl">${esc(m.f(r.v))}</span><span class="br"><i style="width:${Math.max(2, r.v / top * 100)}%"></i></span></li>`).join('')}</ol>`;
}
function board(){
  const m = MET.find(x => x.k === metric);
  let h = `<div class="chips" role="group" aria-label="Game">${MET.map(x => `<button data-act="metric" data-k="${x.k}" aria-pressed="${x.k === metric}">${x.k.startsWith('bb') ? 'Beat Block ' + x.s : x.g}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Who to show"><button data-act="scope" data-k="friends" aria-pressed="${scope === 'friends'}">Friends</button><button data-act="scope" data-k="everyone" aria-pressed="${scope === 'everyone'}">Everyone</button></div>
  <h3>${esc(m.g)}: ${esc(m.s.toLowerCase())}</h3>`;
  if (scope === 'friends') {
    const mine = myScores()[metric] || 0;
    const rows = [{uid: user.uid, name: prof.name, v: mine}, ...friends.map(f => ({uid: f.uid, name: f.name, v: fp[f.uid]?.scores?.[metric] || 0}))].sort((a, b) => b.v - a.v);
    h += bars(rows, m);
    if (!friends.length) h += `<p class="empty">Add a friend to see how you stack up.</p><button class="pbtn" data-act="tab" data-k="add">Add friends</button>`;
  } else {
    const g = global[metric];
    if (!g) { loadGlobal(metric); h += '<p class="empty">Loading the top 25...</p>' }
    else if (g === 'loading') h += '<p class="empty">Loading the top 25...</p>';
    else if (!g.length) h += '<p class="empty">Nobody has a score here yet. Be the first.</p>';
    else h += bars(g, m) + `<button class="lbtn" data-act="reload">Refresh</button>`;
  }
  return h;
}
function friendList(){
  if (!friends.length) return `<p class="empty">No friends yet. Find people by their username.</p><button class="pbtn" data-act="tab" data-k="add">Add friends</button>`;
  const mine = myScores();
  return `<ul class="fl">${friends.map(f => {
    const s = fp[f.uid]?.scores || {}; let w = 0, l = 0;
    for (const m of MET) { const a = mine[m.k] || 0, b = s[m.k] || 0; if (a > b) w++; else if (b > a) l++ }
    const rm = armed === f.uid;
    return `<li><div><b>${esc(f.name)}</b><small>${w || l ? `You lead in ${w}, ${esc(f.name)} leads in ${l}` : 'No scores to compare yet'}</small></div><button class="pbtn sm" data-act="cmp" data-k="${f.uid}">Compare</button><button class="lbtn ${rm ? 'warn' : ''}" data-act="rm" data-k="${f.uid}">${rm ? 'Tap again to remove' : 'Remove'}</button></li>`
  }).join('')}</ul>`;
}
function compare(uid){
  const f = friends.find(x => x.uid === uid); if (!f) { cmp = null; return friendList() }
  const mine = myScores(), s = fp[uid]?.scores || {}; let w = 0, l = 0;
  const rows = MET.map(m => { const a = mine[m.k] || 0, b = s[m.k] || 0, t = Math.max(1, a, b); if (a > b) w++; else if (b > a) l++;
    return `<tr><th scope="row">${esc(m.g)}<small>${esc(m.s)}</small></th><td class="${a > b ? 'win' : ''}">${esc(m.f(a))}<span class="br"><i style="width:${a / t * 100}%"></i></span></td><td class="${b > a ? 'win' : ''}">${esc(m.f(b))}<span class="br o"><i style="width:${b / t * 100}%"></i></span></td></tr>` }).join('');
  const verdict = w > l ? `You're ahead, ${w} to ${l}.` : l > w ? `${f.name} is ahead, ${l} to ${w}.` : w ? `Dead even at ${w} each.` : 'Neither of you has played yet.';
  return `<button class="lbtn" data-act="back">Back to friends</button><h3>You vs ${esc(f.name)}</h3><p class="verdict">${esc(verdict)}</p><table class="cmp"><thead><tr><th></th><th>You</th><th>${esc(f.name)}</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function adder(){
  let h = '';
  $('#addreq').innerHTML = !inReq.length ? '' : `<h3>Friend requests</h3><ul class="fl">${inReq.map(r => `<li><div><b>${esc(r.fromName)}</b><small>Wants to be friends</small></div><button class="pbtn sm" data-act="accept" data-k="${esc(r.id)}">Accept</button><button class="lbtn" data-act="drop" data-k="${esc(r.id)}">Decline</button></li>`).join('')}</ul>`;
  if (results) {
    if (!results.length) h += '<p class="empty">No one by that name. Usernames use letters, numbers and underscores.</p>';
    else h += `<ul class="fl">${results.map(r => {
      const fr = friends.some(f => f.uid === r.uid), sent = outReq.some(o => o.to === r.uid), back = inReq.some(o => o.from === r.uid);
      const act = fr ? '<span class="tagd">Friends</span>' : sent ? '<span class="tagd">Requested</span>' : `<button class="pbtn sm" data-act="add" data-k="${r.uid}" data-n="${esc(r.name)}">${back ? 'Accept' : 'Add friend'}</button>`;
      return `<li><div><b>${esc(r.name)}</b></div>${act}</li>` }).join('')}</ul>`;
  }
  if (outReq.length) h += `<h3>Sent requests</h3><ul class="fl">${outReq.map(r => `<li><div><b>${esc(r.toName)}</b><small>Waiting for them to accept</small></div><button class="lbtn" data-act="drop" data-k="${esc(r.id)}">Cancel</button></li>`).join('')}</ul>`;
  $('#addres').innerHTML = h;
}

/* ---------- events ---------- */
btn.onclick = () => openDrawer();
$('#bandbtn').onclick = () => openDrawer('board');
$('#sclose').onclick = closeDrawer;
$('#soc').addEventListener('click', e => { if (e.target.id === 'soc') closeDrawer() });
addEventListener('keydown', e => { if (e.key === 'Escape' && open) closeDrawer() });
addEventListener('hashchange', () => { if (open && location.hash.length > 1) { open = false; $('#soc').hidden = true; document.body.style.overflow = '' } });
$('#sout').onclick = () => { closeDrawer(); A.signOut(auth); toast('Signed out.') };
document.querySelectorAll('.stabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; cmp = null; armed = ''; results = null; $('#sbody').innerHTML = ''; drawer() });
$('#sbody').addEventListener('submit', e => { if (e.target.id === 'fform') { e.preventDefault(); search($('#fsearch').value) } });
$('#sbody').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const k = b.dataset.k, a = b.dataset.act;
  if (a === 'metric') metric = k;
  else if (a === 'scope') scope = k;
  else if (a === 'reload') { delete global[metric] }
  else if (a === 'tab') { tab = k; cmp = null; results = null; $('#sbody').innerHTML = '' }
  else if (a === 'cmp') { cmp = k; refreshFriend(k).then(drawer) }
  else if (a === 'back') cmp = null;
  else if (a === 'rm') { if (armed === k) { armed = ''; unfriend(k) } else { armed = k; setTimeout(() => { if (armed === k) { armed = ''; drawer() } }, 3000) } }
  else if (a === 'accept') { const r = inReq.find(x => x.id === k); if (r) accept(r) }
  else if (a === 'drop') drop(k);
  else if (a === 'add') { b.disabled = true; request(k, b.dataset.n) }
  drawer();
});
boot();
}
