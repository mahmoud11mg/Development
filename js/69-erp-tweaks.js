/* ===== ERP: مرتجع/استبدال Toggle + تعريف التجار المتكررين Toggle ===== */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 1) مرتجع / استبدال: Toggle في نفس الصفحة ---------- */
  window.RMODE = window.RMODE === 'exch' ? 'exch' : 'ret';
  const tg = $('#rmode_tg');
  if (tg) {
    const paint = () => {
      tg.querySelectorAll('button').forEach(b => { const on = b.dataset.m === window.RMODE; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false') });
      const d = $('#rmode_d');
      if (d) d.textContent = window.RMODE === 'exch'
        ? '🔁 استبدال: عطل أو ضرر في صنف — بتختار الصنف المعيب وبعدها الصنف البديل.'
        : '↩ مرتجع: العميل بيرجّع الصنف ويسترد فلوسه — مرة واحدة على الفاتورة.';
    };
    tg.addEventListener('click', e => {
      const b = e.target.closest('button[data-m]'); if (!b || b.dataset.m === window.RMODE) return;
      window.RMODE = b.dataset.m; paint();
      try { if (typeof RS !== 'undefined' && RS) { RS.mode = window.RMODE; RS.rq = {}; drawRbox() } } catch (x) { console.error(x) }
    });
    paint();
  }

  /* ---------- 2) التجار اللي بيجوا كتير: Toggle قدام كل عميل ---------- */
  const mer = $('#mer'); if (!mer) return;
  const card = document.createElement('div'); card.className = 'card'; card.id = 'mer_freq';
  card.innerHTML = '<h2>⭐ التجار اللي بيتعاملوا معايا كتير</h2>' +
    '<p class="sg" style="margin:0 0 10px">فعّل الزرار قدام أي عميل علشان يتعرّف كتاجر (الفاتورة بتطلب اسم مؤسسته ويظهر تنبيه «تاجر»). وبيتعرّف تلقائيًا كمان لما كمية صنف توصل لحد خصم التجار.</p>' +
    '<div class="g"><label>بحث (اسم / هاتف)<input id="mf_q"></label><label>العرض<select id="mf_f"><option value="all">كل العملاء</option><option value="on">التجار المعرّفين فقط</option><option value="rep">المتكررين (فاتورتين+)</option></select></label></div>' +
    '<div id="mf_s" class="sg" style="margin:8px 0"></div>' +
    '<div class="sc"><table><thead><tr><th>العميل</th><th>الهاتف</th><th>الفواتير</th><th>المشتريات</th><th>آخر فاتورة</th><th>تاجر</th></tr></thead><tbody id="mf_b"></tbody></table></div>';
  mer.appendChild(card);

  const M = () => window.__merch || null;
  const fm0 = v => { try { return fm(v) } catch (e) { return String(Math.round(+v || 0)) } };
  let LIST = [];
  function draw() {
    const m = M(); if (!m || typeof custs !== 'function') return;
    const q = $('#mf_q').value.trim().toLowerCase(), f = $('#mf_f').value, ro = document.body.classList.contains('inv-staff');
    LIST = custs().filter(c => !c.void).map(c => ({ ...c, on: !!m.of(c.name, c.phone) }));
    const total = LIST.length, onN = LIST.filter(c => c.on).length;
    let L = LIST.filter(c => (!q || String(c.name).toLowerCase().includes(q) || String(c.phone || '').includes(q)) && (f === 'all' || (f === 'on' && c.on) || (f === 'rep' && c.n >= 2)));
    L.sort((a, b) => (b.on - a.on) || (b.n - a.n) || (b.tot - a.tot));
    const shown = L.slice(0, 60);
    $('#mf_s').textContent = 'التجار المعرّفين: ' + onN + ' من ' + total + ' عميل' + (L.length > shown.length ? ' — معروض أول ' + shown.length + ' (استخدم البحث للتضييق)' : '');
    $('#mf_b').innerHTML = shown.map(c => '<tr class="' + (c.on ? 'mf-on' : '') + '"><td>' + esc(c.name) + (c.n >= 2 ? ' <span class="rtk ex">متكرر</span>' : '') + '</td><td>' + esc(c.phone || '—') + '</td><td>' + c.n + '</td><td>' + fm0(c.tot) + '</td><td>' + esc(c.last || '—') + '</td><td><label class="sw" title="' + (c.on ? 'تاجر معرّف' : 'عميل عادي') + '"><input type="checkbox" class="mf_t" data-k="' + esc(c.k) + '"' + (c.on ? ' checked' : '') + (ro ? ' disabled' : '') + '><span></span></label></td></tr>').join('') || '<tr><td colspan="6">لا يوجد عملاء</td></tr>';
  }
  card.addEventListener('input', e => { if (e.target.id === 'mf_q') draw() });
  card.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'mf_f') { draw(); return }
    if (!t.classList.contains('mf_t')) return;
    if (document.body.classList.contains('inv-staff')) { t.checked = !t.checked; return }
    const c = LIST.find(x => x.k === t.dataset.k), m = M(); if (!c || !m) return;
    const keys = m.keys(c.name, c.phone); db.merch = db.merch || {};
    if (t.checked) keys.forEach(k => { if (!db.merch[k]) db.merch[k] = { n: 'تاجر', min: 0, t: Date.now(), biz: '', manual: 1 } });
    else keys.forEach(k => { delete db.merch[k] });
    save();
    try { window.ALOG && window.ALOG((t.checked ? '🏪 تعريف تاجر: ' : '🏪 إلغاء تعريف تاجر: ') + c.name) } catch (x) { }
    try { toast(t.checked ? '✅ ' + c.name + ' اتعرّف كتاجر' : 'تم إلغاء تعريف ' + c.name + ' كتاجر') } catch (x) { }
    draw();
  });
  const nb = document.querySelector('nav button[data-t="mer"]'); if (nb) nb.addEventListener('click', () => setTimeout(draw, 0));
  draw();
})();

