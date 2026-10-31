window.SoRideStore = (() => {
 const escape = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 function view(r) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(r.departure_time));
  const get=k=>parts.find(p=>p.type===k)?.value || '';
  const date=get('year')+'-'+get('month')+'-'+get('day'),time=get('hour')+':'+get('minute');
  return {...r,id:String(r.ride_id),driver_name:r.driver_name || 'SIIT driver',vehicle:r.model || '',vehicle_color:r.color || '',pickup_location:r.pick_up_location,pickup_detail:r.pick_up_location,trip_date:date,departure_time:time,estimated_arrival:'Not provided',booking_deadline:date+' '+time,available_seats:Number(r.available_seats),price:40};
 }
 async function rides(){return (await SoRideAuth.api('/rides')).map(view);}
 async function bookings(){return (await SoRideAuth.api('/bookings/mine')).map(b=>({...view(b),booking_id:String(b.booking_id),trip_id:String(b.ride_id),seat_count:1,status:b.booking_status.charAt(0).toUpperCase()+b.booking_status.slice(1)}));}
 async function request(id){if(!await SoRideAuth.requireMember())return null;const b=await SoRideAuth.api('/rides/'+encodeURIComponent(id)+'/bookings',{method:'POST',body:'{}'});return {...b,id:String(b.booking_id)};}
 return {escape,view,rides,bookings,request,key:'soride.server'};
})();