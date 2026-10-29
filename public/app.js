const message = document.querySelector('#message');
const loginMessage = document.querySelector('#loginMessage');
const loginDialog = document.querySelector('#loginDialog');
const loginButton = document.querySelector('#loginButton');
const logoutButton = document.querySelector('#logoutButton');
const memberSection = document.querySelector('#memberSection');
const profileSection = document.querySelector('#profileSection');
const myProfileButton = document.querySelector('#myProfileButton');

let token = sessionStorage.getItem('sorideToken') || '';
let pendingAction = null;
let authMode = 'login';
let googleReady = false;
function renderGoogle() {
  if (googleReady && loginDialog.open) {
    document.querySelector('#googleButton').replaceChildren();
    google.accounts.id.renderButton(document.querySelector('#googleButton'), { theme: 'outline', size: 'large', width: 260 });
  }
}
function showAuth(mode) {
  authMode = mode;
  document.querySelector('#signupFields').hidden = mode !== 'signup';
  document.querySelector('#loginTitle').textContent = mode === 'signup' ? 'Sign up / Complete your profile' : 'Login with Google';
  document.querySelector('#switchAuth').textContent = mode === 'signup' ? 'Already registered? Login' : 'New member or missing phone? Sign up';
  loginMessage.textContent = '';
  loginDialog.returnValue = '';
  if (!loginDialog.open) loginDialog.showModal();
  requestAnimationFrame(renderGoogle);
}


function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? 'error' : 'success';
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function requireLogin(action) {
  if (token) return action();
  pendingAction = action;
  loginMessage.textContent = 'Sign in before using this function.';
  showAuth('login');
  return Promise.resolve();
}

function rideCard(ride) {
  const card = document.createElement('article');
  card.className = 'ride-card';

  const details = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = `${ride.pick_up_location} → ${ride.destination}`;
  const time = document.createElement('p');
  time.textContent = new Date(ride.departure_time).toLocaleString();
  const car = document.createElement('p');



  car.textContent = `${ride.model} · ${ride.available_seats} seat(s) available · THB 40`;

  details.append(title, time, car);

  const controls = document.createElement('div');
  controls.className = 'booking-controls';
  const seatLabel = document.createElement('span');
  seatLabel.textContent = '1 seat for yourself';

  const bookButton = document.createElement('button');
  bookButton.type = 'button';
  bookButton.textContent = 'Request a seat';
  bookButton.disabled = ride.available_seats < 1;
  bookButton.addEventListener('click', () => {
    requireLogin(() => bookRide(ride.ride_id))
      .catch(error => showMessage(error.message, true));
  });
  controls.append(seatLabel, bookButton);
  card.append(details, controls);
  return card;
}

async function loadRides() {
  const rides = await api('/rides');
  const list = document.querySelector('#rides');
  if (!rides.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No rides are available right now.';
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...rides.map(rideCard));
}

async function bookRide(rideId) {
  await api(`/rides/${rideId}/bookings`, {
    method: 'POST',
    body: JSON.stringify({ number_of_seats: 1 })
  });
  showMessage('Request sent. Waiting for driver approval.');
  await Promise.all([loadRides(), loadBookings()]);
  memberSection.scrollIntoView({ behavior: 'smooth' });
}

