/* ===== Firebase: تسجيل دخول (مدير / موظف) + ربط مزامنة التطبيق بـ Firestore ===== */
    (function () {
      const OWNER_UID = 'HajAYfVFi1c9GaRWkQAdcVEplom1'; /* ← اكتب هنا UID المدير الحقيقي (من Firebase Authentication). لو فاضي: أول حساب بدون سجل بيتسجل كمدير وحيد */
      const FBCFG = { apiKey: "AIzaSyDYxs4leIWWvdII9kgAKZN2wl0BNt1LlPg", authDomain: "development-invoices.firebaseapp.com", projectId: "development-invoices", storageBucket: "development-invoices.firebasestorage.app", messagingSenderId: "914673527810", appId: "1:914673527810:web:15065e92d76e2409aa0b1b" };
      const BASE = 'https://www.gstatic.com/firebasejs/10.12.2/';
      const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch (e) { return null } };
      const tmo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
      let M, user = null, role = null, owner = null, uname = '', started = false, sdkReady = false, PN = '', ON = [], pTimer = null;
      const isOwn = () => !!(user && owner === user.uid);
      const roleLbl = (r, own) => r === 'staff' ? 'موظف' : (own ? 'المدير' : 'أدمن');
      function upSt() {
        st.textContent = '👤 ' + (uname || (user && user.email) || '') + ' · ' + roleLbl(role, isOwn());
        const nb = document.querySelector('nav button[data-t="emp"]'); if (nb) { const on = role === 'admin' && ON.length > 0; nb.classList.toggle('hasOn', on); nb.title = on ? ON.length + ' متصل دلوقتي: ' + ON.join('، ') : '' }
      }
      const SESS_MIN = () => { try { const n = Math.round(+(db && db.set && db.set.sessMin)); return n >= 5 && n <= 720 ? n : 30 } catch (e) { return 30 } }, SESS_MS = () => SESS_MIN() * 60000, WARN_MS = 2 * 60 * 1000; window.sessMin = SESS_MIN;
      const loginAt = () => Number(LS('inv_login_at') || 0);
      const GRACE_MS = 5 * 60 * 1000;
      const graceOn = () => LS('inv_grace') === String(loginAt());
      const alive = () => { const t = loginAt(); return t > 0 && Date.now() - t < SESS_MS() + (graceOn() ? GRACE_MS : 0) };
      const q = id => document.getElementById(id);
      const ERR = { 'auth/invalid-credential': 'الإيميل أو كلمة السر غلط', 'auth/wrong-password': 'كلمة السر غلط', 'auth/user-not-found': 'الحساب مش موجود', 'auth/email-already-in-use': 'الإيميل ده مسجّل قبل كده', 'auth/weak-password': 'كلمة السر ضعيفة (6 حروف على الأقل)', 'auth/invalid-email': 'الإيميل غير صحيح', 'auth/network-request-failed': 'مفيش اتصال بالإنترنت', 'auth/too-many-requests': 'محاولات كتير، جرّب بعد شوية', 'auth/operation-not-allowed': 'فعّل Email/Password من Authentication في Firebase', 'permission-denied': 'مرفوض من Firestore — راجع الـ Rules' };
      const em = e => ERR[e && e.code] || ('خطأ: ' + ((e && e.message) || e));

      /* ---------- واجهة ---------- */
      const css = document.createElement('style');
      css.textContent = '@media print{#cloudst,#cloudmd,#cloudgate,#cloudwarn,#custwarn,#cloudnotes{display:none!important}}' +
        'body.inv-staff #bk,body.inv-staff #tbtn,body.inv-staff #alr,body.inv-staff nav button:not([data-t="inv"]):not([data-t="set"]):not(.spa){display:none!important}body.inv-adm.hp-pur nav button[data-t="pur"],body.inv-adm.hp-pur #pur{display:none!important}' +
        '#cloudgate input,#cloudmd input{font-size:16px}';
      document.head.appendChild(css);
      const BOX = 'background:var(--card,#fff);color:var(--tx,#111);border-radius:14px;padding:22px;width:min(92vw,350px);max-height:92vh;overflow:auto';
      const INP = 'width:100%;padding:10px;margin-bottom:8px;box-sizing:border-box;direction:ltr';
      const BTN = 'width:100%;padding:10px;margin-bottom:8px;cursor:pointer';
      const gate = document.createElement('div'); gate.id = 'cloudgate';
      gate.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0f172a;display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif;direction:rtl';
      gate.innerHTML = '<div style="' + BOX + '"><h2 style="margin:0 0 14px;font-size:20px">🔐 تسجيل الدخول</h2><input id="g_nm" type="text" placeholder="اسمك (إجباري للتسجيل الجديد)" autocomplete="name" style="' + INP + ';direction:rtl;display:none"><input id="g_em" type="email" placeholder="الإيميل" autocomplete="username" name="email" list="g_eml" style="' + INP + '"><input id="g_pw" type="password" placeholder="كلمة السر" autocomplete="current-password" style="' + INP + '"><datalist id="g_eml"></datalist><label style="display:flex;align-items:center;gap:6px;font-size:13px;margin:2px 0 8px;direction:rtl"><input type="checkbox" id="g_rm" checked> احفظ الإيميل على الجهاز</label><button id="g_li" style="' + BTN + '">دخول</button><button id="g_su" style="' + BTN + ';display:none">إنشاء حساب المدير (أول مرة)</button><button id="g_rt" style="' + BTN + ';display:none">إعادة المحاولة</button><p id="g_msg" style="color:#b91c1c;font-size:13px;margin:6px 0 0;min-height:16px"></p></div>';
      document.body.appendChild(gate);
      const gmsg = t => q('g_msg').textContent = t || '';
      const EML = () => { try { const a = JSON.parse(LS('inv_emails') || '[]'); return Array.isArray(a) ? a : [] } catch (e) { return [] } };
      (function () { const a = EML(); q('g_eml').innerHTML = a.map(x => '<option value="' + String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">').join(''); q('g_rm').checked = LS('inv_rm') !== '0'; if (a[0] && !q('g_em').value) q('g_em').value = a[0] })();
      if (location.hash === '#setup') { q('g_su').style.display = 'block'; q('g_nm').style.display = 'block' }

      const warn = document.createElement('div'); warn.id = 'cloudwarn';
      warn.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:90;background:#b45309;color:#fff;font:14px Cairo,sans-serif;padding:8px;text-align:center;direction:rtl;display:none';
      document.body.appendChild(warn);
      const st = document.createElement('div'); st.id = 'cloudst';
      st.style.cssText = 'position:fixed;bottom:6px;right:6px;z-index:60;font:12px Cairo,sans-serif;padding:5px 11px;border-radius:12px;background:rgba(0,0,0,.72);color:#fff;cursor:pointer;direction:rtl;max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      st.textContent = '👤 …'; document.body.appendChild(st);

      const md = document.createElement('div'); md.id = 'cloudmd';
      md.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;font-family:Cairo,sans-serif;direction:rtl';
      md.innerHTML = '<div style="' + BOX + '"><h3 style="margin:0 0 8px;font-size:18px">👤 الحساب</h3><p id="cm_who" style="margin:0 0 12px;font-size:14px"></p><div id="cm_adm" style="display:none;border-top:1px solid #ddd;padding-top:10px;margin-bottom:12px"><b style="font-size:14px">الموظفين والأدمن</b><div id="cm_list" style="margin:8px 0;font-size:13px"></div><input id="cm_sn" type="text" placeholder="اسم الموظف (إجباري)" style="' + INP + ';direction:rtl"><select id="cm_sr" style="' + INP + ';direction:rtl"><option value="staff">موظف</option><option value="admin">أدمن</option></select><input id="cm_se" type="email" placeholder="إيميل الموظف" style="' + INP + '"><input id="cm_sp" type="text" placeholder="كلمة سر للموظف (6 حروف على الأقل)" style="' + INP + '"><label>الهاتف<input id="cm_st" type="tel"></label><label>تاريخ التعيين<input id="cm_sh" type="date"></label><label>الراتب الشهري<input id="cm_ss" type="number" min="0"></label><button id="cm_sa" style="' + BTN + '">➕ إضافة حساب</button></div><button id="cm_so" style="' + BTN + '">تسجيل الخروج</button><p id="cm_msg" style="color:#b91c1c;font-size:13px;margin:4px 0;min-height:16px"></p><button id="cm_x" style="width:100%;padding:7px;background:none;border:none;color:#555;cursor:pointer">إغلاق</button></div>';
      document.body.appendChild(md);
      const mmsg = (t, ok) => { const m = q('cm_msg'); m.textContent = t || ''; m.style.color = ok ? '#15803d' : '#b91c1c' };
      st.onclick = () => { if (!role) return; q('cm_who').textContent = (uname || '') + ' — ' + (user ? user.email : '') + ' — ' + roleLbl(role, isOwn()); q('cm_adm').style.display = (role === 'admin' && M && user) ? 'block' : 'none'; const sr = q('cm_sr'); sr.value = 'staff'; sr.disabled = !isOwn(); mmsg(''); md.style.display = 'flex'; if (role === 'admin' && M && user) loadStaff() };
      q('cm_x').onclick = () => md.style.display = 'none';

      /* ---------- Firebase ---------- */
      async function init() {
        if (sdkReady) return;
        const step = (n, p) => tmo(p, 25000).catch(e => { throw new Error(n + ': ' + (e && e.message || e)) });
        const a = await step('app', import(BASE + 'firebase-app.js'));
        const au = await step('auth', import(BASE + 'firebase-auth.js'));
        const fs = await step('firestore', import(BASE + 'firebase-firestore.js'));
        M = { ...au, ...fs, A: a }; M.app = a.initializeApp(FBCFG);
        M.auth = au.initializeAuth(M.app, { persistence: [au.indexedDBLocalPersistence, au.browserLocalPersistence, au.browserSessionPersistence] });
        try { M.fs = fs.initializeFirestore(M.app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }) } catch (e) { M.fs = fs.getFirestore(M.app) }
        sdkReady = true;
      }

      /* محوّل: يخلّي نظام المزامنة الجاهز في التطبيق يشتغل على Firestore */
      function adapter(own) {
        const P = (...a) => [M.fs, 'shops', own, ...a];
        const dref = p => M.doc(...P(...p.split('/')));
        const snap = s => ({ exists: s.exists(), data: () => s.data(), id: s.id });
        const fail = e => { console.error(e); try { syStatus('⚠ ' + em(e)) } catch (x) { } };
        return {
          commitSale: (need, logs, base, mk) => tmo(M.runTransaction(M.fs, async tx => {
            const ids = Object.keys(need), cref = dref('inv/seq'), ms = [...new Set(logs.map(l => l.m))];
            const cs = await tx.get(cref);
            const prs = await Promise.all(ids.map(id => tx.get(dref('inv_products/' + id))));
            const lss = await Promise.all(ms.map(m => tx.get(dref('inv_log/' + m))));
            const n = Math.max(cs.exists() ? (+cs.data().n || 0) : 0, base), outP = {}, outL = {};
            for (let i = 0; i < ids.length; i++) {
              const sn = prs[i]; if (!sn.exists()) continue;
              const p = JSON.parse(sn.data().j), q = +p.qty || 0;
              if (q < need[ids[i]]) return { err: 'qty', pid: ids[i], avail: q, prod: sn.data().j };
              p.qty = q - need[ids[i]]; outP[ids[i]] = JSON.stringify(p);
            }
            for (const id in outP) tx.set(dref('inv_products/' + id), { j: outP[id] });
            const sj = JSON.stringify(mk(n));
            tx.set(dref('inv_sales/' + n), { j: sj }); tx.set(cref, { n: n + 1 });
            ms.forEach((m, i) => { const arr = lss[i].exists() ? JSON.parse(lss[i].data().j) : []; logs.filter(l => l.m === m).forEach(l => arr.push(l.e)); outL[m] = JSON.stringify(arr); tx.set(dref('inv_log/' + m), { j: outL[m] }) });
            return { no: n, prods: outP, sale: sj, logs: outL };
          }), 15000),
          doc: p => ({
            get: async () => snap(await M.getDoc(dref(p))),
            set: o => { const w = M.setDoc(dref(p), o); w.catch(fail); return Promise.race([w, new Promise(r => setTimeout(r, 3000))]) },
            delete: () => { const w = M.deleteDoc(dref(p)); w.catch(fail); return Promise.race([w, new Promise(r => setTimeout(r, 3000))]) },
            onSnapshot: (cb, er) => M.onSnapshot(dref(p), s => cb(snap(s)), er)
          }),
          collection: n => ({
            get: async () => { const s = await M.getDocs(M.collection(...P(n))); return { docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })) } },
            onSnapshot: (cb, er) => M.onSnapshot(M.collection(...P(n)), s => cb({ docChanges: () => s.docChanges().map(c => ({ type: c.type, doc: { id: c.doc.id, data: () => c.doc.data() } })) }), er)
          })
        };
      }

      /* يوم الراحة: حساب الموظف/الأدمن بيتقفل في يوم راحته إلا لو المدير سمح له النهارده (offOk = تاريخ اليوم) */
      function offBlocked(d) { try { return !!d && d.off != null && d.off !== '' && +d.off === new Date().getDay() && d.offOk !== ymd(new Date()) } catch (e) { return false } }
      window.__offBlocked = offBlocked;
      async function resolveRole() {
        const s = await tmo(M.getDoc(M.doc(M.fs, 'staffIndex', user.uid)), 15000);
        const d = s.exists() ? s.data() : null;
        if (d && d.disabled) return { disabled: true };
        if (d && d.penalty) return { penalty: true, note: d.pnote || '', by: d.pby || '' };
        if (d && offBlocked(d)) return { dayoff: true };
        if (!d) {
          let okOwner = false;
          if (OWNER_UID) okOwner = user.uid === OWNER_UID;
          else {
            try {
              const rg = M.doc(M.fs, 'config', 'owner'), rs = await tmo(M.getDoc(rg), 10000);
              if (rs.exists()) okOwner = rs.data().uid === user.uid;
              else { await tmo(M.setDoc(rg, { uid: user.uid, email: user.email || '', at: Date.now() }), 10000); okOwner = true }
            } catch (e) { okOwner = false }
            if (!okOwner) { try { const hs = await tmo(M.getDoc(M.doc(M.fs, 'shops', user.uid, 'inv', 'core')), 10000); okOwner = hs.exists() } catch (e) { const c = cached(); okOwner = !!(c && c.uid === user.uid && c.owner === user.uid) } }
          }
          if (!okOwner) return { noaccount: true };
        }
        const r = d ? { role: d.role === 'admin' ? 'admin' : 'staff', owner: d.owner } : { role: 'admin', owner: user.uid };
        r.name = (d && d.name) || user.displayName || ''; r.promo = (d && +d.promo) || 0;
        r.email = user.email; r.uid = user.uid; LS('inv_role', JSON.stringify(r)); return r;
      }
      function askName() {
        return new Promise(res => {
          const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(15,23,42,.92);display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif;direction:rtl';
          o.innerHTML = '<div style="' + BOX + '"><h3 style="margin:0 0 10px">👤 اكتب اسمك</h3><p style="font-size:13px;margin:0 0 10px">الاسم ده هيظهر للمدير وعلى الفواتير اللي بتعملها.</p><input id="nm_i" type="text" placeholder="الاسم" style="' + INP + ';direction:rtl"><button id="nm_b" style="' + BTN + '">حفظ</button><p id="nm_m" style="color:#b91c1c;font-size:13px;margin:4px 0"></p></div>';
          document.body.appendChild(o); const i = o.querySelector('#nm_i'); i.focus();
          const go = () => { const v = i.value.trim(); if (v.length < 2) { o.querySelector('#nm_m').textContent = 'اكتب اسمك (حرفين على الأقل)'; return } o.remove(); res(v) };
          o.querySelector('#nm_b').onclick = go; i.addEventListener('keydown', e => { if (e.key === 'Enter') go() });
        })
      }
      const cached = () => { try { const r = JSON.parse(LS('inv_role')); return r && r.role ? r : null } catch (e) { return null } };

      function promoCheck(r) {
        if (!r || r.role !== 'admin') return;
        const k = 'inv_promo_' + (r.uid || ''), seen = +LS(k) || 0, live = LS('inv_promo_live');
        if (live || (r.promo && r.promo > seen && Date.now() - r.promo < 3 * 864e5)) {
          LS(k, String(Math.max(+r.promo || 0, Date.now())));
          LS('inv_promo_live', null);
          setTimeout(() => { try { db.promoSeen = db.promoSeen || {}; const u = r.uid || ''; if (db.promoSeen[u] && !live) return; db.promoSeen[u] = Date.now(); save(); window.celebrate && window.celebrate(r.name) } catch (e) { } }, 4000);
        }
      }
      async function startApp(r) {
        role = r.role; owner = r.owner; uname = r.name || ''; window.INV_USER = uname; window.INV_UID = r.uid || (user && user.uid) || '';
        document.body.classList.toggle('inv-staff', role === 'staff'); document.body.classList.toggle('inv-adm', role === 'admin' && !isOwn()); try { promoCheck(r) } catch (e) { }
        upSt();
        window.empAccounts = () => { const on = role === 'admin' && M && user; q('cm_adm').style.display = on ? 'block' : 'none'; q('cm_sr').disabled = !isOwn(); if (on) loadStaff() };
        try { window.greet && window.greet((user && user.uid) || r.uid, uname, user && user.metadata && user.metadata.creationTime) } catch (e) { }
        if (role === 'staff') { try { $('nav button[data-t="inv"]').click() } catch (e) { } } else { let t = ''; try { t = localStorage.getItem('inv_tab') } catch (e) { } if (t) setTimeout(() => { const b = document.querySelector('nav button[data-t="' + t + '"]'); if (b && getComputedStyle(b).display !== 'none') b.click() }, 600) }
        gate.style.display = 'none';
        if (!M || !user || started) return;
        try {
          const ad = adapter(owner);
          if (role === 'staff') {
            const c = await tmo(ad.doc('inv/core').get(), 10000);
            if (!c.exists) { showGate('لسه مفيش بيانات على السحابة — المدير لازم يسجّل دخول ويزامن الأول'); return }
          }
          started = true; startBeat(); try { window.attStart && window.attStart() } catch (e) { }
          window.claude = { use: async () => ad };
          SY = null; SYsent = {};
          await syInit();
        } catch (e) { console.error(e); try { syStatus('⚠ ' + em(e)) } catch (x) { } }
      }
      function showGate(m) { gate.style.display = 'flex'; let t = m || ''; const mm = LS('inv_msg'); if (!t && mm) t = mm; if (!t && LS('inv_expired')) { t = 'انتهت الجلسة (' + SESS_MIN() + ' دقيقة) — سجّل دخول من جديد' } LS('inv_expired', null); LS('inv_msg', null); gmsg(t); q('g_rt').style.display = 'none' }

      async function onUser(u) {
        user = u;
        if (!u) { showGate(); return }
        if (!alive()) { try { await M.signOut(M.auth) } catch (e) { } LS('inv_role', null); LS('inv_login_at', null); user = null; showGate('انتهت الجلسة (' + SESS_MIN() + ' دقيقة) — سجّل دخول من جديد'); return }
        let r;
        try { r = await resolveRole() }
        catch (e) { const c = cached(); if (c && c.uid === u.uid) r = c; else { showGate(em(e)); return } }
        if (r.noaccount) { try { await M.signOut(M.auth) } catch (e) { } LS('inv_role', null); LS('inv_login_at', null); user = null; showGate('⛔ الحساب ده مش مسجّل في النظام — اطلب من المدير يضيفك كموظف/أدمن'); return }
        if (r.penalty) { try { await M.signOut(M.auth) } catch (e) { } LS('inv_role', null); LS('inv_login_at', null); user = null; showGate('⛔ حسابك موقوف (عقاب) لحد ما المدير يديك سماحية' + (r.by ? ' — اللي عاقبك: ' + r.by : '') + (r.note ? ' — السبب: ' + r.note : '')); return }
        if (r.dayoff) { try { await M.signOut(M.auth) } catch (e) { } LS('inv_role', null); LS('inv_login_at', null); user = null; showGate('🛌 النهارده يوم راحتك — الحساب مقفول. لو محتاج تشتغل النهارده اطلب من المدير يسمحلك بالدخول'); return }
        if (r.disabled) { try { await M.signOut(M.auth) } catch (e) { } LS('inv_role', null); LS('inv_login_at', null); user = null; showGate('الحساب ده اتوقف من المدير'); return }
        if (r.owner && r.owner !== u.uid) {
          try {
            const ps = await tmo(M.getDoc(M.doc(M.fs, 'shops', r.owner, 'presence', u.uid)), 8000);
            if (ps.exists() && otherDev(ps.data())) {
              const msg = 'الحساب ده مفتوح على جهاز تاني دلوقتي. اقفله من هناك الأول (أو استنى دقيقتين ونص) وبعدين جرّب تاني';
              user = null; showGate(msg); return;
            }
          } catch (e) { }
        }
        if (!r.name) {
          if (PN) r.name = PN; else r.name = await askName();
          try { await M.updateProfile(user, { displayName: r.name }) } catch (e) { }
          LS('inv_role', JSON.stringify(r));
        }
        PN = '';
        startApp(r);
      }

      /* ---------- حضور + تنبيه نفس العميل على كل الأجهزة ---------- */
      const pref = () => M.doc(M.fs, 'shops', owner, 'presence', user.uid);
      const DEV = (() => { const mk = () => Math.random().toString(36).slice(2) + Date.now().toString(36); try { let d = sessionStorage.getItem('inv_dev'); if (!d) { d = mk(); sessionStorage.setItem('inv_dev', d) } return d } catch (e) { return mk() } })();
      let KICKED = false, REQ = null, rqc = null, BYP = false; const PBEAT = 30000, PSTALE = 70000;
      /* ساعات الموظف: وقت دخول الجلسة + إجمالي ساعات النهاردة */
      let SINCE = 0, lastHb = 0, SL = null;
      function mkSince() { try { let s = +sessionStorage.getItem('inv_since'); if (!s) { s = Date.now(); sessionStorage.setItem('inv_since', String(s)) } SINCE = s } catch (e) { SINCE = SINCE || Date.now() } lastHb = Date.now() }
      function restLeft() { if (!user) return 0; return Math.max(0, ...(db.rest || []).filter(r => r.u === user.uid).map(r => (r.end || r.t + r.m * 60000) - Date.now())) }
      function hrsTick() {
        if (!user) return 0; const now = Date.now(), d = ymd(new Date()), kd = 'inv_hd_' + user.uid, km = 'inv_hm_' + user.uid;
        let ms = +LS(km) || 0; if (LS(kd) !== d) { ms = 0; LS(kd, d) }
        if (lastHb && !restLeft()) { const dt = now - lastHb; if (dt > 0) ms += Math.min(dt, PBEAT * 2) }
        lastHb = now; LS(km, String(Math.round(ms))); return ms
      }
      const hinfo = () => ({ since: SINCE || Date.now(), hms: hrsTick(), hd: ymd(new Date()) });
      const otherDev = p => !!p && !!p.dev && p.dev !== DEV && !p.off && Date.now() - (p.at || 0) < 150000;
      function kickOut() { if (KICKED) return; KICKED = true; LS('inv_msg', 'تم فتح الحساب ده من جهاز آخر، فاتسجّل خروجك من هنا'); endSession(false) }
      let P = {}, pUnsub = null, lastDraft = '', tickOn = false, alDis = '', alKey = '';
      const vv = id => { const e = document.getElementById(id); return e ? e.value : '' };
      const nk = x => String(x || '').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
      const pk = x => String(x || '').replace(/\D/g, '').slice(-10);
      const same = (a, p, b, c) => (a.length >= 3 && a === b) || (p.length >= 8 && p === c);
      const wb = document.createElement('div'); wb.id = 'custwarn';
      wb.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:95;background:#b91c1c;color:#fff;font:15px/1.7 Cairo,sans-serif;padding:10px 42px 10px 12px;text-align:center;direction:rtl;display:none';
      const wt = document.createElement('span'), wx = document.createElement('button');
      wx.textContent = '✕'; wx.style.cssText = 'position:absolute;right:8px;top:8px;cursor:pointer;background:transparent;color:#fff;border:0;font-size:18px';
      wb.append(wt, wx); document.body.appendChild(wb);
      wx.onclick = () => { alDis = alKey; wb.style.display = 'none' };
      /* ===== أحداث بتوصل للكل (دخول / خروج / Serial) — جوه مستند الحضور نفسه ===== */
      const evKey = () => 'inv_ev_' + (user ? user.uid : '');
      const myEv = () => { try { return JSON.parse(LS(evKey()) || '[]') } catch (e) { return [] } };
      let EVS = []; try { EVS = JSON.parse(sessionStorage.getItem('inv_evseen') || '[]') } catch (e) { }
      function addEv(k, o) { const ev = { id: Date.now() + '_' + Math.random().toString(36).slice(2, 6), t: Date.now(), k, n: uname || (user && user.email) || '', r: roleLbl(role, isOwn()), ...o }; LS(evKey(), JSON.stringify(myEv().concat(ev).slice(-8))); return ev }
      function banner(ev) {
        let b = document.getElementById('bcast');
        if (!b) { b = document.createElement('div'); b.id = 'bcast'; b.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:150;width:min(94vw,460px);display:flex;flex-direction:column;gap:6px;direction:rtl;font-family:Cairo,sans-serif'; document.body.appendChild(b) }
        const sn = ev.k === 'sn', at = new Date(ev.t).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        const txt = sn ? '⛔ محاولة بيع Serial غير مسجّل: ' + ev.sn + (ev.pn ? ' — ' + ev.pn : '') + ' — بواسطة ' + ev.n + ' — ' + at
          : (ev.k === 'in' ? '🟢 ' + ev.n + ' (' + ev.r + ') دخل' : '🚪 ' + ev.n + ' (' + ev.r + ') ' + (ev.why || 'سجّل خروج')) + ' — ' + at;
        const n = document.createElement('div'); n.style.cssText = 'background:' + (sn ? '#b91c1c' : ev.k === 'in' ? '#15803d' : '#334155') + ';color:#fff;border-radius:12px;padding:10px 14px;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.45);display:flex;gap:8px;align-items:center';
        const s = document.createElement('span'); s.style.flex = '1'; s.textContent = txt; const x = document.createElement('button'); x.type = 'button'; x.textContent = sn ? 'تم' : '✕'; x.style.cssText = 'border:0;border-radius:8px;padding:3px 12px;cursor:pointer'; x.onclick = () => n.remove();
        n.append(s, x); b.appendChild(n); if (!sn) setTimeout(() => n.remove(), 10000);
        try { notify(txt) } catch (e) { }
      }
      function seeEv(ev) { if (!ev || EVS.includes(ev.id)) return; EVS = EVS.concat(ev.id).slice(-300); try { sessionStorage.setItem('inv_evseen', JSON.stringify(EVS)) } catch (e) { } if (Math.abs(Date.now() - ev.t) < 600000) banner(ev) }
      window.bcast = (k, o) => { if (!M || !user || !owner || !role) return false; seeEv(addEv(k, o)); beat(); return true };
      const RX = {}, alive2 = (id, x, now) => now - (RX[id] || 0) < 150000 || Math.abs(now - (x.at || 0)) < 150000;
      async function beat() {
        if (!M || !user || !owner || !role) return;
        if (KICKED) return;
        if (!isOwn() && otherDev(P[user.uid])) { kickOut(); return } if (isOwn() && otherDev(P[user.uid])) dupAlert(P[user.uid]);
        const l = window.INV_LAST, o = { name: uname, email: user.email, role, dev: DEV, at: Date.now(), cust: vv('cust').trim(), phone: vv('phone').trim(), req: REQ ? { id: REQ.id, kind: REQ.kind, label: REQ.label, to: REQ.to } : null, ...hinfo(), sl: SL, acts: ACTS.slice(-6), ev: myEv() };
        if (l && Date.now() - l.t < 180000) o.last = l;
        try { await tmo(M.setDoc(pref(), o), 8000) } catch (e) { }
      }
      window.invBeat = beat;
      let dupOn = false; let ACTS = []; const SEEN = {};
      window.pushAct = txt => { if (!role || role === 'staff') return; if (/^(🟢 دخل|🚪|⏳ انتهت|⛔ محاولة بيع)/.test(String(txt))) return; ACTS.push({ t: Date.now(), txt: String(txt).slice(0, 160) }); ACTS = ACTS.slice(-6); try { beat() } catch (e) { } };
      function dupAlert(x) {
        if (dupOn || KICKED) return; dupOn = true;
        const msg = '⚠️ حساب المدير مفتوح على جهازين في نفس الوقت. لازم تقفل الجهاز التاني فورًا.';
        const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif;direction:rtl';
        o.innerHTML = '<div style="' + BOX + '"><h3 style="margin:0 0 10px;color:#b91c1c">⚠️ حسابك مفتوح على جهاز تاني</h3><p style="font-size:14px;line-height:1.8">' + msg + '</p><button class="d_k" style="' + BTN + ';background:#b91c1c;color:#fff">🔒 اقفل الجهاز التاني من هنا (سماحية)</button><a class="d_w" target="_blank" rel="noopener" style="display:block;text-align:center;' + BTN + ';text-decoration:none;color:var(--tx,#111);border:1px solid #888;border-radius:4px;box-sizing:border-box">📲 ابعت تنبيه واتساب للمدير (01158741215)</a><a class="d_s" style="display:block;text-align:center;' + BTN + ';text-decoration:none;color:var(--tx,#111);border:1px solid #888;border-radius:4px;box-sizing:border-box">✉️ ابعت SMS</a><button class="d_c" style="' + BTN + '">تجاهل</button></div>';
        document.body.appendChild(o);
        const t = encodeURIComponent(msg + ' (' + new Date().toLocaleTimeString('ar-EG') + ')');
        o.querySelector('.d_w').href = 'https://wa.me/201158741215?text=' + t; o.querySelector('.d_s').href = 'sms:01158741215?body=' + t;
        o.querySelector('.d_c').onclick = () => { o.remove(); setTimeout(() => dupOn = false, 60000) };
        o.querySelector('.d_k').onclick = async () => { try { await tmo(M.setDoc(pref(), { kill: x.dev, killAt: Date.now() }, { merge: true }), 8000); o.remove(); notify('✓ اتبعت أمر قفل الجهاز التاني'); setTimeout(() => dupOn = false, 20000) } catch (e) { notify('⚠ ' + em(e)) } };
        try { window.playSound && window.playSound('alert') } catch (e) { }
        try { AL('⚠ حساب المدير اتفتح من جهازين') } catch (e) { }
      }
      window.empData = async () => {
        if (!M || !user || role !== 'admin' || !owner) return null;
        if (!stfOk) { try { const ss = await tmo(M.getDocs(M.collection(M.fs, 'shops', owner, 'staff')), 10000); STF = []; ss.forEach(d => { const x = d.data(); STF.push({ id: d.id, name: x.name || '', email: x.email || '', role: x.role === 'admin' ? 'admin' : 'staff', prev: Array.isArray(x.prev) ? x.prev : [], penalty: !!x.penalty, pnote: x.pnote || '', off: x.off, offOk: x.offOk || '', at: x.at || '' }) }) } catch (e) { } }
        const o = P[owner] || {}, own = owner === user.uid;
        const staff = STF.map(a => ({ ...a, name: a.name || (P[a.id] && P[a.id].name) || '' }));
        return {
          accounts: [{ id: owner, name: own ? uname : (o.name || ''), email: own ? user.email : (o.email || ''), role: 'owner' }, ...staff], P, me: user.uid,
          canManage: a => a.id !== user.uid && a.role !== 'owner' && (own || a.role === 'staff')
        };
      };
      function editDlg(a) {
        const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif;direction:rtl;overflow:auto;padding:10px;box-sizing:border-box';
        const rolesOk = isOwn();
        o.innerHTML = '<div style="' + BOX + '"><h3 style="margin:0 0 10px">✏️ تعديل حساب</h3>'
          + '<label style="font-size:12px;color:#555">الاسم</label><input class="e_n" type="text" placeholder="الاسم" style="' + INP + ';direction:rtl">'
          + '<label style="font-size:12px;color:#555">الإيميل</label><input class="e_e" type="email" placeholder="الإيميل" style="' + INP + ';direction:ltr;text-align:right">'
          + '<label style="font-size:12px;color:#555">كلمة السر الجديدة</label><input class="e_p" type="text" autocomplete="off" placeholder="اتركها فاضية لو مش هتغير الإيميل" style="' + INP + ';direction:ltr;text-align:right">'
          + '<label style="font-size:12px;color:#555">الدور</label><select class="e_r" style="' + INP + ';direction:rtl"><option value="staff">موظف</option><option value="admin">أدمن</option></select>'
          + '<p style="font-size:12px;color:#555;line-height:1.7;margin:4px 0">لو غيّرت <b>الإيميل</b> لازم تكتب <b>كلمة سر</b> جديدة له (6 حروف+)، وبيتعمل له حساب جديد وبتفضل فواتيره القديمة محسوبة عليه. لتغيير كلمة السر <b>بنفس الإيميل</b> استخدم رابط التغيير.</p>'
          + '<button class="e_s" style="' + BTN + '">حفظ</button><button class="e_l" style="' + BTN + '">📧 إرسال رابط تغيير كلمة السر</button><button class="e_c" style="' + BTN + '">إلغاء</button><p class="e_m" style="color:#b91c1c;font-size:13px;margin:4px 0"></p></div>';
        document.body.appendChild(o);
        const n = o.querySelector('.e_n'), e = o.querySelector('.e_e'), pw = o.querySelector('.e_p'), r = o.querySelector('.e_r'), m = o.querySelector('.e_m'), sv = o.querySelector('.e_s');
        n.value = a.name || ''; e.value = a.email || ''; r.value = a.role; r.disabled = !rolesOk; n.focus();
        o.querySelector('.e_c').onclick = () => o.remove();
        o.querySelector('.e_l').onclick = async () => {
          if (!confirm('إرسال رابط تغيير كلمة السر على ' + a.email + '؟ (لازم يكون إيميل حقيقي)')) return;
          try { await M.sendPasswordResetEmail(M.auth, a.email); m.style.color = '#15803d'; m.textContent = '✓ اتبعت الرابط على ' + a.email } catch (x) { m.style.color = '#b91c1c'; m.textContent = em(x) }
        };
        sv.onclick = async () => {
          m.style.color = '#b91c1c';
          const nm = n.value.trim(), rl = rolesOk ? r.value : a.role, ne = e.value.trim(), np = pw.value;
          const chg = !!ne && ne.toLowerCase() !== (a.email || '').toLowerCase();
          if (nm.length < 2) { m.textContent = 'اكتب الاسم (حرفين على الأقل)'; return }
          if (!chg && np) { m.textContent = 'مينفعش تغيير كلمة السر بنفس الإيميل من هنا — استخدم زر "إرسال رابط" تحت'; return }
          if (chg && np.length < 6) { m.textContent = 'اكتب كلمة سر جديدة 6 حروف على الأقل للإيميل الجديد'; return }
          if (chg && !confirm('تغيير الإيميل هيعمل حساب جديد لـ ' + nm + ' بالإيميل ' + ne + ' وكلمة السر اللي كتبتها، والحساب القديم هيتوقف. متأكد؟')) return;
          sv.disabled = true; m.textContent = '';
          try {
            if (chg) { await moveStaff(a, nm, rl, ne, np) }
            else {
              const b = M.writeBatch(M.fs);
              b.update(M.doc(M.fs, 'staffIndex', a.id), { name: nm, role: rl }); b.update(M.doc(M.fs, 'shops', owner, 'staff', a.id), { name: nm, role: rl });
              await tmo(b.commit(), 20000);
            }
            if (!chg && rl === 'admin' && a.role !== 'admin') { try { await M.updateDoc(M.doc(M.fs, 'staffIndex', a.id), { promo: Date.now() }) } catch (e) { } } o.remove(); notify('✓ تم تعديل ' + nm);
          } catch (x) { sv.disabled = false; m.textContent = em(x) }
        };
      }
      async function setPenalty(a, on, note) {
        try {
          const b = M.writeBatch(M.fs), f = { penalty: on, pnote: note || '', pby: on ? (uname || '') : '', pat: on ? Date.now() : 0 };
          b.update(M.doc(M.fs, 'staffIndex', a.id), f); b.update(M.doc(M.fs, 'shops', owner, 'staff', a.id), f);
          await tmo(b.commit(), 20000);
          notify(on ? '⛔ تم إيقاف ' + (a.name || a.email) + ' (عقاب) بواسطة ' + (uname || 'المدير') : '✅ تم إعطاء سماحية لـ ' + (a.name || a.email));
        } catch (e) { notify('⚠ ' + em(e)) }
      }
      /* يوم الراحة الأسبوعي (off) + سماح المدير بالدخول النهارده (offOk) — بيتكتبوا على سجل الحساب علشان يتفحصوا وقت تسجيل الدخول */
      async function dayOffWrite(id, f) {
        if (!M || !owner || !id || id === owner) return false;
        try {
          const b = M.writeBatch(M.fs);
          b.update(M.doc(M.fs, 'staffIndex', id), f); b.update(M.doc(M.fs, 'shops', owner, 'staff', id), f);
          await tmo(b.commit(), 20000); return true
        } catch (e) { notify('⚠ ' + em(e)); return false }
      }
      window.dayOffFS = {
        set: (id, off) => dayOffWrite(id, { off: (off === '' || off == null) ? '' : +off, offOk: '' }),
        allow: async (id, on) => { const ok = await dayOffWrite(id, { offOk: on ? ymd(new Date()) : '' }); if (ok) notify(on ? '✅ تم السماح بالدخول النهارده رغم يوم الراحة' : '⛔ تم سحب السماح — الحساب هيتقفل في يوم الراحة'); return ok },
        okMap: () => { const m = {}; (STF || []).forEach(x => { m[x.id] = x.offOk || '' }); return m }
      };
      /* لو الموظف شغال والنهارده بقى يوم راحته (عدّى منتصف الليل) الحساب بيتقفل */
      setInterval(() => { try { const o = window.__selfOff; if (o && user && role && !isOwn() && offBlocked(o)) { LS('inv_msg', '🛌 النهارده يوم راحتك — الحساب اتقفل. اطلب من المدير يسمحلك بالدخول لو محتاج تشتغل'); endSession(false) } } catch (e) { } }, 30000);
      /* حذف نهائي: بيتشال من الصفحة والقوائم، والعلامة اللي بتمنعه من الدخول بتفضل */
      async function purgeStaff(id, label) {
        const a0 = STF.find(x => x.id === id) || dLoad().find(x => x.id === id) || {};
        if (!confirm('حذف ' + label + ' نهائيًا؟ هيتمسح من قاعدة البيانات (سجل الدخول والموظفين) ومش هتقدر ترجّعه، وحساب الدخول بتاعه هيتقفل. الفواتير القديمة بتاعته هتفضل في الحسابات والتقارير.')) return;
        if (!confirm('تأكيد أخير: حذف ' + label + ' نهائيًا؟')) return;
        try {
          const b = M.writeBatch(M.fs);
          b.delete(M.doc(M.fs, 'staffIndex', id));
          b.delete(M.doc(M.fs, 'shops', owner, 'staff', id)); b.delete(M.doc(M.fs, 'shops', owner, 'presence', id));
          await tmo(b.commit(), 20000);
          dSave(dLoad().filter(y => y.id !== id));
          if (window.hideEmp) window.hideEmp([id, ...(a0.prev || []), a0.name ? 'n:' + a0.name : null]);
          if (delShown) drawDeleted();
          notify('✓ تم حذف ' + label + ' نهائيًا'); try { AL('💀 حذف نهائي للموظف ' + label) } catch (z) { }
        } catch (e) { notify('⚠ ' + em(e)) }
      }
      async function moveStaff(a, nm, rl, ne, np) {
        const sa = M.A.initializeApp(FBCFG, 'sec' + Date.now());
        try {
          const sau = M.initializeAuth(sa, { persistence: M.inMemoryPersistence });
          const c = await M.createUserWithEmailAndPassword(sau, ne, np);
          try { await M.updateProfile(c.user, { displayName: nm }) } catch (x) { }
          const sid = c.user.uid; await M.signOut(sau);
          const prev = [...(a.prev || []), a.id];
          const b = M.writeBatch(M.fs);
          const pn = a.penalty ? { penalty: true, pnote: a.pnote || '' } : {};
          b.set(M.doc(M.fs, 'staffIndex', sid), { owner, email: ne, name: nm, role: rl, ...pn, ...(rl === 'admin' && a.role !== 'admin' ? { promo: Date.now() } : {}) });
          b.set(M.doc(M.fs, 'shops', owner, 'staff', sid), { email: ne, name: nm, role: rl, prev, at: new Date().toISOString(), ...pn });
          b.set(M.doc(M.fs, 'staffIndex', a.id), { owner, email: a.email || '', name: a.name || '', role: 'staff', disabled: true, moved: true });
          b.delete(M.doc(M.fs, 'shops', owner, 'staff', a.id)); b.delete(M.doc(M.fs, 'shops', owner, 'presence', a.id));
          await tmo(b.commit(), 20000);
        } finally { try { M.A.deleteApp(sa) } catch (x) { } }
      }
      window.empAct = async (act, id) => {
        const a = STF.find(x => x.id === id); if (!a) return;
        if (act === 'edit') return editDlg(a);
        if (act === 'del') return delStaff(a.id, a.name || a.email, true);
        if (act === 'purge') return purgeStaff(a.id, a.name || a.email);
        if (act === 'pen') { const note = prompt('سبب العقاب (بيظهر للموظف) — إجباري:', ''); if (note === null) return; if (!note.trim()) { notify('⚠ لازم تكتب سبب العقاب'); return } if (!confirm('إيقاف حساب ' + (a.name || a.email) + ' لحد ما تدّيله سماحية؟ لو فاتح دلوقتي هيتفصل فورًا.')) return; return setPenalty(a, true, (note || '').trim()) }
        if (act === 'forgive') { if (!confirm('سماحية لـ ' + (a.name || a.email) + '؟ هيقدر يدخل بحسابه تاني.')) return; return setPenalty(a, false, '') }
        if (act === 'pw') {
          if (!confirm('إرسال رابط تغيير كلمة السر على ' + a.email + '؟ (لازم يكون إيميل حقيقي)')) return;
          try { await M.sendPasswordResetEmail(M.auth, a.email); notify('✓ اتبعت رابط تغيير كلمة السر على ' + a.email) } catch (x) { notify('⚠ ' + em(x)) }
        }
      };

      let xp = {}, xcard = {}, known = {}, gone = {}, STF = [], stfOk = false, sUnsub = null, selfUnsub = null;
      const nbox = document.createElement('div'); nbox.id = 'cloudnotes';
      nbox.style.cssText = 'position:fixed;bottom:44px;left:50%;transform:translateX(-50%);z-index:96;display:flex;flex-direction:column;gap:6px;align-items:center;font:14px Cairo,sans-serif;direction:rtl;max-width:92vw';
      document.body.appendChild(nbox);
      function nbUpd(){const c=nbox.children.length;let b=document.getElementById('nbadge');if(!b){b=document.createElement('button');b.id='nbadge';b.style.cssText='position:fixed;left:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:99;border:0;border-radius:20px;padding:6px 12px;background:#b91c1c;color:#fff;font:inherit;box-shadow:0 4px 14px rgba(0,0,0,.4);display:none';b.title='مسح كل الإشعارات';b.onclick=()=>{[...nbox.children].forEach(n=>n.remove())};document.body.appendChild(b)}b.style.display=c?'block':'none';b.textContent='🔔 '+c;const t=document.title.replace(/^\(\d+\)\s*/,'');document.title=c?'('+c+') '+t:t}
function notify(t){const imp=/⚠|⛔|❌|🔔|انقطع|بيطلب/.test(t);try{window.playSound&&window.playSound(imp?'warn':'notify');if(imp){let k=0;const iv=setInterval(()=>{try{window.playSound('warn')}catch(e){}if(++k>=2)clearInterval(iv)},1500)}}catch(e){}
const n=document.createElement('div');n.style.cssText='color:#fff;padding:9px 14px;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.35);background:'+(imp?'#b91c1c;outline:2px solid #fff;animation:nflash 1s 6':'#1e293b');const x=document.createElement('button');x.textContent=' ✕';x.style.cssText='background:transparent;color:#fff;border:0;cursor:pointer';x.onclick=()=>n.remove();n.append(document.createTextNode(t),x);nbox.appendChild(n);try{navigator.vibrate&&navigator.vibrate(imp?[200,100,200,100,400]:150)}catch(e){}
if(!imp)setTimeout(()=>n.remove(),15000);if(!window.__nbo){window.__nbo=new MutationObserver(nbUpd);window.__nbo.observe(nbox,{childList:true})}nbUpd()}
/* طلبات الموافقة: نافذة بتظهر فورًا فوق أي شاشة */
const rqd = document.createElement('dialog'); rqd.id = 'reqdlg';
rqd.style.cssText = 'width:min(94vw,460px);max-height:85vh;overflow:auto;box-sizing:border-box;border-radius:14px;padding:14px;direction:rtl;font-family:Cairo,sans-serif;line-height:1.8';
rqd.innerHTML = '<b>📨 طلبات مستنية موافقتك</b><div></div><button type="button" class="btn sec" style="width:100%;margin-top:10px">بعدين</button>';
const rql = rqd.querySelector('div'), rqp = document.createElement('button'); rqp.type = 'button';
rqp.style.cssText = 'position:fixed;left:10px;bottom:calc(48px + env(safe-area-inset-bottom,0px));z-index:150;display:none;border:0;border-radius:20px;padding:10px 16px;background:#b45309;color:#fff;font:700 14px Cairo,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)';
document.body.append(rqd, rqp);
const rqRing = () => { try { window.playSound && window.playSound('request') } catch (e) { } try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { } };
function rqUpd() { const n = rql.children.length; if (!n && rqd.open) rqd.close(); rqp.style.display = n && !rqd.open ? 'block' : 'none'; rqp.textContent = '📨 ' + n + ' طلب مستني' }
rqd.lastChild.onclick = () => { rqd.close(); rqUpd() }; rqd.addEventListener('close', rqUpd); rqp.onclick = () => { rqd.showModal(); rqUpd() };
new MutationObserver(rqUpd).observe(rql, { childList: true });
setInterval(() => { if (rql.children.length) rqRing() }, 10000);
function exitReqCard(id, x) {
        const r = x.req, n = document.createElement('div'); n.style.cssText = 'background:#92400e;color:#fff;padding:10px 14px;border-radius:10px;margin-top:10px;text-align:center';
        const t = document.createElement('div'); t.textContent = '🔔 ' + (x.name || x.email) + ' (' + (x.role === 'admin' ? 'أدمن' : 'موظف') + ') بيطلب موافقة: ' + r.label;
        const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:6px';
        const mk = (txt, bg, ok) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.style.cssText = 'border:0;border-radius:8px;padding:8px 18px;cursor:pointer;font:inherit;color:#fff;background:' + bg; b.onclick = () => { if (ok && REQ && !isOwn() && !/^(gift|exit|rest)$/.test(r.kind)) { toast('فيه طلب ليك لسه مستني المدير — استنى رده الأول'); return } let w = ''; if (!ok) { w = (prompt('اكتب سبب الرفض (إجباري):', '') || '').trim(); if (!w) { toast('⚠ لازم تكتب سبب الرفض أو تدوس سماح'); return } } n.remove(); answerReq(id, r.id, ok, r, w) }; return b };
        row.append(mk('✅ سماح', '#15803d', true), mk('❌ رفض', '#b91c1c', false)); n.append(t, row); rql.appendChild(n); xcard[id] = n; if (!rqd.open) rqd.showModal(); rqUpd(); rqRing();
      }
      async function answerReq(id, rid, ok, rq, w0) {
        if (ok && rq && !isOwn() && !BYP && !/^(gift|exit|rest)$/.test(rq.kind)) {
          askApproval('admin_ans', 'الموافقة على طلب موظف: ' + rq.label, () => answerReq(id, rid, true, null));
          if (REQ) REQ.onNo = () => answerReq(id, rid, false, null); else { delete xp[id] } return
        }
        let why = w0 || ''; if (!ok && !why) { why = (prompt('اكتب سبب الرفض (هيظهر للموظف) — إجباري:', '') || '').trim(); if (!why) { toast('⚠ لازم تكتب سبب الرفض'); return } } try { const b = M.writeBatch(M.fs); b.update(M.doc(M.fs, 'staffIndex', id), { ans: { id: rid, ok: !!ok, by: uname || '', why } }); await tmo(b.commit(), 15000); if (ok && rq && rq.kind === 'quit' && isOwn()) { await delStaff(id, (P[id] && P[id].name) || 'الموظف', true, true); if (db.hr) delete db.hr[id]; if (db.wh) delete db.wh[id]; save() } AL((ok ? '✅ سمح بطلب موافقة' : '❌ رفض طلب موافقة') + ' من ' + ((P[id] && P[id].name) || '')); toast(ok ? '✅ تم السماح' : '❌ تم الرفض') } catch (e) { toast('⚠ تعذّر إرسال الرد — حاول تاني') }
      }
      function refresh() {
        if (!user) return;
        const now = Date.now(), mc = nk(vv('cust')), mp = pk(vv('phone')), on = [], al = [], ids = [], nowOn = {};
        Object.keys(P).forEach(id => {
          if (id === user.uid) return; const x = P[id], nm = x.name || x.email, fresh = !x.off && now - (x.at || 0) < PSTALE;
          if (fresh) { nowOn[id] = nm; on.push(nm); if (same(mc, mp, nk(x.cust), pk(x.phone))) { al.push('⚠️ ' + nm + ' بيعمل فاتورة دلوقتي لنفس العميل'); ids.push(id + ':d') } }
          const l = x.last;
          if (l && now - (l.t || 0) < 180000 && same(mc, mp, nk(l.cust), pk(l.phone))) { const m = Math.max(1, Math.round((now - l.t) / 60000)); al.push('⚠️ ' + nm + ' حفظ فاتورة رقم ' + l.no + ' لنفس العميل من ' + m + ' دقيقة'); ids.push(id + ':' + l.no) }
        });
        ON = on; upSt(); try { sessAlert(now) } catch (e) { }
        try { Object.keys(P).forEach(id => { if (id === user.uid) return; const x = P[id]; if (!x || x.role === 'staff' || !Array.isArray(x.acts) || !x.acts.length) return; const mx = Math.max(...x.acts.map(a => a.t || 0)), last = SEEN[id]; if (last === undefined) { SEEN[id] = mx; return } x.acts.filter(a => a.t > last).forEach(a => notify('🔔 ' + (x.name || x.email) + ' (' + (id === owner ? 'المدير' : 'أدمن') + '): ' + a.txt)); SEEN[id] = Math.max(last, mx) }) } catch (e) { }
        /* تنبيه المدير/الأدمن لما موظف يخرج (بعد 8 ثواني عشان تحديث الصفحة ما يزعجش) */
        {
          Object.keys(nowOn).forEach(id => { known[id] = nowOn[id]; delete gone[id] });
          Object.keys(known).forEach(id => {
            if (nowOn[id]) return;
            { const z = P[id]; if (z && z.off && (z.why === 'logout' || z.why === 'expired')) { delete known[id]; return } if (z && z.off && z.why === 'closed') { if (!gone[id]) gone[id] = now; if (now - gone[id] < 8000) return } }
            { const x = P[id]; { let hx = ''; if (x && x.since) { const e = x.off ? (x.offAt || x.at) : x.at; hx = ' — دخل ' + new Date(x.since).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + '، اشتغل ' + fmtDur(e - x.since) + (x.hd === ymd(new Date()) && x.hms ? ' — إجمالي النهاردة ' + fmtDur(x.hms) : '') } notify('👋 ' + known[id] + (x && x.off ? (x.perm ? ' خرج بإذن ' + (x.by || 'المدير') + ' — غير متصل' : (x.role === 'staff' && x.why === 'closed' ? ' قفل الصفحة (بدون إذن) — غير متصل' : ' خرج — غير متصل')) : ' انقطع اتصاله — غير متصل') + hx + (x && x.cx ? ' — 🗑 فاتورته اتكنسلت (العميل: ' + x.cx + ')' : '')) } delete known[id]; delete gone[id] }
          });
        }
        if (role === 'admin') {
          const mine = isOwn() ? 'mgr' : 'admin'; Object.keys(P).forEach(id => {
            if (id === user.uid) return; const x = P[id], r = x && x.req, live = !!r && !x.off && alive2(id, x, now) && r.to === mine && (isOwn() || x.role === 'staff');
            if (live) { if (xp[id] !== r.id) { if (xcard[id]) xcard[id].remove(); xp[id] = r.id; exitReqCard(id, x) } } else { if (xcard[id]) { xcard[id].remove(); delete xcard[id] } delete xp[id] }
          })
        }
        if (al.length) {
          alKey = ids.join('|');
          wt.innerHTML = al.map(t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>');
          if (alKey !== alDis) { if (wb.style.display === 'none') { try { window.playSound && window.playSound('alert') } catch (e) { } try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { } } wb.style.display = 'block' }
        } else { alKey = ''; alDis = ''; wb.style.display = 'none' }
      }
      function watchP() {
        if (pUnsub || !M || !owner) return;
        try { pUnsub = M.onSnapshot(M.collection(M.fs, 'shops', owner, 'presence'), s => { P = {}; s.forEach(d => P[d.id] = d.data()); if (s.docChanges) s.docChanges().forEach(c => { if (c.type === 'modified') RX[c.doc.id] = Date.now() }); Object.keys(P).forEach(id => { if (user && id !== user.uid) (P[id].ev || []).forEach(seeEv) }); if (user && P[user.uid] && P[user.uid].kill === DEV && !KICKED) { kickOut(); return } if (user && !isOwn() && !KICKED && otherDev(P[user.uid])) { kickOut(); return } if (user && isOwn() && otherDev(P[user.uid])) dupAlert(P[user.uid]); refresh(); clearTimeout(watchP.t); watchP.t = setTimeout(refresh, 8300); window.drawEmpIf && window.drawEmpIf() }, () => { }) } catch (e) { }
      }
      function watchStaff() {
        if (sUnsub || role !== 'admin' || !M || !owner) return;
        try { sUnsub = M.onSnapshot(M.collection(M.fs, 'shops', owner, 'staff'), s => { STF = []; s.forEach(d => { const x = d.data(); STF.push({ id: d.id, name: x.name || '', email: x.email || '', role: x.role === 'admin' ? 'admin' : 'staff', prev: Array.isArray(x.prev) ? x.prev : [], penalty: !!x.penalty, pnote: x.pnote || '', off: x.off, offOk: x.offOk || '', at: x.at || '' }) }); stfOk = true; window.drawEmpIf && window.drawEmpIf() }, () => { }) } catch (e) { }
      }
      /* لو المدير غيّر اسم/صلاحية الموظف أو وقف حسابه: الجهاز بيتحدث لوحده */
      function watchSelf() {
        if (selfUnsub || !M || !user || isOwn()) return;
        try {
          selfUnsub = M.onSnapshot(M.doc(M.fs, 'staffIndex', user.uid), s => {
            if (s.metadata.fromCache && !s.exists()) return;
            if (!s.exists() || s.data().disabled) { LS('inv_msg', 'تم إيقاف حسابك من المدير'); endSession(false); return }
            const d = s.data();
            if (REQ && d.ans && d.ans.id === REQ.id) {
              const r = REQ, a = d.ans;
              if (a.ok) { clearReq(); if (r.kind === 'exit') { endSession(false, true, a.by || ''); return } toast('✅ وافق ' + (a.by || '') + ' على: ' + r.label); try { r.fn() } catch (z) { } }
              else if (r.to === 'admin' && mgrOn()) { r.to = 'mgr'; r.id = Date.now(); reqUi(); beat(); toast('❌ الأدمن رفض — اتبعت الطلب للمدير') }
              else { clearReq(); beat(); if (r.onNo) { try { r.onNo() } catch (z) { } } toast('❌ ' + (a.by ? a.by + ' ' : '') + 'رفض: ' + r.label + (a.why ? ' — السبب: ' + a.why : '')); try { notify('❌ ' + (a.by || 'المدير') + ' رفض: ' + r.label + (a.why ? ' — السبب: ' + a.why : '')) } catch (z) { } }
            }
            if (d.penalty) { LS('inv_msg', '⛔ حسابك اتوقف (عقاب) لحد ما المدير يديك سماحية' + (d.pby ? ' — اللي عاقبك: ' + d.pby : '') + (d.pnote ? ' — السبب: ' + d.pnote : '')); endSession(false); return }
            window.__selfOff = { off: d.off, offOk: d.offOk };
            if (offBlocked(d)) { LS('inv_msg', '🛌 النهارده يوم راحتك — الحساب اتقفل. اطلب من المدير يسمحلك بالدخول لو محتاج تشتغل'); endSession(false); return }
            if ((d.role === 'admin' ? 'admin' : 'staff') !== role) { if (d.role === 'admin' && role === 'staff') LS('inv_promo_live', '1'); LS('inv_role', null); toast('تم تغيير صلاحيتك — جاري إعادة التحميل'); setTimeout(() => location.reload(), 1500); return }
            if (d.name && d.name !== uname) { uname = d.name; window.INV_USER = uname; upSt(); beat() }
          }, () => { })
        } catch (e) { }
      }
      function tick() { const k = vv('cust').trim() + '|' + vv('phone').trim(); if (k !== lastDraft) { lastDraft = k; beat() } refresh() }
      async function markOff(why, perm, by) {
        if (!M || !user || !owner || !role || KICKED) return;
        try { await tmo(M.setDoc(pref(), { name: uname, email: user.email, role, dev: DEV, at: Date.now(), off: true, offAt: Date.now(), why: why || 'logout', cust: '', phone: '', perm: !!perm, by: by || '', cx: window.__cx || '', ev: myEv(), ...hinfo() }), 3000) } catch (e) { }
        try { sessionStorage.removeItem('inv_since') } catch (e) { }
      }
      function startBeat() {
        mkSince(); { const k = 'inv_ev_in_' + user.uid, v = String(loginAt()); if (LS(k) !== v) { LS(k, v); addEv('in') } } beat(); watchP(); watchStaff(); watchSelf(); clearInterval(pTimer); pTimer = setInterval(() => { beat(); refresh() }, PBEAT);
        if (!tickOn) { tickOn = true; setInterval(tick, 1500) }
      }
      window.addEventListener('pagehide', () => { try { if (M && user && owner && role && started && !KICKED) M.setDoc(pref(), { name: uname, email: user.email, role, dev: DEV, at: Date.now(), off: true, offAt: Date.now(), why: 'closed', cust: '', phone: '', ev: myEv(), ...hinfo() }) } catch (e) { } });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && started) { beat(); refresh() } });
      window.addEventListener('online', () => { if (started) { beat(); refresh() } });

      /* ---------- موظفين وأدمن (للمدير) ---------- */
      async function loadStaff() {
        const box = q('cm_list'); box.textContent = '…';
        try {
          const [s, ps] = await Promise.all([M.getDocs(M.collection(M.fs, 'shops', owner, 'staff')), M.getDocs(M.collection(M.fs, 'shops', owner, 'presence')).catch(() => null)]);
          const pr = {}; if (ps) ps.forEach(d => pr[d.id] = d.data());
          box.textContent = '';
          if (s.empty) { box.textContent = 'مفيش حسابات لسه'; return }
          s.forEach(d => {
            const x = d.data(), p = pr[d.id], on = p && !p.off && Date.now() - (p.at || 0) < PSTALE, rl = x.role === 'admin' ? 'admin' : 'staff';
            const row = document.createElement('div'); row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid #eee';
            const sp = document.createElement('div'); sp.style.cssText = 'flex:1;min-width:0;line-height:1.5';
            const nm = document.createElement('b'); nm.textContent = (on ? '🟢 ' : '⚪ ') + (x.name || (p && p.name) || '(بدون اسم)') + ' · ' + (rl === 'admin' ? 'أدمن' : 'موظف');
            const em2 = document.createElement('div'); em2.textContent = x.email; em2.style.cssText = 'direction:ltr;text-align:right;font-size:12px;color:#555;overflow:hidden;text-overflow:ellipsis';
            sp.append(nm, em2); row.appendChild(sp);
            if (isOwn() || rl === 'staff') {
              if (isOwn()) { const t = document.createElement('button'); t.textContent = rl === 'admin' ? '⬇ موظف' : '⬆ أدمن'; t.style.cssText = 'cursor:pointer;padding:3px 8px'; t.onclick = () => setRole(d.id, rl === 'admin' ? 'staff' : 'admin', x.name); row.appendChild(t) }
              const b2 = document.createElement('button'); b2.textContent = 'حذف'; b2.style.cssText = 'cursor:pointer;padding:3px 8px';
              b2.onclick = () => delStaff(d.id, x.name || x.email); row.appendChild(b2);
            }
            box.appendChild(row);
          });
        } catch (e) { box.textContent = em(e) }
      }
      async function addStaff() {
        mmsg(''); const n = q('cm_sn').value.trim(), e = q('cm_se').value.trim(), p = q('cm_sp').value, rl = (isOwn() && q('cm_sr').value === 'admin') ? 'admin' : 'staff';
        if (n.length < 2) { mmsg('اكتب اسم الموظف'); return }
        if (!e || p.length < 6) { mmsg('اكتب الإيميل وكلمة سر 6 حروف على الأقل'); return }
        if (!q('cm_st').value.trim() || !q('cm_sh').value || !(+q('cm_ss').value > 0)) { mmsg('الهاتف وتاريخ التعيين والراتب الشهري إجباري'); return }
        let sa;
        try {
          sa = M.A.initializeApp(FBCFG, 'sec' + Date.now());
          const sau = M.initializeAuth(sa, { persistence: M.inMemoryPersistence });
          const c = await M.createUserWithEmailAndPassword(sau, e, p);
          try { await M.updateProfile(c.user, { displayName: n }) } catch (x) { }
          const sid = c.user.uid; await M.signOut(sau);
          const b = M.writeBatch(M.fs);
          b.set(M.doc(M.fs, 'staffIndex', sid), { owner, email: e, name: n, role: rl });
          b.set(M.doc(M.fs, 'shops', owner, 'staff', sid), { email: e, name: n, role: rl, at: new Date().toISOString() });
          await tmo(b.commit(), 20000);
          db.hr = db.hr || {}; db.hr[sid] = { n, tel: q('cm_st').value.trim(), hired: q('cm_sh').value || ymd(new Date()), sal: q('cm_ss').value }; save(); q('cm_st').value = q('cm_sh').value = q('cm_ss').value = ''; q('cm_sn').value = ''; q('cm_se').value = ''; q('cm_sp').value = ''; toast('تم إضافة ' + (rl === 'admin' ? 'الأدمن' : 'الموظف') + ' ✓'); loadStaff(); q('cm_x').click();
        } catch (x) { mmsg(em(x)) }
        try { sa && M.A.deleteApp(sa) } catch (x) { }
      }
      async function setRole(id, rl, nm) {
        if (!confirm((rl === 'admin' ? 'ترقية ' : 'تحويل ') + (nm || '') + (rl === 'admin' ? ' إلى أدمن؟ هيقدر يشوف كل التقارير ويدير الموظفين.' : ' إلى موظف؟'))) return;
        try {
          const b = M.writeBatch(M.fs);
          b.update(M.doc(M.fs, 'staffIndex', id), { role: rl }); b.update(M.doc(M.fs, 'shops', owner, 'staff', id), { role: rl });
          await tmo(b.commit(), 20000); if (rl === 'admin') { try { await M.updateDoc(M.doc(M.fs, 'staffIndex', id), { promo: Date.now() }) } catch (e) { } notify('🎉 تمت ترقية ' + (nm || 'الموظف') + ' إلى أدمن') } mmsg('تم التعديل', true); loadStaff();
        } catch (x) { mmsg(em(x)) }
      }
      async function delStaff(id, label, fromPage, ok) {
        if (!ok && !confirm('حذف ' + label + '؟ هيتوقف حسابه وهيتفصل فورًا لو فاتح، ومش هيقدر يدخل على بيانات المحل تاني.')) return;
        try {
          const st0 = STF.find(x => x.id === id) || {};
          const b = M.writeBatch(M.fs);
          b.set(M.doc(M.fs, 'staffIndex', id), { owner, email: st0.email || '', name: st0.name || '', role: 'staff', disabled: true });
          b.delete(M.doc(M.fs, 'shops', owner, 'staff', id)); b.delete(M.doc(M.fs, 'shops', owner, 'presence', id));
          await tmo(b.commit(), 20000);
          { const a = dLoad().filter(y => y.id !== id); a.push({ id, name: st0.name || '', email: st0.email || '', t: Date.now() }); dSave(a) }
          if (delShown) drawDeleted();
          try { AL('🗑 حذف (استقالة) الموظف ' + label) } catch (z) { } if (fromPage) notify('✓ تم حذف ' + label); else { mmsg('تم الحذف', true); loadStaff() }
        } catch (x) { if (fromPage) notify('⚠ ' + em(x)); else mmsg(em(x)) }
      }
      q('cm_sa').onclick = addStaff;
      /* ---------- استرجاع حساب موظف محذوف ---------- */
      let delShown = false;
      const DKEY = () => 'inv_deleted_' + owner;
      const dLoad = () => { try { return JSON.parse(LS(DKEY()) || '[]') } catch (e) { return [] } };
      const dSave = a => LS(DKEY(), JSON.stringify(a.slice(-100)));
      async function drawDeleted() {
        const box = document.getElementById('emp_dell'); if (!box || !M || !owner) return;
        delShown = true; box.textContent = '…';
        let list = dLoad(), note = '';
        try {
          const r = await tmo(M.getDocs(M.query(M.collection(M.fs, 'staffIndex'), M.where('owner', '==', owner), M.where('disabled', '==', true))), 10000);
          list = []; r.forEach(d => { const x = d.data(); if (x.moved || x.purged) return; list.push({ id: d.id, name: x.name || '', email: x.email || '' }) }); dSave(list);
        } catch (e) { note = '⚠ مقدرتش أقرا القائمة من السيرفر، معروض اللي اتحذف من الجهاز ده بس.' }
        box.textContent = '';
        if (!list.length) { box.textContent = 'مفيش حسابات محذوفة'; return }
        list.forEach(x => {
          const c = document.createElement('div'); c.className = 'ec';
          const h = document.createElement('div'); h.className = 'en';
          const b = document.createElement('b'); b.textContent = x.name || '(بدون اسم)';
          const sm = document.createElement('small'); sm.textContent = x.email || '';
          h.append(b, sm);
          const bt = document.createElement('button'); bt.className = 'btn sec'; bt.textContent = '↩ استرجاع الحساب'; bt.onclick = () => restoreStaff(x, bt);
          const bp = document.createElement('button'); bp.className = 'btn sec'; bp.style.color = 'var(--bad)'; bp.textContent = '💀 حذف نهائي'; bp.onclick = () => purgeStaff(x.id, x.name || x.email || '');
          const ba = document.createElement('div'); ba.className = 'ea'; ba.append(bt, bp); c.append(h, ba); box.appendChild(c);
        });
        if (note) { const n = document.createElement('div'); n.className = 'es'; n.style.gridColumn = '1/-1'; n.textContent = note; box.appendChild(n) }
      }
      async function restoreStaff(x, btn) {
        if (!confirm('استرجاع ' + (x.name || x.email) + '؟ هيقدر يدخل تاني بنفس الإيميل وكلمة السر القديمة، بدور موظف.')) return;
        btn.disabled = true;
        try {
          const b = M.writeBatch(M.fs);
          b.set(M.doc(M.fs, 'staffIndex', x.id), { owner, email: x.email || '', name: x.name || '', role: 'staff' });
          b.set(M.doc(M.fs, 'shops', owner, 'staff', x.id), { email: x.email || '', name: x.name || '', role: 'staff', at: new Date().toISOString() });
          await tmo(b.commit(), 20000);
          dSave(dLoad().filter(y => y.id !== x.id));
          notify('✓ تم استرجاع ' + (x.name || x.email)); drawDeleted();
        } catch (e) { btn.disabled = false; notify('⚠ ' + em(e)) }
      }
      { const bb = document.getElementById('emp_delb'); if (bb) bb.onclick = drawDeleted }
      async function endSession(expired, perm, by) {
        try { window.attFinal && window.attFinal(expired, perm, by) } catch (e) { }
        try { if (SY) await tmo(syPush(), 4000) } catch (e) { }
        if (user && role && !KICKED) addEv('out', { why: expired ? 'انتهت جلسته' : perm ? 'خرج بإذن ' + (by || '') : 'سجّل خروج' });
        await markOff(expired ? 'expired' : 'logout', perm, by);
        try { await M.signOut(M.auth) } catch (e) { }
        LS('inv_role', null); LS('inv_login_at', null); if (expired) LS('inv_expired', '1'); location.reload();
      }
      /* ===== نظام الموافقات =====
         الأدمن: أي عملية حساسة محتاجة موافقة المدير.  الموظف: الهدية (والخروج) محتاجة الأدمن المتصل، ولو الأدمن رفض تروح للمدير. */
      const apOn = (x, id) => !!x && !x.off && alive2(id, x, Date.now());
      const mgrOn = () => !!owner && !!user && owner !== user.uid && apOn(P[owner], owner);
      const admOn = () => !!user && Object.keys(P).some(id => id !== owner && id !== user.uid && P[id] && P[id].role === 'admin' && apOn(P[id], id));
      function xUi() { const b = q('cm_so'); if (b) b.textContent = (REQ && REQ.kind === 'exit') ? '⏳ مستني إذن الخروج — اضغط للإلغاء' : 'تسجيل الخروج' }
      function reqUi() {
        if (!REQ) { if (rqc) { rqc.remove(); rqc = null } xUi(); return }
        if (!rqc) { rqc = document.createElement('div'); rqc.style.cssText = 'background:#1e3a8a;color:#fff;padding:9px 14px;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.35);text-align:center;max-width:92vw'; nbox.appendChild(rqc) }
        rqc.textContent = ''; const t = document.createElement('div'); t.textContent = '⏳ مستني موافقة ' + (REQ.to === 'admin' ? 'الأدمن' : 'المدير') + ' على: ' + REQ.label;
        const c = document.createElement('button'); c.textContent = 'إلغاء الطلب'; c.style.cssText = 'margin-top:6px;border:0;border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit;background:#fff;color:#1e3a8a';
        c.onclick = () => { clearReq(); beat() }; rqc.append(t, c); xUi();
      }
      function clearReq() { REQ = null; reqUi() }
      function askApproval(kind, label, fn) {
        if (REQ) { toast('فيه طلب موافقة شغال — استنى الرد أو الغيه الأول'); return }
        const to = role === 'admin' ? (mgrOn() ? 'mgr' : null) : (/^(gift_|quit)/.test(kind) ? (mgrOn() ? 'mgr' : null) : (admOn() ? 'admin' : (mgrOn() ? 'mgr' : null)));
        if (!to) {
          if (kind === 'exit') return fn();
          toast((role === 'admin' || /^gift/.test(kind)) ? '⛔ لازم موافقة المدير — المدير مش متصل دلوقتي' : '⛔ لازم موافقة الأدمن أو المدير — مفيش حد منهم متصل'); return
        }
        if (!label.includes('السبب')) { const why = (prompt('سبب الطلب (إجباري):') || '').trim(); if (why.length < 3) { toast('⛔ لازم تكتب سبب للطلب'); return } label += ' — السبب: ' + why }
        REQ = { id: Date.now(), kind, label, to, fn }; reqUi(); beat(); AL('📨 طلب موافقة: ' + label);
        toast('📨 اتبعت طلب الموافقة لـ' + (to === 'admin' ? 'الأدمن' : 'المدير'));
      }
      const needAp = k => !!(M && user && role && !isOwn() && !(role === 'admin' && k === 'gift'));
      function exitClick() {
        if (!user || !M || isOwn()) return endSession(false);
        if (REQ && REQ.kind === 'exit') { clearReq(); mmsg('اتلغى طلب الخروج', true); beat(); return }
        askApproval('exit', 'تسجيل الخروج', () => endSession(false));
        if (REQ) mmsg('اتبعت طلب الإذن — استنى الموافقة', true);
      }
      q('cm_so').onclick = exitClick;
      function guardEv(e, kind, label, redo) {
        if (BYP || !needAp(kind)) return false;
        e.stopImmediatePropagation(); e.preventDefault();
        askApproval(kind, label, () => { BYP = true; try { redo() } finally { BYP = false } });
        return true;
      }
      const gone2 = () => toast('الصفحة اتحدّثت — اعمل العملية تاني');
      document.addEventListener('click', e => {
        const t = e.target; if (BYP || !t || !t.closest || !M || !user || !role || isOwn()) return;
        /* صفحة العملاء والهدايا: تغيير حالة الهدية للمدير بس */
        {
          const gb = t.closest('#t_cus [data-ga],#t_cus [data-gw],#t_cus [data-g]');
          if (gb) {
            if (role !== 'admin') { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ إدارة الهدايا للمدير أو الأدمن (بموافقة المدير) فقط'); return }
            const act = gb.dataset.ga || '', needArm = false;
            if (needArm && gb.dataset.arm !== '1') return;
            const LB = { yes: 'تأكيد استحقاق هدية', no: 'رفض الاستحقاق (لا يستحق)', tell: 'إبلاغ العميل بالهدية', done: 'تسجيل تسليم هدية', ref: 'تسجيل رفض العميل للهدية' }[act] || 'تعديل حالة هدية', tr = gb.closest('tr'), nm = tr && tr.cells[0] ? tr.cells[0].textContent.trim() : '';
            return void guardEv(e, 'gift_mgr', 'إدارة الهدايا — ' + LB + (nm ? ': ' + nm : ''), () => { const el = gb.isConnected ? gb : [...document.querySelectorAll('#t_cus [data-ga]')].find(x => x.dataset.ga === act && x.dataset.k === gb.dataset.k); if (!el) { gone2(); return } el.click() });
          }
        }
        let b;
        const again = (el, arm) => () => { if (!el.isConnected) { gone2(); return } if (arm) el.dataset.arm = '1'; el.click() };
        if ((b = t.closest('#ce_s'))) return void guardEv(e, 'cust_edit', 'تعديل بيانات عميل (اسم/هاتف) على كل فواتيره — بيأثر على حساب الهدايا', again(b));
        if ((b = t.closest('#s_add'))) return void guardEv(e, 'stock_add', 'إضافة للمخزن: ' + (vv('s_name') || 'صنف') + ' × ' + (vv('s_qty') || 0), again(b));
        if ((b = t.closest('#st [data-del]')) && b.dataset.arm === '1') { const p = db.products.find(x => x.id == b.dataset.del); return void guardEv(e, 'stock_del', 'حذف صنف من المخزن: ' + (p ? p.name : ''), again(b, 1)) }
        if ((b = t.closest('#m_del')) && b.dataset.arm === '1') return void guardEv(e, 'stock_del', 'حذف قسم كامل بأصنافه: ' + vv('m_sec'), again(b, 1));
        if ((b = t.closest('#set_shop_save,#mer_save'))) return void guardEv(e, 'settings', 'تعديل إعدادات المحل (مبلغ الهدية / عدد مرات الاستبدال / تنبيه المرتجعات)', again(b));
        if ((b = t.closest('#rt_b [data-rtstk]')) && b.dataset.arm === '1') return void guardEv(e, 'stock_add', 'إرجاع قطعة مرتجعة للمخزن: ' + (b.dataset.nm || ''), again(b, 1));
        if ((b = t.closest('#rgo'))) return void guardEv(e, 'return', (RS && RS.mode === 'exch' ? 'استبدال' : 'مرتجع') + ' على فاتورة ' + (RS && RS.s ? RS.s.no : ''), again(b));
        if ((b = t.closest('[data-void]'))) return void guardEv(e, 'void', 'إلغاء الفاتورة / مرتجع كامل #' + b.dataset.void, again(b));
        if ((b = t.closest('#gp_a'))) return void guardEv(e, 'gift', 'إضافة هدية على الفاتورة', again(b));
        if ((b = t.closest('#lg_clr')) && b.dataset.arm === '1') return void guardEv(e, 'log_del', 'مسح سجل حركة المخزن كله', again(b, 1));
        if ((b = t.closest('#t_log [data-lg]')) && b.dataset.arm === '1') return void guardEv(e, 'log_del', 'حذف حركة من سجل المخزن', again(b, 1));
        if ((b = t.closest('#t_exp [data-eid]')) && b.dataset.arm === '1') return void guardEv(e, 'exp_del', 'حذف مصروف', again(b, 1));
        if ((b = t.closest('#snrs')) && b.dataset.arm === '1') return void guardEv(e, 'restore', 'استرجاع نسخة احتياطية (بتبدّل البيانات الحالية)', again(b, 1));
      }, true);
      document.addEventListener('change', e => {
        const t = e.target; if (BYP || !t || !t.matches) return;
        if (t.matches('#rows [data-f="gift"]') && t.checked && needAp('gift')) {
          const i = +t.dataset.i; t.checked = false;
          return void guardEv(e, 'gift', 'تسجيل صنف كهدية على الفاتورة', () => { if (rows[i]) { rows[i].gift = true; drawRows() } else gone2() });
        }
        if (t.id === 'gp_m' && needAp('gift_cfg')) { const nv = t.value; t.value = (db.set && db.set.giftMax) || ''; return void guardEv(e, 'gift_cfg', 'تغيير مبلغ الهدية إلى ' + nv, () => { db.set.giftMax = Math.max(0, +nv || 0); save(); rows.forEach(r => { if (r.gift && !gvOf(r.pid)) r.gift = false }); drawRows() }) }
        if (t.matches('#rt_b [data-rts]') && t.value === 'fix' && needAp('stock_add')) { const od = ([...t.options].find(o => o.defaultSelected) || {}).value || 'wait'; t.value = od; return void guardEv(e, 'stock_add', 'تسجيل مرتجع كـ "اتصلّح" وإرجاعه للمخزن', () => { if (!t.isConnected) { gone2(); return } t.value = 'fix'; t.dispatchEvent(new Event('change', { bubbles: true })) }) }
        if (t.matches('#cth,#camt') && needAp('gift_cfg')) { e.stopImmediatePropagation(); if (t.id === 'cth') t.value = (db.set && db.set.gift) || 2; toast('⛔ تغيير الهدايا من صفحة العملاء للمدير فقط'); return }
        if (t.matches('#rbox [data-ef="gift"]') && t.checked && needAp('gift')) {
          t.checked = false;
          return void guardEv(e, 'gift', 'هدية بديلة في استبدال', () => { if (!t.isConnected) { gone2(); return } t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })) });
        }
        if (t.matches('#st [data-f="qty"],#st [data-f="cost"],#st [data-f="price"]') && needAp('stock_edit')) {
          const p = db.products.find(x => x.id == t.dataset.id), f = t.dataset.f, nv = t.value; if (!p) return;
          t.value = p[f];
          return void guardEv(e, 'stock_edit', 'تعديل ' + ({ qty: 'كمية', cost: 'تكلفة', price: 'سعر' }[f]) + ' "' + p.name + '": ' + p[f] + ' ← ' + nv, () => { if (!t.isConnected) { gone2(); return } t.value = nv; t.dispatchEvent(new Event('change', { bubbles: true })) });
        }
        if (t.id === 'impf' && t.files && t.files.length && needAp('restore')) return void guardEv(e, 'restore', 'استرجاع بيانات من ملف (بتبدّل البيانات الحالية)', () => t.dispatchEvent(new Event('change', { bubbles: true })));
      }, true); q('cm_so').onclick = exitClick;
      /* فاتورة شغّال فيها ولسه ما اتحفظتش؟ (أصناف أو اسم/رقم عميل) */
      function inProg() { try { return !cur && ((rows || []).some(r => r && r.pid && +r.qty > 0) || vv('cust').trim().length > 0 || vv('phone').trim().length > 0) } catch (e) { return false } }
      function checkSession() {
        if (!role) return;
        const hx = ((db.hr || {})[user && user.uid]) || {}; const base = SESS_MS() + (hx.ext || []).filter(e => e.t > loginAt()).reduce((a, e) => a + e.m * 60000, 0) - (Date.now() - loginAt()); let left = base + (graceOn() ? GRACE_MS : 0);
        if (base <= 0 && !graceOn() && inProg()) { LS('inv_grace', String(loginAt())); left = base + GRACE_MS; if (left > 0) { notify('⏳ تم تمديد الجلسة 5 دقائق مرة واحدة فقط عشان تخلّص الفاتورة'); AL('⏳ تمديد الجلسة 5 دقائق (مرة واحدة) لفاتورة شغّال فيها') } }
        if (left <= 0) { if (inProg()) { const c = vv('cust').trim() || 'بدون اسم'; window.__cx = c; AL('⛔ فاتورة اتكنسلت لانتهاء الوقت — العميل: ' + c) } endSession(true); return }
        const stage = left <= 30000 ? 3 : left <= 120000 ? 2 : left <= 300000 ? 1 : 0, SM = [5, 2, 0.5], ST = ['5 دقايق', 'دقيقتين', '30 ثانية'];
        const sl = stage ? { m: SM[stage - 1], g: graceOn() ? 1 : 0, i: inProg() ? 1 : 0, c: vv('cust').trim() } : null;
        if (JSON.stringify(sl) !== JSON.stringify(SL)) { SL = sl; beat() }
        const lk = String(loginAt()); if (window.__wk !== lk) { window.__wk = lk; window.__ws = 0 } if (stage < (window.__ws || 0)) window.__ws = stage;
        if (stage) { warn.textContent = graceOn() ? '⏳ تم تمديد الجلسة 5 دقائق مرة واحدة فقط — احفظ الفاتورة دلوقتي وإلا هتتكنسل (باقي ' + ST[stage - 1] + ')' : '⏳ الجلسة هتنتهي بعد ' + ST[stage - 1] + ' — كمّل واحفظ الفاتورة الحالية'; warn.style.display = 'block'; if (stage > (window.__ws || 0)) { try { window.playSound && window.playSound('warn') } catch (e) { } try { toast(warn.textContent) } catch (e) { } } } else warn.style.display = 'none';
        window.__ws = stage;
      }
      setInterval(checkSession, 5000); document.addEventListener('visibilitychange', checkSession);

      /* ---------- دخول ---------- */
      async function doAuth(create) {
        gmsg(''); const e = q('g_em').value.trim(), p = q('g_pw').value, nmv = q('g_nm').value.trim();
        if (!e || !p) { gmsg('اكتب الإيميل وكلمة السر'); return }
        if (create && nmv.length < 2) { gmsg('اكتب اسمك'); return }
        if (create) PN = nmv;
        try {
          await init();
          LS('inv_login_at', String(Date.now()));
          if (create) await M.createUserWithEmailAndPassword(M.auth, e, p); else await M.signInWithEmailAndPassword(M.auth, e, p);
          q('g_pw').value = '';
          try { if (q('g_rm').checked) { const a = EML().filter(z => String(z).toLowerCase() !== e.toLowerCase()); a.unshift(e); LS('inv_emails', JSON.stringify(a.slice(0, 5))); LS('inv_rm', '1') } else { LS('inv_emails', null); LS('inv_rm', '0') } } catch (e2) { }
        } catch (x) { LS('inv_login_at', null); gmsg(em(x)) }
      }
      q('g_li').onclick = () => doAuth(false); q('g_su').onclick = () => doAuth(true);
      q('g_pw').addEventListener('keydown', ev => { if (ev.key === 'Enter') doAuth(false) });
      q('g_rt').onclick = () => location.reload();

      /* ===== [تعديلات] سجل الحركات + الحضور + حراسة الأدمن + تنبيه الجلسة للمدير ===== */
      const AL = a => { try { if (!user || !role) return; db.alog = db.alog || []; db.alog.push({ t: Date.now(), u: user.uid, n: uname || user.email || '', r: isOwn() ? 'owner' : role, a: String(a).slice(0, 180) }); if (db.alog.length > 500) db.alog.splice(0, db.alog.length - 500); save(); try { window.pushAct && window.pushAct(String(a)) } catch (e) { } } catch (e) { } };
      window.ALOG = AL;
      function attTick() {
        try {
          if (!user || !role || isOwn()) return; const d = ymd(new Date()); db.att = db.att || {}; const day = (db.att[d] = db.att[d] || {});
          const me = (day[user.uid] = day[user.uid] || { n: uname, r: role, f: Date.now(), l: Date.now(), ms: 0 });
          const ms = +LS('inv_hm_' + user.uid) || 0; me.ms = Math.max(me.ms || 0, ms); me.l = Date.now(); me.n = uname; save()
        } catch (e) { }
      }
      window.attStart = () => { AL('🟢 دخل التطبيق'); attTick(); setInterval(attTick, 60000) };
      window.attFinal = (expired, perm, by) => { hrsTick(); attTick(); AL(expired ? '⏳ انتهت جلسته (' + SESS_MIN() + ' دقيقة)' : perm ? '🚪 خرج بإذن ' + (by || '') : '🚪 سجّل خروج') };
      window.addEventListener('pagehide', () => { try { hrsTick(); attTick() } catch (e) { } });

      /* تنبيه مزعج للمدير: باقي كام دقيقة على انتهاء جلسة موظف */
      const SAL = document.createElement('div'); SAL.id = 'sesswarn'; SAL.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;background:#7f1d1d;color:#fff;font:16px/1.8 Cairo,sans-serif;padding:12px;text-align:center;direction:rtl;display:none;animation:sblink 1s infinite;box-shadow:0 6px 24px rgba(0,0,0,.5)';
      document.body.appendChild(SAL); { const c = document.createElement('style'); c.textContent = '@keyframes sblink{50%{background:#dc2626}}@media print{#sesswarn{display:none!important}}'; document.head.appendChild(c) }
      let sak = '', sar = 0;
      function sessAlert(now) {
        if (!user || !isOwn()) { SAL.style.display = 'none'; return }
        const L = []; Object.keys(P).forEach(id => { const x = P[id]; if (id === user.uid || !x || x.off || now - (x.at || 0) >= PSTALE || !x.sl) return; L.push({ n: x.name || x.email, m: x.sl.m, g: x.sl.g, i: x.sl.i, c: x.sl.c }) });
        if (!L.length) { SAL.style.display = 'none'; sak = ''; return }
        SAL.innerHTML = L.map(z => '🚨 <b>' + esc(z.n) + '</b>: باقي <b>' + (z.m < 1 ? '30 ثانية' : z.m + ' دقيقة') + '</b> ويخلص وقت جلسته' + (z.g ? ' (دي آخر فرصة — تمديد مرة واحدة اتستخدم)' : '') + (z.i ? ' — معاه فاتورة شغّالة' + (z.c ? ' للعميل ' + esc(z.c) : '') + ' هتتكنسل لو الوقت خلص' : '')).join('<br>'); SAL.style.display = 'block';
        const k = L.map(z => z.n + ':' + z.m).join('|'); if (k !== sak) { sak = k; sar = now; try { window.playSound && window.playSound('alert') } catch (e) { } try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]) } catch (e) { } }
      }
      window.sessAlert = sessAlert;

      /* الأدمن: أي عملية تغيّر بيانات لازم موافقة المدير (وهو متصل) */
      const DENY = '[data-pay],#e_add,#m_ren,#imp,#snrs,#set_shop_save,#mer_save,[data-ea],#cm_adm button,.e_s,.e_l,#rt_b button,#emp_dell button,#emp_unhide,#lg_clr,[data-lg],[data-eid]';
      const LOGB = '#e_add,[data-pay],[data-void],#s_add,#m_ren,#m_del,#ce_s,[data-ga],#gp_a,#lg_clr,#set_shop_save,#mer_save,#snrs,[data-eid],#st [data-del],[data-ea],.e_s,#imp,#rt_b [data-rtstk]';
      document.addEventListener('click', e => {
        const t = e.target; if (!t || !t.closest || !M || !user || !role) return;
        if (!BYP && role === 'admin' && !isOwn()) {
          const b = t.closest(DENY);
          if (b && !(((db.set && db.set.adm) || {}).shopset && b.matches('#set_shop_save,#mer_save')) && !(/^(send|print)$/.test(b.id) && typeof cur !== 'undefined' && cur)) {
            const lb = (b.textContent || b.title || b.id || '').replace(/\s+/g, ' ').trim().slice(0, 50) + (b.id === 'save' ? ' — ' + (vv('cust') || 'عميل') : '');
            return void guardEv(e, 'admin_act', 'عملية: ' + lb, () => { if (!b.isConnected) { toast('الصفحة اتحدّثت — اعمل العملية تاني'); return } b.click() })
          }
        }
        const lg = t.closest(LOGB); if (lg) AL('🖱 ' + ((lg.textContent || lg.id || '').replace(/\s+/g, ' ').trim().slice(0, 60)))
      }, true);

      document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches('#addr,#shopph,#note')) t.dataset.pv = t.value });
      document.addEventListener('change', e => {
        const t = e.target; if (BYP || !t || !t.matches || !t.matches('#addr,#shopph,#note') || !M || !user || !role || isOwn() || ((db.set && db.set.adm) || {}).shopinfo) return;
        const nv = t.value; t.value = t.dataset.pv || ''; guardEv(e, 'shop_info', 'تعديل بيانات المحل (' + ({ addr: 'العنوان', shopph: 'رقم المحل', note: 'الملاحظات' }[t.id]) + ')', () => { t.value = nv; t.dispatchEvent(new Event('change', { bubbles: true })) })
      }, true);
      /* قفل صفحات التقارير/المخزن/التجار عن الأدمن تمامًا */
      /* الصلاحيات بتتطبق من applyPages */

      /* ===== صفحة الموظفين: ساعات العمل + سجل الحضور + سجل الحركات ===== */
      const attBox = document.createElement('div'); attBox.className = 'card'; attBox.id = 'emp_att';
      { const dc = document.getElementById('emp_delc'); if (dc && dc.parentNode) dc.parentNode.insertBefore(attBox, dc) }
      let EDEC = false, AF = '';
      function empDecor() {
        const box = document.getElementById('emp_t'); if (!box) return; const today = ymd(new Date()), wh = db.wh || {};
        box.querySelectorAll('.ec[data-uid]').forEach(c => {
          const id = c.dataset.uid; if (!id || id === owner || c.querySelector('.whrow')) return;
          const h = +wh[id] > 0 ? +wh[id] : 8, a = ((db.att || {})[today] || {})[id], p = P[id]; let ms = a ? (a.ms || 0) : 0; if (p && p.hd === today && p.hms) ms = Math.max(ms, p.hms);
          const here = !!a || (p && p.hd === today), left = Math.max(0, h * 3600000 - ms), nm = (c.querySelector('.en b') || {}).textContent || '';
          const d = document.createElement('div'); d.className = 'whrow'; d.style.cssText = 'margin-top:8px;font-size:13px;line-height:1.9';
          d.innerHTML = '<label>⏱ عدد ساعات العمل المطلوبة يوميًا <input class="wh-in" type="number" min="1" max="24" step="0.5" value="' + h + '" style="width:70px" ' + (isOwn() ? '' : 'disabled title="التعديل للمدير فقط"') + '></label><br>اليوم: <b>' + (here ? '✅ حاضر' : '❌ لسه ما حضرش') + '</b> — اشتغل <b>' + fmtDur(ms) + '</b> من ' + h + ' ساعة ' + (here ? (left > 0 ? '(باقي ' + fmtDur(left) + ')' : '✅ اكتملت') : '');
          c.appendChild(d);
          d.querySelector('.wh-in').onchange = ev => { const v = Math.min(24, Math.max(1, +ev.target.value || 8)); db.wh = db.wh || {}; db.wh[id] = v; save(); AL('✏️ تعديل ساعات العمل المطلوبة لـ ' + nm + ' إلى ' + v + ' ساعة'); attDraw() }
        })
      }
      /* ===== ملف الموظف ===== */
      { const box = document.getElementById('emp_t'); const deco = () => { if (!box) return; box.querySelectorAll('.ec[data-uid]').forEach(c => {
          if (!c.querySelector('.whrow') || c.querySelector('.hrrow')) return;
          const id = c.dataset.uid, own = isOwn(), cOff = own || !!(window.admCan && window.admCan('a_dayoff')), cExt = own || !!(window.admCan && window.admCan('a_extend')), h = ((db.hr || {})[id]) || {}, nm = (c.querySelector('.en b') || {}).textContent || '';
          const d = document.createElement('div'); d.className = 'hrrow';
          const inp = (k, t, ty) => '<label>' + t + '<input data-k="' + k + '" type="' + ty + '" value="' + esc(String(h[k] || '')) + '"' + (own ? '' : ' disabled') + '></label>';
          d.innerHTML = (h.res ? '<b class="low">مستقيل من ' + esc(h.res) + ' — ' + esc(h.why || '') + '</b>' : '') + inp('tel', 'الهاتف', 'tel') + inp('hired', 'تاريخ التعيين', 'date') + '<label>🛌 يوم الراحة الأسبوعي<select data-k="off"' + (cOff ? '' : ' disabled') + '>' + ['بدون', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((n, i) => '<option value="' + (i ? i - 1 : '') + '"' + (String(h.off == null ? '' : h.off) === String(i ? i - 1 : '') ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' + (own ? inp('sal', 'الراتب الشهري', 'number') : '') + (cExt ? '<div><label>تمديد بعد الجلسة الأساسية<input class="xv" type="number" min="1" list="xl" placeholder="اكتب أو اختار"></label><datalist id="xl"><option value="5"><option value="10"><option value="15"><option value="20"><option value="25"><option value="30"></datalist><select class="xu"><option value="60">ساعة</option><option value="1">دقيقة</option></select> <button class="sb" data-x>تمديد</button></div>' : '');
          const rec = () => { db.hr = db.hr || {}; const r = db.hr[id] = db.hr[id] || {}; r.n = nm; return r };
          d.onchange = e => { const k = e.target.dataset.k; if (!k || !(isOwn() || (k === 'off' && cOff))) return; rec()[k] = e.target.value; save(); if (k === 'off') { try { window.dayOffFS && window.dayOffFS.set(id, e.target.value) } catch (z) { } } AL('✏️ تعديل بيانات الموظف ' + nm) };
          d.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b || !(isOwn() || (b.hasAttribute('data-x') && cExt))) return; const r = rec();
            if (b.hasAttribute('data-x')) { const v = +d.querySelector('.xv').value, u = d.querySelector('.xu'); if (!(v > 0)) { toast('اكتب مدة التمديد'); return } (r.ext = (r.ext || []).slice(-9)).push({ t: Date.now(), m: v * +u.value }); toast('تم تمديد الجلسة'); AL('⏳ تمديد جلسة ' + nm + ' ' + v + ' ' + u.selectedOptions[0].text) }
            
            save(); d.remove(); deco() };
          c.appendChild(d) }) };
        if (box) new MutationObserver(deco).observe(box, { childList: true, subtree: true }) }
      /* ===== ساعاتي + طلب راحة ===== */
      { const me = document.createElement('div'); me.id = 'myh'; me.style.display = 'none'; const nv = document.querySelector('nav'); if (nv) nv.insertAdjacentElement('afterend', me);
        me.innerHTML = '<span></span> <button class="sb">☕ طلب راحة</button> <button class="sb">🚪 استقالة</button>';
        me.lastChild.onclick = () => { const w = (prompt('سبب الاستقالة:') || '').trim(); if (w) askApproval('quit', 'استقالة — السبب: ' + w, () => { }) };
        const lock = document.createElement('dialog'); lock.className = 'pop'; lock.oncancel = e => e.preventDefault(); document.body.appendChild(lock);
        const lk = document.createElement('div'); lk.style.cssText = 'text-align:center;line-height:2'; lk.innerHTML = '<div class="rbadge rb-rest" style="font-size:15px"></div><div style="font-weight:700;margin-top:6px"></div><button class="sb" style="margin-top:12px;width:100%">⏹ إنهاء الراحة</button>'; lock.appendChild(lk);
        lk.lastChild.onclick = () => { if (!user) return; const now = Date.now(), L = (db.rest || []).filter(r => r.u === user.uid && (r.end || r.t + r.m * 60000) > now); if (!L.length) { lock.close(); return } L.forEach(x => { x.end = now; x.ended = { by: uname || '', self: 1, t: now } }); save(); AL('⏹ إنهاء الراحة قبل ميعادها'); lock.close(); toast('✅ تم إنهاء الراحة — يلا نكمل شغل') };
        setInterval(() => { const left = restLeft(); if (left > 0) { lk.firstChild.textContent = '☕ ' + (uname || 'موظف') + ' — في راحة'; lk.children[1].textContent = 'باقي ' + Math.ceil(left / 60000) + ' دقيقة'; if (!lock.open) lock.showModal() } else if (lock.open) lock.close() }, 1000);
        const tick = () => { if (!user || !role || isOwn()) { me.style.display = 'none'; return } const a = ((db.att || {})[ymd(new Date())] || {})[user.uid], ms = Math.max(a ? a.ms || 0 : 0, hrsTick()), h = +(db.wh || {})[user.uid] || 8; me.style.display = 'flex'; me.firstChild.textContent = '⏱ اشتغلت ' + fmtDur(ms) + ' — باقي ' + fmtDur(Math.max(0, h * 3600000 - ms)) };
        me.querySelector('button').onclick = () => { const m = +prompt('مدة الراحة بالدقايق (أقصاها 60):', 10); if (!(m > 0)) return; if (m > 60) { toast('أقصى راحة ساعة'); return } askApproval('rest', 'طلب راحة ' + m + ' دقيقة', () => { db.rest = (db.rest || []).slice(-199); db.rest.push({ u: user.uid, n: uname, t: Date.now(), m }); save(); AL('☕ راحة ' + m + ' دقيقة'); toast('✅ تمت الموافقة على الراحة'); if (m > 10) setTimeout(() => endSession(false), 1500) }) };
        setInterval(tick, 5000) }
      window.__me = () => ({ uid: user && user.uid, name: uname, own: isOwn(), role });
      window.presOf = id => P[id];
      window.startRest = m => { if (!user || !(m > 0)) return false; db.rest = (db.rest || []).slice(-199); db.rest.push({ u: user.uid, n: uname, t: Date.now(), m }); save(); AL('☕ راحة ' + m + ' دقيقة'); return true };
      /* ===== مين في راحة + قطع الراحة ===== */
      setInterval(() => { document.querySelectorAll('#emp_t .ec[data-uid]').forEach(c => {
          const id = c.dataset.uid, now = Date.now(), r = (db.rest || []).find(x => x.u === id && (x.end || x.t + x.m * 60000) > now); let el = c.querySelector('.rst');
          { const en = c.querySelector('.en'), eb = en && en.querySelector('b'); if (eb) { const mk = (cl, t, on) => { let x = en.querySelector('.' + cl); if (on) { if (!x) { x = document.createElement('span'); x.className = 'rbadge ' + cl; eb.after(x) } if (x.textContent !== t) x.textContent = t } else if (x) x.remove() }, hh = (db.hr || {})[id] || {};
              mk('rb-rest', '☕ في راحة' + (r ? ' — باقي ' + Math.ceil(((r.end || r.t + r.m * 60000) - now) / 60000) + ' د' : ''), !!r);
              mk('rb-off', '🛌 يوم راحته النهارده', hh.off != null && hh.off !== '' && +hh.off === new Date().getDay()) } }
          if (!r) { if (el) el.remove(); return }
          if (!el) { el = document.createElement('div'); el.className = 'rst'; el.innerHTML = '<span></span> <button class="sb">قطع الراحة</button>'; c.appendChild(el) }
          el.firstChild.textContent = '☕ أنا في راحة — باقي ' + Math.ceil(((r.end || r.t + r.m * 60000) - now) / 60000) + ' دقيقة';
          el.lastChild.onclick = e => { e.stopPropagation(); if (!isOwn() && role !== 'admin') return; const w = (prompt('سبب قطع الراحة (إجباري):') || '').trim(); if (!w) { toast('⚠ لازم تكتب السبب'); return } const x = (db.rest || []).find(v => v.u === id && v.t === r.t); if (!x) return; x.end = Date.now(); x.cut = { by: uname || '', why: w, t: x.end }; save(); AL('⛔ قطع راحة ' + (x.n || '') + ' — السبب: ' + w); el.remove() } }) }, 3000);
      async function attDraw() {
        let data = null; try { data = window.empData ? await window.empData() : null } catch (e) { }
        if (!data) { attBox.innerHTML = '<h2>📅 سجل الحضور وحركات الموظفين</h2><div class="ci">مش متاح (المزامنة مش شغالة)</div>'; return }
        const per = (document.getElementById('emp_p') || {}).value || 'mon', today = ymd(new Date()), wh = db.wh || {}, AT = db.att || {};
        let from = today.slice(0, 7) + '-01', to = today; if (per === 'day') from = today; else if (per === 'prev') { const a = new Date(); a.setDate(1); a.setMonth(a.getMonth() - 1); from = ymd(a); const b = new Date(a.getFullYear(), a.getMonth() + 1, 0); to = ymd(b) } else if (per === 'all') { const a = new Date(); a.setDate(a.getDate() - 60); from = ymd(a) }
        const people = data.accounts.filter(a => a.role !== 'owner'), rows = [], dts = [];
        for (let d = new Date(to + 'T00:00:00'); ymd(d) >= from && dts.length < 62; d.setDate(d.getDate() - 1)) dts.push(ymd(d));
        const flt = AF; dts.forEach(d => people.forEach(a => {
          if (flt && a.id !== flt) return; const cr = a.at ? String(a.at).slice(0, 10) : ''; if (cr && d < cr) return;
          const r = (AT[d] || {})[a.id], h = +wh[a.id] > 0 ? +wh[a.id] : 8, req = h * 3600000, ms = r ? r.ms || 0 : 0;
          const tm = x => x ? new Date(x).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '—';
          rows.push('<tr><td>' + d + '</td><td>' + esc(a.name || a.email) + '</td><td>' + (a.role === 'admin' ? 'أدمن' : 'موظف') + '</td><td>' + (r ? '<b class="pos">✅ حاضر</b>' : (((db.hr || {})[a.id] || {}).off != null && ((db.hr || {})[a.id] || {}).off !== '' && +((db.hr || {})[a.id] || {}).off === new Date(d + 'T00:00:00').getDay() ? '<b>🛌 يوم راحة</b>' : (d === today ? '<b>⏳ لسه</b>' : '<b class="low">❌ غايب</b>'))) + '</td><td>' + tm(r && r.f) + '</td><td>' + tm(r && r.l) + '</td><td>' + (r ? fmtDur(ms) : '—') + '</td><td>' + h + ' س</td><td>' + (r ? (ms >= req ? '<span class="pos">✅ كمّل</span>' : '<span class="low">ناقص ' + fmtDur(req - ms) + '</span>') : '—') + '</td></tr>')
        }));
        const opt = '<option value="">كل الموظفين</option>' + people.map(a => '<option value="' + esc(a.id) + '"' + (a.id === AF ? ' selected' : '') + '>' + esc(a.name || a.email) + '</option>').join('');
        const nmOf = {}; people.forEach(a => nmOf[a.id] = 1);
        const lg = (db.alog || []).filter(x => !AF || x.u === AF).slice(-150).reverse().map(x => '<tr><td>' + new Date(x.t).toLocaleString('ar-EG') + '</td><td>' + esc(x.n) + '</td><td>' + (x.r === 'owner' ? 'المدير' : x.r === 'admin' ? 'أدمن' : 'موظف') + '</td><td>' + esc(x.a) + '</td></tr>').join('');
        attBox.innerHTML = '<h2>📅 سجل الحضور والانصراف</h2><div class="g"><label>الموظف<select id="att_f">' + opt + '</select></label></div><div class="sg" style="margin:6px 0">الفترة بتتبع اختيار "الفترة" فوق. الغياب = مفيش دخول للتطبيق في اليوم ده.</div><div class="sc" style="max-height:340px;overflow:auto"><table><thead><tr><th>اليوم</th><th>الاسم</th><th>الدور</th><th>الحالة</th><th>أول دخول</th><th>آخر نشاط</th><th>اشتغل</th><th>المطلوب</th><th>النتيجة</th></tr></thead><tbody>' + (rows.slice(0, 300).join('') || '<tr><td colspan="9">لا توجد بيانات</td></tr>') + '</tbody></table></div><h2 style="margin-top:16px">📜 سجل كل حركات الموظفين والأدمن</h2><div class="sc" style="max-height:340px;overflow:auto"><table><thead><tr><th>الوقت</th><th>الاسم</th><th>الدور</th><th>الحركة</th></tr></thead><tbody>' + (lg || '<tr><td colspan="4">لا توجد حركات</td></tr>') + '</tbody></table></div>';
        const f = attBox.querySelector('#att_f'); if (f) f.onchange = () => { AF = f.value; attDraw() }
      }
      { const eb = document.getElementById('emp_t'); if (eb) new MutationObserver(() => { if (EDEC) return; EDEC = true; try { empDecor(); attDraw() } finally { EDEC = false } }).observe(eb, { childList: true }) }


      init().then(() => M.onAuthStateChanged(M.auth, onUser)).catch(e => {
        console.error(e); const c = cached();
        if (c && alive()) { startApp(c); try { syStatus('⚠ بدون اتصال — الشغل محلي') } catch (x) { } }
        else if (c) { gmsg('انتهت الجلسة — محتاج اتصال بالإنترنت لتسجيل الدخول من جديد'); q('g_rt').style.display = 'block' }
        else { gmsg('تعذّر التحميل (' + (e && e.message || e) + ')'); q('g_rt').style.display = 'block' }
      });
    })();
