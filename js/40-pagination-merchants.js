/* ===== v6: ترقيم الصفحات + خصومات التجار ===== */
(function () {
  let SZ = +localStorage.getItem('inv_pg') || 20; const S = {};
  function lab(tb) { const t = tb.closest('table'); if (!t) return; t.classList.add('mc'); const h = [...(t.tHead ? t.tHead.rows[0].cells : [])].map(c => c.textContent.trim()); [...tb.rows].forEach(r => [...r.cells].forEach((c, i) => { if (c.dataset.l === undefined) c.dataset.l = r.cells.length === h.length ? (h[i] || '') : '' })) }
  function mount(id, paged) {
    const el = document.getElementById(id); if (!el) return; const tb = el.tagName === 'TBODY', host = el.closest('.sc') || el, st = S[id] = { p: 0, n: -1 };
    const bar = paged ? document.createElement('div') : null; if (bar) { bar.className = 'pg'; host.after(bar) }
    const run = st.run = () => {
      if (tb) lab(el); if (!paged) return; const k = [...el.children], n = k.length; if (n !== st.n) { st.p = 0; st.n = n }
      const pages = Math.max(1, Math.ceil(n / SZ)); if (st.p >= pages) st.p = pages - 1; k.forEach((c, i) => { c.hidden = !(i >= st.p * SZ && i < (st.p + 1) * SZ) });
      bar.style.display = n > 10 ? 'flex' : 'none';
      bar.innerHTML = `<button data-a="-1"${st.p ? '' : ' disabled'}>▶ السابق</button><span>صفحة ${st.p + 1} من ${pages} (${n})</span><button data-a="1"${st.p < pages - 1 ? '' : ' disabled'}>التالي ◀</button><select>${[10, 20, 50, 100].map(v => `<option${v === SZ ? ' selected' : ''}>${v}</option>`).join('')}</select>`
    };
    if (bar) { bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; st.p += +b.dataset.a; run(); host.scrollIntoView({ block: 'nearest' }) }; bar.onchange = e => { SZ = +e.target.value; try { localStorage.setItem('inv_pg', SZ) } catch (x) { } Object.values(S).forEach(x => { x.p = 0; x.run() }) } }
    new MutationObserver(run).observe(el, { childList: true }); run()
  }
  ['st', 't_log', 't_hist', 't_cus', 'rt_b', 't_rs', 't_exp', 't_day', 't_top', 't_mon', 'emp_t', 'emp_dell'].forEach(i => mount(i, true)); ['rows', 'mer_b'].forEach(i => mount(i, false));

  /* خصومات التجار */
  const TD = [{ n: 'تاجر 10', min: 10, pct: 3 }, { n: 'تاجر 20', min: 20, pct: 5 }, { n: 'تاجر 50', min: 50, pct: 8 }, { n: 'تاجر 100', min: 100, pct: 12 }];
  const T0 = () => Array.isArray(db.set && db.set.tiers) ? db.set.tiers : TD;
  const tierOf = q => T0().filter(x => +x.min > 0 && +x.pct > 0).sort((a, b) => b.min - a.min).find(t => q >= t.min);
  let MT = null;
  function rend() { $('#mer_b').innerHTML = MT.map((t, i) => `<tr><td><input data-i="${i}" data-f="n" value="${esc(t.n)}"></td><td><input type="number" min="1" data-i="${i}" data-f="min" value="${t.min}"></td><td><input type="number" min="0" max="90" step="0.5" data-i="${i}" data-f="pct" value="${t.pct}"></td><td><button class="x" data-d="${i}">✕</button></td></tr>`).join('') }
  function drawMer() { MT = T0().map(x => ({ ...x })); rend() }
  document.querySelector('nav button[data-t="mer"]').addEventListener('click', drawMer);
  $('#mer').addEventListener('input', e => { const t = e.target, i = t.dataset.i; if (i == null || !MT) return; MT[i][t.dataset.f] = t.dataset.f === 'n' ? t.value : +t.value });
  $('#mer').addEventListener('click', e => {
    const d = e.target.closest('[data-d]'); if (d) { MT.splice(+d.dataset.d, 1); rend(); return }
    if (e.target.id === 'mer_add') { MT.push({ n: 'تاجر جديد', min: 200, pct: 15 }); rend(); return }
    if (e.target.id !== 'mer_save') return;
    const c = MT.map(x => ({ n: String(x.n || '').trim(), min: Math.floor(+x.min), pct: Math.round(+x.pct * 100) / 100 }));
    if (c.some(x => !x.n || !(x.min >= 1) || !(x.pct > 0 && x.pct <= 90))) { toast('راجع البيانات: الاسم، الحد الأدنى ≥ 1، الخصم بين 0 و 90%'); return }
    if (new Set(c.map(x => x.min)).size < c.length) { toast('فيه حدّين متكررين'); return }
    db.set = db.set || {}; db.set.tiers = c.sort((a, b) => a.min - b.min); save(); drawMer(); calc(); toast('تم حفظ خصومات التجار')
  });
  function tierApply() {
    if (cur) return; const d = $('#disc'), bx = $('#tierbox'); let tot = 0; const ln = [];
    rows.forEach(r => { if (!r.pid || r.gift) return; const t = tierOf(+r.qty || 0); if (!t) return; const p = db.products.find(x => x.id == r.pid), a = (+r.qty) * (+r.price || 0) * t.pct / 100; tot += a; ln.push(esc(p ? p.name : '') + ' × ' + r.qty + ' ← ' + esc(t.n) + ' (' + t.pct + '%) = ' + fm(a)) });
    if (!rows.some(r => r.pid)) delete d.dataset.m; if (!d.dataset.m) d.value = Math.round(tot * 100) / 100;
    bx.style.display = ln.length ? 'block' : 'none';
    bx.innerHTML = ln.length ? '<b>🏪 خصم كمية (تاجر):</b><br>' + ln.join('<br>') + '<br>' + (d.dataset.m ? '<span class="sg">الخصم معدّل يدويًا — <button class="sb" id="tier_re">رجّع الخصم التلقائي (' + fm(tot) + ')</button></span>' : '<span class="sg">اتطبّق تلقائيًا على خانة الخصم — تقدر تعدّلها.</span>') : ''
  }
  { const _c = calc; calc = function () { try { tierApply() } catch (e) { } return _c.apply(this, arguments) } }
  $('#disc').addEventListener('input', () => { $('#disc').dataset.m = '1'; try { tierApply() } catch (e) { } });
  const toSet = id => { document.querySelector('nav button[data-t="set"]').click(); setTimeout(() => { const c = document.getElementById(id); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('hl2'); setTimeout(() => c.classList.remove('hl2'), 2500) } }, 80) };
  { const _g = goTo; goTo = function (g) { if (g === 'gset') { window.ALRO = false; toSet('set_shop'); return } return _g(g) } }
  { const _p = problems; problems = function () { const A = _p(); try { if (!document.body.classList.contains('inv-staff') && !(+(db.set && db.set.giftMax) > 0)) A.push({ lv: 'y', t: '🎁 مبلغ الهدية لسه ماتحددش — موجود في صفحة الإعدادات', go: 'gset' }) } catch (e) { } return A } }
  document.addEventListener('click', e => { if (e.target.id === 'gp_set') toSet('set_shop') });
  document.addEventListener('click', e => { if (e.target.id === 'tier_re') { delete $('#disc').dataset.m; calc() } });

  /* ===== v7 ===== */
  const mkeys = (n, p) => { const k = [], a = String(n || '').trim().toLowerCase(), d = String(p || '').replace(/\D/g, ''); if (a) k.push('n:' + a); if (d.length >= 8) k.push('p:' + waNum(d)); return k };
  const merchOf = (n, p) => { const m = (db && db.merch) || {}, k = mkeys(n, p).find(x => m[x]); return k ? m[k] : null };
  window.__merch = { of: (n, p) => merchOf(n, p), tier: q => tierOf(q), tiers: () => T0(), keys: mkeys };
  function markMerch(c) { let b = null; (c.items || []).forEach(i => { if (i.gift) return; const t = tierOf(+i.qty || 0); if (t && (!b || t.min > b.min)) b = t }); if (!b) return; db.merch = db.merch || {}; mkeys(c.cust, c.phone).forEach(k => { const o = db.merch[k]; if (!o || (o.min || 0) < b.min) db.merch[k] = { n: b.n, min: b.min, t: Date.now(), biz: (o && o.biz) || '' }; if (c.biz) db.merch[k].biz = c.biz }) }
  { const _g = giftDone; giftDone = function (c) { try { markMerch(c) } catch (e) { } return _g.apply(this, arguments) } }
  function merchShow() { const o = $('#mbadge'); if (o) o.remove(); const m = merchOf($('#cust').value, $('#phone').value); if (m) $('#cinfo').insertAdjacentHTML('beforeend', '<div id="mbadge" class="ci" style="margin-top:6px;border-color:var(--pr)">🏪 <b>ده تاجر</b> (' + esc(m.n) + ') — متعلّم كتاجر في تعريفه. راجع الخصم والهدية. <span class="sg">(مش بيتكتب في الفاتورة)</span></div>') }
  { const _c = custInfo; custInfo = function () { _c.apply(this, arguments); merchShow() } }
  ['#cust', '#phone'].forEach(i => ['input', 'change'].forEach(ev => $(i).addEventListener(ev, merchShow)));
  new MutationObserver(() => { document.querySelectorAll('#t_cus tr').forEach(r => { if (r.dataset.mt || !r.cells[1]) return; r.dataset.mt = '1'; const m = merchOf(r.cells[0].textContent, r.cells[1].textContent); if (m) r.cells[0].insertAdjacentHTML('beforeend', ' <span class="rtk ex">🏪 تاجر</span>') }) }).observe($('#t_cus'), { childList: true });
  /* التقارير: شرح */
  const RD = { 'اليوم': 'أرقام النهارده بس.', 'الشهر الحالي': 'نفس الأرقام من أول الشهر لحد دلوقتي.', 'المبيعات اليومية (الشهر الحالي)': 'كل يوم لوحده: كام فاتورة، وبعت بكام، وخصمت كام.', 'المبيعات والأرباح الشهرية': 'مقارنة شهر بشهر. الصافي = المكسب بعد الخصم − المصاريف.', 'المخزن والأصناف الأكثر مبيعاً (الشهر)': 'قيمة المخزن، وأكتر الأصناف اللي جابت مبيعات ومكسب الشهر ده.', 'المصاريف (إيجار / مرافق / عمالة)': 'سجّل مصاريفك هنا علشان تتخصم من الربح في الصافي.' };
  function repX() {
    let c = $('#rep_x'); if (!c) { c = document.createElement('div'); c.className = 'card'; c.id = 'rep_x'; $('#rep').prepend(c) }
    const mon = ymd(new Date()).slice(0, 7), a = agg(db.sales.filter(s => !s.void && s.date.slice(0, 7) === mon)), ex = monthExp(mon), net = a.pr - ex;
    const sv = db.products.reduce((t, p) => t + p.qty * (p.cost || 0), 0), sp = db.products.reduce((t, p) => t + p.qty * (p.price || 0), 0); let du = 0; try { db.sales.forEach(s => { if (!s.void && !s.ret) du += Math.max(0, due(s)) }) } catch (e) { }
    c.innerHTML = `<h2>📖 ملخص الشهر بالبلدي</h2><div class="ci" style="line-height:2">الشهر ده بعت <b>${a.n}</b> فاتورة بإجمالي <b>${fm(a.tot)}</b> ج. المكسب قبل أي خصم <b>${fm(a.gr)}</b>، اتخصم منه <b class="low">${fm(a.gr - a.pr)}</b> فبقى <b>${fm(a.pr)}</b>. المصاريف <b class="low">${fm(ex)}</b> (إيجار / مرافق / عمالة). يبقى <b class="${net >= 0 ? 'pos' : 'low'}">${net >= 0 ? 'صافي ربحك' : 'خسارتك'}: ${fm(Math.abs(net))} ج</b>.<br>💰 فلوس لسه عند العملاء: <b class="${du > 0 ? 'low' : ''}">${fm(du)}</b> ج — 📦 تكلفة البضاعة في المخزن: <b>${fm(sv)}</b> ج، وقيمتها لو اتباعت بالسعر: <b>${fm(sp)}</b> ج.</div><details style="margin-top:10px"><summary><b>إزاي أقرأ الأرقام؟</b></summary><div class="sg" style="line-height:2">• <b>المبيعات</b>: اللي العملاء دفعوه أو عليهم في الفواتير بعد الخصم والضريبة.<br>• <b>المكسب قبل الخصم</b>: سعر البيع − تكلفة الصنف.<br>• <b>الخصومات</b>: اللي نزّلته للعملاء (يدوي أو خصم التجار).<br>• <b>المكسب بعد الخصم</b>: المكسب قبل الخصم − الخصومات.<br>• <b>صافي الربح</b>: المكسب بعد الخصم − مصاريف الشهر.<br>• الأحمر = خسارة أو حاجة محتاجة انتباه، والأخضر = ربح.</div></details>`;
    $('#rep').querySelectorAll('h2').forEach(h => { const d = RD[h.textContent.trim()]; if (d && !(h.nextElementSibling && h.nextElementSibling.classList.contains('rdesc'))) h.insertAdjacentHTML('afterend', '<span class="sg rdesc">' + d + '</span>') })
  }
  { const _d = drawRep; drawRep = function () { _d.apply(this, arguments); try { repX() } catch (e) { } } }
  /* نقل التصدير/الاستيراد من التقارير للإعدادات */
  { const x = $('#exp') && $('#exp').closest('.card'); if (x) { x.classList.add('set-shop'); const h = x.querySelector('h2'), p = x.querySelector('p'); if (h) h.textContent = '📥📤 تصدير واستيراد البيانات'; if (p) p.textContent = 'تصدير كل البيانات لملف، أو مبيعات CSV، أو استيراد من ملف.'; $('#set').appendChild(x) } }
  /* صفحات الأدمن */
  const PG = ['inv', 'ret', 'stock', 'hist', 'cus', 'rep', 'emp', 'set', 'pur', 'mer', 'acc', 'snr'], PD = [];
  window.admOkf = (a, k) => a[k] != null ? !!a[k] : (k === 'pur' ? !!a.stock : PD.includes(k));
  { const c = document.createElement('style'); c.textContent = PG.map(k => 'body.inv-adm.hp-' + k + ' nav button[data-t="' + k + '"],body.inv-adm.hp-' + k + ' #' + k).join(',') + '{display:none!important}'; document.head.appendChild(c) }
  function applyPages() {
    const B = document.body, a = window.__admPerm || (db.set && db.set.adm) || {}, adm = B.classList.contains('inv-adm'), ok = k => window.admOkf(a, k);
    PG.forEach(k => B.classList.toggle('hp-' + k, adm && !ok(k)));
    if (adm) { const on = document.querySelector('.sec-p.on'); if (on && PG.includes(on.id) && !ok(on.id)) { const f = PG.find(ok); if (f) document.querySelector('nav button[data-t="' + f + '"]').click() } }
  }
  window.applyPages = applyPages; setInterval(() => { try { applyPages() } catch (e) { } }, 500);
  /* تنبيه النسخة الاحتياطية الدوري */
  function bkTick() {
    try {
      if (document.body.classList.contains('inv-staff') || document.hidden) return; const g = document.getElementById('cloudgate'); if (!g || g.style.display !== 'none' || $('#bk').style.display !== 'block') return;
      const ev = db.set && db.set.bkEvery != null ? +db.set.bkEvery : 1440; if (!(ev > 0) || Date.now() - (+localStorage.getItem('inv_bk_last') || 0) < ev * 60000) return; localStorage.setItem('inv_bk_last', String(Date.now()));
      let b = $('#bkpop'); if (!b) { b = document.createElement('div'); b.id = 'bkpop'; b.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:97;width:min(94vw,460px);box-sizing:border-box;background:#b91c1c;color:#fff;border-radius:14px;padding:12px 14px;text-align:center;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.45)'; document.body.appendChild(b) }
      b.innerHTML = '<b>💾 تنبيه النسخة الاحتياطية</b><div>' + esc($('#bkt').textContent) + '</div><div style="display:flex;gap:8px;justify-content:center;margin-top:8px"><button class="btn" id="bkp_go" style="background:#fff;color:#b91c1c;padding:6px 14px">⚙️ اذهب للإعدادات</button><button class="btn sec" id="bkp_x" style="color:#fff;border-color:#fff;padding:6px 14px">إغلاق</button></div>'; b.style.display = 'block'; try { window.playSound && window.playSound('alert') } catch (e) { }
    } catch (e) { }
  }
  document.addEventListener('click', e => { if (e.target.id === 'bkp_go') { $('#bkpop').style.display = 'none'; $('#bkb').click() } else if (e.target.id === 'bkp_x') $('#bkpop').style.display = 'none' });
  setTimeout(bkTick, 15000); setInterval(bkTick, 60000);
  /* شريط اسم المستخدم والمزامنة جوه الشريط العلوي (مش فوق المحتوى) */
  { const u = document.createElement('div'); u.id = 'ustrip'; $('#topbar').prepend(u); ['cloudst', 'sybadge'].forEach(i => { const e = document.getElementById(i); if (e) u.appendChild(e) }) }
  /* مرتجع/استبدال: قفل كل حاجة لو العميل وصل للحد */
  function lockAll() {
    const rq = [...document.querySelectorAll('#rbox [data-rq]')]; if (!rq.length || !rq.every(i => i.disabled)) return;
    document.querySelectorAll('#rbox [data-ei],#rbox #radd,#rbox #rgo,#rbox [data-edel],#rbox [data-bk]').forEach(el => el.disabled = true);
    if (!$('#rlockmsg')) $('#rbox .card').insertAdjacentHTML('afterbegin', '<div id="rlockmsg" class="ci" style="border-color:var(--bad);color:var(--bad);margin-bottom:10px"><b>🔒 العميل وصل للحد المسموح — الخانات اتقفلت</b></div>')
  }
  { const _d = drawRbox; drawRbox = function () { _d.apply(this, arguments); try { lockAll() } catch (e) { } } }
  $('#rbox').addEventListener('input', () => { try { lockAll() } catch (e) { } });
})();
