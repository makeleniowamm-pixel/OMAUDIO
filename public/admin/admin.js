const $=(s,e=document)=>e.querySelector(s),app=$('#app');
const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a)k.startsWith('on')?e.addEventListener(k.slice(2),a[k]):k==='value'?e.value=a[k]:a[k]===true?e.setAttribute(k,''):e.setAttribute(k,a[k]);e.append(...c.flat().filter(x=>x!=null));return e};
async function api(p,m='GET',b){const o={method:m,headers:{}};if(b instanceof FormData)o.body=b;else if(b){o.headers['content-type']='application/json';o.body=JSON.stringify(b)}
const r=await fetch('/api/'+p,o),d=await r.json().catch(()=>({}));if(r.status===401&&p!=='login'){login();throw 0}if(!r.ok)throw new Error(d.error||'Request failed');return d}
const toast=(t,bad)=>{let n=$('#toast')||document.body.appendChild(h('div',{id:'toast',role:'status'}));n.textContent=t;n.className=bad?'bad':'';clearTimeout(n.t);n.t=setTimeout(()=>n.textContent='',4000)};
const run=f=>async(...a)=>{try{await f(...a)}catch(e){e&&toast(e.message,1)}};
async function up(file){let b=file;if(/^image\/(jpeg|png|webp)$/.test(file.type)){const im=await createImageBitmap(file),s=Math.min(1,2200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,'image/webp',.85))}
const f=new FormData;f.append('file',b,'u');return(await api('admin/upload','POST',f)).key}
const thumb=k=>h('img',{src:'/media/'+k,alt:'',width:96,height:96});
function login(){app.replaceChildren(h('h1',{},'Sign in'),h('form',{onsubmit:run(async e=>{e.preventDefault();await api('login','POST',{password:e.target.p.value});start()})},h('label',{},'Password',h('input',{name:'p',type:'password',autocomplete:'current-password',required:true})),h('div',{},h('button',{},'Sign in'))))}
let D,tab='Site';
async function start(){D=await api('admin/content');draw()}
function draw(){app.replaceChildren(h('div',{class:'row'},h('b',{},'Admin'),h('a',{href:'/',class:'btn ghost'},'View site'),h('button',{class:'ghost',onclick:run(async()=>{await api('logout','POST');login()})},'Sign out')),
h('div',{class:'tabs'},['Site','Portfolio','Inventory','Skills','Enquiries'].map(t=>h('button',{...(t===tab?{'aria-current':'page'}:{}),onclick:()=>{tab=t;edit=null;draw()}},t))),({Site,Portfolio:Projects,Inventory,Skills,Enquiries})[tab]())}
const SF=[['Business and contact',[['brand','Business name'],['tagline','Footer tagline'],['site_title','Home page title'],['meta_desc','Meta description','area'],['contact_email','Email'],['ig_url','Instagram URL'],['li_url','LinkedIn URL'],['based_in','Based in','area'],['open_to','Open to','area']]],
['Home page',[['hero_title','Hero title'],['hero_text','Hero text','area'],['services_title','Services heading'],['s1_title','Service 1 title'],['s1_text','Service 1 text','area'],['s2_title','Service 2 title'],['s2_text','Service 2 text','area'],['s3_title','Service 3 title'],['s3_text','Service 3 text','area'],['about_title','About heading'],['about_text','About text','area']]],
['Other pages',[['portfolio_intro','Portfolio intro','area'],['musician_intro','Musician intro','area'],['musician_outro','Musician closing text','area'],['tech_text','Technical text (above consoles)','area'],['tech_after','Technical closing text','area']]]];
const SI=[['logo','Logo'],['favicon','Favicon'],['hero_img','Home hero photo'],['s1_img','Service 1 photo'],['s2_img','Service 2 photo'],['s3_img','Service 3 photo'],['about_img','About photo']];
const SG=[['musician_gallery','Musician page photo strip'],['tech_gallery','Technical page photo strip']];
function imgField(label,get,set){const box=h('div',{class:'thumbs'}),draw=()=>{box.replaceChildren(get()?thumb(get()):h('span',{class:'meta'},'No image'))};draw();
return h('div',{},h('label',{},label,h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',onchange:run(async e=>{const f=e.target.files[0];if(!f)return;toast('Uploading…');set(await up(f));draw();toast('Uploaded. Save to keep it.')})})),box)}
function galField(l,k){let a=[];try{a=JSON.parse(D.settings[k]||'[]')}catch{}const box=h('div',{class:'thumbs'}),dg=()=>{D.settings[k]=JSON.stringify(a);box.replaceChildren(...a.map((x,i)=>h('div',{},thumb(x),h('button',{type:'button','aria-label':'Remove photo',onclick:()=>{a.splice(i,1);dg()}},'×'))))};dg();
return h('fieldset',{},h('legend',{},l),h('label',{},'Add photos',h('input',{type:'file',multiple:true,accept:'image/jpeg,image/png,image/webp',onchange:run(async e=>{for(const x of e.target.files){toast('Uploading…');a.push(await up(x))}dg();toast('Uploaded. Save to keep them.')})})),box)}
function Site(){const s=D.settings,f=h('form',{onsubmit:run(async e=>{e.preventDefault();const b={};SF.forEach(([,l])=>l.forEach(([k])=>b[k]=f.elements[k].value));SI.forEach(([k])=>b[k]=s[k]||'');SG.forEach(([k])=>b[k]=s[k]||'[]');await api('admin/settings','PUT',b);toast('Saved')})},
...SF.map(([t,l])=>h('fieldset',{},h('legend',{},t),h('div',{class:'f2'},l.map(([k,lb,ty])=>h('label',{},lb,h(ty?'textarea':'input',{name:k,...(ty?{rows:4}:{}),value:s[k]||''})))))),
h('fieldset',{},h('legend',{},'Photos'),h('div',{class:'f2'},SI.map(([k,l])=>imgField(l,()=>s[k],v=>s[k]=v)))),
...SG.map(([k,l])=>galField(l,k)),h('div',{},h('button',{},'Save changes')));
f.querySelectorAll('textarea').forEach(t=>t.value=s[t.name]||'');return f}
let edit=null;
const mv=async(i,d)=>{const ids=D.projects.map(p=>p.id),j=i+d;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];await api('admin/projects/reorder','POST',{ids});await start()};
function Projects(){if(edit)return ProjForm(edit);return h('div',{},h('button',{onclick:()=>{edit={gallery:[],hidden:0};draw()}},'New project'),D.projects.length?'':h('p',{class:'meta'},'No projects yet.'),
D.projects.map((p,i)=>h('div',{class:'row'+(p.hidden?' hid':'')},h('b',{},p.title+(p.hidden?' (hidden)':'')),
h('button',{class:'ghost','aria-label':'Move up',onclick:run(()=>mv(i,-1))},'Up'),h('button',{class:'ghost','aria-label':'Move down',onclick:run(()=>mv(i,1))},'Down'),
h('button',{class:'ghost',onclick:run(async()=>{await api('admin/projects/'+p.id,'PUT',{hidden:p.hidden?0:1});await start()})},p.hidden?'Show':'Hide'),
h('button',{class:'ghost',onclick:()=>{edit=structuredClone(p);draw()}},'Edit'),
h('button',{class:'ghost',onclick:run(async()=>{if(!confirm('Delete "'+p.title+'" and its images?'))return;await api('admin/projects/'+p.id,'DELETE');await start()})},'Delete'))))}
function ProjForm(p){const T=[['title','Title'],['slug','Address (slug, optional)'],['category','Category'],['role','Role and responsibilities'],['date','Date'],['venue','Venue'],['summary','Summary (search description)']];
const gal=h('div',{class:'thumbs'}),dg=()=>gal.replaceChildren(...p.gallery.map((k,i)=>h('div',{},thumb(k),h('button',{type:'button','aria-label':'Remove photo',onclick:()=>{p.gallery.splice(i,1);dg()}},'×'))));dg();
const f=h('form',{onsubmit:run(async e=>{e.preventDefault();const b={...p};T.forEach(([k])=>b[k]=f.elements[k].value);b.description=f.elements.description.value;b.hidden=f.elements.hidden.checked?1:0;
if(p.id)await api('admin/projects/'+p.id,'PUT',b);else await api('admin/projects','POST',b);edit=null;await start();toast('Saved')})},
h('div',{class:'f2'},T.map(([k,l])=>h('label',{},l,h('input',{name:k,value:p[k]||'',...(k==='title'?{required:true}:{})})))),
h('label',{},'Description (blank line between paragraphs)',h('textarea',{name:'description',rows:8,value:p.description||''})),
imgField('Cover image',()=>p.cover,v=>p.cover=v),
h('div',{},h('label',{},'Add gallery photos',h('input',{type:'file',multiple:true,accept:'image/jpeg,image/png,image/webp',onchange:run(async e=>{for(const x of e.target.files){toast('Uploading '+x.name+'…');p.gallery.push(await up(x))}dg();toast('Uploaded. Save to keep them.')})})),gal),
h('label',{},h('span',{},'Hide from the public site'),h('input',{type:'checkbox',name:'hidden',...(p.hidden?{checked:true}:{})})),
h('div',{class:'row'},h('button',{},'Save project'),h('button',{type:'button',class:'ghost',onclick:()=>{edit=null;draw()}},'Cancel')));f.elements.description.value=p.description||'';return f}
function Skills(){const row=k=>{const f=h('form',{class:'sk',onsubmit:run(async e=>{e.preventDefault();const b=Object.fromEntries(['name','category','level','note'].map(x=>[x,f.elements[x].value]));if(k.id)await api('admin/skills/'+k.id,'PUT',b);else await api('admin/skills','POST',b);await start();toast('Saved')})},
...[['name','Name'],['category','Category'],['level','Level'],['note','Note']].map(([n,l])=>h('input',{name:n,placeholder:l,'aria-label':l,value:k[n]||'',...(n==='category'?{list:'cats'}:{})})),h('button',{},'Save'),
k.id?h('button',{type:'button',class:'ghost',onclick:run(async()=>{if(!confirm('Remove this skill?'))return;await api('admin/skills/'+k.id,'DELETE');await start()})},'Remove'):null);return f};
return h('div',{},h('datalist',{id:'cats'},['Areas of Expertise','Consoles','Instruments'].map(c=>h('option',{value:c}))),D.skills.map(row),h('h2',{},'Add a skill'),row({}))}
function Enquiries(){const box=h('div',{},'Loading…');api('admin/inquiries').then(m=>box.replaceChildren(...(m.length?m.map(x=>h('div',{class:'row'},h('b',{},`${x.first} ${x.last} <${x.email}>`),h('span',{class:'meta'},`${x.type}${x.date?', '+x.date:''}${x.phone?', '+x.phone:''}, ${x.at}`),h('p',{style:'flex-basis:100%;margin:.25rem 0;white-space:pre-wrap'},x.body))):[h('p',{class:'meta'},'No enquiries yet.')]))).catch(e=>e&&toast(e.message,1));return box}
const mvI=async(i,d)=>{const ids=D.inventory.map(p=>p.id),j=i+d;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];await api('admin/inventory/reorder','POST',{ids});await start()};
function Inventory(){const row=(k,i)=>{const f=h('form',{class:'sk',onsubmit:run(async e=>{e.preventDefault();const b={name:f.elements.name.value,price:f.elements.price.value,image:k.image||'',hidden:f.elements.hidden.checked?1:0};if(k.id)await api('admin/inventory/'+k.id,'PUT',b);else await api('admin/inventory','POST',b);await start();toast('Saved')})},
h('input',{name:'name',placeholder:'Item name','aria-label':'Item name',value:k.name||''}),h('input',{name:'price',placeholder:'£30','aria-label':'Price per day',value:k.price||''}),imgField('Photo',()=>k.image,v=>k.image=v),
h('label',{},'Hidden',h('input',{type:'checkbox',name:'hidden',...(k.hidden?{checked:true}:{})})),h('button',{},'Save'),
k.id?[h('button',{type:'button',class:'ghost',onclick:run(()=>mvI(i,-1))},'Up'),h('button',{type:'button',class:'ghost',onclick:run(()=>mvI(i,1))},'Down'),h('button',{type:'button',class:'ghost',onclick:run(async()=>{if(!confirm('Remove this item?'))return;await api('admin/inventory/'+k.id,'DELETE');await start()})},'Remove')]:null);return f};
return h('div',{},D.inventory.map(row),h('h2',{},'Add an item'),row({},-1))}
start().catch(e=>e&&toast(e.message,1));
