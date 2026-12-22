const seedCars = [
  {id:'c1',brand:'Porsche',model:'911 Carrera S',year:2021,km:28400,price:112900,fuel:'Benzina',gear:'Automatico',category:'Sportiva',image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=82',description:'Un’icona senza tempo, con prestazioni e cura impeccabili.',tag:'AUTOADRIAN'},
  {id:'c2',brand:'BMW',model:'X3 xDrive20d',year:2022,km:48200,price:42900,fuel:'Diesel',gear:'Automatico',category:'SUV',image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=82',description:'Comfort, spazio e carattere per ogni viaggio.',tag:'AUTOADRIAN'},
  {id:'c3',brand:'Mercedes-Benz',model:'Classe C 220d',year:2023,km:19600,price:47900,fuel:'Diesel',gear:'Automatico',category:'Berlina',image:'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=82',description:'Eleganza contemporanea e tecnologia di ultima generazione.',tag:'AUTOADRIAN'},
  {id:'c4',brand:'Audi',model:'Q5 40 TDI quattro',year:2022,km:35600,price:51800,fuel:'Diesel',gear:'Automatico',category:'SUV',image:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=900&q=82',description:'Versatile, raffinata e pronta per la prossima avventura.',tag:'AUTOADRIAN'},
  {id:'c5',brand:'Alfa Romeo',model:'Giulia Veloce',year:2021,km:31500,price:38900,fuel:'Benzina',gear:'Automatico',category:'Berlina',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=82',description:'Il piacere di guida italiano, in ogni curva.',tag:'AUTOADRIAN'},
  {id:'c6',brand:'Tesla',model:'Model 3 Long Range',year:2023,km:22800,price:36900,fuel:'Elettrica',gear:'Automatico',category:'Berlina',image:'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=900&q=82',description:'Efficienza elettrica e tecnologia per guardare avanti.',tag:'AUTOADRIAN'}
];
const $ = selector => document.querySelector(selector);
let cars = [...seedCars], activeFilter = 'Tutte', editingId = null, remoteReady = false;

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, credentials: 'same-origin', headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  let result = {};
  try { result = await response.json(); } catch { /* use the HTTP status below */ }
  if (!response.ok) throw new Error(result.error || `Richiesta non riuscita (${response.status}).`);
  return result;
}
function euro(value) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(value)); }
function safe(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]); }
function toast(message) { const el=$('#toast'); el.textContent=message; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2500); }

function render() {
  const sort = $('#sort')?.value || 'featured';
  let visible = activeFilter === 'Tutte' ? [...cars] : cars.filter(car => car.category === activeFilter);
  if (sort === 'price-asc') visible.sort((a,b)=>a.price-b.price);
  if (sort === 'price-desc') visible.sort((a,b)=>b.price-a.price);
  if (sort === 'year-desc') visible.sort((a,b)=>b.year-a.year);
  $('#all-count').textContent = String(cars.length).padStart(2,'0');
  $('#car-grid').innerHTML = visible.length ? visible.map((car,index)=>`<article class="car-card"><div class="car-photo"><img src="${safe(car.image||'')}" alt="${safe(car.brand+' '+car.model)}" loading="lazy"><span class="car-tag">${safe(car.tag||car.category.toUpperCase())}</span><button class="card-arrow" aria-label="Richiedi informazioni per ${safe(car.model)}" data-contact="${safe(car.brand)} ${safe(car.model)}">↗</button></div><div class="car-info"><div class="car-brand">${safe(car.brand.toUpperCase())}</div><h3 class="car-title">${safe(car.model)}</h3><div class="car-meta"><span>${car.year}</span><span>${Number(car.km).toLocaleString('it-IT')} km</span><span>${safe(car.fuel)}</span></div><div class="car-price-row"><div class="car-price">${euro(car.price)} <small>IVA inclusa</small></div><span class="car-category">${safe(car.category.toUpperCase())}</span></div></div></article>`).join('') : '<div class="empty">Nessuna auto in questa categoria al momento.</div>';
  $('#admin-count').textContent = cars.length;
  $('#admin-list').innerHTML = cars.length ? cars.map(car=>`<div class="admin-list-item"><img src="${safe(car.image)}" alt=""><div><strong>${safe(car.brand)} ${safe(car.model)}</strong><small>${car.year} · ${Number(car.km).toLocaleString('it-IT')} km · ${euro(car.price)}</small></div><button class="row-action" data-edit="${safe(car.id)}">Modifica</button><button class="row-action delete" data-delete="${safe(car.id)}">Rimuovi</button></div>`).join('') : '<div class="empty">Nessun annuncio. Aggiungi la prima auto.</div>';
}

