/* ===== [v9] صلاحيات الأدمن (صفحات + عمليات) بتصميم مرتب + مكوّن PermUI مشترك مع صلاحيات الموظف ===== */
(function () {
  const $ = s => document.querySelector(s), isAdm = () => document.body.classList.contains('inv-adm'), isStf = () => document.body.classList.contains('inv-staff');
  const PAGES = [['inv', '🧾 فاتورة جديدة'], ['ret', '🔁 مرتجع/استبدال'], ['stock', '📦 المخزن'], ['hist', '🗂️ الفواتير'], ['cus', '👥 العملاء والهدايا'], ['rep', '📊 التقارير'], ['emp', '👨‍💼 الموظفين'], ['set', '⚙️ الإعدادات'], ['pur', '🚚 المشتريات'], ['mer', '🏪 التجار'], ['acc', '📒 المحاسبة'], ['snr', '🔢 تقارير Serial']];
  const OLD = [['shopset', 'حفظ إعدادات المحل بدون موافقة'], ['backup', 'النسخ الاحتياطي والاسترجاع والتصدير/الاستيراد'], ['shopinfo', 'تعديل العنوان والهاتف والملاحظات']];
  const ACT = [['a_save', 'حفظ الفاتورة', 'click', '#save'], ['a_sendnew', 'إرسال فاتورة جديدة', 'click', '#send', () => !(typeof cur !== 'undefined' && cur)], ['a_sendold', 'إرسال فاتورة قديمة', 'click', '#send', () => !!(typeof cur !== 'undefined' && cur)], ['a_rest', 'طلب راحة', 'click', '#myh button:first-of-type,#cm_rs'], ['a_restcut', 'قطع راحة موظف', 'click', '.rst button,[data-x="cut"]'], ['a_dayoff', 'تعديل يوم راحة الموظفين', 'change', '[data-k="off"],[data-f="off"]'], ['a_extend', 'تمديد جلسة الموظفين', 'click', '[data-x="ext"],.hrrow button[data-x]'], ['a_print', 'طباعة فاتورة', 'click', '#print'], ['al_loss', '📉 تنبيه «الشهر ده خسارة» وفواتير الخسارة', 'click', '.__none'], ['al_stock', '📦 تنبيهات المخزن (عجز / نفد / قارب على النفاد / أصناف مكررة / أسعار ناقصة)', 'click', '.__none'], ['al_price', '💸 تنبيه سعر البيع أقل من التكلفة', 'click', '.__none'], ['al_debt', '💰 تنبيه الديون المتأخرة', 'click', '.__none'], ['al_serial', '🔢 تنبيهات Serial', 'click', '.__none'], ['al_data', '❌ تنبيهات أخطاء/تكرار الفواتير', 'click', '.__none'], ['al_gift', '🎁 تنبيهات الهدايا', 'click', '.__none'], ['a_hview', '👁 عرض الفواتير القديمة', 'click', '#t_hist [data-act="v"]'], ['a_hsend', '📲 إرسال الفواتير القديمة', 'click', '#t_hist [data-act="w"],#vw [data-wa]'], ['a_hprint', '🖨️ طباعة الفواتير القديمة', 'click', '#t_hist [data-act="p"],#vw [data-pr]'], ['a_disc', 'عمل خصم', 'change', '#disc'], ['a_giftline', 'صنف هدية', 'change', '#rows [data-f="gift"]'], ['a_sugp', 'تطبيق السعر المقترح', 'click', '[data-sugp]'], ['a_expdel', 'حذف مصروف', 'click', '[data-edel]'], ['a_giftmsg', 'رسائل العملاء', 'click', '#gsend,#gthx'], ['a_mer', 'التجار وخصوماتهم', 'click', '#mer_add,#mer_save,#tier_re'], ['a_export', 'تصدير البيانات', 'click', '#exp,#csv,#bkp_go,#lnk'], ['a_import', 'استيراد / استرجاع', 'click', '#imp,#snrs,#qrs'], ['a_staffadd', 'إضافة موظف', 'click', '#cm_sa'], ['a_staffacc', 'إدارة حسابات الموظفين', 'click', '#cm_list button'], ['a_staffedit', 'تعديل موظف / كلمة السر', 'click', '[data-ea="edit"],[data-ea="pw"]'], ['a_pen', 'عقاب / سماحية', 'click', '[data-ea="pen"],[data-ea="forgive"]'], ['a_staffdel', 'حذف بيانات موظفين', 'click', '#emp_delb'], ['a_logclr', 'مسح السجل', 'click', '#lg_clr'], ['a_shop', 'حفظ بيانات المحل', 'click', '#set_shop_save'], ['a_void', 'إلغاء فاتورة / مرتجع كامل', 'click', '[data-void]'], ['a_ret', 'تنفيذ مرتجع / استبدال', 'click', '#rgo'], ['a_stkedit', 'تعديل كمية/تكلفة/سعر في المخزن', 'change', '#st [data-f="qty"],#st [data-f="cost"],#st [data-f="price"]'], ['a_stkadd', 'إضافة أصناف للمخزن', 'click', '#s_add'], ['a_stkdel', 'حذف صنف أو قسم', 'click', '#st [data-del],#m_del'], ['a_snedit', 'تعديل Serials المخزن', 'click', '#st [data-sn]'], ['a_exp', 'تسجيل مصروف', 'click', '#e_add'], ['a_suppay', 'دفعة / استرداد مورد', 'click', '[data-pp],[data-pr]'], ['a_pursave', 'حفظ فاتورة شراء', 'click', '#pu_sv'], ['a_purret', 'مرتجع مشتريات', 'click', '#pr_go'], ['a_gift', 'إدارة هدايا العملاء', 'click', '#t_cus [data-ga],#t_cus [data-gw]'], ['a_cusedit', 'تعديل بيانات عميل', 'click', '#ce_s']];
  window.PERM_ACT = ACT;
  /* تجميع العمليات في أقسام مرتبة */
  const OPG = [
    ['🧾 الفواتير والمبيعات', ['a_save', 'a_sendnew', 'a_sendold', 'a_print', 'a_disc', 'a_giftline', 'a_sugp', 'a_void', 'a_ret']],
    ['🗂️ الفواتير القديمة (عرض / إرسال / طباعة)', ['a_hview', 'a_hsend', 'a_hprint']],
    ['⚠️ التنبيهات (مين يشوف إيه)', ['al_loss', 'al_stock', 'al_price', 'al_debt', 'al_serial', 'al_data', 'al_gift']],
    ['📦 المخزن', ['a_stkedit', 'a_stkadd', 'a_stkdel', 'a_snedit']],
    ['🚚 المشتريات والموردين', ['a_pursave', 'a_purret', 'a_suppay', 'a_mer']],
    ['👥 العملاء والهدايا', ['a_giftmsg', 'a_gift', 'a_cusedit']],
    ['💰 المصروفات', ['a_exp', 'a_expdel']],
    ['☕ الراحة والجلسات', ['a_rest', 'a_restcut', 'a_dayoff', 'a_extend']],
    ['👨‍💼 الموظفين', ['a_staffadd', 'a_staffacc', 'a_staffedit', 'a_pen', 'a_staffdel', 'a_logclr']],
    ['🗃️ البيانات وبيانات المحل', ['a_export', 'a_import', 'a_shop']]
  ];
  window.PERM_OPG = OPG;
  const LB = {}; ACT.forEach(a => LB[a[0]] = a[1]);
  const used = new Set(); OPG.forEach(g => g[1].forEach(k => used.add(k)));
  const rest = ACT.map(a => a[0]).filter(k => !used.has(k)); if (rest.length) OPG.push(['📌 عمليات أخرى', rest]);

  /* ===== مكوّن واجهة الصلاحيات المشترك ===== */
  window.PermUI = (function () {
    let done = false;
    function css() {
      if (done) return; done = true; const s = document.createElement('style');
      s.textContent = '.pu .pu-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.pu .pu-top h2{margin:0}' +
        '.pu .pu-cnt{background:var(--pr,#2563eb);color:#fff;border-radius:99px;padding:3px 14px;font-size:13px;font-weight:700;white-space:nowrap}' +
        '.pu details{border:1px solid var(--bd,#ddd);border-radius:12px;margin-top:10px;overflow:hidden}' +
        '.pu summary{display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;font-weight:700;background:rgba(127,127,127,.09);list-style:none}.pu summary::-webkit-details-marker{display:none}' +
        '.pu summary::before{content:"◂";font-size:12px;transition:.2s}.pu details[open]>summary::before{transform:rotate(-90deg)}' +
        '.pu .pu-gc{font-size:12px;color:var(--mut,#777);font-weight:600;margin-inline-start:auto;white-space:nowrap}' +
        '.pu .pu-ga{display:flex;gap:4px}.pu .pu-ga button{border:1px solid var(--bd,#ccc);background:var(--card,#fff);color:inherit;border-radius:8px;padding:2px 9px;font:inherit;font-size:12px;cursor:pointer}' +
        '.pu .pu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;padding:10px}' +
        '.pu .pu-it{position:relative;display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid var(--bd,#e5e5e5);border-radius:10px;cursor:pointer;background:var(--card,#fff);margin:0}' +
        '.pu .pu-it input{position:absolute;opacity:0;width:0;height:0;margin:0}' +
        '.pu .pu-sw{flex:none;width:40px;height:22px;border-radius:99px;background:#9ca3af;position:relative;transition:.2s}.pu .pu-sw::after{content:"";position:absolute;top:3px;right:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.2s}' +
        '.pu .pu-it input:checked+.pu-sw{background:#16a34a}.pu .pu-it input:checked+.pu-sw::after{right:21px}.pu .pu-it input:focus-visible+.pu-sw{outline:2px solid var(--pr,#2563eb)}' +
        '.pu .pu-lb{flex:1;font-size:14px;line-height:1.5}.pu .pu-st{font-size:11px;font-weight:700;white-space:nowrap}' +
        '.pu .pu-it.ch{border-color:#f59e0b;background:rgba(245,158,11,.12)}' +
        '.pu .pu-bar{position:sticky;bottom:8px;z-index:5;display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px;padding:10px 12px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--bd,#ddd);box-shadow:0 6px 20px rgba(0,0,0,.18)}' +
        '.pu .pu-bar.d{border-color:#f59e0b}.pu .pu-msg{flex:1;font-size:13px;font-weight:700;min-width:140px}' +
        '.pu .pu-top{cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}.pu .pu-top:focus-visible{outline:2px solid var(--pr,#2563eb);outline-offset:4px;border-radius:10px}' +
        '.pu .pu-top h2{flex:1}.pu .pu-dirty{background:#f59e0b;color:#fff;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}' +
        '.pu .pu-tg{flex:none;width:52px;height:28px;border-radius:99px;background:#9ca3af;position:relative;transition:background .25s;box-shadow:inset 0 1px 3px rgba(0,0,0,.25)}' +
        '.pu .pu-tg i{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:right .25s}' +
        '.pu.open .pu-tg{background:#16a34a}.pu.open .pu-tg i{right:27px}' +
        '.pu .pu-body{display:none;margin-top:6px}.pu.open .pu-body{display:block;animation:puIn .22s ease}@keyframes puIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}';
      document.head.appendChild(s);
    }
    function mount(o) {
      css(); let card = document.getElementById(o.id); if (!card) { card = document.createElement('div'); card.id = o.id; o.place(card) }
      card.className = 'card pu'; const keys = []; o.groups.forEach(g => g.keys.forEach(x => keys.push(x[0])));
      let draft = null; const S = () => { try { return o.get() } catch (e) { return {} } }, ed = () => o.canEdit();
      card.innerHTML = '<div class="pu-top" role="button" tabindex="0" aria-expanded="false"><h2>' + o.title + '</h2><span class="pu-dirty" style="display:none">⚠ تعديلات غير محفوظة</span><span class="pu-cnt"></span><span class="pu-tg" aria-hidden="true"><i></i></span></div><div class="pu-body"><div class="ci">' + o.sub + '</div>' +
        o.groups.map((g, i) => '<details class="pu-g"' + (i === 0 ? ' open' : '') + '><summary><span>' + g.t + '</span><span class="pu-gc"></span><span class="pu-ga"><button type="button" data-ga="all" data-g="' + i + '">الكل</button><button type="button" data-ga="none" data-g="' + i + '">لا شيء</button></span></summary><div class="pu-grid">' +
          g.keys.map(x => '<label class="pu-it" data-k="' + x[0] + '"><input type="checkbox"><span class="pu-sw"></span><span class="pu-lb">' + x[1] + '</span><b class="pu-st"></b></label>').join('') + '</div></details>').join('') +
        '<div class="pu-bar"><span class="pu-msg"></span><button type="button" class="btn sec" data-pa="undo">↩ تراجع</button><button type="button" class="btn" data-pa="save">💾 حفظ الصلاحيات</button></div></div>';
      /* فتح/قفل الكارت بزرار Toggle (الحالة بتتحفظ على الجهاز) */
      { const top = card.querySelector('.pu-top'), key = 'pu_open_' + o.id; let on = false; try { on = localStorage.getItem(key) === '1' } catch (e) { }
        const setOpen = v => { on = v; card.classList.toggle('open', v); top.setAttribute('aria-expanded', v ? 'true' : 'false'); try { localStorage.setItem(key, v ? '1' : '0') } catch (e) { } };
        setOpen(on); top.addEventListener('click', () => setOpen(!on)); top.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!on) } }) }
      const cnt = card.querySelector('.pu-cnt'), bar = card.querySelector('.pu-bar'), msg = card.querySelector('.pu-msg'), gs = card.querySelectorAll('.pu-g');
      function refresh() {
        const s = S(), d = draft || s; let tot = 0, nch = 0;
        card.querySelectorAll('.pu-it').forEach(it => { const k = it.dataset.k, inp = it.firstChild, ch = !!draft && !!d[k] !== !!s[k]; if (inp.checked !== !!d[k]) inp.checked = !!d[k]; inp.disabled = !ed(); it.classList.toggle('ch', ch); if (ch) nch++; if (s[k]) tot++; const st = it.lastChild; st.textContent = ch ? '✏️ معدّلة' : (s[k] ? o.on : o.off); st.style.color = ch ? '#d97706' : (s[k] ? '#16a34a' : '#dc2626') });
        gs.forEach((g, i) => { const ks = o.groups[i].keys; g.querySelector('.pu-gc').textContent = ks.filter(x => d[x[0]]).length + ' / ' + ks.length });
        cnt.textContent = tot + ' / ' + keys.length + ' مفعّلة'; card.querySelector('.pu-dirty').style.display = draft ? '' : 'none'; bar.classList.toggle('d', !!draft); bar.style.display = draft ? '' : 'none';
        msg.textContent = draft ? '⚠️ ' + nch + ' تعديل لسه ما اتحفظش — اضغط حفظ' : '✅ كل التغييرات محفوظة'; msg.style.color = draft ? '#d97706' : '#16a34a'; bar.querySelector('[data-pa=undo]').style.display = draft ? '' : 'none'
      }
      card.addEventListener('change', e => { const it = e.target.closest && e.target.closest('.pu-it'); if (!it) return; if (!ed()) { toast('⛔ المدير بس يغيّر الصلاحيات'); refresh(); return } if (!draft) draft = Object.assign({}, S()); draft[it.dataset.k] = e.target.checked; refresh() });
      card.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('button'); if (!b) return;
        if (b.dataset.ga) { e.preventDefault(); e.stopPropagation(); if (!ed()) { toast('⛔ المدير بس يغيّر الصلاحيات'); return } if (!draft) draft = Object.assign({}, S()); o.groups[+b.dataset.g].keys.forEach(x => draft[x[0]] = b.dataset.ga === 'all'); refresh(); return }
        if (b.dataset.pa === 'undo') { draft = null; refresh(); return }
        if (b.dataset.pa === 'save') { if (!ed()) { toast('⛔ المدير بس يغيّر الصلاحيات'); return } const a = Object.assign({}, draft || S()); o.save(a); draft = null; refresh() }
      });
      /* التحديث الدوري بيشتغل بس لو مفيش تعديلات غير محفوظة — وبيحدّث العناصر في مكانها من غير إعادة بناء */
      setInterval(() => { if (!draft) refresh() }, 1000); refresh(); return { refresh, dirty: () => !!draft };
    }
    return { mount };
  })();

  const saved = () => window.__admPerm || (db.set && db.set.adm) || {};
  const LEG = { a_save: 'a_invsave', a_sendnew: 'a_invsave', a_sendold: 'a_invsave', a_hsend: 'a_sendold', a_hprint: 'a_print' }, DEFOFF = { a_dayoff: 1, a_extend: 1, al_loss: 1 };
  const eff = (a, k) => { if (PAGES.some(p => p[0] === k)) return window.admOkf(a, k); if (OLD.some(p => p[0] === k)) return !!a[k]; if (a[k] != null) return !!a[k]; if (LEG[k] && a[LEG[k]] === false) return false; return !DEFOFF[k] };
  window.admCan = k => isAdm() && eff(saved(), k);
  const ALLK = [...PAGES, ...OLD, ...ACT].map(x => x[0]);
  /* منع العمليات اللي المدير مدّهاش صلاحيتها (قبل طلب الموافقة) */
  ['click', 'change'].forEach(tp => window.addEventListener(tp, e => {
    if (!isAdm() || !e.target.closest) return; const a = saved();
    for (const [k, l, ty, sel, pr] of ACT) if (ty === tp && e.target.closest(sel) && (!pr || pr(e)) && !eff(a, k)) { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ المدير لسه مادّكش صلاحية: ' + l); if (tp === 'change') { try { drawStock() } catch (z) { } } return }
  }, true));
  /* الكارت */
  const cur = () => { const a = saved(), o = {}; ALLK.forEach(k => o[k] = eff(a, k)); return o };
  PermUI.mount({
    id: 'adm_perm', title: '🛡️ صلاحيات الأدمن', on: '✅ ممنوحة', off: '⛔ ممنوعة',
    sub: 'المدير بس يغيّر الصلاحيات دي، وبتتطبق على كل الأدمنية فورًا. افتح أي قسم وعلّم على اللي عايزه، وبعدها اضغط <b>حفظ</b>.',
    place: c => { const b = $('#set_bk'); b ? b.insertAdjacentElement('beforebegin', c) : $('#set').appendChild(c) },
    groups: [{ t: '📄 الصفحات (اللي مش معلّمة بتختفي من عند الأدمن)', keys: PAGES }].concat(OPG.map(g => ({ t: '⚙️ عمليات — ' + g[0], keys: g[1].map(k => [k, LB[k]]) })), [{ t: '🔐 إعدادات حساسة', keys: OLD }]),
    get: cur, canEdit: () => !isStf() && !isAdm(),
    save: a => { db.set.adm = a; window.__admPerm = a; save(); window.permPush && window.permPush(a); window.applyPages && window.applyPages(); try { window.ALOG && window.ALOG('🛡️ تعديل صلاحيات الأدمن') } catch (z) { } toast('✅ تم حفظ الصلاحيات وبتتطبق فورًا') }
  });
})();
