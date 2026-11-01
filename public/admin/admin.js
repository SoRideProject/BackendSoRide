(async()=>{
 const main=document.querySelector('main'),page=document.body.dataset.adminPage;
 const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 async function api(url,options={}){const token=sessionStorage.getItem('sorideAdminToken');if(!token){location.replace('/admin-login.html');throw new Error('Admin sign in required');}const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});const data=await response.json();if(response.status===401){sessionStorage.removeItem('sorideAdminToken');location.replace('/admin-login.html');}if(!response.ok)throw new Error(data.error||'Request failed');return data;}
 const summary=await api('/admin/summary');
 main.innerHTML='<div id="adminContent"></div><p id="adminFeedback" role="status"></p>';
 const heading=(title,description)=>`<header class="page-header find-header"><p class="page-label">ADMINISTRATION</p><h1>${title}</h1><p class="find-subtitle">${description}</p></header>`;
 const empty=message=>`<div class="card admin-empty">${message}</div>`;
 const status=value=>`<span class="badge admin-status">${escape(value)}</span>`;
 const content=document.querySelector('#adminContent'),feedback=document.querySelector('#adminFeedback');
 const menuRoot=document.getElementById('adminMenuRoot');
 const menuButton=document.getElementById('adminMenuButton');
 const links=[
  ['overview','/admin/index.html','▦','Overview'],
  ['students','/admin/student-verification.html','✓','Students and driver approval'],
  ['trips','/admin/trips.html','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="17" height="16" rx="2"/><path d="M7 3v4m9-4v4M3 10h17M7 14h2m3 0h2m-7 3h2"/><circle cx="18" cy="18" r="4" fill="#6d1f7c"/><path d="M18 16v2l1 1"/></svg>','Trip monitoring']
 ];
 menuRoot.innerHTML=`
  <div class="menu-overlay" id="adminMenuOverlay"></div>
  <aside class="side-menu" id="adminSideMenu" aria-label="Admin menu" inert>
   <div class="side-menu-header">
    <h2 class="side-menu-title"><a href="/admin/index.html" style="color:inherit;text-decoration:none">HOME</a></h2>
    <button class="menu-close" id="adminMenuClose" type="button" aria-label="Close menu">×</button>
   </div>
   <hr class="menu-divider">
   <nav class="menu-links" aria-label="Administration">
    ${links.map(([key,href,icon,label])=>`<a href="${href}" class="menu-link${page===key?' active':''}"${page===key?' aria-current="page"':''}><span class="menu-icon" aria-hidden="true">${icon}</span><span>${label}</span></a>`).join('')}
   </nav>
   <div class="bottom-section">
    <hr class="menu-divider">
    <a href="/admin-login.html" class="logout-link" id="adminLogout"><span class="menu-icon" aria-hidden="true">↪</span><span>Admin logout</span></a>
   </div>
  </aside>`;
 const drawer=document.getElementById('adminSideMenu');
 const overlay=document.getElementById('adminMenuOverlay');
 const closeButton=document.getElementById('adminMenuClose');
 menuButton.setAttribute('aria-controls','adminSideMenu');
 menuButton.setAttribute('aria-expanded','false');
 function closeMenu(){
  drawer.classList.remove('active');
  overlay.classList.remove('active');
  drawer.inert=true;
  menuButton.setAttribute('aria-expanded','false');
  menuButton.focus();
 }
 menuButton.addEventListener('click',()=>{
  drawer.inert=false;
  drawer.classList.add('active');
  overlay.classList.add('active');
  menuButton.setAttribute('aria-expanded','true');
  closeButton.focus();
 });
 closeButton.addEventListener('click',closeMenu);
 overlay.addEventListener('click',closeMenu);
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && drawer.classList.contains('active')) closeMenu();
 });
 document.querySelector('#adminLogout').onclick=()=>{sessionStorage.removeItem('sorideAdminToken');};
 if(page==='students'){
 const [students,drivers]=await Promise.all([api('/admin/students'),api('/admin/drivers?status=all')]);
 content.innerHTML=heading('Students and driver approval','Review driving licences and manage the SoRIDE community.')+
 '<section class="admin-section"><h2>Driver applications</h2><div class="admin-card-grid">'+(drivers.map(d=>`<article class="ride-card"><div class="admin-card-heading"><h3>${escape(d.first_name+' '+d.last_name)}</h3>${status(d.driver_status)}</div><p>${escape(d.email)}</p><p>Licence: ${escape(d.license_no)}</p><div class="admin-actions">${['approved','suspended'].map(value=>`<button class="btn ${value==='approved'?'btn-primary':'btn-outline'}" type="button" data-driver="${escape(d.driver_id)}" data-status="${value}" ${value===d.driver_status?'disabled':''}>${{approved:'Approve',suspended:'Suspend'}[value]}</button>`).join('')}</div></article>`).join('')||empty('No driver applications yet.'))+'</div></section><section class="admin-section"><h2>Students</h2><div class="admin-card-grid">'+(students.map(s=>`<article class="ride-card"><h3>${escape(s.first_name+' '+s.last_name)}</h3><p>${escape(s.student_id)}</p><p>${escape(s.email)}</p></article>`).join('')||empty('No students yet.'))+'</div></section>';
 content.onclick=async e=>{const b=e.target.closest('[data-driver]');if(!b)return;const d=drivers.find(d=>String(d.driver_id)===b.dataset.driver);b.disabled=true;try{await api('/admin/drivers/'+d.driver_id+'/status',{method:'PATCH',body:JSON.stringify({status:b.dataset.status,previous_status:d.driver_status,license_no:d.license_no})});location.reload();}catch(error){feedback.textContent=error.message;b.disabled=false;}};
 }else if(page==='trips'){
 const trips=await api('/admin/trips');
 const category=ride=>ride.ride_status==='cancelled'?'cancelled':
   ride.ride_status==='completed'?'completed':'upcoming';
 const categories=[['all','All'],['upcoming','Upcoming'],['completed','completed'],['cancelled','Cancelled']];
 let selectedCategory='all';
 function renderTrips(){
  const visible=trips.filter(ride=>selectedCategory==='all' || category(ride)===selectedCategory);
  content.innerHTML=heading('Trip monitoring','View routes, departure times and seat availability.')+
   `<div class="admin-trip-filters" role="group" aria-label="Filter trips">${categories.map(([key,label])=>`<button type="button" class="btn ${selectedCategory===key?'btn-primary':'btn-secondary'}" data-trip-category="${key}" aria-pressed="${selectedCategory===key}">${label} <span>${trips.filter(ride=>key==='all' || category(ride)===key).length}</span></button>`).join('')}</div>`+
   '<div class="admin-card-grid">'+(visible.map(r=>`<article class="ride-card"><div class="admin-card-heading"><span class="page-label">TRIP #${escape(r.ride_id)}</span>${status(category(r))}</div><h3>${escape(r.pick_up_location)} → ${escape(r.destination)}</h3><p>${escape(r.departure_time)}</p><p>${escape(r.available_seats)} of ${escape(r.offered_seats)} seats available</p><p>${escape(r.model)} · ${escape(r.plate_number)}</p></article>`).join('')||empty(selectedCategory==='all'?'No trips yet.':`No ${selectedCategory} trips.`))+'</div>';
 }
 content.addEventListener('click',event=>{
  const button=event.target.closest('[data-trip-category]');
  if(!button)return;
  selectedCategory=button.dataset.tripCategory;
  renderTrips();
  content.querySelector(`[data-trip-category="${selectedCategory}"]`).focus();
 });
 renderTrips();
 }else if(page==='profile'){
 content.innerHTML=heading('Admin profile','Your administration workspace.')+'<section class="card"><h2>Administrator</h2><p class="card-text">Manage students, driver applications and trips through the admin menu.</p><a class="btn btn-primary mt-20" href="/admin/index.html">Go to overview</a></section>';
 }else{
 content.innerHTML=heading('System overview','Monitor students, trips and booking activity across SoRIDE.')+
 `<section class="admin-welcome"><p class="page-label">SORIDE COMMUNITY</p><h2>A clear view of every journey.</h2><p>Manage your carpool community from one place.</p><a class="btn btn-primary" href="/admin/trips.html">View trips</a></section><section class="admin-stat-grid" aria-label="Community statistics">${[['Students',summary.students],['Future open rides',summary.active_rides],['Bookings',summary.bookings],['Confirmed bookings',summary.confirmed]].map(([label,value])=>`<article class="card"><p class="card-text">${label}</p><strong class="admin-stat-value">${escape(value)}</strong></article>`).join('')}</section>`;
 }
})().catch(e=>{const target=document.querySelector('#adminFeedback')||document.querySelector('main');target.textContent=e.message;});
