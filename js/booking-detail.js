(async()=>{
if(!await SoRideAuth.requireMember())return;
const bookings = await SoRideStore.bookings();
const params = new URLSearchParams(window.location.search);

const bookingId = params.get("id");

const booking = bookings.find((item) => item.booking_id === bookingId);

const bookingDetail = document.getElementById("bookingDetail");

/* =========================================
   NOT FOUND
   ========================================= */

if (!booking) {
  bookingDetail.innerHTML = `

    <div class="trip-not-found">

      <h2>
        Booking not found
      </h2>

      <p>
        This booking may no
        longer exist.
      </p>

      <a
        href="my-bookings.html"
        class="btn btn-primary"
      >
        Back to My Bookings
      </a>

    </div>

  `;
}

/* =========================================
   RENDER
   ========================================= */
else {
  const initial = booking.driver_name.charAt(0).toUpperCase();

  bookingDetail.innerHTML = `


    <!-- LEFT -->

    <section class="booked-trip-card">


      <!-- DRIVER -->

      <div class="booked-driver">

        <div class="booked-avatar">
          ${SoRideStore.escape(initial)}
        </div>

        <div>

          <h2>
            ${SoRideStore.escape(booking.driver_name)}
          </h2>

          <p>
            Student ID:
            ${SoRideStore.escape(booking.driver_id)}
          </p>

        </div>

      </div>



      <!-- VEHICLE -->

      <div class="booked-vehicle">


        <div class="vehicle-car-icon">

          ${SoRideCar.renderCarIcon(booking.vehicle_color)}

        </div>


        <div class="booked-vehicle-info">

          <h3>
            ${SoRideStore.escape(booking.vehicle)}
            (${SoRideStore.escape(booking.vehicle_color)})
          </h3>

          <p>
            Plate number:
            ${SoRideStore.escape(booking.plate_number)}
          </p>

        </div>


        <span class="vehicle-mini-tag">
          Your ride
        </span>


      </div>



      <!-- ROUTE -->

      <div class="booked-route">


        <div class="booked-route-points">

          <div
            class="booked-route-dot"
          ></div>

          <div
            class="
              booked-route-dot
              destination
            "
          ></div>

        </div>


        <div class="booked-route-text">


          <div class="booked-place">

            <strong>
              ${SoRideStore.escape(booking.pickup_location)}
            </strong>

            <span>
              ${SoRideStore.escape(booking.departure_time)}
            </span>

          </div>


          <div class="booked-place">

            <strong>
              SIIT Bangkadi
            </strong>

            <span>

              ${SoRideStore.escape(booking.estimated_arrival)}

              estimated arrival

            </span>

          </div>


        </div>

      </div>



      <!-- INFO -->

      <div class="booked-info-grid">


        <div class="booked-info-item">

          <span>
            Date
          </span>

          <strong>
            ${formatDate(booking.trip_date)}
          </strong>

        </div>


        <div class="booked-info-item">

          <span>
            Your Seat
          </span>

          <strong>
            ${SoRideStore.escape(booking.seat_count)}
            seat
          </strong>

        </div>


        <div class="booked-info-item">

          <span>
            Price
          </span>

          <strong>
            ฿${SoRideStore.escape(booking.price)}
            per seat
          </strong>

        </div>


        <div class="booked-info-item">

          <span>
            Booking ID
          </span>

          <strong>
            #${SoRideStore.escape(booking.booking_id)}
          </strong>

        </div>


      </div>


    </section>



    <!-- RIGHT -->

    <aside
      class="booking-status-panel"
      id="statusPanel"
    ></aside>


  `;

  renderStatus(booking);
  addBookingActions(booking);
}

/* =========================================
   STATUS
   ========================================= */

function renderStatus(booking) {
  const panel = document.getElementById("statusPanel");

  if (booking.status === "Confirmed") {
    panel.innerHTML = `

      <section
        class="
          detail-status-box
          confirmed
        "
      >

        <div class="detail-status-icon">
          ✓
        </div>

        <h2>
          Confirmed
        </h2>

        <p>
          Your seat is confirmed.
          You're ready to go!
        </p>

      </section>


      <section
        class="
          pickup-detail-card
        "
      >

        <h2>
          📍 Pickup details
        </h2>

        <p>
          <strong>
            ${SoRideStore.escape(booking.pickup_location)}
          </strong>
        </p>

        <p>
          ${SoRideStore.escape(booking.pickup_detail)}
        </p>

        <small>
          Please arrive a few
          minutes earlier.
        </small>

      </section>

    `;
  } else if (booking.status === "Pending") {
    panel.innerHTML = `

      <section
        class="
          detail-status-box
          pending
        "
      >

        <div class="detail-status-icon">
          !
        </div>

        <h2>
          Pending
        </h2>

        <p>
          Your booking request
          is waiting for the
          driver's confirmation.
        </p>

      </section>

    `;
  } else {
    panel.innerHTML = `

      <section
        class="
          detail-status-box
          cancelled
        "
      >

        <div class="detail-status-icon">
          ×
        </div>

        <h2>
          ${SoRideStore.escape(booking.status)}
        </h2>

        <p>
          This booking has
          been ${booking.status.toLowerCase()}.
        </p>

      </section>


      <a
        href="find-ride.html"
        class="find-another-btn"
      >
        Find another ride
      </a>

    `;
  }
}

/* =========================================
   HELPERS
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

function calculateArrival(time) {
  if (!time) {
    return "-";
  }

  const [hour, minute] = time.split(":").map(Number);

  const date = new Date();

  date.setHours(hour, minute + 30, 0, 0);

  return date.toTimeString().slice(0, 5);
}



})().catch(e=>{document.querySelector("#tripDetail, #bookingDetail").textContent=e.message;});