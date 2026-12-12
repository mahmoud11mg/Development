/* ملف الموظف الكامل: يفتح بالضغط على الاسم */(function () {
  const t = document.getElementById('emp_t'); if (!t) return;
  const tm = x => x ? new Date(x).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '—';
  const isOwner = () => !document.body.classList.contains('inv-adm') && !document.body.classList.contains('inv-staff');
  const tbl = (head, rows) => rows.length ? '<div class="sc" style="max-height:260px;overflow:auto"><table><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<div class="sg">مفيش بيانات لسه</div>';
  const sec = (title, body) => '<h3 style="margin:14px 0 6px">' + title + '</h3>' + body;
  function open(c) {
    const id = c.dataset.uid, nm = (c.querySelector('.en b') || {}).textContent || '', own = isOwner(), isMgr = ((c.querySelector('.rl') || {}).textContent || '').trim() === 'المدير', cOff = own || !!(window.admCan && window.admCan('a_dayoff')), cExt = own || !!(window.admCan && window.admCan('a_extend'));
    const d = document.createElement('dialog'); d.className = 'pop'; d.style.cssText = 'width:min(94vw,640px);max-width:94vw;max-height:88vh;overflow:auto;white-space:normal;box-sizing:border-box';
    const part = s => { const e = c.querySelector(s); return e ? e.outerHTML : '' };
    let h = '<div class="ec pop-ec" style="border:0;padding:0">' + part('.eh') + part('.es') + part('.eg') + '</div>';
    if (id) {
      const need = +(db.wh || {})[id] > 0 ? +db.wh[id] : 8, hr = (db.hr || {})[id] || {};
      const att = Object.keys(db.att || {}).sort().reverse().slice(0, 60).filter(day => db.att[day][id]).map(day => { const a = db.att[day][id], ms = a.ms || 0; return '<tr><td>' + day + '</td><td>' + tm(a.f) + '</td><td>' + tm(a.l) + '</td><td>' + fmtDur(ms) + '</td><td>' + (ms >= need * 3600000 ? '✅ كمّل' : 'ناقص ' + fmtDur(need * 3600000 - ms)) + '</td></tr>' });
      const lg = (db.alog || []).filter(x => x.u === id).reverse();
      const row = x => '<tr><td>' + new Date(x.t).toLocaleString('ar-EG') + '</td><td>' + esc(x.a) + '</td></tr>';
      const day = ((db.att || {})[ymd(new Date())] || {})[id], done = day ? day.ms || 0 : 0;
      const mgrNow = () => { const p = window.presOf && window.presOf(id), me = window.__me && window.__me(), at = own && isMgr ? +localStorage.getItem('inv_login_at') : (p && p.since) || 0; const on = (own && isMgr) || (p && !p.off && Date.now() - (p.at || 0) < 70000); return on ? '🟢 المدير متصل الآن' + (at ? ' — دخل ' + tm(at) + ' — مدة الجلسة ' + fmtDur(Date.now() - at) : '') : '⚪ المدير غير متصل' };
      h += sec('📌 النهاردة', isMgr ? '<div>' + (hr.off != null && hr.off !== '' && +hr.off === new Date().getDay() ? '🛌 النهارده يوم راحة المدير<br>' : '') + mgrNow() + '</div>' : '<div>' + (!day && hr.off != null && hr.off !== '' && +hr.off === new Date().getDay() ? '🛌 النهارده يوم راحته' : '') + (day ? '✅ حاضر — اشتغل ' + fmtDur(done) + ' من ' + need + ' ساعة — باقي ' + fmtDur(Math.max(0, need * 3600000 - done)) : '❌ لسه ما حضرش') + '</div>' + (hr.res ? '<b class="low">مستقيل من ' + esc(hr.res) + ' — ' + esc(hr.why || '') + '</b>' : ''));
      const rs = c.querySelector('.rst span'); if (rs) h += '<div class="rst">' + esc(rs.textContent) + ' <button class="btn sec" data-x="cut">قطع الراحة</button></div>';
      h += sec('⏱ الدخول والخروج', tbl(['الوقت', 'الحركة'], lg.filter(x => /دخل التطبيق|سجّل خروج|خرج بإذن|انتهت جلسته/.test(x.a)).slice(0, 60).map(row)));
      if (!isMgr) h += sec('📅 الحضور (' + need + ' ساعة مطلوبة)', tbl(['اليوم', 'أول دخول', 'آخر نشاط', 'اشتغل', 'النتيجة'], att));
      h += sec('☕ الراحات', tbl(['الوقت', 'المدة', 'قطع الراحة'], (db.rest || []).filter(x => x.u === id).reverse().slice(0, 30).map(x => '<tr><td>' + new Date(x.t).toLocaleString('ar-EG') + '</td><td>' + x.m + ' دقيقة</td><td>' + (x.cut ? esc(x.cut.by + ' — ' + x.cut.why) : '—') + '</td></tr>')));
      h += sec('📝 كل الحركات', tbl(['الوقت', 'الحركة'], lg.slice(0, 100).map(row)));
      const inp = (k, label, type, v) => '<label>' + label + '<input data-f="' + k + '" type="' + type + '" value="' + esc(String(v == null ? '' : v)) + '"' + (own ? '' : ' disabled') + '></label>';
      h += sec('🪪 بيانات الموظف', '<div class="g">' + inp('tel', 'الهاتف', 'tel', hr.tel) + (isMgr ? '' : inp('hired', 'تاريخ التعيين', 'date', hr.hired)) + '<label>🛌 يوم الراحة الأسبوعي<select data-f="off"' + (cOff ? '' : ' disabled') + '>' + ['بدون', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((n, i) => '<option value="' + (i ? i - 1 : '') + '"' + (String(hr.off == null ? '' : hr.off) === String(i ? i - 1 : '') ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' + (isMgr ? '' : (own ? inp('sal', 'الراتب الشهري', 'number', hr.sal) : '') + inp('wh', 'ساعات العمل يوميًا', 'number', need)) + '</div>' +
        (own || cOff ? '<button class="btn" data-x="save" style="margin-top:8px">' + (own ? '💾 حفظ البيانات' : '💾 حفظ يوم الراحة') + '</button>' : '') + (!isMgr && (own || cOff) && hr.off != null && hr.off !== '' && +hr.off === new Date().getDay() ? (() => { let ok = false; try { ok = !!(window.dayOffFS && window.dayOffFS.okMap()[id] === ymd(new Date())) } catch (z) { } return '<div class="sg" style="margin-top:10px">🛌 النهارده يوم راحته — حسابه ' + (ok ? '<b class="pos">مفتوح (المدير سمح له النهارده)</b>' : '<b class="low">مقفول (مش هيعرف يدخل)</b>') + '</div><button class="btn ' + (ok ? 'sec' : 'ok') + '" data-x="' + (ok ? 'deny' : 'allow') + '" style="margin-top:6px">' + (ok ? '🔒 سحب السماح وقفل الحساب' : '🔓 السماح له بالدخول النهارده') + '</button>' })() : '') + (cExt && !isMgr ? '<div class="g" style="margin-top:10px"><label>تمديد الجلسة (ساعات)<input data-f="ext" type="number" min="1" placeholder="مثال: 5"></label></div><button class="btn sec" data-x="ext">⏳ تمديد</button>' : '') + (own || cOff || cExt ? '' : '<div class="sg">التعديل للمدير فقط</div>'));
    }
    const acts = [...c.querySelectorAll('[data-ea]')].map(b => '<button class="btn sec" data-ea="' + b.dataset.ea + '" data-id="' + esc(b.dataset.id || '') + '" data-k="' + esc(b.dataset.k || '') + '">' + b.innerHTML + '</button>').join('');
    if (acts) h += sec('⚙️ الحساب (الاسم / الصلاحية / كلمة السر / العقاب)', '<div style="display:flex;gap:6px;flex-wrap:wrap">' + acts + '</div>');
    d.innerHTML = h + '<button class="btn sec" data-x="close" style="width:100%;margin-top:14px">إغلاق</button>';
    const close = () => { d.close(); d.remove() };
    d.oncancel = () => d.remove();
    d.onclick = e => {
      if (e.target === d) return close();
      const b = e.target.closest('button'); if (!b) return;
      const val = k => (d.querySelector('[data-f="' + k + '"]') || {}).value;
      if (b.dataset.x === 'close') return close();
      if (b.dataset.ea) {
        const ea = b.dataset.ea, uid = b.dataset.id, k = b.dataset.k; close();
        if (ea === 'hide') { const o = [...t.querySelectorAll('[data-ea="hide"]')].find(z => z.dataset.k === k); if (o) o.click() } else if (window.empAct) window.empAct(ea, uid);
        return;
      }
      if (b.dataset.x === 'cut') { close(); const z = [...t.querySelectorAll('.ec')].find(x => x.dataset.uid === id), k = z && z.querySelector('.rst button'); if (k) k.click(); return }
      if (b.dataset.x === 'allow' || b.dataset.x === 'deny') {
        if (!(own || cOff)) return; const on = b.dataset.x === 'allow';
        Promise.resolve(window.dayOffFS && window.dayOffFS.allow(id, on)).then(ok => { if (ok) { window.ALOG && window.ALOG((on ? '🔓 سماح بالدخول في يوم الراحة: ' : '🔒 سحب سماح يوم الراحة: ') + nm); toast(on ? '✅ الحساب اتفتح النهارده' : '🔒 الحساب اتقفل') } else toast('⚠ تعذر التنفيذ — تأكد من الاتصال') });
        close(); return
      }
      if (!b.dataset.x || (b.dataset.x === 'save' ? !(own || cOff) : !cExt)) return;
      db.hr = db.hr || {}; const r = db.hr[id] = db.hr[id] || {}; r.n = nm;
      if (b.dataset.x === 'save') {
        const oldOff = r.off == null ? '' : String(r.off);
        if (own && isMgr) { r.tel = val('tel'); r.off = val('off') } else if (own) { ['tel', 'hired', 'sal', 'off'].forEach(k => r[k] = val(k)); db.wh = db.wh || {}; db.wh[id] = Math.min(24, Math.max(1, +val('wh') || 8)) } else r.off = val('off');
        if (!isMgr && String(r.off == null ? '' : r.off) !== oldOff) { try { window.dayOffFS && window.dayOffFS.set(id, r.off) } catch (z) { } }
        save(); window.ALOG && window.ALOG('✏️ تعديل بيانات الموظف ' + nm); toast('✅ تم الحفظ');
      } else {
        const v = +val('ext'); if (!(v > 0)) { toast('اكتب مدة التمديد'); return }
        (r.ext = (r.ext || []).slice(-9)).push({ t: Date.now(), m: v * 60 }); save(); window.ALOG && window.ALOG('⏳ تمديد جلسة ' + nm + ' ' + v + ' ساعة'); toast('✅ تم تمديد الجلسة');
      }
      close(); window.drawEmpIf && window.drawEmpIf();
    };
    document.body.appendChild(d); d.showModal();
  }
  t.addEventListener('click', e => { if (e.target.closest('button,a,input,select,textarea,label')) return; const c = e.target.closest('.ec'); if (c) open(c) });
})();
