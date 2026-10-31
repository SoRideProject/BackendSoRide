let passengerBookings = SoRideStore.bookings();
const bookingList = document.getElementById("bookingList");

const tabs = document.querySelectorAll(".booking-tab");

const allCount = document.getElementById("allCount");

const pendingCount = document.getElementById("pendingCount");

const confirmedCount = document.getElementById("confirmedCount");

const cancelledCount = document.getElementById("cancelledCount");

/* =========================================
   COUNTS
   ========================================= */

function updateCounts() {
  document.getElementById("rejectedCount").textContent = passengerBookings.filter(booking => booking.status === "Rejected").length;
  allCount.textContent = passengerBookings.length;

  pendingCount.textContent = passengerBookings.filter(
    (booking) => booking.status === "Pending",
  ).length;

  confirmedCount.textContent = passengerBookings.filter(
    (booking) => booking.status === "Confirmed",
  ).length;

  cancelledCount.textContent = passengerBookings.filter(
    (booking) => booking.status === "Cancelled",
  ).length;
}

/* =========================================
   FILTER TABS
   ========================================= */

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("active"));

    tab.classList.add("active");

    const selectedStatus = tab.dataset.status;

    if (selectedStatus === "All") {
      renderBookings(passengerBookings);
    } else {
      const filtered = passengerBookings.filter(
        (booking) => booking.status === selectedStatus,
      );

      renderBookings(filtered);
    }
  });
});

/* =========================================
   RENDER
   ========================================= */

function renderBookings(bookings) {
  if (bookings.length === 0) {
    bookingList.innerHTML = `
      <div class="booking-empty">

        <h3>No bookings found</h3>

        <p>
          You do not have any bookings
          with this status.
        </p>

      </div>
    `;

    return;
  }

  bookingList.innerHTML = bookings
    .map((booking) => {
      const initial = booking.driver_name.charAt(0).toUpperCase();

      const statusClass = booking.status.toLowerCase();

      return `

        <article class="booking-card">

          <div class="booking-card-top">

            <span
              class="booking-status ${statusClass}"
            >
              ${SoRideStore.escape(booking.status)}
            </span>


            <span class="booking-date">
              ${formatDate(booking.trip_date)}
            </span>

          </div>



          <div class="booking-card-body">

            <div class="booking-driver">

              <div class="booking-avatar">
                ${SoRideStore.escape(initial)}
              </div>


              <div>

                <h3>
                  ${SoRideStore.escape(booking.driver_name)}
                </h3>

                <p>
                  ${SoRideStore.escape(booking.vehicle)}
                </p>

              </div>

            </div>



            <div class="booking-route">

              <strong>
                ${SoRideStore.escape(booking.pickup_location)}
                →
                SIIT Bangkadi
              </strong>

              <span>
                Departure at
                ${SoRideStore.escape(booking.departure_time)}
              </span>

            </div>



            <div class="booking-info-row">

              <span>
                Booking ID
              </span>

              <strong>
                ${SoRideStore.escape(booking.booking_id)}
              </strong>

            </div>


            <div class="booking-info-row">

              <span>
                Status
              </span>

              <strong>
                ${SoRideStore.escape(booking.status)}
              </strong>

            </div>

          </div>



          <div class="booking-card-footer">

            <div class="booking-price">

              ฿${SoRideStore.escape(booking.price)}

              <small>
                per seat
              </small>

            </div>


            <a
              href="booking-detail.html?id=${SoRideStore.escape(booking.booking_id)}"
              class="booking-view-btn"
            >
              View details →
            </a>

          </div>


        </article>

      `;
    })
    .join("");
}

/* =========================================
   DATE FORMAT
   ========================================= */

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* =========================================
   START PAGE
   ========================================= */

updateCounts();

renderBookings(passengerBookings);

window.addEventListener("storage", event => { if (event.key !== SoRideStore.key) return; passengerBookings = SoRideStore.bookings(); updateCounts(); const active = document.querySelector(".booking-tab.active"); const status = active ? active.dataset.status : "All"; renderBookings(passengerBookings.filter(b => status === "All" || b.status === status)); });
