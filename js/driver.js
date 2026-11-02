"use strict";

const storageKey = "soride.driver.v1";
const screen = document.querySelector("#screen");
const notice = document.querySelector("#notice");
let state = { vehicles: [], rides: [], requests: [] };
let storageError = false;
const draftKey = "soride.ride-draft.v1";
let draft = {};
try {
  draft = JSON.parse(sessionStorage.getItem(draftKey)) || {};
} catch {
  /* A fresh form is still usable. */
}
function rememberDraft() {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
  } catch {
    /* Storage may be unavailable. */
  }
}
const driverPages = {
  offer: "offer-ride.html",
  vehicles: "my-vehicles.html",
  "add-vehicle": "add-vehicle.html",
  trips: "my-offertrips.html",
  requests: "passenger-requests.html",
};
let requestFilter = "all";
let tripFilter = "all";
const escapeHTML = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const vehicleName = (v) => `${v.brand} ${v.model} (${v.color}) - ${v.plate}`;
const today = () => localDate(new Date());
function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function message(text, error = false) {
  const actions = document.querySelector(
    "#ride-form > .actions-row, #vehicle-form > .actions-row",
  );
  if (actions) actions.before(notice);
  else screen.after(notice);
  notice.textContent = text;
  notice.hidden = false;
  notice.classList.toggle("error", error);
}
function go(route) {
  location.assign(driverPages[route] || driverPages.offer);
}
function heading(title, description) {
  return `<h2 tabindex="-1">${title}</h2><p class="intro">${description}</p>`;
}
function driverPageHeading(title, description) {
  return `<header class="offer-page-header"><p class="offer-page-label">DRIVER</p><h1 tabindex="-1">${title}</h1><p class="offer-subtitle">${description}</p></header>`;
}
function field(name, label, options = {}) {
  return `<div class="form-group ${options.wide ? "wide" : ""}"><label for="${name}">${label}</label><input class="input" id="${name}" name="${name}" type="${options.type || "text"}" ${options.attrs || ""} value="${escapeHTML(draft[name] || "")}" required maxlength="100" ${options.placeholder ? `placeholder="${options.placeholder}"` : ""}>${options.help ? `<small>${options.help}</small>` : ""}</div>`;
}
function stepper(name, label, value, max, help) {
  return `<div class="form-group"><label for="${name}">${label}</label><div class="stepper"><button type="button" data-step="-1" data-for="${name}" aria-label="Decrease ${label.toLowerCase()}">&minus;</button><input type="number" id="${name}" name="${name}" min="1" max="${max}" step="1" value="${value}" required><button type="button" data-step="1" data-for="${name}" aria-label="Increase ${label.toLowerCase()}">+</button></div><small id="${name}-help">${help}</small></div>`;
}
function render() {
  notice.hidden = true;
  const route = document.body.dataset.driverPage || "offer";
  document.querySelectorAll(".nav-links a").forEach((a) => {
    if (a.hash === `#${route}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (route === "add-vehicle") renderVehicleForm();
  else if (route === "vehicle-success") renderVehicleSuccess();
  else if (route === "vehicles") renderVehicles();
  else if (route === "trips") renderTrips();
  else if (route === "requests") renderRequests();
  else renderOffer();
  if (storageError) {
    message(
      "Saved data could not be read. Browser storage must be available to save vehicles and rides.",
      true,
    );
    storageError = false;
  }
}
function renderOffer(guest = false) {
  screen.innerHTML = `<header class="offer-page-header"><p class="offer-page-label">DRIVER</p><h1 tabindex="-1">Offer a Ride</h1><p class="offer-subtitle">Share your available seats with fellow SIIT students travelling to Bangkadi Campus.</p></header>`;
  if (!guest && !state.vehicles.length) {
    screen.innerHTML += `<div class="empty"><div class="car-art" aria-hidden="true"><svg viewBox="0 0 100 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 40 23 16Q25 10 32 10H65Q72 10 74 16L82 40M13 39H84Q90 39 90 47V64H8V47Q8 39 13 39ZM23 33 29 18H66L71 33ZM12 64V72H25V64M72 64V72H86V64M19 49H30M68 49H79M41 54H58"/><circle cx="80" cy="61" r="17" fill="#f6f0f8"/><path d="M80 51V71M70 61H90"/></svg></div><h3>Add a vehicle first</h3><a class="btn btn-primary" href="add-vehicle.html">+ Add a Vehicle</a><a class="back-link" href="index.html">Back to home</a></div><div class="footer-note">After saving your vehicle, you can continue creating your ride.</div>`;
    return;
  }
  screen.innerHTML += `<form id="ride-form"><div class="offer-form-title"><h2>Where are you travelling from?</h2><p>Choose your pickup location, travel time, and available seats.</p></div><div class="form-grid">
    <div class="form-group"><label for="pickup">Pickup Location</label><select id="pickup" name="pickup" required><option value="">Select pickup location</option>${SoRidePickupLocations.map(p=>`<option value="${escapeHTML(p)}" ${draft.pickup===p?'selected':''}>${escapeHTML(p)}</option>`).join('')}</select></div>
    <div class="form-group"><label for="destination">Destination</label><input class="input" id="destination" value="SIIT Bangkadi Campus" readonly></div>
    ${field("date", "Travel date", { type: "date", attrs: `min="${today()}"` })}
    ${field("time", "Departure time", { type: "time" })}

    <div class="form-group"><label for="vehicle">Vehicle</label><select id="vehicle" name="vehicle" required>${guest ? '<option value="">Sign in to select your vehicle</option>' : ""}${state.vehicles.map((v) => `<option value="${escapeHTML(v.id)}" ${draft.vehicle === v.id ? "selected" : ""}>${escapeHTML(vehicleName(v))}</option>`).join("")}</select><small id="vehicle-capacity"></small><a class="text-link" href="add-vehicle.html" id="register-another">+ Register a vehicle</a></div>
    ${stepper("seats", "Seats offered", draft.seats || 1, 8, "")}
    <div class="form-group"><label for="price">Price per seat (THB)</label><input class="input" id="price" name="price" type="text" value="40" readonly></div>
    </div><div class="actions-row"><button class="btn btn-primary" type="submit">Publish Ride</button></div><p class="muted text-center">You approve each passenger request.</p><div class="footer-note">You can manage this ride from the menu after publishing.</div></form>`;
  if (guest) {
    const form = document.querySelector("#ride-form");
    const hint = document.createElement("p");
    hint.className = "info";
    hint.textContent = "Sign in to enter your ride details and publish a ride.";
    form.before(hint);
    let redirecting = false;
    const signIn = (event) => {
      if (event.type !== "submit" && !event.target.closest("input, select, button, a")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.target instanceof HTMLElement) event.target.blur();
      if (redirecting) return;
      redirecting = true;
      location.assign("/login.html?next=" + encodeURIComponent(location.pathname + location.search));
    };
    for (const type of ["pointerdown", "click", "focusin", "keydown", "beforeinput", "submit"]) {
      form.addEventListener(type, signIn, true);
    }
    return;
  }
  updateCapacity();
  document.querySelector("#vehicle").addEventListener("change", updateCapacity);
  document.querySelector("#register-another").addEventListener("click", () => {
    draft = Object.fromEntries(
      new FormData(document.querySelector("#ride-form")),
    );
    rememberDraft();
  });
  document.querySelector("#ride-form").addEventListener("submit", publishRide);
}
function updateCapacity() {
  const v = state.vehicles.find(
    (v) => v.id === document.querySelector("#vehicle").value,
  );
  const seats = document.querySelector("#seats");
  seats.max = v.capacity;
  seats.value = Math.min(Number(seats.value), v.capacity);
  document.querySelector("#vehicle-capacity").textContent =
    `${v.capacity} passenger seats, excluding the driver`;
  document.querySelector("#seats-help").textContent =
    `Maximum ${v.capacity} passenger seats`;
}
function renderVehicleForm() {
  screen.innerHTML =
    heading("My vehicles", "Manage the vehicles you use for shared rides.") +
    `<span class="vehicle-count">${state.vehicles.length} vehicles</span>` +
    `<div class="info"><strong>USE A VEHICLE YOU OWN</strong><br>Enter the details passengers will use to recognise your car.</div><form id="vehicle-form"><div class="form-grid">${field("brand", "Vehicle brand", { placeholder: "e.g. Honda" })}${field("model", "Vehicle model", { placeholder: "e.g. Civic" })}${field("color", "Color", { placeholder: "e.g. Black" })}${field("plate", "Plate number", { placeholder: "Enter your plate number" })}${stepper("capacity", "Passenger capacity", 2, 6, "Maximum passenger seats, excluding the driver.")}</div><div class="actions-row"><button class="btn btn-primary" type="submit">Save and Continue</button><button class="btn btn-secondary" type="button" data-cancel-vehicle>Cancel</button></div></form>`;
  document
    .querySelector("#vehicle-form")
    .addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      for (const key of ["brand", "model", "color", "plate"]) {
        data[key] = data[key].trim();
        if (!data[key])
          return message("Please complete all vehicle details.", true);
      }
      if (
        state.vehicles.some(
          (v) =>
            v.plate.replace(/\s/g, "").toLowerCase() ===
            data.plate.replace(/\s/g, "").toLowerCase(),
        )
      )
        return message(
          "This plate number is already registered. Select the existing vehicle.",
          true,
        );
      data.capacity = Number(data.capacity);
      if (
        !Number.isInteger(data.capacity) ||
        data.capacity < 1 ||
        data.capacity > 6
      )
        return message("Passenger capacity must be between 1 and 6.", true);
      try {
        const result=await SoRideAuth.api('/vehicles',{method:'POST',body:JSON.stringify({model:data.brand+' '+data.model,color:data.color,plate_number:data.plate,seat_capacity:data.capacity})});
        draft.vehicle=String(result.vehicle_id);rememberDraft();location.assign('vehicle-success.html?id='+result.vehicle_id);
      } catch(error){message(error.message,true);}
    });
}
function renderVehicleSuccess() {
  const id = new URLSearchParams(location.search).get("id");
  const vehicle = state.vehicles.find((v) => v.id === id);
  if (!vehicle) {
    screen.innerHTML = `<section class="vehicle-success"><h1>Vehicle not found</h1><p>This vehicle is no longer available in this browser. Check My Vehicles for your saved cars.</p><div class="actions-row"><a class="btn btn-primary" href="my-vehicles.html">My Vehicles</a><a class="btn btn-outline" href="index.html">Return to Home</a></div></section>`;
    return;
  }
  screen.innerHTML = `<section class="vehicle-success" aria-labelledby="vehicle-success-title">
    <div class="vehicle-success-icon" aria-hidden="true">&#10003;</div>
    <p class="vehicle-success-label">VEHICLE ADDED</p>
    <h1 id="vehicle-success-title">Vehicle successfully added!</h1>
    <p>Your vehicle has been saved. You can now offer a ride or manage your vehicles.</p>
    <dl class="vehicle-success-summary">
      <div><dt>Vehicle</dt><dd>${escapeHTML(vehicle.brand)} ${escapeHTML(vehicle.model)}</dd></div>
      <div><dt>Color / Plate</dt><dd>${escapeHTML(vehicle.color)} &middot; ${escapeHTML(vehicle.plate)}</dd></div>
      <div><dt>Passenger capacity</dt><dd>${escapeHTML(vehicle.capacity)} seat${Number(vehicle.capacity) === 1 ? "" : "s"}</dd></div>
    </dl>
    <div class="actions-row"><a class="btn btn-primary" href="offer-ride.html">Offer a Ride</a><a class="btn btn-outline" href="my-vehicles.html">My Vehicles</a></div>
    <p><a class="text-purple" href="index.html">Return to Home</a></p>
    <small>You can manage your saved vehicles from the menu at any time.</small>
  </section>`;
}
async function publishRide(event){
 event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type=submit]');button.disabled=true;
 try{const d=Object.fromEntries(new FormData(form));const date=new Date(d.date+'T'+d.time+':00+07:00');
 if(!Number.isFinite(+date)||date<=new Date())throw new Error('Choose a future departure.');
 await SoRideAuth.api('/rides',{method:'POST',body:JSON.stringify({vehicle_id:Number(d.vehicle),pick_up_location:d.pickup,destination:'BKD Campus',departure_time:date.toISOString(),offered_seats:Number(d.seats)})});
 draft={};rememberDraft();go('trips');}catch(e){message(e.message,true);}finally{button.disabled=false;}
}
function renderVehicles() {
  screen.innerHTML =
    driverPageHeading("My Vehicles", "Manage the vehicles you use for shared rides.") +
    `<span class="vehicle-count">${state.vehicles.length} vehicle${state.vehicles.length === 1 ? "" : "s"}</span><div class="vehicle-list-grid">` +
    state.vehicles
      .map(
        (v) => `<details class="ride-card vehicle-card">
      <summary class="vehicle-summary">
        <span class="vehicle-thumbnail" aria-hidden="true">${window.SoRideCar ? window.SoRideCar.renderCarIcon(v.color) : "&#128663;"}</span>
        <span class="vehicle-title"><strong>${escapeHTML(v.brand)} ${escapeHTML(v.model)} (${escapeHTML(v.color)})</strong><span>${escapeHTML(v.plate)}</span></span>
        <span class="vehicle-chevron" aria-hidden="true"></span>
      </summary>
      <div class="vehicle-details"><dl>
        <dt>Vehicle model</dt><dd>${escapeHTML(v.brand)} ${escapeHTML(v.model)} (${escapeHTML(v.color)})</dd>
        <dt>Plate number</dt><dd>${escapeHTML(v.plate)}</dd>
        <dt>Passenger capacity</dt><dd>${escapeHTML(v.capacity)} passenger${Number(v.capacity) === 1 ? "" : "s"}</dd>
      </dl><button type="button" class="btn btn-danger" data-delete-vehicle="${escapeHTML(v.id)}">Delete Vehicle</button></div>
    </details>`,
      )
      .join("") +
    (state.vehicles.length
      ? ""
      : '<p class="muted">No vehicles registered yet. Add your vehicle to start offering rides.</p>') +
    `</div><div class="vehicle-add-action"><a class="btn btn-primary" href="add-vehicle.html">+ Add a Vehicle</a></div>`;
}
async function deleteVehicle(id){if(!confirm('Delete this vehicle?'))return;try{await SoRideAuth.api('/vehicles/'+encodeURIComponent(id),{method:'DELETE'});await loadDriverPage();message('Vehicle deleted.');}catch(e){message(e.message,true);}}
function renderTrips() {
  const now = new Date();
  const category = (ride) => ride.status === "cancelled"
    ? "cancelled"
    : ride.status === "completed" ? "completed" : "upcoming";
  const rides = state.rides.filter((ride) => tripFilter === "all" || category(ride) === tripFilter);
  const filters = `<div class="filters" role="group" aria-label="Filter offered trips">${[
    ["all", "All"],
    ["upcoming", "Upcoming"],
    ["completed", "Completed"],
    ["cancelled", "Cancelled"],
  ].map(([key, title]) => `<button type="button" class="btn btn-secondary" data-trip-filter="${key}" aria-pressed="${key === tripFilter}">${title} <span class="filter-count">${state.rides.filter((ride) => key === "all" || category(ride) === key).length}</span></button>`).join("")}</div>`;
  let content = "";
  if (!state.rides.length)
    content += `<div class="empty"><h3>No offered trips yet</h3><p class="muted">Your rides will appear here after you publish them.</p></div>`;
  else if (!rides.length)
    content = `<div class="empty"><h3>No ${tripFilter} trips</h3><p class="muted">Choose another category to see your other trips.</p></div>`;
  else
    content +=
      [...rides]
        .reverse()
        .map((r) => {
          const v =
            state.vehicles.find((v) => v.id === r.vehicle) || r.vehicleSnapshot;
          const completed = category(r) === "completed";
          const canComplete = new Date(r.departure_time) <= now;
          return `<article class="ride-card"><div class="driver-card-header"><span class="badge ${r.status === "cancelled" ? "badge-rejected" : completed ? "badge-accepted" : "badge-pending"}">${r.status === "cancelled" ? "Cancelled" : completed ? "Completed" : "Upcoming"}</span></div><h3>${escapeHTML(r.pickup)} &rarr; SIIT (Bangkadi)</h3><dl><dt>Departure</dt><dd>${escapeHTML(r.date)} · ${escapeHTML(r.time)}</dd><dt>Requests close at departure</dt><dd>${escapeHTML(r.deadline.replace("T", " "))}</dd><dt>Seats offered</dt><dd>${r.seats}</dd><dt>Price per seat</dt><dd>THB ${r.price}</dd><dt>Vehicle</dt><dd>${escapeHTML(v ? vehicleName(v) : "Vehicle unavailable")}</dd></dl>${r.status !== "cancelled" && !completed ? `<div class="actions-row"><button type="button" class="btn btn-primary" data-complete="${escapeHTML(r.id)}" ${canComplete ? "" : 'disabled title="Available after departure time"'}>Complete ride</button><a class="btn btn-secondary" href="passenger-requests.html">Passenger requests</a><button class="btn btn-outline" data-cancel="${escapeHTML(r.id)}">Cancel ride</button></div>` : ""}</article>`;
        })
        .join("") +
      `<a class="text-link" href="offer-ride.html">+ Offer another ride</a>`;
  screen.innerHTML = driverPageHeading("My Offered Trips", "Review your saved rides and passenger requests.") +
    `<section class="driver-management-panel" aria-label="Offered trips">${filters}<div class="driver-card-grid">${content}</div></section>`;
}
function requestRideSummary(request) {
  const ride = state.rides.find((r) => r.id === request.rideId);
  if (!ride) return '<p class="muted">Ride details unavailable.</p>';
  const vehicle = state.vehicles.find((v) => v.id === ride.vehicle);
  const destination = ride.destination === 'BKD Campus' ? 'SIIT Bangkadi' : ride.destination;
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok',
  }).format(new Date(ride.date + 'T00:00:00+07:00'));
  return `<section class="request-ride-summary" aria-label="Requested ride">
    <div class="request-ride-heading"><span>Requested ride #${escapeHTML(ride.id)}</span><strong>THB ${escapeHTML(ride.price)} <small>per seat</small></strong></div>
    <p class="request-ride-route">${escapeHTML(ride.pickup)} &rarr; ${escapeHTML(destination)}</p>
    <div class="request-ride-meta"><span>${escapeHTML(date)}</span><span class="request-ride-time">${escapeHTML(ride.time)} (Thailand)</span><span>${escapeHTML(ride.available_seats)} seats left</span></div>
    <p class="request-ride-vehicle">Vehicle: ${escapeHTML(vehicle ? vehicleName(vehicle).trim() : 'Vehicle unavailable')}</p>
  </section>`;
}
function renderRequests() {
  const requests = state.requests.filter(
    (r) => requestFilter === "all" || r.status === requestFilter,
  );
  const filters =
    `<div class="filters">${[
      ["all", "All"],
      ["pending", "Pending"],
      ["accepted", "Accepted"],
      ["rejected", "Rejected"],
    ]
      .map(
        ([key, title]) =>
          `<button class="btn btn-secondary" data-filter="${key}" aria-pressed="${key === requestFilter}">${title} <span class="filter-count">${state.requests.filter((r) => key === "all" || r.status === key).length}</span></button>`,
      )
      .join("")}</div>`;
  let content = "";
  if (!requests.length)
    content = `<div class="empty"><h3>No ${requestFilter === "all" ? "" : requestFilter + " "}requests yet</h3><p class="muted">Passenger requests will appear here when booking services are connected.</p></div>`;
  else
    content = requests
      .map(
        (r) =>
          `<article class="ride-card"><div class="driver-card-header"><span class="badge badge-${r.status === "accepted" ? "accepted" : r.status === "rejected" ? "rejected" : "pending"}">${escapeHTML(r.status)}</span></div><h3>${escapeHTML(r.name)}</h3><p>${Number(r.seats)} seat(s) requested</p>${requestRideSummary(r)}${r.status === "pending" ? `<div class="actions-row"><button class="btn btn-primary" data-request="${escapeHTML(r.id)}" data-decision="accepted">Accept</button><button class="btn btn-outline" data-request="${escapeHTML(r.id)}" data-decision="rejected">Reject</button></div>` : ""}</article>`,
      )
      .join("");
  screen.innerHTML = driverPageHeading("Passenger Requests", "Review requests for your offered rides.") +
    `<section class="driver-management-panel" aria-label="Passenger requests">${filters}<div class="driver-card-grid">${content}</div></section>`;
}
screen.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.complete) {
    if (!confirm("Confirm that you have successfully finished this ride? Any pending passenger requests will expire.")) return;
    button.disabled = true;
    button.textContent = "Completing…";
    try {
      await SoRideAuth.api('/rides/' + encodeURIComponent(button.dataset.complete) + '/complete', { method: 'PATCH', body: '{}' });
      const ride = state.rides.find((r) => r.id === button.dataset.complete);
      if (ride) ride.status = 'completed';
      renderTrips();
      screen.querySelector('h1').focus();
      message('Ride successfully completed. You can find it in Completed trips.');
    } catch (error) {
      message(error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = 'Complete ride';
    }
    return;
  }
  if (button.dataset.tripFilter) {
    tripFilter = button.dataset.tripFilter;
    renderTrips();
    screen.querySelector(`[data-trip-filter="${tripFilter}"]`).focus();
    return;
  }
  if (button.hasAttribute("data-cancel-vehicle")) {
    if (window.history.length > 1) window.history.back();
    else go("vehicles");
    return;
  }
  if (button.dataset.deleteVehicle) {
    deleteVehicle(button.dataset.deleteVehicle);
    return;
  }
  if (button.dataset.step) {
    const input = document.getElementById(button.dataset.for);
    input.value = Math.max(
      Number(input.min),
      Math.min(
        Number(input.max),
        (Number(input.value) || 1) + Number(button.dataset.step),
      ),
    );
  }
  if (button.dataset.filter) {
    requestFilter = button.dataset.filter;
    renderRequests();
  }
  if (
    button.dataset.cancel &&
    confirm("Cancel this ride? This cannot be undone.")
  ) {
    try{await SoRideAuth.api('/rides/'+encodeURIComponent(button.dataset.cancel)+'/cancel',{method:'PATCH',body:'{}'});await loadDriverPage();message('Ride cancelled.');}catch(e){message(e.message,true);}
  }
  if (button.dataset.request) {
    button.disabled=true;
    try{await SoRideAuth.api('/bookings/'+encodeURIComponent(button.dataset.request)+'/status',{method:'PATCH',body:JSON.stringify({status:button.dataset.decision==='accepted'?'confirmed':'rejected'})});await loadDriverPage();}
    catch(e){message(e.message,true);}finally{button.disabled=false;}
  }
});
// Keep bookmarks from the earlier single-page version working.
const legacyRoute = location.hash.slice(1);
if (driverPages[legacyRoute]) location.replace(driverPages[legacyRoute]);
else loadDriverPage();
async function loadDriverPage(){
 try{
  if (document.body.dataset.driverPage === 'offer' && !await SoRideAuth.loadUser()) {
    state = { vehicles: [], rides: [], requests: [] };
    draft = {};
    renderOffer(true);
    return;
  }
  if(!await SoRideAuth.requireMember())return;
  let driver;
  try{driver=await SoRideAuth.api('/drivers/me');}catch(e){if(e.status!==404)throw e;}
  if(!driver){screen.innerHTML=heading('Register as a driver','Approval is required before publishing rides.')+'<form id="registerDriver"><label>Driving licence number <input name="license_no" type="text" inputmode="numeric" pattern="[0-9]{8}" minlength="8" maxlength="8" placeholder="e.g. 01234567" title="Enter exactly 8 digits (0–9)" required></label><button class="btn btn-primary" type="submit">Submit for approval</button></form>';
   document.querySelector('#registerDriver').onsubmit=async e=>{e.preventDefault();try{await SoRideAuth.api('/drivers',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});await loadDriverPage();}catch(error){message(error.message,true);}};return;}
  if(driver.driver_status!=='approved'){screen.innerHTML=heading('Driver profile','Driver status: '+escapeHTML(driver.driver_status))+'<p>Please wait for administrator approval, then refresh this page.</p>';return;}
  const [vehicles,rides]=await Promise.all([SoRideAuth.api('/vehicles/mine'),SoRideAuth.api('/rides/mine')]);
  state.vehicles=vehicles.map(v=>({...v,id:String(v.vehicle_id),brand:'',plate:v.plate_number,capacity:Number(v.seat_capacity)}));
  state.rides=rides.map(r=>{const v=SoRideStore.view(r);return {...r,id:String(r.ride_id),vehicle:String(r.vehicle_id),pickup:r.pick_up_location,date:v.trip_date,time:v.departure_time,deadline:v.trip_date+'T'+v.departure_time,seats:r.offered_seats,price:40,status:r.ride_status==='open'?'published':r.ride_status};});
  state.requests=[];
  if(document.body.dataset.driverPage==='requests'){
   const groups=await Promise.all(rides.map(async ride=>(await SoRideAuth.api('/rides/'+ride.ride_id+'/bookings')).map(b=>({...b,id:String(b.booking_id),rideId:String(ride.ride_id),name:(b.first_name+' '+b.last_name).trim(),seats:1,status:b.booking_status==='confirmed'?'accepted':b.booking_status}))));
   state.requests=groups.flat();
  }
  render();
 }catch(e){message(e.message,true);}
}
