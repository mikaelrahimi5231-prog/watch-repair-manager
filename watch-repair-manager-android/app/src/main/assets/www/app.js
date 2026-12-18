const $=id=>document.getElementById(id);
const fa=n=>Number(n||0).toLocaleString('fa-IR');
const money=n=>fa(n)+' تومان';
const today=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let records=JSON.parse(localStorage.getItem('watch-repair-ledger-v1')||'[]'), editing=null;
$('date').value=today();
function persist(){localStorage.setItem('watch-repair-ledger-v1',JSON.stringify(records));render()}
function sum(r){return r.items.reduce((a,x)=>a+x.price,0)}
function count(r){return r.items.length}
function render(){
 const totalN=records.reduce((a,r)=>a+count(r),0),totalM=records.reduce((a,r)=>a+sum(r),0);
 $('allCount').textContent=fa(totalN);$('allMoney').textContent=money(totalM);
 const p=$('period').value,now=today(),month=now.slice(0,7);
 const chosen=records.filter(r=>p==='all'||(p==='today'&&r.date===now)||(p==='month'&&r.date.startsWith(month)));
 $('periodCount').textContent=fa(chosen.reduce((a,r)=>a+count(r),0));$('periodMoney').textContent=money(chosen.reduce((a,r)=>a+sum(r),0));
 const groups={};chosen.forEach(r=>{groups[r.date]??={n:0,m:0};groups[r.date].n+=count(r);groups[r.date].m+=sum(r)});
 $('dailyBreakdown').innerHTML=Object.keys(groups).sort().reverse().map(d=>`<div class="entry"><div class="entrytop"><strong>${d}</strong><span>${fa(groups[d].n)} ساعت</span></div><div class="amount">${money(groups[d].m)}</div></div>`).join('')||'<div class="empty">برای این بازه هنوز ثبتی وجود ندارد.</div>';
 $('historyList').innerHTML=records.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(r=>`<div class="entry"><div class="entrytop"><strong>${r.date}</strong><span class="amount">${money(sum(r))}</span></div><div class="muted">${fa(count(r))} ساعت${r.note?' · '+esc(r.note):''}</div><div class="muted">${r.items.map(x=>money(x.price)).join('، ')}</div><div class="actions"><button class="secondary" onclick="editRecord(${r.id})">ویرایش</button><button class="danger" onclick="deleteRecord(${r.id})">حذف</button></div></div>`).join('')||'<div class="empty">هنوز سابقه‌ای ثبت نشده است.</div>';
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function addPriceRow(value=''){let div=document.createElement('div');div.className='itemrow';div.innerHTML='<input type="text" value="ساعت" disabled><input type="number" min="0" step="1000" placeholder="قیمت به تومان" class="itemprice"><button type="button" aria-label="حذف">×</button>';div.querySelector('button').onclick=()=>div.remove();div.querySelector('input.itemprice').value=value;$('items').appendChild(div)}
$('mode').onchange=()=>{let individual=$('mode').value==='individual';$('batchFields').classList.toggle('hidden',individual);$('individualFields').classList.toggle('hidden',!individual);if(individual&&!$('items').children.length)addPriceRow()};
$('addItem').onclick=()=>addPriceRow();
$('save').onclick=()=>{
 let items=[];
 if($('mode').value==='batch'){let q=+$('qty').value,price=+$('unitPrice').value;if(!Number.isInteger(q)||q<1||!Number.isFinite(price)||price<0){alert('تعداد و قیمت معتبر وارد کن.');return}items=Array.from({length:q},()=>({price}))}
 else{let vals=[...document.querySelectorAll('.itemprice')].map(x=>x.value);if(!vals.length||vals.some(v=>v===''||!Number.isFinite(+v)||+v<0)){alert('قیمت همه ساعت‌ها را درست وارد کن.');return}items=vals.map(v=>({price:+v}))}
 let rec={id:editing??Date.now(),date:$('date').value,items,note:$('note').value.trim()};
 if(!rec.date){alert('تاریخ را انتخاب کن.');return}
 if(editing!==null){records=records.filter(r=>r.id!==editing);editing=null}
 records.push(rec);persist();resetForm();alert('ثبت با موفقیت ذخیره شد.');
};
function resetForm(){$('date').value=today();$('qty').value='';$('unitPrice').value='';$('note').value='';$('items').innerHTML='';$('mode').value='batch';$('batchFields').classList.remove('hidden');$('individualFields').classList.add('hidden');$('save').textContent='ذخیره ثبت امروز'}
window.editRecord=id=>{let r=records.find(x=>x.id===id);if(!r)return;editing=id;$('date').value=r.date;$('note').value=r.note||'';$('mode').value='individual';$('mode').dispatchEvent(new Event('change'));$('items').innerHTML='';r.items.forEach(x=>addPriceRow(x.price));$('save').textContent='ذخیره تغییرات';document.querySelector('[data-tab="add"]').click();window.scrollTo({top:0,behavior:'smooth'})};
window.deleteRecord=id=>{if(confirm('این ثبت حذف شود؟')){records=records.filter(r=>r.id!==id);persist()}};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('active',x===b));['add','report','history'].forEach(id=>$(id).classList.toggle('hidden',id!==b.dataset.tab));render()});
$('period').onchange=render;
$('export').onclick=()=>{let blob=new Blob([JSON.stringify(records,null,2)],{type:'application/json'}),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download='پشتیبان-تعمیرات-ساعت.json';a.click();URL.revokeObjectURL(u)};
$('importFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let data=JSON.parse(await f.text());if(!Array.isArray(data)||data.some(r=>!r.date||!Array.isArray(r.items)))throw Error();if(confirm('اطلاعات فعلی با فایل پشتیبان جایگزین شود؟')){records=data;persist();alert('بازیابی انجام شد.')}}catch(_){alert('فایل پشتیبان معتبر نیست.')}e.target.value=''};
render();
