/* ===== v5: إعدادات / صوت / دارك مود / تكبير الخط / احتفال الترقية / مرتجعات المخزن ===== */
    (function () {
      const LSg = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch (e) { return null } };
      const DEF = { sound: true, vol: .7, theme: 'auto', fs: 0, vib: true };
      const FS_MAX = 25, ZM = { length: FS_MAX + 1 }; for (let i = 0; i <= FS_MAX; i++) ZM[i] = 1 + i * 0.02;
      let P = Object.assign({}, DEF);
      try { Object.assign(P, JSON.parse(LSg('inv_ui') || '{}')) } catch (e) { }
      const savePrefs = () => LSg('inv_ui', JSON.stringify(P));
      function applyUI() {
        const r = document.documentElement;
        if (P.theme === 'dark' || P.theme === 'light') r.setAttribute('data-theme', P.theme); else r.removeAttribute('data-theme');
        if ((P.fs | 0) > FS_MAX || (P.fs | 0) < 0) P.fs = 0; r.style.setProperty('--zm', ZM[P.fs | 0] || 1);
      }
      applyUI();
      /* الاهتزاز يحترم الإعداد */
      try { const nv = navigator.vibrate && navigator.vibrate.bind(navigator); if (nv) navigator.vibrate = function (p) { return P.vib ? nv(p) : false } } catch (e) { }

      /* ---------- الصوت (بدون ملفات خارجية) ---------- */
      let AC = null, pend = null, lastK = '', lastT = 0;
      function actx() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C() } catch (e) { return null } } return AC }
      function tone(c, t0, f, d, type, g) {
        const o = c.createOscillator(), gn = c.createGain(), v = Math.max(.0002, g * P.vol);
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
        gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(v, t0 + .015); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d);
        o.connect(gn); gn.connect(c.destination); o.start(t0); o.stop(t0 + d + .03);
      }
      function noise(c, t0, d, g) {
        const n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), a = buf.getChannelData(0);
        for (let i = 0; i < n; i++)a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
        const s = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
        f.type = 'lowpass'; f.frequency.value = 2200; s.buffer = buf; gn.gain.value = Math.max(.0002, g * P.vol);
        s.connect(f); f.connect(gn); gn.connect(c.destination); s.start(t0);
      }
      const SEQ = {
        notify: [[880, 0, .16, 'sine', .35], [1175, .14, .24, 'sine', .35]],
        success: [[660, 0, .1, 'sine', .28], [990, .09, .18, 'sine', .28]],
        warn: [[440, 0, .2, 'triangle', .5], [330, .19, .3, 'triangle', .5]],
        alert: [[988, 0, .13, 'square', .22], [988, .2, .13, 'square', .22], [1319, .4, .26, 'square', .22]],
        request: [[784, 0, .22, 'sine', .45], [523, .24, .38, 'sine', .45], [784, .8, .22, 'sine', .45], [523, 1.04, .38, 'sine', .45]],
        fanfare: [[523, 0, .16, 'triangle', .5], [659, .14, .16, 'triangle', .5], [784, .28, .16, 'triangle', .5], [1047, .42, .5, 'triangle', .55], [784, .7, .14, 'triangle', .4], [1047, .84, .7, 'triangle', .55]]
      };
      function runSnd(k) {
        const c = actx(); if (!c) return; const t0 = c.currentTime + .02;
        if (k === 'pop') { noise(c, t0, .22, .6); tone(c, t0, 180 + Math.random() * 120, .18, 'sine', .3); return }
        (SEQ[k] || SEQ.notify).forEach(x => tone(c, t0 + x[1], x[0], x[2], x[3], x[4]));
      }
      function play(k) {
        try {
          if (!P.sound || P.vol <= 0) return;
          const now = Date.now(); if (k === lastK && now - lastT < 350 && k !== 'pop') return; lastK = k; lastT = now;
          const c = actx(); if (!c) return;
          if (c.state === 'suspended') { pend = k; c.resume().then(() => { if (pend) { const q = pend; pend = null; runSnd(q) } }).catch(() => { }); return }
          runSnd(k);
        } catch (e) { }
      }
      window.playSound = play;
      ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(ev => document.addEventListener(ev, () => { const c = actx(); if (c && c.state === 'suspended') c.resume().catch(() => { }) }, { capture: true, passive: true }));

      /* كل رسائل التطبيق (toast) لها صوت: تحذير / نجاح */
      {
        const _t = toast; toast = function (m) {
          _t(m); try {
            const s = String(m || '');
            if (/⚠|⛔|❌|تعذر|تعذّر|خطأ|غلط|مينفعش|مرفوض|مفيش اتصال|لازم|اكتب|اختار|اختر|حدد|غير صحيح|انتهت|المتاح من/.test(s)) play('warn');
            else if (/✅|✓|تم/.test(s)) play('success')
          } catch (e) { }
        }
      }
      /* تنبيهات المشاكل (النواقص / الخسارة / ...) بصوت لما يظهر تنبيه جديد */
      {
        const _a = alrChk; let seen = null; alrChk = function () {
          _a(); try {
            if (document.body.classList.contains('inv-staff')) return;
            const A = window.ALA || [], keys = A.map(a => a.k + '|' + a.sg);
            if (seen === null) { seen = new Set(keys); if (keys.length) play(A.some(a => a.lv === 'r') ? 'alert' : 'warn'); return }
            const nw = A.filter((a, i) => !seen.has(keys[i])); seen = new Set(keys);
            if (nw.length) play(nw.some(a => a.lv === 'r') ? 'alert' : 'warn');
          } catch (e) { }
        }
      }

      /* ---------- احتفال الترقية (ألعاب نارية) ---------- */
      function celebrate(name) {
        if (document.getElementById('promo')) return;
        const ov = document.createElement('div'); ov.id = 'promo';
        ov.innerHTML = '<canvas></canvas><div class="pr-card"><div class="crown">👑</div><h1>🎉 مبروك' + (name ? ' يا ' + esc(name) : '') + '! 🎉</h1><p style="margin:4px 0;font-size:18px">تمت ترقيتك إلى <b>أدمن</b></p><p style="margin:8px 0 0;font-size:13px;line-height:1.8;color:#e2e8f0">دلوقتي تقدر تتابع التقارير وتدير الموظفين، والعمليات الحساسة بتحتاج موافقة المدير.</p><button class="btn" id="pr_x">يلا نبدأ 🚀</button></div>';
        document.body.appendChild(ov);
        const cv = ov.querySelector('canvas'), g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
        let W = 0, H = 0; const fit = () => { W = cv.width = Math.floor(innerWidth * dpr); H = cv.height = Math.floor(innerHeight * dpr); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px' }; fit();
        window.addEventListener('resize', fit);
        const COL = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#b388ff', '#ff924c', '#f72585', '#ffffff'];
        const rc = () => COL[Math.random() * COL.length | 0];
        const R = [], Pt = [], Cf = [];
        let raf = 0, t0 = performance.now(), last = t0, next = t0 + 300;
        function burst(x, y) {
          const n = 64 + Math.floor(Math.random() * 30), c1 = rc(), c2 = rc();
          for (let i = 0; i < n; i++) {
            const a = Math.PI * 2 * i / n + Math.random() * .1, sp = (2 + Math.random() * 5.5) * dpr * (Math.random() < .3 ? .6 : 1);
            Pt.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, d: .008 + Math.random() * .01, c: i % 2 ? c1 : c2, s: (1.5 + Math.random() * 1.8) * dpr })
          }
          play('pop');
        }
        function launch() { R.push({ x: (.12 + Math.random() * .76) * W, y: H, vx: (Math.random() - .5) * 1.2 * dpr, vy: -(11 + Math.random() * 4) * dpr, ty: (.12 + Math.random() * .38) * H, c: rc() }) }
        for (let i = 0; i < 140; i++)Cf.push({ x: Math.random() * W, y: -Math.random() * H, vy: (1.2 + Math.random() * 2.2) * dpr, vx: (Math.random() - .5) * 1.5 * dpr, r: Math.random() * 6.28, vr: (Math.random() - .5) * .2, w: (5 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr, c: rc() });
        function close() { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); ov.remove() }
        ov.querySelector('#pr_x').onclick = close;
        ov.addEventListener('click', e => { if (e.target === ov || e.target === cv) close() });
        function frame(now) {
          if (!document.getElementById('promo')) return;
          const dt = Math.min(40, now - last) / 16.67; last = now; const el = now - t0;
          g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, H);
          g.globalCompositeOperation = 'lighter';
          if (el < 13000 && now >= next) { launch(); if (Math.random() < .5) launch(); next = now + 380 + Math.random() * 420 }
          for (let i = R.length - 1; i >= 0; i--) {
            const r = R[i]; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += .12 * dpr * dt;
            g.fillStyle = r.c; g.beginPath(); g.arc(r.x, r.y, 2.2 * dpr, 0, 6.283); g.fill();
            if (r.vy >= -1.5 * dpr || r.y <= r.ty) { burst(r.x, r.y); R.splice(i, 1) }
          }
          for (let i = Pt.length - 1; i >= 0; i--) {
            const p = Pt[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.vy = p.vy * .985 + .06 * dpr * dt; p.l -= p.d * dt;
            if (p.l <= 0) { Pt.splice(i, 1); continue }
            g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 6.283); g.fill()
          }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
          for (const c of Cf) {
            c.y += c.vy * dt; c.x += c.vx * dt; c.r += c.vr * dt;
            if (c.y > H + 20) { if (el < 9000) { c.y = -20; c.x = Math.random() * W } else continue }
            g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); g.restore()
          }
          if (el > 22000 && !R.length && !Pt.length) { g.clearRect(0, 0, W, H); return }
          raf = requestAnimationFrame(frame);
        }
        play('fanfare'); try { navigator.vibrate && navigator.vibrate([100, 60, 100, 60, 200]) } catch (e) { }
        raf = requestAnimationFrame(frame);
      }
      window.celebrate = celebrate;

      /* ---------- عدد مرات الاستبدال (من الإعدادات) ---------- */
      function syncRetCfg() { const n = Math.floor(+(db.set && db.set.exw)); EXW = (n >= 1 && n <= 20) ? n : 3 }
      window.syncRetCfg = syncRetCfg; syncRetCfg();
      { const _d = drawRbox; drawRbox = function () { syncRetCfg(); return _d.apply(this, arguments) } }
      { const _c = rCommit; rCommit = function () { syncRetCfg(); return _c.apply(this, arguments) } }
      /* القسم جنب الصنف في صفحة مرتجع/استبدال */
      const secOfPid = pid => { const p = db.products.find(x => x.id == pid); return p ? p.sec : '' };
      window.secOfL = function (l) { const S = (typeof RS !== 'undefined' && RS) ? RS.s : null; const s = secOfPid(l.pid); if (s) return s; const it = S && (S.items || []).find(i => i.pid == l.pid && i.sec); return it ? it.sec : '—' };

      /* ---------- المنتجات المرتجعة في المخزن ---------- */
      const STL = { wait: '⏳ مستنية إجراء', sup: '📦 اتسلّمت للمورد / الصيانة', fix: '🔧 اتصلّحت', dmg: '⚠️ تالفة — لسه هقرر مصيرها', junk: '🗑 اتشطبت (تالفة نهائيًا)' };
      const strip = n => String(n || '').replace(/^↩\s*[^:：]{0,40}[:：]\s*/, '');
      const legacyBk = (r, nm) => (db.log || []).some(x => x.w === 'مرتجع تالف (لم يرجع للمخزن) فاتورة ' + r.ref && x.n === nm) ? 0 : 1;
      function rtLines() {
        const out = [], RT = db.rtl || {};
        (db.sales || []).forEach(r => {
          if (!r.ret || r.void) return;
          (r.items || []).forEach((i, ix) => {
            if (!(i.qty < 0)) return;
            const nm = strip(i.name), key = r.no + ':' + ix, st = RT[key] || {};
            let bk = i.bk; if (bk == null) bk = r.kind === 'استبدال' ? 0 : legacyBk(r, nm);
            out.push({
              key, no: r.no, ref: r.ref, date: r.date || '', ts: r.ts || 0, cust: r.cust || '', kind: r.kind || 'مرتجع', name: nm, pid: i.pid,
              sec: secOfPid(i.pid) || i.sec || '—', q: -i.qty, bk: bk ? 1 : 0, reason: String(r.reason || '').split(' — المنتج:')[0], s: bk ? 'stock' : (st.s || 'wait'), st
            });
          });
        });
        return out;
      }
      const ageD = x => { const t = x.ts || (x.date ? new Date(x.date + 'T00:00:00').getTime() : Date.now()); return Math.max(0, Math.floor((Date.now() - t) / 864e5)) };
      const sumQ = l => l.reduce((a, x) => a + x.q, 0);
      function drawRetSec() {
        const body = $('#rt_b'); if (!body || !db.sales) return;
        const L = rtLines(), f = $('#rt_f').value, ty = $('#rt_t').value, q = $('#rt_q').value.trim().toLowerCase();
        const wait = L.filter(x => x.s === 'wait'), old = wait.length ? Math.max(...wait.map(ageD)) : 0, mon = ymd(new Date()).slice(0, 7), mL = L.filter(x => x.date.slice(0, 7) === mon);
        $('#rt_k').innerHTML = `<div><span>⏳ مستنية إجراء (قطع)</span><b class="${wait.length ? 'low' : ''}">${sumQ(wait)}</b></div><div><span>أقدم قطعة مستنية</span><b class="${old >= 7 ? 'low' : ''}">${wait.length ? (old ? old + ' يوم' : 'النهارده') : '—'}</b></div><div><span>↩ مرتجع الشهر (قطع)</span><b>${sumQ(mL.filter(x => x.kind !== 'استبدال'))}</b></div><div><span>🔁 استبدال الشهر (قطع)</span><b>${sumQ(mL.filter(x => x.kind === 'استبدال'))}</b></div><div><span>✅ رجعت سليمة للمخزن (الشهر)</span><b class="pos">${sumQ(mL.filter(x => x.s === 'stock'))}</b></div>`;
        const a = L.filter(x => (f === 'all' || (f === 'done' ? x.s !== 'wait' : x.s === f)) && (!ty || (ty === 'استبدال' ? x.kind === 'استبدال' : x.kind !== 'استبدال')) && (!q || (x.name + ' ' + x.sec + ' ' + x.cust + ' ' + x.no + ' ' + x.ref + ' ' + x.reason).toLowerCase().includes(q)))
          .sort((x, y) => (y.ts - x.ts) || (y.no - x.no));
        { const S = L.filter(x => x.s === 'sup' && !x.st.ref), D = L.filter(x => x.s === 'dmg'); $('#rt_k').insertAdjacentHTML('beforeend', '<div><span>💰 مستحق من الموردين</span><b class="' + (S.length ? 'low' : '') + '">' + fm(S.reduce((t, x) => t + rtDue(x), 0)) + '</b></div><div><span>⚠️ تالفة لسه محتاجة قرار</span><b class="' + (D.length ? 'low' : '') + '">' + sumQ(D) + '</b></div>') }
        $('#rt_n').textContent = a.length + ' سطر' + (a.length > 200 ? ' (معروض أحدث 200)' : '');
        body.innerHTML = a.slice(0, 200).map(x => {
          let cell;
          if (x.s === 'stock') cell = '<span class="pos">✅ رجع للمخزن (سليم)</span>';
          else {
            const added = !!x.st.added;
            cell = `<select data-rts="${esc(x.key)}"${added ? ' disabled' : ''}>${Object.keys(STL).map(k => `<option value="${k}"${k === x.s ? ' selected' : ''}>${STL[k]}</option>`).join('')}</select>`;
            if (x.s === 'wait') { const d = ageD(x); cell += `<div class="sg ${d >= 7 ? 'low' : ''}">مستنية من ${d ? d + ' يوم' : 'النهارده'}</div>` }
            else if (x.st.t) cell += `<div class="sg">${esc(new Date(x.st.t).toLocaleDateString('ar-EG'))}${x.st.by ? ' — ' + esc(x.st.by) : ''}</div>`;
            cell += rtExtra(x); if (added) cell += '<div class="sg pos">➕ اتضافت للمخزن</div>';
            else if (x.s === 'fix') cell += `<button class="btn sec" style="padding:4px 10px;margin-top:4px" data-rtstk="${esc(x.key)}" data-q="${x.q}" data-nm="${esc(x.name)}">➕ رجّعها للمخزن</button>`;
          }
          const ex = x.kind === 'استبدال';
          return `<tr><td>${esc(x.date)}</td><td>${esc(x.sec)}</td><td>${esc(x.name)}</td><td>${x.q}</td><td><span class="rtk ${ex ? 'ex' : 'rt'}">${ex ? '🔁 استبدال' : '↩ مرتجع'}</span></td><td>#${x.no}<div class="sg">على فاتورة ${x.ref}</div></td><td>${esc(x.cust)}</td><td style="min-width:130px">${esc(x.reason || '—')}</td><td>${cell}</td></tr>`;
        }).join('') || '<tr><td colspan="9">لا توجد منتجات مرتجعة بالفلتر ده</td></tr>';
      }
      window.drawRetSec = drawRetSec;
      ['#rt_f', '#rt_t', '#rt_q'].forEach(s => { $(s).addEventListener('input', drawRetSec); $(s).addEventListener('change', drawRetSec) });
      $('#rt_b').addEventListener('change', e => {
        const s = e.target.closest('[data-rts]'); if (!s) return;
        const k = s.dataset.rts, v = s.value; db.rtl = db.rtl || {}; const o = db.rtl[k] || {};
        if (o.added) { drawRetSec(); return } if (v === 'fix' && !confirm('القطعة اتصلّحت؟ هتتضاف للمخزن تلقائيًا ومش هتتعدّل بعد كده.')) { drawRetSec(); return }
        if (v === 'wait') delete db.rtl[k]; else db.rtl[k] = { ...o, s: v, t: Date.now(), by: window.INV_USER || '' };
        save(); if (v === 'fix') rtAutoAdd(k); drawRetSec(); toast(v === 'wait' ? 'رجعت لمستنية إجراء' : 'تم تسجيل: ' + STL[v]);
      });
      $('#rt_b').addEventListener('click', e => {
        const b = e.target.closest('[data-rtstk]'); if (!b) return;
        if (b.dataset.arm !== '1') {
          b.dataset.arm = '1'; b.textContent = 'اضغط تاني للتأكيد — هتتضاف ' + b.dataset.q + ' للمخزن';
          setTimeout(() => { if (b.isConnected) { b.dataset.arm = ''; b.textContent = '➕ رجّعها للمخزن' } }, 5000); return
        }
        const k = b.dataset.rtstk, L = rtLines().find(x => x.key === k); if (!L) { toast('السطر ده مش موجود'); return }
        db.rtl = db.rtl || {}; const st = db.rtl[k] || {}; if (st.added) return;
        const p = db.products.find(x => x.id == L.pid); if (!p) { toast('الصنف ده اتحذف من المخزن — ضيفه الأول'); return }
        p.qty += L.q; lg(p, L.q, 'مرتجع اتصلّح ورجع للمخزن (إيصال ' + L.no + ')');
        db.rtl[k] = { ...st, s: 'fix', added: 1, t: Date.now(), by: window.INV_USER || '' };
        save(); drawStock(); toast('تمت إضافة ' + L.q + ' من ' + p.name + ' للمخزن');
      });
      { const _d = drawStock; drawStock = function () { _d(); try { drawRetSec() } catch (e) { } } }
      function openRt(f) {
        const nb = document.querySelector('nav button[data-t="stock"]'); window.ALRO = false; nb.click(); try { alrChk() } catch (e) { }
        $('#rt_f').value = f || 'wait'; $('#rt_t').value = ''; $('#rt_q').value = ''; drawRetSec();
        const c = $('#rt_card'); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('hl2'); setTimeout(() => c.classList.remove('hl2'), 2500);
      }
      { const _g = goTo; goTo = function (g) { if (g === 'rt' || g === 'rt_sup' || g === 'rt_dmg') { openRt(g.slice(3)); return } return _g(g) } }
      {
        const _p = problems; problems = function () {
          const A = _p(); try {
            if (!document.body.classList.contains('inv-staff')) {
              const L = rtLines().filter(x => x.s === 'wait');
              if (L.length) {
                const old = Math.max(...L.map(ageD));
                A.push({ lv: old >= 7 ? 'r' : 'y', t: '🔁 مرتجعات في المخزن مستنية إجراء: ' + L.length + ' صنف (' + sumQ(L) + ' قطعة)' + (old > 0 ? ' — أقدمها من ' + old + ' يوم' : ''), go: 'rt' })
              }
            }
          } catch (e) { } return A
        }
      }
      function rtDue(x) { const p = db.products.find(y => y.id == x.pid); return Math.round((p ? +p.cost || 0 : 0) * x.q * 100) / 100 }
      function rtExtra(x) {
        if (x.s === 'sup') return x.st.ref ? `<div class="sg pos">✅ استلمت ${fm(x.st.ref.a)} ج من المورد</div>` : `<div class="sg low">💰 مستحق من المورد: ${fm(rtDue(x))} ج</div><button class="btn sec" style="padding:4px 10px;margin-top:4px" data-rtref="${esc(x.key)}" data-d="${rtDue(x)}">💰 استلمت الفلوس</button>`;
        if (x.s === 'dmg') { const d = ageD({ ts: x.st.t }); return `<div class="sg low">⚠️ تالفة من ${d ? d + ' يوم' : 'النهارده'} — محتاجة قرار</div>` } return ''
      }
      function rtAutoAdd(k) {
        const L = rtLines().find(x => x.key === k); if (!L) return; const p = db.products.find(x => x.id == L.pid), st = (db.rtl || {})[k] || {}; if (st.added) return;
        if (!p) { toast('الصنف اتحذف من المخزن — ضيفه الأول وبعدين اضغط رجّعها'); return }
        p.qty += L.q; lg(p, L.q, 'مرتجع اتصلّح ورجع للمخزن (إيصال ' + L.no + ')'); db.rtl[k] = { ...st, s: 'fix', added: 1, t: Date.now(), by: window.INV_USER || '' }; save(); drawStock(); toast('✅ اتصلّحت ورجعت للمخزن: ' + L.q + ' × ' + p.name)
      }
      $('#rt_b').addEventListener('click', e => {
        const b = e.target.closest('[data-rtref]'); if (!b) return; const a = prompt('المبلغ اللي استلمته من المورد (ج.م):', b.dataset.d); if (a === null) return;
        const v = Math.max(0, +a || 0), k = b.dataset.rtref; db.rtl = db.rtl || {}; db.rtl[k] = { ...(db.rtl[k] || {}), s: 'sup', ref: { a: v, t: Date.now(), by: window.INV_USER || '' } }; save(); drawRetSec(); toast('💰 اتسجل استلام ' + fm(v) + ' ج من المورد')
      });
      { const _p2 = problems; problems = function () { const A = _p2(); try { if (!document.body.classList.contains('inv-staff')) { const R = rtLines(), S = R.filter(x => x.s === 'sup' && !x.st.ref), D = R.filter(x => x.s === 'dmg'); if (S.length) A.push({ lv: 'y', t: '💰 مرتجعات عند المورد مستنية الفلوس: ' + S.length + ' صنف — مستحق ' + fm(S.reduce((t, x) => t + rtDue(x), 0)) + ' ج', go: 'rt_sup' }); if (D.length) A.push({ lv: 'y', t: '⚠️ مرتجعات تالفة لسه محتاجة قرار: ' + D.length + ' صنف (' + sumQ(D) + ' قطعة)', go: 'rt_dmg' }) } } catch (e) { } return A } }
      function showPop2(k, L) {
        let b = document.getElementById('rtpop'); if (!b) { b = document.createElement('div'); b.id = 'rtpop'; document.body.appendChild(b) } if (b.style.display === 'block') return; const sp = k === 'sup';
        b.innerHTML = '<div style="font-size:16px"><b>' + (sp ? '💰 فلوس المورد' : '⚠️ مرتجعات تالفة') + '</b></div><div>' + (sp ? 'في ' + L.length + ' صنف عند المورد لسه ماستلمتش فلوسه — مستحق ' + fm(L.reduce((t, x) => t + rtDue(x), 0)) + ' ج' : 'في ' + L.length + ' صنف تالف (' + sumQ(L) + ' قطعة) لسه محتاج قرارك') + '</div><div class="rtp-a"><button class="btn" id="rtp_go" data-f="' + k + '">📦 افتح المرتجعات</button><button class="btn sec" id="rtp_x">إغلاق</button></div>';
        b.style.display = 'block'; play('alert'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { }
      }
      function rtTick2() {
        try {
          if (document.body.classList.contains('inv-staff') || document.hidden) return; const g = document.getElementById('cloudgate'); if (!g || g.style.display !== 'none') return; const R = rtLines();
          [['sup', R.filter(x => x.s === 'sup' && !x.st.ref), 'rtSup'], ['dmg', R.filter(x => x.s === 'dmg'), 'rtDmg']].forEach(([k, L, sk]) => { const ev = db.set && db.set[sk] != null ? +db.set[sk] : 1440; if (!(ev > 0) || !L.length) return; const key = 'inv_rt_last_' + k; if (Date.now() - (+LSg(key) || 0) < ev * 60000) return; LSg(key, String(Date.now())); showPop2(k, L) })
        } catch (e) { }
      }
      setTimeout(rtTick2, 20000); setInterval(rtTick2, 60000);
      /* تنبيه دوري (نافذة + صوت) */
      const rtEvery = () => { const v = db && db.set && db.set.rtEvery; return v == null ? 180 : +v };
      function hidePop() { const b = document.getElementById('rtpop'); if (b) b.style.display = 'none' }
      function showPop(L) {
        let b = document.getElementById('rtpop'); if (!b) { b = document.createElement('div'); b.id = 'rtpop'; document.body.appendChild(b) }
        const old = Math.max(...L.map(ageD));
        b.innerHTML = '<div style="font-size:16px"><b>🔁 تنبيه المرتجعات</b></div><div>في ' + L.length + ' صنف مرتجع (' + sumQ(L) + ' قطعة) مستنية إجراء في المخزن' + (old > 0 ? ' — أقدمها من ' + old + ' يوم' : '') + '</div><div class="rtp-a"><button class="btn" id="rtp_go">📦 افتح المرتجعات</button><button class="btn sec" id="rtp_x">إغلاق</button></div>';
        b.style.display = 'block'; play('alert'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]) } catch (e) { }
      }
      document.addEventListener('click', e => { const t = e.target; if (t.id === 'rtp_go') { hidePop(); openRt(t.dataset.f) } else if (t.id === 'rtp_x') hidePop() });
      function rtTick() {
        try {
          if (document.body.classList.contains('inv-staff') || document.hidden) return;
          const g = document.getElementById('cloudgate'); if (!g || g.style.display !== 'none') return;
          const ev = rtEvery(); if (!(ev > 0)) return;
          const L = rtLines().filter(x => x.s === 'wait'); if (!L.length) return;
          if (Date.now() - (+LSg('inv_rt_last') || 0) < ev * 60000) return;
          LSg('inv_rt_last', String(Date.now())); showPop(L);
        } catch (e) { }
      }
      setTimeout(rtTick, 12000); setInterval(rtTick, 60000); window.rtTick = rtTick;

      /* ---------- صفحة الإعدادات ---------- */
      function drawSet() {
        if (!$('#st_snd')) return;
        $('#st_snd').value = P.sound ? '1' : '0'; $('#st_vol').value = Math.round(P.vol * 100); $('#st_th').value = P.theme; $('#st_fs').value = String(P.fs | 0); $('#st_fl').textContent = (100 + (P.fs | 0) * 2) + '%'; $('#st_vib').value = P.vib ? '1' : '0';
        $('#st_vl').textContent = Math.round(P.vol * 100) + '%';
        try { window.limFill && window.limFill() } catch (e) { } const s = db.set || {}, ex = $('#st_exw');
        if (document.activeElement !== ex) ex.value = (Math.floor(+s.exw) >= 1) ? Math.floor(+s.exw) : 3;
        const rt = $('#st_rt'); rt.value = String(s.rtEvery != null ? s.rtEvery : 180); if (rt.value === '' && rt.options.length) rt.value = '180'; [['st_rtsup', 'rtSup'], ['st_rtdmg', 'rtDmg']].forEach(([i, k]) => { const e = $('#' + i); if (e) e.value = String(s[k] != null ? s[k] : 1440) }); { const gm = $('#st_gm'); if (gm && document.activeElement !== gm) gm.value = s.giftMax || '' } { const ap = s.adminPages || {}; [['st_ap_rep', 'rep'], ['st_ap_stock', 'stock'], ['st_ap_mer', 'mer']].forEach(([i, k]) => { const e = $('#' + i); if (e) e.value = ap[k] ? '1' : '0' }); const bk = $('#st_bk'); if (bk) bk.value = String(s.bkEvery != null ? s.bkEvery : 1440) }
      }
      window.drawSet = drawSet;
      document.querySelector('nav button[data-t="set"]').addEventListener('click', drawSet);
      $('#st_snd').addEventListener('change', e => { P.sound = e.target.value === '1'; savePrefs(); if (P.sound) { play('success'); toast('🔊 تم تشغيل الصوت') } else toast('🔇 تم كتم الصوت') });
      $('#st_vol').addEventListener('input', e => { P.vol = Math.max(0, Math.min(1, (+e.target.value || 0) / 100)); $('#st_vl').textContent = Math.round(P.vol * 100) + '%' });
      $('#st_vol').addEventListener('change', () => { savePrefs(); play('notify') });
      $('#st_th').addEventListener('change', e => { P.theme = e.target.value; savePrefs(); applyUI(); toast(P.theme === 'dark' ? '🌙 تم تفعيل الوضع الداكن' : P.theme === 'light' ? '☀️ تم تفعيل الوضع الفاتح' : '🌓 الوضع تلقائي حسب الجهاز') });
      const fsSet = v => { P.fs = Math.max(0, Math.min(FS_MAX, v | 0)); $('#st_fs').value = String(P.fs); $('#st_fl').textContent = (100 + P.fs * 2) + '%'; savePrefs(); applyUI() };
      $('#st_fs').addEventListener('input', e => fsSet(+e.target.value));
      $('#st_fn').addEventListener('click', () => fsSet((P.fs | 0) >= FS_MAX ? 0 : (P.fs | 0) + 1));
      $('#st_vib').addEventListener('change', e => { P.vib = e.target.value === '1'; savePrefs(); if (P.vib) try { navigator.vibrate && navigator.vibrate(120) } catch (x) { } toast(P.vib ? 'تم تشغيل الاهتزاز' : 'تم إيقاف الاهتزاز') });
      $('#st_tsnd').onclick = () => { if (!P.sound) { toast('🔇 الصوت مكتوم — شغّله الأول'); return } play('alert'); setTimeout(() => play('notify'), 900) };
      
      $('#st_rst').onclick = () => { P = Object.assign({}, DEF); savePrefs(); applyUI(); drawSet(); toast('تمت إعادة الإعدادات الافتراضية') };
      $('#set_shop_save').onclick = () => {
        if (document.body.classList.contains('inv-staff')) return;
        const n = Math.floor(+$('#st_exw').value);
        if (!(n >= 1 && n <= 20)) { toast('اكتب عدد من 1 لـ 20'); return }
        db.set = db.set || {}; db.set.exw = n; db.set.rtEvery = +$('#st_rt').value || 0; db.set.adminPages = {}; db.set.bkEvery = +$('#st_bk').value || 0; db.set.giftMax = Math.max(0, +$('#st_gm').value || 0); rows.forEach(r => { if (r.gift && !gvOf(r.pid)) r.gift = false }); try { drawRows() } catch (e) { } db.set.rtSup = +$('#st_rtsup').value || 0; db.set.rtDmg = +$('#st_rtdmg').value || 0;
        try { window.limSave && window.limSave() } catch (e) { } save(); syncRetCfg(); drawSet(); toast('تم حفظ إعدادات المحل — الاستبدال مسموح ' + n + ' مرات للصنف');
      };
      try { drawSet() } catch (e) { }
    })();
