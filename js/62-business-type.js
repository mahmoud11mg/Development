/* ===== نوع النشاط: المدير يختار (إلكترونيات / موبايلات / ملابس / أي نشاط) والنظام يتظبط ===== */
(function () {
  const $ = s => document.querySelector(s), B = document.body;
  const T = {
    tech: { n: '💻 كمبيوتر وإلكترونيات', sz: true, sn: true, f: null, d: 'المقاس بالبوصة + Serial + مواصفات الكابلات والرام والهارد (الوضع الحالي).' },
    mobile: { n: '📱 موبايلات وإكسسواراتها', sz: false, sn: true, d: 'Serial = IMEI لكل جهاز، من غير مقاس بوصة، ومواصفات: التخزين والرام واللون والحالة.',
      f: [[/./, { 'التخزين': ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB'], 'الرام': ['3GB', '4GB', '6GB', '8GB', '12GB'], 'اللون': ['أسود', 'أبيض', 'أزرق', 'ذهبي', 'فضي'], 'الحالة': ['جديد', 'مستعمل', 'كسر زيرو'], 'الضمان': ['بدون', '6 شهور', 'سنة', 'سنتين'] }]] },
    clothes: { n: '👕 ملابس وأحذية', sz: false, sn: false, d: 'من غير Serial ولا مقاس بوصة. مواصفات: المقاس واللون والخامة والموسم والنوع.',
      f: [[/./, { 'المقاس': ['S', 'M', 'L', 'XL', 'XXL', '36', '38', '40', '42', '44'], 'اللون': ['أسود', 'أبيض', 'أحمر', 'أزرق', 'بيج', 'رمادي'], 'الخامة': ['قطن', 'جينز', 'بوليستر', 'كتان', 'صوف'], 'الموسم': ['صيفي', 'شتوي', 'خريف / ربيع'], 'النوع': ['رجالي', 'حريمي', 'أطفال'] }]] },
    general: { n: '🛒 أي نشاط آخر (عام)', sz: false, sn: false, d: 'نظام عام: من غير Serial ولا مقاس بوصة. تضيف حقول المواصفات اللي تناسبك بنفسك.', f: [] }
  };
  const key = () => { try { return (db.set && db.set.biz) || 'tech' } catch (e) { return 'tech' } };
  const custom = () => { try { return String((db.set && db.set.bizf) || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(':'), t = (i > 0 ? l.slice(0, i) : l).trim(), o = i > 0 ? l.slice(i + 1).split(/[,،]/).map(x => x.trim()).filter(Boolean) : []; return [t, o] }) } catch (e) { return [] } };
  /* حقول المواصفات حسب النشاط (+ الحقول المخصصة لأي قسم) */
  window.bizFields = F => { const t = T[key()] || T.tech, base = t.f ? t.f : F, c = custom(); if (!c.length) return base; const o = {}; c.forEach(([k, v]) => o[k] = v); return base.concat([[/./, o]]) };
  /* مقاس البوصة + Serial: إخفاء الواجهة لما النشاط ما يحتاجهاش */
  const css = document.createElement('style');
  css.textContent = 'body.biz-nosz #szl,body.biz-nosz #pu_z,body.biz-nosz label:has(#pu_z),body.biz-nosz label:has(#pu_nz),body.biz-nosz .flt-bar label:has(.flt-z){display:none!important}' +
    'body.biz-nosn [data-sn],body.biz-nosn label:has(#pu_s),body.biz-nosn nav button[data-t="snr"],body.biz-nosn #snr{display:none!important}' +
    '#biz_card .bz{display:flex;gap:8px;align-items:flex-start;padding:8px;border:1px solid var(--bd,#ddd);border-radius:10px;margin-top:6px;cursor:pointer}#biz_card .bz.on{border-color:#2563eb;background:rgba(37,99,235,.08)}#biz_card textarea{width:100%}';
  document.head.appendChild(css);
  function hideSzCol() { const th = [...document.querySelectorAll('#stock thead th')], i = th.findIndex(x => /المقاس/.test(x.textContent)); if (i < 0) return; const on = B.classList.contains('biz-nosz'); th[i].style.display = on ? 'none' : ''; document.querySelectorAll('#st tr').forEach(tr => { const c = tr.children[i]; if (c) c.style.display = on ? 'none' : '' }) }
  let lastK = null;
  function apply() { const k = key(), t = T[k] || T.tech; B.classList.toggle('biz-nosz', !t.sz); B.classList.toggle('biz-nosn', !t.sn); window.__bizNoSz = !t.sz; window.__bizNoSn = !t.sn; hideSzCol(); const sig = k + '|' + ((db.set && db.set.bizf) || ''); if (sig !== lastK) { lastK = sig; try { window.xtraRedraw && window.xtraRedraw() } catch (e) { } } }
  /* واجهة المدير في الإعدادات */
  let card = $('#biz_card'); if (!card) { card = document.createElement('div'); card.className = 'card'; card.id = 'biz_card'; const h = $('#adm_perm') || $('#set_bk'); h ? h.insertAdjacentElement('beforebegin', card) : ($('#set') && $('#set').appendChild(card)) }
  let draft = null;
  function draw() {
    if (!card || card.contains(document.activeElement) && draft) return;
    const own = !B.classList.contains('inv-adm') && !B.classList.contains('inv-staff'), k = draft ? draft.k : key(), cf = draft ? draft.f : ((db.set && db.set.bizf) || '');
    if (!own) { const t = T[k] || T.tech; card.innerHTML = '<h2>🏢 نوع النشاط</h2><div class="bz on" style="cursor:default"><span><b>' + t.n + '</b><br><small class="sg">' + t.d + '</small></span></div>'; return }
    card.innerHTML = '<h2>🏢 نوع النشاط <small class="sg" style="display:inline">(المدير بس يغيّره)</small></h2><div class="ci">اختار نوع المحل أو المشروع والنظام يظبط الشاشات والمواصفات على حسب نشاطك. بياناتك الحالية ما بتتمسحش.</div>' +
      Object.keys(T).map(x => '<label class="bz' + (x === k ? ' on' : '') + '"><input type="radio" name="biz_k" value="' + x + '" style="width:auto"' + (x === k ? ' checked' : '') + (own ? '' : ' disabled') + '><span><b>' + T[x].n + '</b><br><small class="sg">' + T[x].d + '</small></span></label>').join('') +
      '<label style="display:block;margin-top:10px">➕ حقول مواصفات إضافية من عندك (سطر لكل حقل — الاسم: خيار1، خيار2)<textarea id="biz_f" rows="3" placeholder="مثال:&#10;المقاس: S، M، L، XL&#10;الماركة: Nike، Adidas"' + (own ? '' : ' disabled') + '>' + esc(cf) + '</textarea></label>' +
      (own ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="biz_save">💾 حفظ نوع النشاط</button><button class="btn sec" id="biz_clean">🧹 حذف الأصناف الافتراضية الفاضية</button></div><div class="sg">الحذف بيشمل بس الأصناف اللي كميتها صفر ومالهاش أي فاتورة بيع أو شراء.</div>' : '');
  }
  card.addEventListener('change', e => { if (e.target.name === 'biz_k') { draft = { k: e.target.value, f: ($('#biz_f') || {}).value || '' }; draw() } });
  card.addEventListener('input', e => { if (e.target.id === 'biz_f') draft = { k: draft ? draft.k : key(), f: e.target.value } });
  card.addEventListener('click', e => {
    const id = e.target.id; if (!id || id.indexOf('biz_') !== 0) return;
    if (B.classList.contains('inv-adm') || B.classList.contains('inv-staff')) { toast('⛔ المدير بس يغيّر نوع النشاط'); return }
    if (id === 'biz_save') { const k = draft ? draft.k : key(); db.set = db.set || {}; db.set.biz = k; db.set.bizf = (($('#biz_f') || {}).value || '').trim(); draft = null; save(); apply(); try { window.ALOG && window.ALOG('🏢 تغيير نوع النشاط إلى ' + T[k].n) } catch (z) { } draw(); toast('✅ تم حفظ نوع النشاط: ' + T[k].n) }
    if (id === 'biz_clean') {
      const used = p => db.sales.some(x => (x.items || []).some(i => i.pid == p.id)) || (db.pur || []).some(x => (x.items || []).some(i => i.pid == p.id)) || (p.sold || []).length || (p.serials || []).length, L = db.products.filter(p => !(+p.qty > 0) && !used(p));
      if (!L.length) { toast('مفيش أصناف فاضية ومالهاش حركة'); return }
      if (!confirm('هيتم حذف ' + L.length + ' صنف (كميتهم صفر ومالهمش أي حركة). متأكد؟')) return;
      const ids = new Set(L.map(p => p.id)); db.products = db.products.filter(p => !ids.has(p.id)); save(); try { window.ALOG && window.ALOG('🧹 حذف ' + L.length + ' صنف افتراضي فاضي') } catch (z) { } try { drawStock() } catch (z) { } toast('✅ تم حذف ' + L.length + ' صنف')
    }
  });
  draw(); apply();
  let dsig = ''; setInterval(() => { try { apply(); const sg = key() + '|' + ((db.set && db.set.bizf) || '') + '|' + B.className.replace(/\bbiz-\S+|\bon\b/g, ''); if (!draft && sg !== dsig) { dsig = sg; draw() } } catch (e) { } }, 800);
})();