/* ===== ERP: جدول الراحة والعمل للكل + لوجو/ختم المحل (WebP) + فاتورة الشراء (قسم وبيانات الصنف) + تصحيح حالة السيريال ===== */
(function () {
  const $ = s => document.querySelector(s), B = document.body;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isOwner = () => !B.classList.contains('inv-adm') && !B.classList.contains('inv-staff');
  const T = m => { try { toast(m) } catch (e) { } };

  /* ---------- 1) السيريالات المباعة فعليًا (من غير الفواتير الملغاة والمرتجعة) ---------- */
  window.snSoldSet = () => {
    const S = new Set(), V = new Set((db.sales || []).filter(x => x.void).map(x => String(x.no)));
    (db.products || []).forEach(p => (p.sold || []).forEach(z => { if (!V.has(String(z.inv))) S.add(String(z.sn).toLowerCase()) }));
    (db.sales || []).forEach(x => { if (x.void) return; (x.sns || []).forEach(z => { if (!z.ret && !z.voided) S.add(String(z.sn).toLowerCase()) }) });
    return S;
  };
  /* تصحيح تلقائي (المدير بس): أي Serial مسجّل مباع وفي نفس الوقت في المخزن يتشال من المخزن */
  function heal() {
    if (!isOwner()) return;
    try {
      const S = window.snSoldSet(); let n = 0;
      (db.products || []).forEach(p => { const a = p.serials || [], b = a.filter(x => !S.has(String(x).toLowerCase())); if (b.length !== a.length) { n += a.length - b.length; p.serials = b } });
      if (n) { save(); try { window.ALOG && window.ALOG('🔧 تصحيح تلقائي: اتشال ' + n + ' Serial من المخزن لأنه مسجّل كمباع') } catch (e) { } T('🔧 تم تصحيح ' + n + ' Serial كان ظاهر في المخزن وهو مباع') }
    } catch (e) { console.error('heal', e) }
  }
  setTimeout(heal, 6000); setInterval(heal, 120000);

  /* ---------- 2) يوم الراحة وأيام العمل للكل ---------- */
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], RL = { owner: 'المدير', admin: 'أدمن', staff: 'موظف' }, RK = { owner: 0, admin: 1, staff: 2 };
  async function people() {
    const M = new Map(), hr = db.hr || {};
    const add = (id, nm, role, off) => { const o = M.get(id) || { id, nm: '', role: '', off: '' }; if (nm) o.nm = nm; if (role) o.role = role; if (off != null && off !== '') o.off = String(off); M.set(id, o) };
    Object.keys(hr).forEach(id => { const r = hr[id] || {}; if (!r.res) add(id, r.n, '', r.off) });
    try { const d = window.empData && await window.empData(); if (d) d.accounts.forEach(a => add(a.id, a.name, a.role, a.off)) } catch (e) { }
    M.forEach(o => { const p = window.presOf && window.presOf(o.id); if (p) { if (!o.nm) o.nm = p.name || ''; if (!o.role) o.role = p.role || '' } });
    return [...M.values()].filter(o => o.nm);
  }
  async function showSched() {
    const L = await people(), td = new Date().getDay();
    L.sort((a, b) => (RK[a.role] ?? 3) - (RK[b.role] ?? 3) || a.nm.localeCompare(b.nm, 'ar'));
    const d = document.createElement('dialog'); d.className = 'pop'; d.style.cssText = 'width:min(94vw,640px);max-width:94vw;max-height:88vh;overflow:auto;white-space:normal;box-sizing:border-box';
    d.innerHTML = '<h3 style="margin:0 0 8px">📅 يوم الراحة وأيام العمل — كل الشركة</h3><div class="sg" style="margin-bottom:8px">النهارده: <b>' + DAYS[td] + '</b></div><div class="sc"><table><thead><tr><th>الاسم</th><th>الوظيفة</th><th>يوم الراحة</th><th>أيام العمل</th></tr></thead><tbody>' +
      (L.map(o => { const has = o.off !== '', off = has ? +o.off : -1; return '<tr' + (off === td ? ' style="background:rgba(220,38,38,.10)"' : '') + '><td><b>' + esc(o.nm) + '</b>' + (off === td ? '<br><small>🛌 النهارده يوم راحته</small>' : '') + '</td><td>' + (RL[o.role] || '—') + '</td><td>' + (has ? '🛌 ' + DAYS[off] : 'مفيش يوم راحة محدد') + '</td><td>' + (has ? DAYS.filter((x, i) => i !== off).join('، ') : 'كل أيام الأسبوع') + '</td></tr>' }).join('') || '<tr><td colspan="4">لسه مفيش بيانات</td></tr>') +
      '</tbody></table></div><button class="btn sec" id="sch_x" style="margin-top:10px">إغلاق</button>';
    document.body.appendChild(d); d.querySelector('#sch_x').onclick = () => d.close(); d.addEventListener('close', () => d.remove()); d.showModal();
  }
  { const bar = $('#appbar'); if (bar && !$('#ab_sch')) { const b = document.createElement('button'); b.id = 'ab_sch'; b.type = 'button'; b.className = 'tb'; b.title = 'يوم الراحة وأيام العمل'; b.setAttribute('aria-label', 'جدول الراحة وأيام العمل'); b.textContent = '📅'; const sp = bar.querySelector('.ab_sp'); sp ? sp.insertAdjacentElement('beforebegin', b) : bar.appendChild(b); b.addEventListener('click', showSched) } }

  /* ---------- 3) لوجو وختم المحل: المدير بس، WebP بس ---------- */
  const WK = { logoW: '🖼️ لوجو المحل', sealW: '🔏 ختم المحل' };
  const defOf = k => { try { return k === 'logoW' ? LOGO : SEAL } catch (e) { return '' } };
  const isWebp = buf => { const u = new Uint8Array(buf, 0, 12); return String.fromCharCode(...u.slice(0, 4)) === 'RIFF' && String.fromCharCode(...u.slice(8, 12)) === 'WEBP' };
  const bc = document.createElement('div'); bc.className = 'card'; bc.id = 'brand_card';
  { const h = $('#biz_card') || $('#adm_perm') || $('#set_bk'); h ? h.insertAdjacentElement('beforebegin', bc) : ($('#set') && $('#set').appendChild(bc)) }
  let bsig = '';
  function brandDraw() {
    const own = isOwner(), S = db.set || {}, sg = own + '|' + (S.logoW || '').length + '|' + (S.sealW || '').length; if (sg === bsig) return; bsig = sg;
    bc.style.display = own ? '' : 'none'; if (!own) { bc.innerHTML = ''; return }
    bc.innerHTML = '<h2>🖼️ لوجو وختم الفاتورة <small class="sg" style="display:inline">(المدير بس)</small></h2><div class="sg">الملف لازم يكون بصيغة <b>WebP</b> (.webp) وحجمه أقل من 300 كيلوبايت. بيظهر في الفاتورة المطبوعة والـ PDF.</div><div class="g">' +
      Object.keys(WK).map(k => '<div><b>' + WK[k] + '</b><div style="margin:6px 0"><img src="' + esc(S[k] || defOf(k)) + '" alt="" style="width:96px;height:96px;object-fit:contain;border:1px solid var(--bd);border-radius:8px;background:#fff"></div><input type="file" data-bk="' + k + '" accept="image/webp,.webp" style="display:none"><button type="button" class="btn sec" data-bpick="' + k + '">📁 اختيار ملف WebP</button>' + (S[k] ? ' <button type="button" class="btn sec" data-breset="' + k + '">↩ الرجوع للأصلي</button>' : '') + '</div>').join('') + '</div>';
  }
  bc.addEventListener('click', e => {
    if (!isOwner()) { T('⛔ المدير بس يغيّر اللوجو والختم'); return }
    const p = e.target.closest('[data-bpick]'), r = e.target.closest('[data-breset]');
    if (p) { const i = bc.querySelector('input[data-bk="' + p.dataset.bpick + '"]'); if (i) i.click() }
    if (r) { const k = r.dataset.breset; if (db.set) { delete db.set[k]; save(); try { window.ALOG && window.ALOG('🖼️ رجوع ' + WK[k] + ' للأصلي') } catch (z) { } } bsig = ''; brandDraw(); T('تم الرجوع للأصلي') }
  });
  bc.addEventListener('change', async e => {
    const f = e.target; if (!f.matches || !f.matches('input[type=file][data-bk]')) return;
    const k = f.dataset.bk, file = f.files && f.files[0]; f.value = '';
    if (!isOwner()) { T('⛔ المدير بس يغيّر اللوجو والختم'); return } if (!file) return;
    if (!/\.webp$/i.test(file.name) || (file.type && file.type !== 'image/webp')) { T('⛔ الملف لازم يكون WebP (.webp) بس'); return }
    if (file.size > 300 * 1024) { T('⛔ حجم الصورة أكبر من 300 كيلوبايت — صغّرها'); return }
    let buf; try { buf = await file.arrayBuffer() } catch (z) { T('⛔ تعذّر قراءة الملف'); return }
    if (buf.byteLength < 12 || !isWebp(buf)) { T('⛔ الملف ده مش WebP حقيقي'); return }
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(''); fr.readAsDataURL(new Blob([buf], { type: 'image/webp' })) });
    if (!url) { T('⛔ تعذّر قراءة الملف'); return }
    db.set = db.set || {}; db.set[k] = url; save(); try { window.ALOG && window.ALOG('🖼️ تغيير ' + WK[k]) } catch (z) { } bsig = ''; brandDraw(); T('✅ تم تحديث ' + WK[k])
  });
  brandDraw(); setInterval(brandDraw, 2000);

  /* ---------- 4) فاتورة الشراء: فلتر القسم + بيانات الصنف الموجود ---------- */
  const pur = $('#pur');
  if (pur) {
    let secF = '', last = { c: '', z: '', sp: '' };
    const prod = () => { const s = document.getElementById('pu_p'); return s ? (db.products || []).find(p => String(p.id) === s.value) : null };
    const refill = () => { const sel = document.getElementById('pu_p'); if (!sel) return; const keep = sel.value, L = (db.products || []).filter(p => !secF || p.sec === secF); sel.innerHTML = L.map(p => '<option value="' + p.id + '">' + esc(p.sec) + ' — ' + esc(p.name) + ' (' + p.qty + ')</option>').join('') + '<option value="__new__">➕ صنف جديد…</option>'; if ([...sel.options].some(o => o.value === keep)) sel.value = keep };
    const showInfo = pf => {
      const box = document.getElementById('pu_pinfo'), sel = document.getElementById('pu_p'); if (!box || !sel) return; const p = prod();
      if (!p) { box.style.display = 'none'; if (sel.value === '__new__' && secF) { const ns = document.getElementById('pu_nsec'); if (ns && !ns.value) ns.value = secF } return }
      const sz = typeof szOf === 'function' ? szOf(p) : (p.size || 0), f = typeof fm === 'function' ? fm : x => x;
      box.style.display = ''; box.innerHTML = '📦 <b>' + esc(p.name) + '</b> — القسم: ' + esc(p.sec) + (p.brand ? ' — البراند: ' + esc(p.brand) : '') + (p.model ? ' — الموديل: ' + esc(p.model) : '') + (sz > 0 ? ' — المقاس: ' + sz + ' بوصة' : '') + '<br>الكمية الحالية: <b>' + p.qty + '</b> — آخر تكلفة: <b>' + f(p.cost || 0) + '</b> — سعر البيع: <b>' + f(p.price || 0) + '</b>' + ((p.serials || []).length ? ' — Serial في المخزن: ' + p.serials.length : '') + (p.specs ? '<br>📝 ' + esc(p.specs) : '');
      if (pf) {
        const c = document.getElementById('pu_c'), z = document.getElementById('pu_z'), sp = document.getElementById('pu_spec');
        if (c && (c.value === '' || c.value === last.c) && p.cost > 0) { c.value = p.cost; last.c = String(p.cost) }
        if (z && (z.value === '' || z.value === last.z) && sz > 0) { z.value = sz; last.z = String(sz) }
        if (sp && (sp.value === '' || sp.value === last.sp) && p.specs) { sp.value = p.specs; last.sp = p.specs }
      }
    };
    const enh = () => {
      const sel = document.getElementById('pu_p'); if (!sel || document.getElementById('pu_secf')) return; const lab = sel.closest('label'), g = lab && lab.closest('.g'); if (!lab || !g) return;
      const cur = prod(); if (cur && secF && cur.sec !== secF) secF = cur.sec;
      const secs = [...new Set((db.products || []).map(p => p.sec).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), sl = document.createElement('label');
      sl.innerHTML = 'القسم<select id="pu_secf"><option value="">كل الأقسام</option>' + secs.map(x => '<option value="' + esc(x) + '"' + (x === secF ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>';
      lab.insertAdjacentElement('beforebegin', sl);
      const info = document.createElement('div'); info.id = 'pu_pinfo'; info.className = 'ci'; info.style.cssText = 'margin-top:8px;line-height:1.9;display:none'; g.insertAdjacentElement('afterend', info);
      refill(); showInfo(false);
    };
    pur.addEventListener('change', e => {
      const id = e.target.id;
      if (id === 'pu_secf') { secF = e.target.value; refill(); showInfo(true); const s = document.getElementById('pu_p'); if (s) s.dispatchEvent(new Event('change', { bubbles: true })) }
      else if (id === 'pu_p') showInfo(true);
    });
    let busy = false; new MutationObserver(() => { if (busy) return; busy = true; try { enh() } catch (e) { console.error(e) } setTimeout(() => { busy = false }, 0) }).observe(pur, { childList: true, subtree: true });
    try { enh() } catch (e) { }
  }
})();