function showTab(tab) {
  document.querySelectorAll('.admin-tab[data-tab]').forEach(button=>button.classList.toggle('active',button.dataset.tab===tab));
  $('#admin-list').classList.toggle('hidden',tab!=='list');
  $('#admin-editor').classList.toggle('hidden',tab!=='editor');
}
function setAuthenticated(authenticated, message = '') {
  $('#admin-login').hidden = authenticated;
  document.querySelector('.admin-tabs').hidden = !authenticated;
  $('#admin-list').hidden = !authenticated;
  $('#admin-editor').hidden = true;
  document.querySelector('.admin-note').hidden = !authenticated;
  $('#login-error').textContent = message;
  if (authenticated) showTab('list');
}
function resetForm() {
  editingId = null; $('#car-form').reset(); $('#car-id').value=''; $('#form-title').textContent='Nuovo annuncio'; $('#ai-description').value=''; $('#ai-box').classList.add('hidden');
}
function editCar(id) {
  const car=cars.find(item=>item.id===id); if(!car)return;
  editingId=id; $('#car-id').value=id; $('#form-title').textContent='Modifica annuncio';
  for(const [key,value] of Object.entries({brand:car.brand,model:car.model,price:car.price,year:car.year,km:car.km,fuel:car.fuel,gear:car.gear,category:car.category,image:car.image,description:car.description})) { const input=$(`#f-${key}`); if(input) input.value=value??''; }
  showTab('editor');
}

