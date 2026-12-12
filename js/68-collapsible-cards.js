/* ===== أي كارت طويل: العنوان بقى Toggle يطوي/يفتح الكارت، والحالة بتتحفظ على الجهاز ===== */
(function () {
  const st = document.createElement('style');
  st.textContent = '.card.ct-on>h2:first-child{cursor:pointer;user-select:none;display:flex;align-items:center;gap:8px;-webkit-tap-highlight-color:transparent}' +
    '.card.ct-on>h2:first-child::after{content:"";margin-inline-start:auto;flex:none;width:48px;height:26px;border-radius:99px;background-color:#16a34a;background-image:radial-gradient(circle,#fff 0 9.5px,transparent 10.5px);background-repeat:no-repeat;background-size:26px 26px;background-position:left 0 center;transition:background-color .25s,background-position .25s;box-shadow:inset 0 1px 3px rgba(0,0,0,.25)}' +
    '.card.ct-on.ct-off>h2:first-child::after{background-color:#9ca3af;background-position:right 0 center}' +
    '.card.ct-on.ct-off>*:not(h2:first-child){display:none!important}';
  document.head.appendChild(st);
  const SKIP = '#inv,#ret';   /* شاشات الشغل اللحظي تفضل مفتوحة */
  const key = c => { const h = c.firstElementChild, pg = c.closest('.sec-p'); return 'ct_' + (pg ? pg.id : '') + '_' + String(h.textContent || '').replace(/[\d()٠-٩/،:.]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 30) };
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) { return null } };
  function apply() {
    document.querySelectorAll('.sec-p .card').forEach(c => {
      if (c.classList.contains('ct-on')) return; const h = c.firstElementChild;
      if (!h || h.tagName !== 'H2' || c.classList.contains('pu') || c.closest(SKIP) || !h.nextElementSibling) return;
      c.classList.add('ct-on'); if (ls(key(c)) === '0') c.classList.add('ct-off')
    })
  }
  document.addEventListener('click', e => {
    const h = e.target.closest && e.target.closest('.card.ct-on>h2:first-child'); if (!h || e.target.closest('button,a,input,select,label,textarea')) return;
    const c = h.parentElement; c.classList.toggle('ct-off'); ls(key(c), c.classList.contains('ct-off') ? '0' : null)
  });
  let t = 0; new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; apply() }) }).observe(document.body, { childList: true, subtree: true });
  apply();
})();
