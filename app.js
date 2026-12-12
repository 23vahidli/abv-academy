/* Kurs idarəetmə — əsas proqram */
const CFG = window.KURS_CONFIG || {};
const ONLINE = !!(CFG.firebase && CFG.firebase.apiKey);
const DOMAIN = CFG.loginDomain || 'kurs.app';

/* ================= Köməkçilər ================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dstr(new Date());
const thisMonth = () => today().slice(0, 7);
const addMonth = (m, k) => { let [y, mm] = m.split('-').map(Number); mm += k; while (mm < 1) { mm += 12; y--; } while (mm > 12) { mm -= 12; y++; } return y + '-' + pad(mm); };
const addDays = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return dstr(x); };
const MON = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
const fmtM = m => m ? MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4) : '';
const fmtMs = m => m ? MON[+m.slice(5, 7) - 1].slice(0, 3) : '';
const fmtD = d => d ? (+d.slice(8, 10)) + ' ' + MON[+d.slice(5, 7) - 1].toLowerCase() + (d.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.slice(0, 4) : '') : '';
const DAYS = ['', 'B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];
const DAYSF = ['', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
const dowOf = d => ((new Date(d + 'T12:00:00').getDay() + 6) % 7) + 1;
const sum = a => a.reduce((s, p) => s + (+p.amount || 0), 0);
const money = n => (Math.round(n * 100) / 100).toLocaleString('az') + ' ₼';
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'az');
const RN = { admin: 'İdarəçi', teacher: 'Müəllim', parent: 'Valideyn', student: 'Şagird' };
const RCOL = { admin: '#e6261f', teacher: '#0a5cff', parent: '#00a05a', student: '#3a4254' };
const ST = { var: 'Gəldi', gec: 'Gecikdi', uzr: 'Üzrlü', yox: 'Gəlmədi' };
const AUD = { all: 'Hamı', teachers: 'Müəllimlər', parents: 'Valideynlər', students: 'Şagirdlər' };
const METHODS = ['Nağd', 'Kart', 'Köçürmə'];
const initials = n => (n || '?').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const okLogin = l => /^[a-z0-9._-]{3,30}$/.test(l);

function toast(t) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', 2600); }
function errText(e) {
  const c = (e && (e.code || e.message)) || '';
  if (/\s/.test(c) && !/^Firebase/.test(c)) return c;
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|^bad$/.test(c)) return 'İstifadəçi adı və ya şifrə yanlışdır.';
  if (/email-already-in-use|exists/.test(c)) return 'Bu istifadəçi adı artıq tutulub.';
  if (/weak-password/.test(c)) return 'Şifrə ən azı 6 simvol olmalıdır.';
  if (/permission-denied|insufficient/.test(c)) return 'Bu əməliyyat üçün icazəniz yoxdur.';
  if (/network|unavailable/.test(c)) return 'İnternet bağlantısı yoxdur. Yenidən cəhd edin.';
  if (/too-many-requests/.test(c)) return 'Çox cəhd edildi. Bir az sonra yenidən yoxlayın.';
  if (/requires-recent-login/.test(c)) return 'Çıxıb yenidən daxil olun, sonra təkrar edin.';
  return 'Xəta baş verdi: ' + c;
}
function waLink(phone, text) {
  let d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '994' + d.slice(1);
  if (d.length === 9) d = '994' + d;
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text);
}
function fillTpl(t, o) { return String(t || '').replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m); }
function computeStats(results) {
  const sorted = [...results].sort((a, b) => b.score - a.score);
  const ranks = {}; let place = 0, prev = null;
  sorted.forEach((r, i) => { if (r.score !== prev) { place = i + 1; prev = r.score; } ranks[r.sid] = place; });
  const n = results.length;
  return { n, avg: n ? Math.round(results.reduce((s, r) => s + r.score, 0) / n * 10) / 10 : 0, top: n ? sorted[0].score : 0, ranks };
}

/* ================= Sınaq rejimi (bu cihazda) ================= */
function demoSeed() {
  const S = { v: 2, auth: {}, data: {} };
  const put = (c, id, d) => { (S.data[c] ||= {})[id] = d; return id; };
  const acc = (login, id) => { S.auth[login] = { uid: id, pass: '123456' }; return id; };
  const m = thisMonth(), t = today();
  put('meta', 'settings', { name: 'Kursum', phone: '', address: '', wa: 'Salam! {ad} adlı şagirdin {ay} ayı üzrə {qrup} dərsinin {mebleg} ödənişi gözlənilir. Təşəkkür edirik! — {kurs}' });
  acc('admin', put('users', 'admin', { role: 'admin', name: 'Kurs İdarəçisi', login: 'admin', phone: '', active: true }));
  const t1 = acc('muellim', put('users', 't1', { role: 'teacher', name: 'Leyla Məmmədova', login: 'muellim', phone: '0501112233', subject: 'İngilis dili', active: true }));
  const t2 = acc('kamran', put('users', 't2', { role: 'teacher', name: 'Kamran Həsənov', login: 'kamran', phone: '0552223344', subject: 'Riyaziyyat', active: true }));
  put('groups', 'g1', { name: 'İngilis dili — 9A', teacherId: t1, days: [1, 3, 5], time: '15:00', room: '1-ci otaq', fee: 60 });
  put('groups', 'g2', { name: 'İngilis dili — 11', teacherId: t1, days: [2, 4, 6], time: '17:00', room: '1-ci otaq', fee: 70 });
  put('groups', 'g3', { name: 'Riyaziyyat — 10', teacherId: t2, days: [2, 5], time: '16:00', room: '2-ci otaq', fee: 55 });
  const names = ['Nihad Əliyev', 'Aysel Quliyeva', 'Murad Rzayev', 'Günay İsmayılova', 'Elvin Cəfərov', 'Nərmin Babayeva', 'Tural Hüseynov', 'Səbinə Əhmədova', 'Orxan Nəbiyev', 'Lalə Kərimova'];
  const grp = [['g1'], ['g1', 'g3'], ['g1'], ['g1', 'g3'], ['g2'], ['g2'], ['g2', 'g3'], ['g2'], ['g3'], ['g1']];
  const sids = names.map((n, i) => { const id = 's' + (i + 1); put('users', id, { role: 'student', name: n, login: i === 0 ? 'sagird' : 'sagird' + (i + 1), phone: '', parentPhone: '05' + (10 + i) + '000' + (1000 + i), groupIds: grp[i], discount: i === 2 ? 10 : 0, active: true }); acc(i === 0 ? 'sagird' : 'sagird' + (i + 1), id); return id; });
  acc('valideyn', put('users', 'p1', { role: 'parent', name: 'Rəşad Əliyev', login: 'valideyn', phone: '0501000001', childIds: ['s1'], active: true }));
  const fees = { g1: 60, g2: 70, g3: 55 };
  for (let k = -4; k <= 0; k++) {
    const mm = addMonth(m, k);
    sids.forEach((s, i) => grp[i].forEach(g => {
      if (k === 0 && i % 3 === 0) return;
      if (k === -1 && i === 6) return;
      const amt = Math.round(fees[g] * (i === 2 ? 0.9 : 1));
      put('payments', uid(), { sid: s, gid: g, month: mm, amount: k === 0 && i === 4 ? 30 : amt, date: mm + '-0' + (1 + (i % 8)), method: METHODS[i % 3], note: '', by: 'admin' });
    }));
  }
  const g1s = sids.filter((s, i) => grp[i].includes('g1'));
  [['e1', 'Aylıq sınaq №1', addDays(t, -40)], ['e2', 'Aylıq sınaq №2', addDays(t, -12)]].forEach(([eid, title, date], k) => {
    const res = g1s.map((s, i) => ({ sid: s, score: [72, 88, 64, 91, 79][i % 5] + k * 4 - i }));
    res.forEach(r => put('results', eid + '_' + r.sid, { examId: eid, gid: 'g1', sid: r.sid, score: r.score, max: 100, title, date }));
    put('exams', eid, { gid: 'g1', title, date, max: 100, tid: t1, stats: computeStats(res) });
  });
  let d = t, c = 0;
  while (c < 6) { d = addDays(d, -1); if ([1, 3, 5].includes(dowOf(d))) { c++; g1s.forEach((s, i) => put('attendance', 'g1_' + d + '_' + s, { gid: 'g1', date: d, sid: s, st: (i + c) % 7 === 0 ? 'yox' : (i + c) % 5 === 0 ? 'gec' : 'var' })); } }
  put('homework', 'h1', { gid: 'g1', title: 'Present Perfect — 20 cümlə', text: 'Dərslikdə 45-ci səhifə, 3 və 4-cü tapşırıqlar. Hər cümləni tərcümə edin.', due: addDays(t, 2), date: t, by: t1, byName: 'Leyla Məmmədova' });
  put('homework', 'h2', { gid: 'g3', title: 'Kvadrat tənliklər', text: 'Test toplusu: 1–25.', due: addDays(t, 4), date: t, by: t2, byName: 'Kamran Həsənov' });
  put('news', 'n1', { title: 'Yeni il yarışması', text: '30 dekabrda intellektual yarışma keçiriləcək. Komandalar 4 nəfərlikdir.', date: t, aud: 'all', gid: '', by: 'admin', byName: 'Kurs İdarəçisi' });
  put('news', 'n2', { title: 'Valideyn iclası', text: 'Şənbə saat 12:00-da valideyn iclası olacaq.', date: addDays(t, -3), aud: 'parents', gid: '', by: 'admin', byName: 'Kurs İdarəçisi' });
  put('notes', 'x1', { sid: 's1', text: 'Son həftə ev tapşırıqlarını vaxtında və səliqəli edir. Afərin!', kind: 'good', date: addDays(t, -2), by: t1, byName: 'Leyla Məmmədova' });
  put('notes', 'x2', { sid: 's1', text: 'Yeni sözləri daha çox təkrar etməlidir.', kind: 'warn', date: addDays(t, -9), by: t1, byName: 'Leyla Məmmədova' });
  return S;
}