async function openAdmin() {
  $('#admin-modal').classList.add('open'); $('#admin-modal').setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  setAuthenticated(false); $('#admin-password').value=''; $('#login-error').textContent='Controllo configurazione…';
  if (!remoteReady) { $('#login-error').textContent='Il database annunci non è raggiungibile. Controlla il binding D1 DB nel progetto Cloudflare.'; return; }
  try {
    const session=await api('/api/session');
    if (!session.configured) $('#login-error').textContent='Configura ADMIN_PASSWORD e ADMIN_SESSION_SECRET nelle variabili Cloudflare per attivare l’area gestori.';
    else if (session.authenticated) setAuthenticated(true);
    else $('#login-error').textContent='Inserisci la password gestori configurata su Cloudflare.';
  } catch { $('#login-error').textContent='Area gestori non disponibile. Avvia il sito con Cloudflare Pages Functions e completa la configurazione.'; }
}
function closeAdmin() { $('#admin-modal').classList.remove('open'); $('#admin-modal').setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
function contactCar(name) { location.hash='contatti'; toast(`Info su ${name}: aggiungi i recapiti reali per ricevere richieste.`); }

$('#admin-open').addEventListener('click',openAdmin);
$('#admin-close').addEventListener('click',closeAdmin);
$('#admin-modal').addEventListener('click',event=>{if(event.target.id==='admin-modal')closeAdmin()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeAdmin()});
$('#filters').addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;activeFilter=button.dataset.filter;document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item===button));render()});
$('#sort').addEventListener('change',render);
$('#show-all').addEventListener('click',()=>{activeFilter='Tutte';document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item.dataset.filter==='Tutte'));render()});
$('#car-grid').addEventListener('click',event=>{const button=event.target.closest('[data-contact]');if(button)contactCar(button.dataset.contact)});
$('#car-grid').addEventListener('error',event=>{if(event.target.matches('img')&&!event.target.dataset.fallback){event.target.dataset.fallback='1';event.target.src='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=82'}},true);
document.querySelectorAll('.admin-tab[data-tab]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.tab==='editor')resetForm();showTab(button.dataset.tab)}));

$('#admin-login').addEventListener('submit',async event=>{
  event.preventDefault(); const button=event.submitter; button.disabled=true; $('#login-error').textContent='Accesso in corso…';
  try { await api('/api/session',{method:'POST',body:JSON.stringify({password:$('#admin-password').value})}); $('#admin-password').value=''; setAuthenticated(true); toast('Accesso effettuato'); }
  catch(error) { $('#login-error').textContent=error.message; }
  finally { button.disabled=false; }
});
$('#admin-logout').addEventListener('click',async()=>{try{await api('/api/session',{method:'DELETE'})}finally{setAuthenticated(false,'Sessione chiusa.')}});
$('#admin-list').addEventListener('click',async event=>{
  const edit=event.target.closest('[data-edit]'), remove=event.target.closest('[data-delete]');
  if(edit){editCar(edit.dataset.edit);return}
  if(remove&&confirm('Rimuovere questo annuncio?')){try{await api(`/api/cars/${encodeURIComponent(remove.dataset.delete)}`,{method:'DELETE'});cars=cars.filter(car=>car.id!==remove.dataset.delete);render();toast('Annuncio rimosso')}catch(error){toast(error.message)}}
});
$('#form-cancel').addEventListener('click',()=>showTab('list'));
$('#car-form').addEventListener('submit',async event=>{
  event.preventDefault(); const button=event.submitter; button.disabled=true;
  const car={brand:$('#f-brand').value.trim(),model:$('#f-model').value.trim(),price:Number($('#f-price').value),year:Number($('#f-year').value),km:Number($('#f-km').value),fuel:$('#f-fuel').value,gear:$('#f-gear').value,category:$('#f-category').value,image:$('#f-image').value.trim(),description:$('#f-description').value.trim()};
  try {
    const result=editingId?await api(`/api/cars/${encodeURIComponent(editingId)}`,{method:'PATCH',body:JSON.stringify(car)}):await api('/api/cars',{method:'POST',body:JSON.stringify(car)});
    cars=editingId?cars.map(item=>item.id===editingId?result:item):[result,...cars]; render(); showTab('list'); resetForm(); toast(editingId?'Annuncio aggiornato':'Annuncio pubblicato');
  } catch(error) { toast(error.message); }
  finally { button.disabled=false; }
});
$('#ai-button').addEventListener('click',()=>$('#ai-box').classList.toggle('hidden'));
$('#ai-generate').addEventListener('click',async event=>{
  const button=event.currentTarget, description=$('#ai-description').value.trim();
  if(description.length<10){toast('Scrivi qualche dettaglio in più sull’auto');return}
  button.disabled=true; button.textContent='L’AI sta preparando la bozza…';
  try {
    const draft=await api('/api/assist',{method:'POST',body:JSON.stringify({description})});
    for(const key of ['brand','model','price','year','km','fuel','gear','category','description']) { const field=$(`#f-${key}`); if(field&&draft[key]!==undefined&&draft[key]!==null&&draft[key]!==0)field.value=draft[key]; }
    toast('Bozza AI pronta: verifica i campi prima di salvare');
  } catch(error) { toast(error.message); }
  finally { button.disabled=false; button.textContent='Genera bozza ✦'; }
});

async function loadInventory() {
  try { const result=await api('/api/cars'); if(!Array.isArray(result))throw new Error('Dati catalogo non validi'); cars=result; remoteReady=true; }
  catch { remoteReady=false; cars=location.protocol==='file:'?seedCars:[]; }
  render();
}
loadInventory();
