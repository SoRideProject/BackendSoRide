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
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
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
  title.textContent = `${ride.origin} → ${ride.destination}`;
  const time = document.createElement('p');
  time.textContent = new Date(ride.departure_time).toLocaleString();
  const car = document.createElement('p');
  car.textContent = `${ride.model} · ${ride.available_seats} seat(s) available · THB ${ride.price_per_seat}`;
  details.append(title, time, car);

  const controls = document.createElement('div');
  controls.className = 'booking-controls';
  const seatLabel = document.createElement('span');
  seatLabel.textContent = '1 seat for yourself · THB 40';

  const bookButton = document.createElement('button');
  bookButton.type = 'button';
  bookButton.textContent = 'Book ride';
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
  showMessage('Ride booked successfully.');
  await Promise.all([loadRides(), loadBookings()]);
  memberSection.scrollIntoView({ behavior: 'smooth' });
}

function bookingCard(booking) {
  const card = document.createElement('article');
  card.className = 'ride-card';
  const details = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = `${booking.origin} → ${booking.destination}`;
  const summary = document.createElement('p');
  summary.textContent = `${new Date(booking.departure_time).toLocaleString()} · ${booking.number_of_seats} seat(s) · ${booking.booking_status}`;
  details.append(title, summary);
  card.append(details);

  if (booking.booking_status === 'confirmed') {
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = 'Cancel booking';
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
  return card;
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
