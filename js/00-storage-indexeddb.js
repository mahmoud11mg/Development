/* IndexedDB = التخزين الأساسي لبيانات التطبيق (localStorage نسخة احتياطية بس لو اتسع) */(function(){var K='shop_invoice_v1',N=[K,K+'_snaps',K+'_prev'],mem={},on=false,late=false,P=Storage.prototype,g=P.getItem,s=P.setItem,r=P.removeItem,db=null,pend={},tm=null;
function open(){return new Promise(function(res,rej){var q=indexedDB.open('inv_main',1);q.onupgradeneeded=function(){q.result.createObjectStore('kv')};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)};q.onblocked=function(){rej(new Error('blocked'))}})}
function get(k){return new Promise(function(res,rej){var q=db.transaction('kv','readonly').objectStore('kv').get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})}
function put(k,v){return new Promise(function(res,rej){var t=db.transaction('kv','readwrite');if(v===null)t.objectStore('kv').delete(k);else t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=t.onabort=function(){rej(t.error)}})}
function flush(){tm=null;var p=pend;pend={};Object.keys(p).forEach(function(k){put(k,p[k]).catch(function(){if(p[k]!==null)try{s.call(localStorage,k,p[k])}catch(e){}})})}
function sched(){if(!tm)tm=setTimeout(flush,200)}
P.getItem=function(k){if(on&&this===localStorage&&N.indexOf(k)>-1)return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null;return g.apply(this,arguments)};
P.setItem=function(k,v){if(on&&this===localStorage&&N.indexOf(k)>-1){v=String(v);mem[k]=v;pend[k]=v;sched();try{s.call(this,k,v)}catch(e){}return}return s.apply(this,arguments)};
P.removeItem=function(k){if(on&&this===localStorage&&N.indexOf(k)>-1){delete mem[k];pend[k]=null;sched();try{r.call(this,k)}catch(e){}return}return r.apply(this,arguments)};
function fl(){if(tm){clearTimeout(tm);flush()}}addEventListener('pagehide',fl);document.addEventListener('visibilitychange',function(){if(document.hidden)fl()});
window.__hydrate=function(){return Promise.race([new Promise(function(res){if(!window.indexedDB){res();return}
open().then(function(d){db=d;return Promise.all(N.map(function(k){return get(k).then(function(v){if(v==null){var o=g.call(localStorage,k);if(o!=null){mem[k]=o;return put(k,o)}return}mem[k]=v})}))}).then(function(){if(!late)on=true;res()}).catch(function(){on=false;res()})}),new Promise(function(res){setTimeout(function(){late=true;on=false;res()},6000)})])};})();