function LocalBackend() {
  const KEY = 'kurs_demo_v2';
  let S = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!S || S.v !== 2) S = demoSeed();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  persist();
  const col = c => (S.data[c] ||= {});
  const clean = d => { const o = JSON.parse(JSON.stringify(d)); delete o.id; return o; };
  const match = (d, [f, op, v]) => op === '==' ? d[f] === v : op === 'in' ? v.includes(d[f]) : op === 'array-contains' ? (d[f] || []).includes(v) : true;
  let cur = null; try { cur = sessionStorage.getItem('kurs_uid'); } catch (e) { }
  const sess = id => { cur = id; try { id ? sessionStorage.setItem('kurs_uid', id) : sessionStorage.removeItem('kurs_uid'); } catch (e) { } };
  const authByUid = id => Object.entries(S.auth).find(([l, a]) => a.uid === id);
  return {
    mode: 'demo',
    async get(c, id) { const d = col(c)[id]; return d ? { id, ...JSON.parse(JSON.stringify(d)) } : null; },
    async list(c, w = []) { return Object.entries(col(c)).map(([id, d]) => ({ id, ...JSON.parse(JSON.stringify(d)) })).filter(d => w.every(x => match(d, x))); },
    async set(c, id, d, merge) { col(c)[id] = merge ? { ...col(c)[id], ...clean(d) } : clean(d); persist(); },
    async add(c, d) { const id = uid(); col(c)[id] = clean(d); persist(); return id; },
    async del(c, id) { delete col(c)[id]; persist(); },
    async batch(ops) { ops.forEach(([t, c, id, d, m]) => { if (t === 'set') col(c)[id] = m ? { ...col(c)[id], ...clean(d) } : clean(d); else delete col(c)[id]; }); persist(); },
    async currentUid() { return cur; },
    async isSetup() { return true; },
    async login(l, p) { const a = S.auth[l.toLowerCase()]; if (!a || a.pass !== p) throw { code: 'bad' }; sess(a.uid); return a.uid; },
    async logout() { sess(null); },
    async createUser(l, p) { l = l.toLowerCase(); if (S.auth[l]) throw { code: 'exists' }; if (p.length < 6) throw { code: 'weak-password' }; const id = uid(); S.auth[l] = { uid: id, pass: p }; persist(); return id; },
    async changePass(o, n) { const e = authByUid(cur); if (!e || e[1].pass !== o) throw { code: 'bad' }; if (n.length < 6) throw { code: 'weak-password' }; e[1].pass = n; persist(); },
    async resetPass(user, n) { if (n.length < 6) throw { code: 'weak-password' }; S.auth[user.login] = { uid: user.id, pass: n }; persist(); return user.id; },
    async removeLogin(user) { delete S.auth[user.login]; persist(); },
    reset() { S = demoSeed(); persist(); sess(null); }
  };
}