function bookingCard(booking) {
  const card = document.createElement('article');
  card.className = 'ride-card';
  const details = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = `${booking.pick_up_location} → ${booking.destination}`;
  const summary = document.createElement('p');
  summary.textContent =
    `${new Date(booking.departure_time).toLocaleString()} · 1 seat · `; const status = document.createElement('span');
  status.textContent = booking.booking_status;
  if (booking.booking_status === 'cancelled') status.className = 'booking-status-cancelled';
  summary.append(status);
  details.append(title, summary);
  if (booking.booking_status === 'confirmed') {
    const paymentStatus = document.createElement('p');
    paymentStatus.textContent = booking.payment_status === 'paid'
      ? 'Paid ฿40 — demo only'
      : 'Unpaid · ฿40';
    paymentStatus.dataset.paymentStatus = '';
    details.append(paymentStatus);
  }
  if (booking.booking_status === 'confirmed') {
    const paymentStatus = document.createElement('p');
    paymentStatus.textContent = booking.payment_status === 'paid'
      ? 'Paid ฿40 — demo only'
      : 'Unpaid · ฿40';
    paymentStatus.dataset.paymentStatus = '';
    details.append(paymentStatus);
  }
  card.append(details);

  if (['pending', 'confirmed'].includes(booking.booking_status)) {
    const cancelButton = document.createElement('button');
    cancelButton.dataset.cancelBooking = '';
    if (booking.payment_status === 'paid') {
      cancelButton.disabled = true;
      cancelButton.textContent = 'Paid bookings cannot be cancelled';
    }
    cancelButton.type = 'button';
    cancelButton.textContent = booking.booking_status === 'pending'
      ? 'Cancel request'
      : 'Cancel booking';
    cancelButton.addEventListener('click', async () => {
      try {
        await api(`/bookings/${booking.booking_id}/cancel`, {
          method: 'PATCH',
          body: '{}'
        });
        showMessage('Booking cancelled.');
        await Promise.all([loadBookings(), loadRides()]);
      } catch (error) {
        showMessage(error.message, true);
      }
    });
    card.append(cancelButton);
  }
  if (booking.booking_status === 'confirmed') {
    const payButton = document.createElement('button');
    payButton.type = 'button';
    payButton.textContent = 'Pay ฿40 / View payment';

    const paymentPanel = document.createElement('div');

    payButton.addEventListener('click', async () => {
      payButton.disabled = true;

      try {
        await showDemoPayment(booking.booking_id, paymentPanel, card);
      } finally {
        payButton.disabled = false;
      }
    });

    card.append(payButton, paymentPanel);
  }
  return card;
}

// Show a static demo QR and let the passenger simulate payment.
async function showDemoPayment(bookingId, panel, card) {
  panel.textContent = 'Loading payment…';

  try {
    const payment = await api('/payments', {
      method: 'POST',
      body: JSON.stringify({ booking_id: bookingId })
    });

    panel.replaceChildren();

    // A paid booking cannot be cancelled under our current demo rule.
    function showPaid() {
      const paymentLabel = card.querySelector('[data-payment-status]');
      if (paymentLabel) {
        paymentLabel.textContent = 'Paid ฿40 — demo only';
      }
      panel.replaceChildren();

      const message = document.createElement('p');
      message.textContent =
        'Paid ฿40 — demo payment only. No money was transferred.';
      panel.append(message);

      const cancel = card.querySelector('[data-cancel-booking]');
      if (cancel) {
        cancel.disabled = true;
        cancel.textContent = 'Paid bookings cannot be cancelled';
      }
    }

    if (payment.payment_status === 'paid') {
      showPaid();
      return;
    }

    const notice = document.createElement('p');
    notice.textContent = 'Demo only — no money is transferred. Fare: ฿40.';

    const image = document.createElement('img');
    image.src = "/TheGoat's_QR.jpeg";
    image.alt = 'Demo payment QR image';
    image.width = 220;
    image.style.maxWidth = '100%';

    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.textContent = 'Confirm demo payment';

    const feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');

    confirmButton.addEventListener('click', async () => {
      confirmButton.disabled = true;
      feedback.textContent = 'Confirming…';

      try {
        await api(`/payments/${payment.payment_id}/paid`, {
          method: 'PATCH',
          body: '{}'
        });

        showPaid();
      } catch (error) {
        feedback.textContent = error.message;
        confirmButton.disabled = false;
      }
    });

    panel.append(notice, image, confirmButton, feedback);
  } catch (error) {
    panel.textContent = error.message;
  }
}

async function loadBookings() {
  const bookings = await api('/bookings/mine');
  const list = document.querySelector('#bookings');
  if (!bookings.length) {
    const empty = document.createElement('p');
    empty.textContent = 'You do not have any bookings yet.';
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...bookings.map(bookingCard));
}

