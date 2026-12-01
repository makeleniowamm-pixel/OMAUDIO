const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br=s=>esc(s).replace(/\n/g,'<br>');
const paras=s=>esc(s).split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
const img=(k,alt,c='')=>k?`<img class="${c}" src="/media/${esc(k)}" alt="${esc(alt)}" loading="lazy" decoding="async">`:'';
const arr=v=>{try{return JSON.parse(v||'[]')}catch{return[]}};
const cat=(d,c)=>d.skills.filter(k=>k.category===c);
const pg=document.body.dataset.page;
const NAV=[['Home','/','home'],['Portfolio Page','/portfolio','portfolio'],['Book Now','/book','book'],['Inventory','/inventory','inventory'],['Musician Experience','/musician','musician'],['Technical Experience','/technical','technical']];
const TITLES={portfolio:'Portfolio',book:'Book Now',inventory:'Inventory',musician:'Musician Experience',technical:'Technical Experience'};
const TYPES=['Equipment Hire','Sound Tech Service','Musician Hire'];
const ext=u=>/^https?:\/\//.test(u||'');

function chrome(s){
  if(s.favicon){const l=$('link[rel=icon]');l.href='/media/'+s.favicon}
  const logo=s.logo?img(s.logo,s.brand+' logo'):'<span class="logo-fb"><b>OM</b><small>OM AUDIO</small></span>';
  $('#top').innerHTML=`<a class="logo" href="/" aria-label="${esc(s.brand)} home">${logo}</a><button class="mt" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">${NAV.map(([t,u,k])=>`<a href="${u}"${k===pg||(pg==='project'&&k==='portfolio')?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
  const mt=$('.mt');mt.onclick=()=>{const o=$('#nav').classList.toggle('open');mt.setAttribute('aria-expanded',o)};
  const soc=(u,c,l,i)=>ext(u)?`<a class="soc ${c}" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${l}">${i}</a>`:'';
  $('#foot').innerHTML=`<div class="ft"><div class="f1"><a class="logo" href="/" aria-label="Home">${logo}</a>${s.contact_email?`<a class="em" href="mailto:${esc(s.contact_email)}">${esc(s.contact_email)}</a>`:''}</div>
  <div class="socs">${soc(s.ig_url,'ig','Instagram','<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="#fff"/></svg>')}${soc(s.li_url,'li','LinkedIn','<b aria-hidden="true">in</b>')}</div>
  <div class="ftb">${esc(s.brand)}</div><div class="fb"><span>© ${new Date().getFullYear()} ${esc(s.brand)}. All rights reserved.</span><span>${esc(s.tagline)}</span></div></div>`;
}
const field=(l,n,t='text',r)=>`<label>${l}${r?' *':''}<input name="${n}" type="${t}"${r?' required':''}></label>`;
const form=()=>`<form class="inq" novalidate><div class="two">${field('First Name','first','text',1)}${field('Last Name','last','text',1)}</div><div class="two">${field('Email Address','email','email',1)}${field('Phone Number','phone','tel')}</div>
<fieldset><legend>Project Type *</legend>${TYPES.map(t=>`<label class="rd"><input type="radio" name="type" value="${t}"> ${t}</label>`).join('')}</fieldset>${field('Date','date','date')}
<label>Project Details *<textarea name="body" rows="4" placeholder="Tell me about your vision..."></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button>Send Inquiry</button><div class="st" role="status"></div></form>`;
function bind(){document.querySelectorAll('.inq').forEach(f=>{const st=$('.st',f);f.onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(f));st.className='st';
if(!(b.first||'').trim()||!(b.last||'').trim()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email||'')||!b.type||!(b.body||'').trim()){st.classList.add('bad');st.textContent='Please fill in the required fields (*) and a valid email address.';return}
const btn=$('button',f);btn.disabled=true;st.textContent='Sending…';
try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw new Error((await r.json()).error);f.reset();st.classList.add('ok');st.textContent='Thank you. Your inquiry has been sent.'}catch(x){st.classList.add('bad');st.textContent=x.message||'Your inquiry could not be sent. Please try again.'}btn.disabled=false}})}
const info=s=>`${s.contact_email?`<p><a href="mailto:${esc(s.contact_email)}">${esc(s.contact_email)}</a></p>`:''}<p>Email/Instagram /LinkedIn</p><p>Based in:<br>${br(s.based_in)}</p><p>Open to:<br>${br(s.open_to)}</p>`;
const strip=a=>a.length?`<div class="strip">${a.map((k,i)=>img(k,'Photo '+(i+1))).join('')}</div>`:'';
const num=i=>String(i+1).padStart(2,'0');

