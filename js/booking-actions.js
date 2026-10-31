async function addBookingActions(booking){
 const panel=document.querySelector('#statusPanel');
 const note=document.createElement('p');note.setAttribute('role','status');panel.append(note);
 if(['pending','confirmed'].includes(booking.booking_status)&&booking.payment_status!=='paid'){
 const cancel=document.createElement('button');cancel.type='button';cancel.className='btn btn-outline';cancel.textContent='Cancel request / booking';
 cancel.onclick=async()=>{if(!confirm('Cancel this booking?'))return;cancel.disabled=true;try{await SoRideAuth.api('/bookings/'+booking.booking_id+'/cancel',{method:'PATCH',body:'{}'});location.reload();}catch(e){note.textContent=e.message;cancel.disabled=false;}};panel.append(cancel);}
 if(booking.booking_status==='confirmed'){
 const pay=document.createElement('a');pay.className='btn btn-primary';pay.href='payment.html?id='+encodeURIComponent(booking.booking_id);pay.textContent=booking.payment_status==='paid'?'Paid ฿40 — demo only':'Pay ฿40 — demo';panel.append(pay);
 }
}