async function loadProfile() {
  const profile = await api('/students/me');
  document.querySelector('#profileStudentId').textContent = profile.student_id;
  document.querySelector('#profileName').textContent = `${profile.first_name} ${profile.last_name}`.trim() || 'Not provided';
  document.querySelector('#profileEmail').textContent = profile.email;
  document.querySelector('#profilePhone').textContent = profile.phone || 'Not provided';
  document.querySelector('#profilePhoneInput').value = profile.phone || '';
  const picture = document.querySelector('#profilePicture');
  picture.hidden = !profile.picture_url;
  if (profile.picture_url) picture.src = profile.picture_url;
  else picture.removeAttribute('src');
  document.querySelector('#memberName').textContent =
    `Signed in as ${profile.first_name} ${profile.last_name} (${profile.student_id})`;
}

async function enterMemberArea() {
  await loadProfile();
  profileSection.hidden = false;
  memberSection.hidden = false;
  myProfileButton.hidden = false;
  loginButton.hidden = true;
  document.querySelector('#signupButton').hidden = true;
  logoutButton.hidden = false;
  await loadBookings();
}

async function onGoogleCredential(response) {
  const phone = document.querySelector('#phone').value.trim();
  if (authMode === 'signup' && !/^0[0-9]{9}$/.test(phone)) {
    loginMessage.textContent = 'Enter your 10-digit Thai phone number.';
    return;
  }

  try {
    loginMessage.textContent = 'Signing in...';
    const data = await api(authMode === 'signup' ? '/auth/signup' : '/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        credential: response.credential,
        phone
      })
    });
    if (authMode === 'signup') {
      showAuth('login');
      loginMessage.textContent = 'Registration complete. Please log in with Google.';
      return;
    }
    token = data.token;
    sessionStorage.setItem('sorideToken', token);
    await enterMemberArea();
    loginDialog.close();
    showMessage('Signed in successfully.');
    if (['#offerSection', '#vehiclesSection', '#driverSection'].includes(location.hash)) await loadDriverJourney();

    const action = pendingAction;
    pendingAction = null;
    if (action) {
      try {
        await action();
      } catch (error) {
        showMessage(error.message, true);
      }
    }
  } catch (error) {
    sessionStorage.removeItem('sorideToken');
    token = '';
    loginMessage.textContent = error.message;
  }
}

function openLogin() {
  pendingAction = null;
  loginMessage.textContent = '';
  showAuth('login');
}

document.querySelector('#refresh').addEventListener('click', () => {
  loadRides().catch(error => showMessage(error.message, true));
});

document.querySelector('#refreshBookings').addEventListener('click', () => {
  loadBookings().catch(error => showMessage(error.message, true));
});

document.querySelector('#myBookingsButton').addEventListener('click', () => {
  requireLogin(async () => {
    await loadBookings();
    memberSection.scrollIntoView({ behavior: 'smooth' });
  }).catch(error => showMessage(error.message, true));
});

myProfileButton.addEventListener('click', () => {
  profileSection.scrollIntoView({ behavior: 'smooth' });
});

document.querySelector('#updatePhoneForm').addEventListener('submit', async event => {
  event.preventDefault();
  const phone = document.querySelector('#profilePhoneInput').value.trim();
  const status = document.querySelector('#profileMessage');
  if (!/^0[0-9]{9}$/.test(phone)) {
    status.textContent = 'Enter a 10-digit Thai phone number.';
    status.className = 'error';
    return;
  }
  const button = document.querySelector('#updatePhoneButton');
  button.disabled = true;
  status.textContent = 'Saving...';
  status.className = '';
  try {
    await api('/students/me', { method: 'PATCH', body: JSON.stringify({ phone }) });
    await loadProfile();
    status.textContent = 'Phone number updated.';
    status.className = 'success';
  } catch (error) {
    status.textContent = error.message;
    status.className = 'error';
  } finally {
    button.disabled = false;
  }
});

