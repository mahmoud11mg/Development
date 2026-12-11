(() => {
  const d = document.createElement('div'); d.id = 'dock'; document.body.appendChild(d);
  const IDS = ['cloudnotes', 'sesswarn', 'cloudwarn', 'custwarn', 'bkpop', 'snal', 'rtpop', 'wafb'];
  const adopt = () => IDS.forEach(i => { const e = document.getElementById(i); if (e && e.parentNode !== d) d.appendChild(e) });
  adopt(); new MutationObserver(adopt).observe(document.body, { childList: true });
  new ResizeObserver(() => { const shown = [...d.children].some(e => e.offsetHeight > 0); document.body.style.paddingBottom = shown ? d.offsetHeight + 12 + 'px' : '' }).observe(d);
})();
