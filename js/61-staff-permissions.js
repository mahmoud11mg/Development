/* صلاحيات الموظف: صفحات + عمليات — المدير يحدد، وبتتطبق فورًا */
(function () {
  var PGS = [['inv', '🧾 فاتورة جديدة'], ['ret', '🔁 مرتجع/استبدال'], ['stock', '📦 المخزن'], ['hist', '🗂️ الفواتير'], ['cus', '👥 العملاء'], ['rep', '📊 التقارير'], ['emp', '👨‍💼 الموظفين'], ['set', '⚙️ الإعدادات'], ['pur', '🚚 المشتريات'], ['mer', '🏪 التجار'], ['acc', '📒 المحاسبة'], ['snr', '🔢 تقارير Serial']],
    BASE = { inv: 1, set: 1 }, B = document.body;
  /* العمليات اللي تخص الموظف (من نفس قايمة الأدمن، من غير إدارة الموظفين) */
  var EXC = { a_restcut: 1, a_dayoff: 1, a_extend: 1 }, LEG = { a_save: 'a_invsave', a_sendnew: 'a_invsave', a_sendold: 'a_invsave', a_hsend: 'a_sendold', a_hprint: 'a_print' };
  var ALLACT = window.PERM_ACT || [], OPG = (window.PERM_OPG || []).filter(function (g) { return !/الموظفين/.test(g[0]) }).map(function (g) { return [g[0], g[1].filter(function (k) { return !EXC[k] })] }), LB = {}, ACT = [];
  var okKeys = {}; OPG.forEach(function (g) { g[1].forEach(function (k) { okKeys[k] = 1 }) });
  ALLACT.forEach(function (a) { if (okKeys[a[0]]) { LB[a[0]] = a[1]; ACT.push(a) } });
  var st = document.createElement('style');
  st.textContent = PGS.map(function (p) { return 'body.inv-staff.sp-' + p[0] + ' nav button[data-t="' + p[0] + '"],body.inv-staff.sp-' + p[0] + ' #' + p[0] }).join(',') + '{display:none!important}body.inv-adm #stf_perm,body.inv-staff #stf_perm{display:none!important}';
  document.head.appendChild(st);
  function cfg() { try { return window.__stfPerm || (db.set && db.set.stf) || {} } catch (e) { return {} } }
  /* الصفحات: الفاتورة والإعدادات مسموحة إلا لو اتقفلت، والباقي مقفول إلا لو اتفتح. العمليات: مسموحة إلا لو اتقفلت */
  function okPage(c, k) { return BASE[k] ? c[k] !== false : c[k] === true }
  var DEFOFF = { al_loss: 1 };
  function okAct(c, k) { if (c[k] != null) return c[k] !== false; if (DEFOFF[k]) return false; return !(LEG[k] && c[LEG[k]] === false) }
  function eff() { var c = cfg(), o = {}; PGS.forEach(function (p) { o[p[0]] = okPage(c, p[0]) }); ACT.forEach(function (a) { o[a[0]] = okAct(c, a[0]) }); return o }
  window.stfCan = function (k) { return B.classList.contains('inv-staff') && okAct(cfg(), k) };
  window.stfPush = function (a) { try { SY && SY.doc('inv/stfperm').set({ j: JSON.stringify(a), at: Date.now() }) } catch (e) { } };
  var ui = null;
  (function w() {
    if (typeof SY === 'undefined' || !SY) { setTimeout(w, 1500); return } if (window.__sta) return; window.__sta = 1;
    try { SY.doc('inv/stfperm').onSnapshot(function (s) { if (s.exists) { try { window.__stfPerm = JSON.parse(s.data().j); apply(); ui && ui.refresh() } catch (e) { } } }, function () { }) } catch (e) { }
  })();
  function apply() {
    var c = cfg(), s = B.classList.contains('inv-staff');
    PGS.forEach(function (p) { var allowed = okPage(c, p[0]), nb = document.querySelector('nav button[data-t="' + p[0] + '"]'); B.classList.toggle('sp-' + p[0], s && !allowed); if (nb) nb.classList.toggle('spa', s && allowed) });
    if (s) {
      var on = document.querySelector('.sec-p.on');
      if (on && PGS.some(function (p) { return p[0] === on.id }) && !okPage(c, on.id)) {
        var f = PGS.filter(function (p) { return okPage(c, p[0]) && document.querySelector('nav button[data-t="' + p[0] + '"]') })[0];
        if (f) document.querySelector('nav button[data-t="' + f[0] + '"]').click();
      }
    }
  }
  /* منع العمليات اللي المدير قفلها للموظف */
  ['click', 'change'].forEach(function (tp) {
    window.addEventListener(tp, function (e) {
      if (!B.classList.contains('inv-staff') || !e.target.closest) return; var c = cfg();
      for (var i = 0; i < ACT.length; i++) { var a = ACT[i]; if (a[2] === tp && e.target.closest(a[3]) && (!a[4] || a[4](e)) && !okAct(c, a[0])) { e.stopImmediatePropagation(); e.preventDefault(); toast('⛔ المدير لسه مادّكش صلاحية: ' + a[1]); if (tp === 'change') { try { drawStock() } catch (z) { } } return } }
    }, true);
  });
  function mount() {
    if (ui) return true; if (!window.PermUI) return false;
    var h = document.getElementById('adm_perm') || document.getElementById('set_bk'); if (!h) return false;
    ui = PermUI.mount({
      id: 'stf_perm', title: '👤 صلاحيات الموظف', on: '✅ مسموح', off: '⛔ ممنوع',
      sub: 'المدير بس يغيّرها. الموظف الجديد بيشوف الفاتورة والإعدادات بس. علّم على أي صفحة أو عملية عايزه يقدر يستخدمها، وبعدها اضغط <b>حفظ</b> (التعديلات بتفضل زي ما هي لحد ما تحفظ أو تتراجع).',
      place: function (c) { h.insertAdjacentElement(h.id === 'adm_perm' ? 'afterend' : 'beforebegin', c) },
      groups: [{ t: '📄 الصفحات اللي تظهر للموظف', keys: PGS }].concat(OPG.map(function (g) { return { t: '⚙️ عمليات — ' + g[0], keys: g[1].filter(function (k) { return LB[k] }).map(function (k) { return [k, LB[k]] }) } })),
      get: eff, canEdit: function () { return !B.classList.contains('inv-staff') && !B.classList.contains('inv-adm') },
      save: function (a) { db.set = db.set || {}; db.set.stf = a; window.__stfPerm = a; save(); window.stfPush(a); apply(); try { window.ALOG && window.ALOG('👤 تعديل صلاحيات الموظف') } catch (e) { } toast('✅ تم حفظ صلاحيات الموظف وبتتطبق فورًا') }
    });
    return true;
  }
  var t = 0, iv = setInterval(function () { if (mount() || ++t > 60) clearInterval(iv) }, 1000);
  setInterval(apply, 800);
})();
