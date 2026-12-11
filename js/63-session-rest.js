/* ===== مدة الجلسة (المدير يحددها بالدقائق للكل) + راحة المدير + تنظيف بيانات المدير ===== */
(function () {
  const $ = s => document.querySelector(s), B = document.body, me = () => (window.__me ? window.__me() : {});
  const st = document.createElement('style');
  st.textContent = 'body.inv-adm #sess_card,body.inv-staff #sess_card{display:none!important}#cm_orest .cm_ch button{min-width:54px}';
  document.head.appendChild(st);
  /* 1) كارت مدة الجلسة في الإعدادات */
  let card = $('#sess_card');
  if (!card) { card = document.createElement('div'); card.className = 'card'; card.id = 'sess_card'; const h = $('#biz_card') || $('#adm_perm') || $('#set_bk'); h ? h.insertAdjacentElement('beforebegin', card) : ($('#set') && $('#set').appendChild(card)) }
  const cur = () => (window.sessMin ? window.sessMin() : 30);
  let sig = '';
  function draw() {
    if (card.contains(document.activeElement)) return;
    card.innerHTML = '<h2>⏱ مدة الجلسة <small class="sg" style="display:inline">(المدير بس يغيّرها)</small></h2><div class="ci">الجلسة بتنتهي بعد <b>' + cur() + '</b> دقيقة من تسجيل الدخول، وبتتطبق على كل الموظفين والأدمنية. التنبيه بيظهر قبل الانتهاء بـ 5 دقايق، وبعدين دقيقتين، وبعدين 30 ثانية بس.</div>' +
      '<div class="g"><label>مدة الجلسة بالدقائق (من 5 لـ 720)<input id="sess_in" type="number" min="5" max="720" step="1" value="' + cur() + '" list="sess_dl"></label></div><datalist id="sess_dl">' + [15, 30, 45, 60, 90, 120, 180, 240, 480].map(v => '<option value="' + v + '">').join('') + '</datalist>' +
      '<button class="btn" id="sess_save" style="margin-top:10px">💾 حفظ مدة الجلسة</button>';
  }
  card.addEventListener('click', e => {
    if (e.target.id !== 'sess_save') return;
    if (B.classList.contains('inv-adm') || B.classList.contains('inv-staff')) { toast('⛔ المدير بس يغيّر مدة الجلسة'); return }
    const n = Math.round(+$('#sess_in').value); if (!(n >= 5 && n <= 720)) { toast('اكتب مدة من 5 لـ 720 دقيقة'); return }
    db.set = db.set || {}; db.set.sessMin = n; save(); try { window.ALOG && window.ALOG('⏱ تغيير مدة الجلسة لكل الحسابات إلى ' + n + ' دقيقة') } catch (z) { } sig = ''; draw(); toast('✅ مدة الجلسة بقت ' + n + ' دقيقة لكل الحسابات')
  });
  /* 2) راحة المدير: 5 / 10 / 15 / 30 / 60 دقيقة (من غير موافقة) */
  let RM = 10, box = null;
  function mkRest() {
    if (box) return; const hw = document.getElementById('cm_hw'); if (!hw || !hw.parentNode) return;
    box = document.createElement('div'); box.className = 'cm_sec'; box.id = 'cm_orest'; box.style.display = 'none';
    box.innerHTML = '<h4>☕ راحة المدير</h4><div class="cm_ch" id="cm_orc">' + [5, 10, 15, 30, 60].map(m => '<button type="button" data-m="' + m + '"' + (m === 10 ? ' class="on"' : '') + '>' + m + ' د</button>').join('') + '</div><div class="cm_hint">الشاشة بتتقفل لحد ما الراحة تخلص أو تدوس إنهاء الراحة.</div><button type="button" class="cm_btn p" id="cm_ors">ابدأ الراحة</button>';
    hw.insertAdjacentElement('afterend', box);
    box.querySelector('#cm_orc').onclick = e => { const b = e.target.closest('button[data-m]'); if (!b) return; RM = +b.dataset.m; box.querySelectorAll('#cm_orc button').forEach(z => z.classList.toggle('on', z === b)) };
    box.querySelector('#cm_ors').onclick = () => { if (!me().own) return; if (window.startRest && window.startRest(RM)) { const x = document.getElementById('cm_x'); x && x.click(); toast('☕ بدأت الراحة ' + RM + ' دقيقة') } };
  }
  /* 3) تنظيف: المدير مالوش راتب ولا تاريخ تعيين */
  function clean() { const m = me(); if (!m.own || !m.uid) return; const h = db.hr && db.hr[m.uid]; if (h && (h.sal != null || h.hired != null)) { delete h.sal; delete h.hired; save() } }
  draw();
  setInterval(() => { try { mkRest(); if (box) box.style.display = me().own ? '' : 'none'; clean(); const s = cur() + '|' + B.className.replace(/\bbiz-\S+|\bon\b/g, ''); if (s !== sig) { sig = s; draw() } } catch (e) { } }, 1000);
})();
