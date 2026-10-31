(async()=>{
 if(!await SoRideAuth.requireMember())return;
 const target=document.querySelector('main');const id=new URLSearchParams(location.search).get('id');
 if(!id)throw new Error('Choose a booking from My Bookings first.');
 const payment=await SoRideAuth.api('/payments',{method:'POST',body:JSON.stringify({booking_id:Number(id)})});
 target.replaceChildren();const title=document.createElement('h1');title.textContent='Demo payment · ฿40';
 const notice=document.createElement('p');notice.textContent='Demo only — no money is transferred. Do not make a real transfer.';
 const img=document.createElement('img');img.src='/images/demo-qr.png';img.alt='Demo QR picture';img.width=220;
 const status=document.createElement('p');status.setAttribute('role','status');
 const button=document.createElement('button');button.type='button';button.className='btn btn-primary';button.textContent='Confirm demo payment';
 function paid(){status.textContent='Paid ฿40 — demo only. Paid bookings cannot be cancelled.';button.hidden=true;img.hidden=true;}
 button.onclick=async()=>{button.disabled=true;try{await SoRideAuth.api('/payments/'+payment.payment_id+'/paid',{method:'PATCH',body:'{}'});paid();}catch(e){status.textContent=e.message;button.disabled=false;}};
 const back=document.createElement('a');back.href='my-bookings.html';back.textContent='Back to My Bookings';target.append(title,notice,img,status,button,back);if(payment.payment_status==='paid')paid();
})().catch(e=>{document.querySelector('main').textContent=e.message;});