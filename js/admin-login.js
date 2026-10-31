document.querySelector('#adminForm').onsubmit=async event=>{
 event.preventDefault();try{await SoRideAuth.api('/api/admin/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(event.target)))});location.assign('/admin/index.html');}catch(e){document.querySelector('#message').textContent=e.message;}
};