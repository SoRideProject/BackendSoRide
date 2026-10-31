"use strict";


/* =========================================
   CONSTANTS
   ========================================= */

const PROFILE_KEY =
  "soride.profile.v1";


const page =
  document.body.dataset.adminPage;


/* =========================================
   STORAGE
   ========================================= */

function readProfile() {

  try {

    const value =
      localStorage.getItem(
        PROFILE_KEY
      );


    return value
      ? JSON.parse(value)
      : null;

  }

  catch {

    return null;

  }

}


function saveProfile(profile) {

  localStorage.setItem(
    PROFILE_KEY,
    JSON.stringify(profile)
  );

}


function rideData() {

  try {

    return SoRideStore.read();

  }

  catch {

    return {
      vehicles: [],
      rides: [],
      requests: []
    };

  }

}


function safe(value) {

  return SoRideStore.escape(
    value
  );

}


/* =========================================
   SHARED TABS
   ========================================= */

function renderTabs() {

  const root =
    document.getElementById(
      "adminTabsRoot"
    );


  if (!root) {
    return;
  }


  const tabs = [

    {
      key: "overview",
      label: "Overview",
      href: "index.html"
    },

    {
      key: "students",
      label: "Student Verification",
      href: "student-verification.html"
    },

    {
      key: "trips",
      label: "Trips",
      href: "trips.html"
    },

    {
      key: "profile",
      label: "Admin Profile",
      href: "admin-profile.html"
    }

  ];


  root.innerHTML = `

    <nav class="admin-tabs">

      ${tabs.map(
        tab => `

          <a
            href="${tab.href}"
            class="admin-tab ${
              page === tab.key
                ? "active"
                : ""
            }"
          >
            ${tab.label}
          </a>

        `
      ).join("")}

    </nav>

  `;

}


/* =========================================
   SHARED DRAWER
   ========================================= */

