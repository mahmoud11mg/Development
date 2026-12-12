(function(){
const $=s=>document.querySelector(s),el=(h)=>{document.body.insertAdjacentHTML('beforeend',h);return document.body.lastElementChild};
window.greet=(uid,name,made)=>{const k='inv_greet_'+uid,d=new Date().toDateString();let old=null;try{old=localStorage.getItem(k);if(old===d)return;localStorage.setItem(k,d)}catch(e){}
 const fresh=!old&&made&&Date.now()-new Date(made)<3*864e5;
 const g=el('<dialog id="gd"><div></div><button class="btn">يلا بينا</button></dialog>');
 g.firstChild.textContent=fresh?'🎉 مبروك يا '+name+'! نورت الفريق، وبالتوفيق في شغلك الجديد':(new Date().getHours()<12?'☀️ صباح الجمال يا ':'🌙 مساء الفل يا ')+name+'، يوم موفق';
 g.lastChild.onclick=()=>g.remove();g.showModal()};
$('#cancelinv').onclick=()=>{if(confirm('تلغي الفاتورة وتمسح كل الحقول؟')){$('#newinv').click();toast('تم إلغاء الفاتورة')}};
/* الشريط العلوي */
const top=()=>{const bell=$('#ab_bell');if(!bell)return;[['set','⚙️','الإعدادات'],['emp','👨‍💼','الموظفين']].forEach(([t,i,n])=>{const nb=$('nav button[data-t="'+t+'"]');if(!nb)return;let b=$('#tb_'+t);if(!b){b=document.createElement('button');b.id='tb_'+t;b.type='button';b.className='tb';b.title=n;b.textContent=i;b.onclick=()=>nb.click();bell.before(b)}nb.classList.add('moved');const v=getComputedStyle(nb).display==='none'?'none':'';if(b.style.display!==v)b.style.display=v});
 let sb=$('#tb_srch');if(!sb){sb=document.createElement('button');sb.id='tb_srch';sb.type='button';sb.className='tb';sb.title='بحث بالسيريال';sb.setAttribute('aria-label','بحث بالسيريال');sb.textContent='🔎';sb.onclick=()=>{const f=$('#qf');if(f)f.click()};const ts=$('#tb_set');ts?ts.after(sb):bell.before(sb)}};
/* إدارة الحسابات داخل صفحة الموظفين */
const adm=$('#cm_adm'),etb=$('#emp_t');
if(adm&&etb){etb.before(adm);adm.classList.add('emp-add');
 const sm=adm.querySelector('details.cm_add summary');if(sm)sm.textContent='➕ إضافة موظف جديد';
 $('nav button[data-t="emp"]').addEventListener('click',()=>window.empAccounts&&window.empAccounts());
 const m=$('#cm_msg');if(m)new MutationObserver(()=>{if($('#emp.on')&&m.textContent)toast(m.textContent)}).observe(m,{childList:true,characterData:true,subtree:true})}
/* فلاتر البراند والمقاس تظهر لما تناسب القسم بس */
const flt=()=>document.querySelectorAll('.flt-bar').forEach(d=>{const p=d.closest('.sec-p');if(!p)return;
 const secs=p.id==='stock'?[$('#qs').value]:[...p.querySelectorAll('select[data-f="sec"],select[data-ef="sec"]')].map(x=>x.value);
 const L=db.products.filter(x=>x.sec&&secs.includes(x.sec));
 const show=(c,v)=>{const s=d.querySelector(c),w=v?'':'none';if(s.parentNode.style.display!==w){s.parentNode.style.display=w;if(!v&&s.value){s.value='';s.dispatchEvent(new Event('change',{bubbles:true}))}}};
 show('.flt-z',L.some(x=>x.size>0||/بوصة/.test(x.name)));show('.flt-b',p.id!=='inv'&&L.some(x=>x.brand))});
/* بحث شامل + فحص Serial */
const fb=el('<button id="qf" class="btn">🔎 بحث / Serial</button>'),qd=el('<dialog id="qd"><input id="qi" placeholder="Serial / صنف / عميل / مورد / رقم فاتورة"><div id="qr"></div><button class="btn sec">إغلاق</button></dialog>');
fb.onclick=()=>{qd.showModal();$('#qi').focus()};qd.lastChild.onclick=()=>qd.close();
const flat=o=>o&&typeof o==='object'?Object.values(o).map(flat).join(' '):String(o??'');
$('#qi').oninput=e=>{const q=e.target.value.trim().toLowerCase(),R=$('#qr');R.textContent='';if(q.length<2)return;const staff=document.body.classList.contains('inv-staff'),out=[];
 const hit=o=>flat(o).toLowerCase().includes(q);
 db.products.forEach(p=>{const sn=(p.serials||[]).find(x=>String(x).toLowerCase().includes(q));if(sn&&!(window.snSoldSet&&window.snSoldSet().has(String(sn).toLowerCase())))out.push('🟢 Serial '+sn+' موجود في المخزن: '+p.name);else if(hit([p.name,p.brand,p.model]))out.push('📦 '+p.name+' — المتاح '+p.qty);else if(hit([p.sold,p.dead]))out.push('🔢 Serial اتباع أو تالف: '+p.name)});
 db.sales.filter(hit).forEach(x=>out.push('🧾 فاتورة #'+x.no+' — '+x.cust+' — '+x.date+(x.void?' (ملغاة)':'')));
 if(!staff)Object.keys(db).filter(k=>/^(pur|sup)/i.test(k)).forEach(k=>Object.values(db[k]||{}).filter(hit).forEach(x=>out.push('🚚 '+[x.sup||x.supplier||x.name||'مورد',x.no&&'#'+x.no,x.date].filter(Boolean).join(' — '))));
 (out.length?out.slice(0,60):['مفيش نتيجة']).forEach(t=>{const n=document.createElement('p');n.textContent=t;R.appendChild(n)})};
setInterval(()=>{try{top();flt();const g=document.body.classList;fb.style.display='none'}catch(e){}},500);
})();
