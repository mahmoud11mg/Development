/* ===== [v6] صلاحيات فورية + Serial إجباري + تنبيهات + استبدال بـ Serial + سؤال الهدية ===== */
(function () {
  const $ = s => document.querySelector(s);
  const mod = h => { const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:140;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:Cairo,sans-serif'; o.innerHTML = '<div style="background:var(--card,#fff);border-radius:14px;padding:18px;width:min(94vw,420px);max-height:90vh;overflow:auto;line-height:1.9">' + h + '</div>'; document.body.appendChild(o); return o };
  const choice = (t, opts) => new Promise(res => { const o = mod('<b>' + t + '</b>' + opts.map(([k, l]) => '<button class="btn" data-k="' + k + '" style="display:block;width:100%;margin-top:8px">' + l + '</button>').join('') + '<button class="btn sec" data-k="" style="display:block;width:100%;margin-top:8px">إلغاء</button>'); o.onclick = e => { const b = e.target.closest('button'); if (!b) return; o.remove(); res(b.dataset.k || null) } });
  /* صلاحيات الأدمن: مستند مستقل + اشتراك لحظي */
  window.permPush = a => { try { SY && SY.doc('inv/perm').set({ j: JSON.stringify(a), at: Date.now() }) } catch (e) { } };
  /* تنبيه Serial غير موجود لكل الموظفين والإدارة */
  const SEEN = {};
  function showSn(o) {
    if (SEEN[o.id]) return; SEEN[o.id] = 1; let b = document.getElementById('snal');
    if (!b) { b = document.createElement('div'); b.id = 'snal'; b.style.cssText = 'position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:150;width:min(94vw,460px);display:flex;flex-direction:column;gap:6px;direction:rtl;font-family:Cairo,sans-serif'; document.body.appendChild(b) }
    const n = document.createElement('div'); n.style.cssText = 'background:#b91c1c;color:#fff;border-radius:12px;padding:10px 14px;line-height:1.8;box-shadow:0 8px 28px rgba(0,0,0,.45)';
    n.innerHTML = '<b>⛔ تنبيه: محاولة بيع Serial غير مسجّل</b><div>Serial: <b>' + esc(o.sn) + '</b>' + (o.pn ? ' — ' + esc(o.pn) : '') + '</div><div>الموظف: ' + esc(o.by || '—') + ' — ' + new Date(o.t).toLocaleTimeString('ar-EG') + '</div><button style="margin-top:4px;border:0;border-radius:8px;padding:3px 12px;cursor:pointer">تم</button>';
    n.querySelector('button').onclick = () => n.remove(); b.appendChild(n); try { window.playSound && window.playSound('alert') } catch (e) { }
  }
  window.snAlert = (sn, pn) => {
    const o = { id: Date.now() + '_' + Math.random().toString(36).slice(2, 6), t: Date.now(), sn, pn: pn || '', by: window.INV_USER || '' };
    try { window.ALOG && window.ALOG('⛔ محاولة بيع Serial غير موجود: ' + sn + ' — ' + (pn || '')) } catch (e) { }
    if (!(window.bcast && window.bcast('sn', { sn: o.sn, pn: o.pn }))) showSn(o);
  };
  (function w() {
    if (typeof SY === 'undefined' || !SY) { setTimeout(w, 1500); return } if (window.__sa) return; window.__sa = 1;
    try { SY.doc('inv/perm').onSnapshot(s => { if (s.exists) { try { window.__admPerm = JSON.parse(s.data().j); window.applyPages && window.applyPages() } catch (e) { } } }, () => { }) } catch (e) { }
  })();
  /* فاتورة الشراء: المقاس (بوصة) إجباري */
  const pu = $('#pur');
  pu.addEventListener('click', e => {
    if (e.target.id !== 'pu_al' || window.__bizNoSz) return; const z = +$('#pu_z').value, pv = $('#pu_p').value, bad = m => { e.stopImmediatePropagation(); e.preventDefault(); toast(m) };
    if (!(z > 0)) return bad('⛔ لازم تكتب المقاس (بوصة) للصنف');
    if (pv === '__new__') $('#pu_nz').value = z; else { const p = db.products.find(x => x.id == pv); if (p) { if (p.size > 0 && +p.size !== z) return bad('⛔ المقاس (' + z + ') مختلف عن المقاس المسجّل للصنف (' + p.size + ' بوصة)'); p.size = z } }
  }, true);
  pu.addEventListener('change', e => { if (e.target.id === 'pu_p') { const p = db.products.find(x => x.id == e.target.value); $('#pu_z').value = p && p.size > 0 ? p.size : '' } });
  /* الهدية في الفاتورة: هدية العميل المستحقة ولا هدية جديدة؟ */
  { const _c = commit0; commit0 = async function () {
    window.__gk = null;
    if (!cur && rows.some(r => r.pid && r.gift)) {
      const dg = $('#phone').value.replace(/\D/g, ''), nm = $('#cust').value.trim(), u = custs().find(x => dg.length >= 8 ? x.k === waNum(dg) : (x.name === nm || x.k === 'n:' + nm.toLowerCase()));
      if (u && ['y', 't'].includes(gstOf(u).s)) { const ch = await choice('🎁 العميل ' + esc(u.name) + ' ليه هدية مستحقة لسه ما اتسلمتش. الهدية اللي في الفاتورة دي:', [['earned', '🎁 هدية العميل المستحقة (تسليم)'], ['new', '➕ هدية جديدة (مش من استحقاقه)']]); if (!ch) return null; window.__gk = ch }
    }
    return _c.apply(this, arguments)
  } }
  /* الاستبدال/المرتجع: اختيار Serial من قوائم (بدل prompt) + Serial إجباري للبديل */
  const snDlg = need => new Promise(res => {
    let h = '<b>🔢 اختار الـ Serial من القوائم</b>'; const G = [];
    ['ret', 'rep'].forEach(k => need[k].forEach(g => { h += '<div style="margin-top:10px"><b>' + (k === 'ret' ? '↩ مرتجع: ' : '🔁 بديل: ') + esc(g.name) + '</b>'; for (let i = 0; i < g.q; i++) h += '<select data-g="' + G.length + '" style="width:100%;margin-top:4px"><option value="">اختر Serial…</option>' + g.c.map((s, j) => '<option' + (k === 'ret' && g.c.length === g.q && j === i ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>'; h += '</div>'; G.push([k, g]) }));
    h += '<button class="btn ok" id="sd_ok" style="width:100%;margin-top:12px">تأكيد</button><button class="btn sec" id="sd_x" style="width:100%;margin-top:6px">إلغاء</button>';
    const o = mod(h); o.onclick = e => {
      if (e.target.id === 'sd_x') { o.remove(); res(null) } else if (e.target.id === 'sd_ok') {
        const sel = { ret: {}, rep: {} };
        for (let i = 0; i < G.length; i++) { const v = [...o.querySelectorAll('select[data-g="' + i + '"]')].map(s => s.value); if (v.some(x => !x) || new Set(v).size !== v.length) { toast('⛔ اختار Serial مختلف لكل قطعة'); return } sel[G[i][0]][G[i][1].pid] = v }
        o.remove(); res(sel)
      }
    };
  });
  { const _w = rCommit; rCommit = function () {
    if (window.__rsOk || !RS || !RS.s) return _w.apply(this, arguments);
    const sale = RS.s, ret = [], rp = {};
    RS.L.forEach(l => { const q = RS.rq[l.pid] || 0; if (q < 1) return; const c = (sale.sns || []).filter(z => z.pid == l.pid && !z.ret).map(z => z.sn); if (c.length) ret.push({ pid: l.pid, name: l.name, q: Math.min(q, c.length), c }) });
    for (const r of RS.ex) { if (!r.pid) continue; const p = db.products.find(x => x.id == r.pid); const g = rp[r.pid] = rp[r.pid] || { pid: r.pid, name: p ? p.name : '', q: 0, c: p ? (p.serials || []).slice() : [] }; g.q += r.qty }
    const rep = Object.values(rp), lack = rep.find(g => g.c.length < g.q);
    if (lack) { toast('⛔ الاستبدال لازم Serial: "' + lack.name + '" متاح له ' + lack.c.length + ' Serial والمطلوب ' + lack.q + ' — سجّلهم من زر 🔢 في المخزن'); return }
    if (!ret.length && !rep.length) return _w.apply(this, arguments);
    const need = { ret, rep };
    snDlg(need).then(sel => {
      if (!sel) return; const _p = window.prompt;
      window.prompt = m => { const k = /المرتجع/.test(m) ? 'ret' : /البديل/.test(m) ? 'rep' : null; if (!k) return _p.call(window, m); const g = need[k].filter(x => m.includes(x.name)).sort((a, b) => b.name.length - a.name.length)[0]; return g && sel[k][g.pid] ? sel[k][g.pid].join('،') : '' };
      window.__rsOk = 1; try { rCommit() } finally { window.__rsOk = 0; window.prompt = _p }
    });
  } }
})();