const pages={
home:d=>{const s=d.settings;return `<section class="hero"><div><h1>${esc(s.hero_title)}</h1><p>${esc(s.hero_text)}</p><div class="pills"><a class="pill" href="/book">Book Now</a><a class="pill" href="/portfolio">My Portfolio</a><a class="pill" href="/inventory">Inventory</a></div></div>${img(s.hero_img,'','hero-img')}</section>
<section class="svc"><h2 class="big">${esc(s.services_title)}</h2><div class="cols3">${[[1,'/technical','Learn More'],[2,'/musician','Learn More'],[3,'/inventory','Inventory']].map(([n,u,l])=>`<article>${img(s['s'+n+'_img'],s['s'+n+'_title'],'rnd')}<h3 class="sv">${esc(s['s'+n+'_title'])}</h3><p>${esc(s['s'+n+'_text'])}</p><a class="pill sm" href="${u}">${l}</a></article>`).join('')}</div></section>
<section class="about"><div class="ab-l"><h2 class="big">${esc(s.about_title)}</h2><p>${esc(s.about_text)}</p></div><div class="ab-r">${img(s.about_img,'Portrait of '+s.brand,'rnd tall')}</div></section>
<div class="band" aria-hidden="true"><div class="track">${'<span>SOUND • DJ • HIRE • MUSICIAN</span>'.repeat(12)}</div></div>
<section class="touch" id="contact"><div class="info"><h2 class="big">GET IN TOUCH</h2>${info(s)}</div>${form()}</section>`},
portfolio:d=>`<section class="head"><h1 class="big">My Portfolio Page</h1><p class="lead">${esc(d.settings.portfolio_intro)}</p></section>
<section class="pf">${d.projects.length?d.projects.map((p,i)=>`<article><a href="/work/${esc(p.slug)}" aria-label="${esc(p.title)}">${img(p.cover,p.title)||'<div class="ph"></div>'}</a><h3>${esc(p.title)}<span>${num(i)}</span></h3>${paras(p.description)}</article>`).join(''):'<p class="msg">Projects will appear here soon.</p>'}</section>`,
book:d=>`<section class="touch"><div class="info"><h2 class="big">BOOK NOW</h2>${info(d.settings)}</div>${form()}</section>`,
inventory:d=>`<section class="head"><h1 class="big rule">INVENTORY</h1></section><section class="cards">${d.inventory.length?d.inventory.map(k=>`<article class="card"><div class="ci">${img(k.image,k.name)}</div><h3>${esc(k.name)}</h3>${k.price?`<p>From ${esc(k.price)} per-day</p>`:''}</article>`).join(''):'<p class="msg">Equipment will be listed here soon.</p>'}</section>`,
musician:d=>{const s=d.settings;return `<section class="txt"><p>My Musical Experience:</p>${paras(s.musician_intro)}<ul class="plain">${cat(d,'Instruments').map(k=>`<li>${esc(k.name)} - ${esc(k.level)}${k.note?', '+esc(k.note):''}</li>`).join('')}</ul>${paras(s.musician_outro)}</section>${strip(arr(s.musician_gallery))}`},
technical:d=>{const s=d.settings,li=c=>cat(d,c).map(k=>`<li>${esc(k.name)}</li>`).join('');return `<section class="two"><div class="txt"><p>My Technical Experience:</p>${paras(s.tech_text)}<ul class="plain">${li('Consoles')}</ul>${paras(s.tech_after)}</div><aside class="txt"><p>Areas of Expertise</p><ul class="plain">${li('Areas of Expertise')}</ul></aside></section>${strip(arr(s.tech_gallery))}`},
project:d=>{const P=d.projects,i=P.findIndex(p=>p.slug===decodeURIComponent(location.pathname.split('/')[2]||'')),p=P[i];
if(!p){document.title='Project not found';return '<div class="msg" role="alert"><p>This project does not exist or is hidden.</p><a class="pill" href="/portfolio">Back to portfolio</a></div>'}
document.title=`${p.title} | ${d.settings.brand}`;const row=(l,v)=>v?`<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`:'',a=P[i-1],b=P[i+1];
return `<section class="head"><a class="back" href="/portfolio">Back to portfolio</a><h1 class="big">${esc(p.title)}</h1></section>${p.cover?`<div class="pc">${img(p.cover,p.title)}</div>`:''}
<section class="txt">${[p.role,p.date,p.venue].some(Boolean)?`<dl>${row('Role',p.role)}${row('Date',p.date)}${row('Venue',p.venue)}</dl>`:''}${paras(p.description)}</section>
${p.gallery.length?`<div class="gal">${p.gallery.map((g,n)=>img(g,`${p.title}, photo ${n+1}`)).join('')}</div>`:''}
<nav class="pn" aria-label="Projects">${a?`<a href="/work/${esc(a.slug)}"><span>Previous</span>${esc(a.title)}</a>`:'<i></i>'}${b?`<a href="/work/${esc(b.slug)}"><span>Next</span>${esc(b.title)}</a>`:''}</nav>`}
};
(async()=>{const m=$('#main');try{const d=await (async()=>{const r=await fetch('/api/content');if(!r.ok)throw 0;return r.json()})(),s=d.settings;
chrome(s);document.title=pg==='home'?(s.site_title||s.brand):(TITLES[pg]?TITLES[pg]+' | ':'')+s.brand;$('meta[name=description]').content=s.meta_desc||'';
m.innerHTML=pages[pg](d);bind();if(pg==='home'&&location.hash)$(location.hash)?.scrollIntoView()}
catch(e){m.innerHTML='<div class="msg" role="alert">The site could not load. Refresh the page to try again.</div>'}})();