loginButton.addEventListener('click', openLogin);
document.querySelector('#signupButton').addEventListener('click', () => showAuth('signup'));
document.querySelector('#switchAuth').addEventListener('click', () => showAuth(authMode === 'signup' ? 'login' : 'signup'));

logoutButton.addEventListener('click', () => {
  sessionStorage.removeItem('sorideToken');
  token = '';
  pendingAction = null;
  profileSection.hidden = true;
  memberSection.hidden = true;
  myProfileButton.hidden = true;
  document.querySelector('#profileMessage').textContent = '';
  loginButton.hidden = false;
  document.querySelector('#signupButton').hidden = false;
  logoutButton.hidden = true;
  showMessage('Signed out. You can continue browsing rides.');
});

loginDialog.addEventListener('close', () => {
  if (loginDialog.returnValue === 'cancel') pendingAction = null;
});

fetch('/config')
  .then(response => response.json())
  .then(({ googleClientId }) => {
    if (!googleClientId) {
      loginMessage.textContent = 'GOOGLE_CLIENT_ID is missing in .env.';
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: onGoogleCredential
      });
      googleReady = true;
      requestAnimationFrame(renderGoogle);
    };
    script.onerror = () => { loginMessage.textContent = 'Google could not load. Please refresh and try again.'; };
    document.head.append(script);
  })
  .catch(error => {
    loginMessage.textContent = error.message;
  });

loadRides().catch(error => showMessage(error.message, true));

if (token) {
  enterMemberArea().catch(() => {
    sessionStorage.removeItem('sorideToken');
    token = '';
  });
}


