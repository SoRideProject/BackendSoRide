window.SoRideAuth = {
 user: window.SoRideSessionUser,
 async api(url, options={}) {
   const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...options.headers}});
   const data=await response.json(); if(!response.ok) throw new Error(data.error || 'Request failed');return data;
 },
 async requireMember() {
   let user; try {({user}=await this.api('/api/me'));}catch(e){alert(e.message);return false;}
   if(!user){location.assign('/login.html?next='+encodeURIComponent(location.pathname+location.search));return false;}
   this.user=user;
   if(!user.phone){location.assign('/profile.html');return false;}
   return true;
 }
};
// Gate prototype mutations with a fresh server session check. The local data itself is not secure.
document.addEventListener('DOMContentLoaded',()=>{
 for(const form of document.querySelectorAll('form')) form.dataset.authChecked='';
 document.addEventListener('submit',async event=>{
   if(['login.html','admin-login.html','profile.html'].some(p=>location.pathname.endsWith(p))) return;
   if(event.target.dataset.authChecked==='yes'){event.target.dataset.authChecked='';return;}
   event.preventDefault();event.stopImmediatePropagation();
   if(await SoRideAuth.requireMember()){event.target.dataset.authChecked='yes';event.target.requestSubmit(event.submitter);}
 },true);
 document.addEventListener('click',async event=>{
   const button=event.target.closest('button');
   if(!button || button.disabled || button.dataset.checked==='yes') {if(button) delete button.dataset.checked;return;}
   const publicPage=['/','/index.html','/find-ride.html','/trip-detail.html'].includes(location.pathname);
   if(publicPage && !/book|request|reserve|confirm/i.test(button.textContent)) return;
   if(['menuToggle','menuClose','myTripsButton'].includes(button.id)) return;
   if(['/login.html','/admin-login.html','/profile.html'].includes(location.pathname)) return;
   event.preventDefault();event.stopImmediatePropagation();
   if(await SoRideAuth.requireMember()){button.dataset.checked='yes';button.click();}
 },true);
});
