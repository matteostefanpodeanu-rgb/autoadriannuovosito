const seedCars = [
  {id:'c1',brand:'Porsche',model:'911 Carrera S',year:2021,km:28400,price:112900,fuel:'Benzina',category:'Sportiva',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'},
  {id:'c2',brand:'BMW',model:'X3 xDrive20d',year:2022,km:48200,price:42900,fuel:'Diesel',category:'SUV',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'},
  {id:'c3',brand:'Mercedes-Benz',model:'Classe C 220d',year:2023,km:19600,price:47900,fuel:'Diesel',category:'Berlina',image:'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'},
  {id:'c4',brand:'Audi',model:'Q5 40 TDI quattro',year:2022,km:35600,price:51800,fuel:'Diesel',category:'SUV',image:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'},
  {id:'c5',brand:'Alfa Romeo',model:'Giulia Veloce',year:2021,km:31500,price:38900,fuel:'Benzina',category:'Berlina',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'},
  {id:'c6',brand:'Tesla',model:'Model 3 Long Range',year:2023,km:22800,price:36900,fuel:'Elettrica',category:'Berlina',image:'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=85',tag:'AUTOADRIAN',status:'published'}
];
<<<<<<< HEAD
const $=selector=>document.querySelector(selector); let cars=[]; let currentFilter='Tutte'; let siteSettings={};
=======
const $=selector=>document.querySelector(selector); let cars=[]; let currentFilter='Tutte';
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
const euro=value=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(value||0));
const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
async function getJSON(url){const response=await fetch(url,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw new Error('Dati non disponibili');return response.json()}
function renderCars(){
  const sort=$('#sort').value;let shown=currentFilter==='Tutte'?[...cars]:cars.filter(car=>car.category===currentFilter);
  if(sort==='price-asc')shown.sort((a,b)=>a.price-b.price);if(sort==='price-desc')shown.sort((a,b)=>b.price-a.price);if(sort==='year-desc')shown.sort((a,b)=>b.year-a.year);
  $('#all-count').textContent=String(cars.length).padStart(2,'0');
  $('#car-grid').innerHTML=shown.length?shown.map(car=>{const photos=Array.isArray(car.images)&&car.images.length?car.images:[car.image].filter(Boolean);return `<article class="car-card motion-reveal" data-car="${safe(car.id)}"><div class="car-photo"><img src="${safe(photos[0]||'')}" alt="${safe(car.brand+' '+car.model)}" loading="lazy"><span class="car-tag">${safe(car.tag||car.category.toUpperCase())}</span>${photos.length>1?`<div class="car-gallery-nav">${photos.slice(0,8).map((_,i)=>`<button class="${i===0?'active':''}" data-photo-index="${i}" data-photos="${safe(JSON.stringify(photos))}" aria-label="Foto ${i+1}"></button>`).join('')}</div>`:''}<button class="card-arrow" aria-label="Chiedi informazioni per ${safe(car.brand+' '+car.model)}" data-contact="${safe(car.brand+' '+car.model)}">↗</button></div><div class="car-info"><div class="car-brand">${safe(car.brand.toUpperCase())}</div><h3 class="car-title">${safe(car.model)}</h3><div class="car-meta"><span>${car.year}</span><span>${Number(car.km).toLocaleString('it-IT')} km</span><span>${safe(car.fuel)}</span></div><div class="car-price-row"><div class="car-price">${euro(car.price)} <small>IVA inclusa</small></div><span class="car-category">${safe(car.category.toUpperCase())}</span></div></div></article>`}).join(''):'<div class="empty">Nessuna auto pubblicata al momento. Torna a trovarci presto.</div>';
  observeReveal();
}
function applySettings(data){
  siteSettings=data;
  document.querySelectorAll('[data-setting]').forEach(node=>{const key=node.dataset.setting;if(data[key]!==undefined&&data[key]!==null)node.textContent=data[key]});
  if(data.seo_title){document.title=data.seo_title;const title=document.querySelector('[data-page-title]');if(title)title.textContent=data.seo_title}
  const ogTitle=document.querySelector('meta[property="og:title"]');if(ogTitle)ogTitle.content=data.og_title||data.seo_title||ogTitle.content;
  if(data.seo_description){const description=document.querySelector('[data-meta-description]');if(description)description.content=data.seo_description}
  const ogDescription=document.querySelector('meta[property="og:description"]');if(ogDescription)ogDescription.content=data.og_description||data.seo_description||ogDescription.content;
  if(data.og_image){const image=document.querySelector('[data-og-image]');if(image)image.content=data.og_image}
  if(data.hero_image){const image=$('[data-hero-image]');if(image)image.src=data.hero_image}
  if(/^#[0-9a-f]{6}$/i.test(data.primary_color||'')){document.documentElement.style.setProperty('--red',data.primary_color);document.documentElement.style.setProperty('--red-hot',data.primary_color)}
  const phone=$('[data-contact-phone]');if(phone){phone.hidden=!data.phone;if(data.phone)phone.href=`tel:${data.phone.replace(/[^+\d]/g,'')}`}
  const email=$('[data-contact-email]');if(email){email.hidden=!data.email;if(data.email){email.href=`mailto:${data.email}`;const footer=$('[data-footer-email]');if(footer)footer.href=`mailto:${data.email}`}}
  const address=$('[data-contact-address]');if(address)address.hidden=!data.address;
  const hours=$('[data-contact-hours]');if(hours)hours.hidden=!data.opening_hours;
<<<<<<< HEAD
  const location=$('.contact-location');if(location)location.hidden=!data.address&&!data.opening_hours;
  const instagram=$('[data-contact-instagram]');if(instagram){instagram.hidden=!data.instagram;if(data.instagram){instagram.href=data.instagram;instagram.target='_blank';instagram.rel='noreferrer'}}
  updateWhatsAppState();
}
function whatsappPhone(){const raw=String(siteSettings.phone||'').trim();if(!raw.startsWith('+')&&!raw.startsWith('00'))return '';let digits=raw.replace(/\D/g,'');if(digits.startsWith('00'))digits=digits.slice(2);return digits.length>=8?digits:''}
function updateWhatsAppState(){const button=$('#contact-send'),status=$('#whatsapp-status');if(!button||!status)return;const ready=Boolean(whatsappPhone());button.hidden=!ready;status.textContent=ready?'Si apre WhatsApp con il messaggio già pronto. Lo controlli e scegli tu se inviarlo.':'Per attivare WhatsApp, inserisci il numero aziendale nel pannello Contenuti sito, con prefisso internazionale (es. +39).'}
function fillContactCars(){const select=$('#contact-car');if(!select)return;const chosen=select.value;select.innerHTML='<option value="">Non ho ancora scelto un’auto</option>'+cars.map(car=>`<option value="${safe(car.id)}">${safe(car.brand)} ${safe(car.model)} · ${car.year}</option>`).join('');if(cars.some(car=>car.id===chosen))select.value=chosen}
function openWhatsApp(car=null){const phone=whatsappPhone();if(!phone)return false;if(car){const selected=cars.find(item=>`${item.brand} ${item.model}`===car||item.id===car);if(selected)$('#contact-car').value=selected.id}const person=$('#contact-name')?.value.trim();const selectedCar=cars.find(item=>item.id===$('#contact-car')?.value);const question=$('#contact-message')?.value.trim();const lines=['Ciao AutoAdrian!'];if(person)lines.push(`Mi chiamo ${person}.`);if(selectedCar)lines.push(`Ho visto la ${selectedCar.brand} ${selectedCar.model} (${selectedCar.year}), proposta a ${euro(selectedCar.price)}.`);lines.push(question||'Vorrei ricevere maggiori informazioni.');window.open(`https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n\n'))}`,'_blank','noopener,noreferrer');return true}
async function init(){const settings=await getJSON('/api/settings').catch(()=>null);if(settings)applySettings(settings);try{cars=await getJSON('/api/cars')}catch{cars=location.protocol==='file:'?seedCars:[]}renderCars();fillContactCars();observeReveal()}
=======
  const instagram=$('[data-contact-instagram]');if(instagram){instagram.hidden=!data.instagram;if(data.instagram){instagram.href=data.instagram;instagram.target='_blank';instagram.rel='noreferrer'}}
}
async function init(){const settings=await getJSON('/api/settings').catch(()=>null);if(settings)applySettings(settings);try{cars=await getJSON('/api/cars')}catch{cars=location.protocol==='file:'?seedCars:[]}renderCars();observeReveal()}
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
function observeReveal(){if(!('IntersectionObserver'in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.querySelectorAll('.motion-reveal').forEach(el=>el.classList.add('is-visible'));return}const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -35px'});document.querySelectorAll('.motion-reveal:not(.is-visible)').forEach(el=>observer.observe(el))}
$('#filters').addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;currentFilter=button.dataset.filter;document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item===button));renderCars()});
$('#sort').addEventListener('change',renderCars);
$('#show-all').addEventListener('click',()=>{currentFilter='Tutte';document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item.dataset.filter==='Tutte'));renderCars()});
<<<<<<< HEAD
$('#car-grid').addEventListener('click',event=>{const photo=event.target.closest('[data-photo-index]');if(photo){const card=photo.closest('.car-card'),photos=JSON.parse(photo.dataset.photos),index=Number(photo.dataset.photoIndex);card.querySelector('.car-photo img').src=photos[index];card.querySelectorAll('[data-photo-index]').forEach(dot=>dot.classList.toggle('active',dot===photo));return}const button=event.target.closest('[data-contact]');if(button){if(!openWhatsApp(button.dataset.contact)){const email=document.querySelector('[data-contact-email]')?.getAttribute('href');if(email)location.href=`${email}?subject=${encodeURIComponent('Informazioni auto '+button.dataset.contact)}`;else location.hash='contatti'}}});
$('#contact-form').addEventListener('submit',event=>{event.preventDefault();if(!openWhatsApp())$('#whatsapp-status').textContent='Il contatto WhatsApp non è ancora configurato.'});
=======
$('#car-grid').addEventListener('click',event=>{const photo=event.target.closest('[data-photo-index]');if(photo){const card=photo.closest('.car-card'),photos=JSON.parse(photo.dataset.photos),index=Number(photo.dataset.photoIndex);card.querySelector('.car-photo img').src=photos[index];card.querySelectorAll('[data-photo-index]').forEach(dot=>dot.classList.toggle('active',dot===photo));return}const button=event.target.closest('[data-contact]');if(button){const email=document.querySelector('[data-contact-email]')?.getAttribute('href');if(email)location.href=`${email}?subject=${encodeURIComponent('Informazioni auto '+button.dataset.contact)}`;else location.hash='contatti'}});
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
$('#car-grid').addEventListener('error',event=>{if(event.target.matches('img')&&!event.target.dataset.fallback){event.target.dataset.fallback='1';event.target.src='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=82'}},true);
document.querySelectorAll('main>section').forEach(section=>section.classList.add('motion-reveal'));
document.querySelectorAll('[data-motion]').forEach(section=>section.classList.add('motion-reveal'));
const progress=document.createElement('div');progress.className='scroll-progress';document.body.append(progress);
let scrollTick=false;window.addEventListener('scroll',()=>{if(scrollTick)return;scrollTick=true;requestAnimationFrame(()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=`${max>0?scrollY/max*100:0}%`;scrollTick=false})},{passive:true});
const glow=document.createElement('div');glow.className='cursor-glow';document.body.append(glow);window.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;glow.style.left=`${event.clientX}px`;glow.style.top=`${event.clientY}px`;const visual=$('.hero-visual img');if(visual&&event.clientX>innerWidth*.4&&event.clientY<innerHeight){const rect=$('.hero-visual').getBoundingClientRect();const dx=(event.clientX-rect.left)/rect.width-.5,dy=(event.clientY-rect.top)/rect.height-.5;visual.style.transform=`translate3d(${dx*-9}px,${dy*-9}px,0) scale(1.035)`}},{passive:true});
document.querySelectorAll('.hero-visual').forEach(el=>el.addEventListener('pointerleave',()=>{const image=el.querySelector('img');if(image)image.style.transform=''}));
init();