/* ================= Onlayn rejim (Firebase) ================= */
async function FireBackend() {
  const B = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [A, Au, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  const app = A.initializeApp(CFG.firebase);
  const auth = Au.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { db = F.getFirestore(app); }
  const sec = A.initializeApp(CFG.firebase, 'secondary');
  const sauth = Au.getAuth(sec);
  try { await Au.setPersistence(sauth, Au.inMemoryPersistence); } catch (e) { }
  const email = l => l.toLowerCase() + '@' + DOMAIN;
  const q = (c, w) => F.query(F.collection(db, c), ...w.map(([f, op, v]) => F.where(f, op, v)));
  const run = async (c, w) => (await F.getDocs(q(c, w))).docs.map(d => ({ id: d.id, ...d.data() }));
  const clean = d => { const o = { ...d }; delete o.id; Object.keys(o).forEach(k => o[k] === undefined && delete o[k]); return o; };
  return {
    mode: 'online',
    async get(c, id) { const s = await F.getDoc(F.doc(db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
    async list(c, w = []) {
      const i = w.findIndex(x => x[1] === 'in');
      if (i < 0) return run(c, w);
      const vals = [...new Set(w[i][2])]; if (!vals.length) return [];
      const out = [];
      for (let k = 0; k < vals.length; k += 30) { const ww = [...w]; ww[i] = [w[i][0], 'in', vals.slice(k, k + 30)]; out.push(...await run(c, ww)); }
      return out;
    },
    async set(c, id, d, merge) { await F.setDoc(F.doc(db, c, id), clean(d), merge ? { merge: true } : {}); },
    async add(c, d) { return (await F.addDoc(F.collection(db, c), clean(d))).id; },
    async del(c, id) { await F.deleteDoc(F.doc(db, c, id)); },
    async batch(ops) {
      for (let k = 0; k < ops.length; k += 450) {
        const b = F.writeBatch(db);
        ops.slice(k, k + 450).forEach(([t, c, id, d, m]) => t === 'set' ? b.set(F.doc(db, c, id), clean(d), m ? { merge: true } : {}) : b.delete(F.doc(db, c, id)));
        await b.commit();
      }
    },
    async currentUid() { await auth.authStateReady(); return auth.currentUser ? auth.currentUser.uid : null; },
    async isSetup() { return (await F.getDoc(F.doc(db, 'meta', 'setup'))).exists(); },
    async signup(l, p) { return (await Au.createUserWithEmailAndPassword(auth, email(l), p)).user.uid; },
    async login(l, p) { return (await Au.signInWithEmailAndPassword(auth, email(l), p)).user.uid; },
    async logout() { await Au.signOut(auth); },
    async createUser(l, p) { const c = await Au.createUserWithEmailAndPassword(sauth, email(l), p); const id = c.user.uid; await Au.signOut(sauth); return id; },
    async changePass(o, n) { const u = auth.currentUser; await Au.reauthenticateWithCredential(u, Au.EmailAuthProvider.credential(u.email, o)); await Au.updatePassword(u, n); },
    async resetPass(user, n) { return this.createUser(user.login, n); },
    async removeLogin() { }
  };
}

/* ================= Vəziyyət ================= */
let DB, ME = null, USERS = [], GROUPS = [], SET = { name: 'Kurs', wa: 'Salam! {ad} adlı şagirdin {ay} ayı üzrə {qrup} dərsinin {mebleg} ödənişi gözlənilir. Təşəkkür edirik! — {kurs}' };
const VS = { people: { role: 'student', q: '', g: '' }, pay: { m: thisMonth(), f: 'all', g: '', q: '' }, att: { g: '', d: today() }, ex: { g: '' }, hw: { g: '' }, kid: '' };
const U = id => USERS.find(u => u.id === id);
const G = id => GROUPS.find(g => g.id === id);
const isA = () => ME.role === 'admin', isT = () => ME.role === 'teacher';
const students = (all) => USERS.filter(u => u.role === 'student' && (all || u.active !== false)).sort(byName);
const inGroup = gid => students().filter(s => (s.groupIds || []).includes(gid));
const due = (s, g) => Math.round((+g.fee || 0) * (1 - (+s.discount || 0) / 100) * 100) / 100;
const kids = () => (ME.childIds || []).map(U).filter(Boolean);
const myGroupIds = () => isA() ? GROUPS.map(g => g.id) : isT() ? GROUPS.filter(g => g.teacherId === ME.id).map(g => g.id) : ME.role === 'parent' ? [...new Set(kids().flatMap(k => k.groupIds || []))] : (ME.groupIds || []);
const myGroups = () => myGroupIds().map(G).filter(Boolean).sort(byName);
const gname = id => (G(id) || {}).name || '—';
const sched = g => (g.days || []).map(d => DAYS[d]).join(', ') + (g.time ? ' · ' + g.time : '');
const parentsOf = sid => USERS.filter(u => u.role === 'parent' && (u.childIds || []).includes(sid));
const contactPhone = s => s.parentPhone || (parentsOf(s.id)[0] || {}).phone || s.phone || '';

/* ================= Ekranlar ================= */
function show(id) { $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function brand() { $$('.brand').forEach(b => b.textContent = SET.name || 'Kurs'); document.title = SET.name || 'Kurs'; }

let loginRole = 'admin';
try { loginRole = localStorage.getItem('kurs_role') || 'admin'; } catch (e) { }
function showLogin() {
  show('login'); brand();
  $$('.roles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === loginRole));
  if (DB.mode === 'demo') $('#lhint').innerHTML = '<span class="mode">Sınaq rejimi</span> Nümunə hesablar (şifrə hamısında <b>123456</b>): <b>admin</b>, <b>muellim</b>, <b>valideyn</b>, <b>sagird</b>';
}
$$('.roles button').forEach(b => b.onclick = () => { loginRole = b.dataset.r; try { localStorage.setItem('kurs_role', loginRole); } catch (e) { } $$('.roles button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('#lf').onsubmit = async e => {
  e.preventDefault(); const btn = $('#lb'); btn.disabled = true; $('#le').textContent = '';
  try {
    const id = await DB.login($('#lu').value.trim(), $('#lp').value);
    const u = await DB.get('users', id);
    if (!u || u.active === false) { await DB.logout(); throw { code: 'inactive' }; }
    if (u.role !== loginRole) { await DB.logout(); $('#le').textContent = 'Bu hesab «' + RN[u.role] + '» hesabıdır — yuxarıdan «' + RN[u.role] + '» girişini seçin.'; return; }
    $('#lp').value = ''; await enter(id);
  } catch (err) { $('#le').textContent = err.code === 'inactive' ? 'Bu hesab aktiv deyil. İdarəçiyə müraciət edin.' : errText(err); }
  finally { btn.disabled = false; }
};
$('#sf').onsubmit = async e => {
  e.preventDefault(); $('#se').textContent = '';
  const l = $('#slogin').value.trim().toLowerCase();
  if (!okLogin(l)) return $('#se').textContent = 'İstifadəçi adı 3–30 simvol: latın hərfləri, rəqəm, nöqtə, tire.';
  if ($('#sp1').value !== $('#sp2').value) return $('#se').textContent = 'Şifrələr eyni deyil.';
  try {
    const id = await DB.signup(l, $('#sp1').value);
    SET = { ...SET, name: $('#sn').value.trim() };
    await DB.batch([['set', 'users', id, { role: 'admin', name: $('#sname').value.trim(), login: l, phone: '', active: true }], ['set', 'meta', 'setup', { done: true, at: today() }], ['set', 'meta', 'settings', SET]]);
    await enter(id);
  } catch (err) { $('#se').textContent = errText(err); }
};

const TABS = {
  admin: [['panel', 'Panel'], ['people', 'İnsanlar'], ['groups', 'Qruplar'], ['pay', 'Ödənişlər'], ['att', 'Davamiyyət'], ['exams', 'İmtahanlar'], ['hw', 'Tapşırıqlar'], ['news', 'Elanlar'], ['settings', 'Ayarlar']],
  teacher: [['today', 'Bu gün'], ['groups', 'Qruplarım'], ['att', 'Davamiyyət'], ['exams', 'İmtahanlar'], ['hw', 'Tapşırıqlar'], ['news', 'Elanlar']],
  parent: [['kids', 'Övladım'], ['hw', 'Tapşırıqlar'], ['news', 'Elanlar']],
  student: [['mine', 'Mənim səhifəm'], ['hw', 'Tapşırıqlar'], ['news', 'Elanlar']]
};
let TAB = null, STUDENT = null, RT = 0;

async function loadPeople() {
  GROUPS = await DB.list('groups');
  if (isA() || isT()) USERS = await DB.list('users');
  else if (ME.role === 'parent') USERS = [ME, ...(await Promise.all((ME.childIds || []).map(c => DB.get('users', c).catch(() => null)))).filter(Boolean)];
  else USERS = [ME];
}
async function enter(id) {
  ME = await DB.get('users', id);
  if (!ME || ME.active === false) { await DB.logout(); ME = null; throw { code: 'inactive' }; }
  await loadPeople();
  show('app');
  $('#modeTag').hidden = DB.mode !== 'demo';
  $('#me').innerHTML = '<span><b>' + h(ME.name.split(' ')[0]) + '</b><small>' + RN[ME.role] + '</small></span><span class="av" style="background:' + RCOL[ME.role] + '">' + h(initials(ME.name)) + '</span>';
  const want = location.hash.slice(1);
  TAB = TABS[ME.role].some(t => t[0] === want) ? want : TABS[ME.role][0][0];
  render();
}
async function logout() { await DB.logout(); ME = null; USERS = []; history.replaceState(null, '', location.pathname); showLogin(); }

function go(tab) { STUDENT = null; TAB = tab; if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab); render(); scrollTo(0, 0); }
async function render() {
  if (!ME) return;
  $('#nav').innerHTML = TABS[ME.role].map(t => '<a href="#' + t[0] + '" data-tab="' + t[0] + '"' + (t[0] === TAB && !STUDENT ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('');
  const my = ++RT, main = $('#main');
  if (!main.innerHTML) main.innerHTML = '<p class="note">Yüklənir…</p>';
  try {
    const html = STUDENT ? await V.student() : await V[TAB]();
    if (my === RT) { main.innerHTML = html; if (AFTER[TAB] && !STUDENT) AFTER[TAB](); }
  } catch (e) { console.error(e); if (my === RT) main.innerHTML = '<div class="empty">' + h(errText(e)) + '</div>'; }
}
const refresh = () => render();

/* ================= Forma pəncərəsi ================= */
function openForm({ title, intro, fields, values = {}, onSave, onDelete, delLabel, extra }) {
  const f = $('#df');
  const fld = x => {
    const v = values[x.k] ?? x.def ?? '';
    const lab = h(x.l);
    if (x.t === 'select') return '<label>' + lab + '<select name="' + x.k + '">' + x.o.map(o => '<option value="' + h(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + h(o[1]) + '</option>').join('') + '</select></label>';
    if (x.t === 'multi' || x.t === 'days') {
      const opts = x.t === 'days' ? DAYSF.slice(1).map((d, i) => [i + 1, d]) : x.o;
      const sel = (v || []).map(String);
      return '<div><label>' + lab + '</label>' + (opts.length > 12 ? '<input type="search" placeholder="Axtar…" data-filter="' + x.k + '" style="margin-top:6px">' : '') + '<div class="multi" data-m="' + x.k + '">' + (opts.length ? opts.map(o => '<label data-t="' + h(String(o[1]).toLowerCase()) + '"><input type="checkbox" name="' + x.k + '" value="' + h(o[0]) + '"' + (sel.includes(String(o[0])) ? ' checked' : '') + '>' + h(o[1]) + '</label>').join('') : '<span class="note">Hələ yoxdur</span>') + '</div></div>';
    }
    if (x.t === 'area') return '<label>' + lab + '<textarea name="' + x.k + '" rows="4">' + h(v) + '</textarea></label>';
    if (x.t === 'check') return '<label class="chk"><input type="checkbox" name="' + x.k + '"' + (v ? ' checked' : '') + '>' + lab + '</label>';
    if (x.t === 'static') return '<div><label>' + lab + '</label><b>' + h(v) + '</b></div>';
    return '<label>' + lab + '<input name="' + x.k + '" type="' + (x.t || 'text') + '" value="' + h(v) + '"' + (x.req ? ' required' : '') + (x.min != null ? ' min="' + x.min + '"' : '') + (x.max != null ? ' max="' + x.max + '"' : '') + (x.t === 'number' ? ' step="any"' : '') + (x.auto ? ' autocapitalize="none"' : '') + (x.ph ? ' placeholder="' + h(x.ph) + '"' : '') + '></label>';
  };
  f.innerHTML = '<h3>' + h(title) + '</h3>' + (intro ? '<div class="note">' + intro + '</div>' : '') + fields.map(fld).join('') + (extra || '') +
    '<div class="err" id="fe"></div><div class="acts">' + (onDelete ? '<button type="button" class="del" id="fdel">' + h(delLabel || 'Sil') + '</button><span style="flex:1"></span>' : '') + '<button type="button" id="fc">Bağla</button>' + (onSave ? '<button class="pri" id="fs">Yadda saxla</button>' : '') + '</div>';
  f.querySelectorAll('[data-filter]').forEach(i => i.oninput = () => { const q = i.value.toLowerCase(); f.querySelectorAll('[data-m="' + i.dataset.filter + '"] label').forEach(l => l.hidden = !l.dataset.t.includes(q)); });
  $('#fc').onclick = () => $('#dlg').close();
  if (onDelete) $('#fdel').onclick = async () => { const b = $('#fdel'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Əminsiniz? Bir də basın'; return; } b.disabled = true; try { await onDelete(); $('#dlg').close(); refresh(); } catch (e) { $('#fe').textContent = errText(e); b.disabled = false; } };
  f.onsubmit = async e => {
    e.preventDefault(); if (!onSave) return;
    const o = {};
    fields.forEach(x => {
      if (x.t === 'static') return;
      if (x.t === 'multi' || x.t === 'days') o[x.k] = [...f.querySelectorAll('input[name="' + x.k + '"]:checked')].map(i => x.t === 'days' ? +i.value : i.value);
      else if (x.t === 'check') o[x.k] = f.elements[x.k].checked;
      else { const el = f.elements[x.k]; o[x.k] = x.t === 'number' ? (el.value === '' ? 0 : +el.value) : el.value.trim(); }
    });
    const b = $('#fs'); b.disabled = true; $('#fe').textContent = '';
    try { const err = await onSave(o, f); if (err) { $('#fe').textContent = err; b.disabled = false; return; } $('#dlg').close(); refresh(); }
    catch (er) { console.error(er); $('#fe').textContent = errText(er); b.disabled = false; }
  };
  $('#dlg').showModal();
  return f;
}

/* ================= Kiçik hissələr ================= */
const stat = (n, l, cls) => '<div class="stat ' + (cls || '') + '"><b>' + h(n) + '</b><span>' + h(l) + '</span></div>';
const empty = t => '<div class="empty">' + h(t) + '</div>';
const chips = (name, opts, cur) => '<div class="chips">' + opts.map(o => '<button data-a="chip" data-k="' + name + '" data-v="' + h(o[0]) + '" aria-pressed="' + (String(o[0]) === String(cur)) + '">' + h(o[1]) + '</button>').join('') + '</div>';
const groupSelect = (id, cur, all) => '<label class="grow">Qrup<select id="' + id + '">' + (all ? '<option value="">Bütün qruplar</option>' : '') + myGroups().map(g => '<option value="' + g.id + '"' + (g.id === cur ? ' selected' : '') + '>' + h(g.name) + '</option>').join('') + '</select></label>';
const payPill = (got, d) => got >= d && d > 0 ? '<span class="pill ok">Ödənilib</span>' : got > 0 ? '<span class="pill part">' + money(got) + ' / ' + money(d) + '</span>' : d > 0 ? '<span class="pill no">' + money(d) + ' borc</span>' : '<span class="pill info">Ödənişsiz</span>';
function waBtn(s, g, left, m) {
  const ph = contactPhone(s); if (!ph) return '';
  const link = waLink(ph, fillTpl(SET.wa, { ad: s.name, ay: fmtM(m), qrup: g.name, mebleg: money(left), kurs: SET.name }));
  return '<a class="wa" href="' + h(link) + '" target="_blank" rel="noopener">WhatsApp</a>';
}

/* ================= Görünüşlər ================= */
const V = {}, AFTER = {};

/* ---- İdarəçi paneli ---- */
V.panel = async () => {
  const m = thisMonth(), months = [...Array(6)].map((_, i) => addMonth(m, i - 5));
  const [pays, news] = await Promise.all([DB.list('payments', [['month', 'in', months]]), DB.list('news')]);
  const cur = pays.filter(p => p.month === m);
  let expected = 0; const debt = [];
  students().forEach(s => (s.groupIds || []).forEach(gid => { const g = G(gid); if (!g) return; const d = due(s, g); expected += d; const got = sum(cur.filter(p => p.sid === s.id && p.gid === gid)); if (got < d) debt.push({ s, g, left: d - got }); }));
  const got = sum(cur);
  const byM = months.map(x => [x, sum(pays.filter(p => p.month === x))]), mx = Math.max(1, ...byM.map(x => x[1]));
  const tg = GROUPS.filter(g => (g.days || []).includes(dowOf(today()))).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  debt.sort((a, b) => b.left - a.left);
  return '<div class="head"><h2>' + h(fmtM(m)) + '</h2><span class="note">' + DAYSF[dowOf(today())] + ', ' + fmtD(today()) + '</span></div>'
    + '<div class="stats"><div class="stat blue"><b>' + money(got) + '</b><span>yığılıb · gözlənilən ' + money(expected) + '</span><div class="meter"><i style="width:' + Math.min(100, pct(got, expected)) + '%"></i></div></div>'
    + stat(money(Math.max(0, expected - got)), 'qalan borc') + stat(students().length, 'aktiv şagird') + stat(GROUPS.length + ' / ' + USERS.filter(u => u.role === 'teacher' && u.active !== false).length, 'qrup / müəllim') + '</div>'
    + '<div class="grid2"><div><h3>Bu gün dərsi olan qruplar</h3><div class="list">' + (tg.length ? tg.map(g => '<div class="item"><b style="font-size:20px">' + h(g.time || '') + '</b><div class="grow">' + h(g.name) + '<small>' + h((U(g.teacherId) || {}).name || '') + ' · ' + h(g.room || '') + ' · ' + inGroup(g.id).length + ' şagird</small></div><button class="sm" data-a="toAtt" data-g="' + g.id + '">Davamiyyət</button></div>').join('') : empty('Bu gün dərs yoxdur')) + '</div>'
    + '<h3 style="margin-top:22px">Son 6 ayın gəliri</h3><div class="box"><div class="bars">' + byM.map(([x, v]) => '<div><b>' + (v ? Math.round(v) : '') + '</b><i style="height:' + (v / mx * 100) + '%;' + (x === m ? '' : 'opacity:.45') + '"></i>' + fmtMs(x) + '</div>').join('') + '</div></div></div>'
    + '<div><div class="head"><h3 style="flex:1;margin:0">Bu ay borcu olanlar (' + debt.length + ')</h3><button class="sm" data-a="goPayDebt">Hamısı</button></div><div class="list">' + (debt.length ? debt.slice(0, 12).map(({ s, g, left }) => '<div class="item"><div class="grow"><b>' + h(s.name) + '</b><small>' + h(g.name) + '</small></div><span class="pill no">' + money(left) + '</span>' + waBtn(s, g, left, m) + '<button class="sm" data-a="pay" data-s="' + s.id + '" data-g="' + g.id + '" data-m="' + m + '">Ödəniş</button></div>').join('') : empty('Hamı ödəyib')) + '</div>'
    + '<h3 style="margin-top:22px">Son elanlar</h3><div class="list">' + (news.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(n => '<div class="item"><div class="grow"><b>' + h(n.title) + '</b><small>' + fmtD(n.date) + ' · ' + h(AUD[n.aud]) + '</small></div></div>').join('') || empty('Elan yoxdur')) + '</div></div></div>';
};

/* ---- Müəllim: bu gün ---- */
V.today = async () => {
  const mine = myGroups(), ids = mine.map(g => g.id), t = today();
  const [hw, ex] = ids.length ? await Promise.all([DB.list('homework', [['gid', 'in', ids]]), DB.list('exams', [['gid', 'in', ids]])]) : [[], []];
  const tg = mine.filter(g => (g.days || []).includes(dowOf(t))).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const cnt = new Set(mine.flatMap(g => inGroup(g.id).map(s => s.id))).size;
  const up = hw.filter(x => x.due >= t).sort((a, b) => a.due.localeCompare(b.due));
  const pend = ex.filter(e => (e.stats ? e.stats.n : 0) < inGroup(e.gid).length).sort((a, b) => b.date.localeCompare(a.date));
  return '<div class="head"><h2>Salam, ' + h(ME.name.split(' ')[0]) + '</h2><span class="note">' + DAYSF[dowOf(t)] + ', ' + fmtD(t) + '</span></div>'
    + '<div class="stats">' + stat(tg.length, 'bu gün dərs') + stat(mine.length, 'qrupum') + stat(cnt, 'şagirdim') + '</div>'
    + '<div class="grid2"><div><h3>Bu günün dərsləri</h3><div class="list">' + (tg.length ? tg.map(g => '<div class="item"><b style="font-size:20px">' + h(g.time || '') + '</b><div class="grow">' + h(g.name) + '<small>' + h(g.room || '') + ' · ' + inGroup(g.id).length + ' şagird</small></div><button class="pri sm" data-a="toAtt" data-g="' + g.id + '">Davamiyyət yaz</button></div>').join('') : empty('Bu gün dərsiniz yoxdur')) + '</div></div>'
    + '<div><h3>Nəticəsi tam yazılmamış imtahanlar</h3><div class="list">' + (pend.length ? pend.slice(0, 5).map(e => '<div class="item"><div class="grow"><b>' + h(e.title) + '</b><small>' + h(gname(e.gid)) + ' · ' + fmtD(e.date) + ' · ' + (e.stats ? e.stats.n : 0) + '/' + inGroup(e.gid).length + '</small></div><button class="sm" data-a="results" data-id="' + e.id + '">Yaz</button></div>').join('') : empty('Hamısı yazılıb')) + '</div>'
    + '<h3 style="margin-top:22px">Yaxın tapşırıqlar</h3><div class="list">' + (up.length ? up.slice(0, 5).map(x => '<div class="item"><div class="grow"><b>' + h(x.title) + '</b><small>' + h(gname(x.gid)) + ' · son tarix ' + fmtD(x.due) + '</small></div></div>').join('') : empty('Yaxın tapşırıq yoxdur')) + '</div></div></div>';
};

/* ---- İnsanlar ---- */
function peopleList() {
  const P = VS.people, q = P.q.toLowerCase();
  let list = USERS.filter(u => P.role === 'archive' ? u.active === false : u.role === P.role && u.active !== false);
  if (P.g && P.role === 'student') list = list.filter(u => (u.groupIds || []).includes(P.g));
  if (q) list = list.filter(u => (u.name + ' ' + u.login + ' ' + (u.phone || '') + ' ' + (u.parentPhone || '')).toLowerCase().includes(q));
  list.sort(byName);
  if (!list.length) return empty('Heç kim tapılmadı');
  return '<p class="note">' + list.length + ' nəfər</p>' + list.map(u => {
    let sub = u.login;
    if (u.role === 'student') sub += ' · ' + ((u.groupIds || []).map(gname).join(', ') || 'qrupsuz') + (u.discount ? ' · ' + u.discount + '% endirim' : '');
    if (u.role === 'parent') sub += ' · ' + ((u.childIds || []).map(c => (U(c) || {}).name).filter(Boolean).join(', ') || 'övlad bağlanmayıb');
    if (u.role === 'teacher') sub += ' · ' + (u.subject || '') + ' · ' + GROUPS.filter(g => g.teacherId === u.id).length + ' qrup';
    if (u.phone) sub += ' · ' + u.phone;
    return '<div class="item"><span class="av" style="background:' + RCOL[u.role] + '">' + h(initials(u.name)) + '</span><div class="grow"><b>' + h(u.name) + '</b><small>' + h(sub) + '</small></div>' + (u.role === 'student' ? '<button class="sm" data-a="openStudent" data-id="' + u.id + '">Bax</button>' : '') + '<button class="sm" data-a="editUser" data-id="' + u.id + '">Düzəlt</button></div>';
  }).join('');
}
V.people = async () => {
  const P = VS.people;
  return '<div class="head"><h2>İnsanlar</h2>' + (P.role !== 'archive' ? '<button class="pri" data-a="newUser">+ Yeni ' + RN[P.role].toLowerCase() + '</button>' : '') + '</div>'
    + chips('people.role', [['student', 'Şagirdlər'], ['teacher', 'Müəllimlər'], ['parent', 'Valideynlər'], ['admin', 'İdarəçilər'], ['archive', 'Arxiv']], P.role)
    + '<div class="row"><label class="grow">Axtar<input type="search" id="pq" value="' + h(P.q) + '" placeholder="Ad, istifadəçi adı, telefon"></label>' + (P.role === 'student' ? '<label class="grow">Qrup<select id="pg"><option value="">Hamısı</option>' + GROUPS.slice().sort(byName).map(g => '<option value="' + g.id + '"' + (g.id === P.g ? ' selected' : '') + '>' + h(g.name) + '</option>').join('') + '</select></label>' : '') + '</div>'
    + '<div class="list" id="plist">' + peopleList() + '</div>';
};

function userForm(role, u) {
  const isNew = !u; u = u || { role, active: true, groupIds: [], childIds: [] }; role = u.role;
  const f = [{ k: 'name', l: 'Ad, soyad', req: 1 }];
  if (isNew) f.push({ k: 'login', l: 'İstifadəçi adı (giriş üçün, latın hərfləri)', req: 1, auto: 1, ph: 'məs. nihad.aliyev' }, { k: 'pass', l: 'Şifrə (ən azı 6 simvol)', req: 1, def: String(Math.floor(100000 + Math.random() * 900000)) });
  else f.push({ k: 'login', l: 'İstifadəçi adı', t: 'static' });
  f.push({ k: 'phone', l: 'Telefon', t: 'tel' });
  if (role === 'student') f.push({ k: 'parentPhone', l: 'Valideynin telefonu (WhatsApp xatırlatma üçün)', t: 'tel' }, { k: 'groupIds', l: 'Qrupları', t: 'multi', o: GROUPS.slice().sort(byName).map(g => [g.id, g.name + ' — ' + g.fee + ' ₼']) }, { k: 'discount', l: 'Endirim (%)', t: 'number', min: 0, max: 100, def: 0 });
  if (role === 'parent') f.push({ k: 'childIds', l: 'Övladları', t: 'multi', o: students().map(s => [s.id, s.name]) });
  if (role === 'teacher') f.push({ k: 'subject', l: 'Fənn' });
  if (!isNew && u.id !== ME.id) f.push({ k: 'active', l: 'Aktivdir (söndürsəniz, arxivə düşür və daxil ola bilmir)', t: 'check' });
  const extra = !isNew ? '<div class="row" style="margin:0"><button type="button" class="sm" id="rpw">Şifrəni sıfırla</button>' + (role === 'parent' || role === 'student' ? '' : '') + '</div>' : '';
  const form = openForm({
    title: (isNew ? 'Yeni ' : '') + RN[role].toLowerCase() + (isNew ? '' : ': ' + u.name), fields: f, values: u, extra,
    intro: isNew ? 'Yaratdıqdan sonra istifadəçi adı və şifrəni həmin şəxsə verin. Onlar daxil olub şifrəni özləri dəyişə bilərlər.' : '',
    onSave: async o => {
      if (isNew) {
        o.login = o.login.toLowerCase();
        if (!okLogin(o.login)) return 'İstifadəçi adı 3–30 simvol: latın hərfləri, rəqəm, nöqtə, tire.';
        if (USERS.some(x => x.login === o.login)) return 'Bu istifadəçi adı artıq var.';
        if (o.pass.length < 6) return 'Şifrə ən azı 6 simvol olmalıdır.';
        const pass = o.pass; delete o.pass;
        const id = await DB.createUser(o.login, pass);
        const doc = { ...o, role, active: true, created: today() };
        await DB.set('users', id, doc); USERS.push({ id, ...doc });
        showCreds(doc.name, o.login, pass);
        return;
      }
      Object.assign(u, o); await DB.set('users', u.id, u); toast('Yadda saxlanıldı');
    },
    onDelete: !isNew && u.id !== ME.id ? async () => {
      await DB.del('users', u.id); await DB.removeLogin(u);
      USERS = USERS.filter(x => x.id !== u.id);
      const ops = USERS.filter(p => (p.childIds || []).includes(u.id)).map(p => { p.childIds = p.childIds.filter(c => c !== u.id); return ['set', 'users', p.id, { childIds: p.childIds }, true]; });
      if (ops.length) await DB.batch(ops);
    } : null, delLabel: 'Hesabı sil'
  });
  if (!isNew) form.querySelector('#rpw').onclick = () => resetForm(u);
}
function showCreds(name, login, pass) {
  setTimeout(() => {
    const txt = 'Salam! ' + SET.name + ' proqramına giriş məlumatlarınız:\nİstifadəçi adı: ' + login + '\nŞifrə: ' + pass + '\nKeçid: ' + location.href.split('#')[0];
    openForm({ title: 'Hesab yaradıldı', fields: [], intro: '<b>' + h(name) + '</b> üçün giriş məlumatları. Bu pəncərəni bağlamazdan əvvəl köçürün — şifrə bir daha göstərilməyəcək.', extra: '<div class="box" style="white-space:pre-wrap;font-size:15px" id="credt">' + h(txt) + '</div><div class="row" style="margin:0"><button type="button" class="pri" id="credc">Köçür</button></div>' });
    $('#credc').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Köçürüldü'); } catch (e) { toast('Mətni əl ilə seçib köçürün'); } };
  }, 50);
}
function resetForm(u) {
  const online = DB.mode === 'online';
  openForm({
    title: 'Şifrəni sıfırla: ' + u.name,
    intro: online ? 'Təhlükəsizlik səbəbindən başqasının şifrəsini birbaşa dəyişmək olmur. Belə edin:<br>1) <b>console.firebase.google.com</b> → layihəniz → <b>Authentication</b> → <b>Users</b> bölməsində <b>' + h(u.login + '@' + DOMAIN) + '</b> hesabını silin (⋮ → Delete account).<br>2) Burada yeni şifrə yazıb «Yadda saxla» basın. Bütün ödəniş, nəticə və qeydləri yeni hesaba köçürüləcək.' : 'Yeni şifrəni yazın.',
    fields: [{ k: 'pass', l: 'Yeni şifrə (ən azı 6 simvol)', req: 1, def: String(Math.floor(100000 + Math.random() * 900000)) }],
    onSave: async o => {
      if (o.pass.length < 6) return 'Şifrə ən azı 6 simvol olmalıdır.';
      let nid;
      try { nid = await DB.resetPass(u, o.pass); }
      catch (er) { if (/email-already-in-use|exists/.test(er.code || '')) return 'Köhnə hesab hələ silinməyib — əvvəlcə 1-ci addımı edin.'; throw er; }
      if (nid !== u.id) await migrateUser(u, nid);
      showCreds(u.name, u.login, o.pass);
    }
  });
}
async function migrateUser(u, nid) {
  const old = u.id, ops = [];
  const nu = { ...u }; delete nu.id;
  ops.push(['set', 'users', nid, nu], ['del', 'users', old]);
  for (const c of ['payments', 'results', 'notes']) (await DB.list(c, [['sid', '==', old]])).forEach(d => ops.push(['set', c, c === 'results' ? d.examId + '_' + nid : d.id, { ...d, sid: nid }], ...(c === 'results' ? [['del', c, d.id]] : [])));
  (await DB.list('attendance', [['sid', '==', old]])).forEach(d => ops.push(['set', 'attendance', d.gid + '_' + d.date + '_' + nid, { ...d, sid: nid }], ['del', 'attendance', d.id]));
  USERS.filter(p => (p.childIds || []).includes(old)).forEach(p => { p.childIds = p.childIds.map(c => c === old ? nid : c); ops.push(['set', 'users', p.id, { childIds: p.childIds }, true]); });
  GROUPS.filter(g => g.teacherId === old).forEach(g => { g.teacherId = nid; ops.push(['set', 'groups', g.id, { teacherId: nid }, true]); });
  (await DB.list('exams')).filter(e => e.stats && e.stats.ranks && old in e.stats.ranks).forEach(e => { e.stats.ranks[nid] = e.stats.ranks[old]; delete e.stats.ranks[old]; ops.push(['set', 'exams', e.id, { stats: e.stats }, true]); });
  await DB.batch(ops);
  u.id = nid;
}

/* ---- Qruplar ---- */
V.groups = async () => {
  const gs = isA() ? GROUPS.slice().sort(byName) : myGroups();
  return '<div class="head"><h2>' + (isA() ? 'Qruplar' : 'Qruplarım') + '</h2>' + (isA() ? '<button class="pri" data-a="newGroup">+ Yeni qrup</button>' : '') + '</div>'
    + (isA() ? weekGrid(gs) : '')
    + '<div class="list">' + (gs.length ? gs.map(g => {
      const ss = inGroup(g.id);
      return '<div class="item" style="display:block"><div class="row" style="margin:0;align-items:center"><div class="grow"><b style="font-size:18px">' + h(g.name) + '</b><small>' + h(sched(g)) + (g.room ? ' · ' + h(g.room) : '') + ' · ' + h((U(g.teacherId) || {}).name || 'müəllim seçilməyib') + (isA() ? ' · ' + money(+g.fee || 0) + '/ay' : '') + '</small></div>' + (isA() ? '<button class="sm" data-a="editGroup" data-id="' + g.id + '">Düzəlt</button>' : '') + '</div>'
        + '<details><summary>' + ss.length + ' şagird</summary><div class="list" style="margin-top:6px">' + (ss.map(s => '<div class="item click" data-a="openStudent" data-id="' + s.id + '" style="background:var(--bg)"><span class="grow">' + h(s.name) + '</span><span class="note">' + h(s.phone || '') + '</span></div>').join('') || '<p class="note">Hələ şagird yoxdur. Şagirdi «İnsanlar» bölməsində qrupa əlavə edin.</p>') + '</div></details></div>';
    }).join('') : empty('Qrup yoxdur')) + '</div>';
};
function weekGrid(gs) {
  const cols = [1, 2, 3, 4, 5, 6, 7].map(d => [d, gs.filter(g => (g.days || []).includes(d)).sort((a, b) => (a.time || '').localeCompare(b.time || ''))]).filter(c => c[1].length);
  if (!cols.length) return '';
  return '<h3>Həftəlik cədvəl</h3><div class="scroll" style="margin-bottom:20px"><div style="display:grid;grid-template-columns:repeat(' + cols.length + ',minmax(130px,1fr));gap:8px;min-width:' + cols.length * 138 + 'px">' + cols.map(([d, l]) => '<div class="box" style="padding:10px' + (d === dowOf(today()) ? ';outline:2px solid var(--blue)' : '') + '"><b>' + DAYSF[d] + '</b>' + l.map(g => '<div style="margin-top:8px;font-size:14px"><b style="color:var(--blue)">' + h(g.time || '') + '</b><br>' + h(g.name) + '</div>').join('') + '</div>').join('') + '</div></div>';
}
function groupForm(g) {
  const isNew = !g; g = g || { days: [], fee: 0 };
  openForm({
    title: isNew ? 'Yeni qrup' : 'Qrup: ' + g.name, values: g,
    fields: [{ k: 'name', l: 'Qrupun adı', req: 1, ph: 'məs. İngilis dili — 9A' }, { k: 'teacherId', l: 'Müəllim', t: 'select', o: [['', '— seçin —'], ...USERS.filter(u => u.role === 'teacher' && u.active !== false).sort(byName).map(t => [t.id, t.name])] }, { k: 'days', l: 'Dərs günləri', t: 'days' }, { k: 'time', l: 'Başlama saatı', t: 'time' }, { k: 'room', l: 'Otaq' }, { k: 'fee', l: 'Aylıq ödəniş (₼)', t: 'number', min: 0 }],
    onSave: async o => { if (isNew) { const id = await DB.add('groups', o); GROUPS.push({ id, ...o }); } else { Object.assign(g, o); await DB.set('groups', g.id, g); } toast('Yadda saxlanıldı'); },
    onDelete: isNew ? null : async () => {
      if (inGroup(g.id).length) throw { code: 'Qrupda şagird var — əvvəlcə şagirdləri çıxarın.' };
      await DB.del('groups', g.id); GROUPS = GROUPS.filter(x => x !== g);
    }
  });
}

/* ---- Ödənişlər ---- */
let PAYS = [];
function payRows() {
  const P = VS.pay, q = P.q.toLowerCase(), rows = [];
  students().forEach(s => (s.groupIds || []).forEach(gid => { const g = G(gid); if (!g) return; const ps = PAYS.filter(p => p.sid === s.id && p.gid === gid); const d = due(s, g), got = sum(ps); rows.push({ s, g, d, got, ps, left: Math.max(0, d - got) }); }));
  // keçmiş şagird/qrup üzrə ödənişlər də görünsün
  PAYS.forEach(p => { if (!rows.some(r => r.s.id === p.sid && r.g.id === p.gid)) { const s = U(p.sid) || { id: p.sid, name: '(silinmiş şagird)' }, g = G(p.gid) || { id: p.gid, name: '(silinmiş qrup)', fee: 0 }; const ps = PAYS.filter(x => x.sid === p.sid && x.gid === p.gid); rows.push({ s, g, d: 0, got: sum(ps), ps, left: 0 }); } });
  return rows.filter(r => (!P.g || r.g.id === P.g) && (P.f === 'all' || (P.f === 'debt' ? r.left > 0 : r.got > 0)) && (!q || r.s.name.toLowerCase().includes(q))).sort((a, b) => byName(a.s, b.s));
}
function payList() {
  const rows = payRows(), m = VS.pay.m;
  if (!rows.length) return empty('Uyğun qeyd yoxdur');
  return rows.map(r => '<div class="item"><div class="grow"><b>' + h(r.s.name) + '</b><small>' + h(r.g.name) + (r.ps.length ? ' · ' + r.ps.map(p => money(p.amount) + ' (' + fmtD(p.date) + ', ' + h(p.method || '') + ')').join(', ') : '') + '</small></div>' + payPill(r.got, r.d)
    + (r.left > 0 ? waBtn(r.s, r.g, r.left, m) : '') + (r.ps.length ? '<button class="sm" data-a="payHist" data-s="' + r.s.id + '" data-g="' + r.g.id + '">Qəbzlər</button>' : '') + (r.left > 0 ? '<button class="sm pri" data-a="pay" data-s="' + r.s.id + '" data-g="' + r.g.id + '" data-m="' + m + '">Qəbul et</button>' : '') + '</div>').join('');
}
V.pay = async () => {
  const P = VS.pay; PAYS = await DB.list('payments', [['month', '==', P.m]]);
  const all = (() => { const f = P.f, g = P.g, q = P.q; P.f = 'all'; P.g = ''; P.q = ''; const r = payRows(); P.f = f; P.g = g; P.q = q; return r; })();
  const exp = all.reduce((a, r) => a + r.d, 0), got = sum(PAYS), nDebt = all.filter(r => r.left > 0).length;
  const byMethod = METHODS.map(x => [x, sum(PAYS.filter(p => (p.method || 'Nağd') === x))]).filter(x => x[1]);
  return '<div class="head"><h2>Ödənişlər</h2><button data-a="csvPay">CSV yüklə</button></div>'
    + '<div class="row"><button data-a="mPrev" aria-label="Əvvəlki ay">‹</button><label class="grow">Ay<input type="month" id="pm" value="' + P.m + '"></label><button data-a="mNext" aria-label="Növbəti ay">›</button></div>'
    + '<div class="stats"><div class="stat blue"><b>' + money(got) + '</b><span>' + h(fmtM(P.m)) + ' · gözlənilən ' + money(exp) + '</span><div class="meter"><i style="width:' + Math.min(100, pct(got, exp)) + '%"></i></div></div>' + stat(money(Math.max(0, exp - got)), 'qalan') + stat(nDebt, 'borcu olan') + '</div>' + (byMethod.length ? '<p class="note" style="margin-top:-8px">Üsullar üzrə: ' + byMethod.map(x => x[0] + ' ' + money(x[1])).join(' · ') + '</p>' : '')
    + chips('pay.f', [['all', 'Hamısı'], ['debt', 'Borcu olanlar'], ['paid', 'Ödəyənlər']], P.f)
    + '<div class="row"><label class="grow">Axtar<input type="search" id="payq" value="' + h(P.q) + '" placeholder="Şagirdin adı"></label><label class="grow">Qrup<select id="payg"><option value="">Hamısı</option>' + GROUPS.slice().sort(byName).map(g => '<option value="' + g.id + '"' + (g.id === P.g ? ' selected' : '') + '>' + h(g.name) + '</option>').join('') + '</select></label></div>'
    + '<div class="list" id="paylist">' + payList() + '</div>';
};
function payForm(sid, gid, m) {
  const s = U(sid), g = G(gid);
  const already = PAYS.filter(p => p.sid === sid && p.gid === gid && p.month === m);
  const left = Math.max(0, due(s, g) - sum(already));
  openForm({
    title: 'Ödəniş qəbulu', intro: '<b>' + h(s.name) + '</b> · ' + h(g.name) + ' · ' + h(fmtM(m)) + ' · aylıq ' + money(due(s, g)) + (s.discount ? ' (' + s.discount + '% endirimlə)' : ''),
    fields: [{ k: 'amount', l: 'Məbləğ (₼)', t: 'number', min: 0, req: 1, def: left || due(s, g) }, { k: 'month', l: 'Hansı ay üçün', t: 'month', def: m }, { k: 'date', l: 'Ödəniş tarixi', t: 'date', def: today() }, { k: 'method', l: 'Üsul', t: 'select', o: METHODS.map(x => [x, x]) }, { k: 'note', l: 'Qeyd' }],
    onSave: async o => { if (!(o.amount > 0)) return 'Məbləğ yazın.'; const d = { sid, gid, ...o, by: ME.id }; const id = await DB.add('payments', d); toast('Ödəniş qeydə alındı: ' + money(o.amount)); }
  });
}
function payHist(sid, gid) {
  const s = U(sid) || { name: '' }, g = G(gid) || { name: '' };
  const ps = PAYS.filter(p => p.sid === sid && p.gid === gid);
  const f = openForm({ title: 'Qəbzlər', intro: h(s.name) + ' · ' + h(g.name) + ' · ' + h(fmtM(VS.pay.m)), fields: [], extra: '<div class="list">' + ps.map(p => '<div class="item" style="background:var(--card)"><div class="grow"><b>' + money(p.amount) + '</b><small>' + fmtD(p.date) + ' · ' + h(p.method || '') + (p.note ? ' · ' + h(p.note) : '') + '</small></div><button type="button" class="sm del" data-del="' + p.id + '">Sil</button></div>').join('') + '</div>' });
  f.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Əminsiniz?'; return; } await DB.del('payments', b.dataset.del); $('#dlg').close(); toast('Silindi'); refresh(); });
}
function csvDownload(name, rows) {
  const csv = '\ufeff' + rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';')).join('\n');
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('Fayl hazırlandı'); } catch (e) { toast('Yükləmə bu pəncərədə alınmadı'); }
}

/* ---- Davamiyyət ---- */
let ATT = {}, ATTALL = [];
V.att = async () => {
  const gs = myGroups(); if (!gs.length) return '<h2>Davamiyyət</h2>' + empty('Qrup yoxdur');
  const A = VS.att; if (!G(A.g) || !gs.includes(G(A.g))) A.g = gs[0].id;
  const g = G(A.g), ss = inGroup(g.id);
  ATTALL = await DB.list('attendance', [['gid', '==', g.id]]);
  const rec = ATTALL.filter(x => x.date === A.d); ATT = {};
  ss.forEach(s => { const r = rec.find(x => x.sid === s.id); ATT[s.id] = r ? r.st : 'var'; });
  const isDay = (g.days || []).includes(dowOf(A.d)), mon = A.d.slice(0, 7);
  const monRec = ATTALL.filter(x => x.date.startsWith(mon)), dates = [...new Set(monRec.map(x => x.date))].sort();
  return '<h2>Davamiyyət</h2><div class="row">' + groupSelect('ag', A.g) + '<button data-a="dPrev" aria-label="Əvvəlki dərs günü">‹</button><label class="grow">Tarix<input type="date" id="ad" value="' + A.d + '"></label><button data-a="dNext" aria-label="Növbəti dərs günü">›</button></div>'
    + '<p class="note">' + DAYSF[dowOf(A.d)] + (isDay ? '' : ' — <b>bu qrupun dərs günü deyil</b>') + ' · ' + (rec.length ? 'qeyd olunub, dəyişib yenidən saxlaya bilərsiniz' : 'hələ qeyd olunmayıb — hamı «gəldi» kimi başlayır') + '</p>'
    + (ss.length ? '<div class="list" id="attlist">' + ss.map(s => '<div class="item"><span class="grow"><b>' + h(s.name) + '</b></span><div class="seg" data-s="' + s.id + '">' + Object.entries(ST).map(([k, l]) => '<button data-a="attSet" data-v="' + k + '" class="s-' + k + '" aria-pressed="' + (ATT[s.id] === k) + '">' + l + '</button>').join('') + '</div></div>').join('') + '</div>'
      + '<div class="row" style="margin-top:14px"><button class="pri" data-a="saveAtt">Yadda saxla</button><button data-a="attAll">Hamısı gəldi</button></div>' : empty('Qrupda şagird yoxdur'))
    + (dates.length && ss.length ? '<h3 style="margin-top:24px">' + h(fmtM(mon)) + ' — ' + dates.length + ' dərs</h3><div class="scroll"><table><thead><tr><th>Şagird</th><th>Gəldi</th><th>Gec</th><th>Üzr</th><th>Yox</th><th>%</th></tr></thead><tbody>' + ss.map(s => { const r = monRec.filter(x => x.sid === s.id), c = k => r.filter(x => x.st === k).length; return '<tr><td>' + h(s.name) + '</td><td>' + c('var') + '</td><td>' + c('gec') + '</td><td>' + c('uzr') + '</td><td' + (c('yox') ? ' style="color:var(--red);font-weight:700"' : '') + '>' + c('yox') + '</td><td><b>' + (r.length ? pct(c('var') + c('gec'), r.length) + '%' : '—') + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : '');
};
function stepLesson(dir) {
  const g = G(VS.att.g); let d = VS.att.d;
  for (let i = 0; i < 14; i++) { d = addDays(d, dir); if (!(g.days || []).length || g.days.includes(dowOf(d))) break; }
  VS.att.d = d; refresh();
}

/* ---- İmtahanlar ---- */
V.exams = async () => {
  const ids = myGroupIds(); const E = VS.ex;
  let ex = isA() ? await DB.list('exams') : ids.length ? await DB.list('exams', [['gid', 'in', ids]]) : [];
  if (E.g) ex = ex.filter(e => e.gid === E.g);
  ex.sort((a, b) => b.date.localeCompare(a.date));
  const canEdit = isA() || isT();
  return '<div class="head"><h2>İmtahanlar</h2>' + (canEdit ? '<button class="pri" data-a="newExam">+ Yeni imtahan</button>' : '') + '</div>'
    + '<div class="row">' + groupSelect('eg', E.g, true) + '</div>'
    + '<div class="list">' + (ex.length ? ex.map(e => { const st = e.stats || { n: 0, avg: 0 }, tot = inGroup(e.gid).length; return '<div class="item"><div class="grow"><b>' + h(e.title) + '</b><small>' + h(gname(e.gid)) + ' · ' + fmtD(e.date) + ' · ' + st.n + '/' + tot + ' nəticə' + (st.n ? ' · orta ' + st.avg + ' / ' + e.max : '') + '</small>' + (st.n ? '<div class="meter"><i style="width:' + pct(st.avg, e.max) + '%"></i></div>' : '') + '</div><button class="sm" data-a="rank" data-id="' + e.id + '">Reytinq</button><button class="sm pri" data-a="results" data-id="' + e.id + '">Nəticələr</button><button class="sm" data-a="editExam" data-id="' + e.id + '">Düzəlt</button></div>'; }).join('') : empty('Hələ imtahan yoxdur')) + '</div>';
};
async function getExam(id) { return DB.get('exams', id); }
function examForm(e) {
  const isNew = !e; e = e || {};
  if (!myGroups().length) return toast('Əvvəlcə qrup yaradın');
  openForm({
    title: isNew ? 'Yeni imtahan' : 'İmtahan: ' + e.title, values: e,
    fields: [{ k: 'title', l: 'Adı', req: 1, ph: 'məs. Aylıq sınaq — Dekabr' }, { k: 'gid', l: 'Qrup', t: 'select', o: myGroups().map(g => [g.id, g.name]), def: VS.ex.g }, { k: 'date', l: 'Tarix', t: 'date', def: today() }, { k: 'max', l: 'Maksimum bal', t: 'number', min: 1, def: 100 }],
    onSave: async o => {
      const g = G(o.gid); const d = { ...o, tid: g.teacherId || '' };
      if (isNew) { d.stats = { n: 0, avg: 0, top: 0, ranks: {} }; await DB.add('exams', d); }
      else {
        await DB.set('exams', e.id, d, true);
        const rs = await DB.list('results', [['examId', '==', e.id]]);
        if (rs.length) await DB.batch(rs.map(r => ['set', 'results', r.id, { title: o.title, date: o.date, max: o.max, gid: o.gid }, true]));
      }
      toast('Yadda saxlanıldı');
    },
    onDelete: isNew ? null : async () => { const rs = await DB.list('results', [['examId', '==', e.id]]); await DB.batch([...rs.map(r => ['del', 'results', r.id]), ['del', 'exams', e.id]]); }
  });
}
async function resultsForm(id) {
  const e = await getExam(id); if (!e) return;
  const rs = await DB.list('results', [['examId', '==', e.id]]);
  const ss = inGroup(e.gid);
  rs.forEach(r => { if (!ss.some(s => s.id === r.sid) && U(r.sid)) ss.push(U(r.sid)); });
  const f = openForm({
    title: e.title, intro: h(gname(e.gid)) + ' · ' + fmtD(e.date) + ' · maksimum ' + e.max + ' bal. Boş xana — imtahanda iştirak etməyib.', fields: [],
    extra: ss.length ? ss.map(s => { const r = rs.find(x => x.sid === s.id); return '<label>' + h(s.name) + '<input type="number" inputmode="decimal" min="0" max="' + e.max + '" step="any" data-s="' + s.id + '" value="' + (r ? h(r.score) : '') + '"></label>'; }).join('') : '<p class="note">Qrupda şagird yoxdur.</p>',
    onSave: async (o, f) => {
      const ops = [], res = [];
      for (const i of f.querySelectorAll('input[data-s]')) {
        const sid = i.dataset.s, rid = e.id + '_' + sid;
        if (i.value === '') { if (rs.some(r => r.id === rid)) ops.push(['del', 'results', rid]); continue; }
        const sc = +i.value; if (sc < 0 || sc > e.max) return h(U(sid).name) + ': bal 0–' + e.max + ' arası olmalıdır.';
        res.push({ sid, score: sc }); ops.push(['set', 'results', rid, { examId: e.id, gid: e.gid, sid, score: sc, max: e.max, title: e.title, date: e.date }]);
      }
      ops.push(['set', 'exams', e.id, { stats: computeStats(res) }, true]);
      await DB.batch(ops); toast(res.length + ' nəticə yadda saxlanıldı');
    }
  });
  const first = f.querySelector('input[data-s]'); if (first) first.focus();
}
async function rankView(id) {
  const e = await getExam(id); if (!e) return;
  const rs = (await DB.list('results', [['examId', '==', e.id]])).sort((a, b) => b.score - a.score);
  const st = e.stats || computeStats(rs);
  openForm({
    title: 'Reytinq: ' + e.title, intro: h(gname(e.gid)) + ' · ' + fmtD(e.date) + (rs.length ? ' · orta bal <b>' + st.avg + '</b> / ' + e.max + ' · ən yüksək <b>' + st.top + '</b>' : ''), fields: [],
    extra: rs.length ? '<div>' + rs.map(r => '<div class="hbar"><span><b>' + (st.ranks[r.sid] || '') + '.</b> ' + h((U(r.sid) || {}).name || '—') + '</span><span class="t"><i style="width:' + pct(r.score, e.max) + '%;' + (r.score < st.avg ? 'background:var(--amber)' : '') + '"></i></span><b>' + r.score + '</b></div>').join('') + '</div><p class="note">Sarı — orta baldan aşağı.</p>' : empty('Nəticə yazılmayıb')
  });
}

/* ---- Tapşırıqlar ---- */
V.hw = async () => {
  const ids = myGroupIds(), H = VS.hw, t = today();
  let list = ids.length ? await DB.list('homework', [['gid', 'in', ids]]) : [];
  if (H.g) list = list.filter(x => x.gid === H.g);
  const up = list.filter(x => x.due >= t).sort((a, b) => a.due.localeCompare(b.due)), past = list.filter(x => x.due < t).sort((a, b) => b.due.localeCompare(a.due));
  const can = isA() || isT();
  const card = x => { const left = Math.round((new Date(x.due + 'T12:00') - new Date(t + 'T12:00')) / 864e5); return '<div class="item" style="display:block"><div class="row" style="margin:0;align-items:center"><div class="grow"><b>' + h(x.title) + '</b><small>' + h(gname(x.gid)) + ' · ' + h(x.byName || '') + '</small></div><span class="pill ' + (left < 0 ? 'info' : left <= 1 ? 'no' : 'part') + '">' + (left < 0 ? fmtD(x.due) : left === 0 ? 'bu gün' : left === 1 ? 'sabah' : left + ' gün qalıb') + '</span>' + (can && (isA() || x.by === ME.id || (G(x.gid) || {}).teacherId === ME.id) ? '<button class="sm" data-a="editHw" data-id="' + x.id + '">Düzəlt</button>' : '') + '</div>' + (x.text ? '<p style="margin:.5em 0 0;white-space:pre-wrap">' + h(x.text) + '</p>' : '') + '</div>'; };
  window._hw = list;
  return '<div class="head"><h2>Ev tapşırıqları</h2>' + (can ? '<button class="pri" data-a="newHw">+ Tapşırıq ver</button>' : '') + '</div>'
    + (myGroups().length > 1 ? '<div class="row">' + groupSelect('hg', H.g, true) + '</div>' : '')
    + '<h3>Qarşıda</h3><div class="list">' + (up.map(card).join('') || empty('Qarşıda tapşırıq yoxdur')) + '</div>'
    + (past.length ? '<details style="margin-top:18px"><summary>Keçmiş tapşırıqlar (' + past.length + ')</summary><div class="list" style="margin-top:8px">' + past.slice(0, 40).map(card).join('') + '</div></details>' : '');
};
function hwForm(x) {
  const isNew = !x; x = x || {};
  if (!myGroups().length) return toast('Əvvəlcə qrup yaradın');
  openForm({
    title: isNew ? 'Yeni tapşırıq' : 'Tapşırıq', values: x,
    fields: [{ k: 'gid', l: 'Qrup', t: 'select', o: myGroups().map(g => [g.id, g.name]), def: VS.hw.g }, { k: 'title', l: 'Başlıq', req: 1 }, { k: 'text', l: 'Təfərrüat', t: 'area' }, { k: 'due', l: 'Son tarix', t: 'date', def: addDays(today(), 2) }],
    onSave: async o => { if (isNew) await DB.add('homework', { ...o, date: today(), by: ME.id, byName: ME.name }); else await DB.set('homework', x.id, o, true); toast('Yadda saxlanıldı'); },
    onDelete: isNew ? null : async () => DB.del('homework', x.id)
  });
}

/* ---- Elanlar ---- */
V.news = async () => {
  const all = await DB.list('news'), mg = myGroupIds();
  const vis = n => isA() || n.by === ME.id || ((n.aud === 'all' || n.aud === ME.role + 's') && (!n.gid || mg.includes(n.gid)));
  const list = all.filter(vis).sort((a, b) => b.date.localeCompare(a.date));
  const can = isA() || isT();
  return '<div class="head"><h2>Elanlar</h2>' + (can ? '<button class="pri" data-a="newNews">+ Elan yaz</button>' : '') + '</div>'
    + '<div class="list">' + (list.length ? list.map(n => '<div class="item" style="display:block"><div class="row" style="margin:0;align-items:center"><b class="grow" style="font-size:18px">' + h(n.title) + '</b>' + (isA() || n.by === ME.id ? '<button class="sm del" data-a="delNews" data-id="' + n.id + '">Sil</button>' : '') + '</div><small class="note">' + fmtD(n.date) + ' · ' + h(n.byName || '') + ' · ' + h(AUD[n.aud] || '') + (n.gid ? ' · ' + h(gname(n.gid)) : '') + '</small><p style="margin:.5em 0 0;white-space:pre-wrap">' + h(n.text) + '</p></div>').join('') : empty('Elan yoxdur')) + '</div>';
};
function newsForm() {
  const gs = myGroups();
  openForm({
    title: 'Yeni elan', fields: [{ k: 'title', l: 'Başlıq', req: 1 }, { k: 'text', l: 'Mətn', t: 'area' }, { k: 'aud', l: 'Kimlər görsün', t: 'select', o: Object.entries(AUD).filter(a => isA() || a[0] !== 'teachers') }, { k: 'gid', l: 'Yalnız bu qrup üçün', t: 'select', o: [['', isA() ? 'Bütün kurs' : 'Bütün qruplarım'], ...gs.map(g => [g.id, g.name])] }],
    onSave: async o => { await DB.add('news', { ...o, date: today(), by: ME.id, byName: ME.name }); toast('Elan paylaşıldı'); }
  });
}

/* ---- Şagird kartı (valideyn, şagird, idarəçi, müəllim) ---- */
async function studentCard(s) {
  const gids = s.groupIds || [], t = today(), m = thisMonth();
  const showPay = isA() || ME.id === s.id || ME.role === 'parent';
  const canNote = isA() || isT();
  const [pays, res, att, notes, hw] = await Promise.all([
    showPay ? DB.list('payments', [['sid', '==', s.id]]) : [],
    DB.list('results', [['sid', '==', s.id]]),
    DB.list('attendance', [['sid', '==', s.id]]),
    DB.list('notes', [['sid', '==', s.id]]),
    gids.length ? DB.list('homework', [['gid', 'in', gids]]) : []]);
  const exams = gids.length ? await DB.list('exams', [['gid', 'in', [...new Set(res.map(r => r.gid).concat(gids))]]]) : [];
  const EX = Object.fromEntries(exams.map(e => [e.id, e]));
  res.sort((a, b) => a.date.localeCompare(b.date));
  const avg = res.length ? Math.round(res.reduce((a, r) => a + r.score / r.max * 100, 0) / res.length) : null;
  const present = att.filter(x => x.st === 'var' || x.st === 'gec').length;
  const gs = gids.map(G).filter(Boolean);
  const curPay = gs.map(g => ({ g, d: due(s, g), got: sum(pays.filter(p => p.gid === g.id && p.month === m)) }));
  const debtNow = curPay.reduce((a, x) => a + Math.max(0, x.d - x.got), 0);
  const months = [...Array(6)].map((_, i) => addMonth(m, i - 5));
  const absent = att.filter(x => x.st === 'yox').sort((a, b) => b.date.localeCompare(a.date));
  const upHw = hw.filter(x => x.due >= t).sort((a, b) => a.due.localeCompare(b.due));
  const last = res.slice(-8);
  return '<div class="box" style="margin-bottom:18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="av" style="width:56px;height:56px;font-size:20px;background:' + RCOL.student + '">' + h(initials(s.name)) + '</span><div class="grow" style="flex:1"><h2 style="margin:0">' + h(s.name) + '</h2><span class="note">' + (gs.map(g => h(g.name) + ' (' + h(sched(g)) + ')').join(' · ') || 'qrupsuz') + '</span></div>' + (canNote ? '<button class="pri sm" data-a="newNote" data-id="' + s.id + '">+ Qeyd yaz</button>' : '') + '</div>'
    + '<div class="stats">' + stat(att.length ? pct(present, att.length) + '%' : '—', 'davamiyyət (' + att.length + ' dərs)') + stat(avg != null ? avg + '%' : '—', 'orta nəticə (' + res.length + ' imtahan)') + (showPay ? stat(debtNow ? money(debtNow) : 'Yoxdur', fmtM(m) + ' borcu', debtNow ? '' : '') : '') + stat(upHw.length, 'aktiv tapşırıq') + '</div>'
    + '<div class="grid2"><div>'
    + '<h3>İmtahan nəticələri</h3>' + (res.length ? '<div class="box"><div class="bars">' + last.map(r => '<div title="' + h(r.title) + '"><b>' + r.score + '</b><i style="height:' + pct(r.score, r.max) + '%"></i>' + h(fmtD(r.date).split(' ').slice(0, 2).join(' ')) + '</div>').join('') + '</div></div>'
      + '<div class="scroll"><table style="margin-top:10px"><thead><tr><th>İmtahan</th><th>Bal</th><th>Yer</th><th>Orta</th></tr></thead><tbody>' + res.slice().reverse().map(r => { const e = EX[r.examId], st = e && e.stats; return '<tr><td>' + h(r.title) + '<br><span class="note">' + fmtD(r.date) + '</span></td><td><b>' + r.score + '</b> / ' + r.max + '</td><td>' + (st && st.ranks && st.ranks[s.id] ? st.ranks[s.id] + ' / ' + st.n : '—') + '</td><td>' + (st ? st.avg : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty('Hələ nəticə yoxdur'))
    + '<h3 style="margin-top:22px">Müəllim qeydləri</h3><div class="list">' + (notes.length ? notes.sort((a, b) => b.date.localeCompare(a.date)).map(n => '<div class="item" style="display:block;border-inline-start:4px solid ' + (n.kind === 'good' ? 'var(--green)' : n.kind === 'warn' ? 'var(--amber)' : 'var(--blue)') + '"><div class="row" style="margin:0;align-items:center"><small class="grow note">' + fmtD(n.date) + ' · ' + h(n.byName || '') + '</small>' + (isA() || n.by === ME.id ? '<button class="sm del" data-a="delNote" data-id="' + n.id + '">Sil</button>' : '') + '</div><p style="margin:.3em 0 0;white-space:pre-wrap">' + h(n.text) + '</p></div>').join('') : empty('Qeyd yoxdur')) + '</div>'
    + '</div><div>'
    + (showPay ? '<h3>Ödənişlər</h3><div class="list">' + curPay.map(x => '<div class="item"><div class="grow"><b>' + h(x.g.name) + '</b><small>' + h(fmtM(m)) + ' · aylıq ' + money(x.d) + '</small></div>' + payPill(x.got, x.d) + (isA() && x.got < x.d ? '<button class="sm pri" data-a="pay" data-s="' + s.id + '" data-g="' + x.g.id + '" data-m="' + m + '">Qəbul et</button>' : '') + '</div>').join('') + '</div>'
      + '<table style="margin:10px 0 22px"><thead><tr><th>Ay</th><th>Ödənilib</th><th>Gözlənilən</th></tr></thead><tbody>' + months.slice().reverse().map(mm => { const g = sum(pays.filter(p => p.month === mm)), d = gs.reduce((a, gg) => a + due(s, gg), 0); return '<tr><td>' + h(fmtM(mm)) + '</td><td><b style="color:' + (g >= d ? 'var(--green)' : g > 0 ? 'var(--amber)' : 'var(--red)') + '">' + money(g) + '</b></td><td>' + money(d) + '</td></tr>'; }).join('') + '</tbody></table>' : '')
    + '<h3>Davamiyyət</h3>' + (att.length ? '<p class="note">' + att.length + ' dərsdən ' + present + '-də iştirak edib · ' + absent.length + ' dəfə gəlməyib · ' + att.filter(x => x.st === 'gec').length + ' dəfə gecikib</p>' + (absent.length ? '<div class="list">' + absent.slice(0, 6).map(a => '<div class="item"><span class="grow">' + fmtD(a.date) + ' · ' + h(gname(a.gid)) + '</span><span class="pill no">Gəlməyib</span></div>').join('') + '</div>' : '<p class="pill ok" style="display:inline-block">Buraxılmış dərs yoxdur</p>') : empty('Hələ qeyd yoxdur'))
    + '<h3 style="margin-top:22px">Ev tapşırıqları</h3><div class="list">' + (upHw.length ? upHw.map(x => '<div class="item" style="display:block"><b>' + h(x.title) + '</b><small class="note">' + h(gname(x.gid)) + ' · son tarix ' + fmtD(x.due) + '</small>' + (x.text ? '<p style="margin:.3em 0 0;white-space:pre-wrap">' + h(x.text) + '</p>' : '') + '</div>').join('') : empty('Aktiv tapşırıq yoxdur')) + '</div>'
    + '</div></div>';
}
V.student = async () => { const s = U(STUDENT); if (!s) return empty('Şagird tapılmadı'); return '<button class="back sm" data-a="back">‹ Geri</button>' + await studentCard(s); };
V.kids = async () => {
  const ks = kids(); if (!ks.length) return '<h2>Övladım</h2>' + empty('Hesabınıza hələ övlad bağlanmayıb. Kursun idarəçisinə müraciət edin.');
  if (!ks.some(k => k.id === VS.kid)) VS.kid = ks[0].id;
  return (ks.length > 1 ? chips('kid', ks.map(k => [k.id, k.name]), VS.kid) : '') + await studentCard(U(VS.kid));
};
V.mine = async () => studentCard(ME);
function noteForm(sid) {
  openForm({
    title: 'Qeyd: ' + U(sid).name, intro: 'Bu qeydi şagird və valideyni görəcək.',
    fields: [{ k: 'kind', l: 'Növ', t: 'select', o: [['good', 'Tərif'], ['info', 'Məlumat'], ['warn', 'Diqqət']] }, { k: 'text', l: 'Mətn', t: 'area', req: 1 }],
    onSave: async o => { if (!o.text) return 'Mətn yazın.'; await DB.add('notes', { ...o, sid, date: today(), by: ME.id, byName: ME.name }); toast('Qeyd əlavə olundu'); }
  });
}

/* ---- Ayarlar ---- */
V.settings = async () => {
  const online = DB.mode === 'online';
  return '<h2>Ayarlar</h2><div class="grid2"><form class="box" id="setf" style="display:grid;gap:12px"><h3>Kurs</h3>'
    + '<label>Kursun adı<input name="name" value="' + h(SET.name) + '" required></label><label>Telefon<input name="phone" value="' + h(SET.phone || '') + '"></label><label>Ünvan<input name="address" value="' + h(SET.address || '') + '"></label>'
    + '<label>WhatsApp xatırlatma mətni<textarea name="wa" rows="4">' + h(SET.wa || '') + '</textarea></label><p class="note" style="margin:0">Yer tutucular: {ad} {ay} {qrup} {mebleg} {kurs}</p><button class="pri">Yadda saxla</button></form>'
    + '<div class="box"><h3>Rejim</h3>' + (online ? '<p><span class="pill ok">Onlayn</span> Məlumatlar Firebase bazasında saxlanılır, hər kəs öz cihazından daxil olur.</p>' : '<p><span class="mode">Sınaq rejimi</span> Məlumatlar yalnız bu cihazda saxlanılır. Real istifadə üçün <b>config.js</b> faylına Firebase ayarlarını əlavə edin (təlimat README faylındadır).</p><button class="del" data-a="demoReset">Nümunə məlumatları yenidən yüklə</button>')
    + '<h3 style="margin-top:20px">Ehtiyat nüsxə</h3><p class="note">Bütün məlumatları bir JSON faylı kimi yükləyin.</p><button data-a="backup">Ehtiyat nüsxəni yüklə</button>'
    + '<h3 style="margin-top:20px">Telefona quraşdırma</h3><p class="note">Saytı telefonda açın → brauzer menyusu (⋮ və ya «Paylaş») → <b>«Ana ekrana əlavə et»</b>. Proqram kimi ayrıca ikonla açılacaq.</p></div></div>';
};
AFTER.settings = () => {
  $('#setf').onsubmit = async e => { e.preventDefault(); const f = e.target; SET = { ...SET, name: f.name.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim(), wa: f.wa.value.trim() }; try { await DB.set('meta', 'settings', SET); brand(); toast('Yadda saxlanıldı'); } catch (er) { toast(errText(er)); } };
};

/* ---- Profil ---- */
function profileForm() {
  const f = openForm({
    title: ME.name, intro: RN[ME.role] + ' · istifadəçi adı: <b>' + h(ME.login) + '</b>' + (ME.phone ? ' · ' + h(ME.phone) : ''),
    fields: [{ k: 'old', l: 'Hazırkı şifrə', t: 'password' }, { k: 'n1', l: 'Yeni şifrə (ən azı 6 simvol)', t: 'password' }, { k: 'n2', l: 'Yeni şifrə təkrar', t: 'password' }],
    extra: '<button type="button" class="del" id="lo">Çıxış et</button>',
    onSave: async o => { if (!o.n1) return 'Yeni şifrəni yazın.'; if (o.n1 !== o.n2) return 'Yeni şifrələr eyni deyil.'; if (o.n1.length < 6) return 'Şifrə ən azı 6 simvol olmalıdır.'; await DB.changePass(o.old, o.n1); toast('Şifrə dəyişdirildi'); }
  });
  f.querySelector('#fs').textContent = 'Şifrəni dəyiş';
  f.querySelector('#lo').onclick = () => { $('#dlg').close(); logout(); };
}

/* ================= Hadisələr ================= */
const ACT = {
  chip: b => { const [a, k] = b.dataset.k.split('.'); if (k) VS[a][k] = b.dataset.v; else VS[a] = b.dataset.v; refresh(); },
  newUser: () => userForm(VS.people.role),
  editUser: b => userForm(null, U(b.dataset.id)),
  openStudent: b => { STUDENT = b.dataset.id; render(); scrollTo(0, 0); },
  back: () => { STUDENT = null; render(); },
  newGroup: () => groupForm(),
  editGroup: b => groupForm(G(b.dataset.id)),
  pay: async b => { if (TAB !== 'pay' || VS.pay.m !== b.dataset.m) PAYS = await DB.list('payments', [['month', '==', b.dataset.m]]); payForm(b.dataset.s, b.dataset.g, b.dataset.m); },
  payHist: b => payHist(b.dataset.s, b.dataset.g),
  goPayDebt: () => { VS.pay = { m: thisMonth(), f: 'debt', g: '', q: '' }; go('pay'); },
  mPrev: () => { VS.pay.m = addMonth(VS.pay.m, -1); refresh(); },
  mNext: () => { VS.pay.m = addMonth(VS.pay.m, 1); refresh(); },
  csvPay: () => csvDownload('odenisler-' + VS.pay.m + '.csv', [['Şagird', 'Qrup', 'Gözlənilən', 'Ödənilib', 'Qalıq', 'Telefon'], ...payRows().map(r => [r.s.name, r.g.name, r.d, r.got, r.left, contactPhone(r.s)])]),
  toAtt: b => { VS.att = { g: b.dataset.g, d: today() }; go('att'); },
  attSet: b => { const sid = b.closest('.seg').dataset.s; ATT[sid] = b.dataset.v; b.closest('.seg').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  attAll: () => { Object.keys(ATT).forEach(k => ATT[k] = 'var'); $$('#attlist .seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'var')); },
  saveAtt: async b => {
    b.disabled = true; const { g, d } = VS.att;
    try { await DB.batch(Object.entries(ATT).map(([sid, st]) => ['set', 'attendance', g + '_' + d + '_' + sid, { gid: g, date: d, sid, st }])); toast('Davamiyyət yadda saxlanıldı'); refresh(); }
    catch (e) { toast(errText(e)); b.disabled = false; }
  },
  dPrev: () => stepLesson(-1), dNext: () => stepLesson(1),
  newExam: () => examForm(),
  editExam: async b => examForm(await getExam(b.dataset.id)),
  results: b => resultsForm(b.dataset.id),
  rank: b => rankView(b.dataset.id),
  newHw: () => hwForm(),
  editHw: b => hwForm((window._hw || []).find(x => x.id === b.dataset.id)),
  newNews: () => newsForm(),
  delNews: async b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Əminsiniz?'; return; } await DB.del('news', b.dataset.id); toast('Silindi'); refresh(); },
  newNote: b => noteForm(b.dataset.id),
  delNote: async b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Əminsiniz?'; return; } await DB.del('notes', b.dataset.id); refresh(); },
  demoReset: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bütün dəyişikliklər silinəcək. Bir də basın'; return; } DB.reset(); location.hash = ''; location.reload(); },
  backup: async () => {
    const out = { exported: new Date().toISOString(), settings: SET };
    for (const c of ['users', 'groups', 'payments', 'exams', 'results', 'attendance', 'homework', 'notes', 'news']) out[c] = await DB.list(c);
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })); a.download = 'kurs-ehtiyat-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); toast('Ehtiyat nüsxə hazırlandı'); } catch (e) { toast('Yükləmə bu pəncərədə alınmadı'); }
  }
};
$('#main').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !ACT[b.dataset.a]) return; e.preventDefault(); Promise.resolve(ACT[b.dataset.a](b)).catch(er => toast(errText(er))); });
$('#main').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'pq') { VS.people.q = t.value; $('#plist').innerHTML = peopleList(); }
  if (t.id === 'payq') { VS.pay.q = t.value; $('#paylist').innerHTML = payList(); }
});
$('#main').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pg') { VS.people.g = t.value; $('#plist').innerHTML = peopleList(); }
  if (t.id === 'payg') { VS.pay.g = t.value; $('#paylist').innerHTML = payList(); }
  if (t.id === 'pm' && t.value) { VS.pay.m = t.value; refresh(); }
  if (t.id === 'ag') { VS.att.g = t.value; refresh(); }
  if (t.id === 'ad' && t.value) { VS.att.d = t.value; refresh(); }
  if (t.id === 'eg') { VS.ex.g = t.value; refresh(); }
  if (t.id === 'hg') { VS.hw.g = t.value; refresh(); }
});
$('#nav').addEventListener('click', e => { const a = e.target.closest('[data-tab]'); if (a) { e.preventDefault(); go(a.dataset.tab); } });
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (ME && t !== TAB && TABS[ME.role].some(x => x[0] === t)) go(t); });
$('#me').onclick = () => profileForm();

/* ================= Başlanğıc ================= */
async function boot() {
  try { DB = ONLINE ? await FireBackend() : LocalBackend(); }
  catch (e) { console.error(e); $('#boot').innerHTML = '<h2>Bazaya qoşulmaq olmadı</h2><p>İnternet bağlantısını və config.js faylındakı Firebase ayarlarını yoxlayın.</p>'; return; }
  try { const s = await DB.get('meta', 'settings'); if (s) SET = { ...SET, ...s }; } catch (e) { }
  brand();
  try { if (DB.mode === 'online' && !(await DB.isSetup())) { show('setup'); return; } } catch (e) { console.error(e); }
  try { const id = await DB.currentUid(); if (id) { await enter(id); return; } } catch (e) { console.error(e); }
  showLogin();
}
boot();
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|artifact/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
