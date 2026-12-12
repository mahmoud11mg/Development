/* ===== [تعديلات] هدف المكسب + حدود الاستبدال/المرتجع + قواعد محاسبية ===== */
(function () {
  const $ = s => document.querySelector(s), A = x => window.ALOG && window.ALOG(x);
  /* ---- حدود الاستبدال والمرتجع من الإعدادات ---- */
  const LIM = () => { const s = db.set || {}, g = (k, d) => { const n = Math.floor(+s[k]); return n >= 1 && n <= 50 ? n : d }; return { exInv: g('exInv', 3), exCus: g('exCus', 4), rtInv: g('rtInv', 1), rtCus: g('rtCus', 3) } };
  const syncLim = () => { try { RETMAX = LIM().rtInv } catch (e) { } };
  setInterval(syncLim, 1000); syncLim();
  window.limFill = () => { const l = LIM(), s = db.set || {}; [['st_exinv', 'exInv'], ['st_excus', 'exCus'], ['st_rtinv', 'rtInv'], ['st_rtcus', 'rtCus']].forEach(([i, k]) => { const e = $('#' + i); if (e && document.activeElement !== e) e.value = l[k] }); const t = $('#st_tgt'); if (t && document.activeElement !== t) t.value = s.tgt || '' };
  window.limSave = () => {
    db.set = db.set || {}; const g = (i, d) => { const n = Math.floor(+$('#' + i).value); return n >= 1 && n <= 50 ? n : d };
    const o = LIM(); db.set.exInv = g('st_exinv', o.exInv); db.set.exCus = g('st_excus', o.exCus); db.set.rtInv = g('st_rtinv', o.rtInv); db.set.rtCus = g('st_rtcus', o.rtCus); db.set.tgt = Math.max(0, +$('#st_tgt').value || 0); syncLim();
    A('⚙️ حفظ حدود الاستبدال/المرتجع: استبدال ' + db.set.exInv + '/فاتورة و ' + db.set.exCus + '/عميل — مرتجع ' + db.set.rtInv + '/فاتورة و ' + db.set.rtCus + '/عميل')
  };
  const cnt = s => { const m = ymd(new Date()).slice(0, 7), h = custHist(s).filter(r => String(r.date).slice(0, 7) === m), st = rStat(s); return { exI: st.ex.length, rtI: st.rt.length, exC: h.filter(r => r.kind === 'استبدال').length, rtC: h.filter(r => r.kind === 'مرتجع').length } };
  { const _r = rCommit; rCommit = function () {
    if (RS && RS.s) { const l = LIM(), c = cnt(RS.s), ex = RS.mode === 'exch', w = ex ? 'استبدال' : 'مرتجع', ci = ex ? c.exI : c.rtI, cc = ex ? c.exC : c.rtC, li = ex ? l.exInv : l.rtInv, lc = ex ? l.exCus : l.rtCus;
      if (ci >= li) { toast('⛔ الفاتورة دي وصلت الحد الأقصى لل' + w + ' (' + ci + '/' + li + ') من الإعدادات'); return }
      if (cc >= lc) { toast('⛔ العميل ده وصل الحد الأقصى لل' + w + ' (' + cc + '/' + lc + ') من الإعدادات'); return } }
    const n = db.sales.length, r = _r.apply(this, arguments); if (db.sales.length > n) { const x = db.sales[db.sales.length - 1]; A('🔁 ' + x.kind + ' رقم ' + x.no + ' على فاتورة ' + x.ref + ' — ' + x.cust + ' — ' + fm(x.total)) } return r } }
  function limBox() {
    const card = $('#rbox .card'); if (!card || $('#limbox') || !RS || !RS.s) return; const l = LIM(), c = cnt(RS.s), r = (u, m) => '<b class="' + (m - u <= 0 ? 'low' : 'pos') + '">' + u + '/' + m + ' — باقي ' + Math.max(0, m - u) + '</b>';
    card.insertAdjacentHTML('afterbegin', '<div id="limbox" class="ci" style="margin-bottom:10px;line-height:2">📏 <b>الحدود (من الإعدادات — بتتصفّر أول كل شهر)</b><br>🔁 استبدال — على الفاتورة: ' + r(c.exI, l.exInv) + ' | على العميل: ' + r(c.exC, l.exCus) + '<br>↩ مرتجع — على الفاتورة: ' + r(c.rtI, l.rtInv) + ' | على العميل: ' + r(c.rtC, l.rtCus) + '</div>')
  }
  { const rb = $('#rbox'); if (rb) new MutationObserver(() => { try { limBox() } catch (e) { } }).observe(rb, { childList: true }) }
  /* عمود الاستبدال/المرتجع في صفحة العملاء */
  function cusCol() {
    const tb = $('#t_cus'); if (!tb) return; const th = tb.closest('table').querySelector('thead tr'); if (th && !th.querySelector('.limh')) th.insertAdjacentHTML('beforeend', '<th class="limh">استبدال / مرتجع (الشهر ده)</th>');
    const l = LIM(); tb.querySelectorAll('tr').forEach(tr => { if (tr.querySelector('.limc') || tr.cells.length < 4) return; const k = kOf({ cust: tr.cells[0].textContent.trim(), phone: tr.cells[1].textContent.trim() }), R = db.sales.filter(r => r.ret && !r.void && kOf(r) === k && String(r.date).slice(0, 7) === ymd(new Date()).slice(0, 7)), x = R.filter(r => r.kind === 'استبدال').length, y = R.filter(r => r.kind === 'مرتجع').length;
      tr.insertAdjacentHTML('beforeend', '<td class="limc">🔁 ' + x + '/' + l.exCus + ' (باقي ' + Math.max(0, l.exCus - x) + ')<br>↩ ' + y + '/' + l.rtCus + ' (باقي ' + Math.max(0, l.rtCus - y) + ')</td>') })
  }
  { const tb = $('#t_cus'); if (tb) new MutationObserver(() => { try { cusCol() } catch (e) { } }).observe(tb, { childList: true }) }

  /* ---- شريط هدف المكسب (ثابت داخل التقارير) ---- */
  function tgtBar() {
    const rep = $('#rep'); if (!rep) return; let b = $('#tgtbar'); if (!b) { b = document.createElement('div'); b.id = 'tgtbar'; rep.prepend(b) }
    b.style.cssText = 'position:sticky;top:' + (($('#topbar') || {}).offsetHeight || 0) + 'px;z-index:40;background:var(--card,var(--bg));border:2px solid var(--pr,#2563eb);border-radius:12px;padding:10px 14px;margin-bottom:10px;line-height:1.9;box-shadow:0 4px 14px rgba(0,0,0,.18)';
    const today = ymd(new Date()), mon = today.slice(0, 7), S = db.sales.filter(s => !s.void), k = pricing(), man = +(db.set || {}).tgt > 0, m = man ? +db.set.tgt : (k.ok ? k.need : 0);
    if (!(m > 0)) { b.innerHTML = '🎯 <b>هدف المكسب:</b> مش متحدد — اكتبه من الإعدادات (هدف المكسب الشهري) أو املا حسبة التسعير في المخزن.'; return }
    const dim = new Date(+mon.slice(0, 4), +mon.slice(5, 7), 0).getDate(), dt = m / dim, mp = agg(S.filter(s => s.date.slice(0, 7) === mon)).pr, dp = agg(S.filter(s => s.date === today)).pr, ex = monthExp(mon);
    const line = (nm, p, t, w) => { const ok = p >= t, pc = Math.max(0, Math.min(100, p / t * 100)); return '<div>' + (ok ? '✅' : '🎯') + ' مكسبك لحد الآن ' + w + ': <b class="' + (p >= 0 ? 'pos' : 'low') + '">' + fm(p) + '</b> من ' + fm(t) + ' ج.م — ' + (ok ? '<b class="pos">حققت ' + nm + ' 🎉 (زيادة ' + fm(p - t) + ')</b>' : '<b class="low">باقي ' + fm(t - p) + ' على التحقيق</b>') + '<div style="height:7px;border-radius:5px;background:rgba(127,127,127,.25);margin-top:3px"><div style="height:7px;border-radius:5px;width:' + pc + '%;background:' + (ok ? '#16a34a' : '#f59e0b') + '"></div></div></div>' };
    b.innerHTML = line('مكسب الشهر', mp, m, 'في الشهر ده') + '<div style="height:6px"></div>' + line('مكسب اليوم', dp, dt, 'النهاردة') + '<div class="sg" style="margin:6px 0 0">المكسب بعد الخصم وقبل المصاريف' + (man ? '' : ' (الهدف = المصاريف الشهرية + رأس المال ÷ المدة)') + ' — هدف اليوم = هدف الشهر ÷ ' + dim + ' يوم. بعد المصاريف الفعلية (' + fm(ex) + '): <b class="' + (mp - ex >= 0 ? 'pos' : 'low') + '">' + fm(mp - ex) + '</b></div>';
    const key = 'inv_tg_' + mon; if (mp >= m && localStorage.getItem(key) !== '1') { try { localStorage.setItem(key, '1'); window.playSound && window.playSound('success') } catch (e) { } }
  }
  { const rep = $('#rep'); if (rep) new MutationObserver(() => { try { if (!$('#tgtbar') || $('#tgtbar') !== rep.firstElementChild) tgtBar() } catch (e) { } }).observe(rep, { childList: true });
    ['#k_mon', '#k_day', '#t_mon'].forEach(i => { const e = $(i); if (e) new MutationObserver(() => { try { tgtBar() } catch (x) { } }).observe(e, { childList: true }) }); setInterval(() => { try { if (rep && rep.classList.contains('on')) tgtBar() } catch (e) { } }, 4000) }
  document.querySelector('nav button[data-t="rep"]').addEventListener('click', () => setTimeout(() => { try { tgtBar() } catch (e) { } }, 60));

  /* ---- قواعد محاسبية قبل حفظ أي فاتورة ---- */
  function accErr() {
    const t = totals(), td = ymd(new Date()), dv = $('#date').value || td, items = rows.filter(r => r.pid && db.products.some(x => x.id == r.pid));
    if (dv > td) return '⛔ تاريخ الفاتورة في المستقبل';
    if (t.disc > t.sub + 0.001) return '⛔ الخصم (' + fm(t.disc) + ') أكبر من إجمالي الفاتورة (' + fm(t.sub) + ')';
    if (t.taxp > 100) return '⛔ نسبة الضريبة أكبر من 100%';
    const pv = $('#paid').value; if (pv !== '' && +pv < 0) return '⛔ المدفوع لا يمكن أن يكون بالسالب';
    if (pv !== '' && +pv > t.total + 0.001) return '⛔ المدفوع (' + fm(+pv) + ') أكبر من إجمالي الفاتورة (' + fm(t.total) + ')';
    for (const r of items) { if (isM(db.products.find(x => x.id == r.pid)) ? !(+r.qty > 0) : (!Number.isInteger(+r.qty) || +r.qty < 1)) return '⛔ الكمية لازم تكون رقم صحيح 1 أو أكتر'; if (!r.gift && !(+r.price > 0)) return '⛔ سعر البيع لازم يكون أكبر من صفر' }
    { const ph = ($('#phone').value || '').replace(/\D/g, ''); if (ph && !/^(20|0)?1[0125]\d{8}$/.test(ph) && !confirm('⚠️ رقم الهاتف شكله غلط (' + ph + '). تحفظ برضو؟')) return 'تم إلغاء الحفظ — راجع رقم الهاتف' }
    const cost = items.reduce((a, r) => { const p = db.products.find(x => x.id == r.pid); return a + (p ? r.qty * (+p.cost || 0) : 0) }, 0);
    if (items.some(r => { const p = db.products.find(x => x.id == r.pid); return p && !r.gift && !(+p.cost > 0) }) && !confirm('⚠️ فيه صنف مالوش سعر تكلفة في المخزن — المكسب هيطلع غلط. تحفظ برضو؟')) return 'تم إلغاء الحفظ — حدّد التكلفة الأول';
    if (t.sub > 0 && t.net < cost - 0.001 && !confirm('⚠️ الفاتورة دي بخسارة (' + fm(cost - t.net) + ' ج.م). تحفظ برضو؟')) return 'تم إلغاء الحفظ (فاتورة بخسارة)';
    if (dv.slice(0, 7) < td.slice(0, 7) && !confirm('⚠️ تاريخ الفاتورة في شهر فات (' + dv + ') وده هيغيّر تقرير الشهر ده. متأكد؟')) return 'تم إلغاء الحفظ';
    return ''
  }
  { const _c = commit0; commit0 = async function () { const e = accErr(); if (e) { toast(e); return null } const r = await _c.apply(this, arguments); if (r && r.no) A('🧾 حفظ فاتورة رقم ' + r.no + ' — ' + r.cust + ' — ' + fm(r.total)); return r } }
  /* منع قيم سالبة في تعديل المخزن */
  document.addEventListener('change', e => { const t = e.target; if (t && t.matches && t.matches('#st [data-f="qty"],#st [data-f="cost"],#st [data-f="price"]') && (+t.value < 0 || t.value === '')) { e.stopImmediatePropagation(); const p = db.products.find(x => x.id == t.dataset.id); if (p) t.value = p[t.dataset.f]; toast('⛔ القيمة لازم تكون صفر أو أكبر') } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#e_add'); if (b) { const d = $('#e_date').value; if (d && d > ymd(new Date())) { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ تاريخ المصروف في المستقبل') } } }, true);

  /* ---- الحدود بتتصفّر أول كل شهر ---- */
  { const _rs = rStat; rStat = function (s) { const o = _rs.call(this, s), m = ymd(new Date()).slice(0, 7), R = recsOf(s).filter(r => String(r.date).slice(0, 7) === m), ex = R.filter(r => r.kind === 'استبدال'), rt = R.filter(r => r.kind === 'مرتجع'), per = {}; ex.forEach(r => recPids(r).forEach(p => per[p] = (per[p] || 0) + 1)); return Object.assign(o, { ex, rt, per }) } }
  /* ---- علامة  / بموافقة المدير على كل خانة وزرار ---- */
  { const c = document.createElement('style'); c.textContent = 'body:not(.inv-staff) [data-ap]::after{font-size:11px;font-weight:700;margin-inline-start:6px;white-space:nowrap}[data-ap=yes]::after{content:"";color:#16a34a}[data-ap=no]::after{content:"";color:#dc2626}@media print{[data-ap]::after{content:""!important}}'; document.head.appendChild(c) }
  function markAp() {
    const mk = (sel, v) => document.querySelectorAll(sel).forEach(e => { const t = (e.matches('input,select,textarea') ? e.closest('label') : e) || e; if (t && t.dataset.ap !== v) t.dataset.ap = v });
    mk('#inv .card label', 'yes'); mk('#save,#send,#print,#newinv,#fnew,#addrow,#gp_a', 'yes');
    mk('#addr,#shopph,#note', 'no');
    mk('#set_shop label,#set_shop_save,#set_bk button,#mer_save,#rgo,[data-void],[data-pay],#ce_s,#t_cus [data-ga],#t_cus [data-gw],#t_cus [data-g],#cth,#camt,#s_add,#m_ren,#m_del,#lg_clr,#e_add,#imp,#snrs,[data-ea],#emp_unhide,#rt_b button,#emp_dell button,#gp_m', 'no')
  }
  window.markAp = markAp;
  setInterval(() => { try { window.markAp() } catch (e) { } }, 1500);
  /* ---- فحوصات إضافية: مخزن / مصاريف / هاتف ---- */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#s_add'); if (b) {
      const q = +$('#s_qty').value, c = $('#s_cost').value, p = $('#s_price').value, bad = m => { e.stopImmediatePropagation(); e.preventDefault(); toast(m) };
      if ((!Number.isInteger(q) && !isM({ sec: $('#s_sec').value === '__new__' ? $('#s_newsec').value : $('#s_sec').value })) || !q) return bad('⛔ الكمية لازم تكون رقم صحيح مش صفر'); if ((c !== '' && +c < 0) || (p !== '' && +p < 0)) return bad('⛔ التكلفة والسعر مينفعش يكونوا بالسالب');
      if (c !== '' && p !== '' && +p < +c && !confirm('⚠️ سعر البيع أقل من التكلفة — هتبيع بخسارة. متأكد؟')) return bad('تم الإلغاء') }
    const x = e.target.closest && e.target.closest('#e_add'); if (x) {
      const a = R2(+$('#e_amt').value), d = $('#e_date').value || ymd(new Date()), ty = $('#e_type').value;
      if (ty === 'أخرى' && !$('#e_note').value.trim()) { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ اكتب ملاحظة للمصروف (أخرى)'); return }
      if (a > 0 && db.expenses.some(z => z.date === d && z.type === ty && Math.abs(z.amount - a) < 0.005) && !confirm('⚠️ فيه مصروف بنفس النوع والمبلغ والتاريخ متسجل قبل كده. تسجله تاني؟')) { e.stopImmediatePropagation(); e.preventDefault() } }
  }, true);
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.matches || !t.matches('#st [data-f="price"],#st [data-f="cost"]')) return; const p = db.products.find(x => x.id == t.dataset.id); if (!p) return; const pr = t.dataset.f === 'price' ? +t.value : +p.price, co = t.dataset.f === 'cost' ? +t.value : +p.cost; if (pr > 0 && co > 0 && pr < co && !confirm('⚠️ سعر البيع (' + pr + ') أقل من التكلفة (' + co + '). متأكد؟')) { e.stopImmediatePropagation(); t.value = p[t.dataset.f] } }, true);
})();

  /* ===== [v2] مخزن: براند/موديل/Serial + صلاحيات الأدمن + رأس المال ===== */
  try {
    const ADM = () => window.__admPerm || (db.set && db.set.adm) || {};
    const isAdm = () => document.body.classList.contains('inv-adm');
    /* مقاس بوصة ظاهر دايمًا */
    { const _nl = nameList; nameList = function () { _nl(); const sc = $('#s_sec').value, ps = db.products.filter(p => p.sec === sc); $('#szl').style.display = (!ps.length || isSz(sc) || ps.some(p => p.size > 0)) ? 'block' : 'none'; const o = [...new Set(db.products.map(p => p.brand).filter(Boolean))]; $('#dl_brand').innerHTML = o.map(b => '<option value="' + esc(b) + '">').join('') } }
    /* إضافة بالترتيب + Serial بدون تكرار */
    { const orig = $('#s_add').onclick;
      $('#s_add').onclick = () => {
        const brand = $('#s_brand').value.trim(), model = $('#s_model').value.trim(), size = +$('#s_size').value || 0;
        const ser = $('#s_ser').value.split(/[\n,،;]+/).map(x => x.trim()).filter(Boolean);
        if (new Set(ser.map(x => x.toLowerCase())).size !== ser.length) { const sn0 = {}, d0 = ser.find(x => { const k = x.toLowerCase(); if (sn0[k]) return true; sn0[k] = 1; return false }); toast('⛔ الـ Serial ' + d0 + ' مكتوب أكتر من مرة في نفس الخانة — شيل المكرر'); return }
        const used = new Set(); db.products.forEach(p => (p.serials || []).forEach(x => used.add(String(x).toLowerCase())));
        { let sz = null; for (const x of ser) { for (const q of db.products) { const z = (q.sold || []).find(v => String(v.sn).toLowerCase() === x.toLowerCase()); if (z) { sz = { x, z }; break } } if (sz) break } if (sz) { toast('⛔ السيريال ' + sz.x + ' اتباع قبل كده للعميل ' + (sz.z.cust || '—') + ' — فاتورة رقم ' + sz.z.inv + (sz.z.date ? ' (' + sz.z.date + ')' : '')); return } } const dup = ser.find(x => used.has(x.toLowerCase())); if (dup) { const w = db.products.find(q => (q.serials || []).some(v => String(v).toLowerCase() === dup.toLowerCase())); toast('⛔ الـ Serial ' + dup + ' موجود قبل كده' + (w ? ' — في صنف «' + w.name + '» (قسم ' + (w.sec || '—') + ') وهو لسه في المخزن' : '')); try { window.snFlash && window.snFlash(w) } catch (z) { } return }
        if (!$('#s_name').value.trim() && !$('#s_pick').value && (brand || model)) $('#s_name').value = [brand, model].filter(Boolean).join(' - ');
        if (ser.length && !isM({ sec: $('#s_sec').value === '__new__' ? $('#s_newsec').value : $('#s_sec').value })) $('#s_qty').value = ser.length;
        const before = new Map(db.products.map(p => [p.id, p.qty]));
        orig();
        const p = db.products.find(x => !before.has(x.id) || before.get(x.id) !== x.qty);
        if (!p) return;
        if (brand) p.brand = brand; if (model) p.model = model; if (size > 0) p.size = size;
        if (ser.length) p.serials = [...(p.serials || []), ...ser];
      const specs = [window.xtraSpecs ? window.xtraSpecs() : '', $('#s_specs').value.trim()].filter(Boolean).join('\n'); if (specs) p.specs = specs; $('#s_specs').value = '';
        save(); drawStock(); $('#s_brand').value = ''; $('#s_model').value = ''; $('#s_ser').value = ''; $('#s_size').value = '';
      } }
    /* صلاحيات الأدمن (المدير بس هو اللي يعدّلها) */
    if (!$('#adm_perm')) $('#set_bk').insertAdjacentHTML('beforebegin', '<div class="card" id="adm_perm"><h2>🛡️ صلاحيات الأدمن <small class="sg" style="display:inline">(المدير بس يغيّرها)</small></h2><div class="g">' +
      [['inv','🧾 فاتورة جديدة'],['ret','🔁 مرتجع/استبدال'],['hist','🗂️ الفواتير'],['cus','👥 العملاء'],['emp','👨‍💼 الموظفين'],['set','⚙️ الإعدادات'],['acc','📒 صفحة المحاسبة'],['snr','🔢 تقارير Serial'],['rep', 'صفحة التقارير'], ['stock', 'صفحة المخزن'], ['pur', 'صفحة المشتريات'], ['mer', 'صفحة التجار'], ['shopset', 'حفظ إعدادات المحل بدون موافقة'], ['backup', 'النسخ الاحتياطي والاسترجاع والتصدير/الاستيراد'], ['shopinfo', 'تعديل العنوان والهاتف والملاحظات']].map(([k, t]) => '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-ap-k="' + k + '" style="width:auto"> ' + t + '</label>').join('') +
      '</div><button class="btn" id="adm_save" style="margin-top:10px">💾 حفظ الصلاحيات</button><div class="sg">اسم المحل/البائع يفضل للمدير فقط.</div></div>');
    const drawPerm = () => { const a = ADM(); document.querySelectorAll('#adm_perm [data-ap-k]').forEach(c => { if (document.activeElement !== c) c.checked = c.dataset.apK === 'pur' && a.pur == null ? !!a.stock : !!a[c.dataset.apK] }) };
    $('#adm_save').onclick = () => { if (document.body.classList.contains('inv-staff') || isAdm()) { toast('⛔ المدير بس يغيّر الصلاحيات'); return } const a = {}; document.querySelectorAll('#adm_perm [data-ap-k]').forEach(c => a[c.dataset.apK] = c.checked); db.set.adm = a; window.__admPerm = a; save(); window.permPush && window.permPush(a); window.applyPages && window.applyPages(); try { AL('🛡️ تعديل صلاحيات الأدمن') } catch (e) { } toast('تم حفظ صلاحيات الأدمن') };
    { const c = document.createElement('style'); c.textContent = 'body.inv-adm #adm_perm,body.inv-staff #adm_perm,body.inv-staff #set_bk{display:none!important}'; document.head.appendChild(c) }
    document.addEventListener('click', e => { if (isAdm() && !ADM().backup && e.target.closest && e.target.closest('#qbk,#qrs,#bkb,#bk')) { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ النسخ الاحتياطي والاسترجاع للمدير بس (أو بصلاحية منه)') } }, true);
    /* رأس المال الفعلي من المخزن + الدوران + متوسط الخصم */
    const cc = document.createElement('div'); cc.className = 'card'; cc.id = 'cap_card';
    const pc = [...document.querySelectorAll('#stock .card')].find(c => /حسبة التسعير/.test(c.textContent)); (pc || $('#stock').lastElementChild).insertAdjacentElement('beforebegin', cc);
    let CAPV = null;
    function drawCap() {
      const P = db.products, cap = P.reduce((a, p) => a + (p.cost > 0 ? p.qty * p.cost : 0), 0), ret = P.reduce((a, p) => a + p.qty * (p.price || 0), 0), nocost = P.filter(p => p.qty > 0 && !(p.cost > 0)).length;
      const lim = Date.now() - 90 * 864e5, S = db.sales.filter(x => !x.void && !x.ret && (x.ts || 0) >= lim);
      const first = S.reduce((m, x) => Math.min(m, x.ts || Date.now()), Date.now()), days = Math.max(30, Math.min(90, (Date.now() - first) / 864e5));
      const cogs = S.reduce((a, x) => a + Math.max(0, (+x.sub || 0) - gp(x)), 0), turn = cap > 0 ? (cogs / (days / 30)) / cap : 0;
      const sub = S.reduce((a, x) => a + (+x.sub || 0), 0), dsum = S.reduce((a, x) => a + (+x.disc || 0), 0), D = S.filter(x => x.disc > 0).map(x => +x.disc).sort((a, b) => a - b);
      const dp = sub > 0 ? dsum / sub * 100 : 0, med = D.length ? D[Math.floor(D.length / 2)] : 0;
      CAPV = { cap: Math.round(cap), turn: Math.round(turn * 100) / 100, dp: Math.round(dp * 10) / 10 };
      cc.innerHTML = '<h2>📦 رأس المال الفعلي (من المخزن)</h2><div class="kp"><div class="k"><small>رأس المال الحالي (كمية × تكلفة)</small><b>' + fm(cap) + '</b></div><div class="k"><small>قيمة البضاعة بسعر البيع</small><b>' + fm(ret) + '</b></div><div class="k"><small>دوران رأس المال شهريًا</small><b>' + (Math.round(turn * 100) / 100) + ' مرة</b></div><div class="k"><small>متوسط الخصم (من المبيعات)</small><b>' + (Math.round(dp * 10) / 10) + '%</b></div></div><div class="sg" style="line-height:1.9">• رأس المال = قيمة بضاعتك الموجودة بسعر التكلفة' + (nocost ? ' (<b>' + nocost + '</b> صنف بدون تكلفة مش محسوب)' : '') + '.<br>• الدوران = تكلفة البضاعة المباعة في الشهر ÷ رأس المال. كل ما زاد، فلوسك بترجع أسرع، وبتقدر تكسب هامش أقل على كل جهاز. بيتحسب من آخر ' + Math.round(days) + ' يوم.<br>• متوسط الخصم = إجمالي الخصومات ÷ إجمالي المبيعات (بيتوزن بحجم الفاتورة، فخصم 1000 على فاتورة كبيرة مش بيتساوى بخصم 200 على فاتورة صغيرة). خصم الفاتورة العادية الفعلي: ' + fm(med) + ' (وسيط ' + D.length + ' فاتورة فيها خصم). ده الرقم اللي بتتحسب بيه حسبة التسعير.</div><button class="btn" id="cap_apply" style="margin-top:8px">⬇️ طبّق الأرقام دي على حسبة التسعير</button>';
    }
    cc.addEventListener('click', e => { if (e.target.id !== 'cap_apply' || !CAPV) return; Object.assign(db.set, { capital: CAPV.cap, turn: CAPV.turn || 1, disc: Math.min(50, CAPV.dp) }); save(); try { drawPricing() } catch (z) { } toast('تم تطبيق رأس المال والدوران والخصم') });
    { const _ds = drawStock; drawStock = function () { _ds.apply(this, arguments); try { drawCap() } catch (e) { } } }
    /* صفحات الأدمن حسب الصلاحيات */
    { const _mk = window.markAp; window.markAp = function () { _mk(); const a = ADM(), B = document.body; window.applyPages && window.applyPages(); const bk = document.getElementById('set_bk'); if (bk) bk.style.display = (isAdm() && !a.backup) ? 'none' : ''; drawPerm() } }
    try { drawCap() } catch (e) { }
  } catch (e) { console.error('v2', e) }

  /* ===== [v3] فلاتر موحدة (براند/مقاس) + أعمدة المخزن + Serial عند البيع ===== */
  try {
    const brandOf = p => p.brand || String(p.name || '').split(/\s*-\s*|\s+/)[0] || '';
    const FLT = { b: '', z: '' }, fltOk = p => (!FLT.b || brandOf(p) === FLT.b) && (!FLT.z || String(szOf(p)) === FLT.z);
    prodOpts = function (sel, sec) {
      if (!sec) return '<option value="">اختر القسم أولاً</option>';
      return '<option value="">اختر الصنف…</option>' + db.products.filter(p => p.sec === sec && (!FLT.z || String(szOf(p)) === FLT.z || p.id == sel)).map(p => `<option value="${p.id}"${p.id == sel ? ' selected' : ''}${p.qty <= 0 && p.id != sel ? ' disabled' : ''}>${esc(p.name)}${p.serials && p.serials.length ? ' [' + p.serials.length + ' SN]' : ''} (${p.qty}${isM(p) ? ' متر' : ''})</option>`).join('');
    };
    const bars = [];
    const mkBar = el => { if (!el) return; const d = document.createElement('div'); d.className = 'g flt-bar'; d.innerHTML = '<label>🔎 براند<select class="flt-b"></select></label><label>📐 مقاس (بوصة)<select class="flt-z"></select></label>'; el.insertAdjacentElement('beforebegin', d); bars.push(d) };
    mkBar($('#rows').closest('.sc')); mkBar($('#st').closest('.sc')); mkBar(document.getElementById('rbox'));
    const fillBars = () => { const B = [...new Set(db.products.map(brandOf).filter(Boolean))].sort(), Z = [...new Set(db.products.map(szOf).filter(x => x > 0))].sort((a, b) => a - b);
      bars.forEach((d, bi) => { const b = d.querySelector('.flt-b'), z = d.querySelector('.flt-z'); if (bi === 0) b.parentNode.style.display = 'none'; const sc = bi === 1 ? $('#qs').value : '', B2 = sc && sc !== '__low__' ? [...new Set(db.products.filter(p => p.sec === sc).map(brandOf).filter(Boolean))].sort() : B; if (bi === 1 && FLT.b && !B2.includes(FLT.b)) FLT.b = ''; b.innerHTML = '<option value="">كل البراندات</option>' + B2.map(x => '<option>' + esc(x) + '</option>').join(''); z.innerHTML = '<option value="">كل المقاسات</option>' + Z.map(x => '<option>' + x + '</option>').join(''); b.value = FLT.b; z.value = FLT.z }) };
    const redraw = () => { fillBars(); try { drawRows() } catch (e) { } try { drawStock() } catch (e) { } try { drawRbox() } catch (e) { } };
    document.addEventListener('change', e => { const t = e.target; if (!t.classList) return; if (t.classList.contains('flt-b')) { FLT.b = t.value; redraw() } else if (t.classList.contains('flt-z')) { FLT.z = t.value; redraw() } });
    fillBars();
    /* أعمدة البراند/الموديل/Serial في جدول المخزن (في آخر الصف عشان ما نبوّظش باقي الأعمدة) */
    { const _ds = drawStock; drawStock = function () { _ds.apply(this, arguments); try {
      const tb = $('#st'), tr0 = tb.closest('table').querySelector('thead tr'); if (tr0 && !tr0.dataset.x) { tr0.dataset.x = 1; tr0.insertAdjacentHTML('beforeend', '<th>البراند</th><th>الموديل</th><th>Serial</th>') }
      [...tb.querySelectorAll('tr')].forEach(tr => { const el = tr.querySelector('[data-id]'); if (!el) return; const p = db.products.find(x => x.id == el.dataset.id); if (!p) return;
        if (!fltOk(p)) { tr.style.display = 'none'; return } tr.style.display = '';
        tr.insertAdjacentHTML('beforeend', `<td><input style="min-width:90px" data-bid="${p.id}" data-bk="brand" value="${esc(p.brand || '')}"></td><td><input style="min-width:90px" data-bid="${p.id}" data-bk="model" value="${esc(p.model || '')}"></td><td><button class="sb" data-sn="${p.id}">🔢 ${(p.serials || []).length}</button></td>`) });
      fillBars() } catch (e) { console.error(e) } } }
    $('#st').addEventListener('change', e => { const t = e.target, k = t.dataset && t.dataset.bk; if (!k) return; const p = db.products.find(x => x.id == t.dataset.bid); if (p) { p[k] = t.value.trim(); save(); toast('تم التحديث') } });
    $('#st').addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sn]'); if (!b) return; const p = db.products.find(x => x.id == b.dataset.sn); if (!p) return;
      const v = prompt('Serials المتاحة للصنف: ' + p.name + '\n(فاصلة أو سطر لكل جهاز — بتستبدل القائمة الحالية)', (p.serials || []).join('، ')); if (v === null) return;
      const l = v.split(/[\n,،;]+/).map(x => x.trim()).filter(Boolean), low = l.map(x => x.toLowerCase());
      if (new Set(low).size !== l.length) { toast('⛔ فيه Serial مكرر'); return }
      const other = new Set(); db.products.forEach(q => { if (q !== p) [...(q.serials || []), ...(q.sold || []).map(z => z.sn)].forEach(x => other.add(String(x).toLowerCase())) });
      (p.sold || []).forEach(z => other.add(String(z.sn).toLowerCase()));
      const d = l.find(x => other.has(x.toLowerCase())); if (d) { let z; db.products.forEach(q => (q.sold || []).forEach(v => { if (String(v.sn).toLowerCase() === d.toLowerCase()) z = v })); toast('⛔ الـ Serial ' + d + (z ? ' اتباع للعميل ' + (z.cust || '—') + ' — فاتورة رقم ' + z.inv : ' مستخدم قبل كده')); return }
      p.serials = l; save(); b.textContent = '🔢 ' + l.length; toast('تم حفظ الـ Serials'); try { AL('🔢 تعديل Serials ' + p.name) } catch (z) { } });
    /* ===== Serial اختياري في الفاتورة (الخصم من المخزن مش مربوط بيه) ===== */
    window.drawPur = null; const SNS = x => String(x || '').split(/[\n,،;]+/).map(v => v.trim()).filter(Boolean);
    const soldMap = () => { const m = new Map(); db.products.forEach(p => (p.sold || []).forEach(z => m.set(String(z.sn).toLowerCase(), { inv: z.inv, cust: z.cust, date: z.date, name: p.name }))); db.sales.forEach(x => (x.sns || []).forEach(z => { if (!x.void && !z.voided && !z.ret && !m.has(String(z.sn).toLowerCase())) m.set(String(z.sn).toLowerCase(), { inv: x.no, cust: x.cust, date: x.date, name: z.name }) })); return m };
    { const _dr = drawRows; drawRows = function () { _dr.apply(this, arguments); try {
      const tb = $('#rows'), th = tb.closest('table').querySelector('thead tr'); if (th && !th.dataset.sx) { th.dataset.sx = 1; th.insertAdjacentHTML('beforeend', '<th>Serial (اختياري)</th>') }
      [...tb.querySelectorAll('tr')].forEach((tr, i) => { const r = rows[i]; if (!r || tr.querySelector('[data-sr]')) return; tr.insertAdjacentHTML('beforeend', `<td><input style="min-width:140px" data-sr="${i}" placeholder="Serial (بفاصلة لو أكتر من قطعة)" value="${esc(r.sn || '')}"></td>`) }) } catch (e) { } } }
    $('#rows').addEventListener('input', e => { const i = e.target.dataset && e.target.dataset.sr; if (i != null && rows[i]) rows[i].sn = e.target.value });
    $('#rows').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.sr != null) e.stopPropagation() }, true);
    { const _c2 = commit0; commit0 = async function () {
      const picks = [], sold = soldMap(), seen = new Set();
      for (const r of rows) { if (!r.pid) continue; const l = SNS(r.sn); if (!l.length) { const q0 = db.products.find(x => x.id == r.pid); if (q0 && !/كابل/.test(q0.sec) && (q0.serials || []).length) { toast('⛔ لازم تكتب Serial للصنف ' + q0.name); return null } continue } const p = db.products.find(x => x.id == r.pid); if (/كابل/.test(p.sec)) continue;
        if (l.length !== +r.qty) { toast('⛔ عدد الـ Serials لازم يساوي الكمية للصنف ' + (p ? p.name : '')); return null }
        for (const x of l) { const k = x.toLowerCase(), o = sold.get(k); if (!o && !(p.serials || []).some(s => String(s).toLowerCase() === k)) { window.snAlert && window.snAlert(x, p && p.name); toast('⛔ الـ Serial ' + x + ' مش موجود في المخزن — العملية اتلغت واتبعت تنبيه للإدارة والموظفين'); return null } if (seen.has(k)) { toast('⛔ Serial مكرر في الفاتورة: ' + x); return null } if (o) { toast('⛔ الـ Serial ' + x + ' اتباع قبل كده — فاتورة #' + o.inv + (o.cust ? ' للعميل ' + o.cust : '')); return null } seen.add(k) }
        picks.push({ p, l }) }
      const res = await _c2.apply(this, arguments);
      if (res && res.no && picks.length) { const sale = db.sales.find(x => x.no == res.no);
        picks.forEach(({ p, l }) => { const ls = l.map(x => x.toLowerCase()); p.sold = p.sold || []; l.forEach(x => p.sold.push({ sn: x, inv: res.no, cust: res.cust || '', date: ymd(new Date()), t: Date.now() })); p.serials = (p.serials || []).filter(x => !ls.includes(String(x).toLowerCase())); if (sale) { sale.sns = sale.sns || []; l.forEach(x => sale.sns.push({ pid: p.id, name: p.name, sn: x })) } const tag = ' — SN: ' + l.join('، '); [sale, res].forEach(o => { const it = o && (o.items || []).find(i => i.pid == p.id && !i.sn); if (it) { it.sn = l.join('، '); it.name += tag } }) }); save() }
      return res } }
    /* المرتجع/الاستبدال: رجّع الـ Serial للمخزن أو علّمه تالف + Serial للبديل (اختياري) */
    { const _rc = rCommit; rCommit = function () {
      const n0 = db.sales.length, r = _rc.apply(this, arguments);
      try { const rec = db.sales[db.sales.length - 1]; if (db.sales.length > n0 && rec && rec.ret) {
        const sale = db.sales.find(x => x.no == rec.ref); rec.sns = rec.sns || []; let ch = false;
        (rec.items || []).filter(i => i.qty < 0 && i.pid).forEach(it => { if (!sale || !(sale.sns || []).length) return; const q = -it.qty, cand = sale.sns.filter(z => z.pid == it.pid && !z.ret); if (!cand.length) return; const p = db.products.find(x => x.id == it.pid); let pick = cand;
          if (cand.length > q) { const inp = prompt('🔢 المرتجع: ' + it.name + '\nاكتب ' + q + ' Serial من: ' + cand.map(z => z.sn).join('، '), ''), l = SNS(inp).map(x => x.toLowerCase()); pick = cand.filter(z => l.includes(String(z.sn).toLowerCase())); if (pick.length !== q) { toast('⚠ الـ Serial مش متحدد — ما اتسجلش رجوعه للمخزن (عدّله من زر 🔢 في المخزن)'); return } }
          pick.forEach(z => { z.ret = rec.no; const back = it.bk !== 0; if (!back) z.dmg = 1; if (p) { p.sold = (p.sold || []).filter(v => String(v.sn).toLowerCase() !== String(z.sn).toLowerCase()); if (back) p.serials = [...(p.serials || []), z.sn]; else (p.dead = p.dead || []).push({ sn: z.sn, rec: rec.no }) } rec.sns.push({ pid: it.pid, sn: z.sn, ret: rec.no, dmg: back ? 0 : 1 }); ch = true }) });
        (rec.items || []).filter(i => i.qty > 0 && i.pid && /بديل/.test(i.name)).forEach(it => { const p = db.products.find(x => x.id == it.pid); const inp = prompt('🔢 Serial البديل: ' + it.name + ' (اختياري — سيبه فاضي لو مفيش)', ''); const l = SNS(inp); if (!l.length) return; const sm = soldMap(), used = new Set(); db.products.forEach(x => (x.serials || []).forEach(v => used.add(String(v).toLowerCase())));
          const d = l.find(x => sm.has(x.toLowerCase())); if (d || l.length > it.qty) { toast('⛔ Serial غير صالح للبديل — ما اتسجلش'); return }
          if (p) { p.sold = p.sold || []; l.forEach(x => p.sold.push({ sn: x, inv: rec.no, cust: rec.cust || '', date: ymd(new Date()), t: Date.now() })); const ls = l.map(x => x.toLowerCase()); p.serials = (p.serials || []).filter(x => !ls.includes(String(x).toLowerCase())) }
          l.forEach(x => rec.sns.push({ pid: it.pid, name: it.name, sn: x })); it.sn = l.join('، '); it.name += ' — SN: ' + l.join('، '); ch = true });
        if (ch) save() } } catch (e) { console.error(e) }
      return r } }
    /* فحص Serial في المرتجع/الاستبدال + المشتريات */
    const snInfo = q => { const k = String(q || '').trim().toLowerCase(); if (!k) return ''; const out = [], so = soldMap().get(k);
      db.products.forEach(p => { if ((p.serials || []).some(x => String(x).toLowerCase() === k)) out.push(window.snSoldSet && window.snSoldSet().has(k) ? '⚠️ بيانات متضاربة: الـ Serial ده لسه مسجّل في مخزن «' + esc(p.name) + '» مع إنه اتباع' : '📦 <b>' + esc(p.name) + '</b> — موجود في مخزنك ولسه ما اتباعش') });
      db.sales.forEach(x => (x.sns || []).forEach(z => { if (z.ret && String(z.sn).toLowerCase() === k) out.push('↩ اتباع في فاتورة #' + x.no + ' ورجع في ' + (z.dmg ? 'مرتجع تالف' : 'مرتجع') + ' رقم #' + z.ret) }));
      (db.pur || []).forEach(u => u.items.forEach(i => { if ((i.sers || []).some(x => String(x).toLowerCase() === k)) out.push('🚚 اتشترى من <b>' + esc(u.supName || '') + '</b> — فاتورة شراء #' + u.no + ' بتاريخ ' + esc(u.date) + ' (' + esc(i.name) + ')') }));
      if (so) out.unshift('✅ الجهاز ده <b>اتباع من عندنا</b>: ' + esc(so.name || '') + ' — فاتورة بيع #' + so.inv + (so.cust ? ' — العميل: ' + esc(so.cust) : '') + ' — بتاريخ ' + esc(so.date || ''));
      return out.length ? out.join('<br>') : '❌ الـ Serial ده <b>مش مسجّل عندنا</b> — غالبًا مش من عندنا' };
    { const c = document.createElement('div'); c.className = 'card'; c.id = 'sn_chk'; c.innerHTML = '<h2>🔎 فحص Serial (مرتجع / استبدال)</h2><div class="g"><label>Serial الجهاز<input id="sn_q" placeholder="اكتب أو امسح الـ Serial"></label></div><button class="btn" id="sn_go" style="margin-top:8px">فحص</button><div id="sn_out" style="margin-top:8px;line-height:1.9"></div>'; document.getElementById('rbox').insertAdjacentElement('beforebegin', c);
      const go = () => { $('#sn_out').innerHTML = snInfo($('#sn_q').value) || 'اكتب الـ Serial الأول'; try { AL('🔎 فحص Serial ' + $('#sn_q').value.trim()) } catch (e) { } }; $('#sn_go').onclick = go; $('#sn_q').addEventListener('keydown', e => { if (e.key === 'Enter') go() }) }
    /* ===== صفحة المشتريات ===== */
    db.sup = db.sup || []; db.pur = db.pur || [];
    const pu = $('#pur'); let LINES = []; { const PK='inv_pu_draft_v1',ids=['pu_sup','pu_p','pu_q','pu_z','pu_c','pu_nsec','pu_nb','pu_nm','pu_nz','pu_sp','pu_nn','pu_s','pu_pd','pu_spec'],lineIds=ids.filter(x=>x!=='pu_sup'&&x!=='pu_pd');
let D={};try{D=JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){D={}}
if(Array.isArray(D.L)&&D.L.length&&!LINES.length)LINES=D.L;
const sv=()=>{try{D.L=LINES;localStorage.setItem(PK,JSON.stringify(D))}catch(e){}};
const cap=e=>{const id=e.target.id;if(!ids.includes(id))return;D[id]=e.target.value;if(id==='pu_p')setTimeout(()=>{const z=document.getElementById('pu_z');if(z){D.pu_z=z.value;sv()}},0);sv()};
pu.addEventListener('input',cap);pu.addEventListener('change',cap);
const fill=()=>{ids.forEach(id=>{const el=document.getElementById(id);if(!el||D[id]==null)return;if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===D[id]))return;el.value=D[id]});const p=document.getElementById('pu_p'),nw=document.getElementById('pu_nw');if(p&&nw)nw.style.display=p.value==='__new__'?'':'none'};
const _dp=drawPur;drawPur=function(){_dp();const s=document.getElementById('pu_s');if(s&&!document.getElementById('pu_spec'))s.parentElement.insertAdjacentHTML('afterend','<label style="display:block;margin-top:8px">المواصفات والتفاصيل<textarea id="pu_spec" rows="2" placeholder="اختياري: اللون، المنافذ، الضمان…"></textarea></label>');const a=document.getElementById('pu_al');if(a&&!document.getElementById('pu_clr'))a.insertAdjacentHTML('afterend',' <button class="btn sec" id="pu_clr" style="margin-top:8px">🧹 مسح الحقول</button>');fill();sv()};
let n0=0,spec='';
pu.addEventListener('click',e=>{if(e.target.id==='pu_al'){n0=LINES.length;spec=((document.getElementById('pu_spec')||{}).value||'').trim()}else if(e.target.id==='pu_sv'){window.__puSnap=LINES.slice()}},true);
pu.addEventListener('click',e=>{const id=e.target.id,dp=e.target.dataset&&e.target.dataset.pd!=null;setTimeout(()=>{
 if(id==='pu_al'&&LINES.length>n0){const l=LINES[LINES.length-1];if(spec){l.specs=spec;if(l.newp)l.newp.specs=spec}lineIds.forEach(k=>delete D[k]);sv();drawPur()}
 else if(id==='pu_sv'&&!LINES.length&&(window.__puSnap||[]).length){window.__puSnap.forEach(l=>{if(!l.specs)return;const p=db.products.find(x=>x.id==l.pid);if(p)p.specs=l.specs});window.__puSnap=null;D={};sv();save();drawPur()}
 else if(id==='pu_clr'){D={L:LINES};sv();drawPur();toast('تم مسح الحقول')}
 else if(dp)sv()},0)});
} 
    const supBal = s => { let t = 0, pd = 0; db.pur.forEach(u => { if (u.sup === s.id) { t += u.total - (u.retAmt || 0); pd += u.paid } }); (s.pays || []).forEach(z => pd += z.amt); return { t, pd, rem: t - pd } };
    function drawPur() {
      db.sup = db.sup || []; db.pur = db.pur || [];
      const sel = $('#pu_sup') ? $('#pu_sup').value : '', ps = db.products.map(p => `<option value="${p.id}">${esc(p.sec)} — ${esc(p.name)} (${p.qty})</option>`).join('');
      pu.innerHTML = `<div class="card"><h2>🚚 الموردين</h2><div class="g"><label>اسم المورد<input id="pu_sn"></label><label>اسم المحل<input id="pu_sh"></label><label>تليفون<input id="pu_tel" type="tel"></label><label>العنوان<input id="pu_ad"></label></div><button class="btn" id="pu_sa" style="margin-top:8px">+ إضافة مورد</button><div class="sc"><table><thead><tr><th>المورد</th><th>التليفون</th><th>إجمالي المشتريات</th><th>المدفوع</th><th>المتبقي</th><th></th></tr></thead><tbody>${db.sup.map(x => { const b = supBal(x); return `<tr><td>${esc(x.name)}<br><small>${esc([x.shop, x.address].filter(Boolean).join(' — '))}</small></td><td>${esc(x.phone || '')}</td><td>${fm(b.t)}</td><td>${fm(b.pd)}</td><td>${b.rem > 0.004 ? '<b class="low">علينا للمورد ' + fm(b.rem) + '</b>' : b.rem < -0.004 ? '<b class="pos">رصيد لينا عنده ' + fm(-b.rem) + '</b><div class="sg">(مرتجع بعد السداد — استلم فلوسك منه واضغط «استلام استرداد»)</div>' : '<b>✅ خالص</b>'}</td><td>${b.rem > 0.004 ? '<button class="sb" data-pp="' + x.id + '">دفعة</button>' : b.rem < -0.004 ? '<button class="sb" data-pr="' + x.id + '">استلام استرداد</button>' : ''}</td></tr>` }).join('') || '<tr><td colspan="6">لسه مفيش موردين</td></tr>'}</tbody></table></div></div>
      <div class="card"><h2>🧾 فاتورة شراء</h2><div class="g"><label>المورد<select id="pu_sup">${db.sup.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('') || '<option value="">أضف مورد الأول</option>'}</select></label> <label style ="font-size: 12px;"> الصنف (لو جديد ضيفه من صفحة المخزن الأول)<select id="pu_p" >${ps}<option value="__new__">➕ صنف جديد…</option></select> </label> <label>الكمية<input id="pu_q" type="number" min="1" value="1"></label><label>المقاس (بوصة) *<input id="pu_z" type="number" min="0" step="any"></label><label>سعر الشراء للقطعة<input id="pu_c" type="number" min="0"></label></div><div class="g" id="pu_nw" style="display:none;margin-top:8px"><label>القسم<input id="pu_nsec" list="pu_dls"></label><datalist id="pu_dls">${secs().map(x => `<option value="${esc(x)}">`).join('')}</datalist><label>البراند<input id="pu_nb"></label><label>الموديل<input id="pu_nm"></label><label>المقاس (بوصة)<input id="pu_nz" type="number" step="any"></label><label>المواصفات والتفاصيل<input id="pu_sp"></label><label>اسم الصنف (اختياري)<input id="pu_nn" placeholder="فاضي = البراند + الموديل + المقاس"></label></div><label style="display:block;margin-top:8px">السيريالات (اختياري — سيريال في كل سطر)<textarea id="pu_s" rows="2"></textarea></label><button class="btn sec" id="pu_al" style="margin-top:8px">+ أضف للفاتورة</button><div class="sc"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>سعر القطعة</th><th>الإجمالي</th><th>سيريالات</th><th></th></tr></thead><tbody>${LINES.map((l, i) => `<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${fm(l.cost)}</td><td>${fm(l.qty * l.cost)}</td><td>${l.sers.length}</td><td><button class="sb" data-pd="${i}">✕</button></td></tr>`).join('') || '<tr><td colspan="6">الفاتورة فاضية</td></tr>'}</tbody></table></div><div class="g" style="margin-top:8px"><label>المدفوع للمورد دلوقتي<input id="pu_pd" type="number" min="0" value="0"></label></div><p><b>إجمالي الفاتورة: ${fm(LINES.reduce((a, l) => a + l.qty * l.cost, 0))}</b></p><button class="btn ok" id="pu_sv">💾 حفظ فاتورة الشراء وإضافتها للمخزن</button></div>
      <div class="card"><h2>🔎 السيريال</h2><div class="g"><label>السيريال<input id="pu_sq"></label></div><button class="btn" id="pu_sg" style="margin-top:8px">بحث</button><div id="pu_so" style="margin-top:8px;line-height:1.9"></div></div>
      <div class="card"><h2>آخر فواتير الشراء</h2><div class="sc"><table><thead><tr><th>الرقم</th><th>التاريخ</th><th>المورد</th><th>الإجمالي</th><th>المدفوع</th><th>مرتجع</th><th>المتبقي</th></tr></thead><tbody>${db.pur.slice(-30).reverse().map(u => `<tr><td>${u.no}</td><td>${esc(u.date)}</td><td>${esc(u.supName || '')}</td><td>${fm(u.total)}</td><td>${fm(u.paid)}</td><td>${fm(u.retAmt || 0)}</td><td>${(() => { const r = Math.round((u.total - (u.retAmt || 0) - u.paid) * 100) / 100; return r > 0 ? '<span class="low">' + fm(r) + '</span>' : r < 0 ? '<span class="pos">لينا ' + fm(-r) + '</span>' : '✅ خالصة' })()}</td></tr>`).join('') || '<tr><td colspan="7">مفيش فواتير شراء</td></tr>'}</tbody></table></div></div>
      <div class="card"><h2>↩ مرتجع مشتريات (للمورد)</h2><div class="g"><label>الصنف من فاتورة الشراء<select id="pr_l">${db.pur.flatMap(u => u.items.map((i, k) => { const left = i.qty - (i.rq || 0); return left > 0 ? `<option value="${u.no}:${k}">#${u.no} — ${esc(u.supName || '')} — ${esc(i.name)} (متاح للإرجاع ${left})</option>` : '' })).join('') || '<option value="">مفيش</option>'}</select></label><label>الكمية<input id="pr_q" type="number" min="1" value="1"></label><label>السبب (إجباري)<input id="pr_r"></label></div><label style="display:block;margin-top:8px">Serials المرتجعة (اختياري — لازم تكون لسه في مخزنك)<textarea id="pr_s" rows="2"></textarea></label><button class="btn" id="pr_go" style="margin-top:8px">↩ تسجيل مرتجع للمورد</button></div>`;
      $('#pu_nw').style.display = ($('#pu_p').value === '__new__') ? '' : 'none';
      if (sel && $('#pu_sup').querySelector('option[value="' + sel + '"]')) $('#pu_sup').value = sel;
    }
    pu.addEventListener('click', e => { const t = e.target, id = t.id;
      if (id === 'pu_sa') { const n = $('#pu_sn').value.trim(); const sh = $('#pu_sh').value.trim(), tel = $('#pu_tel').value.trim(), ad = $('#pu_ad').value.trim(); if (!n || !sh || !tel || !ad) { toast('⛔ اسم المورد والمحل والتليفون والعنوان إجباري'); return } if (db.sup.some(x => x.name === n)) { toast('المورد موجود'); return } db.sup.push({ id: Math.max(0, ...db.sup.map(x => x.id)) + 1, name: n, shop: sh, phone: tel, address: ad, pays: [] }); save(); try { AL('🚚 إضافة مورد ' + n) } catch (z) { } drawPur() }
      else if (t.dataset.pp) { const x = db.sup.find(v => v.id == t.dataset.pp), rem = Math.round(supBal(x).rem * 100) / 100;
        if (!(rem > 0)) { toast('⛔ المورد ' + x.name + ' مالوش مستحقات عندنا — مفيش دفعة تتسجل'); return }
        const raw = prompt('مبلغ الدفعة للمورد ' + x.name + '\nالمتبقي علينا له: ' + rem + ' ج (مينفعش تدفع أكتر منه)', ''); if (raw == null) return; const v = Math.round((+raw || 0) * 100) / 100;
        if (!(v > 0)) { toast('اكتب مبلغ صحيح'); return } if (v > rem + 0.001) { toast('⛔ الدفعة (' + v + ') أكبر من المتبقي للمورد (' + rem + ') — ادفع المتبقي بس'); return }
        x.pays = x.pays || []; x.pays.push({ amt: v, date: ymd(new Date()), by: window.INV_USER || '' }); save(); try { AL('💸 دفعة ' + v + ' للمورد ' + x.name) } catch (z) { } toast('✅ تم تسجيل الدفعة — المتبقي ' + fm(Math.max(0, rem - v))); drawPur() }
      else if (t.dataset.pr) { const x = db.sup.find(v => v.id == t.dataset.pr), cr = Math.round(-supBal(x).rem * 100) / 100;
        if (!(cr > 0)) { toast('المورد ' + x.name + ' مالوش رصيد عندنا'); return }
        const raw = prompt('استلام استرداد من المورد ' + x.name + '\nرصيدنا عنده: ' + cr + ' ج (اكتب المبلغ اللي استلمته فعلاً)', cr); if (raw == null) return; const v = Math.round((+raw || 0) * 100) / 100;
        if (!(v > 0)) { toast('اكتب مبلغ صحيح'); return } if (v > cr + 0.001) { toast('⛔ المبلغ (' + v + ') أكبر من رصيدنا عند المورد (' + cr + ')'); return }
        x.pays = x.pays || []; x.pays.push({ amt: -v, date: ymd(new Date()), by: window.INV_USER || '', refund: 1 }); save(); try { AL('💵 استرداد ' + v + ' من المورد ' + x.name) } catch (z) { } toast('✅ تم تسجيل الاسترداد'); drawPur() }
      else if (id === 'pu_al') { const pv = $('#pu_p').value, q = +$('#pu_q').value, c = +$('#pu_c').value, l = SNS($('#pu_s').value); let p = null, np = null;
        if (pv === '__new__') { const sec = $('#pu_nsec').value.trim(), br = $('#pu_nb').value.trim(), md = $('#pu_nm').value.trim(), sz = +$('#pu_nz').value || 0; let nm = $('#pu_nn').value.trim() || [br, md, sz > 0 ? sz + ' بوصة' : ''].filter(Boolean).join(' - '); if (!sec || !nm) { toast('اكتب القسم واسم الصنف (أو البراند والموديل)'); return } p = db.products.find(x => x.sec === sec && x.name === nm); if (!p) np = { sec, name: nm, brand: br, model: md, size: sz, specs: $('#pu_sp').value.trim() } }
        else p = db.products.find(x => x.id == pv);
        if ((!p && !np) || !(q > 0) || $('#pu_c').value === '' || !(c >= 0)) { toast('اختر الصنف واكتب الكمية والسعر'); return } if (l.length && l.length !== q && !isM(p || (typeof np !== 'undefined' ? np : null))) { toast('⛔ عدد السيريالات لازم يساوي الكمية'); return }
        const used = new Set(soldMap().keys()); db.products.forEach(x => (x.serials || []).forEach(v => used.add(String(v).toLowerCase()))); LINES.forEach(z => z.sers.forEach(v => used.add(v.toLowerCase()))); const d = l.find(v => used.has(v.toLowerCase())) || (new Set(l.map(v => v.toLowerCase())).size !== l.length ? 'مكرر' : null); if (d) { toast('⛔ Serial موجود قبل كده: ' + d); return }
        LINES.push({ pid: p ? p.id : null, newp: np, name: p ? p.name : np.name, qty: q, cost: c, sers: l }); drawPur() }
      else if (t.dataset.pd) { LINES.splice(+t.dataset.pd, 1); drawPur() }
      else if (id === 'pu_sv') { const sp = db.sup.find(x => x.id == $('#pu_sup').value); if (!sp) { toast('اختر مورد'); return } if (!LINES.length) { toast('الفاتورة فاضية'); return }
        const total = LINES.reduce((a, l) => a + l.qty * l.cost, 0), paid = Math.min(total, Math.max(0, +$('#pu_pd').value || 0)), no = Math.max(0, ...db.pur.map(x => x.no)) + 1; if ((+$('#pu_pd').value || 0) > total + 0.001) { toast('⛔ المدفوع (' + fm(+$('#pu_pd').value) + ') أكبر من إجمالي الفاتورة (' + fm(total) + ') — اكتب المبلغ المستحق بس'); return }
        LINES.forEach(l => { if (!l.pid && l.newp) { let p = db.products.find(x => x.sec === l.newp.sec && x.name === l.newp.name); if (!p) { p = { id: Math.max(0, ...db.products.map(x => x.id)) + 1, sec: l.newp.sec, name: l.newp.name, qty: 0, cost: 0, price: 0, brand: l.newp.brand, model: l.newp.model, specs: l.newp.specs || '' }; if (l.newp.size > 0) p.size = l.newp.size; db.products.push(p) } l.pid = p.id } });
        LINES.forEach(l => { const p = db.products.find(x => x.id == l.pid); if (!p) return; p.cost = (p.qty > 0 && p.cost > 0) ? Math.round((p.qty * p.cost + l.qty * l.cost) / (p.qty + l.qty) * 100) / 100 : l.cost; p.qty += l.qty; lg(p, l.qty, 'فاتورة شراء #' + no + ' — ' + sp.name); if (l.sers.length) p.serials = [...(p.serials || []), ...l.sers] });
        db.pur.push({ no, date: ymd(new Date()), sup: sp.id, supName: sp.name, items: LINES.map(l => ({ pid: l.pid, name: l.name, qty: l.qty, cost: l.cost, sers: l.sers, size: ((db.products.find(x => x.id == l.pid) || {}).size || 0) })), total, paid, by: window.INV_USER || '' });
        LINES = []; save(); try { AL('🚚 فاتورة شراء #' + no + ' من ' + sp.name + ' بإجمالي ' + total) } catch (z) { } toast('تم حفظ فاتورة الشراء وإضافتها للمخزن'); drawPur() }
      else if (id === 'pr_go') { const [no, k] = String($('#pr_l').value).split(':'), u = db.pur.find(x => x.no == no), it = u && u.items[+k], q = +$('#pr_q').value, why = $('#pr_r').value.trim(), l = SNS($('#pr_s').value); if (!it) { toast('اختر الصنف'); return } if (!why) { toast('اكتب سبب المرتجع'); return }
        const left = it.qty - (it.rq || 0), p = db.products.find(x => x.id == it.pid); if (!(q > 0) || q > left) { toast('الكمية لازم من 1 لـ ' + left); return } if (!p || p.qty < q) { toast('⛔ المتاح في المخزن ' + (p ? p.qty : 0) + ' بس'); return } if (l.length && l.length !== q && !isM(p || (typeof np !== 'undefined' ? np : null))) { toast('⛔ عدد السيريالات لازم يساوي الكمية'); return }
        const av = (p.serials || []).map(x => String(x).toLowerCase()); const bad = l.find(x => !av.includes(x.toLowerCase())); if (bad) { toast('⛔ الـ Serial ' + bad + ' مش في مخزنك (اتباع أو مش مسجل)'); return }
        const amt = Math.round(q * it.cost * 100) / 100; p.qty -= q; lg(p, -q, 'مرتجع مشتريات فاتورة #' + u.no + ' — ' + (u.supName || '')); if (l.length) { const ls = l.map(x => x.toLowerCase()); p.serials = p.serials.filter(x => !ls.includes(String(x).toLowerCase())) }
        it.rq = (it.rq || 0) + q; u.retAmt = Math.round(((u.retAmt || 0) + amt) * 100) / 100; (u.rets = u.rets || []).push({ date: ymd(new Date()), name: it.name, qty: q, amt, sers: l, why, by: window.INV_USER || '' });
        save(); try { AL('↩ مرتجع مشتريات #' + u.no + ' — ' + it.name + ' × ' + q + ' — ' + why) } catch (z) { } toast('تم تسجيل مرتجع المورد وخصمه من المخزن'); drawPur() }
      else if (id === 'pu_sg') { $('#pu_so').innerHTML = snInfo($('#pu_sq').value) || 'اكتب السيريال' } });
    window.drawPur = drawPur; pu.addEventListener('change', e => { if (e.target.id === 'pu_p') $('#pu_nw').style.display = e.target.value === '__new__' ? '' : 'none' });
    document.querySelector('nav button[data-t="pur"]').addEventListener('click', drawPur); drawPur();
  } catch (e) { console.error('v3', e) }
