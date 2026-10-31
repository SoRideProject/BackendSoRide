(async()=>{
 const message=document.querySelector('#message');
 const status=document.querySelector('#googleStatus');
 const showError=text=>{message.textContent=text;if(status) status.hidden=true;};
 try {
 const {googleClientId}=await SoRideAuth.api('/api/config');
 if(!googleClientId) throw new Error('Google Client ID is missing. Set GOOGLE_CLIENT_ID or restore config/google-public.json, then restart the server.');
 let count=0;
 const timer=setInterval(()=>{
 if(!window.google?.accounts?.id){if(++count>100){clearInterval(timer);showError('Google could not load. Check your connection and reload.');}return;}
 clearInterval(timer);
 google.accounts.id.initialize({client_id:googleClientId,callback:async({credential})=>{
 try {
 const {user}=await SoRideAuth.api('/api/auth/google',{method:'POST',body:JSON.stringify({credential})});
 const next=new URLSearchParams(location.search).get('next');
 const safe=next && /^\/(?!\/)/.test(next) && !next.includes('\\') ? next : '/index.html';
 location.assign(user.phone?safe:'/profile.html');
 }catch(e){showError(e.message);}
 }});
 const width=Math.min(345,Math.floor(document.querySelector('.google-signin-area').getBoundingClientRect().width));
 google.accounts.id.renderButton(document.querySelector('#googleButton'),{theme:'outline',size:'large',shape:'pill',width});
 if(status) status.hidden=true;
 },100);
 }catch(e){showError(e.message);}
})();