function renderMenu() {

  const root =
    document.getElementById(
      "adminMenuRoot"
    );


  if (!root) {
    return;
  }


  root.innerHTML = `

    <!-- OVERLAY -->

    <div
      class="menu-overlay"
      id="menuOverlay"
    ></div>



    <!-- MENU -->

    <aside
      class="side-menu"
      id="sideMenu"
    >


      <!-- HEADER -->

      <div class="side-menu-header">


        <h2 class="side-menu-title">

          <a
            href="index.html"
            style="
              color: inherit;
              text-decoration: none;
            "
          >
            HOME
          </a>

        </h2>


        <button
          class="menu-close"
          id="menuClose"
          type="button"
          aria-label="Close menu"
        >
          ×
        </button>


      </div>



      <hr class="menu-divider">



      <!-- LINKS -->

      <nav class="menu-links">


        <!-- SYSTEM OVERVIEW -->

        <a
          href="index.html"
          class="
            menu-link
            ${page === "overview"
              ? "active"
              : ""
            }
          "
        >

          <span
            class="menu-icon"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect
                x="3"
                y="3"
                width="7"
                height="7"
                rx="1.5"
              />

              <rect
                x="14"
                y="3"
                width="7"
                height="7"
                rx="1.5"
              />

              <rect
                x="3"
                y="14"
                width="7"
                height="7"
                rx="1.5"
              />

              <rect
                x="14"
                y="14"
                width="7"
                height="7"
                rx="1.5"
              />
            </svg>

          </span>


          <span>
            System Overview
          </span>

        </a>



        <!-- STUDENT VERIFICATION -->

        <a
          href="student-verification.html"
          class="
            menu-link
            ${page === "students"
              ? "active"
              : ""
            }
          "
        >

          <span
            class="menu-icon"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >

              <circle
                cx="9"
                cy="8"
                r="4"
              />

              <path
                d="
                  M3 20
                  c0-4
                  2.5-7
                  6-7
                  s6 3
                  6 7
                "
              />

              <path d="m16 11 2 2 4-5" />

            </svg>

          </span>


          <span>
            Student Verification
          </span>

        </a>



        <!-- TRIPS -->

        <a
          href="trips.html"
          class="
            menu-link
            ${page === "trips"
              ? "active"
              : ""
            }
          "
        >

          <span
            class="menu-icon"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >

              <path
                d="
                  M5 15
                  l2-7
                  h10
                  l2 7
                "
              />

              <path d="M4 15h16v4H4z" />

              <circle
                cx="8"
                cy="19"
                r="2"
              />

              <circle
                cx="16"
                cy="19"
                r="2"
              />

            </svg>

          </span>


          <span>
            Trips
          </span>

        </a>



        <!-- ADMIN PROFILE -->

        <a
          href="admin-profile.html"
          class="
            menu-link
            ${page === "profile"
              ? "active"
              : ""
            }
          "
        >

          <span
            class="menu-icon"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >

              <circle
                cx="12"
                cy="8"
                r="4"
              />

              <path
                d="
                  M5 21
                  c0-5
                  3-8
                  7-8
                  s7 3
                  7 8
                "
              />

            </svg>

          </span>


          <span>
            Admin Profile
          </span>

        </a>


      </nav>



      <!-- BOTTOM -->

      <div class="bottom-section">


        <hr class="menu-divider">


        <a
          href="../login.html"
          class="logout-link"
        >

          <span
            class="menu-icon"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >

              <path d="M10 17l5-5-5-5" />

              <path d="M15 12H3" />

              <path
                d="
                  M13 3
                  h6
                  a2 2 0 0 1 2 2
                  v14
                  a2 2 0 0 1-2 2
                  h-6
                "
              />

            </svg>

          </span>


          <span>
            Log Out
          </span>

        </a>


      </div>


    </aside>

  `;



  /* =========================================
     OPEN / CLOSE
     ========================================= */

  const sideMenu =
    document.getElementById(
      "sideMenu"
    );


  const menuOverlay =
    document.getElementById(
      "menuOverlay"
    );


  const menuClose =
    document.getElementById(
      "menuClose"
    );


  const menuToggle =
    document.getElementById(
      "adminMenuButton"
    );



  function openMenu() {

    sideMenu.classList.add(
      "active"
    );

    menuOverlay.classList.add(
      "active"
    );

  }



  function closeMenu() {

    sideMenu.classList.remove(
      "active"
    );

    menuOverlay.classList.remove(
      "active"
    );

  }



  menuToggle?.addEventListener(
    "click",
    openMenu
  );


  menuClose?.addEventListener(
    "click",
    closeMenu
  );


  menuOverlay?.addEventListener(
    "click",
    closeMenu
  );


  document.addEventListener(
    "keydown",
    event => {

      if (
        event.key === "Escape"
      ) {

        closeMenu();

      }

    }
  );

}


/* =========================================
   OVERVIEW
   ========================================= */

function renderOverview() {

  const data =
    rideData();


  const profile =
    readProfile();


  const activeTrips =
    data.rides.filter(
      ride =>
        ride.status === "published"
    );


  const confirmed =
    data.requests.filter(
      request =>
        request.status === "accepted"
    );


  document.getElementById(
    "studentCount"
  ).textContent =
    profile ? 1 : 0;


  document.getElementById(
    "activeTripCount"
  ).textContent =
    activeTrips.length;


  document.getElementById(
    "bookingCount"
  ).textContent =
    data.requests.length;


  document.getElementById(
    "confirmedCount"
  ).textContent =
    confirmed.length;


  renderVerificationSummary(
    profile
  );


  renderBookingChart(
    data
  );


  renderRecentBookings(
    data
  );

}


/* =========================================
   VERIFICATION SUMMARY
   ========================================= */

