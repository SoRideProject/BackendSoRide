(async()=>{
const params = new URLSearchParams(window.location.search);

const tripId = params.get("id");

const trip = (await SoRideStore.rides()).find((ride) => ride.id === tripId);

const tripDetail = document.getElementById("tripDetail");

if (!trip) {
  tripDetail.innerHTML = `

    <div class="trip-not-found">

      <h2>
        Trip not found
      </h2>

      <p>
        This ride may no longer
        be available.
      </p>

      <a
        href="find-ride.html"
        class="btn btn-primary"
      >
        Back to Find a Ride
      </a>

    </div>

  `;
} else {
  const initial = trip.driver_name.charAt(0).toUpperCase();

  tripDetail.innerHTML = `


    <!-- =========================
         LEFT SIDE
         ========================= -->

    <section class="trip-main-card">


      <!-- DRIVER -->

      <div class="driver-section">

        <div class="trip-driver-avatar">
          ${SoRideStore.escape(initial)}
        </div>

        <div>

          <h2>
            ${SoRideStore.escape(trip.driver_name)}
          </h2>

          <p>
            SIIT Student ·
            ${SoRideStore.escape(trip.driver_id)}
          </p>

        </div>

      </div>



      <!-- =========================
           VEHICLE
           ========================= -->

      <div class="vehicle-section">


        <div class="vehicle-car-icon">

          ${SoRideCar.renderCarIcon(trip.vehicle_color)}

        </div>


        <div class="vehicle-details">

          <h3>
            ${SoRideStore.escape(trip.vehicle)}
            (${SoRideStore.escape(trip.vehicle_color)})
          </h3>

          <p>
            Plate number:
            ${SoRideStore.escape(trip.plate_number)}
          </p>

        </div>


        <div class="vehicle-tag">

          ${SoRideStore.escape(trip.available_seats)}

          seat${trip.available_seats !== 1 ? "s" : ""}

          left

        </div>


      </div>



      <!-- =========================
           ROUTE
           ========================= -->

      <div class="trip-route-section">

        <div class="route-line">


          <div class="route-points">

            <div
              class="route-dot"
            ></div>

            <div
              class="
                route-dot
                destination
              "
            ></div>

          </div>


          <div class="route-text">


            <div class="route-place">

              <strong>
                ${SoRideStore.escape(trip.pickup_location)}
              </strong>

              <span>
                ${SoRideStore.escape(trip.departure_time)}
                ·
                ${SoRideStore.escape(trip.pickup_detail)}
              </span>

            </div>


            <div class="route-place">

              <strong>
                ${SoRideStore.escape(trip.destination)}
              </strong>

              <span>
                ${SoRideStore.escape(trip.estimated_arrival)}
                estimated arrival
              </span>

            </div>


          </div>

        </div>

      </div>



      <!-- =========================
           INFO
           ========================= -->

      <div class="trip-info-grid">


        <div class="trip-info-item">

          <span>
            Travel Date
          </span>

          <strong>
            ${formatDate(trip.trip_date)}
          </strong>

        </div>


        <div class="trip-info-item">

          <span>
            Departure
          </span>

          <strong>
            ${SoRideStore.escape(trip.departure_time)}
          </strong>

        </div>


        <div class="trip-info-item">

          <span>
            Available Seats
          </span>

          <strong>
            ${SoRideStore.escape(trip.available_seats)}
          </strong>

        </div>


        <div class="trip-info-item">

          <span>
            Booking Deadline
          </span>

          <strong>
            ${formatDeadline(trip.booking_deadline)}
          </strong>

        </div>


      </div>


    </section>



    <!-- =========================
         RIGHT SIDE
         ========================= -->

    <aside class="booking-summary">


      <h2>
        Request this ride
      </h2>


      <p>
        Your request will be sent
        to the driver for approval.
      </p>


      <div class="summary-price">

        <span>
          Price
        </span>

        <strong>
          ฿${SoRideStore.escape(trip.price)}
        </strong>

        <small>
          per seat
        </small>

      </div>


      <div class="summary-row">

        <span>
          From
        </span>

        <strong>
          ${SoRideStore.escape(trip.pickup_location)}
        </strong>

      </div>


      <div class="summary-row">

        <span>
          To
        </span>

        <strong>
          SIIT Bangkadi
        </strong>

      </div>


      <div class="summary-row">

        <span>
          Departure
        </span>

        <strong>
          ${SoRideStore.escape(trip.departure_time)}
        </strong>

      </div>


      <div class="summary-row">

        <span>
          Seats left
        </span>

        <strong>
          ${SoRideStore.escape(trip.available_seats)}
        </strong>

      </div>


      <form id="seatRequestForm"><label for="passengerName">Your name</label><input class="input" id="passengerName" readonly value="${SoRideStore.escape(window.SoRideAuth?.user?.fullName || "")}" placeholder="Sign in with Google" maxlength="100" autocomplete="name"><label for="requestedSeats">Seats requested</label><input class="input" id="requestedSeats" type="number" min="1" max="1" readonly value="1" required><p id="requestError" role="status"></p><button type="submit"
        id="requestSeatBtn"
        class="request-seat-btn"
      >
        Request Seat
      </button></form>


      <p class="booking-note">

        You will pay directly
        to the driver after your
        request is confirmed.

      </p>


    </aside>


  `;

  document.getElementById("seatRequestForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const request = await SoRideStore.request(trip.id, document.getElementById("passengerName").value, document.getElementById("requestedSeats").value);
      if (!request) return;
      location.assign(`booking-detail.html?id=${encodeURIComponent(request.id)}`);
    } catch (error) { document.getElementById("requestError").textContent = error.message; }
  });
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDeadline(value) {
  const [date, time] = value.split(" ");

  return `${formatDate(date)}, ${time}`;
}

})().catch(e=>{document.querySelector("#tripDetail, #bookingDetail").textContent=e.message;});