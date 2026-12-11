(() => {
  const F = [[/كابل/, { 'نوع الكابل': ['HDMI', 'VGA', 'DisplayPort', 'LAN', 'Power', 'USB'], 'الفئة / الإصدار': ['Cat5e', 'Cat6', '2.0', '2.1'] }],
    [/كيبورد|لوحة مفاتيح/, { 'التوصيل': ['سلكي', 'لاسلكي', 'بلوتوث'], 'النوع': ['عادي', 'ميكانيكال'], 'اللغة': ['عربي / إنجليزي', 'إنجليزي'] }],
    [/ماوس/, { 'التوصيل': ['سلكي', 'لاسلكي', 'بلوتوث'], 'الدقة DPI': ['1200', '1600', '3200', '6400'] }],
    [/رام|ذاكرة/, { 'السعة': ['4GB', '8GB', '16GB', '32GB'], 'الجيل': ['DDR3', 'DDR4', 'DDR5'], 'السرعة': ['1600', '2666', '3200', '5600'], 'الجهاز': ['لابتوب', 'ديسكتوب'] }],
    [/هارد|SSD/i, { 'السعة': ['256GB', '512GB', '1TB', '2TB'], 'نوع التخزين': ['SSD SATA', 'NVMe', 'HDD'] }]];
  const sec = document.querySelector('#s_sec'), ta = document.querySelector('#s_specs'); if (!sec || !ta) return;
  const box = document.createElement('div'); box.id = 'xtra'; ta.closest('label').before(box); let last = null;
  const draw = () => { const n = sec.value === '__new__' ? document.querySelector('#s_newsec').value : sec.value, ql = document.querySelector('#s_qty');
    if (ql) { ql.step = isM({ sec: n }) ? 'any' : '1'; ql.title = isM({ sec: n }) ? 'الكمية بالمتر' : ''; const t = ql.closest('label').firstChild; if (t && t.nodeType === 3) t.textContent = isM({ sec: n }) ? 'الكمية بالمتر' : 'الكمية المضافة' }
    const m = (window.bizFields ? window.bizFields(F) : F).find(x => x[0].test(n)), k = m ? String(m[0]) + Object.keys(m[1]).join() : ''; if (k === last) return; last = k;
    box.innerHTML = m ? Object.entries(m[1]).map(([t, o], i) => '<label>' + t + '<input data-t="' + t + '" list="xt' + i + '"><datalist id="xt' + i + '">' + o.map(v => '<option value="' + v + '">').join('') + '</datalist></label>').join('') : '' };
  window.xtraSpecs = () => { const r = [...box.querySelectorAll('input')].filter(i => i.value.trim()).map(i => i.dataset.t + ': ' + i.value.trim()).join('\n'); box.querySelectorAll('input').forEach(i => i.value = ''); return r };
  window.xtraRedraw = () => { last = null; draw() }; sec.addEventListener('change', draw); document.querySelector('#s_newsec').addEventListener('input', draw); draw();
  const st = document.querySelector('#st'), unit = () => st.querySelectorAll('[data-f=qty]').forEach(i => { if (!i.nextElementSibling && isM(db.products.find(p => p.id == i.dataset.id))) { i.step = 'any'; i.insertAdjacentHTML('afterend', '<small> متر</small>') } });
  new MutationObserver(unit).observe(st, { childList: true }); unit();
})();
