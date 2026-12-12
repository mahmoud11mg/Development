/* ===== صلاحيات التنبيهات: كل نوع تنبيه ليه مفتاح صلاحية للأدمن والموظف. «الشهر ده خسارة» للمدير بس إلا لو اداله صلاحية ===== */
(function () {
  const KIND = [
    ['al_loss', /الشهر ده خسارة|فواتير بخسارة/],
    ['al_price', /سعر البيع أقل من التكلفة/],
    ['al_serial', /serial|سيريال|\bSN\b/i],
    ['al_debt', /متبقي عليها فلوس|مديونية|ديون/],
    ['al_data', /❌/],
    ['al_gift', /هدية|الهدايا/],
    ['al_stock', /عجز|نفد|قارب على النفاد|ملوش سعر|ملوش تكلفة|أصناف مكررة|بالسالب/]
  ];
  const kindOf = t => { const p = String(t || '').replace(/<[^>]*>/g, ''); const k = KIND.find(x => x[1].test(p)); return k ? k[0] : null };
  const B = document.body;
  /* المدير: كل حاجة. الأدمن/الموظف: حسب الصلاحيات (al_loss مقفول افتراضياً) */
  function can(k) {
    if (B.classList.contains('inv-adm')) return typeof window.admCan === 'function' ? window.admCan(k) : k !== 'al_loss';
    if (B.classList.contains('inv-staff')) return typeof window.stfCan === 'function' ? window.stfCan(k) : k !== 'al_loss';
    return true
  }
  const _p = problems;
  problems = function () { const A = _p.apply(this, arguments); try { return A.filter(a => { const k = kindOf(a.t); return !k || can(k) }) } catch (e) { return A } };
  window.alertCan = can;
})();