function renderVerificationSummary(
  profile
) {

  const root =
    document.getElementById(
      "verificationSummary"
    );


  const status =
    profile
      ? profile.verificationStatus ||
        "Pending"
      : null;


  const values = {

    Pending:
      status === "Pending"
        ? 1
        : 0,

    Verified:
      status === "Verified"
        ? 1
        : 0,

    Rejected:
      status === "Rejected"
        ? 1
        : 0

  };


  root.innerHTML =
    Object.entries(
      values
    )
      .map(
        ([label, count]) => `

          <div
            class="verification-summary-row"
          >

            <div class="verification-name">

              <span
                class="
                  verification-dot
                  ${label.toLowerCase()}
                "
              ></span>

              <span>
                ${label}
              </span>

            </div>

            <strong>
              ${count}
            </strong>

          </div>

        `
      )
      .join("");

}


/* =========================================
   CHART
   ========================================= */

function renderBookingChart(data) {

  const root =
    document.getElementById(
      "bookingChart"
    );


  if (!data.rides.length) {

    root.innerHTML = `

      <div class="admin-empty">

        <strong>
          No booking activity yet
        </strong>

        <span>
          Activity will appear when passengers
          start requesting rides.
        </span>

      </div>

    `;

    return;

  }


  const rides =
    data.rides.slice(-7);


  const values =
    rides.map(
      ride =>

        data.requests.filter(
          request =>
            request.rideId ===
            ride.id
        ).length

    );


  const maximum =
    Math.max(
      1,
      ...values
    );


  root.innerHTML =
    rides.map(
      (ride, index) => {

        const value =
          values[index];


        const height =
          Math.max(
            6,
            value /
            maximum *
            165
          );


        return `

          <div class="chart-column">

            <div class="chart-bar-area">

              <div
                class="chart-bar"
                style="
                  height:${height}px
                "
              ></div>

            </div>

            <span>
              ${shortDate(
                ride.date
              )}
            </span>

          </div>

        `;

      }
    ).join("");

}


/* =========================================
   RECENT BOOKINGS
   ========================================= */

function renderRecentBookings(data) {

  const root =
    document.getElementById(
      "recentBookings"
    );


  if (!data.requests.length) {

    root.innerHTML = `

      <div class="admin-empty">

        <strong>
          No booking requests yet
        </strong>

        <span>
          Passenger requests will appear
          here once bookings begin.
        </span>

      </div>

    `;

    return;

  }


  root.innerHTML =
    [...data.requests]
      .reverse()
      .slice(0, 6)
      .map(
        request => {

          const ride =
            data.rides.find(
              item =>
                item.id ===
                request.rideId
            );


          const status =
            bookingStatus(
              request.status
            );


          const initial =
            String(
              request.name ||
              "P"
            )
              .charAt(0)
              .toUpperCase();


          return `

            <article
              class="recent-booking-row"
            >

              <div class="admin-person-avatar">
                ${safe(initial)}
              </div>


              <div class="admin-person">

                <strong>
                  ${safe(
                    request.name ||
                    "Passenger"
                  )}
                </strong>

                <span>
                  Passenger request
                </span>

              </div>


              <div class="admin-route">

                <strong>

                  ${safe(
                    ride
                      ? ride.pickup
                      : "-"
                  )}

                  →

                  SIIT Bangkadi

                </strong>

                <span>

                  ${safe(
                    ride
                      ? ride.time
                      : "-"
                  )}

                </span>

              </div>


              <span class="admin-seats">

                ${safe(
                  request.seats
                )}

                seat${Number(
                  request.seats
                ) !== 1
                  ? "s"
                  : ""
                }

              </span>


              <span
                class="
                  status-pill
                  ${status.css}
                "
              >

                ${status.label}

              </span>

            </article>

          `;

        }
      )
      .join("");

}


/* =========================================
   STUDENTS
   ========================================= */

let studentFilter =
  "All";


