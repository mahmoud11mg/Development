const DEF_ADDR = 'مغاغة - المنيا - بجوار ..........';
    const DEF_NOTE = 'يحق لك استبدال المنتج خلال 14 يومًا من تاريخ الاستلام بدون إهلاك المنتج أو الضرر به، مع تقديم ما يثبت عملية الشراء (مثل الفاتورة).\nاستبدال المنتج بآخر جديد دون مقابل في حال تكرار الأعطال خلال شهر.\nالتواصل وتقديم الشكاوى: 01158741215';
    window.isM = p => !!p && /كابل/.test(p.sec || '') && /لفة|بكرة|متر/.test(p.name || ''); let db, rows, cur;

    function seed() {
      const p = []; let id = 1;
      const add = (sec, name, price) => p.push({ id: id++, sec, name, qty: 0, cost: 0, price: price || 0 });
      [['LG', 20], ['Samsung', 22], ['Dell', 24], ['HP', 27], ['MSI', 29], ['Xiaomi', 32]].forEach(([b, z]) => ['عادي', 'فريمليس'].forEach(t => add('الشاشات', `${b} - ${t} - ${z} بوصة`, b === 'LG' && t === 'فريمليس' ? 1900 : 0)));
      ['HP', 'Dell', 'Lenovo'].forEach(b => [14, 17, 20, 22, 24, 27].forEach(z => add('اللابتوبات', `${b} - ${z} بوصة`, b === 'Dell' && z === 27 ? 25000 : 0)));
      add('كابلات', 'PRIN'); add('كابلات', 'VIJA'); add('كابلات', 'HDMI', 150); add('كابلات', 'باور', 100);
      [['وايرلس - شحن', 300], ['وايرلس - حجر', 0], ['عادي', 0]].forEach(([t, pr]) => add('كيبورد', 'كيبورد - ' + t, pr));
      [['وايرلس - شحن', 200], ['وايرلس - حجر', 0], ['عادي', 0]].forEach(([t, pr]) => add('ماوس', 'ماوس - ' + t, pr));
      return { shop: 'Development', seq: 1001, products: p, sales: [] };
    }
    function load() { try { db = JSON.parse(localStorage.getItem(KEY)) } catch (e) { db = null } if (!db || !db.products) db = seed(); db.expenses = db.expenses || []; db.gifts = db.gifts || {}; db.set = Object.assign({ capital: 0, months: 12, turn: 1, disc: 3, rent: 0, util: 0, labor: 0, other: 0 }, db.set || {}) }
    function save() {
      let s; try { s = JSON.stringify(db) } catch (e) { toast('تعذر الحفظ: بيانات تالفة'); return false }
      try { localStorage.setItem(KEY, s); return true } catch (e) { }
      /* المساحة امتلأت: امسح النسخ الاحتياطية الداخلية (بتكرر البيانات) وجرب تاني */
      ['_snaps', '_prev'].forEach(x => { try { localStorage.removeItem(KEY + x) } catch (z) { } });
      try { localStorage.setItem(KEY, s); return true } catch (e) { }
      const mb = (s.length * 2 / 1048576).toFixed(1);
      toast('تعذر الحفظ — حجم البيانات ' + mb + ' ميجا والمتصفح مش مسمح. اعمل نسخة احتياطية (تصدير) فورًا');
      return false
    }
    function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 3000) }

    /* التبويبات */
    document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
      document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('.sec-p').forEach(s => s.classList.toggle('on', s.id === b.dataset.t));
      if (b.dataset.t === 'stock') drawStock(); if (b.dataset.t === 'rep') drawRep(); if (b.dataset.t === 'emp') drawEmp(); if (b.dataset.t === 'hist') drawHist(); if (b.dataset.t === 'inv') drawRows(); if (b.dataset.t === 'cus') drawCus(); if (b.dataset.t === 'ret') { drawRs(); drawRbox() } fnewUpd(); alrChk();
    });

    /* الفاتورة */
    const secs = () => [...new Set(db.products.map(p => p.sec))];
    function secOpts(sel) { return '<option value="">اختر القسم…</option>' + secs().map(s => `<option${s === sel ? ' selected' : ''}>${esc(s)}</option>`).join('') }
    function prodOpts(sel, sec) {
      if (!sec) return '<option value="">اختر القسم أولاً</option>';
      return '<option value="">اختر الصنف…</option>' + db.products.filter(p => p.sec === sec).map(p => `<option value="${p.id}"${p.id == sel ? ' selected' : ''}${p.qty <= 0 && p.id != sel ? ' disabled' : ''}>${esc(p.name)} (${p.qty})</option>`).join('');
    }
    const gp = s => s.gross != null ? s.gross : s.profit + Math.min(s.disc || 0, s.sub || 0);
    function monthExp(m) { return db.expenses.filter(x => x.date.slice(0, 7) === m).reduce((a, x) => a + x.amount, 0) }
    const PF = [['p_cap', 'capital'], ['p_mo', 'months'], ['p_turn', 'turn'], ['p_disc', 'disc'], ['p_rent', 'rent'], ['p_util', 'util'], ['p_labor', 'labor'], ['p_other', 'other']];
    function pricing() {
      const s = db.set, cap = +s.capital || 0;
      const E = (+s.rent || 0) + (+s.util || 0) + Math.max(+s.labor || 0, db.expenses.filter(x => x.emp && String(x.date).slice(0, 7) === ymd(new Date()).slice(0, 7)).reduce((a, x) => a + x.amount, 0)) + (+s.other || 0);
      const T = cap / Math.max(1, +s.months || 12), C = cap * (+s.turn > 0 ? +s.turn : 1);
      const d = Math.min(50, Math.max(0, +s.disc || 0)) / 100, ok = C > 0;
      return { E, T, C, d, ok, m: ok ? (E + T) / C : 0, need: E + T };
    }
    function sug(p) { const k = pricing(); return k.ok && p.cost > 0 ? Math.ceil(p.cost * (1 + k.m) / (1 - k.d) / 5) * 5 : 0 }
    function drawPricing() {
      const s = db.set, k = pricing();
      PF.forEach(([id, key]) => { const el = $('#' + id); if (document.activeElement !== el) el.value = s[key] || '' });
      if (!k.ok) { $('#p_out').innerHTML = 'اكتب رأس المال وبيانات المصاريف علشان يتحسب السعر المقترح.'; return }
      const mon = ymd(new Date()).slice(0, 7), act = db.sales.filter(x => !x.void && x.date.slice(0, 7) === mon).reduce((a, x) => a + x.profit, 0);
      const pct = k.need > 0 ? Math.round(act / k.need * 100) : 0;
      $('#p_out').innerHTML = `<b>الحسبة:</b><br>مصاريف شهرية (إيجار + مرافق + عمالة + أخرى): <b>${fm(k.E)}</b><br>مكسب شهري مطلوب لمضاعفة رأس المال في ${+s.months || 12} شهر: <b>${fm(k.T)}</b><br>إجمالي المطلوب تحقيقه كل شهر: <b>${fm(k.need)}</b><br>بضاعة متوقع بيعها شهرياً (بسعر التكلفة): <b>${fm(k.C)}</b><br>الزيادة اللازمة على سعر التكلفة: <b>${(k.m * 100).toFixed(1)}%</b>${k.d ? ` (+ تعويض خصم ${Math.round(k.d * 100)}%)` : ''}<br>مبيعات شهرية مطلوبة: <b>${fm(k.C * (1 + k.m) / (1 - k.d))}</b><br>المحقق هذا الشهر (مكسب بعد الخصم): <b class="${act >= k.need ? 'pos' : 'low'}">${fm(act)}</b> من ${fm(k.need)} (${pct}%)`;
    }
    PF.forEach(([id, key]) => $('#' + id).addEventListener('input', () => { const v = Math.max(0, +$('#' + id).value || 0); if (EXT[key]) setExp(key, v); else db.set[key] = v; save(); drawStock() }));
    function drawRows() {
      rows.forEach(r => { const p = r.pid && db.products.find(x => x.id == r.pid); if (p) r.price = p.price; if (r.gift && !(p && gvOf(p.id) > 0)) r.gift = false });
      $('#rows').innerHTML = rows.map((r, i) => `<tr><td><select data-i="${i}" data-f="sec">${secOpts(r.sec || '')}</select></td><td><select data-i="${i}" data-f="pid">${prodOpts(r.pid, r.sec || '')}</select></td><td><input type="number" min="${isM(db.products.find(x => x.id == r.pid)) ? 0.1 : 1}" step="${isM(db.products.find(x => x.id == r.pid)) ? 'any' : 1}" value="${r.qty}" data-i="${i}" data-f="qty">${isM(db.products.find(x => x.id == r.pid)) ? ' متر' : ''}</td><td class="pr">${r.pid ? (r.gift ? '<b>هدية 🎁</b>' : fm(r.price)) : '—'}</td><td class="t">${r.gift ? '0' : fm(r.qty * r.price)}</td><td><input type="checkbox" style="width:auto;min-width:0" data-i="${i}" data-f="gift"${r.gift ? ' checked' : ''}${r.pid && gvOf(r.pid) > 0 ? '' : ' disabled'}></td><td><button class="x" data-del="${i}">✕</button></td></tr>`).join('');
      calc();
    }
    function totals() {
      const sub = rows.reduce((a, r) => a + (r.pid && !r.gift ? r.qty * r.price : 0), 0);
      const disc = Math.max(0, +$('#disc').value || 0), taxp = Math.max(0, +$('#taxp').value || 0);
      const net = Math.max(0, rnd2(sub - disc)), tax = rnd2(net * taxp / 100);
      return { sub: rnd2(sub), disc, taxp, net, tax, total: rnd2(net + tax), gv: rows.reduce((a, r) => a + (r.pid && r.gift ? r.qty * gvOf(r.pid) : 0), 0) };
    }
    function calc() {
      const t = totals(); $('#sub').textContent = fm(t.sub); $('#net').textContent = fm(t.net); $('#tax').textContent = fm(t.tax); $('#tot').textContent = fm(t.total); const pv = $('#paid').value; $('#due').textContent = fm(pv === '' ? 0 : Math.max(0, t.total - (+pv || 0)));
      const cost = rows.reduce((a, r) => { const p = r.pid && db.products.find(x => x.id == r.pid); return a + (p ? r.qty * p.cost : 0) }, 0);
      const gross = t.sub - cost, net = t.net - cost, bx = $('#pbox');
      giftPick(); if (!t.sub && !t.gv) { bx.style.display = 'none'; return }
      bx.style.display = 'block';
      bx.innerHTML = `<b>🔒 للمحل فقط (مش بيظهر في الفاتورة)</b><br>تكلفة الأصناف: ${fm(cost)}<br>${gross < 0 ? 'الخسارة' : 'المكسب'} قبل الخصم: <b${gross < 0 ? ' class="low"' : ''}>${fm(Math.abs(gross))}</b><br>الخصم: ${fm(t.sub - t.net)}<br>${net < 0 ? 'الخسارة' : 'المكسب'} بعد الخصم: <b class="${net >= 0 ? 'pos' : 'low'}">${fm(Math.abs(net))}</b>${net < 0 ? '<br>⚠️ الفاتورة دي بخسارة' : ''}${t.gv > 0 ? '<br>🎁 هدايا (مش بتتحاسب على العميل): قيمتها ' + fm(t.gv) + ' — تكلفتها محسوبة في المكسب' : ''}`;
    }
    $('#rows').addEventListener('change', e => {
      const f = e.target.dataset.f, r = rows[e.target.dataset.i];
      if (f === 'sec') { r.sec = e.target.value; r.pid = ''; r.price = 0; r.gift = false; drawRows(); return }
      if (f === 'gift') { r.gift = e.target.checked; drawRows(); return }
      if (f !== 'pid') return;
      const p = db.products.find(x => x.id == e.target.value);
      r.pid = p ? p.id : ''; r.gift = false; r.price = p ? p.price : 0; r.qty = r.qty || 1; drawRows();
    });
    $('#rows').addEventListener('input', e => {
      const f = e.target.dataset.f; if (f !== 'qty' && f !== 'price') return;
      const r = rows[e.target.dataset.i]; r[f] = +e.target.value || 0;
      e.target.closest('tr').querySelector('.t').textContent = fm(r.gift ? 0 : r.qty * r.price); calc();
    });
    $('#rows').addEventListener('click', e => {
      if (e.target.dataset.del == null) return;
      rows.splice(e.target.dataset.del, 1); if (!rows.length) rows.push({ pid: '', qty: 1, price: 0 }); drawRows();
    });
    $('#addrow').onclick = () => { rows.push({ pid: '', qty: 1, price: 0 }); drawRows() };
    ['#disc', '#taxp', '#paid'].forEach(s => $(s).addEventListener('input', calc));
    $('#addr').addEventListener('change', e => { db.addr = e.target.value; save() });
    $('#shopph').addEventListener('change', e => { db.shopPhone = e.target.value.trim(); save(); toast('تم حفظ رقم المحل — هيظهر في كل الفواتير') });
    $('#note').addEventListener('change', e => { db.note = e.target.value; save() });
    /* العميل السابق */
    function custList() { $('#dl_cust').innerHTML = [...new Set(db.sales.map(s => s.cust))].map(c => `<option value="${esc(c)}">`).join('') }
    function custInfo() {
      const nm = $('#cust').value.trim().toLowerCase(), ph = $('#phone').value.replace(/\D/g, '');
      const mt = s => ((ph.length >= 8 && s.phone && waNum(s.phone) === waNum(ph)) || (nm && s.cust.trim().toLowerCase() === nm)), m = db.sales.filter(s => !s.void && !s.ret && mt(s)), rh = db.sales.filter(s => !s.void && s.ret && mt(s)), rw = rh.length ? '<div class="sg low">⚠️ سبق: استبدال ' + rh.filter(s => s.kind === 'استبدال').length + ' — مرتجع ' + rh.filter(s => s.kind === 'مرتجع').length + '</div>' : '';
      const box = $('#cinfo');
      if (!m.length) { box.innerHTML = (nm || ph.length >= 8) ? '<div class="ci">🆕 عميل جديد (لا توجد فواتير سابقة)</div>' + rw : ''; return }
      const a = agg(m), last = m[m.length - 1], dsc = m.reduce((x, s) => x + s.disc, 0);
      box.innerHTML = `<div class="ci old">✅ <b>عميل سابق:</b> ${esc(last.cust)} — ${a.n} فاتورة، إجمالي مشترياته ${fm(a.tot)} ج.م، آخر فاتورة ${esc(last.date)}.<br>آخر خصم أخده: ${fm(last.disc)} ج.م — إجمالي الخصومات اللي أخدها: ${fm(dsc)} ج.م</div>${rw}`;
    }
    ['#cust', '#phone'].forEach(s => $(s).addEventListener('input', custInfo));
    $('#cust').addEventListener('change', () => { const nm = $('#cust').value.trim().toLowerCase(), l = [...db.sales].reverse().find(s => s.cust.trim().toLowerCase() === nm); if (l && l.phone && !$('#phone').value.trim()) $('#phone').value = l.phone; custInfo() });
    $('#phone').addEventListener('change', () => { const ph = waNum($('#phone').value), l = [...db.sales].reverse().find(s => s.phone && waNum(s.phone) === ph); if (l && !$('#cust').value.trim()) $('#cust').value = l.cust; custInfo() });

    function newInvoice() {
      cur = null; rows = [{ pid: '', qty: 1, price: 0 }];
      ['#cust', '#phone'].forEach(s => $(s).value = ''); $('#disc').value = 0; $('#taxp').value = 0; $('#paid').value = '';
      $('#date').value = ymd(new Date()); $('#shop').value = SHOP; $('#warn').value = 1; $('#waru').value = '30';
      $('#addr').value = db.addr || DEF_ADDR; $('#shopph').value = db.shopPhone || ''; $('#note').value = db.note || DEF_NOTE; custList(); custInfo();
      $('#fs').disabled = false; $('#fs2').disabled = false; $('#save').disabled = false; $('#fb').style.display = 'none'; $('#gfb').style.display = 'none';
      drawRows(); showPrev(null); fnewUpd(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    let CBUSY = null;
    function commit() {
      if (cur) return Promise.resolve(cur);
      if (CBUSY) return CBUSY;
      CBUSY = commit0().catch(e => { console.error(e); toast('حصل خطأ أثناء الحفظ'); return null }).finally(() => { CBUSY = null });
      return CBUSY;
    }
    async function commit0() {
      const cust = $('#cust').value.trim();
      if (!cust) { toast('اكتب اسم العميل'); return null }
      if (!(warDays() > 0)) { toast('اكتب فترة الضمان'); return null }
      const items = rows.filter(r => r.pid && db.products.some(x => x.id == r.pid)).map(r => { const p = db.products.find(x => x.id == r.pid); const g = r.gift && gvOf(p.id) > 0; return { pid: p.id, sec: p.sec, name: p.name, qty: +r.qty, price: g ? 0 : p.price, cost: p.cost, ...(g ? { gift: 1, gv: p.price, lp: p.price } : {}) } });
      if (!items.length) { toast('أضف صنف واحد على الأقل'); return null }
      const nop = items.find(i => !i.gift && !(i.price > 0)); if (nop) { toast('حدد سعر بيع "' + nop.name + '" في المخزن الأول'); return null }
      const need = {};
      for (const it of items) { if (!(it.qty > 0)) { toast('الكمية غير صحيحة'); return null } need[it.pid] = (need[it.pid] || 0) + it.qty }
      for (const id in need) { const p = db.products.find(x => x.id == id); if (need[id] > p.qty) { toast(`المتاح من ${p.name} هو ${p.qty} فقط`); return null } }
      const t = totals();
      const f = { date: $('#date').value || ymd(new Date()), ts: Date.now(), cust, phone: $('#phone').value.trim(), pay: $('#pay').value, items, disc: t.disc, taxp: t.taxp, sub: t.sub, giftV: t.gv, tax: t.tax, total: t.total, paid: ($('#paid').value === '' ? t.total : Math.min(t.total, Math.max(0, +$('#paid').value || 0))), gender: $('#gen').value, war: warDays(), warTxt: warTxt(), note: $('#note').value, addr: $('#addr').value.trim(), biz: ($('#biz') ? $('#biz').value.trim() : ''), gross: t.sub - items.reduce((a, i) => a + i.qty * i.cost, 0), profit: t.net - items.reduce((a, i) => a + i.qty * i.cost, 0) };
      const by = window.INV_USER || '', byId = window.INV_UID || '';
      const mk = n => ({ by, byId, no: n, ...f });
      const logs = Object.keys(need).map(id => { const p = db.products.find(x => x.id == id); const e = { t: Date.now(), n: p.name, q: -need[id], w: 'فاتورة' }; return { m: lgMo(e), e } });
      const unlock = () => { if (!cur) { $('#save').disabled = false; $('#fs').disabled = false; $('#fs2').disabled = false } };
      $('#save').disabled = true; $('#fs').disabled = true; $('#fs2').disabled = true;
      if (SY && SY.commitSale) {
        /* وضع المزامنة: رقم الفاتورة + خصم المخزن + السجل في عملية واحدة على السحابة (آمنة مع تعدد الموظفين) */
        toast('جاري الحفظ…');
        let r = null;
        try { r = await SY.commitSale(need, logs, Math.max(db.seq || 1, db.sales.reduce((m, x) => Math.max(m, +x.no || 0), 0) + 1), mk) }
        catch (e) { console.error(e); toast('تعذر الحفظ على السحابة — اتأكد من الإنترنت وشوف سجل الفواتير قبل ما تعيد المحاولة'); unlock(); return null }
        if (r && r.err === 'qty') {
          try {
            const o = JSON.parse(r.prod), i = db.products.findIndex(x => String(x.id) === String(r.pid)); if (i >= 0) db.products[i] = o; SYsent['p:' + r.pid] = r.prod;
            toast('المتاح من ' + o.name + ' بقى ' + r.avail + ' فقط — موظف تاني باع منه. عدّل الكمية وحاول تاني')
          } catch (e) { toast('الكمية المتاحة اتغيرت — حدّث الصفحة') }
          drawRows(); unlock(); return null
        }
        for (const id in r.prods) { const i = db.products.findIndex(x => String(x.id) === String(id)); if (i >= 0) db.products[i] = JSON.parse(r.prods[id]); SYsent['p:' + id] = r.prods[id] }
        for (const m in r.logs) { db.log = (db.log || []).filter(x => lgMo(x) !== m).concat(JSON.parse(r.logs[m])).sort((a, b) => a.t - b.t); SYsent['l:' + m] = r.logs[m] }
        cur = JSON.parse(r.sale); db.sales.push(cur); SYsent['s:' + cur.no] = r.sale; db.seq = Math.max(db.seq || 0, cur.no + 1);
      } else {
        /* بدون مزامنة (أوفلاين): زي الأول، محلي */
        for (const id in need) { const p = db.products.find(x => x.id == id); p.qty -= need[id]; lg(p, -need[id], 'فاتورة') }
        cur = mk(db.seq++); db.sales.push(cur);
      }
      giftDone(cur); giftChk(cur); save(); setTimeout(() => { try { makePdf(cur).catch(() => { }) } catch (e) { } }, 50);
      $('#fs').disabled = true; $('#fs2').disabled = true; $('#save').disabled = true; drawRows(); showPrev(cur); fnewUpd();
      window.INV_LAST = { no: cur.no, cust: cur.cust, phone: cur.phone, t: Date.now() }; try { window.invBeat && window.invBeat() } catch (e) { }
      toast(cur.profit < 0 && cur.sub > 0 ? '⚠️ تم الحفظ — بس الفاتورة دي بخسارة!' : 'تم حفظ الفاتورة وخصم الكميات من المخزن');
      return cur;
    }
    $('#save').onclick = commit;
    $('#newinv').onclick = newInvoice;

    /* PDF + واتساب */
    /* الفاتورة: كل الأصناف بالسيريالات بتاعتها — لو الفاتورة كبيرة (مثلاً تاجر اشترى 300 صنف) بتتقسم على صفحات A4 من غير ما يتقطع صف */
    const SN_RE = /\s—\s(?:SN|Serial):\s*([\s\S]*)$/i;
    function itemSn(i) {
      let nm = String(i.name == null ? '' : i.name), sn = i.sn || '';
      const m = nm.match(SN_RE); if (m) { nm = nm.slice(0, m.index); if (!sn) sn = m[1] }
      return { nm, l: String(sn || '').split(/[،,\n;]+/).map(x => x.trim()).filter(Boolean) }
    }
    const bizOf = s => s.biz || ((window.__merch && window.__merch.of(s.cust, s.phone)) || {}).biz || '';
    /* فاتورة تاجر: الصفحة الأولى بدون سيريالات، والسيريالات في صفحات تالية منظمة (م / القسم / الصنف / SN) */
    const merchantInv = s => !s.ret && !!(s.biz || (window.__merch && window.__merch.of(s.cust, s.phone)));
    function snRows(s) {
      const td = 'padding:7px;border:1px solid #bbb;text-align:center', out = []; let n = 0;
      (s.items || []).forEach(i => { const x = itemSn(i), sec = esc(i.sec || (db.products.find(z => z.id == i.pid) || {}).sec || '-'); x.l.forEach(sn => { n++; out.push(`<tr data-r="1" style="page-break-inside:avoid"><td style="${td}">${n}</td><td style="${td}">${sec}</td><td style="${td}">${esc(x.nm)}</td><td style="${td};direction:ltr;font-family:Consolas,Menlo,monospace;font-size:13px">${esc(sn)}</td></tr>`) }) });
      return out
    }
    function itemRows(s) {
      const th = 'padding:8px;border:1px solid #999;text-align:center', td = 'padding:8px;border:1px solid #bbb;text-align:center', out = [];
      const sn = 'font-size:11px;color:#333;margin-top:4px;line-height:1.7;direction:ltr;text-align:left;font-family:Consolas,Menlo,monospace;word-break:break-all', mer = merchantInv(s);
      (s.items || []).forEach((i, k) => {
        const x = itemSn(i), first = mer ? [] : x.l.slice(0, 12), more = mer ? [] : x.l.slice(12);
        out.push(`<tr data-r="1" style="page-break-inside:avoid"><td style="${td}">${k + 1}</td><td style="${td}">${esc(i.sec || (db.products.find(z => z.id == i.pid) || {}).sec || '-')}</td><td style="${td}">${esc(x.nm)}${first.length ? `<div style="${sn}">SN: ${first.map(esc).join(' &nbsp;·&nbsp; ')}${more.length ? ' &nbsp;(' + x.l.length + ' Serial — الباقي أسفل)' : ''}</div>` : ''}</td><td style="${td}">${i.qty}</td><td style="${td}">${i.gift ? 'هدية 🎁' : fm(i.price)}</td><td style="${td}">${i.gift ? 'هدية 🎁' : fm(i.qty * i.price)}</td></tr>`);
        for (let n = 0; n < more.length; n += 48) {
          const ch = more.slice(n, n + 48);
          out.push(`<tr data-r="1" style="page-break-inside:avoid"><td colspan="6" style="padding:6px 8px;border:1px solid #bbb;background:#f6f7fa"><div style="font-size:11px;color:#444;margin-bottom:2px;direction:rtl">تابع Serial: ${esc(x.nm)} (${12 + n + 1} – ${12 + n + ch.length} من ${x.l.length})</div><div style="${sn}">${ch.map(esc).join(' &nbsp;·&nbsp; ')}</div></td></tr>`)
        }
      });
      return out
    }
    /* o = { rows: [html...], first, last, page, pages } — من غير o بترجع الفاتورة كاملة في صفحة واحدة طويلة (للمعاينة) */
    function sheet(s, o) {
      o = o || {}; const full = !o.rows, th = 'padding:8px;border:1px solid #999;text-align:center;color:#fff;background:#1f3a68';
      const rowsH = (full ? itemRows(s) : o.rows).join(''), showHead = full || o.first, showFoot = full || o.last;
      const pageStyle = o.rows ? ';height:1123px;overflow:hidden' : '';
      const strip = (!full && !o.first) ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:#555;border-bottom:2px solid #1f3a68;padding-bottom:6px;margin-bottom:10px"><b>${esc(SHOP)} — ${s.ret ? 'إيصال ' + esc(s.kind || '') : 'فاتورة'} رقم ${s.no}</b><span>صفحة ${o.page} من ${o.pages}</span></div>` : '';
      const head = showHead ? `<div class="sh-head"><div style="display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:14px;border-bottom:3px solid #1f3a68;margin-bottom:16px"><div style="flex:1;line-height:1.9"><div style="font-size:32px;font-weight:700;color:#1f3a68">${esc(SHOP)}</div><div style="font-size:15px;color:#333">العنوان: ${esc(s.addr || db.addr || DEF_ADDR)}</div>${db.shopPhone ? `<div style="font-size:15px;color:#333">للتواصل: <b dir="ltr" style="unicode-bidi:embed">${esc(db.shopPhone)}</b></div>` : ''}</div><img src="${(db.set && db.set.logoW) || LOGO}" style="width:150px;height:150px;flex:none"></div><h1 style="text-align:center;margin:0 0 16px;font-size:24px">${s.ret ? 'إيصال ' + s.kind + ' (على فاتورة ' + s.ref + ')' : 'فاتورة البيع'}</h1>
<table style="width:100%;font-size:15px;margin-bottom:16px;border-collapse:collapse"><tr><td style="padding:4px">رقم الفاتورة: <b>${s.no}</b></td><td style="padding:4px">التاريخ: <b>${esc(s.date)}</b>${tmOf(s) ? ' &nbsp;الوقت: <b dir="ltr" style="unicode-bidi:embed">' + tmOf(s) + '</b>' : ''}</td></tr><tr><td style="padding:4px">اسم العميل: <b>${esc(s.cust)}</b></td><td style="padding:4px">رقم الهاتف: <b>${esc(s.phone)}</b></td></tr>${bizOf(s) ? `<tr><td style="padding:4px" colspan="2">اسم المؤسسة / المحل: <b>${esc(bizOf(s))}</b></td></tr>` : ''}${s.ret && s.nopay ? '' : `<tr><td style="padding:4px" colspan="2">${s.ret && s.total < 0 ? 'طريقة الاسترداد' : 'طريقة الدفع'}: <b>${esc(s.pay)}</b></td></tr>`}${warRow(s)}</table>
</div>` : strip;
      const tbl = rowsH ? `${o.sn ? '<div style="font-weight:700;margin:4px 0 8px;font-size:16px">🔢 بيان الأرقام التسلسلية (Serial Number)</div>' : ''}<table style="width:100%;border-collapse:collapse;font-size:14px"><tr class="sh-th" style="background:#1f3a68;color:#fff">${(o.sn ? ['م', 'القسم', 'الصنف', 'SN'] : ['م', 'القسم', 'الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي']).map(h => `<th style="${th}">${h}</th>`).join('')}</tr>${rowsH}</table>` : '';
      const foot = showFoot ? `<div class="sh-foot"><div style="width:300px;margin:16px 0 0 auto;font-size:15px">
${s.ret ? '' : `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>الإجمالي قبل الخصم</span><span>${fm(s.sub)}</span></div>`}
${s.ret ? '' : `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>الخصم</span><span>${fm(s.disc)}</span></div>`}
${(s.ret && !(s.tax > 0)) ? '' : `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>${s.ret ? 'ضريبة الاستبدال على العميل' : 'الضريبة'} (${s.taxp}%)</span><span>${fm(s.tax)}</span></div>`}
<div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #111;font-weight:700;font-size:18px"><span>${s.ret ? (s.total < 0 ? 'المبلغ المردود للعميل' : s.total > 0 ? 'المبلغ المطلوب من العميل' : 'لا يوجد فرق في السعر') : 'الإجمالي النهائي'}</span><span>${fm(s.ret ? Math.abs(s.total) : s.total)} ج.م</span></div>${s.ret && s.total < 0 && s.off > 0 ? `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>منها سداد من المتبقي على العميل</span><span>${fm(s.off)}</span></div><div style="display:flex;justify-content:space-between;padding:3px 0;font-weight:700"><span>المسلّم للعميل فعلياً</span><span>${fm(-s.total - s.off)} ج.م</span></div>` : ''}${due(s) > 0 ? `<div style="display:flex;justify-content:space-between;padding:3px 0"><span>المدفوع</span><span>${fm(pd(s))}</span></div><div style="display:flex;justify-content:space-between;padding:3px 0;font-weight:700"><span>المتبقي</span><span>${fm(due(s))} ج.م</span></div>` : ''}</div>
<div style="position:relative;margin-top:70px;font-size:13px;line-height:1.9;white-space:pre-line"><img src="${(db.set && db.set.sealW) || SEAL}" style="position:absolute;left:20px;top:-80px;width:190px;height:190px;transform:rotate(-10deg);opacity:.9"><b>ملاحظات:</b>
${s.ret ? '' : `فترة الضمان: ${esc(s.warTxt || (s.war ? s.war + ' يوم' : 'شهر'))} (من تاريخ الشراء: <span dir="ltr">${esc(s.date)}</span>${tmS(s)})
`}${esc(s.note)}</div>${sigHtml(s)}${s.gift ? `<div style="margin-top:18px;padding:12px;border:2px dashed #1f3a68;border-radius:10px;text-align:center;font-size:16px;font-weight:700">🎁 مبروك! استحقيت هدية من ${esc(SHOP)} — تقدر تستلمها من المحل</div>` : ''}</div>` : '';
      const snFull = (full && merchantInv(s)) ? (() => { const r = snRows(s); return r.length ? `<div style="font-weight:700;margin:22px 0 8px;font-size:16px">🔢 بيان الأرقام التسلسلية (Serial Number)</div><table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#1f3a68;color:#fff">${['م', 'القسم', 'الصنف', 'SN'].map(h => `<th style="${th}">${h}</th>`).join('')}</tr>${r.join('')}</table>` : '' })() : '';
      return `<div class="sh-wrap" style="font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl;color:#111;background:#fff;padding:40px;width:794px;box-sizing:border-box${pageStyle}">${head}${tbl}${foot}${snFull}</div>`;
    }
    /* تقسيم الفاتورة على صفحات حسب الارتفاع الحقيقي بعد الرسم */
    function paginate(s) {
      const el = $('#sheet'), rows = itemRows(s); el.innerHTML = sheet(s, { rows, first: true, last: true, page: 1, pages: 1 });
      const q = c => el.querySelector(c), H = n => n ? n.offsetHeight : 0, trs = [...el.querySelectorAll('tr[data-r]')], hs = trs.map(H);
      const CAP = 1015, head = H(q('.sh-head')), th = H(q('.sh-th')), foot = H(q('.sh-foot')), strip = 34, pages = []; let cur = [], used = head + th, firstPg = true;
      rows.forEach((r, i) => { if (used + hs[i] > CAP && cur.length) { pages.push({ rows: cur, first: firstPg }); firstPg = false; cur = []; used = strip + th } cur.push(r); used += hs[i] });
      if (used + foot > CAP && cur.length) { pages.push({ rows: cur, first: firstPg }); pages.push({ rows: [], first: false }) } else pages.push({ rows: cur, first: firstPg });
      const SP = [], sr = merchantInv(s) ? snRows(s) : [];
      if (sr.length) {
        el.innerHTML = sheet(s, { rows: sr, sn: true, first: false, last: false, page: 1, pages: 1 });
        const sh = [...el.querySelectorAll('tr[data-r]')].map(H), th2 = H(q('.sh-th')), base = strip + th2 + 40; let c2 = [], u2 = base;
        sr.forEach((r, i) => { if (u2 + sh[i] > CAP && c2.length) { SP.push({ rows: c2, sn: true, first: false }); c2 = []; u2 = base } c2.push(r); u2 += sh[i] });
        if (c2.length) SP.push({ rows: c2, sn: true, first: false })
      }
      const nIt = pages.length, all = pages.concat(SP);
      all.forEach((p, i) => { p.page = i + 1; p.pages = all.length; p.last = !p.sn && i === nIt - 1 });
      return all
    }
    async function makePdf(s) {
      const el = $('#sheet'); try { await document.fonts.ready } catch (e) { }
      /* اللوجو والختم لازم يتحملوا قبل القياس */
      el.innerHTML = sheet(s, { rows: [], first: true, last: true, page: 1, pages: 1 }); try { await Promise.all([...el.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r }))) } catch (e) { }
      const pages = paginate(s), pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
      for (let n = 0; n < pages.length; n++) {
        if (pages.length > 2) toast('جاري تجهيز صفحة ' + (n + 1) + ' من ' + pages.length + '…');
        el.innerHTML = sheet(s, pages[n]); try { await Promise.all([...el.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r }))) } catch (e) { }
        const cv = await html2canvas(el, { scale: pages.length > 12 ? 1.6 : 2, backgroundColor: '#fff', windowWidth: 794 });
        if (n) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, 297);
        cv.width = cv.height = 0
      }
      return pdf.output('blob')
    }
    function waNum(p) {
      let n = String(p).replace(/\D/g, '');
      if (n.startsWith('00')) return n.slice(2);
      if (n.startsWith('20')) return n;
      if (n.startsWith('0')) return '2' + n;
      return '20' + n;
    }
    function dlAnchor(blob, name, blank) {
      const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u;
      if (blank) { a.target = '_blank'; a.rel = 'noopener' } else a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return u
    }
    async function savePdfFile(blob, name) {
      let d = null; try { d = window.claude && await window.claude.use('downloads') } catch (e) { }
      if (d) {
        try { await d.save({ filename: name, data: blob }); return true }
        catch (e) { if (e && e.code === 'declined') return false; window.__dlErr = (e && (e.code || e.message)) || 'unknown' }
      }
      /* بديل: تحميل عادي، وبعده فتح الملف في تبويب جديد */
      try {
        if (navigator.canShare && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
          const f = new File([blob], name, { type: blob.type || 'application/octet-stream' });
          if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true }
        }
      } catch (e) { if (e && e.name === 'AbortError') return false }
      try { dlAnchor(blob, name, false) } catch (e) { }
      try { const w = window.open(URL.createObjectURL(blob), '_blank'); if (w) return true } catch (e) { }
      try { dlAnchor(blob, name, true); return true } catch (e) { }
      toast('تعذر حفظ الملف' + (window.__dlErr ? ' (' + window.__dlErr + ')' : '') + ' — افتح التطبيق من ملف HTML على الجهاز مباشرة');
      return false
    }
    async function printInv(s, btn) {
      const old = btn.textContent; btn.disabled = true; btn.textContent = 'جاري التجهيز…';
      try { const blob = await makePdf(s); if (await savePdfFile(blob, `Invoice-${s.no}.pdf`)) toast('افتح ملف الـ PDF من التحميلات واطبعه') }
      catch (e) { toast('حصل خطأ في تجهيز الفاتورة') }
      finally { btn.disabled = false; btn.textContent = old }
    }
    async function sendWA(s, btn) {
      const old = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'جاري تجهيز الـ PDF…' }
      const text = 'أهلاً بحضرتك أستاذ ' + s.cust;
      try {
        const blob = await makePdf(s), name = `Invoice-${s.no}.pdf`;
        const file = new File([blob], name, { type: 'application/pdf' });
        const MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform));
        if (MOB && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text }); return } catch (e) { if (e.name === 'AbortError') return }
        }
        await savePdfFile(blob, name);
        let fb = document.getElementById('wafb');
        if (!fb) { fb = document.createElement('div'); fb.id = 'wafb'; fb.className = 'ci'; fb.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:150;max-width:92%;width:420px;background:var(--card);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);line-height:1.9;box-sizing:border-box'; document.body.appendChild(fb) }
        fb.style.display = 'block';
        fb.innerHTML = `✅ تم تحميل ملف الـ PDF على جهازك.<br>اضغط «فتح واتساب» وبعدها أرفق الملف (زر 📎 أو اسحبه داخل المحادثة).<br><a class="btn ok" style="display:inline-block;margin-top:8px;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(s.phone)}?text=${encodeURIComponent(text)}">فتح واتساب</a> <button class="btn sec" id="wafbx" style="margin-top:8px">إغلاق</button>`;
        document.getElementById('wafbx').onclick = () => { fb.style.display = 'none' };
      } catch (e) { toast('حصل خطأ في تجهيز الـ PDF') }
      finally { if (btn) { btn.disabled = false; btn.textContent = old } }
    }
    $('#send').onclick = async () => {
      const ph = (cur ? cur.phone : $('#phone').value).replace(/\D/g, ''); if (!/^(20|0)?1[0125]\d{8}$/.test(ph)) { toast('رقم الهاتف غير صحيح (مثال: 01012345678)'); return }
      const s = await commit(); if (s) sendWA(s, $('#send'));
    };
    $('#print').onclick = async () => { const s = await commit(); if (s) printInv(s, $('#print')) };

    /* المخزن */
    function fillSecs() {
      const ss = secs(), cs = $('#s_sec').value, cq = $('#qs').value;
      $('#s_sec').innerHTML = '<option value="">— اختر القسم —</option>' + ss.map(s => `<option>${esc(s)}</option>`).join('') + '<option value="__new__">➕ قسم جديد…</option>';
      $('#qs').innerHTML = '<option value="">كل الأقسام</option><option value="__low__">⚠️ النواقص فقط</option>' + ss.map(s => `<option>${esc(s)}</option>`).join('');
      $('#s_sec').value = (ss.includes(cs) || cs === '__new__') ? cs : ''; $('#qs').value = (ss.includes(cq) || cq === '__low__') ? cq : '';
      const ms = $('#m_sec'), cm = ms.value; ms.innerHTML = ss.map(x => `<option>${esc(x)}</option>`).join(''); if (ss.includes(cm)) ms.value = cm;
    }
    function nameList() { const s = $('#s_sec').value; $('#dl_name').innerHTML = db.products.filter(p => p.sec === s).map(p => `<option value="${esc(p.name)}">`).join('') }
    const SZ_RE = /شاش|لابتوب|laptop|monitor|screen/i;
    const isSz = sec => SZ_RE.test(sec || '');
    const szOf = p => { if (p.size > 0) return p.size; const m = String(p.name).match(/(\d+(?:\.\d+)?)\s*بوصة/); return m ? +m[1] : 0 };
    const szCell = p => isSz(p.sec) ? `<input type="number" min="0" step="any" style="min-width:70px" value="${szOf(p) || ''}" placeholder="بوصة" data-id="${p.id}" data-f="size">` : '—';
    function drawStock() {
      drawPricing(); fillSecs(); nameList();
      const q = $('#q').value.trim().toLowerCase(), f = $('#qs').value;
      $('#st').innerHTML = db.products.filter(p => (!f || (f === '__low__' ? p.qty <= 5 : p.sec === f)) && (!q || p.name.toLowerCase().includes(q))).map(p => `<tr><td><select data-id="${p.id}" data-f="sec" style="min-width:110px">${secs().map(x => `<option${x === p.sec ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></td><td><input style="min-width:160px" value="${esc(p.name)}" data-id="${p.id}" data-f="name"></td><td>${szCell(p)}</td><td><input type="number" min="0" class="${p.qty <= 5 ? 'low' : ''}" value="${p.qty}" data-id="${p.id}" data-f="qty"></td><td><input type="number" min="0" value="${p.cost}" data-id="${p.id}" data-f="cost"></td><td><input type="number" min="0" class="${p.price > 0 && p.cost > 0 && p.price < sug(p) ? 'low' : ''}" value="${p.price}" data-id="${p.id}" data-f="price"></td><td>${p.cost > 0 ? `<button class="sb" data-sugp="${p.id}">${fm(sug(p))} ✓</button>` : '—'}</td><td><button class="x" data-del="${p.id}" title="حذف">🗑</button></td></tr>`).join('');
    }
    $('#q').addEventListener('input', drawStock); $('#qs').addEventListener('change', drawStock);
    $('#s_sec').addEventListener('change', () => { $('#nsl').style.display = $('#s_sec').value === '__new__' ? 'block' : 'none'; nameList() });
    function stRow(p, tr) {
      if (!tr) return;
      const q = tr.querySelector('[data-f="qty"]'), pr = tr.querySelector('[data-f="price"]');
      if (q) q.classList.toggle('low', p.qty <= 5);
      if (pr) pr.classList.toggle('low', p.price > 0 && p.cost > 0 && p.price < sug(p));
      if (tr.cells[6]) tr.cells[6].innerHTML = p.cost > 0 ? `<button class="sb" data-sugp="${p.id}">${fm(sug(p))} ✓</button>` : '—';
    }
    $('#st').addEventListener('change', e => {
      const p = db.products.find(x => x.id == e.target.dataset.id), f = e.target.dataset.f; if (!p) return;
      const v = e.target.value, tr = e.target.closest('tr');
      if (f === 'size') { const n = Math.max(0, +v || 0); p.size = n; e.target.value = n || ''; const m = /(\d+(?:\.\d+)?)(\s*بوصة)/; if (n > 0 && m.test(p.name)) { const nn = p.name.replace(m, (a, b, c) => n + c); if (!db.products.some(x => x.id !== p.id && x.sec === p.sec && x.name === nn)) p.name = nn } save(); drawStock(); toast('تم تحديث المقاس'); return }
      if (f === 'sec') { if (db.products.some(x => x.id !== p.id && x.sec === v && x.name === p.name)) { toast('فيه صنف بنفس الاسم في القسم ده'); drawStock(); return } p.sec = v; save(); drawStock(); toast('تم نقل الصنف للقسم'); return }
      if (f === 'name') {
        const nn = v.trim();
        if (!nn || db.products.some(x => x.id !== p.id && x.sec === p.sec && x.name === nn)) { toast('الاسم فاضي أو مكرر في نفس القسم'); e.target.value = p.name; return }
        p.name = nn;
      } else { const o = p[f]; p[f] = Math.max(0, +v || 0); e.target.value = p[f]; if (f === 'qty' && p.qty !== o) { lg(p, p.qty - o, 'تعديل يدوي'); try { drawLog() } catch (z) { } } }
      save(); stRow(p, tr); toast('تم التحديث');
    });
    function delSerialDlg(p){const d=document.createElement('dialog');d.className='pop';d.innerHTML='<h3 style="margin:0 0 8px">🗑 '+esc(p.name)+'</h3><p style="margin:0 0 8px">اختار السيريال اللي عايز تحذفه:</p><div style="max-height:40vh;overflow:auto;line-height:2.2">'+p.serials.map((x,i)=>'<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" value="'+i+'" style="width:auto">'+esc(x)+'</label>').join('')+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-a="s">🗑 حذف المحدد</button><button class="btn sec" data-a="p" style="color:var(--bad)">🗑 حذف الصنف كله</button><button class="btn sec" data-a="c">إلغاء</button></div>';document.body.appendChild(d);d.showModal();d.onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;if(a==='s'){const ix=[...d.querySelectorAll('input:checked')].map(i=>+i.value);if(!ix.length){toast('اختار سيريال واحد على الأقل');return}const n=ix.length,o=p.qty;p.serials=p.serials.filter((_,i)=>!ix.includes(i));p.qty=Math.max(0,p.qty-n);lg(p,p.qty-o,'حذف سيريال');save();drawStock();toast('تم حذف '+n+' سيريال')}else if(a==='p'){db.products=db.products.filter(x=>x.id!=p.id);save();drawStock();toast('تم حذف الصنف')}d.close();d.remove()}}
$('#st').addEventListener('click', e => { const sg = e.target.closest('[data-sugp]');
      if (sg) { const p = db.products.find(x => x.id == sg.dataset.sugp); if (p) { p.price = sug(p); save(); const tr = sg.closest('tr'), pi = tr && tr.querySelector('[data-f="price"]'); if (pi) pi.value = p.price; stRow(p, tr); toast('تم تطبيق السعر المقترح') } return }
      const b = e.target.closest('[data-del]'); if (!b) return; { const pp = db.products.find(x => x.id == b.dataset.del); if (pp && (pp.serials || []).length) { delSerialDlg(pp); return } } if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'تأكيد الحذف؟'; return }
      db.products = db.products.filter(x => x.id != b.dataset.del); save(); drawStock(); toast('تم حذف الصنف');
    });
    $('#s_add').onclick = () => {
      let sec = $('#s_sec').value; if (sec === '__new__') sec = $('#s_newsec').value.trim();
      let name = $('#s_name').value.trim(); const qty = +$('#s_qty').value || 0, size = +($('#s_size') && $('#s_size').value) || 0;
      const cost = $('#s_cost').value, price = $('#s_price').value;
      if (!sec) { toast('اختر القسم أولاً'); return }
      if (!name) { toast('اكتب اسم الصنف'); return }
      if (size > 0 && isSz(sec) && !/بوصة|inch/i.test(name)) name += ' - ' + size + ' بوصة';
      let p = db.products.find(x => x.sec === sec && x.name === name);
      if (!p) {
        p = { id: Math.max(0, ...db.products.map(x => x.id)) + 1, sec, name, qty: 0, cost: 0, price: 0 }; db.products.push(p);
      }
      if (size > 0 && isSz(sec)) p.size = size;
      if (cost !== '' && qty > 0 && p.qty > 0 && p.cost > 0 && +cost !== p.cost) p.cost = Math.round((p.qty * p.cost + qty * +cost) / (p.qty + qty) * 100) / 100; else if (cost !== '') p.cost = +cost;
      p.qty = Math.max(0, p.qty + qty); if (qty) lg(p, qty, 'إضافة للمخزن');
      if (price !== '') p.price = +price;
      save(); drawStock(); $('#s_sec').value = sec; $('#nsl').style.display = 'none'; $('#s_newsec').value = ''; nameList(); toast(`تمت الإضافة. المتاح من ${p.name}: ${p.qty}`);
      ['#s_name', '#s_cost', '#s_price', '#s_size'].forEach(s => $(s).value = ''); $('#s_qty').value = 1;
    };

    /* التقارير */
    function agg(l) { return { n: l.filter(s => !s.ret).length, tot: l.reduce((a, s) => a + s.total, 0), pr: l.reduce((a, s) => a + s.profit, 0), gr: l.reduce((a, s) => a + gp(s), 0) } }
    function kp(a, ex) {
      let r = `<div><span>عدد الفواتير</span><b>${a.n}</b></div><div><span>المبيعات</span><b>${fm(a.tot)}</b></div><div><span>المكسب قبل الخصم</span><b>${fm(a.gr)}</b></div><div><span>الخصومات</span><b class="low">${fm(a.gr - a.pr)}</b></div><div><span>${a.pr < 0 ? 'الخسارة' : 'المكسب'} بعد الخصم</span><b class="${a.pr >= 0 ? 'pos' : 'low'}">${fm(Math.abs(a.pr))}</b></div>`;
      if (ex != null) { const n = a.pr - ex; r += `<div><span>المصاريف (إيجار/مرافق/عمالة)</span><b class="low">${fm(ex)}</b></div><div><span>صافي الربح بعد المصاريف</span><b class="${n >= 0 ? 'pos' : 'low'}">${fm(n)}</b></div>` }
      return r;
    }
    function group(list, len) { const m = {}; list.forEach(s => { const k = s.date.slice(0, len); (m[k] = m[k] || []).push(s) }); return Object.keys(m).sort().reverse().map(k => [k, agg(m[k])]) }
    function drawRep() {
      const today = ymd(new Date()), mon = today.slice(0, 7), S = db.sales.filter(s => !s.void), E = db.expenses;
      const cls = n => n >= 0 ? 'pos' : 'low';
      $('#k_day').innerHTML = kp(agg(S.filter(s => s.date === today)));
      $('#k_mon').innerHTML = kp(agg(S.filter(s => s.date.slice(0, 7) === mon)), monthExp(mon));
      const row = (k, a) => `<tr><td>${k}</td><td>${a.n}</td><td>${fm(a.tot)}</td><td>${fm(a.gr)}</td><td class="low">${fm(a.gr - a.pr)}</td><td class="${cls(a.pr)}">${fm(a.pr)}</td></tr>`;
      $('#t_day').innerHTML = group(S.filter(s => s.date.slice(0, 7) === mon), 10).map(([k, a]) => row(k, a)).join('') || '<tr><td colspan="6">لا توجد مبيعات</td></tr>';
      const gm = Object.fromEntries(group(S, 7));
      const ms = [...new Set([...Object.keys(gm), ...E.map(x => x.date.slice(0, 7))])].sort().reverse();
      $('#t_mon').innerHTML = ms.map(m => { const a = gm[m] || agg([]), ex = monthExp(m), n = a.pr - ex; return `<tr><td>${m}</td><td>${a.n}</td><td>${fm(a.tot)}</td><td>${fm(a.gr)}</td><td class="low">${fm(a.gr - a.pr)}</td><td class="${cls(a.pr)}">${fm(a.pr)}</td><td class="low">${fm(ex)}</td><td class="${cls(n)}">${fm(n)}</td></tr>` }).join('') || '<tr><td colspan="8">لا توجد بيانات</td></tr>';
      if (!$('#e_date').value) $('#e_date').value = today;
      $('#e_tot').textContent = fm(monthExp(mon));
      $('#t_exp').innerHTML = [...E].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 40).map(x => `<tr><td>${esc(x.date)}</td><td>${esc(x.type)}</td><td>${fm(x.amount)}</td><td>${esc(x.note || '')}</td><td><button class="x" data-eid="${x.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="5">لا توجد مصاريف</td></tr>';
    }
    $('#e_add').onclick = () => {
      const amt = rnd2(+$('#e_amt').value); if (!(amt > 0)) { toast('اكتب المبلغ'); return }
      db.expenses.push({ id: Date.now(), date: $('#e_date').value || ymd(new Date()), type: $('#e_type').value, amount: amt, note: $('#e_note').value.trim() });
      save(); $('#e_amt').value = ''; $('#e_note').value = ''; drawRep(); toast('تمت إضافة المصروف');
    };
    $('#t_exp').addEventListener('click', e => {
      const b = e.target.closest('[data-eid]'); if (!b) return;
      if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'تأكيد الحذف؟'; return }
      db.expenses = db.expenses.filter(x => x.id != b.dataset.eid); save(); drawRep();
    });
    /* الفواتير السابقة */
    function drawHist() {
      const q = $('#hq').value.trim().toLowerCase(), f = $('#hf').value, t = $('#ht').value;
      const l = [...db.sales].reverse().filter(s => (!q || String(s.no) === q || s.cust.toLowerCase().includes(q) || (s.phone || '').includes(q)) && (!f || s.date >= f) && (!t || s.date <= t));
      $('#hsum').textContent = `${l.length} فاتورة — إجمالي ${fm(l.reduce((a, s) => a + (s.void ? 0 : s.total), 0))} ج.م${l.length > 200 ? ' (معروض أحدث 200)' : ''}`;
      $('#t_hist').innerHTML = l.slice(0, 200).map(s => `<tr><td>${s.no}</td><td>${esc(s.date)}</td><td>${esc(s.cust)}${s.by ? '<div style="font-size:11px;opacity:.7">👤 ' + esc(s.by) + '</div>' : ''}</td><td>${esc(s.phone || '')}</td><td>${fm(s.total)}${s.ret ? ' <span class="low">' + s.kind + ' على فاتورة ' + s.ref + '</span>' : ''}${s.void ? ' <span class="low">ملغاة</span>' : due(s) > 0 ? ' <span class="low">(متبقي ' + fm(due(s)) + ')</span>' : ''}</td><td>${s.disc ? fm(s.disc) : '-'}</td><td style="white-space:nowrap"><button class="btn sec" data-no="${s.no}" data-act="v">👁 عرض</button> <button class="btn sec" data-no="${s.no}" data-act="w">📲 إرسال</button> <button class="btn sec" data-no="${s.no}" data-act="p">🖨️ طباعة</button></td></tr>`).join('') || '<tr><td colspan="7">لا توجد فواتير</td></tr>';
    }
    ['#hq', '#hf', '#ht'].forEach(s => { $(s).addEventListener('input', drawHist); $(s).addEventListener('change', drawHist) });
    function viewSale(s) {
      const dsc = gp(s) - s.profit;
      $('#vw').innerHTML = `<div class="card"><h2>${s.ret ? s.kind : 'فاتورة'} رقم ${s.no}${s.void ? ' <span class="low">(ملغاة)</span>' : ''} <button class="x" id="vwx" style="float:left">✕ إغلاق</button></h2>
  <div style="line-height:1.9">العميل: <b>${esc(s.cust)}</b>${s.biz ? ' — 🏪 المؤسسة/المحل: <b>' + esc(s.biz) + '</b>' : ''} — الهاتف: ${esc(s.phone || '-')} — التاريخ: ${esc(s.date)} — الدفع: ${esc(s.pay)}${s.by ? ' — الموظف: <b>' + esc(s.by) + '</b>' : ''}</div>
  <div class="sc"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th>التكلفة</th></tr></thead><tbody>${s.items.map(i => `<tr><td>${esc(i.name)}${i.gift ? ' 🎁 (هدية — قيمتها ' + fm(i.gv) + ')' : ''}</td><td>${i.qty}</td><td>${fm(i.price)}</td><td>${fm(i.qty * i.price)}</td><td>${fm(i.cost)}</td></tr>`).join('')}</tbody></table></div>
  <div class="tot"><span>الإجمالي قبل الخصم</span><span>${fm(s.sub)}</span></div>
  <div class="tot"><span>الخصم</span><span>${fm(s.disc)}</span></div>
  <div class="tot"><span>الضريبة (${s.taxp}%)</span><span>${fm(s.tax)}</span></div>
  <div class="tot f"><span>الإجمالي النهائي</span><span>${fm(s.total)}</span></div>
  <div class="ci" style="margin-top:10px">🔒 ${gp(s) < 0 ? 'الخسارة' : 'المكسب'} قبل الخصم: <b>${fm(Math.abs(gp(s)))}</b> — الخصم: ${fm(dsc)} — ${s.profit < 0 ? 'الخسارة' : 'المكسب'} بعد الخصم: <b class="${s.profit >= 0 ? 'pos' : 'low'}">${fm(Math.abs(s.profit))}</b></div>${vwx(s)}<button class="btn ok" style="margin-top:10px" data-wa="${s.no}">📲 إرسال للعميل (واتساب)</button> <button class="btn sec" style="margin-top:10px" data-pr="${s.no}">🖨️ طباعة</button></div>`;
      $('#vw').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    $('#vw').addEventListener('click', e => { if (e.target.id === 'vwx') $('#vw').innerHTML = '' });
    $('#t_hist').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const s = db.sales.find(x => x.no == b.dataset.no); if (!s) return; const ac = b.dataset.act; if (ac === 'v') return viewSale(s); (ac === 'p' ? printInv : sendWA)(s, b);
    });
    $('#exp').onclick = async () => {
      const ok = await savePdfFile(new Blob([JSON.stringify(db)], { type: 'application/json' }), 'backup-' + ymd(new Date()) + '.json');
      if (ok) { db.lastBackup = ymd(new Date()); db.bkSales = db.sales.length; save(); bkChk(); toast('تم حفظ النسخة الاحتياطية') }
    };
    $('#imp').onclick = () => $('#impf').click();
    $('#impf').onchange = e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const r = new FileReader(); r.onload = () => {
        try { const d = JSON.parse(r.result); if (!d.products || !d.sales) throw 0; try { localStorage.setItem(KEY + '_prev', JSON.stringify(db)) } catch (z) { } db = d; db.expenses = db.expenses || []; db.gifts = db.gifts || {}; db.set = Object.assign({ capital: 0, months: 12, turn: 1, disc: 3, rent: 0, util: 0, labor: 0, other: 0 }, db.set || {}); save(); newInvoice(); drawRep(); toast('تم الاستيراد') }
        catch (x) { toast('الملف غير صالح') }
      }; r.readAsText(f);
    };

    /* ===== إضافات: مرتجعات / دفع جزئي / عملاء / نسخ احتياطي ===== */
    const pd = s => s.paid == null ? s.total : s.paid, due = s => s.void ? 0 : Math.max(0, s.total - pd(s));
    function lg(p, q, w) { (db.log = db.log || []).push({ t: Date.now(), n: p.name, q, w }); if (db.log.length > 4000) db.log.shift() }
    function drawLog() { $('#t_log').innerHTML = (db.log || []).slice(-30).reverse().map(x => `<tr><td>${new Date(x.t).toLocaleString('ar-EG')}</td><td>${esc(x.n)}</td><td class="${x.q < 0 ? 'low' : 'pos'}">${x.q > 0 ? '+' : ''}${x.q}</td><td>${esc(x.w)}</td><td><button class="x" data-lg="${(db.log || []).indexOf(x)}">🗑</button></td></tr>`).join('') || '<tr><td colspan="4">لا توجد حركات</td></tr>' }
    const _ds = drawStock; drawStock = function () { _ds(); drawLog() };
    function bkChk() {
      const b = $('#bk'); if (!b) return; const td = ymd(new Date()), d = db.lastBackup, n = db.sales.length - (db.bkSales || 0), old = d !== td;
      b.style.display = (old || n >= 5) ? 'block' : 'none';
      if (old) { const dy = d ? Math.floor((new Date(td) - new Date(d)) / 864e5) : 0; $('#bkt').textContent = d ? '⚠️ آخر نسخة احتياطية كانت ' + d + ' (من ' + dy + ' يوم) — خد نسخة دلوقتي علشان بياناتك ما تضيعش' : '⚠️ ما اخدتش أي نسخة احتياطية لحد دلوقتي — اعمل واحدة دلوقتي' }
      else $('#bkt').textContent = '⚠️ في ' + n + ' فاتورة/إيصال جداد من بعد آخر نسخة النهارده — خد نسخة تاني'
    }
    document.addEventListener('visibilitychange', bkChk); setInterval(bkChk, 60000);
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist() } catch (e) { }
    $('#csv').onclick = async () => {
      const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const r = [['رقم', 'التاريخ', 'العميل', 'الهاتف', 'الدفع', 'الإجمالي', 'المدفوع', 'المتبقي', 'المكسب', 'الحالة'].map(q).join(',')];
      db.sales.forEach(s => r.push([s.no, s.date, s.cust, s.phone, s.pay, s.total, pd(s), due(s), s.profit, s.void ? 'ملغاة' : s.ret ? s.kind : 'سارية'].map(q).join(',')));
      if (await savePdfFile(new Blob(['\ufeff' + r.join('\n')], { type: 'text/csv' }), 'sales-' + ymd(new Date()) + '.csv')) toast('تم تصدير المبيعات')
    };
    /* الفاتورة: عرض + دفعات + إلغاء */
    function vwx(s) {
      let h = `<div class="tot"><span>المدفوع</span><span>${fm(pd(s))}</span></div><div class="tot"><span>المتبقي</span><span class="${due(s) > 0 ? 'low' : ''}">${fm(due(s))}</span></div>`;
      if (s.void || s.ret) return h;
      if (due(s) > 0) h += `<div class="g" style="margin-top:8px"><input id="pa" type="number" min="1" placeholder="مبلغ الدفعة"><button class="btn ok" data-pay="${s.no}">💵 تسجيل دفعة</button></div>`;
      if (s.rets && s.rets.length) return h + '<div class="ci" style="margin-top:10px">عليها مرتجع/استبدال، فمينفعش تتلغى كاملة (استخدم صفحة المرتجع).</div>';
      if (s.items.some(i => i.gift)) return h + '<div class="ci" style="margin-top:10px">🎁 الفاتورة فيها هدية — مينفعش تتلغى أو ترجع (الهدايا استبدال بس).</div>';
      return h + `<button class="btn sec" style="margin-top:10px;color:var(--bad)" data-void="${s.no}">↩ إلغاء الفاتورة / مرتجع كامل</button>`
    }
    $('#vw').addEventListener('click', e => {
      const pb = e.target.closest('[data-pay]'), vb = e.target.closest('[data-void]');
      if (pb) {
        const s = db.sales.find(x => x.no == pb.dataset.pay), a = rnd2(+$('#pa').value); if (!s || !(a > 0)) { toast('اكتب المبلغ'); return } if (s.void || s.ret) { toast('⛔ مينفعش دفعة على فاتورة ملغاة/إيصال مرتجع'); return } if (a > due(s) + 0.001) { toast('⛔ الدفعة أكبر من المتبقي (' + fm(due(s)) + ')'); return }
        const v = Math.min(a, due(s)); s.paid = pd(s) + v; (s.pays = s.pays || []).push({ d: ymd(new Date()), a: v }); save(); viewSale(s); drawHist(); toast('تم تسجيل الدفعة'); return
      }
      if (vb) {
        const s = db.sales.find(x => x.no == vb.dataset.void); if (!s || s.void || s.items.some(i => i.gift)) return; if (s.ret || (s.rets && s.rets.length)) { toast('⛔ مينفعش إلغاء فاتورة عليها مرتجع/استبدال أو إيصال مرتجع — حسابها هيبوظ'); return }
        if (vb.dataset.arm !== '1') { vb.dataset.arm = '1'; vb.textContent = 'اضغط تاني للتأكيد — الكميات هترجع للمخزن'; return }
        s.items.forEach(i => { const p = db.products.find(x => x.id == i.pid); if (p) { p.qty += i.qty; lg(p, i.qty, 'إلغاء فاتورة ' + s.no) } });
        /* إرجاع السيريالات للمخزن (كانت بتفضل «مباعة» بعد الإلغاء) */
        db.products.forEach(p => { const bk = (p.sold || []).filter(v => v.inv == s.no); if (!bk.length) return; p.sold = p.sold.filter(v => v.inv != s.no); p.serials = p.serials || []; bk.forEach(v => { if (!p.serials.some(x => String(x).toLowerCase() === String(v.sn).toLowerCase())) p.serials.push(v.sn) }) });
        (s.sns || []).forEach(z => { if (!z.ret) z.voided = 1 });
        s.void = true; save(); viewSale(s); drawHist(); toast('تم إلغاء الفاتورة وإرجاع الكميات')
      }
    });
    /* العملاء والهدايا */
    function custs() {
      const m = {}; db.sales.forEach(s => {
        if (s.void) return; const d = String(s.phone || '').replace(/\D/g, ''), k = d.length >= 8 ? waNum(d) : 'n:' + s.cust.trim().toLowerCase();
        const c = m[k] = m[k] || { k, name: s.cust, phone: s.phone || '', n: 0, tot: 0, due: 0, last: '' }; if (!s.ret) c.n++; c.tot += s.total; c.due += due(s);
        if (s.date >= c.last) { c.last = s.date; c.name = s.cust; if (s.phone) c.phone = s.phone }
      }); return Object.values(m)
    }
    function drawCus() {
      const th = +db.set.gift || 2, f = $('#cf').value, q = $('#cq').value.trim().toLowerCase(), G = db.gifts || {}; $('#cth').value = th;
      const all = custs().map(c => ({ ...c, ok: gOk(c) })); $('#camt').value = db.set.giftAmt || 0;
      const l = all.filter(c => (f === 'all' || (f === 'gift' && c.ok) || (f === 'rep' && c.n >= 2) || (f === 'due' && c.due > 0)) && (!q || c.name.toLowerCase().includes(q) || c.phone.includes(q))).sort((a, b) => b.n - a.n || b.tot - a.tot);
      $('#csum').textContent = `${l.length} عميل معروض — إجمالي العملاء ${all.length} — مستحقين للهدية الآن: ${all.filter(c => c.ok).length}`;
      $('#t_cus').innerHTML = l.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${c.n}</td><td>${fm(c.tot)}</td><td>${esc(c.last)}</td><td class="${c.due > 0 ? 'low' : ''}">${fm(c.due)}</td><td>${c.ok ? `${c.phone ? `<button class="btn" style="padding:4px 10px" data-gw="${esc(c.k)}">📲 إبلاغ بالهدية</button> ` : '<span class="low">(مفيش رقم هاتف)</span> '}<button class="btn ok" style="padding:4px 10px" data-g="${esc(c.k)}" data-n="${c.n}">🎁 تم التسليم</button>${(db.gnote || {})[c.k] === c.n ? '<div style="font-size:12px">✅ تم إبلاغه</div>' : ''}` : (G[c.k] ? '✅ استلم ' + ((db.gcnt || {})[c.k] || 1) + ' هدية' : '—')}</td></tr>`).join('') || '<tr><td colspan="7">لا يوجد عملاء</td></tr>'
    }
    ['#cf', '#cq'].forEach(s => { $(s).addEventListener('input', () => drawCus()); $(s).addEventListener('change', () => drawCus()) });
    $('#cth').addEventListener('change', () => { db.set.gift = Math.max(1, +$('#cth').value || 2); save(); drawCus() });
    /* تقارير إضافية */
    function drawRep2() {
      const S = db.sales.filter(s => !s.void), mon = ymd(new Date()).slice(0, 7), P = db.products;
      const gf = { q: 0, c: 0 }; S.filter(s => !s.ret && s.date.slice(0, 7) === mon).forEach(s => s.items.forEach(i => { if (i.gift) { gf.q += i.qty; gf.c += i.qty * i.cost } })); const sv = P.reduce((a, p) => a + p.qty * p.cost, 0), sp = P.reduce((a, p) => a + p.qty * p.price, 0), debt = S.reduce((a, s) => a + due(s), 0);
      $('#k_stk').innerHTML = `<div><span>قيمة المخزن (تكلفة)</span><b>${fm(sv)}</b></div><div><span>قيمة المخزن (بيع)</span><b>${fm(sp)}</b></div><div><span>ديون العملاء</span><b class="low">${fm(debt)}</b></div><div><span>أصناف ناقصة (≤5)</span><b class="low">${P.filter(p => p.qty <= 5).length}</b></div><div><span>🎁 هدايا الشهر (عدد / تكلفة)</span><b>${gf.q} / ${fm(gf.c)}</b></div>`;
      const m = {}; S.filter(s => !s.ret && s.date.slice(0, 7) === mon).forEach(s => s.items.forEach(i => { const nk = itemSn(i).nm, t = m[nk] = m[nk] || { q: 0, v: 0, g: 0 }; t.q += i.qty; t.v += i.qty * i.price; t.g += i.qty * (i.price - i.cost) }));
      $('#t_top').innerHTML = Object.entries(m).sort((a, b) => b[1].q - a[1].q).slice(0, 10).map(([k, t]) => `<tr><td>${esc(k)}</td><td>${t.q}</td><td>${fm(t.v)}</td><td>${fm(t.g)}</td></tr>`).join('') || '<tr><td colspan="4">لا توجد مبيعات</td></tr>'
    }
    const _dr = drawRep; drawRep = function () { _dr(); drawRep2() };

    /* ===== مرتجع / استبدال ===== */
    let RS = null;
    function rLines(s) {
      const m = {}; s.items.forEach(i => { const t = m[i.pid] = m[i.pid] || { pid: i.pid, name: i.name, q: 0, gq: 0, v: 0, price: 0, cost: i.cost }; t.q += i.qty; t.gq += i.gift ? i.qty : 0; t.v += i.qty * i.price });
      return Object.values(m).map(t => ({ ...t, price: t.q > t.gq ? Math.round(t.v / (t.q - t.gq) * 100) / 100 : 0, left: t.q - ((s.retq || {})[t.pid] || 0) }))
    }
    function drawRs() {
      const q = $('#rsq').value.trim().toLowerCase();
      const l = [...db.sales].reverse().filter(s => !s.void && !s.ret && (!q || String(s.no) === q || s.cust.toLowerCase().includes(q) || (s.phone || '').includes(q))).slice(0, 15);
      $('#t_rs').innerHTML = l.map(s => `<tr><td>${s.no}</td><td>${esc(s.date)}</td><td>${esc(s.cust)}</td><td>${fm(s.total)}</td><td><button class="btn sec" data-rs="${s.no}">اختيار</button></td></tr>`).join('') || '<tr><td colspan="5">لا توجد فواتير</td></tr>'
    }
    const rf = () => RS.s.sub > 0 ? RS.s.total / RS.s.sub : 1;
    const rp = l => Math.round(l.price * rf() * 100) / 100;
    function rCalc() {
      let ref = 0, chg = 0; RS.L.forEach(l => ref += (RS.rq[l.pid] || 0) * rp(l));
      RS.ex.forEach(r => { const p = r.pid && db.products.find(x => x.id == r.pid); if (p) chg += r.qty * p.price });
      ref = Math.round(ref * 100) / 100; return { ref, chg, diff: Math.round((chg - ref) * 100) / 100 }
    }
    function rMsg(diff, debt) {
      if (diff > 0) return `💵 <b>العميل يدفع الآن: ${fm(diff)} ج.م</b>` + (debt > 0 ? `<br>(المتبقي القديم عليه ${fm(debt)} ج.م زي ما هو)` : '');
      if (diff < 0) {
        const n = -diff, off = Math.min(debt, n), cash = n - off;
        return `↩️ <b>${cash > 0 ? 'العميل ليه عندنا فلوس تُرد له نقداً: ' + fm(cash) + ' ج.م' : 'مفيش فلوس تُرد للعميل'}</b>` + (off > 0 ? `<br>ومبلغ ${fm(off)} ج.م اتحسب سداد من المتبقي اللي عليه، فبقى عليه ${fm(debt - off)} ج.م` : '')
      }
      return '⚖️ <b>متعادل — العميل مايدفعش ولا ليه فلوس</b>' + (debt > 0 ? `<br>(المتبقي القديم عليه ${fm(debt)} ج.م)` : '')
    }
    function rSum() {
      const c = rCalc(), s = RS.s;
      RS.L.forEach(l => { const el = document.querySelector(`[data-rv="${l.pid}"]`); if (el) el.textContent = fm((RS.rq[l.pid] || 0) * rp(l)) });
      RS.ex.forEach((r, i) => { const p = r.pid && db.products.find(x => x.id == r.pid), el = document.querySelector(`[data-ev="${i}"]`); if (el) el.textContent = p ? fm(r.qty * p.price) : '—' });
      $('#rsum').innerHTML = `<div class="tot"><span>قيمة الأصناف المرتجعة</span><span>${fm(c.ref)}</span></div><div class="tot"><span>قيمة الأصناف البديلة</span><span>${fm(c.chg)}</span></div><div class="tot"><span>الفرق (البديل − المرتجع)</span><span>${c.diff > 0 ? '+' : ''}${fm(c.diff)}</span></div><div class="tot"><span>المتبقي على العميل من الفاتورة</span><span class="${due(s) > 0 ? 'low' : ''}">${fm(due(s))}</span></div><div class="tot f" style="display:block;line-height:1.9;font-size:16px">${rMsg(c.diff, due(s))}</div>`
    }
    function drawRbox() {
      if (!RS) { $('#rbox').innerHTML = ''; return }
      const s = RS.s, f = rf();
      $('#rbox').innerHTML = `<div class="card"><h2>فاتورة ${s.no} — ${esc(s.cust)} (${esc(s.date)}) <button class="x" id="rcl" style="float:left">✕ إغلاق</button></h2>
  <div class="ci" style="line-height:1.9;margin-bottom:10px">قبل الخصم: <b>${fm(s.sub)}</b> — الخصم: ${fm(s.disc)} — الضريبة: ${fm(s.tax)} — الإجمالي: <b>${fm(s.total)}</b> — المدفوع: ${fm(pd(s))} — المتبقي: <b class="${due(s) > 0 ? 'low' : ''}">${fm(due(s))}</b>${Math.abs(f - 1) > 1e-9 ? `<br>ℹ️ مفيش أي رسوم أو استقطاع. العميل بيتردله بالظبط اللي دفعه فعلاً في الصنف بعد نصيبه من خصم/ضريبة الفاتورة (سعر البيع × ${f.toFixed(3)}).` : ''}</div>
  <h2>الأصناف المرتجعة</h2>
  <div class="sc"><table><thead><tr><th>الصنف</th><th>سعر البيع</th><th>اللي دفعه العميل فعلاً</th><th>المباع</th><th>المتاح للإرجاع</th><th>كمية المرتجع</th><th>حالة الصنف</th><th>قيمة المرتجع</th></tr></thead><tbody>${RS.L.map(l => `<tr><td>${esc(l.name)}</td><td>${fm(l.price)}</td><td>${fm(rp(l))}</td><td>${l.q}</td><td>${l.left}</td><td><input type="number" min="0" max="${l.left}" value="${RS.rq[l.pid] || 0}" data-rq="${l.pid}" ${l.left < 1 ? 'disabled' : ''}></td><td><select data-bk="${l.pid}"><option value="1"${RS.bk[l.pid] === 0 ? '' : ' selected'}>سليم — يرجع للمخزن</option><option value="0"${RS.bk[l.pid] === 0 ? ' selected' : ''}>تالف — لا يرجع</option></select></td><td data-rv="${l.pid}">0</td></tr>`).join('')}</tbody></table></div>
  <h2 style="margin-top:14px">الاستبدال بأصناف بديلة (اختياري)</h2>
  <div class="sc"><table><thead><tr><th>القسم</th><th>الصنف (المتاح)</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th><th></th></tr></thead><tbody>${RS.ex.map((r, i) => `<tr><td><select data-ei="${i}" data-ef="sec">${secOpts(r.sec)}</select></td><td><select data-ei="${i}" data-ef="pid">${prodOpts(r.pid, r.sec)}</select></td><td><input type="number" min="1" value="${r.qty}" data-ei="${i}" data-ef="qty"></td><td>${r.pid ? fm(db.products.find(x => x.id == r.pid).price) : '—'}</td><td data-ev="${i}">—</td><td><button class="x" data-edel="${i}">✕</button></td></tr>`).join('')}</tbody></table></div>
  <button class="btn sec" id="radd" style="margin-top:8px">+ صنف بديل</button>
  <label id="rpaylb" style="margin-top:10px"><span id="rpaylt">طريقة الدفع / الاسترداد</span><select id="rpay">${['كاش', 'تحويل - انستاباي', 'تحويل - محفظة'].map(o => `<option${o === RS.pay ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
  <label style="margin-top:10px">السبب / ملاحظات<input id="rnote" value="${esc(RS.note)}"></label>
  <div id="rsum" class="ci" style="margin-top:10px;line-height:2"></div>
  <div id="rsigbox" class="ci" style="display:none;margin-top:10px"><b>✍️ توقيع مطلوب — العميل هياخد فلوس</b><div style="font-size:13px;color:var(--mut);margin:4px 0 8px">لازم العميل أو صاحب المحل يوقّع قبل التنفيذ (بالإصبع أو الماوس).</div><label>الموقّع<select id="rsigby"><option>العميل</option><option>صاحب المحل</option></select></label><canvas id="rsig" width="500" height="160" style="display:block;margin-top:8px;border:1px dashed var(--bd);background:#fff;border-radius:8px;touch-action:none;width:100%;max-width:500px"></canvas><button class="btn sec" id="rsigclr" style="margin-top:8px;padding:6px 12px">مسح التوقيع</button></div>
  <button class="btn ok" id="rgo" style="margin-top:10px">✅ تنفيذ وتحديث المخزن</button></div>`;
      rSum(); sigInit()
    }
    $('#rsq').addEventListener('input', drawRs);
    $('#t_rs').addEventListener('click', e => {
      const b = e.target.closest('[data-rs]'); if (!b) return; const s = db.sales.find(x => x.no == b.dataset.rs); if (!s) return;
      RS = { s, L: rLines(s), rq: {}, bk: {}, ex: [], note: '', pay: 'كاش' }; drawRbox(); $('#rbox').scrollIntoView({ behavior: 'smooth' })
    });
    $('#rbox').addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.rq != null) { const l = RS.L.find(x => x.pid == t.dataset.rq); RS.rq[l.pid] = Math.max(0, Math.min(l.left, Math.floor(+t.value || 0))); rSum() }
      else if (t.dataset.ef === 'qty') { RS.ex[t.dataset.ei].qty = Math.max(1, Math.floor(+t.value || 1)); rSum() }
      else if (t.id === 'rnote') RS.note = t.value
    });
    $('#rbox').addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'rpay') { RS.pay = t.value; return }
      if (t.dataset.bk != null) { RS.bk[t.dataset.bk] = +t.value; return }
      if (t.dataset.ef === 'sec') { const r = RS.ex[t.dataset.ei]; r.sec = t.value; r.pid = ''; drawRbox() }
      else if (t.dataset.ef === 'pid') { RS.ex[t.dataset.ei].pid = t.value; drawRbox() }
    });
    $('#rbox').addEventListener('click', e => {
      const t = e.target;
      if (t.id === 'rcl') { RS = null; drawRbox(); return }
      if (t.id === 'radd') { RS.ex.push({ sec: '', pid: '', qty: 1 }); drawRbox(); return }
      if (t.dataset.edel != null) { RS.ex.splice(t.dataset.edel, 1); drawRbox(); return }
      if (t.id === 'rgo') rCommit()
    });
    function rCommit() {
      const s = RS.s, f = rf(), rl = RS.L.filter(l => (RS.rq[l.pid] || 0) > 0), ex = RS.ex.filter(r => r.pid);
      if (!rl.length) { toast('حدد كمية مرتجع لصنف واحد على الأقل'); return }
      const rb = {}; rl.forEach(l => { if (RS.bk[l.pid] !== 0) rb[l.pid] = RS.rq[l.pid] });
      const need = {}; ex.forEach(r => need[r.pid] = (need[r.pid] || 0) + r.qty);
      for (const id in need) {
        const p = db.products.find(x => x.id == id);
        if (!p || need[id] > p.qty + (rb[id] || 0)) { toast(`المتاح من ${p ? p.name : 'الصنف'} هو ${p ? p.qty + (rb[id] || 0) : 0} فقط`); return }
        if (!(p.price > 0)) { toast('حدد سعر بيع "' + p.name + '" في المخزن الأول'); return }
      }
      {
        const cc = rCalc(), dbt = due(s), co = cc.diff < 0 ? Math.max(0, -cc.diff - Math.min(dbt, -cc.diff)) : 0;
        if (co > 0.001 && !RS.sig) { toast('لازم توقيع (العميل أو صاحب المحل) قبل تسليم فلوس للعميل'); const sb = $('#rsigbox'); if (sb) sb.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
      }
      const items = [];
      rl.forEach(l => items.push({ pid: l.pid, name: '↩ مرتجع: ' + l.name, qty: -RS.rq[l.pid], price: Math.round(l.price * f * 100) / 100, cost: RS.bk[l.pid] !== 0 ? l.cost : 0 }));
      ex.forEach(r => { const p = db.products.find(x => x.id == r.pid); items.push({ pid: p.id, name: '🔁 بديل: ' + p.name, qty: r.qty, price: p.price, cost: p.cost }) });
      const total = Math.round(items.reduce((a, i) => a + i.qty * i.price, 0) * 100) / 100, prof = total - items.reduce((a, i) => a + i.qty * i.cost, 0);
      /* تحديث المخزن */
      rl.forEach(l => {
        const q = RS.rq[l.pid], p = db.products.find(x => x.id == l.pid);
        if (RS.bk[l.pid] !== 0 && p) { p.qty += q; lg(p, q, 'مرتجع على فاتورة ' + s.no) } else lg(p || { name: l.name }, 0, 'مرتجع تالف (لم يرجع للمخزن) فاتورة ' + s.no);
        (s.retq = s.retq || {})[l.pid] = ((s.retq || {})[l.pid] || 0) + q
      });
      ex.forEach(r => { const p = db.products.find(x => x.id == r.pid); p.qty -= r.qty; lg(p, -r.qty, 'استبدال على فاتورة ' + s.no) });
      const debt0 = due(s); let off = 0; if (total < 0 && due(s) > 0) { off = Math.min(due(s), -total); s.paid = pd(s) + off; (s.pays = s.pays || []).push({ d: ymd(new Date()), a: off }) }
      const kind = ex.length ? 'استبدال' : 'مرتجع';
      const rec = { by: window.INV_USER || '', byId: window.INV_UID || '', no: db.seq++, date: ymd(new Date()), ts: Date.now(), cust: s.cust, phone: s.phone || '', pay: RS.pay || 'كاش', items, disc: 0, taxp: 0, sub: total, tax: 0, total, paid: total, gross: prof, profit: prof, ret: true, kind, ref: s.no, off, nopay: !(total > 0 || (total < 0 && -total - off > 0.001)), sig: (total < 0 && -total - off > 0.001 && RS.sig) ? { by: RS.sigBy || 'العميل', img: RS.sig } : null, note: kind + ' على فاتورة رقم ' + s.no + (RS.note ? ' — ' + RS.note : ''), addr: s.addr };
      db.sales.push(rec); (s.rets = s.rets || []).push(rec.no); save();
      const msg = rMsg(total, debt0);
      RS = null;
      $('#rbox').innerHTML = `<div class="card"><h2>✅ تم ${kind} (رقم ${rec.no})</h2><div class="sc"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>${fm(i.price)}</td><td>${fm(i.qty * i.price)}</td></tr>`).join('')}</tbody></table></div><div class="ci" style="margin:10px 0;line-height:2">${msg}</div><p style="color:var(--mut);font-size:13px">المخزن وسجل الحركة والتقارير اتحدثوا.</p><button class="btn ok" id="rr1">📲 إرسال إيصال</button> <button class="btn sec" id="rr2">🖨️ طباعة الإيصال</button></div>`;
      $('#rr1').onclick = e => sendWA(rec, e.target); $('#rr2').onclick = e => printInv(rec, e.target);
      drawRs(); toast('تم ' + kind + ' وتحديث المخزن')
    }

    /* ===== هدايا العملاء + حفظ تلقائي ===== */
    const kOf = s => { const d = String(s.phone || '').replace(/\D/g, ''); return d.length >= 8 ? waNum(d) : 'n:' + s.cust.trim().toLowerCase() };
    function openWA(phone, text) { const a = document.createElement('a'); a.href = 'https://wa.me/' + waNum(phone) + '?text=' + encodeURIComponent(text); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove() }
    function giftMsg(name, t) {
      return t === 'ready'
        ? `أهلاً بحضرتك أستاذ ${name} 🎁\nبمناسبة تعاملك المستمر مع ${SHOP}، استحقيت هدية مقدّمة من ${SHOP}.\nتقدر تستلمها من المحل في أي وقت.${db.addr ? '\nالعنوان: ' + db.addr : ''}\nشكراً لثقتك بينا 🌹`
        : `أهلاً بحضرتك أستاذ ${name} 🎁\nتم تسليم هديتك من ${SHOP} بنجاح.\nشكراً لثقتك بينا، ونتشرف بخدمتك دايماً 🌹`
    }
    function giftChk(s) {
      const k = kOf(s), c = custs().find(x => x.k === k), n = c ? c.n : 0, ok = !!c && gOk(c);
      s.gift = ok; const g = $('#gfb'); if (!g) return;
      if (ok) {
        g.style.display = 'block'; g.innerHTML = `🎁 <b>${esc(s.cust)}</b> استحق هدية من ${esc(SHOP)} (${n} فواتير) — الهدية مكتوبة على الفاتورة.${s.phone ? ` <button class="btn ok" id="gsend" style="padding:6px 12px;margin-top:6px">📲 إبلاغه بالهدية على واتساب</button>` : ''}`;
        const b = $('#gsend'); if (b) b.onclick = () => { openWA(s.phone, giftMsg(s.cust, 'ready')); (db.gnote = db.gnote || {})[k] = n; save() }
      }
      else g.style.display = 'none'
    }
    function gOk(c) {
      const th = +db.set.gift || 2, am = +db.set.giftAmt || 0, G = db.gifts || {}, T = db.gtot || {};
      if (c.n - (G[c.k] || 0) >= th) return true;
      return am > 0 && (G[c.k] == null || T[c.k] != null) && c.tot - (T[c.k] || 0) >= am
    }
    $('#camt').addEventListener('change', () => { db.set.giftAmt = Math.max(0, +$('#camt').value || 0); save(); drawCus() });
    let GL = null;
    $('#t_cus').addEventListener('click', e => {
      const w = e.target.closest('[data-gw]'), b = e.target.closest('[data-g]');
      if (w) { const c = custs().find(x => x.k === w.dataset.gw); if (!c) return; openWA(c.phone, giftMsg(c.name, 'ready')); (db.gnote = db.gnote || {})[c.k] = c.n; save(); drawCus(); toast('تم فتح واتساب برسالة الهدية'); return }
      if (b) {
        const c = custs().find(x => x.k === b.dataset.g); (db.gifts = db.gifts || {})[b.dataset.g] = +b.dataset.n; (db.gtot = db.gtot || {})[b.dataset.g] = c ? c.tot : 0; (db.gcnt = db.gcnt || {})[b.dataset.g] = ((db.gcnt || {})[b.dataset.g] || 0) + 1; save(); drawCus();
        const f = $('#cfb'); if (c && c.phone) { GL = c; f.style.display = 'block'; f.innerHTML = `🎁 تم تسجيل تسليم الهدية لـ <b>${esc(c.name)}</b>. <button class="btn ok" id="gthx" style="padding:6px 12px">📲 إرسال رسالة تأكيد استلام الهدية</button>`; $('#gthx').onclick = () => { openWA(GL.phone, giftMsg(GL.name, 'got')); f.style.display = 'none' } }
        else { f.style.display = 'block'; f.textContent = 'تم تسجيل تسليم الهدية (مفيش رقم هاتف للعميل لإرسال رسالة).' }
      }
    });
    /* حفظ تلقائي كل 5 دقائق */
    function norm() { db.expenses = db.expenses || []; db.gifts = db.gifts || {}; db.gnote = db.gnote || {}; db.set = Object.assign({ capital: 0, months: 12, turn: 1, disc: 3, rent: 0, util: 0, labor: 0, other: 0 }, db.set || {}) }
    function snap() { try { const k = KEY + '_snaps', d = JSON.stringify(db); if (d.length > 600000) { localStorage.removeItem(k); return } const a = JSON.parse(localStorage.getItem(k) || '[]'); a.push({ t: Date.now(), d }); while (a.length > 1) a.shift(); localStorage.setItem(k, JSON.stringify(a)) } catch (e) { try { localStorage.removeItem(KEY + '_snaps') } catch (z) { } } }
    function snaps() { try { return JSON.parse(localStorage.getItem(KEY + '_snaps') || '[]') } catch (e) { return [] } }
    function fillSn() { const a = snaps(); $('#snsel').innerHTML = a.map((x, i) => `<option value="${i}">${new Date(x.t).toLocaleString('ar-EG')}</option>`).reverse().join('') || '<option value="">لا توجد نسخ بعد</option>' }
    $('#snrs').onclick = () => {
      const a = snaps(), x = a[+$('#snsel').value]; if (!x) return; const b = $('#snrs');
      if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'اضغط تاني للتأكيد — هتتبدل البيانات الحالية'; return }
      b.dataset.arm = ''; b.textContent = '↩ استرجاع النسخة المختارة'; try { localStorage.setItem(KEY + '_prev', JSON.stringify(db)) } catch (z) { }
      db = JSON.parse(x.d); norm(); save(); newInvoice(); drawRep(); toast('تم استرجاع النسخة')
    };
    let FH = null;
    const idb = () => new Promise((res, rej) => { const r = indexedDB.open('inv_bk', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) });
    async function hPut(h) { const d = await idb(); return new Promise(res => { const t = d.transaction('h', 'readwrite'); t.objectStore('h').put(h, 'fh'); t.oncomplete = () => res() }) }
    async function hGet() { try { const d = await idb(); return await new Promise(res => { const r = d.transaction('h').objectStore('h').get('fh'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null) }) } catch (e) { return null } }
    async function fileBk(ask) {
      if (!FH) return false;
      try {
        let p = await FH.queryPermission({ mode: 'readwrite' });
        if (p !== 'granted') { if (!ask) return false; p = await FH.requestPermission({ mode: 'readwrite' }); if (p !== 'granted') return false }
        const w = await FH.createWritable(); await w.write(JSON.stringify(db)); await w.close();
        db.lastBackup = ymd(new Date()); db.bkSales = db.sales.length; save(); bkChk(); $('#autost').textContent = 'آخر حفظ تلقائي في الملف: ' + new Date().toLocaleTimeString('ar-EG'); return true
      } catch (e) { return false }
    }
    $('#lnk').onclick = async () => {
      if (!window.showSaveFilePicker) { toast('الحفظ في ملف تلقائي متاح على Chrome / Edge في الكمبيوتر بس'); return }
      try { FH = await showSaveFilePicker({ suggestedName: 'invoice-backup.json', types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] }); await hPut(FH); if (await fileBk(true)) toast('تم ربط الملف — هيتحدث كل 5 دقائق') } catch (e) { }
    };
    $('#bkb').onclick = () => { document.querySelector('nav button[data-t="set"]').click(); setTimeout(() => { const c = document.getElementById('set_bk'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('hl2'); setTimeout(() => c.classList.remove('hl2'), 2500) } }, 80) };
    function autoSave() { save(); snap(); fileBk(false) }


    const _dr3 = drawRep; drawRep = function () { _dr3(); fillSn() };
    hGet().then(h => { FH = h; if (h) $('#autost').textContent = 'ملف الحفظ التلقائي مربوط — بيتحدث كل 5 دقائق (ممكن يطلب إذن بعد فتح الصفحة)' });

    load(); newInvoice(); delete db.pin; bkChk(); alrChk();

    /* ===== صفحة الموظفين ===== */
    let EMPBUSY = false, EMPAGAIN = false;
    function hideEmp(keys) { db.hideEmp = db.hideEmp || {}; (keys || []).forEach(k => { if (k) db.hideEmp[k] = 1 }); save(); drawEmp(); toast('تمت الإزالة من صفحة الموظفين') }
    window.hideEmp = hideEmp;
    async function drawEmp() {
      if (EMPBUSY) { EMPAGAIN = true; return }
      EMPBUSY = true;
      try {
        const now = Date.now(), today = ymd(new Date()), mon = today.slice(0, 7), d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); const prev = ymd(d0).slice(0, 7);
        const per = $('#emp_p').value, S = db.sales.filter(s => !s.void);
        const inP = s => per === 'all' || (per === 'day' ? s.date === today : per === 'mon' ? s.date.slice(0, 7) === mon : s.date.slice(0, 7) === prev);
        let data = null; try { data = window.empData ? await window.empData() : null } catch (e) { }
        { const dc = $('#emp_delc'); if (dc) dc.style.display = data ? 'block' : 'none' }
        const P = (data && data.P) || {}, acc = data ? data.accounts : [];
        const grp = {}; S.forEach(s => { const k = s.byId || (s.by ? 'n:' + s.by : 'none'); (grp[k] = grp[k] || []).push(s) });
        const used = new Set(), ents = [];
        const isOn = a => { const p = P[a.id]; return !!p && !p.off && now - (p.at || 0) < 70000 };
        acc.forEach(a => {
          let L = [];[a.id, ...(a.prev || []), a.name ? 'n:' + a.name : null].forEach(k => { if (k && grp[k] && !used.has(k)) { L = L.concat(grp[k]); used.add(k) } });
          ents.push({ a, L, hk: [a.id, ...(a.prev || [])], name: a.name || '(بدون اسم)', role: a.role === 'owner' ? 'المدير' : a.role === 'admin' ? 'أدمن' : 'موظف' });
        });
        Object.keys(grp).forEach(k => { if (used.has(k)) return; ents.push({ a: null, L: grp[k], hk: [k], k, name: k === 'none' ? 'بدون اسم (فواتير قديمة)' : k.slice(2) + ' (غير مسجّل حاليًا)', role: '-' }) });
        const tm = t => { const d = new Date(t), h = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); return ymd(d) === today ? h : ymd(d) + ' ' + h };
        const cls = n => n >= 0 ? 'pos' : 'low';
        const HID = db.hideEmp || {};
        const hx = (p, end) => { if (!p) return ''; const r = []; if (p.since) { r.push('دخل ' + tm(p.since)); const d = (end || Date.now()) - p.since; if (d > 0) r.push('مدة الجلسة ' + fmtDur(d)) } if (p.hd === today && p.hms) r.push('إجمالي النهاردة ' + fmtDur(p.hms)); return r.length ? '<br><small>⏱ ' + r.join(' — ') + '</small>' : '' };
        $('#emp_t').innerHTML = ents.filter(e => !e.hk.some(k => HID[k])).map(e => {
          const td = agg(e.L.filter(x => x.date === today)), pr = agg(e.L.filter(inP));
          let badge = '', sub = '', on = '', act = '';
          if (e.a) {
            const p = P[e.a.id];
            if (data && e.a.id === data.me) { badge = '🟢 أنت'; on = 'on'; sub = hx(p) }
            else if (isOn(e.a)) { badge = '🟢 متصل'; on = 'on'; if (p.cust) sub = 'بيعمل فاتورة لـ ' + esc(p.cust); sub += hx(p) }
            else { badge = '⚪ غير متصل'; sub = p ? (p.off ? (p.perm ? 'خرج بإذن ' + esc(p.by || 'المدير') + ' — ' : { expired: 'انتهت جلسته (' + (window.sessMin ? window.sessMin() : 30) + ' دقيقة) — ', logout: 'سجّل خروج — ', closed: 'قفل الصفحة — ' }[p.why] || 'خرج — ') + tm(p.offAt || p.at) : '⚠ انقطع الاتصال (النت أو الجهاز) — آخر ظهور ' + tm(p.at)) : 'لسه ما دخلش'; if (p) sub += hx(p, p.off ? (p.offAt || p.at) : p.at) }
            if (e.a.penalty) { badge = '⛔ موقوف (عقاب)'; on = 'pen'; sub = e.a.pnote ? 'سبب العقاب: ' + esc(e.a.pnote) : 'موقوف لحد ما تدّيله سماحية' }
            if (data && data.canManage(e.a)) { const i = esc(e.a.id); act = `<button class="btn sec" data-ea="edit" data-id="${i}">✏️ تعديل</button>${e.a.penalty ? `<button class="btn sec" data-ea="forgive" data-id="${i}" style="color:var(--ok)">✅ سماحية</button>` : `<button class="btn sec" data-ea="pen" data-id="${i}" style="color:var(--bad)">⛔ عقاب</button>`}<button class="btn sec" data-ea="pw" data-id="${i}" title="إرسال رابط تغيير كلمة السر على إيميل الحساب">🔑 كلمة السر</button><button class="btn sec" data-ea="del" data-id="${i}" style="color:var(--bad)">🗑 حذف</button><button class="btn sec" data-ea="purge" data-id="${i}" style="color:var(--bad)" title="حذف نهائي من المشروع">💀 حذف نهائي</button>` }
          }
          else if (e.k) { act = `<button class="btn sec" data-ea="hide" data-k="${esc(e.k)}" style="color:var(--bad)">🗑 إزالة من الصفحة</button>` }
          return `<div class="ec ${on}" data-uid="${e.a ? esc(e.a.id) : ''}"><div class="eh"><div class="en"><b>${esc(e.name)}</b>${e.a && e.a.email ? '<small>' + esc(e.a.email) + '</small>' : ''}</div><div class="eb"><span class="rl">${e.role}</span>${badge ? `<span class="stb ${on}">${badge}</span>` : ''}</div></div>${sub ? `<div class="es">${sub}</div>` : ''}<div class="eg"><div><span>فواتير اليوم</span><b>${td.n}</b></div><div><span>مبيعات اليوم</span><b>${fm(td.tot)}</b></div><div><span>فواتير الفترة</span><b>${pr.n}</b></div><div><span>مبيعات الفترة</span><b>${fm(pr.tot)}</b></div><div class="w"><span>مكسب الفترة</span><b class="${cls(pr.pr)}">${fm(pr.pr)} ج.م</b></div></div>${act ? `<div class="ea">${act}</div>` : ''}</div>`
        }).join('') || '<div class="ci">لا توجد بيانات</div>';
        const staffN = acc.filter(a => a.role === 'staff').length, admN = acc.filter(a => a.role === 'admin').length, onN = acc.filter(isOn).length;
        $('#emp_k').innerHTML = data
          ? `<div><span>إجمالي الحسابات</span><b>${acc.length}</b></div><div><span>موظفين</span><b>${staffN}</b></div><div><span>أدمن (غير المدير)</span><b>${admN}</b></div><div><span>متصلين دلوقتي</span><b class="pos">${onN}</b></div><div><span>غير متصلين</span><b class="low">${acc.length - onN}</b></div><div><span>فواتير اليوم (الكل)</span><b>${agg(S.filter(x => x.date === today)).n}</b></div>`
          : `<div><span>فواتير اليوم (الكل)</span><b>${agg(S.filter(x => x.date === today)).n}</b></div>`;
        $('#emp_n').innerHTML = (data ? '' : '⚠ بيانات الحسابات مش متاحة (المزامنة مش شغالة أو الحساب مش أدمن) — الجدول بيعرض الأسماء من الفواتير بس.<br>') + 'الإحصائيات محسوبة من الفواتير المسجّلة باسم الموظف (الملغاة مستبعدة). الفواتير القديمة قبل إضافة الأسماء بتظهر تحت "بدون اسم". تغيير اسم الموظف مش بيغيّر الأسماء المكتوبة على الفواتير القديمة، بس الإحصائيات بتفضل تتجمّع على حسابه.';
        { const hn = Object.keys(HID).length; const en = $('#emp_n'); if (en && hn) en.innerHTML += '<br><button class="sb" id="emp_unhide">↩ إظهار المحذوفين من الصفحة (' + hn + ')</button>' }
      } catch (e) { console.error(e) }
      EMPBUSY = false;
      if (EMPAGAIN) { EMPAGAIN = false; drawEmp() }
    }
    function drawEmpIf() { const e = $('#emp'); if (e && e.classList.contains('on')) drawEmp() }
    window.drawEmpIf = drawEmpIf;
    $('#emp_p').onchange = drawEmp;
    $('#emp_t').addEventListener('click', e => {
      const b = e.target.closest('[data-ea]'); if (!b) return;
      if (b.dataset.ea === 'hide') { const k = b.dataset.k; if (!confirm('إزالة هذا الاسم من صفحة الموظفين نهائيًا؟ الفواتير نفسها هتفضل زي ما هي في الحسابات والتقارير.')) return; hideEmp([k]); return }
      if (window.empAct) window.empAct(b.dataset.ea, b.dataset.id)
    });
    $('#emp_n').addEventListener('click', e => { if (e.target.id === 'emp_unhide' && confirm('إظهار كل المحذوفين من الصفحة تاني؟')) { db.hideEmp = {}; save(); drawEmp() } });
    setInterval(drawEmpIf, 15000);

    /* ===== مزامنة بين كل الأجهزة (قاعدة بيانات مشتركة) ===== */
    let SY = null, SYsent = {}, SYtimer = null, SYbusy = false, SYrt = null;
    const SYjs = x => JSON.stringify(x);
    function syStatus(t) { const b = document.getElementById('sybadge'); if (b) b.textContent = t }
    const _save0 = save;
    save = function () { _save0(); syQueue() };
    function syCore() { const c = {}; Object.keys(db).forEach(k => { if (k !== 'products' && k !== 'sales' && k !== 'log' && k !== 'pur') c[k] = db[k] }); return c }
    const lgMo = x => ymd(new Date(x.t)).slice(0, 7);
    function lgGroups() { const g = {}; (db.log || []).forEach(x => { (g[lgMo(x)] = g[lgMo(x)] || []).push(x) }); return g }
    function syItems() { const m = { core: syCore() }; db.products.forEach(p => m['p:' + p.id] = p); db.sales.forEach(s => m['s:' + s.no] = s); (db.pur || []).forEach(u => m['u:' + u.no] = u); const G = lgGroups(); Object.keys(G).forEach(k => m['l:' + k] = G[k]); return m }
    function syPath(k) { return k === 'core' ? 'inv/core' : (k[0] === 'p' ? 'inv_products/' : k[0] === 'l' ? 'inv_log/' : k[0] === 'u' ? 'inv_purchases/' : 'inv_sales/') + k.slice(2) }
    function syGet(k) { if (k === 'core') return syCore(); const id = k.slice(2); if (k[0] === 'l') return lgGroups()[id]; if (k[0] === 'u') return (db.pur || []).find(u => String(u.no) === id); return k[0] === 'p' ? db.products.find(p => String(p.id) === id) : db.sales.find(s => String(s.no) === id) }
    function syQueue() { if (!SY) return; clearTimeout(SYtimer); SYtimer = setTimeout(syPush, 800); syStatus('⏳ جارٍ المزامنة…') }
    async function syPush() {
      if (SYbusy) { SYtimer = setTimeout(syPush, 500); return }
      SYbusy = true;
      try {
        const m = syItems(), ops = [];
        for (const k in m) { const j = SYjs(m[k]); if (SYsent[k] !== j) ops.push([k, j, false]) }
        for (const k in SYsent) { if (!(k in m)) ops.push([k, null, true]) }
        for (const [k, j, del] of ops) {
          if (del) { await SY.doc(syPath(k)).delete(); delete SYsent[k] }
          else { await SY.doc(syPath(k)).set({ j }); SYsent[k] = j }
        }
        syStatus('✓ متزامن');
      } catch (e) { syStatus('⚠ تعذرت المزامنة — البيانات محفوظة على الجهاز') }
      SYbusy = false;
    }
    function syApply(k, j) {
      const cur = syGet(k);
      if (cur !== undefined && SYsent[k] !== SYjs(cur)) return false;      /* تعديل محلي لسه ما اتبعتش */
      if (cur === undefined && SYsent[k] !== undefined && j !== null) return false; /* حذف محلي لسه ما اتبعتش */
      if (j === null) {
        if (cur === undefined) return false;
        if (k[0] === 'p') db.products = db.products.filter(p => p !== cur); else if (k[0] === 's') db.sales = db.sales.filter(s => s !== cur); else if (k[0] === 'u') db.pur = (db.pur || []).filter(u => u !== cur); else if (k[0] === 'l') db.log = (db.log || []).filter(x => lgMo(x) !== k.slice(2));
        delete SYsent[k]; return true;
      }
      if (cur !== undefined && SYjs(cur) === j) { SYsent[k] = j; return false }
      const o = JSON.parse(j);
      if (k === 'core') { Object.keys(db).forEach(x => { if (x !== 'products' && x !== 'sales' && x !== 'log' && x !== 'pur') delete db[x] }); Object.assign(db, o); norm() }
      else if (k[0] === 'l') { db.log = (db.log || []).filter(x => lgMo(x) !== k.slice(2)).concat(o).sort((a, b) => a.t - b.t) }
      else { if (k[0] === 'u') db.pur = db.pur || []; const arr = k[0] === 'p' ? db.products : k[0] === 'u' ? db.pur : db.sales, i = arr.indexOf(cur); if (i < 0) arr.push(o); else arr[i] = o }
      SYsent[k] = j; return true;
    }
    function syAfter() {
      db.products.sort((a, b) => (+a.id) - (+b.id)); db.sales.sort((a, b) => (+a.no) - (+b.no)); (db.pur || []).sort((a, b) => a.no - b.no);
      const mx = db.sales.reduce((m, s) => Math.max(m, +s.no || 0), 0); if ((db.seq || 0) <= mx) { db.seq = mx + 1; syQueue() }
      _save0();
      clearTimeout(SYrt); SYrt = setTimeout(() => {
        ['drawStock', 'drawHist', 'drawRep', 'drawCus', 'drawRs', 'drawRbox', 'drawRows', 'alrChk', 'bkChk', 'drawEmpIf', 'drawSet', 'drawPur', 'applyPages'].forEach(f => { try { window[f] && window[f]() } catch (e) { } });
        syStatus('✓ متزامن');
      }, 200);
    }
    async function syInit() {
      let d = null;
      try { d = window.claude && await window.claude.use('db') } catch (e) { }
      if (!d) { syStatus('بدون مزامنة — افتح الرابط من حسابك على claude.ai'); return }
      syStatus('⏳ جارٍ الاتصال…');
      try {
        const to = new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 10000));
        const cs = await Promise.race([d.doc('inv/core').get(), to]);
        if (!cs.exists) {                       /* أول جهاز: ارفع اللي عندك */
          SY = d; SYsent = {}; await syPush();
        } else {                                /* في بيانات متخزنة: هي الأصل */
          const [ps, ss, ls, us] = await Promise.race([Promise.all([d.collection('inv_products').get(), d.collection('inv_sales').get(), d.collection('inv_log').get(), d.collection('inv_purchases').get().catch(() => ({ docs: [] }))]), to]);
          try { localStorage.setItem(KEY + '_prev', JSON.stringify(db)) } catch (z) { }
          const o = JSON.parse(cs.data().j); SYsent = { core: cs.data().j };
          o.products = []; o.sales = []; o.log = []; o.pur = [];
          ps.docs.forEach(x => { const j = x.data().j; o.products.push(JSON.parse(j)); SYsent['p:' + x.id] = j });
          ss.docs.forEach(x => { const j = x.data().j; o.sales.push(JSON.parse(j)); SYsent['s:' + x.id] = j });
          us.docs.forEach(x => { const j = x.data().j; o.pur.push(JSON.parse(j)); SYsent['u:' + x.id] = j }); ls.docs.forEach(x => { const j = x.data().j; o.log.push(...JSON.parse(j)); SYsent['l:' + x.id] = j }); o.log.sort((a, b) => a.t - b.t);
          db = o; norm(); SY = d; syAfter();
        }
        const er = () => syStatus('⚠ انقطعت المزامنة — اعمل تحديث للصفحة');
        d.doc('inv/core').onSnapshot(s => { if (s.exists && syApply('core', s.data().j)) syAfter() }, er);
        d.collection('inv_products').onSnapshot(s => { let c = false; s.docChanges().forEach(x => { c = syApply('p:' + x.doc.id, x.type === 'removed' ? null : x.doc.data().j) || c }); if (c) syAfter() }, er);
        d.collection('inv_log').onSnapshot(s => { let c = false; s.docChanges().forEach(x => { c = syApply('l:' + x.doc.id, x.type === 'removed' ? null : x.doc.data().j) || c }); if (c) syAfter() }, er);
        try { d.collection('inv_purchases').onSnapshot(s => { let c = false; s.docChanges().forEach(x => { c = syApply('u:' + x.doc.id, x.type === 'removed' ? null : x.doc.data().j) || c }); if (c) syAfter() }, () => { }) } catch (z) { }
        d.collection('inv_sales').onSnapshot(s => { let c = false; s.docChanges().forEach(x => { c = syApply('s:' + x.doc.id, x.type === 'removed' ? null : x.doc.data().j) || c }); if (c) syAfter() }, er);
        syStatus('✓ متزامن');
      } catch (e) { SY = null; syStatus('⚠ شغال بدون مزامنة (مفيش اتصال)') }
    }

    syInit();

    /* أزرار النسخ والاسترجاع الثابتة */
    try { localStorage.removeItem(KEY + '_snaps') } catch (e) { }
    $('#qbk').onclick = () => $('#exp').click();
    $('#qrs').onclick = () => $('#impf').click();

    /* ===== إيصال المرتجع/الاستبدال: توقيع + قفل طريقة الدفع ===== */
    function sigHtml(s) {
      if (!s.ret) return ''; const cash = -s.total - (s.off || 0); if (!(cash > 0.001)) return '';
      if (s.sig && s.sig.img) return `<div style="margin-top:20px;display:flex;justify-content:flex-end"><div style="text-align:center;font-size:14px;min-width:240px"><div style="margin-bottom:4px">توقيع ${esc(s.sig.by)} ${s.sig.by === 'العميل' ? 'باستلام' : 'بتسليم'} المبلغ (${fm(cash)} ج.م)</div><img src="${s.sig.img}" style="height:80px;border-bottom:1px solid #111"></div></div>`;
      return `<div style="margin-top:28px;display:flex;justify-content:space-between;font-size:14px"><div>توقيع العميل: ........................</div><div>توقيع صاحب المحل: ........................</div></div>`
    }
    function sigInit() {
      const cv = $('#rsig'); if (!cv || !RS) return; const ctx = cv.getContext('2d'); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
      if (RS.sig) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0); im.src = RS.sig }
      $('#rsigby').value = RS.sigBy || 'العميل';
      let dn = false, mv = false; const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height] };
      cv.onpointerdown = e => { dn = true; mv = false; try { cv.setPointerCapture(e.pointerId) } catch (z) { } const [p, q] = pos(e); ctx.beginPath(); ctx.moveTo(p, q); e.preventDefault() };
      cv.onpointermove = e => { if (!dn) return; mv = true; const [p, q] = pos(e); ctx.lineTo(p, q); ctx.stroke(); e.preventDefault() };
      const up = () => { if (!dn) return; dn = false; if (mv) RS.sig = cv.toDataURL('image/png') };
      cv.onpointerup = up; cv.onpointercancel = up;
    }
    $('#rbox').addEventListener('click', e => { if (e.target.id === 'rsigclr' && RS) { RS.sig = null; const cv = $('#rsig'); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height) } });
    $('#rbox').addEventListener('change', e => { if (e.target.id === 'rsigby' && RS) RS.sigBy = e.target.value });
    function rUi() {
      if (!RS || !$('#rpay')) return;
      const c = rCalc(), debt = due(RS.s), cashIn = c.diff > 0 ? c.diff : 0, cashOut = c.diff < 0 ? Math.max(0, -c.diff - Math.min(debt, -c.diff)) : 0, money = cashIn > 0 || cashOut > 0;
      $('#rpay').disabled = !money;
      $('#rpaylt').textContent = money ? (cashOut > 0 ? 'طريقة الاسترداد' : 'طريقة الدفع') : 'طريقة الدفع / الاسترداد — مقفولة (مفيش فلوس هتتحرك ومش هتظهر في الإيصال)';
      $('#rpaylb').style.opacity = money ? '1' : '.55';
      $('#rsigbox').style.display = cashOut > 0 ? 'block' : 'none';
    }
    const _rSum0 = rSum; rSum = function () { _rSum0(); rUi() };

    /* ===== الهدايا: قرار يدوي بعد كل فاتورة جديدة ===== */
    const _norm0 = norm; norm = function () { _norm0(); db.gst = db.gst || {}; db.grf = db.grf || {}; db.gcnt = db.gcnt || {} }; norm();
    gOk = function () { return false };            /* مفيش استحقاق تلقائي — القرار يدوي من صفحة العملاء */
    (function () {
      const sel = $('#cf'); sel.insertAdjacentHTML('afterbegin', '<option value="pend">محتاج إجراء (قرار / إبلاغ / تسليم)</option>');
      sel.querySelector('option[value="gift"]').textContent = 'هدايا لسه ما اتسلمتش'; sel.value = 'all';
      ['#cth', '#camt'].forEach(x => { const l = $(x) && $(x).closest('label'); if (l) l.style.display = 'none' })
    })();
    function gstOf(c) { const G = (db.gst || {})[c.k] || {}; return { s: G.s || '', d: G.d != null ? G.d : ((db.gifts || {})[c.k] || 0) } }
    drawCus = function () {
      const f = $('#cf').value, q = $('#cq').value.trim().toLowerCase();
      const all = custs().map(c => { const g = gstOf(c), prog = g.s === 'y' || g.s === 't'; return { ...c, g, prog, pend: !prog && c.n > g.d, tel: String(c.phone || '').replace(/\D/g, '').length >= 8 } });
      const act = c => c.pend || c.prog;
      const l = all.filter(c => (f === 'all' || (f === 'pend' && act(c)) || (f === 'gift' && c.prog) || (f === 'rep' && c.n >= 2) || (f === 'due' && c.due > 0)) && (!q || c.name.toLowerCase().includes(q) || c.phone.includes(q))).sort((a, b) => String(b.last).localeCompare(String(a.last)) || (b.ts || 0) - (a.ts || 0));
      $('#csum').textContent = `${l.length} عميل معروض — إجمالي العملاء ${all.length} — فواتير جديدة بدون قرار: ${all.filter(c => c.pend).length} — هدايا لسه ما اتسلمتش: ${all.filter(c => c.prog).length}`;
      const __h = l.map(c => {
        const got = +(db.gcnt || {})[c.k] || 0, rf = +(db.grf || {})[c.k] || 0, k = esc(c.k);
        const B = (a, cls, txt) => `<button class="btn ${cls}" style="padding:4px 10px;margin:2px" data-ga="${a}" data-k="${k}">${txt}</button>`;
        const note = (t, col) => `<div style="font-size:12px;color:${col || 'var(--mut)'}">${t}</div>`;
        let h;
        if (c.g.s === 'y') h = note('🎁 يستحق هدية', 'var(--ok)') + (c.tel ? B('tell', '', '📲 إبلاغ العميل بالهدية') : note('(مفيش رقم هاتف صالح للإبلاغ)', 'var(--bad)') + B('done', 'ok', '🎁 تم التسليم')) + B('ref', 'sec', '🚫 رفض');
        else if (c.g.s === 't') h = note('✅ تم إبلاغه', 'var(--ok)') + B('done', 'ok', '🎁 تم التسليم') + B('ref', 'sec', '🚫 رفض');
        else if (c.n === 0) h = note('لا فواتير بيع');
        else {
          const st = { n: '❌ آخر قرار: مش مستحق', r: '🚫 آخر قرار: رفض الهدية', g: '✅ آخر قرار: تم التسليم' }[c.g.s] || '';
          h = c.pend ? note('🆕 فاتورة جديدة — محتاجة قرار', 'var(--pr)') + B('yes', 'ok', '✅ يستحق هدية') + B('no', 'sec', '❌ لا يستحق') : note((st || '—') + ` — القرار اتسجل لما كان عنده ${c.g.d} فاتورة (دلوقتي ${c.n}). لازم يشتري فاتورة جديدة علشان يتفتح له قرار جديد`, 'var(--mut)');
        }
        h += note(`🎁 استلم ${got} هدية${rf ? ` — 🚫 رفض ${rf}` : ''}`);
        return `<tr><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${c.n}</td><td>${fm(c.tot)}</td><td>${esc(c.last)}</td><td class="${c.due > 0 ? 'low' : ''}">${fm(c.due)}</td><td>${h}</td><td><button class="btn sec" style="padding:4px 10px" data-ce="${k}">✏️ تعديل</button></td></tr>`
      }).join('') || '<tr><td colspan="8">لا يوجد عملاء</td></tr>'; if ($('#t_cus').dataset.h !== __h) { $('#t_cus').dataset.h = __h; $('#t_cus').innerHTML = __h }
    };
    $('#t_cus').addEventListener('click', e => {
      const b = e.target.closest('[data-ga]'); if (!b) return;
      const c = custs().find(x => x.k === b.dataset.k); if (!c) return;
      const a = b.dataset.ga;
      if ((a === 'no' || a === 'ref') && !confirm(a === 'ref' ? 'تأكيد: العميل رفض الهدية؟' : 'تأكيد: العميل لا يستحق هدية؟')) return;
      norm();
      const G = db.gst[c.k] = db.gst[c.k] || {};
      if (a === 'yes') G.s = 'y';
      else if (a === 'no') { G.s = 'n'; G.d = c.n }
      else if (a === 'tell') { openWA(c.phone, giftMsg(c.name, 'ready')); G.s = 't' }
      else if (a === 'done') { G.s = 'g'; G.d = c.n; db.gcnt[c.k] = (+db.gcnt[c.k] || 0) + 1; db.gifts[c.k] = c.n }
      else if (a === 'ref') { G.s = 'r'; G.d = c.n; db.grf[c.k] = (+db.grf[c.k] || 0) + 1 }
      save(); drawCus();
      toast({ yes: 'تم: يستحق هدية — اضغط إبلاغ العميل', no: 'تم: لا يستحق', tell: 'تم فتح واتساب — بعد التسليم اضغط تم التسليم', done: 'تم تسجيل التسليم', ref: 'تم تسجيل رفض الهدية' }[a]);
      const f = $('#cfb');
      if (a === 'done') {
        if (c.phone) { GL = c; f.style.display = 'block'; f.innerHTML = `🎁 تم تسجيل تسليم الهدية لـ <b>${esc(c.name)}</b>. <button class="btn ok" id="gthx" style="padding:6px 12px">📲 إرسال رسالة تأكيد استلام الهدية</button>`; $('#gthx').onclick = () => { openWA(GL.phone, giftMsg(GL.name, 'got')); f.style.display = 'none' } }
        else { f.style.display = 'block'; f.textContent = 'تم تسجيل تسليم الهدية.' }
      } else f.style.display = 'none';
    });

    /* ===================== تحديثات v2 ===================== */
    const R2 = n => Math.round((+n || 0) * 100) / 100;
    let EXW = 3, RETMAX = 1;
    /* ---------- ضمان ---------- */
    function warDays() { return Math.max(0, Math.floor(+$('#warn').value || 0)) * (+$('#waru').value || 1) }
    function warTxt() { const o = $('#waru').selectedOptions[0]; return Math.floor(+$('#warn').value || 0) + ' ' + (o ? o.text : '') }
    function tmOf(s) { if (!s || !s.ts) return ''; const d = new Date(s.ts), h = d.getHours(); return (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h >= 12 ? 'م' : 'ص') }
    const tmS = s => tmOf(s) ? ` — <span dir="ltr">${tmOf(s)}</span>` : '';
    function warRow(s) { return s.ret ? '' : `<tr><td style="padding:4px" colspan="2">فترة الضمان: <b>${esc(s.warTxt || (s.war ? s.war + ' يوم' : 'شهر'))}</b> (من تاريخ الشراء: <span dir="ltr">${esc(s.date)}</span>${tmS(s)})</td></tr>` }

    /* ---------- PDF: كاش + إرسال مباشر بدون تحميل ---------- */
    const hs = t => { let h = 5381; for (let i = 0; i < t.length; i++)h = ((h << 5) + h + t.charCodeAt(i)) | 0; return h };
    const PDFC = {}; let PQ = Promise.resolve(); const _mk0 = makePdf;
    makePdf = function (s) {
      const k = s.no + ':' + hs(JSON.stringify(s) + '|' + (db.shopPhone || '') + '|' + (db.addr || ''));
      if (!PDFC[k]) {
        const p = PQ.catch(() => { }).then(() => _mk0(s)); PQ = p; PDFC[k] = p; p.catch(() => { delete PDFC[k] });
        const ks = Object.keys(PDFC); if (ks.length > 6) delete PDFC[ks[0]]
      }
      return PDFC[k]
    };
    function waCard(s, file, msg, text) {
      let fb = document.getElementById('wafb');
      if (!fb) { fb = document.createElement('div'); fb.id = 'wafb'; fb.className = 'ci'; fb.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:150;max-width:92%;width:420px;background:var(--card);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);line-height:1.9;box-sizing:border-box'; document.body.appendChild(fb) }
      fb.style.display = 'block';
      fb.innerHTML = `${msg}<br>${file ? '<button class="btn ok" id="wash" style="margin-top:8px">📲 مشاركة الآن</button> ' : ''}<a class="btn sec" style="display:inline-block;margin-top:8px;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(s.phone)}?text=${encodeURIComponent(text)}">فتح محادثة واتساب</a> <button class="btn sec" id="wafbx" style="margin-top:8px">إغلاق</button>`;
      document.getElementById('wafbx').onclick = () => { fb.style.display = 'none' };
      const b = document.getElementById('wash');
      if (b) b.onclick = async () => { try { await navigator.share({ files: [file], text }); fb.style.display = 'none' } catch (e) { if (!e || e.name !== 'AbortError') toast('المتصفح منع المشاركة — استخدم فتح واتساب') } }
    }
    sendWA = async function (s, btn) {
      const old = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'جاري تجهيز الـ PDF…' }
      const text = 'أهلاً بحضرتك أستاذ ' + s.cust;
      try {
        const blob = await makePdf(s), name = `Invoice-${s.no}.pdf`, file = new File([blob], name, { type: 'application/pdf' });
        const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
        if (can) {
          try { await navigator.share({ files: [file], text }); return } catch (e) { if (e && e.name === 'AbortError') return }
          waCard(s, file, 'جاهز للإرسال — اضغط «مشاركة الآن» واختار واتساب، الملف هيتبعت مباشرة.', text); return
        }
        await savePdfFile(blob, name);
        waCard(s, null, 'المتصفح ده مبيدعمش إرسال الملف مباشرة، فالملف اتحفظ على الجهاز. افتح واتساب وأرفقه.', text);
      } catch (e) { toast('حصل خطأ في تجهيز الـ PDF') }
      finally { if (btn) { btn.disabled = false; btn.textContent = old } }
    };
    ['mouseover', 'touchstart'].forEach(ev => $('#t_hist').addEventListener(ev, e => { const b = e.target.closest('button[data-no]'); if (!b) return; const s = db.sales.find(x => x.no == b.dataset.no); if (s) makePdf(s).catch(() => { }) }, { passive: true }));

    /* ---------- المصاريف: توحيد المخزن مع التقارير ---------- */
    const EXK = { 'إيجار': 'rent', 'مرافق (كهرباء / مياه / نت)': 'util', 'عمالة': 'labor', 'أخرى': 'other' }, EXT = { rent: 'إيجار', util: 'مرافق (كهرباء / مياه / نت)', labor: 'عمالة', other: 'أخرى' };
    const curM = () => ymd(new Date()).slice(0, 7);
    function expSums(m) { const r = { rent: 0, util: 0, labor: 0, other: 0 }; db.expenses.filter(x => x.date.slice(0, 7) === m).forEach(x => { r[EXK[x.type] || 'other'] += +x.amount || 0 }); return r }
    function syncSet() {
      const m = curM(), s = expSums(m), K = ['rent', 'util', 'labor', 'other'];
      if (!db.expMig) { db.expMig = 1; K.forEach(k => { const id = 'auto-' + k + '-' + m; if ((+db.set[k] || 0) > 0 && !s[k] && !db.expenses.some(x => x.id === id)) { db.expenses.push({ id, date: m + '-01', type: EXT[k], amount: +db.set[k], note: 'من المخزن (حسبة التسعير)', auto: 1 }); s[k] = +db.set[k] } }); save() }
      K.forEach(k => db.set[k] = s[k])
    }
    function setExp(k, v) {
      const m = curM(), id = 'auto-' + k + '-' + m;
      db.expenses = db.expenses.filter(x => x.id !== id);
      const man = db.expenses.filter(x => x.date.slice(0, 7) === m && (EXK[x.type] || 'other') === k).reduce((a, x) => a + (+x.amount || 0), 0), a = Math.max(0, v - man);
      if (a > 0) db.expenses.push({ id, date: m + '-01', type: EXT[k], amount: a, note: 'من المخزن (حسبة التسعير)', auto: 1 });
      db.set[k] = man + a; if (v < man - 0.001) toast('في مصاريف مسجلة في التقارير بقيمة ' + fm(man) + ' — احذف منها لو عايز تقلل')
    }
    { const _dr5 = drawRep; drawRep = function () { syncSet(); _dr5() } }

    /* ---------- المخزن: اختيار القسم يعرض كل أصنافه + سجل الحركة بفترة ---------- */
    let SNEW = false;
    nameList = function () {
      const s = $('#s_sec').value, pk = $('#s_pick'), cur = $('#s_name').value, L = db.products.filter(p => p.sec === s && s !== '__new__');
      const inL = L.some(p => p.name === cur);
      pk.innerHTML = (s && s !== '__new__' ? '<option value="">— اختر الصنف (' + L.length + ') —</option>' : '<option value="">اختر القسم أولاً</option>') + L.map(p => `<option value="${esc(p.name)}"${p.name === cur ? ' selected' : ''}>${esc(p.name)} (${p.qty})</option>`).join('') + (s && s !== '__new__' ? `<option value="__new__"${SNEW && !inL ? ' selected' : ''}>➕ صنف جديد…</option>` : '');
      $('#spl').style.display = s === '__new__' ? 'none' : 'block';
      $('#snl').style.display = (s === '__new__' || (SNEW && !inL)) ? 'block' : 'none';
      $('#dl_name').innerHTML = L.map(p => `<option value="${esc(p.name)}">`).join('')
    };
    $('#s_pick').addEventListener('change', e => { const v = e.target.value; if (v === '__new__') { SNEW = true; $('#s_name').value = ''; nameList(); $('#s_name').focus() } else { SNEW = false; $('#s_name').value = v; nameList() } });
    $('#s_sec').addEventListener('change', () => { SNEW = false; $('#s_name').value = ''; nameList() });
    $('#s_add').addEventListener('click', () => { SNEW = false; nameList() });
    { const _nl = nameList; nameList = function () { _nl(); let s = $('#s_sec').value; if (s === '__new__') s = $('#s_newsec').value; const nw = $('#snl').style.display !== 'none'; $('#szl').style.display = (isSz(s) && nw) ? 'block' : 'none' } }
    $('#s_newsec').addEventListener('input', () => nameList());
    {
      const _ds2 = drawStock; drawStock = function () {
        syncSet(); _ds2();
        const f = $('#qs').value; $('#dl_q').innerHTML = (f && f !== '__low__' ? db.products.filter(p => p.sec === f) : []).map(p => `<option value="${esc(p.name)}">`).join('')
      }
    }
    $('#qs').addEventListener('change', () => drawStock());
    drawLog = function () {
      const L = db.log || []; let p = $('#lg_p').value, f = $('#lg_f').value, t = $('#lg_t').value, q = $('#lg_q').value.trim().toLowerCase();
      if (f || t) p = 'c'; const day = x => ymd(new Date(x.t)); let a = L;
      if (p[0] === 'd') { const c = new Date(); c.setDate(c.getDate() - (+p.slice(1))); const cs = ymd(c); a = a.filter(x => day(x) >= cs) }
      else if (p === 'c') a = a.filter(x => (!f || day(x) >= f) && (!t || day(x) <= t));
      if (q) a = a.filter(x => (x.n + ' ' + x.w).toLowerCase().includes(q));
      if (p === 'n30') a = a.slice(-30);
      a = [...a].reverse(); const net = a.reduce((s, x) => s + x.q, 0), CAP = 1000;
      $('#lg_s').textContent = `${a.length} حركة — صافي الكمية ${net > 0 ? '+' : ''}${net}${a.length > CAP ? ` (معروض أحدث ${CAP} — ضيّق الفترة)` : ''}`;
      $('#t_log').innerHTML = a.slice(0, CAP).map(x => `<tr><td>${new Date(x.t).toLocaleString('ar-EG')}</td><td>${esc(x.n)}</td><td class="${x.q < 0 ? 'low' : 'pos'}">${x.q > 0 ? '+' : ''}${x.q}</td><td>${esc(x.w)}</td><td><button class="x" data-lg="${(db.log || []).indexOf(x)}">🗑</button></td></tr>`).join('') || '<tr><td colspan="4">لا توجد حركات في الفترة دي</td></tr>'
    };
    ['#lg_p', '#lg_f', '#lg_t', '#lg_q'].forEach(s => { $(s).addEventListener('input', () => drawLog()); $(s).addEventListener('change', () => drawLog()) });

    /* ---------- العملاء ---------- */
    /* (تم تعديل drawCus في الكود نفسه: لو مش في فاتورة جديدة مفيش أي أزرار) */

    /* ---------- مرتجع / استبدال (نسخة جديدة) ---------- */
    sigHtml = function (s) { return s.ret ? `<div style="margin-top:36px;display:flex;justify-content:space-between;font-size:14px"><div>توقيع العميل: ..............................</div><div>توقيع صاحب المحل: ..............................</div></div>` : '' };
    const recsOf = s => db.sales.filter(r => r.ret && !r.void && r.ref == s.no);
    const recPids = r => r.items.filter(i => i.qty < 0).map(i => i.pid);
    function rStat(s) {
      const R = recsOf(s), ex = R.filter(r => r.kind === 'استبدال'), rt = R.filter(r => r.kind === 'مرتجع'), per = {};
      ex.forEach(r => recPids(r).forEach(p => per[p] = (per[p] || 0) + 1));
      const days = Math.max(30, +s.war || 0), e = new Date(s.date + 'T00:00:00'); e.setDate(e.getDate() + days);
      return { ex, rt, per, days, end: ymd(e), open: ymd(new Date()) <= ymd(e) }
    }
    const custHist = s => db.sales.filter(r => r.ret && !r.void && kOf(r) === kOf(s));
    const rd = () => { const s = RS.s; return s.sub > 0 ? Math.max(0, s.sub - (+s.disc || 0)) / s.sub : 1 };
    const rf2 = () => RS.s.sub > 0 ? RS.s.total / RS.s.sub : 1;
    const rpx = l => R2(l.price * (RS.mode === 'exch' ? rd() : rf2()));
    const rxp = (pr, r) => (r && r.gift) ? 0 : R2(pr * rd());
    /* هدية معيبة تتستبدل بهدية: عدد الهدايا المعيبة المختارة / المستخدمة كبديل */
    const gUnits = () => RS.L.reduce((a, l) => a + Math.min(RS.rq[l.pid] || 0, l.gq || 0), 0);
    const gUsed = () => RS.ex.reduce((a, r) => a + (r.gift && r.pid ? r.qty : 0), 0);
    const gElig = pid => !!pid && (gvOf(pid) > 0 || RS.L.some(l => l.gq > 0 && l.pid == pid));
    const punits = l => { const q = RS.rq[l.pid] || 0; return RS.mode === 'exch' ? q - Math.min(q, l.gq || 0) : q };
    function exInfo(c) {
      let cost = 0; RS.ex.forEach(r => { const p = r.pid && db.products.find(x => x.id == r.pid); if (p) cost += r.qty * (+p.cost || 0) }); cost = R2(cost);
      const prof = R2(c.chg - c.ref - cost);
      let h = `<div class="tot"><span>تكلفة البديل (المعيب مش راجع للمخزن)</span><span>${fm(cost)}</span></div><div class="tot"><span>ربح / خسارة الاستبدال ده على المحل</span><span class="${prof < 0 ? 'low' : 'pos'}">${prof > 0 ? '+' : ''}${fm(prof)}</span></div>`;
      const gu = gUnits(), gd = gUsed();
      if (gd > gu) h += `<div class="ci" style="border-color:var(--bad);margin-top:6px">⚠ الهدايا البديلة (${gd}) أكتر من الهدايا المعيبة (${gu}).</div>`;
      else if (gu > 0) h += `<div class="sg">🎁 فيه ${gu} هدية معيبة — علّم 🎁 في صف البديل علشان تختار هدية بديلة والعميل مايدفعش ثمنها.</div>`;
      return h
    }
    rCalc = function () {
      const ex = RS.mode === 'exch'; let ref = 0, chg = 0;
      RS.L.forEach(l => ref += punits(l) * rpx(l));
      if (ex) RS.ex.forEach(r => { const p = r.pid && db.products.find(x => x.id == r.pid); if (p) chg += r.qty * rxp(p.price, r) });
      ref = R2(ref); chg = R2(chg); const tax = ex ? R2(chg * (+RS.s.taxp || 0) / 100) : 0;
      return { ref, chg, tax, diff: R2(chg + tax - ref) }
    };
    drawRs = function () {
      const q = $('#rsq').value.trim().toLowerCase();
      const l = [...db.sales].reverse().filter(s => !s.void && !s.ret && (!q || String(s.no) === q || s.cust.toLowerCase().includes(q) || (s.phone || '').includes(q))).slice(0, 15);
      $('#t_rs').innerHTML = l.map(s => {
        const h = custHist(s), x = h.filter(r => r.kind === 'استبدال').length, y = h.filter(r => r.kind === 'مرتجع').length;
        return `<tr><td>${s.no}</td><td>${esc(s.date)}</td><td>${esc(s.cust)}<span class="sg${h.length ? ' low' : ''}">${h.length ? `سبق: استبدال ${x} — مرتجع ${y}` : 'مفيش مرتجع/استبدال سابق'}</span></td><td>${fm(s.total)}</td><td><button class="btn sec" data-rs="${s.no}">اختيار</button></td></tr>`
      }).join('') || '<tr><td colspan="5">لا توجد فواتير</td></tr>'
    };
    $('#rsq').addEventListener('input', () => drawRs());
    drawRbox = function () {
      if (!RS) { $('#rbox').innerHTML = ''; return }
      RS.mode = window.RMODE || RS.mode || 'ret'; const s = RS.s, ex = RS.mode === 'exch', st = rStat(s), hist = custHist(s);
      if (ex) { RS.L.forEach(l => RS.bk[l.pid] = 0); if (!RS.ex.length) RS.ex.push({ sec: '', pid: '', qty: 1 }) } else RS.ex = [];
      const block = ex ? (!st.open ? `⛔ انتهت مدة الاستبدال (${st.days} يوم من الفاتورة — لغاية ${st.end}).` : '') : (st.rt.length >= RETMAX ? '⛔ الفاتورة دي اتعمل عليها مرتجع قبل كده — المرتجع مرة واحدة فقط.' : '');
      const hh = hist.length ? `<div class="ci" style="margin-bottom:10px;border-color:var(--bad)"><b>⚠️ العميل ده عمل قبل كده ${hist.length} عملية مرتجع/استبدال:</b>${hist.slice(-8).reverse().map(r => `<span class="sg">• ${esc(r.date)} — ${esc(r.kind)} على فاتورة ${r.ref} — السبب: ${esc(r.reason || 'غير مسجل')}</span>`).join('')}</div>` : `<div class="ci old" style="margin-bottom:10px">✅ العميل ده ماعملش مرتجع أو استبدال قبل كده.</div>`;
      const dsc = s.sub > 0 ? Math.round(Math.min(s.disc || 0, s.sub) / s.sub * 1000) / 10 : 0;
      $('#rbox').innerHTML = `<div class="card"><h2>فاتورة ${s.no} — ${esc(s.cust)} (${esc(s.date)}) <button class="x" id="rcl" style="float:left">✕ إغلاق</button></h2>
  ${hh}
  <div class="ci" style="line-height:1.9;margin-bottom:10px">قبل الخصم: <b>${fm(s.sub)}</b> — الخصم: ${fm(s.disc)} (${dsc}%) — الضريبة: ${fm(s.tax)} — الإجمالي: <b>${fm(s.total)}</b> — المدفوع: ${fm(pd(s))} — المتبقي: <b class="${due(s) > 0 ? 'low' : ''}">${fm(due(s))}</b><br>الضمان: ${esc(s.warTxt || 'غير مسجل')} — الاستبدال متاح لغاية <b>${st.end}</b> — استبدالات سابقة على الفاتورة: <b>${st.ex.length}</b> — مرتجع سابق: <b>${st.rt.length}/${RETMAX}</b></div>
  <div class="ci" style="margin-bottom:6px">${ex ? `🔁 <b>استبدال</b> — عطل / ضرر — حد أقصى ${EXW} مرات لكل صنف` : `↩ <b>مرتجع</b> — مرة واحدة فقط — العميل بياخد اللي دفعه، والخصم بيرجع للمحل`}</div>
  ${block ? `<div class="ci" style="margin-top:10px;border-color:var(--bad);color:var(--bad)"><b>${block}</b></div>` : ''}
  <label style="margin-top:10px">① السبب (اكتبه الأول — بيتسجل معاه اسم الصنف تلقائيًا)<input id="rnote" value="${esc(RS.note)}" placeholder="${ex ? 'اكتب العطل أو الضرر' : 'اكتب سبب المرتجع'}"></label>
  <h2 style="margin-top:14px">②  ${ex ? 'الصنف المعيب' : 'الأصناف المرتجعة'}</h2>
  <div class="sc"><table><thead><tr><th>القسم</th><th>الصنف</th><th>سعر البيع</th><th>${ex ? 'قيمته بعد الخصم (بدون ضريبة)' : 'اللي دفعه العميل فعلاً'}</th><th>المباع</th><th>المتاح</th>${ex ? '<th>استبدل قبل كده</th>' : ''}<th>الكمية</th>${ex ? '' : '<th>حالة الصنف</th>'}<th>القيمة</th></tr></thead><tbody>${RS.L.map(l => { const n = st.per[l.pid] || 0, av = ex ? l.left : Math.max(0, Math.min(l.left, l.q - l.gq - ((s.retq || {})[l.pid] || 0))), off = block || av < 1 || (ex && n >= EXW); return `<tr><td>${esc(secOfL(l))}</td><td>${esc(l.name)}</td><td>${fm(l.price)}</td><td>${fm(rpx(l))}</td><td>${l.q}</td><td>${av}${!ex && l.gq ? ' <span class="sg low">🎁 هدية — استبدال بس</span>' : ''}</td>${ex ? `<td class="${n >= EXW ? 'low' : ''}">${n}/${EXW}</td>` : ''}<td><input type="number" min="0" max="${av}" value="${RS.rq[l.pid] || 0}" data-rq="${l.pid}" ${off ? 'disabled' : ''}></td>${ex ? '' : `<td><select data-bk="${l.pid}"><option value="1"${RS.bk[l.pid] === 0 ? '' : ' selected'}>سليم — يرجع للمخزن</option><option value="0"${RS.bk[l.pid] === 0 ? ' selected' : ''}>تالف — لا يرجع</option></select></td>`}<td data-rv="${l.pid}">0</td></tr>` }).join('')}</tbody></table></div>
  ${ex ? `<div class="sg">الصنف المعيب مش بيرجع للمخزن. الخصم بيفضل بنفس نسبة الفاتورة (${dsc}%) على الصنف المرتجع والبديل مع بعض — مش بيتضاف ولا بيتخصم تاني.</div>
  <h2 style="margin-top:14px">الصنف البديل</h2>
  <div class="sc"><table><thead><tr><th>القسم</th><th>الصنف (المتاح)</th><th>الكمية</th><th>السعر بعد الخصم</th><th>الإجمالي</th><th>🎁 هدية</th><th></th></tr></thead><tbody>${RS.ex.map((r, i) => { const p = r.pid && db.products.find(x => x.id == r.pid); if (r.gift && !(p && gElig(p.id) && gUnits() > 0)) r.gift = false; return `<tr><td><select data-ei="${i}" data-ef="sec">${secOpts(r.sec)}</select></td><td><select data-ei="${i}" data-ef="pid">${prodOpts(r.pid, r.sec)}</select></td><td><input type="number" min="1" value="${r.qty}" data-ei="${i}" data-ef="qty"></td><td>${p ? fm(rxp(p.price, r)) : '—'}</td><td data-ev="${i}">—</td><td><input type="checkbox" style="width:auto;min-width:0" data-ei="${i}" data-ef="gift" title="هدية بدل هدية معيبة"${r.gift ? ' checked' : ''}${(p && gElig(p.id) && gUnits() > 0) ? '' : ' disabled'}></td><td><button class="x" data-edel="${i}">✕</button></td></tr>` }).join('')}</tbody></table></div>
  <button class="btn sec" id="radd" style="margin-top:8px">+ صنف بديل</button>`: ''}
  <label id="rpaylb" style="margin-top:10px"><span id="rpaylt">طريقة الدفع / الاسترداد</span><select id="rpay">${['كاش', 'تحويل - انستاباي', 'تحويل - محفظة'].map(o => `<option${o === RS.pay ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
    <div id="rsum" class="ci" style="margin-top:10px;line-height:2"></div>
  <div class="sg">توقيع العميل وصاحب المحل بيتسابوا فاضيين في الإيصال وبيتكتبوا بخط اليد.</div>
  <button class="btn ok" id="rgo" style="margin-top:10px" ${block ? 'disabled' : ''}>✅ تنفيذ وتحديث المخزن</button></div>`;
      rSum()
    };
    rSum = function () {
      const c = rCalc(), s = RS.s, ex = RS.mode === 'exch';
      RS.L.forEach(l => { const el = document.querySelector(`[data-rv="${l.pid}"]`); if (el) el.textContent = fm((RS.rq[l.pid] || 0) * rpx(l)) });
      RS.ex.forEach((r, i) => { const p = r.pid && db.products.find(x => x.id == r.pid), el = document.querySelector(`[data-ev="${i}"]`); if (el) el.textContent = p ? fm(r.qty * rxp(p.price, r)) : '—' });
      $('#rsum').innerHTML = `<div class="tot"><span>${ex ? 'رصيد الصنف المعيب (بعد الخصم، بدون ضريبة)' : 'قيمة المرتجع (اللي دفعه العميل فعلاً)'}</span><span>${fm(c.ref)}</span></div>${ex ? `<div class="tot"><span>قيمة البديل (بنفس خصم الفاتورة)</span><span>${fm(c.chg)}</span></div><div class="tot"><span>الضريبة على العميل (${+s.taxp || 0}%)</span><span>${fm(c.tax)}</span></div>` : ''}<div class="tot"><span>الفرق</span><span>${c.diff > 0 ? '+' : ''}${fm(c.diff)}</span></div><div class="tot"><span>المتبقي على العميل من الفاتورة</span><span class="${due(s) > 0 ? 'low' : ''}">${fm(due(s))}</span></div>${ex ? exInfo(c) : ''}<div class="tot f" style="display:block;line-height:1.9;font-size:16px">${rMsg(c.diff, due(s))}</div>`;
      if (ex && RS.ex.some(r => { const p = r.pid && db.products.find(x => x.id == r.pid); return r.gift && !(p && gElig(p.id) && gUnits() > 0) })) { RS.ex.forEach(r => { const p = r.pid && db.products.find(x => x.id == r.pid); if (r.gift && !(p && gElig(p.id) && gUnits() > 0)) r.gift = false }); drawRbox(); return }
      rUi()
    };
    rUi = function () {
      if (!RS || !$('#rpay')) return;
      const c = rCalc(), debt = due(RS.s), cin = c.diff > 0 ? c.diff : 0, cout = c.diff < 0 ? Math.max(0, -c.diff - Math.min(debt, -c.diff)) : 0, money = cin > 0 || cout > 0;
      $('#rpay').disabled = !money;
      $('#rpaylt').textContent = money ? (cout > 0 ? 'طريقة الاسترداد' : 'طريقة الدفع') : 'طريقة الدفع / الاسترداد — مقفولة (مفيش فلوس هتتحرك)';
      $('#rpaylb').style.opacity = money ? '1' : '.55'
    };
    $('#rbox').addEventListener('change', e => { if (e.target.id === 'rmode' && RS) { RS.mode = e.target.value; RS.rq = {}; drawRbox() } });
    $('#rbox').addEventListener('change', e => {
      const t = e.target; if (!RS || !t.dataset || t.dataset.ef !== 'gift') return; const r = RS.ex[t.dataset.ei]; if (!r) return;
      if (t.checked) { const others = RS.ex.reduce((a, x) => a + (x !== r && x.gift && x.pid ? x.qty : 0), 0); if (others + r.qty > gUnits()) { toast('عدد الهدايا المعيبة ' + gUnits() + ' فقط — مينفعش هدايا بديلة أكتر منها'); t.checked = false; return } }
      r.gift = t.checked; drawRbox()
    });
    rCommit = function () {
      const s = RS.s, ex = RS.mode === 'exch', st = rStat(s), rl = RS.L.filter(l => (RS.rq[l.pid] || 0) > 0), xs = ex ? RS.ex.filter(r => r.pid) : [], reason = (RS.note || '').trim();
      if (!ex && st.rt.length >= RETMAX) { toast('المرتجع مسموح مرة واحدة فقط للفاتورة'); return }
      if (ex && !st.open) { toast('انتهت مدة الضمان/الشهر — الاستبدال غير متاح'); return }
      if (!rl.length) { toast('حدد كمية صنف واحد على الأقل'); return }
      if (!ex && rl.some(l => l.q - l.gq - ((s.retq || {})[l.pid] || 0) < (RS.rq[l.pid] || 0))) { toast('الهدايا مينفعش يتعملها مرتجع — استبدال بس'); return }
      if (reason.length < 3) { toast('اكتب سبب ' + (ex ? 'الاستبدال (العطل / الضرر)' : 'المرتجع') + ' الأول'); const n = $('#rnote'); if (n) n.focus(); return }
      if (ex) {
        if (!xs.length) { toast('اختار الصنف البديل'); return }
        if (gUsed() > gUnits()) { toast('الهدايا البديلة (' + gUsed() + ') أكتر من الهدايا المعيبة (' + gUnits() + ')'); return }
        if (xs.some(r => r.gift && !gElig(r.pid))) { toast('الهدية البديلة لازم تكون من أصناف الهدايا'); return }
        for (const l of rl) if ((st.per[l.pid] || 0) >= EXW) { toast(`"${l.name}" اتستبدل ${EXW} مرات قبل كده`); return }
      }
      const rb = {}; if (!ex) rl.forEach(l => { if (RS.bk[l.pid] !== 0) rb[l.pid] = RS.rq[l.pid] });
      const need = {}; xs.forEach(r => need[r.pid] = (need[r.pid] || 0) + r.qty);
      for (const id in need) {
        const p = db.products.find(x => x.id == id);
        if (!p || need[id] > p.qty + (rb[id] || 0)) { toast(`المتاح من ${p ? p.name : 'الصنف'} هو ${p ? p.qty + (rb[id] || 0) : 0} فقط`); return }
        if (!(p.price > 0)) { toast('حدد سعر بيع "' + p.name + '" في المخزن الأول'); return }
      }
      const items = [];
      rl.forEach(l => { const q = RS.rq[l.pid], gu = ex ? Math.min(q, l.gq || 0) : 0, pu = q - gu; items.push({ pid: l.pid, sec: secOfL(l), bk: (ex || RS.bk[l.pid] === 0) ? 0 : 1, name: (ex ? '↩ معيب مستبدل' + (gu ? (pu ? ' (فيه هدية)' : ' (هدية)') : '') + ': ' : '↩ مرتجع: ') + l.name, qty: -q, price: pu > 0 ? R2(pu * rpx(l) / q) : 0, cost: (ex || RS.bk[l.pid] === 0) ? 0 : l.cost }) });
      xs.forEach(r => { const p = db.products.find(x => x.id == r.pid); items.push({ pid: p.id, sec: p.sec, name: '🔁 بديل: ' + p.name, qty: r.qty, price: rxp(p.price, r), cost: p.cost, ...(r.gift ? { gift: 1, gv: p.price } : {}) }) });
      const c = rCalc(), sum = R2(items.reduce((a, i) => a + i.qty * i.price, 0)), total = R2(sum + c.tax), prof = R2(total - c.tax - items.reduce((a, i) => a + i.qty * i.cost, 0));
      rl.forEach(l => {
        const q = RS.rq[l.pid], p = db.products.find(x => x.id == l.pid);
        if (!ex && RS.bk[l.pid] !== 0 && p) { p.qty += q; lg(p, q, 'مرتجع على فاتورة ' + s.no) } else lg(p || { name: l.name }, 0, (ex ? 'استبدال — الصنف المعيب (لم يرجع للمخزن) فاتورة ' : 'مرتجع تالف (لم يرجع للمخزن) فاتورة ') + s.no);
        if (!ex) (s.retq = s.retq || {})[l.pid] = ((s.retq || {})[l.pid] || 0) + q
      });
      xs.forEach(r => { const p = db.products.find(x => x.id == r.pid); p.qty -= r.qty; lg(p, -r.qty, 'استبدال على فاتورة ' + s.no) });
      const debt0 = due(s); let off = 0; if (total < 0 && due(s) > 0) { off = Math.min(due(s), -total); s.paid = pd(s) + off; (s.pays = s.pays || []).push({ d: ymd(new Date()), a: off }) }
      const kind = ex ? 'استبدال' : 'مرتجع', rfull = reason + ' — المنتج: ' + rl.map(l => l.name).join('، ') + (ex && xs.length ? ' ← البديل: ' + xs.map(r => db.products.find(p => p.id == r.pid).name).join('، ') : '');
      const rec = { by: window.INV_USER || '', byId: window.INV_UID || '', no: db.seq++, date: ymd(new Date()), ts: Date.now(), cust: s.cust, phone: s.phone || '', pay: RS.pay || 'كاش', items, disc: 0, taxp: ex ? (+s.taxp || 0) : 0, sub: sum, tax: c.tax, total, paid: total, gross: prof, profit: prof, ret: true, kind, ref: s.no, reason: rfull, off, nopay: !(total > 0 || (total < 0 && -total - off > 0.001)), sig: null, note: kind + ' على فاتورة رقم ' + s.no + ' — السبب: ' + rfull + (ex ? '\nالخصم محتفظ به بنفس نسبة الفاتورة بدون إضافة أو خصم، والضريبة على العميل.' : ''), addr: s.addr };
      db.sales.push(rec); (s.rets = s.rets || []).push(rec.no); save();
      const msg = rMsg(total, debt0); RS = null;
      $('#rbox').innerHTML = `<div class="card"><h2>✅ تم ${kind} (رقم ${rec.no})</h2><div class="sc"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>${fm(i.price)}</td><td>${fm(i.qty * i.price)}</td></tr>`).join('')}</tbody></table></div>${rec.tax ? `<div class="tot"><span>ضريبة على العميل (${rec.taxp}%)</span><span>${fm(rec.tax)}</span></div>` : ''}<div class="ci" style="margin:10px 0;line-height:2">${msg}</div><p style="color:var(--mut);font-size:13px">المخزن وسجل الحركة والتقارير اتحدثوا.</p><button class="btn ok" id="rr1">📲 إرسال إيصال</button> <button class="btn sec" id="rr2">🖨️ طباعة الإيصال</button></div>`;
      $('#rr1').onclick = e => sendWA(rec, e.target); $('#rr2').onclick = e => printInv(rec, e.target);
      try { makePdf(rec).catch(() => { }) } catch (e) { }
      drawRs(); toast('تم ' + kind + ' وتحديث المخزن')
    };

    /* ---------- نوع العميل + رسالة الترحيب ---------- */
    const FEM = ['فاطمة', 'مريم', 'سارة', 'نور', 'هدى', 'منى', 'دعاء', 'هبة', 'رنا', 'ايه', 'آية', 'اية', 'سلمى', 'ندى', 'نهى', 'ياسمين', 'شيماء', 'اسماء', 'أسماء', 'امل', 'أمل', 'رحمة', 'ملك', 'جنة', 'مي', 'ريم', 'هند', 'سمر', 'دينا', 'داليا', 'نجلاء', 'ولاء', 'سناء', 'علا', 'بسمة', 'رضوى', 'عائشة', 'زينب', 'خديجة', 'حنان', 'سعاد', 'أميرة', 'امينة', 'أمينة', 'سوسن', 'نادية', 'ليلى', 'ليلي', 'رشا', 'إيمان', 'ايمان'];
    const guessG = n => { const w = String(n || '').trim().split(/\s+/)[0] || ''; return (/ة$/.test(w) || FEM.includes(w)) ? 'f' : 'm' };
    const genOf = s => s.gender || guessG(s.cust);
    const greet = s => 'أهلاً بحضرتك ' + (genOf(s) === 'f' ? 'أستاذة' : 'أستاذ') + ' ' + s.cust;
    let GENTOUCH = false;
    $('#gen').addEventListener('change', () => { GENTOUCH = true });
    $('#cust').addEventListener('input', () => { if (GENTOUCH) return; const nm = $('#cust').value.trim().toLowerCase(), l = [...db.sales].reverse().find(x => x.gender && x.cust.trim().toLowerCase() === nm); $('#gen').value = l ? l.gender : guessG($('#cust').value) });
    $('#newinv').addEventListener('click', () => { GENTOUCH = false; $('#gen').value = 'm' });
    giftMsg = function (name, t) {
      const l = [...db.sales].reverse().find(x => x.cust === name), g = l ? genOf(l) : guessG(name), ti = g === 'f' ? 'أستاذة' : 'أستاذ';
      return t === 'ready' ? `أهلاً بحضرتك ${ti} ${name} 🎁\nبمناسبة تعاملك المستمر مع ${SHOP}، استحقيت هدية مقدّمة من ${SHOP}.\nتقدر تستلمها من المحل في أي وقت.${db.addr ? '\nالعنوان: ' + db.addr : ''}\nشكراً لثقتك بينا 🌹` : `أهلاً بحضرتك ${ti} ${name} 🎁\nتم تسليم هديتك من ${SHOP} بنجاح.\nشكراً لثقتك بينا، ونتشرف بخدمتك دايماً 🌹`
    };

    /* ---------- واتساب: يفتح المحادثة على طول (كمبيوتر) / مشاركة (موبايل) ---------- */
    function makeImg(s) {
      const p = PQ.catch(() => { }).then(async () => {
        const el = $('#sheet'); el.innerHTML = sheet(s); try { await document.fonts.ready } catch (e) { }
        const sc = Math.max(.4, Math.min(1.6, 14000 / Math.max(1, el.offsetHeight))); const cv = await html2canvas(el, { scale: sc, backgroundColor: '#fff', windowWidth: 794 }); return await new Promise(r => cv.toBlob(r, 'image/png'))
      }); PQ = p; return p
    }
    sendWA = async function (s, btn) {
      const MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform));
      const old = btn ? btn.textContent : '', text = greet(s), url = 'https://wa.me/' + waNum(s.phone) + '?text=' + encodeURIComponent(text);
      if (btn) { btn.disabled = true; btn.textContent = 'جاري التجهيز…' }
      let w = null, clip = false;
      if (!MOB) {
        try { w = window.open('about:blank', '_blank') } catch (e) { }
        try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': makeImg(s) })]); clip = true } catch (e) { }
      }
      try {
        const blob = await makePdf(s), name = `Invoice-${s.no}.pdf`, file = new File([blob], name, { type: 'application/pdf' });
        if (MOB && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text }); return } catch (e) { if (e && e.name === 'AbortError') return }
          waCard(s, file, 'جاهز للإرسال — اضغط «مشاركة الآن» واختار واتساب.', text); return
        }
        if (w) w.location.href = url; else { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove() }
        let fb = document.getElementById('wafb');
        if (!fb) { fb = document.createElement('div'); fb.id = 'wafb'; fb.className = 'ci'; fb.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:150;max-width:92%;width:420px;background:var(--card);color:var(--tx);border:1px solid var(--bd);border-radius:12px;padding:14px;box-shadow:0 6px 24px rgba(0,0,0,.35);line-height:1.9;box-sizing:border-box'; document.body.appendChild(fb) }
        fb.style.display = 'block';
        fb.innerHTML = (clip ? '✅ اتفتح واتساب برسالة الترحيب، وصورة الفاتورة اتنسخت. <b>اضغط Ctrl+V في المحادثة ثم إرسال</b>.' : 'اتفتح واتساب برسالة الترحيب. لإرفاق الفاتورة استخدم زر PDF تحت.') + '<br><button class="btn sec" id="wapdf" style="margin-top:8px">⬇️ حفظ PDF (اختياري)</button> <button class="btn sec" id="wafbx" style="margin-top:8px">إغلاق</button>';
        document.getElementById('wafbx').onclick = () => { fb.style.display = 'none' };
        document.getElementById('wapdf').onclick = () => savePdfFile(blob, name);
      } catch (e) { try { w && w.close() } catch (z) { } toast('حصل خطأ في تجهيز الفاتورة') }
      finally { if (btn) { btn.disabled = false; btn.textContent = old } }
    };

    /* ---------- دمج العميل (نفس الاسم مع/بدون هاتف) ---------- */
    custs = function () {
      const m = {}, nm = {}, nk = x => x.cust.trim().toLowerCase(), ph = x => String(x.phone || '').replace(/\D/g, '');
      db.sales.forEach(x => { if (!x.void && ph(x).length >= 8) nm[nk(x)] = waNum(ph(x)) });
      db.sales.forEach(x => {
        if (x.void) return; const k = ph(x).length >= 8 ? waNum(ph(x)) : (nm[nk(x)] || 'n:' + nk(x));
        const c = m[k] = m[k] || { k, name: x.cust, phone: x.phone || '', n: 0, tot: 0, due: 0, last: '' }; if (!x.ret) c.n++; c.ts = Math.max(c.ts || 0, x.ts || 0); c.tot += x.total; c.due += due(x);
        if (x.date >= c.last) { c.last = x.date; c.name = x.cust; if (x.phone) c.phone = x.phone }
      }); return Object.values(m)
    };

    /* ---------- واتساب: يفتح فوراً بالاسم + "فاتورة بيع من ... رقم ..." ---------- */
    const waText = s => greet(s) + '\n' + (s.ret ? `إيصال ${s.kind} من ${SHOP} رقم ${s.no} (على فاتورة رقم ${s.ref})` : `فاتورة بيع من ${SHOP} رقم ${s.no}`) + ((s.items || []).some(i => i.gift) ? '\nوتم تسليم هديتك 🎁 — شكراً لثقتك بينا 🌹' : '');
    sendWA = async function (s, btn) {
      const MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform));
      const old = btn ? btn.textContent : '', text = waText(s), dg = String(s.phone || '').replace(/\D/g, ''),
        url = (dg.length >= 8 ? 'https://wa.me/' + waNum(s.phone) : 'https://wa.me/') + '?text=' + encodeURIComponent(text);
      if (btn) { btn.disabled = true; btn.textContent = 'جاري الفتح…' }
      let w = null;
      if (!MOB) {
        /* افتح واتساب فوراً (قبل أي انتظار) */
        try { w = window.open(url, '_blank') } catch (e) { }
        if (!w) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove() }
      }
      try {
        const blob = await makePdf(s), name = `Invoice-${s.no}.pdf`, file = new File([blob], name, { type: 'application/pdf' });
        if (MOB && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text }); return } catch (e) { if (e && e.name === 'AbortError') return }
          waCard(s, file, 'جاهز للإرسال — اضغط «مشاركة الآن» واختار واتساب.', text); return
        }
        await savePdfFile(blob, name);
        if (MOB) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove() }
        toast('اتفتح واتساب برسالة العميل — أرفق ملف الـ PDF (📎) من التحميلات');
      } catch (e) { toast('حصل خطأ في تجهيز الـ PDF') }
      finally { if (btn) { btn.disabled = false; btn.textContent = old } }
    };

    /* ===== تعديل بيانات العميل ===== */
    (function () {
      const ph = x => String(x.phone || '').replace(/\D/g, ''), nk = x => x.cust.trim().toLowerCase();
      const keyFn = (skip) => { const nm = {}; db.sales.forEach(x => { if (!x.void && !(skip && skip.has(x)) && ph(x).length >= 8) nm[nk(x)] = waNum(ph(x)) }); return x => ph(x).length >= 8 ? waNum(ph(x)) : (nm[nk(x)] || 'n:' + nk(x)) };
      const custSales = k => { const f = keyFn(); return db.sales.filter(x => f(x) === k) };
      let CE = null;
      $('#t_cus').addEventListener('click', e => {
        const b = e.target.closest('[data-ce]'); if (!b) return;
        const k = b.dataset.ce, c = custs().find(x => x.k === k); if (!c) return;
        const L = custSales(k), last = L[L.length - 1] || {}; CE = { k };
        const bx = $('#ced'); bx.style.display = 'block';
        bx.innerHTML = `<b>✏️ تعديل بيانات العميل</b> <span class="sg" style="display:inline">(${L.length} فاتورة/إيصال هيتحدّثوا)</span><div class="g" style="margin-top:8px"><label>الاسم<input id="ce_n" value="${esc(c.name)}"></label><label>الهاتف<input id="ce_p" type="tel" value="${esc(c.phone)}"></label><label>النوع (للرسالة)<select id="ce_g"><option value="">تلقائي</option><option value="m">ذكر — أستاذ</option><option value="f">أنثى — أستاذة</option></select></label></div><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ok" id="ce_s">💾 حفظ التعديل</button><button class="btn sec" id="ce_x">إلغاء</button></div><div class="sg">التعديل بيتطبق على كل فواتير العميل السابقة وسجل الهدايا بتاعه.</div>`;
        $('#ce_g').value = last.gender || '';
        bx.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#ce_n').focus();
      });
      $('#ced').addEventListener('click', e => {
        if (e.target.id === 'ce_x') { CE = null; $('#ced').style.display = 'none'; return }
        if (e.target.id !== 'ce_s' || !CE) return;
        const name = $('#ce_n').value.trim(), phone = $('#ce_p').value.trim(), dg = phone.replace(/\D/g, ''), g = $('#ce_g').value;
        if (!name) { toast('اكتب اسم العميل'); return }
        if (phone && dg.length < 8) { toast('رقم الهاتف غير صحيح'); return }
        const L = custSales(CE.k), skip = new Set(L);
        let nk2;
        if (dg.length >= 8) nk2 = waNum(phone);
        else { const o = db.sales.find(x => !skip.has(x) && !x.void && ph(x).length >= 8 && nk(x) === name.toLowerCase()); nk2 = o ? waNum(ph(o)) : 'n:' + name.toLowerCase() }
        const merge = nk2 !== CE.k && custs().some(c => c.k === nk2);
        const b = e.target;
        if (merge && b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'العميل ده موجود بنفس البيانات — اضغط تاني للدمج'; return }
        L.forEach(x => { x.cust = name; x.phone = phone; if (g) x.gender = g; else delete x.gender });
        norm();
        const newK = keyFn()(L[0] || { cust: name, phone });
        if (newK !== CE.k) ['gst', 'gcnt', 'grf', 'gifts', 'gnote', 'gtot'].forEach(m => {
          const o = db[m]; if (!o || !(CE.k in o)) return;
          if (newK in o) { if (m === 'gcnt' || m === 'grf') o[newK] = (+o[newK] || 0) + (+o[CE.k] || 0) } else o[newK] = o[CE.k]; delete o[CE.k]
        });
        save(); custList(); CE = null; $('#ced').style.display = 'none'; drawCus();
        try { drawHist() } catch (z) { }
        toast('تم تعديل بيانات العميل في ' + L.length + ' فاتورة');
      });
    })();

    /* ===== تحديثات v3: هدايا / فاتورة على الشاشة / تنبيهات / إدارة المخزن ===== */
    function giftMax() { return +(db.set && db.set.giftMax) || 0 }
    function gvOf(id) { const p = db.products.find(x => x.id == id), m = giftMax(); return p && m > 0 && p.price > 0 && p.price <= m ? p.price : 0 }
    function giftPick() {
      const bx = $('#gbox'); if (!bx) return;
      if (cur) { bx.style.display = 'none'; return } bx.style.display = 'block';
      const GP = window.GP = window.GP || { pid: '', qty: 1 }, mx = giftMax();
      const ok = mx > 0 ? db.products.filter(p => p.price > 0 && p.price <= mx && p.qty > 0) : [];
      if (!ok.some(p => p.id == GP.pid)) GP.pid = '';
      const g = {}; ok.forEach(p => (g[p.sec] = g[p.sec] || []).push(p));
      bx.innerHTML = `<b>🎁 قسم الهدايا</b><div class="ci" style="margin-top:8px">🎁 مبلغ الهدية الحالي: <b>${mx > 0 ? fm(mx) + ' ج' : 'غير محدد'}</b> — موجود في صفحة الإعدادات${document.body.classList.contains('inv-staff') ? ' (المدير هو اللي بيحدده)' : ' <button class="sb" id="gp_set">⚙️ افتح الإعدادات</button>'}</div>` + (mx > 0 ? (ok.length ? `<div class="g" style="margin-top:8px"><label>الهدية<select id="gp_s"><option value="">اختر الهدية…</option>${Object.keys(g).map(k => `<optgroup label="${esc(k)}">${g[k].map(p => `<option value="${p.id}"${p.id == GP.pid ? ' selected' : ''}>${esc(p.name)} — ${fm(p.price)} (متاح ${p.qty})</option>`).join('')}</optgroup>`).join('')}</select></label><label>الكمية<input id="gp_q" type="number" min="1" value="${GP.qty}"></label></div><button class="btn sec" id="gp_a" style="margin-top:8px">🎁 إضافة كهدية</button>` : '<div class="sg">مفيش أصناف متاحة في المخزن بسعر ≤ المبلغ ده.</div>') : '<div class="sg">مبلغ الهدية لسه ماتحددش — بيتحدد من صفحة الإعدادات علشان تظهر الأصناف المناسبة. الهدية بتتخصم من المخزن ومش بتتحاسب على العميل، وبيظهر في الفاتورة كلمة "هدية". ينفع تعمل فاتورة هدية لوحدها.</div>')
    }
    $('#gbox').addEventListener('change', e => { if (e.target.id === 'gp_s') window.GP.pid = e.target.value; if (e.target.id === 'gp_m') { db.set.giftMax = Math.max(0, +e.target.value || 0); save(); rows.forEach(r => { if (r.gift && !gvOf(r.pid)) r.gift = false }); drawRows() } });
    $('#gbox').addEventListener('input', e => { if (e.target.id === 'gp_q') window.GP.qty = +e.target.value || 1 });
    $('#gbox').addEventListener('click', e => {
      if (e.target.id !== 'gp_a') return;
      const GP = window.GP, p = db.products.find(x => x.id == GP.pid); if (!p) { toast('اختار الهدية الأول'); return }
      const q = Math.max(1, Math.floor(+GP.qty || 1)), t = totals();
      if (q > p.qty) { toast('المتاح ' + p.qty + ' فقط'); return }
      const n = { pid: p.id, sec: p.sec, qty: q, price: p.price, gift: true }, e0 = rows.find(r => !r.pid); if (e0) Object.assign(e0, n); else rows.push(n); drawRows()
    });
    function fnewUpd() { const b = $('#fnew'); if (b) b.style.display = (cur && $('#inv').classList.contains('on')) ? 'block' : 'none' }
    $('#fnew').onclick = () => $('#newinv').click();
    function showPrev(s) {
      const b = $('#ipv'); if (!b) return; if (!s) { b.innerHTML = ''; return }
      b.innerHTML = '<div class="card"><h2>🧾 الفاتورة رقم ' + s.no + ' — تم الحفظ ✅</h2><div id="ipw" style="position:relative;overflow:hidden;border:1px solid var(--bd);border-radius:8px"><div id="ipi" style="width:794px;position:absolute;right:0;top:0;transform-origin:top right">' + sheet(s) + '</div></div></div>';
      fitPrev();[300, 1200].forEach(t => setTimeout(fitPrev, t)); b.querySelectorAll('img').forEach(im => im.onload = fitPrev);
      setTimeout(() => b.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }
    function fitPrev() { const w = $('#ipw'), i = $('#ipi'); if (!w || !i) return; const k = Math.min(1, w.clientWidth / 794); i.style.transform = 'scale(' + k + ')'; w.style.height = (i.offsetHeight * k) + 'px' }
    window.addEventListener('resize', fitPrev);
    /* إدارة الأقسام + السجل */
    $('#m_ren').onclick = () => {
      const o = $('#m_sec').value, n = $('#m_new').value.trim(); if (!o) { toast('اختار القسم'); return } if (!n || n === o) { toast('اكتب الاسم الجديد'); return }
      const A = db.products.filter(p => p.sec === o); if (db.products.some(p => p.sec === n && A.some(a => a.name === p.name))) { toast('فيه أصناف بنفس الاسم في القسم "' + n + '"'); return }
      A.forEach(p => p.sec = n); rows.forEach(r => { if (r.sec === o) r.sec = n }); save(); $('#m_new').value = ''; drawStock(); toast('تم تعديل اسم القسم (' + A.length + ' صنف)')
    };
    $('#m_del').onclick = e => {
      const o = $('#m_sec').value; if (!o) { toast('اختار القسم'); return } const b = e.target, n = db.products.filter(p => p.sec === o).length;
      if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'اضغط تاني: هيتحذف "' + o + '" بكل أصنافه (' + n + ')'; setTimeout(() => { b.dataset.arm = ''; b.textContent = '🗑 حذف القسم بكل أصنافه' }, 5000); return }
      b.dataset.arm = ''; b.textContent = '🗑 حذف القسم بكل أصنافه'; db.products = db.products.filter(p => p.sec !== o); rows.forEach(r => { if (r.sec === o) { r.sec = ''; r.pid = ''; r.gift = false } }); save(); drawStock(); toast('تم حذف القسم و' + n + ' صنف')
    };
    $('#t_log').addEventListener('click', e => {
      const b = e.target.closest('[data-lg]'); if (!b) return;
      if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'تأكيد؟'; return }
      db.log.splice(+b.dataset.lg, 1); save(); drawLog(); toast('تم حذف الحركة من السجل (الكميات ماتغيرتش)')
    });
    $('#lg_clr').onclick = e => {
      const b = e.target; if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'اضغط تاني للتأكيد — هيتمسح السجل كله'; setTimeout(() => { b.dataset.arm = ''; b.textContent = '🗑 مسح سجل الحركة كله' }, 5000); return }
      b.dataset.arm = ''; b.textContent = '🗑 مسح سجل الحركة كله'; db.log = []; save(); drawLog(); toast('تم مسح السجل')
    };
    /* التنبيهات: عجز / خسارة / أخطاء */
    function problems() {
      const A = [], P = db.products, S = db.sales.filter(s => !s.void), td = ymd(new Date()), mon = td.slice(0, 7);
      const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d) }, d30 = ago(30), d60 = ago(60);
      const add = (lv, t, go) => A.push({ lv, t, go }), ids = l => 'p:' + l.map(p => p.id).join(',');
      const nm = (l, n = 4) => l.slice(0, n).map(p => '<a class="gl" data-go="p:' + p.id + '">' + esc(p.name) + '</a>').join('، ') + (l.length > n ? ' …' : '');
      const sl = (l, f, n = 5) => l.slice(0, n).map(x => '<a class="gl" data-go="s:' + x.no + '">#' + x.no + (f ? ' (' + f(x) + ')' : '') + '</a>').join('، ') + (l.length > n ? ' …' : '');
      const neg = P.filter(p => p.qty < 0); if (neg.length) add('r', '🔻 عجز: ' + neg.length + ' صنف كميته بالسالب — ' + nm(neg), ids(neg));
      const sold = new Set(); S.filter(x => !x.ret && x.date >= d60).forEach(x => x.items.forEach(i => sold.add(i.pid)));
      const out = P.filter(p => p.qty === 0 && sold.has(p.id)); if (out.length) add('r', '📉 نفد من المخزن (وكان بيتباع): ' + nm(out), ids(out));
      const low = P.filter(p => p.qty > 0 && p.qty <= 5); if (low.length) add('y', '⚠️ قارب على النفاد (≤5): ' + nm(low), ids(low));
      const bel = P.filter(p => p.cost > 0 && p.price > 0 && p.price < p.cost); if (bel.length) add('r', '💸 سعر البيع أقل من التكلفة: ' + nm(bel), ids(bel));
      const np = P.filter(p => p.qty > 0 && !(p.price > 0)); if (np.length) add('y', '❓ في المخزن وملوش سعر بيع: ' + nm(np), ids(np));
      const nc = P.filter(p => p.qty > 0 && !(p.cost > 0)); if (nc.length) add('y', '❓ ملوش سعر تكلفة (المكسب هيطلع غلط): ' + nm(nc), ids(nc));
      const ls = S.filter(x => !x.ret && x.sub > 0 && x.profit < 0 && x.date >= d30); if (ls.length) add('r', '📉 فواتير بخسارة آخر 30 يوم: ' + sl(ls, x => fm(x.profit)), 's:' + ls[0].no);
      let sh = 0, shv = 0, shn = 0; (db.log || []).forEach(x => { if (x.w === 'تعديل يدوي' && x.q < 0 && ymd(new Date(x.t)) >= d30) { sh -= x.q; const p = P.find(y => y.name === x.n); shv += -x.q * (p ? p.cost : 0); shn++ } });
      if (sh) add('r', '🔻 عجز: اتنقص يدوي من المخزن ' + sh + ' قطعة (' + shn + ' مرة) قيمتها بالتكلفة ' + fm(shv) + ' ج.م آخر 30 يوم — اضغط لسجل الحركة', 'log');
      const pr = S.filter(x => x.date.slice(0, 7) === mon).reduce((a, x) => a + x.profit, 0), ex = monthExp(mon); if (pr - ex < 0 && (pr || ex)) add('r', '📉 الشهر ده خسارة صافية ' + fm(pr - ex) + ' ج.م (مكسب ' + fm(pr) + ' − مصاريف ' + fm(ex) + ')', 'rep');
      const od = S.filter(x => !x.ret && due(x) > 0 && x.date < d30); if (od.length) add('y', '💰 ' + od.length + ' فاتورة متبقي عليها فلوس من أكتر من 30 يوم — إجمالي ' + fm(od.reduce((a, x) => a + due(x), 0)) + ' ج.م', 'debt');
      const bad = S.filter(x => !x.ret && (Math.abs(x.items.reduce((a, i) => a + i.qty * i.price, 0) - x.sub) > 1 || Math.abs(Math.max(0, x.sub - x.disc) * (1 + (+x.taxp || 0) / 100) - x.total) > 1 || x.paid > x.total + 1));
      if (bad.length) add('r', '❌ أرقام غلط في الفواتير (الإجمالي مش مطابق للأصناف/الخصم/المدفوع): ' + sl(bad, null, 6), 's:' + bad[0].no);
      const seen = {}, dup = []; db.sales.forEach(x => { if (seen[x.no]) dup.push(x); seen[x.no] = 1 }); if (dup.length) add('r', '❌ أرقام فواتير مكررة: ' + sl(dup, null, 6), 's:' + dup[0].no);
      const dn = {}, dd = []; P.forEach(p => { const k = p.sec + '|' + p.name; if (dn[k]) dd.push(p); dn[k] = 1 }); if (dd.length) add('y', '⚠️ أصناف مكررة في المخزن: ' + nm(dd), ids(dd));
      (db.gtodo || []).forEach(n => { const x = db.sales.find(y => y.no === n); if (x) add('r', '📲 لازم تبعت للعميل <b>' + esc(x.cust) + '</b> إنه استلم الهدية والفاتورة #' + n + ' — اضغط وابعت بزر 📲 إرسال', 'n:' + n) });
      return A
    }
    function goTo(g) {
      const t = g[0] === 'p' ? 'stock' : g === 'log' ? 'stock' : (g[0] === 's' || g[0] === 'n') ? 'hist' : g === 'rep' ? 'rep' : 'cus', b = document.querySelector('nav button[data-t="' + t + '"]');
      window.ALRO = false;
      b.click(); alrChk();
      if (g[0] === 'p') {
        $('#qs').value = ''; $('#q').value = ''; drawStock();
        const tr = g.slice(2).split(',').map(i => { const el = document.querySelector('#st [data-id="' + i + '"]'); return el && el.closest('tr') }).filter(Boolean);
        tr.forEach(x => x.classList.add('hl')); if (tr[0]) tr[0].scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      else if (g[0] === 's' || g[0] === 'n') { const x = db.sales.find(y => y.no == g.slice(2)); if (x) viewSale(x) }
      else if (g === 'log') { $('#lg_p').value = 'd30'; $('#lg_f').value = ''; $('#lg_t').value = ''; $('#lg_q').value = 'تعديل يدوي'; drawLog(); $('#t_log').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' }) }
      else if (g === 'debt') { $('#cf').value = 'due'; drawCus() }
      else window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    function alrChk() {
      const b = $('#alr'); if (!b) return; let A = []; try { A = problems() } catch (e) { }
      const K = db.ack = db.ack || {};
      A.forEach(a => { const pl = a.t.replace(/<[^>]*>/g, ''); a.k = pl.replace(/[\d.,]+/g, '#').slice(0, 14); a.sg = pl });
      A = A.filter(a => K[a.k] !== a.sg); window.ALA = A;
      if (!A.length) { b.innerHTML = ''; bkChk(); return }
      const r = A.filter(x => x.lv === 'r').length, o = !!window.ALRO;
      b.innerHTML = '<button class="btn" id="alrb" style="width:100%;margin-top:6px;background:' + (r ? 'var(--bad)' : '#b7791f') + '">⚠️ ' + A.length + ' تنبيه' + (r ? ' (' + r + ' مهم)' : '') + ' — ' + (o ? 'إخفاء' : 'اضغط للتفاصيل') + '</button>' + (o ? '<div id="alrl">' + A.map((x, i) => '<div class="al ' + x.lv + '" data-go="' + x.go + '">' + x.t + ' <button class="sb" data-ack="' + i + '">✓ تم الحل</button></div>').join('') + '</div>' : ''); bkChk()
    }
    function giftDone(c) {
      if (!c.items.some(i => i.gift)) return;
      const dg = String(c.phone || '').replace(/\D/g, ''), u = custs().find(x => dg.length >= 8 ? x.k === waNum(dg) : (x.name === c.cust || x.k === 'n:' + c.cust.trim().toLowerCase()));
      if (u && window.__gk === 'earned') { norm(); db.gst[u.k] = { s: 'g', d: u.n }; db.gcnt[u.k] = (+db.gcnt[u.k] || 0) + 1; db.gifts[u.k] = u.n }
      (db.gtodo = db.gtodo || []).push(c.no)
    }
    { const _sw = sendWA; sendWA = function (s, b) { if ((db.gtodo || []).includes(s.no)) { db.gtodo = db.gtodo.filter(n => n !== s.no); save() } return _sw(s, b) } }
    $('#vw').addEventListener('click', e => { const w = e.target.closest('[data-wa]'); if (w) { const x = db.sales.find(y => y.no == w.dataset.wa); if (x) sendWA(x, w) } const pr = e.target.closest('[data-pr]'); if (pr) { const x = db.sales.find(y => y.no == pr.dataset.pr); if (x) printInv(x, pr) } });
    document.addEventListener('click', e => { if (e.target.id === 'alrb') { window.ALRO = !window.ALRO; alrChk(); return } const ak = e.target.closest('[data-ack]'); if (ak) { e.stopPropagation(); const a = (window.ALA || [])[+ak.dataset.ack]; if (a) { db.ack[a.k] = a.sg; save() } return } const g = e.target.closest('#alrl [data-go]'); if (g) { e.preventDefault(); goTo(g.dataset.go) } });
    { const _sv2 = save; save = function () { _sv2(); try { alrChk() } catch (e) { } } }

    /* ===== v4: تسليم الهدية بفاتورة / سبب الاستبدال / أدمن فقط ===== */
    $('#t_cus').addEventListener('click', e => {
      const b = e.target.closest('[data-ga="done"]'); if (!b) return; e.stopPropagation(); e.preventDefault();
      const c = custs().find(x => x.k === b.dataset.k);
      document.querySelector('nav button[data-t="inv"]').click(); newInvoice();
      if (c) { $('#cust').value = c.name; $('#phone').value = c.phone || ''; custInfo() }
      toast('تسليم الهدية لازم يتسجل بفاتورة فيها الهدية — اختار الهدية من قسم الهدايا واحفظ الفاتورة'); window.scrollTo({ top: 0, behavior: 'smooth' })
    }, true);
    function gFree() { if (!RS || RS.mode !== 'exch') return false; const l = RS.L.filter(x => (RS.rq[x.pid] || 0) > 0); return l.length > 0 && l.every(x => x.gq >= x.q) }
    function rLock() {
      if (!RS || !$('#rnote')) return; const ok = (RS.note || '').trim().length >= 3;
      $('#rbox').querySelectorAll('[data-rq],[data-ei],[data-bk],#radd,#rgo').forEach(el => { if (el.dataset.lk === undefined) el.dataset.lk = el.disabled ? '1' : '0'; el.disabled = el.dataset.lk === '1' || !ok })
    }
    { const _db = drawRbox; drawRbox = function () { _db(); rLock() } }
    $('#rbox').addEventListener('input', e => { if (e.target.id === 'rnote') rLock() });
