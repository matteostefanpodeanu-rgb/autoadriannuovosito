const seedCars = [
  {id:'c1',brand:'Porsche',model:'911 Carrera S',year:2021,km:28400,price:112900,fuel:'Benzina',category:'Sportiva',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'},
  {id:'c2',brand:'BMW',model:'X3 xDrive20d',year:2022,km:48200,price:42900,fuel:'Diesel',category:'SUV',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'},
  {id:'c3',brand:'Mercedes-Benz',model:'Classe C 220d',year:2023,km:19600,price:47900,fuel:'Diesel',category:'Berlina',image:'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'},
  {id:'c4',brand:'Audi',model:'Q5 40 TDI quattro',year:2022,km:35600,price:51800,fuel:'Diesel',category:'SUV',image:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'},
  {id:'c5',brand:'Alfa Romeo',model:'Giulia Veloce',year:2021,km:31500,price:38900,fuel:'Benzina',category:'Berlina',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'},
  {id:'c6',brand:'Tesla',model:'Model 3 Long Range',year:2023,km:22800,price:36900,fuel:'Elettrica',category:'Berlina',image:'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=900&q=82',tag:'AUTOADRIAN',status:'published'}
];
const $=selector=>document.querySelector(selector); let cars=[]; let currentFilter='Tutte';
const euro=value=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(value));
const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

async function getJSON(url){const response=await fetch(url,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw new Error('Dati non disponibili');return response.json()}
function renderCars(){
  const sort=$('#sort').value;let shown=currentFilter==='Tutte'?[...cars]:cars.filter(car=>car.category===currentFilter);
  if(sort==='price-asc')shown.sort((a,b)=>a.price-b.price);if(sort==='price-desc')shown.sort((a,b)=>b.price-a.price);if(sort==='year-desc')shown.sort((a,b)=>b.year-a.year);
  $('#all-count').textContent=String(cars.length).padStart(2,'0');
  $('#car-grid').innerHTML=shown.length?shown.map((car,index)=>`<article class="car-card motion-reveal" ><div class="car-photo"><img src="${safe(car.image||'')}" alt="${safe(car.brand+' '+car.model)}" loading="lazy"><span class="car-tag">${safe(car.tag||car.category.toUpperCase())}</span><button class="card-arrow" aria-label="Chiedi informazioni per ${safe(car.brand+' '+car.model)}" data-contact="${safe(car.brand+' '+car.model)}">↗</button></div><div class="car-info"><div class="car-brand">${safe(car.brand.toUpperCase())}</div><h3 class="car-title">${safe(car.model)}</h3><div class="car-meta"><span>${car.year}</span><span>${Number(car.km).toLocaleString('it-IT')} km</span><span>${safe(car.fuel)}</span></div><div class="car-price-row"><div class="car-price">${euro(car.price)} <small>IVA inclusa</small></div><span class="car-category">${safe(car.category.toUpperCase())}</span></div></div></article>`).join(''):'<div class="empty">Nessuna auto pubblicata al momento. Torna a trovarci presto.</div>';
  observeReveal();
}
function applySettings(data){
  document.querySelectorAll('[data-setting]').forEach(node=>{const key=node.dataset.setting;if(data[key]!==undefined&&data[key]!==null)node.textContent=data[key]});
  if(data.seo_title){document.title=data.seo_title;const og=document.querySelector('meta[property="og:title"]');if(og)og.content=data.seo_title;const title=document.querySelector('[data-page-title]');if(title)title.textContent=data.seo_title}
  if(data.seo_description){const description=document.querySelector('[data-meta-description]');if(description)description.content=data.seo_description;const og=document.querySelector('meta[property="og:description"]');if(og)og.content=data.seo_description}
  if(data.hero_image){const image=$('[data-hero-image]');image.src=data.hero_image}
  if(/^#[0-9a-f]{6}$/i.test(data.primary_color||'')){document.documentElement.style.setProperty('--accent',data.primary_color);document.documentElement.style.setProperty('--accent-light',data.primary_color);document.documentElement.style.setProperty('--lime',data.primary_color)}
  const phone=$('[data-contact-phone]');if(data.phone){phone.hidden=false;phone.href=`tel:${data.phone.replace(/[^+\d]/g,'')}`}
  const email=$('[data-contact-email]');if(data.email){email.hidden=false;email.href=`mailto:${data.email}`;const footer=$('[data-footer-email]');footer.href=`mailto:${data.email}`}
  const address=$('[data-contact-address]');if(data.address)address.hidden=false;
  const hours=$('[data-contact-hours]');if(data.opening_hours)hours.hidden=false;
  const instagram=$('[data-contact-instagram]');if(data.instagram){instagram.hidden=false;instagram.href=data.instagram;instagram.target='_blank';instagram.rel='noreferrer'}
}
async function init(){
  const settings=await getJSON('/api/settings').catch(()=>null);if(settings)applySettings(settings);
  try{cars=await getJSON('/api/cars')}catch{cars=location.protocol==='file:'?seedCars:[]}
  renderCars();observeReveal();
}
function observeReveal(){
  if(!('IntersectionObserver'in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.querySelectorAll('.motion-reveal').forEach(el=>el.classList.add('is-visible'));return}
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -35px'});
  document.querySelectorAll('.motion-reveal:not(.is-visible)').forEach(el=>observer.observe(el));
}
$('#filters').addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;currentFilter=button.dataset.filter;document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item===button));renderCars()});
$('#sort').addEventListener('change',renderCars);
$('#show-all').addEventListener('click',()=>{currentFilter='Tutte';document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item.dataset.filter==='Tutte'));renderCars()});
$('#car-grid').addEventListener('click',event=>{const button=event.target.closest('[data-contact]');if(button){const email=document.querySelector('[data-contact-email]')?.getAttribute('href');if(email)location.href=`${email}?subject=${encodeURIComponent('Informazioni auto '+button.dataset.contact)}`;else location.hash='contatti'}});
$('#car-grid').addEventListener('error',event=>{if(event.target.matches('img')&&!event.target.dataset.fallback){event.target.dataset.fallback='1';event.target.src='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=82'}},true);
document.querySelectorAll('main>section').forEach(section=>section.classList.add('motion-reveal'));
document.querySelectorAll("[data-motion]").forEach(section=>section.classList.add("motion-reveal"));
init();