function initStudents() {

  document
    .querySelectorAll(
      ".student-filter"
    )
    .forEach(
      button => {

        button.addEventListener(
          "click",
          () => {

            document
              .querySelectorAll(
                ".student-filter"
              )
              .forEach(
                item =>
                  item.classList.remove(
                    "active"
                  )
              );


            button.classList.add(
              "active"
            );


            studentFilter =
              button.dataset.status;


            renderStudents();

          }
        );

      }
    );


  document
    .getElementById(
      "studentSearch"
    )
    ?.addEventListener(
      "input",
      renderStudents
    );


  renderStudents();

}


function renderStudents() {

  const root =
    document.getElementById(
      "studentList"
    );


  const count =
    document.getElementById(
      "studentResultCount"
    );


  const profile =
    readProfile();


  if (!profile) {

    count.textContent =
      "0 students";


    root.innerHTML = `

      <div class="admin-empty">

        <strong>
          No student profiles yet
        </strong>

        <span>
          Profiles will appear here
          after students create them.
        </span>

      </div>

    `;


    renderStudentEmpty();

    return;

  }


  const status =
    profile.verificationStatus ||
    "Pending";


  const search =
    document
      .getElementById(
        "studentSearch"
      )
      .value
      .trim()
      .toLowerCase();


  const text = `

    ${profile.fullName}
    ${profile.studentId}
    ${profile.email}

  `.toLowerCase();


  const visible =
    (
      studentFilter === "All" ||
      studentFilter === status
    )
    &&
    (
      !search ||
      text.includes(search)
    );


  count.textContent =
    visible
      ? "1 student"
      : "0 students";


  if (!visible) {

    root.innerHTML = `

      <div class="admin-empty">

        <strong>
          No students found
        </strong>

        <span>
          Try another search or filter.
        </span>

      </div>

    `;

    renderStudentEmpty();

    return;

  }


  const initial =
    profile.fullName
      .charAt(0)
      .toUpperCase();


  root.innerHTML = `

    <article
      class="student-card"
      id="studentCard"
    >

      <div class="admin-person-avatar">

        ${safe(initial)}

      </div>


      <div class="student-card-name">

        <strong>
          ${safe(
            profile.fullName
          )}
        </strong>

        <span>
          ${safe(
            profile.studentId
          )}
          ·
          SIIT Student
        </span>

        <span>
          ${safe(
            profile.email
          )}
        </span>

      </div>


      ${statusPill(status)}

    </article>

  `;


  document
    .getElementById(
      "studentCard"
    )
    .addEventListener(
      "click",
      () =>
        renderStudentReview(
          profile
        )
    );


  renderStudentReview(
    profile
  );

}


function renderStudentEmpty() {

  const panel =
    document.getElementById(
      "studentReviewPanel"
    );


  panel.innerHTML = `

    <div class="review-empty">

      <div class="review-empty-icon">
        ◎
      </div>

      <h3>
        Select a student
      </h3>

      <p>
        Student information and verification
        actions will appear here.
      </p>

    </div>

  `;

}


function renderStudentReview(profile) {

  const panel =
    document.getElementById(
      "studentReviewPanel"
    );


  const status =
    profile.verificationStatus ||
    "Pending";


  const initial =
    profile.fullName
      .charAt(0)
      .toUpperCase();


  panel.innerHTML = `

    <div class="student-review-header">


      <div class="review-avatar">
        ${safe(initial)}
      </div>


      <div>

        <h2>
          ${safe(
            profile.fullName
          )}
        </h2>

        <p>
          ${safe(
            profile.studentId
          )}
        </p>

      </div>


    </div>


    <div class="review-info">


      <div class="review-info-item">

        <span>
          SIIT EMAIL
        </span>

        <strong>
          ${safe(
            profile.email
          )}
        </strong>

      </div>


      <div class="review-info-item">

        <span>
          PHONE
        </span>

        <strong>
          ${safe(
            profile.phone ||
            "Not provided"
          )}
        </strong>

      </div>


      <div class="review-info-item">

        <span>
          VERIFICATION STATUS
        </span>

        ${statusPill(status)}

      </div>


    </div>


    ${
      status === "Pending"
        ? `

          <div class="review-actions">

            <button
              id="verifyStudentBtn"
              class="verify-btn"
              type="button"
            >
              ✓ Verify
            </button>


            <button
              id="rejectStudentBtn"
              class="reject-btn"
              type="button"
            >
              Reject
            </button>

          </div>

        `
        : `
          <div class="review-actions">

            <button
              id="resetVerificationBtn"
              class="reject-btn"
              type="button"
            >
              Set back to Pending
            </button>

          </div>
        `
    }

  `;


  document
    .getElementById(
      "verifyStudentBtn"
    )
    ?.addEventListener(
      "click",
      () =>
        updateVerification(
          "Verified"
        )
    );


  document
    .getElementById(
      "rejectStudentBtn"
    )
    ?.addEventListener(
      "click",
      () =>
        updateVerification(
          "Rejected"
        )
    );


  document
    .getElementById(
      "resetVerificationBtn"
    )
    ?.addEventListener(
      "click",
      () =>
        updateVerification(
          "Pending"
        )
    );

}


