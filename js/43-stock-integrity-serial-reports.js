/* ===== [v7] سلامة المخزن + محاسبة + تقارير Serial ===== */
(function () {
  const $ = s => document.querySelector(s), R = n => Math.round((+n || 0) * 100) / 100;
  const trk = p => !/كابل/.test(p.sec || '') && (p.serials || []).length > 0;
  const links = p => { const s = db.sales.filter(x => (x.items || []).some(i => i.pid == p.id)).length, u = (db.pur || []).filter(x => x.items.some(i => i.pid == p.id)).length; return { s, u, sn: (p.sold || []).length + (p.dead || []).length, ser: (p.serials || []).length } };
  /* تعديل الكمية: ممنوع لو الصنف عليه Serials، وتأكيد لو لأ */
  document.addEventListener('change', e => {
    const t = e.target; if (!t.matches || !t.matches('#st [data-f="qty"]')) return;
    const p = db.products.find(x => x.id == t.dataset.id); if (!p) return;
    if (trk(p)) { e.stopImmediatePropagation(); t.value = p.qty; toast('⛔ كمية "' + p.name + '" مربوطة بـ ' + p.serials.length + ' Serial — عدّلها من زر 🔢 (إضافة/حذف Serial) مش من الكمية'); return }
    if (+t.value < p.qty && links(p).s && !confirm('الصنف ده اتباع في ' + links(p).s + ' فاتورة. تقليل الكمية يدويًا بيبوّظ تطابق المخزن مع الفواتير — تستخدم مرتجع مشتريات/استبدال بدل كده. تكمل برضو؟')) { e.stopImmediatePropagation(); t.value = p.qty }
  }, true);
  /* بعد تعديل الـ Serials: الكمية = عدد الـ Serials */
  $('#st').addEventListener('click', e => { const b = e.target.closest('[data-sn]'); if (!b) return; setTimeout(() => { const p = db.products.find(x => x.id == b.dataset.sn); if (p && trk(p) && p.qty !== p.serials.length) { const d = p.serials.length - p.qty; p.qty = p.serials.length; lg(p, d, 'مطابقة مع عدد الـ Serials'); save(); drawStock(); toast('الكمية اتظبطت على عدد الـ Serials (' + p.qty + ')') } }, 0) });
  /* تعديل الاسم يحدّث المقاس لو الاسم فيه "N بوصة" */
  $('#st').addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.f === 'name') { const p = db.products.find(x => x.id == t.dataset.id), m = p && /(\d+(?:\.\d+)?)\s*بوصة/.exec(p.name); if (m && +m[1] !== +p.size) { p.size = +m[1]; save(); drawStock() } } });
  /* حذف صنف/قسم: ممنوع لو مرتبط بفواتير أو كمية أو Serials */
  document.addEventListener('click', e => {
    const d = e.target.closest && e.target.closest('#st [data-del]'), md = e.target.closest && e.target.closest('#m_del'); let P = [];
    if (d) { const p = db.products.find(x => x.id == d.dataset.del); if (p) P = [p] } else if (md) P = db.products.filter(p => p.sec === $('#m_sec').value); else return;
    const bad = P.map(p => ({ p, l: links(p) })).find(x => x.p.qty > 0 || x.l.s || x.l.u || x.l.sn || x.l.ser);
    if (bad) { const l = bad.l, why = [bad.p.qty > 0 ? 'كمية ' + bad.p.qty : '', l.s ? l.s + ' فاتورة بيع' : '', l.u ? l.u + ' فاتورة شراء' : '', l.ser + l.sn ? (l.ser + l.sn) + ' Serial' : ''].filter(Boolean).join('، '); if (!confirm('⚠️ "' + bad.p.name + '" مرتبط بـ: ' + why + (P.length > 1 ? '\n(وفي القسم ' + P.length + ' صنف)' : '') + '\nهتحذف برضه؟ الفواتير القديمة هتفضل زي ما هي.')) { e.stopImmediatePropagation(); e.preventDefault() } }
  }, true);
  /* كسور في المقاس */
  document.querySelectorAll('#s_size,#pu_nz').forEach(i => i.step = 'any');
  { const _ds = drawStock; drawStock = function () { _ds.apply(this, arguments); document.querySelectorAll('#st [data-f="size"]').forEach(i => i.step = 'any');
    document.querySelectorAll('#st [data-f="qty"]').forEach(i => { const p = db.products.find(x => x.id == i.dataset.id); if (p && trk(p) && p.qty !== p.serials.length) { i.style.outline = '2px solid #dc2626'; i.title = 'الكمية (' + p.qty + ') مش مطابقة لعدد الـ Serials (' + p.serials.length + ')' } else if (p && trk(p)) { i.readOnly = true; i.title = 'مربوطة بالـ Serials — عدّل من زر 🔢' } }) } }
  /* ===== صفحات جديدة ===== */
  const nav = $('nav'), host = $('#pur');
  nav.insertAdjacentHTML('beforeend', '<button data-t="acc">📒 المحاسبة</button><button data-t="snr">🔢 تقارير Serial</button>');
  host.insertAdjacentHTML('afterend', '<div id="acc" class="sec-p"></div><div id="snr" class="sec-p"></div>');
  const st = document.createElement('style'); st.textContent = 'body.inv-adm.hp-rep nav button[data-t=acc],body.inv-adm.hp-rep nav button[data-t=snr],body.inv-adm.hp-rep #acc,body.inv-adm.hp-rep #snr{display:none!important}'; document.head.appendChild(st);
  nav.querySelectorAll('button[data-t=acc],button[data-t=snr]').forEach(b => b.onclick = () => { nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.sec-p').forEach(s => s.classList.toggle('on', s.id === b.dataset.t)); (b.dataset.t === 'acc' ? drawAcc : drawSnr)() });
  /* ----- المحاسبة: القيود بتتولّد من الفواتير والمشتريات والمصروفات ----- */
  const A = { cash: 'النقدية والتحويلات', ar: 'العملاء (مدينون)', inv: 'المخزون', ap: 'الموردين (دائنون)', tax: 'ضريبة مستحقة', cap: 'رأس المال وتسويات افتتاحية', rev: 'إيرادات المبيعات', cogs: 'تكلفة البضاعة المباعة', gift: 'تكلفة الهدايا' };
  const TY = { a: ['cash', 'ar', 'inv'], l: ['ap', 'tax'], e: ['cap'], r: ['rev'], x: ['cogs', 'gift'] };
  function entries() {
    const E = [], add = (d, ref, desc, l) => { l = l.filter(z => Math.abs(z[1]) > 0.004).map(([a, v]) => v >= 0 ? [a, R(v), 0] : [a, 0, R(-v)]); if (l.length) E.push({ d: String(d), ref, desc, l }) };
    db.sales.filter(s => !s.void).forEach(s => {
      const it = s.items || [], cg = it.filter(i => i.gift).reduce((a, i) => a + i.qty * i.cost, 0), cn = it.filter(i => !i.gift).reduce((a, i) => a + i.qty * i.cost, 0), p = pd(s);
      add(s.date, (s.ret ? s.kind : 'فاتورة') + ' #' + s.no, (s.ret ? s.kind + ' على #' + s.ref + ' — ' : 'بيع — ') + s.cust, [['cash', p], ['ar', s.total - p], ['rev', -(s.total - (s.tax || 0))], ['tax', -(s.tax || 0)]]);
      add(s.date, 'تكلفة #' + s.no, 'تكلفة البضاعة — ' + s.cust, [['cogs', cn], ['gift', cg], ['inv', -(cn + cg)]]);
    });
    (db.pur || []).forEach(u => { add(u.date, 'شراء #' + u.no, 'شراء من ' + (u.supName || ''), [['inv', u.total], ['cash', -u.paid], ['ap', -(u.total - u.paid)]]); (u.rets || []).forEach(r => add(r.date, 'مرتجع شراء #' + u.no, 'مرتجع للمورد ' + (u.supName || ''), [['ap', r.amt], ['inv', -r.amt]])) });
    (db.sup || []).forEach(s => (s.pays || []).forEach(z => add(z.date, 'دفعة مورد', 'دفعة للمورد ' + s.name, [['ap', z.amt], ['cash', -z.amt]])));
    (db.expenses || []).forEach(x => add(x.date, 'مصروف', x.type + (x.note ? ' — ' + x.note : ''), [['x:' + x.type, x.amount], ['cash', -x.amount]]));
    const stock = db.products.reduce((a, p) => a + p.qty * (p.cost || 0), 0), led = E.reduce((a, e) => a + e.l.reduce((b, z) => b + (z[0] === 'inv' ? z[1] - z[2] : 0), 0), 0);
    add(ymd(new Date()), 'تسوية', 'رصيد افتتاحي/تسوية المخزون ليطابق قيمة المخزن الفعلية', [['inv', stock - led], ['cap', -(stock - led)]]);
    return E;
  }
  const an = a => a.startsWith('x:') ? 'مصروف: ' + a.slice(2) : A[a];
  /* ===== رواتب الشهر ===== */
    { const host = document.getElementById('acc'); const draw = () => { if (!host || !host.firstChild || host.querySelector('#payroll')) return;
        const m = ymd(new Date()).slice(0, 7), L = Object.entries(db.hr || {}).filter(([, h]) => +h.sal > 0 && !h.res);
        const paid = id => db.expenses.filter(x => x.emp === id && String(x.date).slice(0, 7) === m).reduce((a, x) => a + x.amount, 0);
        const d = document.createElement('div'); d.className = 'card'; d.id = 'payroll';
        d.innerHTML = '<h2>💵 رواتب الشهر</h2>' + (L.length ? '<div class="sc"><table><thead><tr><th>الموظف</th><th>الراتب</th><th>المصروف</th><th>المتبقي</th><th></th></tr></thead><tbody>' + L.map(([id, h]) => { const p = paid(id), r = Math.max(0, +h.sal - p); return '<tr><td>' + esc(h.n || '') + '</td><td>' + fm(+h.sal) + '</td><td>' + fm(p) + '</td><td>' + fm(r) + '</td><td>' + (r ? '<button class="sb" data-pe="' + esc(id) + '">صرف</button>' : '✅') + '</td></tr>' }).join('') + '</tbody></table></div>' : '<div class="sg">اكتب راتب كل موظف من صفحة الموظفين علشان يظهر هنا.</div>');
        d.onclick = e => { const id = e.target.dataset.pe; if (!id) return; const h = db.hr[id], max = +h.sal - paid(id), v = +prompt('المبلغ المصروف لـ ' + h.n, max); if (!(v > 0) || v > max) { if (v) toast('المبلغ لازم ميزيدش عن المتبقي'); return }
          db.expenses.push({ id: Date.now(), date: ymd(new Date()), type: 'عمالة', amount: v, note: 'راتب ' + h.n, emp: id }); save(); toast('تم صرف الراتب'); drawAcc() };
        host.prepend(d) };
      if (host) new MutationObserver(draw).observe(host, { childList: true }) }
    function drawAcc() {
    const E = entries(), T = {}; E.forEach(e => e.l.forEach(([a, d, c]) => { const t = T[a] = T[a] || { d: 0, c: 0 }; t.d += d; t.c += c }));
    const bal = a => T[a] ? T[a].d - T[a].c : 0, ex = Object.keys(T).filter(a => a.startsWith('x:')), rev = -bal('rev'), cogs = bal('cogs') + bal('gift'), exp = ex.reduce((s, a) => s + bal(a), 0), ni = rev - cogs - exp;
    const sh = Object.keys(T).sort(), td = sh.reduce((a, k) => a + T[k].d, 0), tc = sh.reduce((a, k) => a + T[k].c, 0), r = n => '<td>' + (n ? fm(R(n)) : '') + '</td>';
    const mo = ($('#ac_m') || {}).value || '', J = E.filter(e => !mo || e.d.slice(0, 7) === mo).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 200);
    $('#acc').innerHTML = '<div class="card"><h2>📒 المحاسبة <small class="sg" style="display:inline">(القيود بتتولّد تلقائيًا من الفواتير والمشتريات والمصروفات)</small></h2><div class="kp"><div class="k"><small>صافي الربح (بعد المصاريف)</small><b class="' + (ni >= 0 ? 'pos' : 'low') + '">' + fm(R(ni)) + '</b></div><div class="k"><small>ميزان المراجعة</small><b class="' + (Math.abs(td - tc) < 0.05 ? 'pos' : 'low') + '">' + (Math.abs(td - tc) < 0.05 ? 'متزن ✓' : 'غير متزن') + '</b></div></div></div>' +
      '<div class="card"><h2>⚖️ ميزان المراجعة</h2><div class="sc"><table><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th></tr></thead><tbody>' + sh.map(k => '<tr><td>' + esc(an(k)) + '</td>' + r(T[k].d) + r(T[k].c) + '</tr>').join('') + '<tr><td><b>الإجمالي</b></td><td><b>' + fm(R(td)) + '</b></td><td><b>' + fm(R(tc)) + '</b></td></tr></tbody></table></div></div>' +
      '<div class="card"><h2>📈 قائمة الدخل</h2><div class="sc"><table><tbody><tr><td>إيرادات المبيعات (بعد الخصم وصافي المرتجع)</td><td>' + fm(R(rev)) + '</td></tr><tr><td>تكلفة البضاعة المباعة والهدايا</td><td>(' + fm(R(cogs)) + ')</td></tr><tr><td><b>مجمل الربح</b></td><td><b>' + fm(R(rev - cogs)) + '</b></td></tr>' + ex.map(a => '<tr><td>' + esc(an(a)) + '</td><td>(' + fm(R(bal(a))) + ')</td></tr>').join('') + '<tr><td><b>صافي الربح</b></td><td><b class="' + (ni >= 0 ? 'pos' : 'low') + '">' + fm(R(ni)) + '</b></td></tr></tbody></table></div></div>' +
      '<div class="card"><h2>🏦 الميزانية العمومية</h2><div class="sc"><table><thead><tr><th>الأصول</th><th></th><th>الخصوم وحقوق الملكية</th><th></th></tr></thead><tbody><tr><td>' + A.cash + '</td><td>' + fm(R(bal('cash'))) + '</td><td>' + A.ap + '</td><td>' + fm(R(-bal('ap'))) + '</td></tr><tr><td>' + A.ar + '</td><td>' + fm(R(bal('ar'))) + '</td><td>' + A.tax + '</td><td>' + fm(R(-bal('tax'))) + '</td></tr><tr><td>' + A.inv + '</td><td>' + fm(R(bal('inv'))) + '</td><td>' + A.cap + '</td><td>' + fm(R(-bal('cap'))) + '</td></tr><tr><td></td><td></td><td>صافي الربح</td><td>' + fm(R(ni)) + '</td></tr><tr><td><b>إجمالي الأصول</b></td><td><b>' + fm(R(bal('cash') + bal('ar') + bal('inv'))) + '</b></td><td><b>إجمالي الخصوم وحقوق الملكية</b></td><td><b>' + fm(R(-bal('ap') - bal('tax') - bal('cap') + ni)) + '</b></td></tr></tbody></table></div></div>' +
      '<div class="card"><h2>📓 قيود اليومية</h2><label>الشهر<input type="month" id="ac_m" value="' + mo + '"></label><div class="sc"><table><thead><tr><th>التاريخ</th><th>المرجع</th><th>البيان</th><th>الحساب</th><th>مدين</th><th>دائن</th></tr></thead><tbody>' + J.map(e => e.l.map((z, i) => '<tr>' + (i ? '<td></td><td></td><td></td>' : '<td>' + esc(e.d) + '</td><td>' + esc(e.ref) + '</td><td>' + esc(e.desc) + '</td>') + '<td>' + esc(an(z[0])) + '</td>' + r(z[1]) + r(z[2]) + '</tr>').join('')).join('') + '</tbody></table></div><div class="sg">بيعرض آخر 200 قيد.</div></div>';
  }
  $('#acc').addEventListener('change', e => { if (e.target.id === 'ac_m') drawAcc() });
  /* ----- تقارير Serial ----- */
  function drawSnr() {
    const M = new Map(), g = s => { const k = String(s).toLowerCase(); if (!M.has(k)) M.set(k, { sn: s, name: '', st: '', buy: '', sale: '', ret: '' }); return M.get(k) };
    (db.pur || []).forEach(u => u.items.forEach(i => (i.sers || []).forEach(s => { const r = g(s); r.name = i.name; r.buy = 'شراء #' + u.no + ' — ' + (u.supName || '') + ' — ' + u.date })));
    db.sales.forEach(x => (x.sns || []).forEach(z => { if (x.ret && z.ret) return; const r = g(z.sn); r.name = r.name || z.name || ''; r.sale = 'فاتورة #' + x.no + ' — ' + x.cust + ' — ' + x.date + (x.void ? ' (ملغاة)' : ''); if (z.ret) r.ret = (z.dmg ? 'مرتجع تالف' : 'مرتجع للمخزن') + ' #' + z.ret }));
    const inS = new Set(), dead = new Set();
    db.products.forEach(p => { (p.serials || []).forEach(s => { const r = g(s); r.name = p.name; inS.add(String(s).toLowerCase()) }); (p.sold || []).forEach(z => { const r = g(z.sn); r.name = r.name || p.name; r.sale = r.sale || 'فاتورة #' + z.inv + ' — ' + (z.cust || '') + ' — ' + z.date }); (p.dead || []).forEach(z => { g(z.sn).name = g(z.sn).name || p.name; dead.add(String(z.sn).toLowerCase()) }) });
    const SO = window.snSoldSet ? window.snSoldSet() : new Set(); M.forEach((r, k) => { r.st = dead.has(k) ? 'تالف' : SO.has(k) ? 'اتباع' : inS.has(k) ? 'في المخزن' : r.sale ? 'اتباع' : 'غير معروف' });
    const f = ($('#sr_f') || {}).value || '', q = (($('#sr_q') || {}).value || '').trim().toLowerCase(), all = [...M.values()], c = s => all.filter(r => r.st === s).length;
    const L = all.filter(r => (!f || r.st === f) && (!q || (window.SNQ ? window.SNQ(q, r) : (r.sn + ' ' + r.name + ' ' + r.buy + ' ' + r.sale).toLowerCase().includes(q)))).slice(0, 300);
    $('#snr').innerHTML = '<div class="card"><h2>🏷️ تقارير الـ Serial</h2><div class="kp"><div class="k"><small>الإجمالي</small><b>' + all.length + '</b></div><div class="k"><small>في المخزن</small><b>' + c('في المخزن') + '</b></div><div class="k"><small>اتباع</small><b>' + c('اتباع') + '</b></div><div class="k"><small>تالف</small><b>' + c('تالف') + '</b></div></div><div class="g"><label>الحالة<select id="sr_f"><option value="">الكل</option>' + ['في المخزن', 'اتباع', 'تالف', 'غير معروف'].map(x => '<option' + (x === f ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label>بحث في أي مكان (Serial / صنف / عميل / مورد / فاتورة)<input id="sr_q" value="' + esc(q) + '"></label></div><div class="sc"><table><thead><tr><th>Serial</th><th>الصنف</th><th>الحالة</th><th>الشراء</th><th>البيع</th><th>المرتجع</th></tr></thead><tbody>' + (L.map(r => '<tr><td>' + esc(r.sn) + '</td><td>' + esc(r.name) + '</td><td>' + r.st + '</td><td>' + esc(r.buy) + '</td><td>' + esc(r.sale) + '</td><td>' + esc(r.ret) + '</td></tr>').join('') || '<tr><td colspan="6">لا توجد نتائج</td></tr>') + '</tbody></table></div><div class="sg">بيعرض أول 300 نتيجة — استخدم البحث للتحديد.</div></div>';
    const qi = $('#sr_q'); if (qi && q) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length) }
  }
  $('#snr').addEventListener('input', e => { if (e.target.id === 'sr_q') drawSnr() }); $('#snr').addEventListener('change', e => { if (e.target.id === 'sr_f') drawSnr() });
  window.drawAcc = drawAcc; window.drawSnr = drawSnr;
})();