// Driver journey: sign in, register, add a vehicle, then publish a ride.
const offerStatus = document.querySelector('#offerStatus');
const vehicleStatus = document.querySelector('#vehicleStatus');
const driverStatus = document.querySelector('#driverStatus');
let currentDriver = null;
let editingVehicleId = null;
let driverVehicles = [];
let journeyRequest = 0;
let myRidesRequest = 0;
function updateSeatLimit() {
  const vehicle = driverVehicles.find(v => String(v.vehicle_id) === document.querySelector('#rideVehicle').value);
  const input = document.querySelector('#offeredSeats');
  input.max = vehicle ? vehicle.seat_capacity : 1;
  input.value = Math.min(Number(input.value) || 1, Number(input.max));
  document.querySelector('#seatHint').textContent = `Maximum ${input.max} passenger seats.`;
}
async function loadDriverJourney() {
  const request = ++journeyRequest;
  loadMyRides();
  for (const id of ['driverForm', 'driverDetails', 'driverLogin', 'vehicleLogin', 'vehicleForm', 'rideForm', 'noVehicle', 'offerLogin']) document.getElementById(id).hidden = true;
  resetVehicleEditor();
  currentDriver = null;
  document.querySelector('#driverDetails').replaceChildren();
  document.querySelector('#driverForm').reset();
  document.querySelector('#vehicleList').replaceChildren();
  driverStatus.textContent = offerStatus.textContent = vehicleStatus.textContent = token ? 'Loading driver profile…' : 'Sign in to register your vehicle and offer a ride.';
  if (!token) { for (const id of ['offerLogin', 'driverLogin', 'vehicleLogin']) document.getElementById(id).hidden = false; return; }
  try {
    let driver;
    try { driver = await api('/drivers/me'); }
    catch (error) { if (error.status !== 404) throw error; }
    if (request !== journeyRequest) return;
    currentDriver = driver || null;
    document.querySelector('#driverForm').hidden = Boolean(driver);
    if (!driver) {
      driverStatus.textContent = offerStatus.textContent = 'First, complete your driver profile.';
      vehicleStatus.textContent = 'Register as a driver from Offer a Ride first.';
      document.querySelector('#driverForm').hidden = false;
      return;
    }
    driverStatus.textContent = `Driver status: ${driver.driver_status}`;
    const details = document.querySelector('#driverDetails');
    details.hidden = false;
    for (const [label, value] of [['Driver ID', driver.driver_id], ['Licence number', driver.license_no], ['Approval status', driver.driver_status]]) {
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = value || 'Not provided';
      details.append(dt, dd);
    }

    if (driver.driver_status !== 'approved') {
      driverStatus.textContent = offerStatus.textContent = vehicleStatus.textContent = driver.driver_status === 'pending'
        ? 'Your driver profile is awaiting approval. You can continue once it is approved.'
        : 'Your driver profile is not approved. Please contact the administrator.';
      return;
    }
    const vehicles = await api('/vehicles/mine');
    if (request !== journeyRequest) return;
    driverVehicles = vehicles;
    offerStatus.textContent = '';
    vehicleStatus.textContent = `${vehicles.length} vehicle(s)`;
    document.querySelector('#vehicleForm').hidden = false;
    document.querySelector('#noVehicle').hidden = vehicles.length > 0;
    document.querySelector('#rideForm').hidden = !vehicles.length;
    document.querySelector('#rideVehicle').replaceChildren(...vehicles.map(v => new Option(`${v.model}${v.color ? ` (${v.color})` : ''} · ${v.plate_number}`, v.vehicle_id)));
    document.querySelector('#vehicleList').replaceChildren(...vehicles.map(v => {
      const card = document.createElement('article'); card.className = 'ride-card';
      const details = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = `${v.model}${v.color ? ` (${v.color})` : ''}`;
      const description = document.createElement('p'); description.textContent = `${v.plate_number} · ${v.seat_capacity} passenger seats`;
      details.append(title, description);
      const actions = document.createElement('div'); actions.className = 'vehicle-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = 'Edit';
      edit.addEventListener('click', () => {
        editingVehicleId = v.vehicle_id;
        const form = document.querySelector('#vehicleForm');
        for (const name of ['model', 'color', 'plate_number', 'seat_capacity']) form.elements[name].value = v[name] ?? '';
        document.querySelector('#vehicleFormTitle').textContent = 'Edit vehicle';
        document.querySelector('#vehicleEditHint').hidden = false;
        form.querySelector('button[type=submit]').textContent = 'Save changes';
        document.querySelector('#cancelVehicleEdit').hidden = false;
        form.scrollIntoView({ behavior: 'smooth' }); form.elements.model.focus();
      });
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Delete'; remove.className = 'danger-button';
      remove.addEventListener('click', async () => {
        if (!confirm(`Delete ${v.model} (${v.plate_number})?`)) return;
        remove.disabled = true;
        try {
          await api(`/vehicles/${v.vehicle_id}`, { method: 'DELETE' });
          await loadDriverJourney(); vehicleStatus.textContent = 'Vehicle deleted.';
        } catch (error) { vehicleStatus.textContent = error.message; }
        finally { remove.disabled = false; }
      });
      actions.append(edit, remove); card.append(details, actions);
      return card;
    }));
    updateSeatLimit();
  } catch (error) { if (request === journeyRequest) driverStatus.textContent = offerStatus.textContent = vehicleStatus.textContent = error.message; }
}
function routeJourney() {
  const page = location.hash;
  document.querySelector('#driverSection').hidden = page !== '#driverSection';
  document.querySelector('#offerSection').hidden = page !== '#offerSection';
  document.querySelector('#vehiclesSection').hidden = page !== '#vehiclesSection';
  const inJourney = ['#offerSection', '#vehiclesSection', '#driverSection'].includes(page);
  document.querySelector('.hero').hidden = inJourney;
  document.querySelector('#ridesSection').hidden = inJourney;
  if (inJourney) {
    loadDriverJourney();
    document.querySelector(page).scrollIntoView({ behavior: 'smooth' });
  }
}
window.addEventListener('hashchange', routeJourney);
document.querySelector('#rideVehicle').addEventListener('change', updateSeatLimit);
document.querySelector('#offerLogin').addEventListener('click', () => requireLogin(loadDriverJourney));
logoutButton.addEventListener('click', loadDriverJourney);
function journeyForm(id, status, submit) {
  document.getElementById(id).addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = 'Saving…';
    try { await submit(Object.fromEntries(new FormData(form)), form); }
    catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  });
}
journeyForm('driverForm', driverStatus, async (data, form) => {
  await api('/drivers', { method: 'POST', body: JSON.stringify({ license_no: data.license_no }) });
  form.reset(); await loadDriverJourney();
});
journeyForm('vehicleForm', vehicleStatus, async (data, form) => {
  data.seat_capacity = Number(data.seat_capacity);
  const editing = editingVehicleId !== null;
  await api(editing ? `/vehicles/${editingVehicleId}` : '/vehicles', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(data) });
  resetVehicleEditor();
  if (editing) { await loadDriverJourney(); vehicleStatus.textContent = 'Vehicle updated.'; }
  else location.hash = 'offerSection';
});
journeyForm('rideForm', offerStatus, async (data, form) => {
  const departure = new Date(data.departure_time);
  if (!Number.isFinite(departure.getTime()) || departure <= new Date()) throw new Error('Choose a future departure date and time.');
  if (data.pick_up_location === data.destination) throw new Error('Choose a pickup location different from your destination.');
  data.departure_time = departure.toISOString();
  data.vehicle_id = Number(data.vehicle_id);
  data.offered_seats = Number(data.offered_seats);
  const result = await api('/rides', { method: 'POST', body: JSON.stringify(data) });
  form.reset(); updateSeatLimit();
  loadMyRides();
  offerStatus.textContent = `Ride #${result.ride_id} published successfully. Passengers can now find your ride.`;
  loadRides().catch(error => showMessage(`Ride published, but the ride list could not refresh: ${error.message}`, true));
});
function resetVehicleEditor() {
  editingVehicleId = null;
  document.querySelector('#vehicleForm').reset();
  document.querySelector('#vehicleFormTitle').textContent = 'Add a vehicle';
  document.querySelector('#vehicleEditHint').hidden = true;
  document.querySelector('#vehicleForm button[type=submit]').textContent = 'Save and Continue';
  document.querySelector('#cancelVehicleEdit').hidden = true;
}
document.querySelector('#cancelVehicleEdit').addEventListener('click', resetVehicleEditor);
document.querySelector('#refreshDriver').addEventListener('click', loadDriverJourney);
for (const id of ['driverLogin', 'vehicleLogin']) document.getElementById(id).addEventListener('click', () => requireLogin(loadDriverJourney));
document.querySelector('#refreshMyRides').addEventListener('click', loadMyRides);
routeJourney();