function updateVerification(
  newStatus
) {

  const profile =
    readProfile();


  if (!profile) {
    return;
  }


  profile.verificationStatus =
    newStatus;


  profile.verificationUpdatedAt =
    new Date().toISOString();


  saveProfile(profile);


  renderStudents();

}


/* =========================================
   TRIPS
   ========================================= */

let tripFilter =
  "All";


function initTrips() {

  document
    .querySelectorAll(
      ".trip-filter"
    )
    .forEach(
      button => {

        button.addEventListener(
          "click",
          () => {

            document
              .querySelectorAll(
                ".trip-filter"
              )
              .forEach(
                item =>
                  item.classList.remove(
                    "active"
                  )
              );


            button.classList.add(
              "active"
            );


            tripFilter =
              button.dataset.status;


            renderTrips();

          }
        );

      }
    );


  document
    .getElementById(
      "tripSearch"
    )
    ?.addEventListener(
      "input",
      renderTrips
    );


  renderTrips();

}


function renderTrips() {

  const data =
    rideData();


  const root =
    document.getElementById(
      "tripList"
    );


  const resultCount =
    document.getElementById(
      "tripResultCount"
    );


  const search =
    document
      .getElementById(
        "tripSearch"
      )
      .value
      .trim()
      .toLowerCase();


  let rides =
    [...data.rides]
      .reverse();


  if (
    tripFilter !== "All"
  ) {

    rides =
      rides.filter(
        ride =>
          String(
            ride.status ||
            "published"
          ).toLowerCase()
          ===
          tripFilter.toLowerCase()
      );

  }


  if (search) {

    rides =
      rides.filter(
        ride => {

          const text = `

            ${ride.pickup || ""}
            ${ride.driverName || ""}
            ${ride.date || ""}
            ${ride.time || ""}

          `.toLowerCase();


          return text.includes(
            search
          );

        }
      );

  }


  resultCount.textContent = `

    ${rides.length}
    trip${rides.length !== 1
      ? "s"
      : ""
    }

  `;


  renderTripSummary(
    data
  );


  if (!rides.length) {

    root.innerHTML = `

      <div class="admin-empty">

        <strong>
          No trips found
        </strong>

        <span>
          Trips matching this search or
          filter will appear here.
        </span>

      </div>

    `;

    return;

  }


  root.innerHTML =
    rides.map(
      ride => {

        const vehicle =
          data.vehicles.find(
            item =>
              item.id ===
              ride.vehicle
          )
          ||
          ride.vehicleSnapshot
          ||
          {};


        const requests =
          data.requests.filter(
            request =>
              request.rideId ===
              ride.id
          );


        const status =
          ride.status ||
          "published";


        return `

          <article class="trip-card">


            <div class="trip-date-card">

              <strong>
                ${dateDay(
                  ride.date
                )}
              </strong>

              ${dateMonth(
                ride.date
              )}

            </div>


            <div class="trip-main">

              <strong>

                ${safe(
                  ride.pickup ||
                  "Pickup"
                )}

                →

                SIIT Bangkadi

              </strong>


              <span>

                ${safe(
                  ride.time || "-"
                )}

                ·

                ${safe(
                  ride.driverName ||
                  "Driver"
                )}

              </span>

            </div>


            <div class="trip-meta">

              ${safe(
                vehicle.brand || ""
              )}

              ${safe(
                vehicle.model || ""
              )}

              <br>

              ${requests.length}
              booking request${
                requests.length !== 1
                  ? "s"
                  : ""
              }

            </div>


            ${statusPill(
              status
            )}


          </article>

        `;

      }
    ).join("");

}


