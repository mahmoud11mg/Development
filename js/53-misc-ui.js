(() => {
  const q = i => document.getElementById(i), ls = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tb = q('topbar'), dock = q('dock'); if (!tb) return;
  /* ================= الشريط العلوي: الحساب + ساعات العمل + الجرس ================= */
  const bar = document.createElement('div'); bar.id = 'appbar';
  bar.innerHTML = '<button id="ab_me" type="button" aria-label="الحساب"><span class="ab_av">؟</span><span class="ab_tx"><b class="ab_nm"></b><small class="ab_rl"></small></span><span class="ab_cv">▾</span></button><button id="ab_hr" type="button" title="ساعات العمل"></button><div class="ab_sp"></div><button id="ab_bell" type="button" aria-label="الإشعارات" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg><span id="ab_bd" class="ab_bd" hidden>0</span></button>';
  tb.prepend(bar);
  const pn = document.createElement('div'); pn.id = 'ncp'; pn.hidden = true;
  pn.innerHTML = '<div class="nc_h"><b>🔔 الإشعارات</b><span id="nc_n"></span><button id="nc_x" type="button" aria-label="إغلاق">✕</button></div><div class="nc_b"><div id="nc_live"></div><div id="nc_empty">مفيش تنبيهات دلوقتي ✨</div><div class="nc_t">آخر الرسائل</div><div id="nc_hist"></div></div><div class="nc_f"><button id="nc_clr" type="button">مسح السجل</button></div>';
  document.body.appendChild(pn);
  if (dock) { q('nc_live').appendChild(dock); ['bk', 'alr'].forEach(i => { const e = q(i); if (e) dock.appendChild(e) }) }
  let unread = 0, H = [], autoOpened = false;
  const shown = e => { if (!e) return false; for (let x = e; x && x !== q('nc_live'); x = x.parentElement) if (getComputedStyle(x).display === 'none') return false; return e.textContent.trim() !== '' };
  const live = () => { let n = 0, crit = false; const al = q('alrb'); if (shown(al)) { const m = al.textContent.match(/(\d+)/); n += m ? +m[1] : 1 } if (shown(q('bk'))) n++;
    const cn = q('cloudnotes'); if (shown(cn)) n += Math.max(1, cn.children.length);
    ['sesswarn', 'cloudwarn', 'custwarn', 'bkpop', 'snal', 'rtpop', 'wafb'].forEach(i => { if (shown(q(i))) { n++; if (i === 'sesswarn' || i === 'custwarn' || i === 'cloudwarn') crit = true } }); return { n, crit } };
  const upd = () => { const { n, crit } = live(), t = n + unread, b = q('ab_bd'); b.hidden = !t; b.textContent = t > 99 ? '99+' : t; q('ab_bell').classList.toggle('crit', crit); q('nc_n').textContent = n ? n + ' تنبيه نشط' : '';
    q('nc_empty').style.display = (n || H.length) ? 'none' : ''; if (crit && !autoOpened && shown(q('sesswarn'))) { autoOpened = true; open() } if (!crit) autoOpened = false };
  const hist = () => { q('nc_hist').innerHTML = H.slice(0, 30).map(h => '<div><span>' + esc(h.t) + '</span><small>' + new Date(h.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + '</small></div>').join('') };
  const open = () => { pn.style.top = Math.max(8, bar.getBoundingClientRect().bottom + 6) + 'px'; pn.hidden = false; unread = 0; q('ab_bell').setAttribute('aria-expanded', 'true'); upd(); hist() }, close = () => { pn.hidden = true; q('ab_bell').setAttribute('aria-expanded', 'false') };
  q('ab_bell').onclick = e => { e.stopPropagation(); pn.hidden ? open() : close() }; q('nc_x').onclick = close; q('nc_clr').onclick = () => { H = []; unread = 0; hist(); upd() };
  /* الإغلاق بالضغط برّه فقط — بنقيس المسار وقت الضغط (قبل ما أي إشعار يتعاد رسمه) */
  document.addEventListener('click', e => { if (pn.hidden) return; const p = e.composedPath ? e.composedPath() : []; if (p.includes(pn) || p.includes(q('ab_bell'))) return; close() }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); const m = q('cloudmd'); if (m && m.style.display !== 'none') q('cm_x').click() } });
  const ts = q('toast'); let lastT = ''; if (ts) new MutationObserver(() => { const t = ts.textContent.trim(); if (!t || t === lastT) return; lastT = t; setTimeout(() => { lastT = '' }, 1500); H.unshift({ t, at: Date.now() }); H = H.slice(0, 50); if (pn.hidden && !/^(✓|✅|تم)/.test(t)) unread++; if (!pn.hidden) hist(); upd() }).observe(ts, { childList: true, characterData: true, subtree: true });
  if (dock) new MutationObserver(upd).observe(dock, { childList: true, subtree: true, attributes: true, characterData: true });
  setInterval(upd, 1500); upd();
  /* ---- شريحة الحساب ---- */
  const st = q('cloudst'), me = q('ab_me');
  const sync = () => { const raw = (st ? st.textContent : '').replace(/^👤\s*/, '').trim(); if (!raw || raw === '…') { me.classList.remove('on'); return } const p = raw.split(' · '), nm = p[0] || ''; me.querySelector('.ab_nm').textContent = nm; me.querySelector('.ab_rl').textContent = p[1] || ''; me.querySelector('.ab_av').textContent = (nm.trim()[0] || '؟'); me.classList.add('on') };
  if (st) { new MutationObserver(sync).observe(st, { childList: true, characterData: true, subtree: true }); sync() } me.onclick = () => { if (st) st.click() };
  /* ---- ساعات العمل بجنب الجرس ---- */
  const myh = q('myh'), hr = q('ab_hr'); let HW = null;
  const cmp = s => s.replace(/\s*و(?=\d)/g, ' ').replace(/\s*ساعة/g, 'س').replace(/\s*دقيقة/g, 'د').trim();
  const mins = s => { const h = s.match(/(\d+)\s*ساعة/), m = s.match(/(\d+)\s*دقيقة/); return (h ? +h[1] : 0) * 60 + (m ? +m[1] : 0) };
  const syncH = () => { const on = myh && myh.style.display !== 'none' && myh.firstChild && /اشتغلت/.test(myh.firstChild.textContent); if (!on) { hr.classList.remove('on'); HW = null; return } const t = myh.firstChild.textContent, mt = t.match(/اشتغلت\s*(.*?)\s*—\s*باقي\s*(.*)$/); if (!mt) return;
    HW = { w: mt[1], r: mt[2], wm: mins(mt[1]), rm: mins(mt[2]) }; hr.textContent = '⏱ ' + cmp(mt[1]) + ' · باقي ' + cmp(mt[2]); hr.classList.add('on'); hr.classList.toggle('low', HW.rm <= 30); if (q('cm_hw')) fillHW() };
  setInterval(syncH, 2000); syncH(); hr.onclick = () => { if (st) { st.click(); setTimeout(() => tab('me'), 30) } };
  /* ================= نافذة الحساب ================= */
  const md = q('cloudmd'); let tab = () => { }, fillHW = () => { };
  if (md && md.firstElementChild) { const box = md.firstElementChild, who = q('cm_who'), adm = q('cm_adm');
    const hd = document.createElement('div'); hd.className = 'cm_hd'; hd.innerHTML = '<div class="cm_av">؟</div><div class="cm_inf"><b class="cm_n"></b><small class="cm_e"></small><span class="cm_r"></span></div>';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'cm_xx'; x.setAttribute('aria-label', 'إغلاق'); x.textContent = '✕'; x.onclick = () => q('cm_x').click();
    const tabs = document.createElement('div'); tabs.className = 'cm_tabs'; tabs.innerHTML = '<button type="button" data-p="me" class="on">👤 حسابي</button><button type="button" data-p="st">👥 الموظفين والأدمن</button>';
    const bd = document.createElement('div'); bd.className = 'cm_bd'; const pm = document.createElement('div'), ps = document.createElement('div'); ps.style.display = 'none';
    pm.innerHTML = '<div class="cm_sec"><h4>معلومات الجلسة</h4><div class="cm_row"><span>الدور</span><b id="cm_i_r"></b></div><div class="cm_row"><span>وقت الدخول</span><b id="cm_i_t"></b></div><div class="cm_row"><span>الاتصال</span><b id="cm_i_n"></b></div></div>' +
      '<div class="cm_sec" id="cm_hw" style="display:none"><h4>⏱ ساعات العمل</h4><div id="cm_hwt" class="cm_row"></div><div class="cm_pg"><i id="cm_hwp"></i></div>' +
      '<h4 style="margin-top:12px">☕ طلب راحة</h4><div class="cm_ch" id="cm_rc">' + [5, 10, 15, 30, 60].map(m => '<button type="button" data-m="' + m + '"' + (m === 10 ? ' class="on"' : '') + '>' + m + ' د</button>').join('') + '</div><div class="cm_hint">أكتر من 10 دقايق بتقفل الجلسة لحد ما ترجع. الطلب بيتبعت للمدير للموافقة.</div><button type="button" class="cm_btn p" id="cm_rs">إرسال طلب الراحة</button>' +
      '<h4 style="margin-top:14px">🚪 استقالة</h4><textarea id="cm_qr" rows="2" placeholder="سبب الاستقالة (إجباري)"></textarea><button type="button" class="cm_btn d" id="cm_qs" style="margin-top:6px">إرسال طلب الاستقالة</button></div>';
    ps.appendChild(adm);
    const ft = document.createElement('div'); ft.className = 'cm_ft'; ft.append(q('cm_msg'), q('cm_x'));
    pm.appendChild(q('cm_so')); bd.append(pm, ps); box.append(x, hd, tabs, bd, ft);
    [...box.children].forEach(c => { if (c.tagName === 'H3') c.style.display = 'none' }); if (who) { who.style.display = 'none'; box.appendChild(who) }
    /* نموذج إضافة حساب جوه قسم قابل للطي */
    const det = document.createElement('details'); det.className = 'cm_add'; det.innerHTML = '<summary>➕ إضافة حساب جديد</summary><div class="cm_fg"></div>'; const fg = det.querySelector('.cm_fg');
    ['cm_sn', 'cm_sr', 'cm_se', 'cm_sp'].forEach(i => q(i) && fg.appendChild(q(i))); adm.querySelectorAll(':scope>label').forEach(l => fg.appendChild(l)); if (q('cm_sa')) fg.appendChild(q('cm_sa')); adm.appendChild(det);
    tab = p => { tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.p === p)); pm.style.display = p === 'me' ? '' : 'none'; ps.style.display = p === 'st' ? '' : 'none'; bd.scrollTop = 0 };
    tabs.onclick = e => { const b = e.target.closest('button[data-p]'); if (b) tab(b.dataset.p) };
    const fill = () => { const p = (who.textContent || '').split(' — '), r = (p[2] || '').trim(); hd.querySelector('.cm_n').textContent = p[0] || ''; hd.querySelector('.cm_e').textContent = p[1] || ''; const rb = hd.querySelector('.cm_r'); rb.textContent = r; rb.className = 'cm_r' + (r === 'المدير' ? ' m' : r === 'موظف' ? ' s' : ''); hd.querySelector('.cm_av').textContent = ((p[0] || '').trim()[0] || '؟');
      q('cm_i_r').textContent = r; const at = +ls('inv_login_at'); q('cm_i_t').textContent = at ? new Date(at).toLocaleString('ar-EG', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : '—'; q('cm_i_n').textContent = navigator.onLine ? '🟢 متصل' : '🔴 أوفلاين' };
    new MutationObserver(fill).observe(who, { childList: true, characterData: true, subtree: true });
    fillHW = () => { const s = q('cm_hw'); s.style.display = HW ? '' : 'none'; if (!HW) return; q('cm_hwt').innerHTML = '<span>اشتغلت</span><b>' + esc(HW.w) + '</b>'; const tot = HW.wm + HW.rm; q('cm_hwp').style.width = (tot ? Math.min(100, HW.wm / tot * 100) : 0) + '%'; s.querySelector('.cm_hint').textContent = 'باقي ' + HW.r + ' على نهاية الدوام. أكتر من 10 دقايق راحة بتقفل الجلسة، والطلب بيتبعت للمدير للموافقة.' };
    new MutationObserver(() => { if (md.style.display !== 'none') { fill(); syncH(); fillHW(); tabs.querySelector('[data-p=st]').style.display = adm.style.display === 'none' ? 'none' : ''; tab('me') } }).observe(md, { attributes: true, attributeFilter: ['style'] });
    /* الراحة/الاستقالة: بننادي نفس زراير النظام الأصلية (بدون prompt للمستخدم) */
    const run = (btn, v) => { const o = window.prompt; window.prompt = () => { window.prompt = o; return v }; try { btn.click() } finally { window.prompt = o } };
    let RM = 10; q('cm_rc').onclick = e => { const b = e.target.closest('button[data-m]'); if (!b) return; RM = +b.dataset.m; q('cm_rc').querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)) };
    q('cm_rs').onclick = () => { const b = myh && myh.querySelector('button'); if (!b) return; q('cm_x').click(); run(b, String(RM)) };
    q('cm_qs').onclick = () => { const w = q('cm_qr').value.trim(); if (!w) { q('cm_msg').textContent = 'اكتب سبب الاستقالة'; return } if (!confirm('تأكيد إرسال طلب الاستقالة؟')) return; const b = myh && myh.lastChild; if (!b || !b.onclick) return; q('cm_x').click(); run(b, w); q('cm_qr').value = '' };
    md.addEventListener('click', e => { if (e.target === md) q('cm_x').click() }); q('cm_x').classList.add('sec'); fill() }
  /* ================= فلاتر البراند/المقاس المنطقية في الفاتورة والمرتجع/الاستبدال ================= */
  try {
    const bo = p => p.brand || String(p.name || '').split(/\s*-\s*|\s+/)[0] || '';
    const enh = (root, pidSel, getRow, redraw, mkBrand) => root.querySelectorAll(pidSel).forEach(el => {
      const i = el.dataset.i != null ? el.dataset.i : el.dataset.ei, r = getRow(i), tr = el.closest('tr'), sc = tr && tr.querySelector('select[data-f=sec],select[data-ef=sec]'); if (!r || !sc) return; const td = sc.parentNode;
      let br = td.querySelector('.rbr'), sz = td.querySelector('.rsz'); const P = db.products.filter(p => p.sec === r.sec);
      if (mkBrand && r.sec) { const B = [...new Set(P.map(bo).filter(Boolean))].sort(), cur = B.includes(r.br) ? r.br : ''; r.br = cur; if (cur) [...el.options].forEach(o => { const p = db.products.find(x => x.id == o.value); if (p && bo(p) !== cur && o.value != r.pid) o.remove() });
        if (!br) { br = document.createElement('select'); br.className = 'rbr'; br.onchange = () => { r.br = br.value; r.sz = ''; r.pid = ''; if ('price' in r) r.price = 0; redraw() }; sc.after(br) } br.innerHTML = '<option value="">كل البراندات</option>' + B.map(x => '<option>' + esc(x) + '</option>').join(''); br.value = cur }
      if (!r.sec || !isSz(r.sec)) { if (sz) sz.remove(); sz = null; r.sz = '' }
      else { const Z = [...new Set(P.filter(p => !r.br || bo(p) === r.br).map(szOf).filter(v => v > 0))].sort((a, b) => a - b), cur = Z.map(String).includes(String(r.sz)) ? String(r.sz) : ''; r.sz = cur;
        if (cur) [...el.options].forEach(o => { const p = db.products.find(x => x.id == o.value); if (p && String(szOf(p)) !== cur && o.value != r.pid) o.remove() });
        if (!sz) { sz = document.createElement('select'); sz.className = 'rsz'; sz.onchange = () => { r.sz = sz.value; r.pid = ''; if ('price' in r) r.price = 0; redraw() }; (br || sc).after(sz) }
        sz.innerHTML = '<option value="">كل المقاسات</option>' + Z.map(v => '<option value="' + v + '">' + v + ' بوصة</option>').join(''); sz.value = cur }
      const cs = [sc, br, sz].filter(Boolean); cs.forEach(c => { c.style.display = 'inline-block'; c.style.width = cs.length > 1 ? 'calc(' + (100 / cs.length) + '% - 4px)' : '' }) });
    const watch = (root, fn) => { if (!root) return; const ob = new MutationObserver(() => { ob.disconnect(); try { fn() } catch (e) { console.error(e) } ob.observe(root, { childList: true, subtree: true }) }); ob.observe(root, { childList: true, subtree: true }); try { fn() } catch (e) { } };
    watch(q('rows'), () => enh(q('rows'), 'select[data-f=pid]', i => rows[i], () => drawRows(), false));
    watch(q('rbox'), () => { if (typeof RS !== 'undefined' && RS && RS.ex) enh(q('rbox'), 'select[data-ef=pid]', i => RS.ex[i], () => drawRbox(), true) });
    const rb = document.querySelector('#rbox'); const pb = rb && rb.previousElementSibling; if (pb && pb.classList.contains('flt-bar')) pb.style.display = 'none';
    /* فلتر المخزن: المقاس يظهر بس لو القسم فيه أصناف بمقاس، ومحدود بمقاسات القسم */
    const stockBar = () => { const bar = document.querySelector('#stock .flt-bar'); if (!bar) return; const z = bar.querySelector('.flt-z'), lab = z.parentNode, sec = (q('qs') || {}).value || ''; const ps = db.products.filter(p => !sec || sec === '__low__' || p.sec === sec), Z = [...new Set(ps.map(szOf).filter(v => v > 0))].sort((a, b) => a - b);
      lab.style.display = Z.length ? '' : 'none'; const curL = [...z.options].slice(1).map(o => o.value).join(','), want = Z.join(',');
      if (!Z.length) { if (z.value) { z.value = ''; z.dispatchEvent(new Event('change', { bubbles: true })) } return }
      if (curL !== want) { const cur = z.value; z.innerHTML = '<option value="">كل المقاسات</option>' + Z.map(v => '<option>' + v + '</option>').join(''); z.value = Z.map(String).includes(cur) ? cur : ''; if (z.value !== cur) z.dispatchEvent(new Event('change', { bubbles: true })) } };
    setInterval(stockBar, 700);
    /* منع تسريب فلتر المقاس من المخزن لباقي الصفحات */
    document.querySelector('nav').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b || b.dataset.t === 'stock') return; const z = document.querySelector('#stock .flt-z'); if (z && z.value) { z.value = ''; z.dispatchEvent(new Event('change', { bubbles: true })) } }, true);
  } catch (e) { console.error('flt', e) }
  /* ================= بحث/فحص Serial: مطابقة جزئية من أي مكان ================= */
  try {
    const nz = s => String(s == null ? '' : s).toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\s\-_.\/\\]+/g, '');
    window.SNQ = (qs, r) => { const terms = String(qs || '').split(/\s+/).filter(Boolean).map(nz), hay = nz([r.sn, r.name, r.st, r.buy, r.sale, r.ret].join(' ')); return terms.every(t => hay.includes(t)) };
    const snAll = () => { const M = new Map(), g = s => { const k = String(s).toLowerCase(); if (!M.has(k)) M.set(k, { sn: s, name: '', st: '', buy: '', sale: '', ret: '' }); return M.get(k) };
      (db.pur || []).forEach(u => u.items.forEach(i => (i.sers || []).forEach(s => { const r = g(s); r.name = i.name; r.buy = 'شراء #' + u.no + ' — ' + (u.supName || '') + ' — ' + u.date })));
      db.sales.forEach(x => (x.sns || []).forEach(z => { if (x.ret && z.ret) return; const r = g(z.sn); r.name = r.name || z.name || ''; r.sale = 'فاتورة #' + x.no + ' — ' + x.cust + ' — ' + x.date + (x.void ? ' (ملغاة)' : ''); if (z.ret) r.ret = (z.dmg ? 'مرتجع تالف' : 'مرتجع للمخزن') + ' #' + z.ret }));
      const inS = new Set(), dead = new Set();
      db.products.forEach(p => { (p.serials || []).forEach(s => { g(s).name = p.name; inS.add(String(s).toLowerCase()) }); (p.sold || []).forEach(z => { const r = g(z.sn); r.name = r.name || p.name; r.sale = r.sale || 'فاتورة #' + z.inv + ' — ' + (z.cust || '') + ' — ' + z.date }); (p.dead || []).forEach(z => { const r = g(z.sn); r.name = r.name || p.name; dead.add(String(z.sn).toLowerCase()) }) });
      const SO = window.snSoldSet ? window.snSoldSet() : new Set(); M.forEach((r, k) => { r.st = dead.has(k) ? 'تالف' : SO.has(k) ? 'اتباع' : inS.has(k) ? 'في المخزن' : r.sale ? 'اتباع' : 'غير معروف' }); return [...M.values()] };
    const card = q('sn_chk'); if (card) { const a = q('sn_go'), b = q('sn_q'), a2 = a.cloneNode(true), b2 = b.cloneNode(true); a.replaceWith(a2); b.replaceWith(b2); b2.placeholder = 'اكتب أي جزء من الـ Serial أو اسم الصنف أو العميل';
      const badge = r => r.st === 'اتباع' ? '✅ اتباع من عندنا' : r.st === 'في المخزن' ? '📦 في مخزنك' + (r.ret ? ' (رجع بمرتجع)' : ' (لسه ما اتباعش)') : r.st === 'تالف' ? '🛠️ تالف' : '❔ غير معروف';
      const go = () => { const v = b2.value.trim(), o = q('sn_out'); if (!v) { o.textContent = 'اكتب أي جزء من الـ Serial (من أي مكان فيه)'; return } const R = snAll().filter(r => SNQ(v, r));
        o.innerHTML = !R.length ? '❌ <b>مش مسجّل عندنا</b> — غالبًا الجهاز ده مش من عندنا.' : '<div class="cm_hint">لقيت ' + R.length + ' نتيجة' + (R.length > 12 ? ' (أول 12 — اكتب أكتر للتحديد)' : '') + '</div>' + R.slice(0, 12).map(r => '<div class="snr_i"><b>' + esc(r.sn) + '</b> — ' + esc(r.name) + '<br>' + badge(r) + (r.sale ? '<br>🧾 ' + esc(r.sale) : '') + (r.buy ? '<br>🚚 ' + esc(r.buy) : '') + (r.ret ? '<br>↩ ' + esc(r.ret) : '') + '</div>').join('') };
      a2.onclick = go; b2.addEventListener('keydown', e => { if (e.key === 'Enter') go() }); let tm; b2.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(go, 250) }) }
  } catch (e) { console.error('snq', e) }
})();
