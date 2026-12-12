/* ===== إضافة للمخزن: لما تختار صنف موجود بيجيب بياناته القديمة (البراند/الموديل/المقاس/التكلفة/السعر/المواصفات) وتقدر تعدّل أي حاجة ===== */
(function () {
  const $ = s => document.querySelector(s), pick = $('#s_pick'); if (!pick || !$('#s_add')) return;
  const note = document.createElement('div'); note.id = 's_pf_note'; note.className = 'ci'; note.style.cssText = 'display:none;margin:8px 0;line-height:1.9';
  $('#s_add').before(note);
  const setV = (sel, v) => { const e = $(sel); if (e) e.value = v == null ? '' : v };
  function clearAuto() { ['#s_brand', '#s_model', '#s_size', '#s_cost', '#s_price', '#s_specs'].forEach(s => setV(s, '')); document.querySelectorAll('#xtra input').forEach(i => i.value = ''); note.style.display = 'none' }
  function fill(p) {
    setV('#s_brand', p.brand || ''); setV('#s_model', p.model || ''); setV('#s_size', p.size || '');
    setV('#s_cost', p.cost > 0 ? p.cost : ''); setV('#s_price', p.price > 0 ? p.price : '');
    /* المواصفات: السطور اللي ليها خانة جاهزة (مثل: التوصيل: سلكي) تتحط في خاناتها، والباقي في خانة المواصفات */
    const rest = []; const xin = [...document.querySelectorAll('#xtra input')]; xin.forEach(i => i.value = '');
    String(p.specs || '').split(/\n+/).map(x => x.trim()).filter(Boolean).forEach(l => { const m = l.match(/^([^:：]+)[:：]\s*(.*)$/), i = m && xin.find(x => x.dataset.t === m[1].trim()); if (i) i.value = m[2]; else rest.push(l) });
    setV('#s_specs', rest.join('\n')); setV('#s_qty', 1); setV('#s_ser', '');
    note.innerHTML = '📋 اتجابت بيانات «<b>' + esc(p.name) + '</b>» القديمة (المتاح دلوقتي: <b>' + p.qty + '</b>، تكلفة <b>' + fm(p.cost || 0) + '</b>، بيع <b>' + fm(p.price || 0) + '</b>). <b>عدّل أي حاجة براحتك</b> قبل الإضافة — لو غيّرت التكلفة هتتحسب بالمتوسط مع القديم. <button type="button" class="sb" id="s_pf_clr">مسح البيانات</button>';
    note.style.display = 'block'
  }
  pick.addEventListener('change', () => {
    const v = pick.value; if (!v || v === '__new__') { clearAuto(); return }
    let sec = $('#s_sec').value; const p = db.products.find(x => x.sec === sec && x.name === v); if (p) fill(p)
  });
  $('#s_sec').addEventListener('change', clearAuto);
  note.addEventListener('click', e => { if (e.target.id === 's_pf_clr') clearAuto() });
  /* بعد الإضافة النموذج بيتفرغ */
  $('#s_add').addEventListener('click', () => setTimeout(() => { if (!$('#s_name').value) note.style.display = 'none' }, 50));
  /* تمييز الصنف اللي فيه السيريال المكرر في جدول المخزن */
  window.snFlash = p => { if (!p) return; try { const q = $('#q'); if (q) { q.value = p.name; q.dispatchEvent(new Event('input', { bubbles: true })) } } catch (e) { } };
})();