async function loadMyRides() {
  const request = ++myRidesRequest;
  const panel = document.querySelector('#myRidesPanel');
  const list = document.querySelector('#myRides');
  const status = document.querySelector('#myRidesMessage');
  panel.hidden = !token;
  list.replaceChildren();
  status.textContent = '';
  if (!token) return;
  status.textContent = 'Loading your rides…';
  try {
    const rides = await api('/rides/mine');
    if (request !== myRidesRequest || !token) return;
    status.textContent = rides.length ? '' : 'You have not offered any rides yet.';
    list.replaceChildren(...rides.map(ride => {
      const card = document.createElement('article'); card.className = 'ride-card';
      const details = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = `${ride.pick_up_location} → ${ride.destination}`;
      const time = document.createElement('p'); time.textContent = new Date(ride.departure_time).toLocaleString();
      const car = document.createElement('p'); car.textContent = `${ride.model}${ride.color ? ` (${ride.color})` : ''} · ${ride.plate_number}`;
      const seats = document.createElement('p');
      seats.textContent =
        `${ride.available_seats}/${ride.offered_seats} seats available · ` +
        `${ride.active_bookings} confirmed booking(s)`; const badge = document.createElement('span'); badge.textContent = ride.ride_status;
      badge.className = ride.ride_status === 'cancelled' ? 'booking-status-cancelled' : 'ride-status-badge';
      details.append(title, time, car, seats, badge); card.append(details);
      if (ride.ride_status === 'open') {
        const controls = document.createElement('div');
        const button = document.createElement('button'); button.type = 'button'; button.className = 'danger-button'; button.textContent = 'Cancel ride';
        const departed = new Date(ride.departure_time) <= new Date();
        button.disabled = departed || Number(ride.active_bookings) > 0;
        if (button.disabled) {
          const reason = document.createElement('p'); reason.className = 'field-hint';
          reason.textContent = departed ? 'Departure time has passed.' : 'Passengers must cancel their bookings first.';
          controls.append(reason);
        }
        button.addEventListener('click', async () => {
          if (!confirm(`Cancel your ride from ${ride.pick_up_location} to ${ride.destination} on ${new Date(ride.departure_time).toLocaleString()}?`)) return;
          button.disabled = true;
          try {
            await api(`/rides/${ride.ride_id}/cancel`, { method: 'PATCH', body: '{}' });
            await loadMyRides();
            if (token) status.textContent = 'Ride cancelled successfully.';
            loadRides().catch(error => showMessage(error.message, true));
          } catch (error) { if (token) status.textContent = error.message; button.disabled = false; }
        });
        controls.append(button); card.append(controls);
      }
      // Load this ride's passenger requests when the driver asks to see them.
      const requestsButton = document.createElement('button');
      requestsButton.type = 'button';
      requestsButton.textContent = 'View requests';

      const requestsList = document.createElement('div');

      requestsButton.addEventListener('click', async () => {
        requestsButton.disabled = true;
        try {
          await loadRideRequests(ride, requestsList);
        } finally {
          requestsButton.disabled = false;
        }
      });

      card.append(requestsButton, requestsList);
      return card;
    }));
  } catch (error) { if (request === myRidesRequest && token) status.textContent = error.message; }
}

