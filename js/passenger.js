'use strict';

// ============================================
// PUBLIC FIND A RIDE PAGE
// ============================================

// Both guests and signed-in users can browse rides.
// GET /rides is public.
// The database is the source of truth.

const pickupInput = document.getElementById('pickup');
const rideDateInput = document.getElementById('rideDate');
const searchBtn = document.getElementById('searchBtn');
const clearFiltersBtn = document.getElementById('clearFilters');
const rideList = document.getElementById('rideList');
const resultCount = document.getElementById('resultCount');
const rideUpdateStatus = document.getElementById('rideUpdateStatus');

const escapeHTML = SoRideStore.escape;

let publishedRides = [];
let hasLoaded = false;
let isRefreshing = false;


// ============================================
// PICKUP LOCATION OPTIONS
// ============================================

// Keep pickup locations consistent with
// the Driver's Publish Ride form.

for (const locationName of window.SoRidePickupLocations || []) {
  pickupInput.add(new Option(locationName, locationName));
}


// ============================================
// EMPTY STATE CARD
// ============================================

function emptyCard(icon, title, description) {

  rideList.innerHTML = `
    <div class="empty-result">

      <div class="empty-icon" aria-hidden="true">
        ${icon}
      </div>

      <h3>${escapeHTML(title)}</h3>

      <p>${escapeHTML(description)}</p>

    </div>
  `;

}


// ============================================
// FORMAT RIDE DATE
// ============================================

function formatRideDate(dateString) {

  // Backend provides YYYY-MM-DD in Bangkok time.

  const date = new Date(`${dateString}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);

}


// ============================================
// RENDER AVAILABLE RIDES
// ============================================

function renderRides() {

  const selectedPickup = pickupInput.value;
  const selectedDate = rideDateInput.value;

  // Apply optional filters.

  const matches = publishedRides

    .filter(ride =>
      !selectedPickup ||
      ride.pickup_location === selectedPickup
    )

    .filter(ride =>
      !selectedDate ||
      ride.trip_date === selectedDate
    )

    .sort((a, b) =>

      `${a.trip_date}T${a.departure_time}`
        .localeCompare(
          `${b.trip_date}T${b.departure_time}`
        )

    );


  // ==========================================
  // UPDATE RESULT COUNT
  // ==========================================

  resultCount.textContent =
    `${matches.length} ride${matches.length === 1 ? '' : 's'} found`;


  // ==========================================
  // NO AVAILABLE RIDES
  // ==========================================

  if (matches.length === 0) {

    emptyCard(

      // Car emoji: Unicode escape prevents encoding issues.
      '\u{1F697}',

      selectedPickup || selectedDate
        ? 'No matching rides yet'
        : 'No available rides yet',

      selectedPickup || selectedDate

        ? 'Try clearing the filters to see all published rides.'

        : 'When an approved driver publishes an upcoming ride with available seats, it will appear here automatically.'

    );

    return;
  }


  // ==========================================
  // DISPLAY PUBLISHED RIDES
  // ==========================================

  rideList.innerHTML = matches.map(ride => {

    const name = ride.driver_name || 'SIIT driver';

    const seats = Number(ride.available_seats);

    const rideId = encodeURIComponent(String(ride.id));

    return `

      <article class="passenger-ride-card">

        <!-- DRIVER AVATAR -->

        <div class="driver-avatar" aria-hidden="true">
          ${escapeHTML(name.charAt(0).toUpperCase())}
        </div>


        <!-- RIDE INFORMATION -->

        <div class="ride-content">

          <h3>${escapeHTML(name)}</h3>

          <p class="vehicle-name">
            ${escapeHTML(ride.vehicle || 'Registered vehicle')}
          </p>

          <div class="route">
            ${escapeHTML(ride.pickup_location)}
            &rarr;
            SIIT Bangkadi
          </div>


          <!-- DATE, TIME AND SEATS -->

          <div class="ride-meta">

            <span class="date-pill">
              ${escapeHTML(formatRideDate(ride.trip_date))}
            </span>

            <span class="time-pill">
              &#x25F7; ${escapeHTML(ride.departure_time)}
            </span>

            <span class="seat-pill">
              ${seats} seat${seats === 1 ? '' : 's'} left
            </span>

          </div>

        </div>


        <!-- PRICE AND VIEW TRIP -->

        <div class="ride-actions">

          <div class="price">
            &#x0E3F;${escapeHTML(ride.price)}
            <small>per seat</small>
          </div>

          <a
            class="view-trip"
            href="/trip-detail.html?id=${rideId}"
          >
            View Trip &rarr;
          </a>

        </div>

      </article>

    `;

  }).join('');

}


// ============================================
// FETCH RIDES FROM BACKEND
// ============================================

async function refreshRides() {

  // Prevent overlapping requests.
  // Pause automatic refresh when tab is hidden.

  if (isRefreshing || document.hidden) {
    return;
  }

  isRefreshing = true;

  rideUpdateStatus.textContent = 'Updating rides\u2026';


  try {

    // Public API: no Google Login required.

    publishedRides = await SoRideStore.rides();

    hasLoaded = true;

    // Update visible ride cards.
    renderRides();

    rideUpdateStatus.textContent =
      'Updated just now \u00B7 refreshes automatically';


  } catch (error) {

    rideUpdateStatus.textContent =
      'Could not update rides';


    // Show error if the first request fails.

    if (!hasLoaded) {

      resultCount.textContent = 'Rides unavailable';

      emptyCard(

        '\u26A0\uFE0F',

        'Unable to load rides',

        'Please check your connection and try Search Rides again.'

      );

    }

    console.error(
      'Failed to load public rides:',
      error
    );


  } finally {

    isRefreshing = false;

  }

}


// ============================================
// PICKUP AND DATE FILTERS
// ============================================

// Apply filters immediately using fetched data.

pickupInput.addEventListener('change', renderRides);

rideDateInput.addEventListener('change', renderRides);


// ============================================
// SEARCH RIDES BUTTON
// ============================================

// Fetch fresh data in case a driver just
// published a new ride.

searchBtn.addEventListener('click', refreshRides);


// ============================================
// CLEAR FILTERS BUTTON
// ============================================

clearFiltersBtn.addEventListener('click', () => {

  pickupInput.value = '';

  rideDateInput.value = '';

  if (hasLoaded) {
    renderRides();
  }

  refreshRides();

});


// ============================================
// INITIAL PAGE LOAD
// ============================================

// Automatically display all published rides
// when the page opens.

refreshRides();


// ============================================
// AUTO REFRESH EVERY 15 SECONDS
// ============================================

// Newly published rides become visible
// without manually refreshing the page.

const refreshTimer = setInterval(
  refreshRides,
  15000
);


// Stop polling when leaving the page.

window.addEventListener('pagehide', () => {

  clearInterval(refreshTimer);

});


// Refresh when the tab becomes visible again.

document.addEventListener('visibilitychange', () => {

  if (!document.hidden) {
    refreshRides();
  }

});


// Refresh when returning to the browser.

window.addEventListener('focus', refreshRides);