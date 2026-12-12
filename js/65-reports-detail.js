/* ===== التقارير: دليل قراءة + شرح لكل جدول + تقرير تفصيلي حسب الفترة (طرق الدفع / الأقسام / الموظفين / العملاء / الديون / المرتجعات / المصاريف) ===== */
(function () {
  const $ = s => document.querySelector(s), rep = $('#rep'); if (!rep) return;
  const R2 = n => Math.round((+n || 0) * 100) / 100, pc = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0, F = n => fm(R2(n));
  const st = document.createElement('style');
  st.textContent = '.rhelp{margin:10px 0;border:1px dashed var(--pr,#2563eb);border-radius:10px;padding:6px 12px;background:rgba(37,99,235,.06)}.rhelp>summary{cursor:pointer;font-weight:700;padding:4px 0}' +
    '.rhelp .rb{line-height:2.1;font-size:14px}.rhelp .rb b{color:var(--pr,#2563eb)}.rhelp .rex{margin:8px 0;padding:8px 12px;border-radius:8px;background:rgba(22,163,74,.1);border-inline-start:4px solid #16a34a}' +
    '.rhelp dt{font-weight:700;margin-top:8px}.rhelp dd{margin:0 0 0 0;margin-inline-start:14px;color:var(--mut,#666)}' +
    '#rep_d .rq{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}#rep_d .rq button{border:1px solid var(--bd,#ccc);background:var(--card,#fff);color:inherit;border-radius:99px;padding:5px 14px;font:inherit;font-size:13px;cursor:pointer}#rep_d .rq button.on{background:var(--pr,#2563eb);color:#fff;border-color:transparent}' +
    '.rd-card h3{margin:0 0 4px}.rd-why{font-size:13px;color:var(--mut,#666);margin:0 0 8px;line-height:1.8}.rd-bar{height:8px;border-radius:99px;background:rgba(127,127,127,.2);overflow:hidden;min-width:60px}.rd-bar i{display:block;height:100%;background:var(--pr,#2563eb)}';
  document.head.appendChild(st);
  const help = (t, body) => '<details class="rhelp"><summary>📖 ' + t + '</summary><div class="rb">' + body + '</div></details>';
  const ex = t => '<div class="rex">💡 <b>مثال:</b> ' + t + '</div>';
  const tbl = (heads, rows, empty) => '<div class="sc"><table><thead><tr>' + heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + heads.length + '">' + (empty || 'لا توجد بيانات في الفترة دي') + '</td></tr>') + '</tbody></table></div>';
  const bar = p => '<div class="rd-bar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  const cls = n => n >= 0 ? 'pos' : 'low';

  /* ---------- 1) دليل القراءة (أول الصفحة) ---------- */
  function guide() {
    let c = $('#rep_g'); if (c) { if (rep.firstElementChild !== c) rep.prepend(c); return }
    c = document.createElement('div'); c.className = 'card'; c.id = 'rep_g';
    c.innerHTML = '<h2>📘 اقرا الأول: إزاي تفهم صفحة التقارير؟</h2>' +
      '<div class="ci" style="line-height:2">الصفحة دي بتجاوبلك على 4 أسئلة بسيطة: <b>① بعت كام؟ ② كسبت كام فعلاً؟ ③ فلوسي فين (عند العملاء؟ في المخزن؟ اتصرفت؟) ④ إيه أكتر حاجة بتتباع ومين أحسن موظف/عميل؟</b><br>مفيش حاجة تتكتب هنا — كل الأرقام بتتحسب لوحدها من الفواتير والمصاريف اللي إنت سجلتها.</div>' +
      help('معاني الكلمات (اقراها مرة واحدة بس)', '<dl>' +
        '<dt>المبيعات</dt><dd>إجمالي الفواتير بعد الخصم والضريبة، يعني اللي العميل دفعه أو عليه يدفعه.</dd>' +
        '<dt>تكلفة الصنف</dt><dd>السعر اللي اشتريت بيه الصنف من المورد.</dd>' +
        '<dt>المكسب قبل الخصم</dt><dd>سعر البيع − تكلفة الصنف. ده المكسب لو ما خصمتش لحد حاجة.</dd>' +
        '<dt>الخصومات</dt><dd>اللي نزّلته للعميل من السعر (خصم يدوي أو خصم التجار).</dd>' +
        '<dt>المكسب بعد الخصم</dt><dd>المكسب قبل الخصم − الخصومات.</dd>' +
        '<dt>المصاريف</dt><dd>إيجار + كهرباء/مياه/نت + عمالة + أي مصروف تاني بتسجله في كارت المصاريف.</dd>' +
        '<dt>صافي الربح</dt><dd>المكسب بعد الخصم − المصاريف. <b>ده الرقم الحقيقي اللي فاضل ليك.</b></dd>' +
        '<dt>ديون العملاء (المتبقي)</dt><dd>فواتير العميل دفع جزء منها بس — الباقي لسه عليه.</dd>' +
        '<dt>قيمة المخزن (تكلفة)</dt><dd>كل صنف × سعر شرائه = فلوسك المحبوسة في البضاعة.</dd>' +
        '<dt>قيمة المخزن (بيع)</dt><dd>نفس البضاعة لو اتباعت كلها بالسعر الحالي. الفرق بينها وبين التكلفة = المكسب المتوقع.</dd>' +
        '<dt>المرتجع / الاستبدال</dt><dd>بيرجّع فلوس للعميل فبيتخصم من المبيعات والمكسب. أما الفاتورة <b>الملغاة</b> فمش بتتحسب خالص.</dd></dl>' +
        ex('بعت لابتوب بـ 20,000 واشتريته بـ 18,000 → المكسب قبل الخصم 2,000. نزّلت للعميل 300 → المكسب بعد الخصم 1,700. لو مصاريف الشهر 1,000 وده كان كل شغلك → صافي الربح 700 جنيه.')) +
      help('معنى الألوان والرموز', '<span class="pos"><b>الأخضر</b></span> = ربح أو حاجة كويسة. <span class="low"><b>الأحمر</b></span> = خسارة أو فلوس عليك/لسه ما اتحصّلتش أو حاجة محتاجة انتباه. الرقم بين قوسين أو «٪» معناه نسبة من الإجمالي.') +
      help('أبدأ منين؟ (3 خطوات)', '<b>1)</b> بص على كروت «اليوم» و«الشهر الحالي» تعرف الوضع دلوقتي.<br><b>2)</b> نزّل لتقرير <b>«التقرير التفصيلي حسب الفترة»</b> واختار الفترة اللي تهمك (النهارده / الأسبوع / الشهر) علشان تعرف المكسب جاي منين.<br><b>3)</b> راجع «الديون» و«المخزن» علشان تعرف فلوسك فين، وحط مصاريفك في كارت المصاريف علشان صافي الربح يبقى دقيق.');
    rep.prepend(c);
  }

  /* ---------- 2) شرح لكل جدول موجود ---------- */
  const H = {
    'اليوم': ['اشرح كروت اليوم', '<dl><dt>عدد الفواتير</dt><dd>كام فاتورة بيع اتعملت النهارده (المرتجعات والملغاة مش بتتعد).</dd><dt>المبيعات</dt><dd>إجمالي اللي اتباع النهارده بعد الخصم.</dd><dt>المكسب قبل الخصم</dt><dd>سعر البيع − التكلفة.</dd><dt>الخصومات</dt><dd>اللي نزّلته للعملاء النهارده.</dd><dt>المكسب بعد الخصم</dt><dd>اللي فضل فعلاً من البيع، قبل المصاريف.</dd></dl>' + ex('لو «المبيعات» 15,000 و«المكسب بعد الخصم» 1,200 يبقى كسبت 1,200 من بيع بـ 15,000.')],
    'الشهر الحالي': ['اشرح كروت الشهر', 'نفس كروت اليوم لكن من أول الشهر لحد دلوقتي، ومعاها حاجتين زيادة:<dl><dt>المصاريف</dt><dd>مجموع المصاريف اللي سجلتها الشهر ده.</dd><dt>صافي الربح بعد المصاريف</dt><dd>المكسب بعد الخصم − المصاريف. لو <span class="low">أحمر</span> يبقى المصاريف أكبر من المكسب لحد دلوقتي.</dd></dl>'],
    'المبيعات اليومية': ['اشرح الجدول', 'كل صف = يوم واحد من الشهر الحالي، والأحدث فوق.<dl><dt>اليوم</dt><dd>التاريخ.</dd><dt>الفواتير</dt><dd>عدد الفواتير في اليوم ده.</dd><dt>المبيعات</dt><dd>إجمالي اللي اتباع بعد الخصم.</dd><dt>قبل الخصم</dt><dd>المكسب قبل ما تخصم لحد (مش المبيعات).</dd><dt>الخصم</dt><dd>مجموع الخصومات اليوم ده.</dd><dt>بعد الخصم</dt><dd>المكسب النهائي لليوم.</dd></dl>' + ex('يوم مبيعاته 8,000 وقبل الخصم 900 والخصم 100 → بعد الخصم 800. لو الأيام كلها قريبة من بعض يبقى الشغل ثابت، ولو يوم أقل بكتير اسأل نفسك حصل إيه فيه.')],
    'المبيعات والأرباح الشهرية': ['اشرح الجدول', 'كل صف = شهر كامل، للمقارنة بين الشهور.<dl><dt>الفواتير / المبيعات / قبل الخصم / الخصم / بعد الخصم</dt><dd>نفس معاني الجدول اللي فوق لكن على مستوى الشهر.</dd><dt>المصاريف</dt><dd>اللي صرفته في الشهر ده (إيجار/مرافق/عمالة/أخرى).</dd><dt>الصافي</dt><dd>بعد الخصم − المصاريف = اللي فضل ليك فعلاً.</dd></dl>' + ex('شهر: بعد الخصم 12,000 − مصاريف 7,000 = صافي 5,000 <span class="pos">(أخضر)</span>. لو طلع سالب يبقى الشهر ده خسارة.')],
    'المخزن والأصناف الأكثر مبيعاً': ['اشرح الكروت والجدول', '<dl><dt>قيمة المخزن (تكلفة)</dt><dd>فلوسك المحبوسة في البضاعة.</dd><dt>قيمة المخزن (بيع)</dt><dd>لو اتباعت كلها بالسعر الحالي.</dd><dt>ديون العملاء</dt><dd>إجمالي المتبقي على كل العملاء.</dd><dt>أصناف ناقصة (≤5)</dt><dd>عدد الأصناف اللي فاضل منها 5 أو أقل — وقت تطلب من المورد.</dd><dt>هدايا الشهر</dt><dd>عدد الهدايا اللي اتسلمت وتكلفتها عليك.</dd></dl>الجدول: أكتر 10 أصناف اتباعت الشهر ده، مرتبين بالكمية. <b>الكمية</b> = كام قطعة، <b>المبيعات</b> = قيمتهم، <b>المكسب</b> = اللي كسبته منهم قبل الخصم.'],
    'المصاريف': ['اشرح كارت المصاريف', 'سجّل هنا أي مصروف علشان يتخصم من الربح ويظهر في «صافي الربح». اختار النوع، اكتب المبلغ والتاريخ، واضغط «إضافة». زر 🗑 بيمسح المصروف (بيطلب تأكيد). لو ما سجلتش المصاريف صافي الربح هيبان أكبر من الحقيقي.']
  };
  function helps() {
    rep.querySelectorAll('.card > h2').forEach(h => {
      if (h.dataset.rh) return; const t = h.textContent.trim(), k = Object.keys(H).find(x => t.startsWith(x)); if (!k) return; h.dataset.rh = '1';
      const at = h.nextElementSibling && h.nextElementSibling.classList.contains('rdesc') ? h.nextElementSibling : h;
      at.insertAdjacentHTML('afterend', help(H[k][0], H[k][1]))
    })
  }

  /* ---------- 3) التقرير التفصيلي حسب الفترة ---------- */
  const T = ymd(new Date());
  let from = T.slice(0, 7) + '-01', to = T, qk = 'm';
  const addD = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return ymd(x) };
  const quick = { d: ['النهارده', () => [T, T]], w: ['آخر 7 أيام', () => [addD(T, -6), T]], m: ['الشهر الحالي', () => [T.slice(0, 7) + '-01', T]], p: ['الشهر اللي فات', () => { const x = new Date(T.slice(0, 7) + '-01T00:00:00'); x.setMonth(x.getMonth() - 1); const a = ymd(x); x.setMonth(x.getMonth() + 1); x.setDate(0); return [a, ymd(x)] }], y: ['السنة دي', () => [T.slice(0, 4) + '-01-01', T]] };
  function skeleton() {
    let c = $('#rep_d'); if (c) return c;
    c = document.createElement('div'); c.className = 'card'; c.id = 'rep_d';
    c.innerHTML = '<h2>🔎 التقرير التفصيلي حسب الفترة</h2><div class="rd-why">اختار الفترة اللي تهمك وهتلاقي تحت: ملخص + المبيعات مقسمة (طرق الدفع / الأقسام / الموظفين / العملاء) + الديون + المرتجعات + المصاريف. تحت كل جدول زرار «📖» بيشرحه بالتفصيل.</div>' +
      '<div class="g"><label>من تاريخ<input type="date" id="rd_f"></label><label>إلى تاريخ<input type="date" id="rd_t"></label></div><div class="rq">' + Object.entries(quick).map(([k, v]) => '<button type="button" data-q="' + k + '">' + v[0] + '</button>').join('') + '</div><div class="sg" id="rd_lbl"></div>';
    const o = document.createElement('div'); o.id = 'rd_o'; c.insertAdjacentElement('afterend', o);
    rep.querySelector('#rep_x') ? rep.querySelector('#rep_x').insertAdjacentElement('afterend', c) : rep.prepend(c); c.after(o);
    c.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; qk = b.dataset.q; [from, to] = quick[qk][1](); sync(); draw() });
    c.addEventListener('change', e => { if (e.target.id === 'rd_f' || e.target.id === 'rd_t') { const a = $('#rd_f').value, b = $('#rd_t').value; if (a && b && a > b) { toast('تاريخ البداية لازم يكون قبل النهاية'); sync(); return } from = a || from; to = b || to; qk = ''; sync(); draw() } });
    return c
  }
  function sync() { const f = $('#rd_f'), t = $('#rd_t'); if (f && f.value !== from) f.value = from; if (t && t.value !== to) t.value = to; document.querySelectorAll('#rep_d [data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === qk)); const l = $('#rd_lbl'); if (l) l.textContent = 'الفترة المعروضة: من ' + from + ' إلى ' + to }
  const card = (t, why, body) => '<div class="card rd-card"><h3>' + t + '</h3><div class="rd-why">' + why + '</div>' + body + '</div>';
  const ckey = s => { const d = String(s.phone || '').replace(/\D/g, ''); return d.length >= 8 ? 'p:' + d.slice(-10) : 'n:' + String(s.cust || '').trim().toLowerCase() };
  function draw() {
    const out = $('#rd_o'); if (!out) return; sync();
    const all = db.sales.filter(s => !s.void && s.date >= from && s.date <= to), inv = all.filter(s => !s.ret), rets = all.filter(s => s.ret), voids = db.sales.filter(s => s.void && s.date >= from && s.date <= to);
    const A = agg(all), exps = (db.expenses || []).filter(x => x.date >= from && x.date <= to), EX = exps.reduce((a, x) => a + (+x.amount || 0), 0), net = A.pr - EX, disc = A.gr - A.pr;
    let h = '';
    /* ملخص */
    h += card('① ملخص الفترة', 'الصورة الكبيرة: بعت كام، كسبت كام، وفضل لك كام بعد المصاريف.',
      '<div class="kp">' + kp(A, EX) + '</div><div class="ci" style="margin-top:10px;line-height:2">في الفترة دي اتعملت <b>' + A.n + '</b> فاتورة بيع بإجمالي <b>' + F(A.tot) + '</b> ج. المكسب قبل الخصم <b>' + F(A.gr) + '</b>، نزّلت للعملاء خصومات <b class="low">' + F(disc) + '</b> (' + pc(disc, A.gr) + '% من المكسب)، فبقى <b>' + F(A.pr) + '</b>. المصاريف <b class="low">' + F(EX) + '</b>. يعني <b class="' + cls(net) + '">' + (net >= 0 ? 'صافي ربحك' : 'خسارتك') + ' ' + F(Math.abs(net)) + ' ج</b>' + (A.n ? '، ومتوسط الفاتورة <b>' + F(A.tot / A.n) + '</b> ج.' : '.') + '</div>' +
      help('إزاي اتحسبت الأرقام دي؟', 'كل الأرقام من الفواتير اللي تاريخها داخل الفترة. <b>الفواتير الملغاة مش داخلة</b>، و<b>المرتجعات/الاستبدال بتتخصم</b> من المبيعات والمكسب (فممكن المبيعات تكون أقل من مجموع الفواتير لو فيه مرتجع). <b>صافي الربح = المكسب بعد الخصم − المصاريف المسجلة في نفس الفترة.</b>' + ex('3 فواتير: 5,000 + 3,000 + 2,000 = 10,000 مبيعات. مرتجع بـ 1,000 → المبيعات الصافية 9,000.')));
    /* طرق الدفع */
    const pm = {}; inv.forEach(s => { const k = s.pay || 'غير محدد', t = pm[k] = pm[k] || { n: 0, v: 0, paid: 0 }; t.n++; t.v += s.total; t.paid += pd(s) });
    const pmr = Object.entries(pm).sort((a, b) => b[1].v - a[1].v);
    h += card('② المبيعات حسب طريقة الدفع', 'عرفت منها الفلوس داخلة عليك إزاي (كاش ولا تحويل…) وكام فاتورة لكل طريقة.',
      tbl(['طريقة الدفع', 'عدد الفواتير', 'إجمالي المبيعات', 'اللي اتحصّل فعلاً', 'النسبة'], pmr.map(([k, t]) => '<tr><td>' + esc(k) + '</td><td>' + t.n + '</td><td>' + F(t.v) + '</td><td>' + F(t.paid) + '</td><td>' + pc(t.v, A.tot) + '%' + bar(pc(t.v, A.tot)) + '</td></tr>')) +
      help('ازاي أقرا الجدول ده؟', '<b>إجمالي المبيعات</b> = قيمة الفواتير بالطريقة دي. <b>اللي اتحصّل فعلاً</b> = اللي اتدفع منها فعلاً (لو أقل يبقى فيه عملاء لسه عليهم). <b>النسبة</b> = حصة الطريقة دي من كل المبيعات.' + ex('كاش 7,000 + انستاباي 3,000 → كاش 70% والتحويل 30%. ساعتها تعرف تجهّز الفكة والرصيد المناسبين.')));
    /* الأقسام */
    const sc = {}; all.forEach(s => (s.items || []).forEach(i => { const k = i.sec || ((db.products.find(p => p.id == i.pid) || {}).sec) || 'غير محدد', t = sc[k] = sc[k] || { q: 0, v: 0, g: 0 }; t.q += i.qty; t.v += i.qty * i.price; t.g += i.qty * (i.price - i.cost) }));
    const scr = Object.entries(sc).sort((a, b) => b[1].v - a[1].v), scT = scr.reduce((a, [, t]) => a + t.v, 0);
    h += card('③ المبيعات حسب القسم', 'مين القسم اللي بيجيب فلوس وإيه اللي بيكسّب أكتر. (الأرقام صافية بعد المرتجعات)',
      tbl(['القسم', 'الكمية', 'المبيعات', 'المكسب (قبل الخصم)', 'هامش الربح', 'حصته'], scr.map(([k, t]) => '<tr><td>' + esc(k) + '</td><td>' + R2(t.q) + '</td><td>' + F(t.v) + '</td><td class="' + cls(t.g) + '">' + F(t.g) + '</td><td>' + pc(t.g, t.v) + '%</td><td>' + pc(t.v, scT) + '%' + bar(pc(t.v, scT)) + '</td></tr>')) +
      help('ازاي أقرا الجدول ده؟', '<b>الكمية</b> = عدد القطع. <b>المبيعات</b> = سعر البيع × الكمية (قبل الخصم والضريبة). <b>المكسب</b> = (سعر البيع − التكلفة) × الكمية. <b>هامش الربح</b> = المكسب ÷ المبيعات: كل 100 جنيه مبيعات بيفضل منها كام. <b>حصته</b> = نسبة القسم من مبيعات الفترة.' + ex('قسم الكابلات: مبيعات 2,000 ومكسب 800 → هامش 40%. قسم اللابتوب: مبيعات 20,000 ومكسب 1,000 → هامش 5%. اللابتوب بيجيب فلوس أكتر لكن الكابلات أربح بالنسبة لسعرها.') + 'الهدايا بتظهر بمكسب سالب لأنها اتدفع تمنها من غير ما تتباع.'));
    /* الموظفين */
    const em = {}; all.forEach(s => { const k = s.by || 'غير مسجّل', t = em[k] = em[k] || { n: 0, v: 0, d: 0, p: 0 }; if (!s.ret) t.n++; t.v += s.total; t.d += (+s.disc || 0); t.p += s.profit });
    const emr = Object.entries(em).sort((a, b) => b[1].v - a[1].v);
    h += card('④ المبيعات حسب الموظف', 'مين باع كام وبكام خصم وجاب مكسب قد إيه.',
      tbl(['الموظف', 'عدد الفواتير', 'المبيعات', 'الخصومات', 'المكسب بعد الخصم', 'متوسط الفاتورة'], emr.map(([k, t]) => '<tr><td>' + esc(k) + '</td><td>' + t.n + '</td><td>' + F(t.v) + '</td><td class="low">' + F(t.d) + '</td><td class="' + cls(t.p) + '">' + F(t.p) + '</td><td>' + (t.n ? F(t.v / t.n) : '-') + '</td></tr>')) +
      help('ازاي أقرا الجدول ده؟', 'كل صف = موظف (أو أدمن) من اللي عملوا الفواتير. <b>الخصومات</b> = إجمالي اللي نزّله للعملاء. لو موظف خصوماته عالية ومكسبه قليل اسأله ليه. <b>متوسط الفاتورة</b> = المبيعات ÷ عدد الفواتير، بيدل على بيعه بكام في المتوسط.' + ex('موظف باع 20,000 بخصومات 1,500 ومكسب 2,000، وموظف تاني باع 20,000 بخصومات 200 ومكسب 3,300 → التاني أحسن في التفاوض.')));
    /* العملاء */
    const cu = {}; inv.forEach(s => { const k = ckey(s), t = cu[k] = cu[k] || { name: s.cust, biz: s.biz || '', phone: s.phone || '', n: 0, v: 0, due: 0 }; t.n++; t.v += s.total; t.due += due(s); t.name = s.cust; if (s.biz) t.biz = s.biz });
    const cur2 = Object.values(cu).sort((a, b) => b.v - a.v).slice(0, 10), mer = (n, p) => { try { return !!(window.__merch && window.__merch.of(n, p)) } catch (e) { return false } };
    h += card('⑤ أفضل 10 عملاء', 'أكتر ناس اشتروا منك في الفترة — دول اللي يستاهلوا اهتمامك.',
      tbl(['العميل', 'التليفون', 'عدد الفواتير', 'إجمالي المشتريات', 'متبقي عليه'], cur2.map(t => '<tr><td>' + esc(t.name) + (mer(t.name, t.phone) ? ' <span class="rtk ex">🏪 تاجر</span>' : '') + (t.biz ? '<div class="sg">🏪 ' + esc(t.biz) + '</div>' : '') + '</td><td>' + esc(t.phone) + '</td><td>' + t.n + '</td><td>' + F(t.v) + '</td><td class="' + (t.due > 0 ? 'low' : '') + '">' + (t.due > 0 ? F(t.due) : '—') + '</td></tr>')) +
      help('ازاي أقرا الجدول ده؟', 'مرتبين من الأكتر شراء للأقل. علامة <b>🏪 تاجر</b> معناها العميل متعلّم كتاجر. <b>متبقي عليه</b> = اللي لسه ما دفعوش من فواتيره في الفترة دي.'));
    /* الديون */
    const dm = {}; db.sales.forEach(s => { if (s.void || s.ret || !(due(s) > 0)) return; const k = ckey(s), t = dm[k] = dm[k] || { name: s.cust, phone: s.phone || '', n: 0, v: 0, old: s.date }; t.n++; t.v += due(s); t.name = s.cust; if (s.date < t.old) t.old = s.date });
    const dr = Object.values(dm).sort((a, b) => b.v - a.v), dT = dr.reduce((a, t) => a + t.v, 0);
    h += card('⑥ الديون: مين لسه عليه فلوس؟', 'ده مش مربوط بالفترة — ده <b>كل</b> اللي لسه ما اتحصّلش من أي فاتورة قديمة أو جديدة.',
      '<div class="kp"><div><span>إجمالي الديون</span><b class="low">' + F(dT) + '</b></div><div><span>عدد العملاء المدينين</span><b>' + dr.length + '</b></div></div>' +
      tbl(['العميل', 'التليفون', 'فواتير عليها متبقي', 'أقدم فاتورة', 'المتبقي'], dr.slice(0, 20).map(t => '<tr><td>' + esc(t.name) + '</td><td>' + esc(t.phone) + '</td><td>' + t.n + '</td><td>' + esc(t.old) + '</td><td class="low">' + F(t.v) + '</td></tr>'), 'مفيش ديون ✅') +
      help('ازاي أقرا الجدول ده؟', 'مرتب من أكبر دين لأصغر. <b>أقدم فاتورة</b> بتقولك الدين ده بقاله قد إيه — كل ما يكون أقدم تتابعه أسرع. لتسجيل دفعة: روح لصفحة «الفواتير» وافتح الفاتورة (👁 عرض) واكتب مبلغ الدفعة. (بيظهر أول 20 عميل).'));
    /* المرتجعات والملغاة */
    const rv = rets.reduce((a, s) => a + Math.abs(s.total), 0), vv = voids.reduce((a, s) => a + s.total, 0);
    h += card('⑦ المرتجعات والفواتير الملغاة', 'علشان تعرف نسبة اللي رجع من اللي اتباع، وتلاقي مشكلة لو النسبة عالية.',
      tbl(['النوع', 'العدد', 'القيمة', 'نسبته من المبيعات'], [
        '<tr><td>↩ مرتجع / استبدال</td><td>' + rets.length + '</td><td class="low">' + F(rv) + '</td><td>' + pc(rv, A.tot + rv) + '%</td></tr>',
        '<tr><td>🚫 فواتير ملغاة (مش محسوبة في الأرقام)</td><td>' + voids.length + '</td><td>' + F(vv) + '</td><td>—</td></tr>']) +
      (rets.length ? tbl(['رقم الإيصال', 'التاريخ', 'العميل', 'النوع', 'القيمة'], rets.slice(-15).reverse().map(s => '<tr><td>' + s.no + '</td><td>' + esc(s.date) + '</td><td>' + esc(s.cust) + '</td><td>' + esc(s.kind || '') + '</td><td>' + F(Math.abs(s.total)) + '</td></tr>')) : '') +
      help('ازاي أقرا الجدول ده؟', '<b>المرتجع/الاستبدال</b> = فلوس رجعت للعميل أو بدّل صنف. <b>الملغاة</b> = فاتورة اتلغت بالكامل وراجعة للمخزن. لو نسبة المرتجع عالية (فوق 5–10%) راجع جودة الأصناف أو طريقة البيع.'));
    /* المصاريف */
    const et = {}; exps.forEach(x => { const t = et[x.type] = et[x.type] || { n: 0, v: 0 }; t.n++; t.v += +x.amount || 0 });
    const etr = Object.entries(et).sort((a, b) => b[1].v - a[1].v);
    h += card('⑧ المصاريف حسب النوع', 'فلوسك راحت فين في الفترة دي، ونسبتها من المكسب.',
      tbl(['النوع', 'عدد المرات', 'المبلغ', 'نسبته من المصاريف', 'نسبته من المكسب بعد الخصم'], etr.map(([k, t]) => '<tr><td>' + esc(k) + '</td><td>' + t.n + '</td><td class="low">' + F(t.v) + '</td><td>' + pc(t.v, EX) + '%</td><td>' + pc(t.v, A.pr) + '%</td></tr>')) +
      '<div class="tot"><span>إجمالي المصاريف</span><span class="low">' + F(EX) + '</span></div>' +
      help('ازاي أقرا الجدول ده؟', 'لو إجمالي المصاريف قريب من «المكسب بعد الخصم» يبقى أنت بتشتغل عشان المصاريف بس. ' + ex('مكسب بعد الخصم 10,000 ومصاريف 9,000 → صافي 1,000 فقط (المصاريف أكلت 90%). وقتها شوف أكبر نوع مصروف وحاول تقلله.')));
    /* الأيام */
    const dd = {}; inv.forEach(s => { const t = dd[s.date] = dd[s.date] || { n: 0, v: 0, p: 0 }; t.n++; t.v += s.total; t.p += s.profit });
    const ddr = Object.entries(dd).sort((a, b) => b[1].v - a[1].v);
    h += card('⑨ أحسن وأضعف الأيام', 'علشان تعرف إمتى الزحمة وإمتى الركود.',
      ddr.length ? '<div class="kp"><div><span>عدد أيام فيها بيع</span><b>' + ddr.length + '</b></div><div><span>متوسط المبيعات في اليوم</span><b>' + F(A.tot / ddr.length) + '</b></div><div><span>أحسن يوم</span><b>' + esc(ddr[0][0]) + '<br><small>' + F(ddr[0][1].v) + '</small></b></div><div><span>أضعف يوم بيع</span><b>' + esc(ddr[ddr.length - 1][0]) + '<br><small>' + F(ddr[ddr.length - 1][1].v) + '</small></b></div></div>' +
        tbl(['اليوم', 'الفواتير', 'المبيعات', 'المكسب بعد الخصم'], ddr.slice(0, 5).map(([k, t]) => '<tr><td>' + esc(k) + '</td><td>' + t.n + '</td><td>' + F(t.v) + '</td><td class="' + cls(t.p) + '">' + F(t.p) + '</td></tr>')) : '<div class="sg">لا توجد مبيعات في الفترة دي</div>' +
      help('ازاي أقرا الجدول ده؟', 'الكروت بتحسب على الأيام اللي فيها بيع بس (الأيام اللي مفيهاش فواتير مش داخلة في المتوسط). الجدول بيعرض أعلى 5 أيام مبيعاً في الفترة.'));
    out.innerHTML = h
  }

  function init() { guide(); skeleton(); sync(); helps(); draw() }
  { const _d = drawRep; drawRep = function () { _d.apply(this, arguments); try { guide(); helps(); skeleton(); draw() } catch (e) { console.error('rep-detail', e) } } }
  document.querySelector('nav button[data-t="rep"]') && document.querySelector('nav button[data-t="rep"]').addEventListener('click', () => setTimeout(() => { try { init() } catch (e) { console.error(e) } }, 0));
  try { init() } catch (e) { console.error('rep-detail', e) }
})();