function renderTripSummary(data) {

  const root =
    document.getElementById(
      "tripSummary"
    );


  const upcoming =
    data.rides.filter(
      ride =>
        (
          ride.status ||
          "published"
        ) === "published"
    ).length;


  const completed =
    data.rides.filter(
      ride =>
        ride.status ===
        "completed"
    ).length;


  const cancelled =
    data.rides.filter(
      ride =>
        ride.status ===
        "cancelled"
    ).length;


  root.innerHTML = `

    ${tripSummaryCard(
      "UPCOMING",
      upcoming
    )}

    ${tripSummaryCard(
      "COMPLETED",
      completed
    )}

    ${tripSummaryCard(
      "CANCELLED",
      cancelled
    )}

  `;

}


function tripSummaryCard(
  label,
  value
) {

  return `

    <article class="trip-summary-card">

      <span>
        ${label}
      </span>

      <strong>
        ${value}
      </strong>

    </article>

  `;

}


/* =========================================
   STATUS HELPERS
   ========================================= */

function statusPill(status) {

  const normalized =
    String(
      status ||
      "Pending"
    );


  const lower =
    normalized
      .toLowerCase();


  const label = {

    published:
      "Upcoming",

    accepted:
      "Confirmed"

  }[lower]
    ||
    normalized;


  return `

    <span
      class="
        status-pill
        ${lower}
      "
    >
      ${safe(label)}
    </span>

  `;

}


function bookingStatus(status) {

  const map = {

    pending: {
      label:
        "Pending",

      css:
        "pending"
    },

    accepted: {
      label:
        "Confirmed",

      css:
        "confirmed"
    },

    rejected: {
      label:
        "Rejected",

      css:
        "rejected"
    },

    cancelled: {
      label:
        "Cancelled",

      css:
        "cancelled"
    }

  };


  return (
    map[status] ||
    {
      label:
        status ||
        "Pending",

      css:
        "pending"
    }
  );

}


/* =========================================
   DATE
   ========================================= */

function shortDate(value) {

  if (!value) {
    return "-";
  }


  return new Date(
    `${value}T00:00:00`
  )
    .toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "short"
      }
    );

}


function dateDay(value) {

  if (!value) {
    return "-";
  }


  return new Date(
    `${value}T00:00:00`
  ).getDate();

}


function dateMonth(value) {

  if (!value) {
    return "";
  }


  return new Date(
    `${value}T00:00:00`
  )
    .toLocaleDateString(
      "en-GB",
      {
        month: "short"
      }
    );

}


/* =========================================
   STORAGE SYNC
   ========================================= */

window.addEventListener(
  "storage",
  event => {

    if (
      event.key !== PROFILE_KEY &&
      event.key !== SoRideStore.key
    ) {
      return;
    }


    if (
      page === "overview"
    ) {
      renderOverview();
    }


    if (
      page === "students"
    ) {
      renderStudents();
    }


    if (
      page === "trips"
    ) {
      renderTrips();
    }

  }
);


/* =========================================
   START
   ========================================= */

renderMenu();

renderTabs();


if (
  page === "overview"
) {
  renderOverview();
}


if (
  page === "students"
) {
  initStudents();
}


if (
  page === "trips"
) {
  initTrips();
}