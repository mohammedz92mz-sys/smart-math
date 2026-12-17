/* SMART MATH · لوحة المعلم */
(function(){
const DEMO=!window.SMART_ADMIN_API;
const TOPICS=['الدالة الأسية','الدالة اللوغاريتمية','التزايد والتضاؤل'];
const CLASSES=['1204','1104','1105'];
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let token='';try{token=sessionStorage.getItem('sm_adm')||''}catch(_){}
const setToken=t=>{token=t;try{t?sessionStorage.setItem('sm_adm',t):sessionStorage.removeItem('sm_adm')}catch(_){}};

/* بيانات وهمية للتجربة قبل ربط السيرفر */
const D={q:[{row:2,v:['الدالة الأسية','السؤال 1','https://example.com/q1','https://example.com/s1','','','','','']},{row:3,v:['الدالة اللوغاريتمية','السؤال 1','https://example.com/q2','','','','','1204','']},{row:4,v:['التزايد والتضاؤل','السؤال 1','https://example.com/q3','','','','','','TRUE']}],
 t:{ann:[['🏆 المقين التجريبي 472: السبت 19.12','TRUE','مهم','2026-12-19',''],['بجروت 472: الثلاثاء 12.1.2027','TRUE','عادي','2027-01-12','']],cd:[['امتحان المقين – صف 1204','2026-12-20','08:00','eˣ · ln x','فيروزي','TRUE']],honor:[['تحدّي السؤال 6','1','ملكة التحدّي','طالبة تجريبية','1204','أدق حل','11','TRUE']]},
 subs:[{row:2,at:'2026-12-19 15:42',name:'طالبة تجريبية',cls:'1204',q:'الدالة الأسية - مقين تجريبي 472',img:'x',email:'student@example.com',grade:'',notes:'',sent:''},{row:3,at:'2026-12-19 16:10',name:'طالب تجريبي',cls:'1204',q:'الدالة الأسية - مقين تجريبي 472',img:'x',email:'student2@example.com',grade:'88',notes:'انتبه لمجال التعريف',sent:'2026-12-19 18:00'}],
 roster:[['طالبة تجريبية','1204'],['طالب تجريبي','1204'],['طالبة لم تسلّم','1204']],
 forum:{posts:[{row:2,id:'P1',at:'2026-12-17',name:'طالب',cls:'1204',topic:'الدالة الأسية',text:'أستاذ، كيف نجد خط التقارب؟',on:true,img:'',ok:false}],replies:[],msgs:[{at:'2026-12-16',name:'طالبة',cls:'1204',q:'سؤال عام',text:'لم أفهم البند ب'}]}};
function mock(op,d){const c=x=>JSON.parse(JSON.stringify(x));switch(op){
 case'login':return{token:'demo'};
 case'qList':return c(D.q);
 case'qSave':if(d.row)D.q.find(x=>x.row==d.row).v=d.v;else D.q.push({row:Math.max(1,...D.q.map(x=>x.row))+1,v:d.v});return{};
 case'qDelete':D.q=D.q.filter(x=>x.row!=d.row);return{};
 case'upload':return{url:'https://drive.google.com/file/d/demo/view'};
 case'tableGet':return c(D.t[d.k]);
 case'tableSave':D.t[d.k]=c(d.rows);return{};
 case'subsList':return c(D.subs);
 case'subImage':{const cv=document.createElement('canvas');cv.width=600;cv.height=420;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,420);g.fillStyle='#234';g.font='26px sans-serif';g.textAlign='center';g.fillText('هنا تظهر صورة حلّ الطالب',300,210);return{src:cv.toDataURL('image/jpeg')}}
 case'subGrade':{const s=D.subs.find(x=>x.row==d.row);s.grade=d.grade;s.notes=d.notes;if(d.send)s.sent='الآن (تجربة)';return{sent:s.sent}}
 case'aiSuggest':return{text:'(مثال تجريبي)\nالعلامة المقترحة: 84\nالمشتقة صحيحة والنقاط القصوى صحيحة. في البند ج نسيت مجال التعريف، راجعه.'};
 case'rosterGet':return c(D.roster);
 case'rosterSave':D.roster=c(d.rows);return{};
 case'forumList':return c(D.forum);
 case'forumSet':{const a=D.forum[d.kind=='reply'?'replies':'posts'].find(x=>x.row==d.row);a[d.field]=d.value;return{}}
 case'forumReply':D.forum.replies.push({row:D.forum.replies.length+2,post:d.post,id:'R'+Date.now(),at:'الآن',name:'أ. محمد زيدان',text:d.text,on:true,img:'',ok:false});return{};
 case'stats':return{visits:[['2026-12-14','54'],['2026-12-15','61'],['2026-12-16','47'],['2026-12-17','90']],top:[['الدالة الأسية - السؤال 6',11],['الدالة اللوغاريتمية - السؤال 2',4]]};
 default:return{}}}

async function api(op,d){
 d=d||{};
 if(DEMO){await new Promise(r=>setTimeout(r,120));return mock(op,d)}
 let r;
 try{r=await (await fetch(window.SMART_ADMIN_API,{method:'POST',body:JSON.stringify({fn:'admin',args:[Object.assign({},d,{op,token})]})})).json()}
 catch(_){throw new Error('لا يوجد اتصال بالسيرفر. جرّب مرة أخرى.')}
 const x=r&&r.ok&&r.result;
 if(!x)throw new Error('لوحة المعلم لسا مش مفعّلة على السيرفر.');
 if(!x.ok){if(x.auth){setToken('');close_();openLogin()}throw new Error(x.error)}
 return x.data;
}

const css=`
#tBtn{position:absolute;left:10px;top:calc(8px + env(safe-area-inset-top,0px));z-index:9990;display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border-radius:50%;font-size:15px!important;border:1px solid rgba(255,255,255,.35);background:rgba(7,60,66,.82);color:#fff;font:600 11.5px/1 "IBM Plex Sans Arabic","Noto Kufi Arabic",sans-serif;cursor:pointer;backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.2)}
#tOv{position:fixed;inset:0;z-index:10000;display:none;background:rgba(6,20,30,.55);direction:rtl;font:15px/1.6 "IBM Plex Sans Arabic",system-ui,sans-serif;color:#17303a}
#tOv.on{display:flex;align-items:center;justify-content:center}
#tOv *{box-sizing:border-box}
.tLog{background:#fff;border-radius:20px;padding:24px 20px;width:min(340px,92vw);display:grid;gap:12px}
.tLog h3{margin:0;text-align:center;font-size:19px}
.tP{background:#f2f6f7;width:min(860px,100%);height:100%;display:flex;flex-direction:column}
.tH{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0b5c64;color:#fff;padding-top:calc(10px + env(safe-area-inset-top,0px))}
.tH b{flex:1;font-size:16px}
.tH button{background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:10px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}
.tT{display:flex;gap:6px;overflow-x:auto;padding:10px 10px 4px;scrollbar-width:none}
.tT button{flex:none;border:0;border-radius:999px;padding:8px 14px;background:#fff;color:#33505a;font:600 13px/1 inherit;cursor:pointer}
.tT button.on{background:#8e1b45;color:#fff}
.tB{flex:1;overflow-y:auto;padding:10px 12px 40px;display:flex;flex-direction:column;gap:10px}
.tC{background:#fff;border-radius:16px;padding:12px;display:grid;gap:10px;box-shadow:0 1px 4px rgba(10,40,50,.07)}
.tC h4{margin:0;font-size:15px}
.tC small{color:#5d747c}
#tOv input,#tOv select,#tOv textarea{width:100%;border:1px solid #cfdcdf;border-radius:11px;padding:10px;font:16px/1.4 inherit;font-family:inherit;background:#fff;color:#17303a;min-width:0}
#tOv textarea{min-height:88px;resize:vertical}
#tOv input[type=checkbox]{width:20px;height:20px;padding:0}
#tOv label{display:grid;gap:5px;font-size:13px;color:#4a626a}
#tOv label.in{display:flex;align-items:center;gap:8px}
.tbtn{border:0;border-radius:12px;padding:11px 14px;font:600 14px/1 inherit;cursor:pointer;background:#0b5c64;color:#fff}
.tbtn.s{background:#e6eef0;color:#24434d}.tbtn.r{background:#fbe9ee;color:#8e1b45}.tbtn.g{background:#8e1b45}
.tbtn:disabled{opacity:.5}
.tR{display:flex;gap:8px;flex-wrap:wrap}.tR>*{flex:1}
.tTag{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;background:#e6eef0;margin-inline-start:4px}
.tTag.r{background:#fbe9ee;color:#8e1b45}.tTag.g{background:#dff2e6;color:#1d6b3c}
.tMsg{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:10010;background:#17303a;color:#fff;border-radius:12px;padding:10px 16px;font:14px/1.5 "IBM Plex Sans Arabic",sans-serif;direction:rtl;max-width:90vw;text-align:center}
.tDemo{background:#fff3c4;color:#6b5200;font-size:12.5px;text-align:center;padding:6px 10px}
.tImg{width:100%;border-radius:12px;border:1px solid #dde7e9}
.tBar{display:flex;align-items:center;gap:8px;font-size:12.5px}.tBar i{height:10px;border-radius:6px;background:#0b5c64;min-width:4px}
`;
let ov,body,tab='q';
function toast(m){const e=document.createElement('div');e.className='tMsg';e.textContent=m;document.body.appendChild(e);setTimeout(()=>e.remove(),3500)}
function el(h){const e=document.createElement('div');e.innerHTML=h;return e.firstElementChild}
function act(btn,fn){btn.addEventListener('click',async()=>{btn.disabled=true;try{await fn()}catch(e){toast(e.message||'حدث خطأ')}btn.disabled=false})}
function close_(){ov.classList.remove('on');ov.innerHTML='';document.body.style.overflow=''}
function openLogin(){
 ov.innerHTML=`<form class="tLog"><h3>👨‍🏫 دخول المعلم</h3>${DEMO?'<div class="tDemo">نسخة تجربة: اضغط «دخول» بدون كتابة أي شيء</div>':''}
 <label>اسم المستخدم<input id="tU" autocomplete="username"></label>
 <label>كلمة المرور<input id="tW" type="password" autocomplete="current-password"></label>
 <button class="tbtn" id="tGo">دخول</button><button type="button" class="tbtn s" id="tNo">إلغاء</button></form>`;
 ov.classList.add('on');
 $('#tNo',ov).onclick=close_;
 $('form',ov).onsubmit=async e=>{e.preventDefault();const b=$('#tGo',ov);b.disabled=true;
  try{const r=await api('login',{user:$('#tU',ov).value,pass:$('#tW',ov).value});setToken(r.token);openPanel();deco()}catch(x){toast(x.message);b.disabled=false}};
}
const TABS=[['q','📚 الأسئلة'],['ch','⏱️ تحدي / امتحان'],['subs','📥 الحلول والتصحيح'],['miss','🔔 مين ما سلّم'],['ann','📢 الإعلانات'],['cd','⏳ العد التنازلي'],['honor','🏆 لوحة الشرف'],['forum','💬 المنتدى والرسائل'],['stats','📊 إحصائيات']];
function openPanel(t0){
 if(t0)tab=t0;
 document.body.style.overflow='hidden';
 ov.innerHTML=`<div class="tP"><div class="tH"><b>لوحة المعلم</b><button id="tOut">خروج</button><button id="tX">✕ الموقع</button></div>${DEMO?'<div class="tDemo">نسخة تجربة: البيانات وهمية، ولا يُحفظ أو يُرسل أي شيء</div>':''}
 <div class="tT">${TABS.map(t=>`<button data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="tB"></div></div>`;
 ov.classList.add('on');body=$('.tB',ov);
 $('#tX',ov).onclick=()=>{close_();RC=0;deco()};
 $('#tOut',ov).onclick=()=>{api('logout').catch(()=>{});setToken('');close_();deco()};
 ov.querySelectorAll('.tT button').forEach(b=>b.onclick=()=>go(b.dataset.t));
 go(tab);
}
let seq=0;
async function go(t){tab=t;const my=++seq;
 ov.querySelectorAll('.tT button').forEach(b=>b.classList.toggle('on',b.dataset.t==t));
 body.innerHTML='<div class="tC">جارٍ التحميل…</div>';
 try{const f=document.createElement('div');f.style.display='contents';await V[t](f);if(my!=seq)return;body.innerHTML='';body.appendChild(f)}
 catch(e){if(my==seq&&body)body.innerHTML='<div class="tC">'+esc(e.message)+'</div>'}
}
function readFile(f){return new Promise((ok,no)=>{if(f.size>15e6)return no(new Error('الملف كبير جدًا (الحد 15MB).'));const r=new FileReader();r.onload=()=>ok({name:f.name,mime:f.type,b64:String(r.result).split(',')[1]});r.onerror=()=>no(new Error('تعذّرت قراءة الملف'));r.readAsDataURL(f)})}
const toLocal=s=>s?String(s).replace(' ','T').slice(0,16):'';
const fromLocal=s=>s?s.replace('T',' '):'';
function qForm(item,isCh,done,topic){
 const v=item?item.v.slice():[topic||'الدالة الأسية','','','','','','','',''];
 const cls=(v[7]||'').split(/[,،\s]+/).filter(Boolean);
 const e=el(`<div class="tC"><h4>${item?'تعديل':isCh?'تحدي أو امتحان تجريبي جديد':'سؤال جديد'}</h4>
 <label>الموضوع<select id="a">${TOPICS.map(t=>`<option ${t==v[0]?'selected':''}>${t}</option>`).join('')}</select></label>
 <label>العنوان<input id="b" value="${esc(v[1])}" placeholder="${isCh?'مثلاً: تحدي 3 أو مقين تجريبي 2':'مثلاً: السؤال 7'}"></label>
 <label>ملف السؤال: ارفع ملف<input id="cf" type="file" accept=".pdf,.doc,.docx,image/*"></label>
 <label>أو ألصق رابط<input id="c" dir="ltr" value="${esc(v[2])}"></label>
 <label>ملف الحل: ارفع ملف<input id="df" type="file" accept=".pdf,.doc,.docx,image/*"></label>
 <label>أو ألصق رابط<input id="d" dir="ltr" value="${esc(v[3])}"></label>
 ${isCh?`<label>يفتح<input id="e" type="datetime-local" value="${toLocal(v[4])}"></label><label>يسكّر<input id="f" type="datetime-local" value="${toLocal(v[5])}"></label>
 <label>الاسم على البطاقة<input id="g" value="${esc(v[6])}" placeholder="للامتحان اكتب كلمة المقين في الاسم"></label><small>الحل بيظهر للطلاب لحاله بعد وقت الإغلاق.</small>`:''}
 <div><small>مين يشوفه؟ بدون اختيار = الكل</small><div class="tR">${CLASSES.map(c=>`<label class="in"><input type="checkbox" value="${c}" ${cls.includes(c)?'checked':''}> ${c}</label>`).join('')}</div></div>
 <label class="in"><input type="checkbox" id="h" ${String(v[8]).toUpperCase()=='TRUE'?'checked':''}> مخفي عن الطلاب</label>
 <div class="tR"><button class="tbtn" id="ok">حفظ</button><button class="tbtn s" id="no">إلغاء</button></div></div>`);
 $('#no',e).onclick=done;
 act($('#ok',e),async()=>{
  let q=$('#c',e).value.trim(),s=$('#d',e).value.trim();
  if(!$('#b',e).value.trim())throw new Error('اكتب العنوان.');
  let op='',cl='',ch='';
  if(isCh){op=fromLocal($('#e',e).value);cl=fromLocal($('#f',e).value);ch=$('#g',e).value.trim();
   if(!op||!cl)throw new Error('اختر وقت الفتح ووقت الإغلاق.');
   if(cl<=op)throw new Error('وقت الإغلاق لازم يكون بعد وقت الفتح.');}
  for(const [id,set] of [['#cf',u=>q=u],['#df',u=>s=u]]){const f=$(id,e).files[0];if(f){toast('جارٍ رفع الملف…');set((await api('upload',await readFile(f))).url)}}
  const picked=[...e.querySelectorAll('.tR input[type=checkbox]:checked')].map(x=>x.value).join(',');
  await api('qSave',{row:item?item.row:0,expect:item?item.v[1]:'',v:[$('#a',e).value,$('#b',e).value.trim(),q,s,op,cl,ch,picked,$('#h',e).checked?'TRUE':'']});
  toast('تم الحفظ ✓');done();});
 return e;
}
async function qView(f,isCh){
 const rows=(await api('qList')).filter(r=>!!r.v[4]==isCh);
 const add=el(`<button class="tbtn g">${isCh?'+ إضافة تحدي أو امتحان تجريبي':'+ إضافة سؤال'}</button>`);
 const edit=x=>{body.innerHTML='';body.appendChild(qForm(x,isCh,()=>go(tab)));body.scrollTop=0};
 add.onclick=()=>edit(null);f.appendChild(add);
 if(!rows.length)f.appendChild(el('<div class="tC">لا يوجد شيء هنا بعد.</div>'));
 rows.forEach(r=>{const hid=String(r.v[8]).toUpperCase()=='TRUE';
  const c=el(`<div class="tC"><div><b>${esc(r.v[1])}</b> <span class="tTag">${esc(r.v[0])}</span>${hid?'<span class="tTag r">مخفي</span>':''}${r.v[7]?`<span class="tTag g">صف ${esc(r.v[7])}</span>`:''}
  ${isCh?`<br><small>يفتح <bdi dir="ltr">${esc(r.v[4])}</bdi> · يسكّر <bdi dir="ltr">${esc(r.v[5])}</bdi></small>`:''}
  <br><small>${r.v[2]?'✓ ملف السؤال':'✗ بدون ملف سؤال'} · ${r.v[3]?'✓ ملف الحل':'✗ بدون ملف حل'}</small></div>
  <div class="tR"><button class="tbtn s" data-a="e">تعديل</button><button class="tbtn s" data-a="h">${hid?'إظهار':'إخفاء'}</button><button class="tbtn r" data-a="d">حذف</button></div></div>`);
  $('[data-a=e]',c).onclick=()=>edit(r);
  act($('[data-a=h]',c),async()=>{const v=r.v.slice();v[8]=hid?'':'TRUE';await api('qSave',{row:r.row,expect:r.v[1],v});go(tab)});
  act($('[data-a=d]',c),async()=>{if(!confirm('حذف «'+r.v[1]+'»؟ لا يمكن التراجع.'))return;await api('qDelete',{row:r.row,expect:r.v[1]});go(tab)});
  f.appendChild(c)});
}
function tableView(k,cols,blank,note){return async f=>{
 const rows=await api('tableGet',{k});
 if(note)f.appendChild(el(`<div class="tC"><small>${note}</small></div>`));
 const list=el('<div style="display:contents"></div>');f.appendChild(list);
 const addRow=v=>{const c=el('<div class="tC"></div>');
  cols.forEach((col,i)=>{const [name,type,opts]=col,x=v[i]||'';let h;
   if(type=='bool')h=`<label class="in"><input type="checkbox" data-i="${i}" ${String(x).toUpperCase()=='TRUE'?'checked':''}> ${name}</label>`;
   else if(type=='sel')h=`<label>${name}<select data-i="${i}">${[...new Set(opts.concat(x?[x]:[]))].map(o=>`<option ${o==x?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
   else h=`<label>${name}<input data-i="${i}" type="${type}" value="${esc(x)}"></label>`;
   c.insertAdjacentHTML('beforeend',h)});
  const del=el('<button class="tbtn r">حذف</button>');del.onclick=()=>c.remove();c.appendChild(del);list.appendChild(c)};
 rows.forEach(addRow);
 const bar=el('<div class="tR"><button class="tbtn s">+ إضافة</button><button class="tbtn">حفظ التغييرات</button></div>');
 bar.children[0].onclick=()=>addRow(blank);
 act(bar.children[1],async()=>{
  const out=[...list.children].map(c=>cols.map((col,i)=>{const n=$(`[data-i="${i}"]`,c);return col[1]=='bool'?(n.checked?'TRUE':'FALSE'):n.value.trim()})).filter(r=>r[0]);
  await api('tableSave',{k,rows:out});toast('تم الحفظ ✓ (يظهر للطلاب خلال دقيقة)')});
 f.appendChild(bar);
}}
function certificate(name,title){return new Promise(ok=>{
 const W=1400,H=990;
 const draw=img=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fffdf6';g.fillRect(0,0,W,H);g.strokeStyle='#0b5c64';g.lineWidth=18;g.strokeRect(30,30,W-60,H-60);g.strokeStyle='#d4a72c';g.lineWidth=5;g.strokeRect(62,62,W-124,H-124);
  if(img){const w=230,h=w*img.height/img.width;g.drawImage(img,(W-w)/2,100,w,h)}
  g.textAlign='center';g.direction='rtl';const t=(s,y,font,col)=>{g.font=font;g.fillStyle=col;g.fillText(s,W/2,y,W-220)};
  t('المدرسة الثانوية أورط الهواشلة',370,'600 38px sans-serif','#0b5c64');
  t('شهادة تميّز 🏆',475,'800 84px sans-serif','#8e1b45');
  t('تُمنح هذه الشهادة بكل فخر لـ',570,'400 38px sans-serif','#41565d');
  t(name,670,'800 76px sans-serif','#17303a');
  t('تقديرًا للتميّز في: '+title,760,'500 38px sans-serif','#41565d');
  t('أستاذ الرياضيات: محمد زيدان   ·   SMART MATH',880,'500 32px sans-serif','#0b5c64');
  let u;try{u=cv.toDataURL('image/png')}catch(_){if(img)return draw(null);u=''}ok(u)};
 const im=new Image();im.onload=()=>draw(im);im.onerror=()=>draw(null);im.src='school-logo.png';})}
function subCard(s){
 const c=el(`<div class="tC"><div><b>${esc(s.name)}</b> <span class="tTag">${esc(s.cls)}</span>${s.sent?'<span class="tTag g">✓ أُرسلت</span>':s.grade?'<span class="tTag">محفوظة</span>':'<span class="tTag r">لم تُصحَّح</span>'}
 <br><small>${esc(s.q)} · <bdi dir="ltr">${esc(s.at)}</bdi></small><br><small dir="ltr">${esc(s.email)}</small></div>
 <button class="tbtn s" data-a="open">فتح وتصحيح</button></div>`);
 $('[data-a=open]',c).onclick=()=>{
  body.innerHTML='';const e=el(`<div class="tC"><h4>${esc(s.name)} · ${esc(s.q)}</h4>
  ${s.img?'<div id="ph"><small>جارٍ تحميل صورة الحل…</small></div>':'<small>لا توجد صورة</small>'}
  <label>العلامة<input id="gr" inputmode="numeric" value="${esc(s.grade)}" placeholder="من 100"></label>
  <label>ملاحظاتك للطالب<textarea id="nt">${esc(s.notes)}</textarea></label>
  <label class="in"><input type="checkbox" id="ce"> أرفق شهادة تميّز</label>
  <div class="tR"><button class="tbtn g" id="send">📨 ابعث للطالب</button><button class="tbtn" id="save">حفظ بدون إرسال</button></div>
  <div class="tR"><button class="tbtn s" id="dl">🏅 نزّل الشهادة</button><button class="tbtn s" id="back">رجوع</button></div>
  <h4>🤖 تصحيح أولي</h4><label>الحل النموذجي أو تعليماتك (اختياري)<textarea id="key"></textarea></label>
  <button class="tbtn s" id="ai">اقترح علامة وملاحظات</button><div id="aiOut" style="white-space:pre-wrap;font-size:14px"></div></div>`);
  body.appendChild(e);body.scrollTop=0;
  if(s.img)api('subImage',{row:s.row}).then(r=>{const im=new Image();im.className='tImg';im.src=r.src;$('#ph',e).replaceChildren(im)}).catch(x=>{$('#ph',e).textContent=x.message});
  $('#back',e).onclick=()=>go('subs');
  const save=async send=>{const grade=$('#gr',e).value.trim();
   if(send&&!grade&&!$('#nt',e).value.trim())throw new Error('اكتب علامة أو ملاحظة أولاً.');
   if(send&&!confirm('إرسال العلامة '+(grade||'—')+' إلى '+s.email+'؟'))return;
   await api('subGrade',{row:s.row,expect:s.name,grade,notes:$('#nt',e).value.trim(),send,cert:send&&$('#ce',e).checked?await certificate(s.name,s.q):''});
   toast(send?'انبعتت للطالب ✓':'تم الحفظ ✓');go('subs')};
  act($('#send',e),()=>save(true));act($('#save',e),()=>save(false));
  act($('#dl',e),async()=>{const u=await certificate(s.name,s.q);if(!u)throw new Error('تعذّر تجهيز الشهادة.');const a=document.createElement('a');a.href=u;a.download='certificate.png';a.click()});
  act($('#ai',e),async()=>{if(!confirm('صورة الحل بتنبعت لخدمة Gemini من Google (بدون اسم الطالب وإيميله من الجدول). نكمل؟'))return;
   $('#aiOut',e).textContent='يقرأ الحل…';try{$('#aiOut',e).textContent=(await api('aiSuggest',{row:s.row,key:$('#key',e).value})).text}catch(x){$('#aiOut',e).textContent='';throw x}});
 };
 return c;
}
const V={
 q:f=>qView(f,false),
 ch:f=>qView(f,true),
 subs:async f=>{
  const all=await api('subsList');
  const qs=[...new Set(all.map(s=>s.q))];
  const top=el(`<div class="tC"><label>اعرض<select><option value="">كل التسليمات (${all.length})</option>${qs.map(q=>`<option>${esc(q)}</option>`).join('')}</select></label></div>`);
  const list=el('<div style="display:contents"></div>');
  const draw=()=>{const v=$('select',top).value;list.replaceChildren(...all.filter(s=>!v||s.q==v).reverse().map(subCard));if(!all.length)list.appendChild(el('<div class="tC">ما في تسليمات بعد.</div>'))};
  $('select',top).onchange=draw;f.append(top,list);draw();},
 miss:async f=>{
  const [ros,subs]=await Promise.all([api('rosterGet'),api('subsList')]);
  const qs=[...new Set(subs.map(s=>s.q))].reverse();
  const e=el(`<div class="tC"><label>السؤال أو الامتحان<select id="qq">${qs.map(q=>`<option>${esc(q)}</option>`).join('')||'<option value="">لا توجد تسليمات بعد</option>'}</select></label>
  <label>الصف<select id="cc"><option value="">كل الصفوف</option>${CLASSES.map(c=>`<option>${c}</option>`).join('')}</select></label><div id="out"></div></div>`);
  const norm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
  const draw=()=>{const q=$('#qq',e).value,c=$('#cc',e).value,done=new Set(subs.filter(s=>s.q==q).map(s=>norm(s.name)));
   const m=ros.filter(r=>(!c||r[1]==c)&&!done.has(norm(r[0])));
   const msg='أعزائي الطلاب، لسا بستنى حلولكم'+(q?' لـ «'+q+'»':'')+' 💪\nابعثوها من هون:\nhttps://mohammedz92mz-sys.github.io/smart-math/\nأستاذكم، محمد زيدان';
   $('#out',e).innerHTML=(ros.length?`<p><b>ما سلّموا (${m.length}):</b><br>${m.map(r=>esc(r[0])+' <span class="tTag">'+esc(r[1])+'</span>').join('<br>')||'الكل سلّم 🎉'}</p><small>المطابقة حسب الاسم، فإذا طالب كتب اسمه بشكل مختلف راجع تسليمه.</small>`:'<p>أضف قائمة طلابك تحت أولاً.</p>')+`<p><a class="tbtn" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">📲 تذكير عالوتساب</a></p>`};
  $('#qq',e).onchange=$('#cc',e).onchange=draw;draw();f.appendChild(e);
  const r=el(`<div class="tC"><h4>قائمة الطلاب</h4><label>طالب بكل سطر: الاسم، الصف<textarea style="min-height:140px">${esc(ros.map(x=>x.join('، ')).join('\n'))}</textarea></label><button class="tbtn">حفظ القائمة</button></div>`);
  act($('button',r),async()=>{const rows=$('textarea',r).value.split('\n').map(l=>l.split(/[,،]/).map(x=>x.trim())).filter(x=>x[0]).map(x=>[x[0],x[1]||'']);await api('rosterSave',{rows});toast('تم الحفظ ✓');go('miss')});
  f.appendChild(r);},
 ann:tableView('ann',[['نص الإعلان','text'],['يظهر للطلاب','bool'],['النوع','sel',['عادي','مهم']],['ينتهي في (اختياري)','date'],['رابط (اختياري)','text']],['','TRUE','عادي','','']),
 cd:tableView('cd',[['العنوان','text'],['التاريخ','date'],['الساعة','time'],['تفاصيل','text'],['اللون','sel',['فيروزي','ذهبي']],['يظهر للطلاب','bool']],['','','08:00','','فيروزي','TRUE']),
 honor:tableView('honor',[['عنوان التحدي','text'],['المرتبة','sel',['1','2','3']],['اللقب','text'],['الاسم','text'],['الصف','sel',CLASSES],['سبب التميّز','text'],['عدد المشاركات','text'],['يظهر للطلاب','bool']],['','1','','','1204','','','FALSE'],'ولا اسم بيظهر للطلاب قبل ما تعلّم «يظهر للطلاب» وتحفظ.'),
 forum:async f=>{
  const d=await api('forumList');
  f.appendChild(el(`<h4 style="margin:4px">💬 منشورات الطلاب (${d.posts.length})</h4>`));
  const item=(x,kind)=>{const c=el(`<div class="tC" ${kind=='reply'?'style="margin-inline-start:18px"':''}><div><b>${esc(x.name)}</b> <small>${esc(x.at)}</small>${x.on?'':'<span class="tTag r">مخفي</span>'}<div style="white-space:pre-wrap">${esc(x.text)}</div></div>
   <div class="tR"><button class="tbtn ${x.on?'r':'s'}" data-a="on">${x.on?'إخفاء':'إظهار'}</button>${x.img?`<button class="tbtn s" data-a="ok">${x.ok?'إخفاء الصورة':'الموافقة على الصورة'}</button>`:''}${kind=='post'?'<button class="tbtn" data-a="re">ردّ</button>':''}</div></div>`);
   act($('[data-a=on]',c),async()=>{await api('forumSet',{kind,row:x.row,expect:x.id,field:'on',value:!x.on});go('forum')});
   if(x.img)act($('[data-a=ok]',c),async()=>{await api('forumSet',{kind,row:x.row,expect:x.id,field:'ok',value:!x.ok});go('forum')});
   if(kind=='post')$('[data-a=re]',c).onclick=()=>{if($('textarea',c))return;const b=el('<div style="display:grid;gap:8px"><textarea placeholder="ردّك كمعلم…"></textarea><button class="tbtn g">نشر الرد</button></div>');act($('button',b),async()=>{await api('forumReply',{post:x.id,text:$('textarea',b).value});toast('انتشر الرد ✓');go('forum')});c.appendChild(b)};
   f.appendChild(c)};
  d.posts.slice().reverse().forEach(p=>{item(p,'post');d.replies.filter(r=>r.post==p.id).forEach(r=>item(r,'reply'))});
  f.appendChild(el(`<h4 style="margin:12px 4px 4px">✉️ رسائل «اسأل المعلم» (${d.msgs.length})</h4>`));
  d.msgs.slice().reverse().forEach(m=>f.appendChild(el(`<div class="tC"><div><b>${esc(m.name)}</b> <span class="tTag">${esc(m.cls)}</span> <small>${esc(m.at)}</small><br><small>${esc(m.q)}</small><div style="white-space:pre-wrap">${esc(m.text)}</div></div></div>`)));},
 stats:async f=>{
  const d=await api('stats');
  const bars=(rows)=>{const mx=Math.max(1,...rows.map(r=>+r[1]||0));return rows.map(r=>`<div><small>${esc(r[0])}</small><div class="tBar"><i style="width:${(+r[1]||0)/mx*80}%"></i>${esc(r[1])}</div></div>`).join('')||'<small>لا توجد بيانات بعد</small>'};
  f.appendChild(el(`<div class="tC"><h4>👀 الزيارات باليوم</h4>${bars(d.visits)}</div>`));
  f.appendChild(el(`<div class="tC"><h4>✅ أكثر أسئلة انحلت</h4>${bars(d.top)}</div>`));}
};

/* ---------- أزرار المعلم داخل الموقع (تظهر فقط عند تسجيل الدخول) ---------- */
const INL=`
.tCtl{position:absolute;top:6px;left:6px;z-index:6;display:flex;gap:4px;direction:ltr}
.tCtl button{width:30px;height:30px;border:0;border-radius:9px;background:rgba(255,255,255,.92);color:#24434d;font-size:15px;line-height:1;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.25);padding:0;opacity:.85}
.tCtl button:hover{opacity:1;transform:scale(1.08)}
.tAddRow{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:2px}
.tAdd{border:2px dashed #8e1b45;background:rgba(142,27,69,.06);color:#8e1b45;border-radius:14px;padding:11px 16px;font:700 14px/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer}
.tAdd.s{border-color:#0b5c64;color:#0b5c64;background:rgba(11,92,100,.06)}
.tAdd:hover{background:rgba(142,27,69,.14)}
.tEdit{position:absolute;z-index:6;left:8px;top:8px;display:flex;gap:4px;direction:ltr}
.tEdit button{height:28px;border:0;border-radius:9px;background:rgba(255,255,255,.92);color:#24434d;font:600 12px/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer;padding:0 9px;box-shadow:0 1px 4px rgba(0,0,0,.25)}
`;
let RC=0,RT=0,deT=0,obs;
const SX=()=>window.SM_X||{secs:()=>[],bySec:()=>[],chalTop:()=>false};
const SEC_=()=>SX().secs();
async function rowsFresh(){if(RC&&Date.now()-RT<20000)return RC;RC=await api('qList');RT=Date.now();return RC}
function modal(title,node,after){
 document.body.style.overflow='hidden';
 ov.innerHTML=`<div class="tP"><div class="tH"><b>${esc(title)}</b><button id="tX3">✕ إغلاق</button></div><div class="tB"></div></div>`;
 ov.classList.add('on');body=$('.tB',ov);body.appendChild(node);
 $('#tX3',ov).onclick=()=>{close_()};
}
function refreshSite(){RC=0;close_();try{window.SM_RELOAD&&window.SM_RELOAD()}catch(_){}setTimeout(deco,600)}
function openForm(item,isCh,topic){modal(item?'تعديل':isCh?'تحدي أو امتحان جديد':'سؤال جديد',qForm(item,isCh,()=>{refreshSite()},topic))}
function ctl(r){
 const hid=String(r.v[8]).toUpperCase()=='TRUE',isCh=!!r.v[4];
 const c=el(`<div class="tCtl"><button data-a="e" title="تعديل">✏️</button><button data-a="h" title="${hid?'إظهار':'إخفاء عن الطلاب'}">${hid?'🙈':'👁'}</button><button data-a="d" title="حذف">🗑</button></div>`);
 c.onclick=e=>e.stopPropagation();
 $('[data-a=e]',c).onclick=()=>openForm(r,isCh);
 act($('[data-a=h]',c),async()=>{const v=r.v.slice();v[8]=hid?'':'TRUE';await api('qSave',{row:r.row,expect:r.v[1],v});toast(hid?'صار ظاهرًا للطلاب':'أُخفي عن الطلاب (يمكن إظهاره من لوحة المعلم ← الأسئلة)');RC=0;try{window.SM_RELOAD&&window.SM_RELOAD()}catch(_){}setTimeout(deco,600)});
 act($('[data-a=d]',c),async()=>{
  if(!confirm('حذف «'+r.v[1]+'» نهائيًا؟'))return;
  if(!confirm('تأكيد أخير: لا يمكن التراجع عن حذف «'+r.v[1]+'».'))return;
  await api('qDelete',{row:r.row,expect:r.v[1]});toast('تم الحذف');RC=0;try{window.SM_RELOAD&&window.SM_RELOAD()}catch(_){}setTimeout(deco,600)});
 return c;
}
function clean(){document.querySelectorAll('.tCtl,.tAddRow,.tEdit').forEach(n=>n.remove())}
async function deco(){
 if(obs)obs.disconnect();
 try{
  clean();
  if(!token){return}
  let rows;try{rows=await rowsFresh()}catch(_){return}
  if(!token)return;
  const byKey={};rows.forEach(r=>{byKey[r.v[0].trim()+'|'+r.v[1].trim()]=r});
  const lay=(card,r)=>{if(!card||!r)return;if(getComputedStyle(card).position==='static')card.style.position='relative';card.appendChild(ctl(r))};
  const top=[];
  SEC_().forEach(S=>{
   const all=SX().bySec(S.id),rest=all.filter(q=>!SX().chalTop(q));
   all.filter(q=>SX().chalTop(q)).forEach(q=>top.push([S,q]));
   const box=document.getElementById('cards-'+S.id);if(!box)return;
   const cards=[...box.children].filter(n=>n.tagName==='ARTICLE');
   if(cards.length===rest.length)cards.forEach((c,i)=>lay(c,byKey[S.name+'|'+rest[i].t]));
   const hidden=rows.filter(r=>r.v[0].trim()===S.name&&String(r.v[8]).toUpperCase()=='TRUE').length;
   const bar=el(`<div class="tAddRow"><button class="tAdd" data-k="q">＋ إضافة سؤال في «${esc(S.name)}»</button><button class="tAdd s" data-k="c">⏱️ ＋ تحدي أو امتحان</button>${hidden?`<button class="tAdd s" data-k="v">👁 المخفية (${hidden})</button>`:''}</div>`);
   $('[data-k=q]',bar).onclick=()=>openForm(null,false,S.name);
   $('[data-k=c]',bar).onclick=()=>openForm(null,true,S.name);
   const v=$('[data-k=v]',bar);if(v)v.onclick=()=>openPanel('q');
   box.appendChild(bar);
  });
  const tc=document.getElementById('chalTopCard');
  if(tc){const cards=[...tc.children].filter(n=>n.tagName==='ARTICLE');if(cards.length===top.length)cards.forEach((c,i)=>lay(c,byKey[top[i][0].name+'|'+top[i][1].t]))}
  const ab=document.getElementById('annBar');
  if(ab){ab.style.position='relative';const e=el('<div class="tEdit"><button>✏️ الإعلانات</button></div>');e.onclick=()=>openPanel('ann');ab.appendChild(e)}
  const cd=document.getElementById('countdown');
  if(cd){if(getComputedStyle(cd).position==='static')cd.style.position='relative';const e=el('<div class="tEdit"><button>✏️ العد التنازلي</button></div>');e.onclick=()=>openPanel('cd');cd.appendChild(e)}
 }finally{
  if(!obs)obs=new MutationObserver(()=>{if(!token)return;clearTimeout(deT);deT=setTimeout(deco,400)});
  const ids=['sections','chalTopCard'].concat(SEC_().map(S=>'cards-'+S.id));
  ids.forEach(i=>{const n=document.getElementById(i);n&&obs.observe(n,{childList:true})});
 }
}
document.addEventListener('DOMContentLoaded',()=>{
 const st=document.createElement('style');st.textContent=css+INL;document.head.appendChild(st);
 ov=document.createElement('div');ov.id='tOv';document.body.appendChild(ov);
 const b=el('<button id="tBtn" type="button" aria-label="دخول المعلم">🔐</button>');
 b.onclick=()=>token?openPanel():openLogin();
 document.body.appendChild(b);
 if(token)setTimeout(deco,1200);
});
})();
