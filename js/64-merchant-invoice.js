/* ===== فواتير التجار: اسم المؤسسة / المحل إجباري ويظهر في الفاتورة، وكل الأصناف بالسيريالات (حتى لو 300 صنف) ===== */
(function () {
  const $ = s => document.querySelector(s);
  const inp = $('#biz'), lab = $('#biz_l'); if (!inp || !lab) return;
  const M = () => window.__merch || null;
  /* التاجر = عميل معلّم كتاجر، أو في الفاتورة صنف كميته توصل لحد خصم التجار */
  function isMerchant() {
    try {
      const m = M(); if (!m) return false;
      if (m.of($('#cust').value, $('#phone').value)) return true;
      return (typeof rows !== 'undefined' ? rows : []).some(r => r.pid && !r.gift && m.tier(+r.qty || 0))
    } catch (e) { return false }
  }
  const saved = () => { try { const m = M(), r = m && m.of($('#cust').value, $('#phone').value); return (r && r.biz) || '' } catch (e) { return '' } };
  function refresh() {
    const need = isMerchant() && !(typeof cur !== 'undefined' && cur);
    $('#biz_h').textContent = need ? '(إجباري — الفاتورة دي لتاجر)' : '(للتجار — اختياري لباقي العملاء)';
    $('#biz_h').style.color = need ? 'var(--bad)' : 'var(--mut)';
    inp.style.borderColor = need && !inp.value.trim() ? 'var(--bad)' : '';
    if (!inp.value.trim() && !inp.dataset.touched) { const v = saved(); if (v) inp.value = v }
  }
  inp.addEventListener('input', () => { inp.dataset.touched = '1'; refresh() });
  ['#cust', '#phone'].forEach(i => { $(i).addEventListener('input', () => { delete inp.dataset.touched; refresh() }); $(i).addEventListener('change', refresh) });
  $('#rows').addEventListener('input', refresh); $('#rows').addEventListener('change', refresh);
  $('#newinv').addEventListener('click', () => { inp.value = ''; delete inp.dataset.touched; setTimeout(refresh, 0) });
  setInterval(refresh, 1500);
  /* منع حفظ فاتورة تاجر من غير اسم المؤسسة */
  { const _c = commit0; commit0 = async function () {
    if (!(typeof cur !== 'undefined' && cur) && isMerchant() && !inp.value.trim()) {
      toast('⛔ اكتب اسم المؤسسة / المحل — إجباري في فواتير التجار'); try { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus() } catch (e) { } refresh(); return null
    }
    return _c.apply(this, arguments)
  } }
  /* اسم المؤسسة في سجل الفواتير */
  const tb = $('#t_hist');
  if (tb) new MutationObserver(() => {
    tb.querySelectorAll('tr').forEach(tr => {
      if (tr.dataset.biz) return; const b = tr.querySelector('button[data-no]'); if (!b) return; tr.dataset.biz = '1';
      const s = db.sales.find(x => x.no == b.dataset.no); if (s && s.biz && tr.cells[2]) tr.cells[2].insertAdjacentHTML('beforeend', '<div style="font-size:12px;color:var(--pr)">🏪 ' + esc(s.biz) + '</div>')
    })
  }).observe(tb, { childList: true });
  refresh();
})();
