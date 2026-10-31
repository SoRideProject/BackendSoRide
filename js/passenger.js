const pickupInput = document.getElementById("pickup");

const rideDateInput = document.getElementById("rideDate");

const searchBtn = document.getElementById("searchBtn");

const rideList = document.getElementById("rideList");

const resultCount = document.getElementById("resultCount");

function updatePickupOptions() {
  const selected = pickupInput.value;
  pickupInput.replaceChildren(new Option("Select pickup location", ""), ...SoRidePickupLocations.map(p=>new Option(p,p)));
  pickupInput.value = selected;
}
updatePickupOptions();

/* =========================================
   Search
   ========================================= */

searchBtn.addEventListener("click", () => searchRides().catch(e => { rideList.textContent=e.message; }));

async function searchRides() {
  const pickup = pickupInput.value.trim().toLowerCase();

  const date = rideDateInput.value;

  if (!pickup || !date) {
    resultCount.textContent = "0 rides found";

    rideList.innerHTML = `
      <div class="empty-result">

        <div class="empty-icon">⚠️</div>

        <h3>Please complete your search</h3>

        <p>
          Choose both a pickup location
          and travel date.
        </p>

      </div>
    `;

    return;
  }

  sessionStorage.setItem("lastPickup", pickupInput.value);
  sessionStorage.setItem("lastDate", date);

  const results = (await SoRideStore.rides()).filter((ride) => {
    const pickupMatches = ride.pickup_location.toLowerCase() === pickup;

    const dateMatches = ride.trip_date === date;

    return pickupMatches && dateMatches;
  });

  renderRides(results);
}

/* =========================================
   Render Result Cards
   ========================================= */

function renderRides(rides) {
  resultCount.textContent = `${rides.length} ride${rides.length !== 1 ? "s" : ""} found`;

  if (rides.length === 0) {
    rideList.innerHTML = `
      <div class="empty-result">

        <div class="empty-icon">🚗</div>

        <h3>No rides found</h3>

        <p>
          There are currently no rides from
          this location on the selected date.
          Try another date or pickup location.
        </p>

      </div>
    `;

    return;
  }

  rideList.innerHTML = [...rides]
    .sort((a, b) => Number(a.available_seats === 0) - Number(b.available_seats === 0))
    .map((ride) => {
      const initial = ride.driver_name.charAt(0).toUpperCase();
      const full = ride.available_seats === 0;

      return `

        <article class="passenger-ride-card${full ? " ride-full" : ""}">


          <div class="driver-avatar">
            ${SoRideStore.escape(initial)}
          </div>


          <div class="ride-content">

            <h3>
              ${SoRideStore.escape(ride.driver_name)}
            </h3>

            <p class="vehicle-name">
              ${SoRideStore.escape(ride.vehicle)}
            </p>


            <div class="route">
              ${SoRideStore.escape(ride.pickup_location)}
              →
              SIIT Bangkadi
            </div>


            <div class="ride-meta">

              <span class="time-pill">
                ◷ ${SoRideStore.escape(ride.departure_time)}
              </span>

              <span class="seat-pill">
                ${full ? "Full" : `${ride.available_seats} seat${ride.available_seats !== 1 ? "s" : ""} left`}
              </span>

            </div>

          </div>


          <div class="ride-actions">

            <div class="price">

              ฿${SoRideStore.escape(ride.price)}

              <small>
                per seat
              </small>

            </div>


            ${full ? '<button class="view-trip" type="button" disabled>Full — no seats available</button>' : `<a
              href="trip-detail.html?id=${SoRideStore.escape(ride.id)}"
              class="view-trip"
            >
              View Trip →
            </a>`}

          </div>


        </article>

      `;
    })
    .join("");
}

/* =========================================
   Restore Previous Search
   ========================================= */

const savedPickup = sessionStorage.getItem("lastPickup");

const savedDate = sessionStorage.getItem("lastDate");

if (savedPickup && savedDate) {
  pickupInput.value = savedPickup;
  rideDateInput.value = savedDate;

  searchRides().catch(e => { rideList.textContent=e.message; });
}

window.addEventListener("storage", event => { if (event.key !== SoRideStore.key) return; updatePickupOptions(); if (pickupInput.value && rideDateInput.value) searchRides(); });