// Display passenger requests and let the ride owner approve or reject them.
async function loadRideRequests(ride, container) {
  container.textContent = 'Loading requests…';

  try {
    const bookings = await api(`/rides/${ride.ride_id}/bookings`);
    container.replaceChildren();

    if (!bookings.length) {
      container.textContent = 'No passenger requests yet.';
      return;
    }

    for (const booking of bookings) {
      const row = document.createElement('div');

      const summary = document.createElement('p');
      const name =
        `${booking.first_name} ${booking.last_name}`.trim() ||
        'Passenger';

      summary.textContent = `${name} · ${booking.booking_status}`;
      row.append(summary);

      const canDecide =
        booking.booking_status === 'pending' &&
        ride.ride_status === 'open' &&
        new Date(ride.departure_time) > new Date();

      if (canDecide) {
        const approve = document.createElement('button');
        approve.type = 'button';
        approve.textContent = 'Approve';

        const reject = document.createElement('button');
        reject.type = 'button';
        reject.textContent = 'Reject';

        const feedback = document.createElement('p');
        feedback.setAttribute('role', 'status');

        async function decide(status) {
          approve.disabled = true;
          reject.disabled = true;
          feedback.textContent = 'Saving…';

          try {
            await api(`/bookings/${booking.booking_id}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status })
            });
          } catch (error) {
            feedback.textContent = error.message;
            approve.disabled = false;
            reject.disabled = false;
            return;
          }

          // Reload seat counts and booking statuses after a successful decision.
          await loadMyRides();

          showMessage(
            status === 'confirmed'
              ? 'Passenger approved. One seat reserved.'
              : 'Request rejected.'
          );

          loadRides().catch(error => {
            showMessage(
              `Decision saved, but public rides could not refresh: ${error.message}`,
              true
            );
          });
        }

        approve.addEventListener('click', () => decide('confirmed'));
        reject.addEventListener('click', () => decide('rejected'));

        row.append(approve, reject, feedback);
      }

      container.append(row);
    }
  } catch (error) {
    container.textContent = error.message;
  }
}