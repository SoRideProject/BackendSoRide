document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("sharedMenuRoot");

  const menuToggle = document.getElementById("menuToggle");

  if (!root || !menuToggle) return;

  /* =========================================
     CREATE SHARED MENU
     ========================================= */

  root.innerHTML = `

    <div
      class="menu-overlay"
      id="menuOverlay"
    ></div>


    <aside
      class="side-menu"
      id="sideMenu"
    >

      <!-- MENU HEADER -->

      <div class="side-menu-header">

        <h2 class="side-menu-title">
          <a href="index.html" style="color:inherit;text-decoration:none">HOME</a>
        </h2>

        <button
          class="menu-close"
          id="menuClose"
          aria-label="Close menu"
        >
          ×
        </button>

      </div>


      <hr class="menu-divider">



      <!-- MAIN LINKS -->

      <nav class="menu-links">


        <a
          href="find-ride.html"
          class="menu-link"
          data-page="find-ride"
        >

          <span class="menu-icon">
            🔍
          </span>

          <span>
            Find a Ride
          </span>

        </a>



        <a
          href="offer-ride.html"
          class="menu-link"
          data-page="offer-ride"
        >

          <span class="menu-icon">
            ＋
          </span>

          <span>
            Offer a Ride
          </span>

        </a>



        <!-- =====================
             MY TRIPS DROPDOWN
             ===================== -->

        <div class="menu-dropdown">

          <button
            class="menu-link menu-dropdown-button"
            id="myTripsButton"
            aria-expanded="false"
            aria-controls="myTripsSubmenu"
            type="button"
          >

            <span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="17" height="16" rx="2"/><path d="M7 3v4m9-4v4M3 10h17M7 14h2m3 0h2m-7 3h2"/><circle cx="18" cy="18" r="4" fill="#6d1f7c"/><path d="M18 16v2l1 1"/></svg></span>

            <span class="menu-link-text">
              My Trips
            </span>

            <span
              class="dropdown-arrow"
              id="myTripsArrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>

          </button>


          <div
            class="submenu"
            id="myTripsSubmenu" inert
          >

            <div class="submenu-inner">

            <a
              href="my-bookings.html"
              class="submenu-link"
              data-page="my-bookings"
            >
              My Booking
            </a>

            <a
              href="my-offertrips.html"
              class="submenu-link"
              data-page="my-offertrips"
            >
              My Offered Trips
            </a>

            <a
              href="passenger-requests.html"
              class="submenu-link"
              data-page="passenger-requests"
            >
              Passenger Requests
            </a>
            </div>
          </div>

        </div>



        <a
          href="my-vehicles.html"
          class="menu-link"
          data-page="my-vehicles"
        >

          <span class="menu-icon">
            🚗
          </span>

          <span>
            My Vehicles
          </span>

        </a>



        <a
          href="profile.html"
          class="menu-link"
          data-page="profile"
        >

          <span class="menu-icon">
            ♙
          </span>

          <span>
            Profile
          </span>

        </a>

        
      </nav>



      <!-- BOTTOM -->

      <div class="bottom-section">

        <hr class="menu-divider">

        <a
          href="login.html"
          class="logout-link"
        >

          <span class="menu-icon">
            ↪
          </span>

          <span>
            Sign in / Sign out
          </span>

        </a>
        <a href="/admin-login.html" class="menu-link"><span class="menu-icon">⋮</span><span>Administration</span></a>
      </div>

    </aside>

  `;

  /* =========================================
     ELEMENTS
     ========================================= */

  root.querySelector('.logout-link').addEventListener('click', async event => {
    event.preventDefault();
    sessionStorage.removeItem('sorideToken');
    SoRideAuth.user = null;
    localStorage.removeItem('soride.profile.v1');
    sessionStorage.clear();
    location.assign('/login.html');
  });
  const sideMenu = document.getElementById("sideMenu");

  const menuOverlay = document.getElementById("menuOverlay");

  const menuClose = document.getElementById("menuClose");

  const myTripsButton = document.getElementById("myTripsButton");

  const myTripsSubmenu = document.getElementById("myTripsSubmenu");

  const myTripsArrow = document.getElementById("myTripsArrow");

  /* =========================================
     OPEN / CLOSE MENU
     ========================================= */

  function openMenu() {
    sideMenu.classList.add("active");

    menuOverlay.classList.add("active");
  }

  function closeMenu() {
    sideMenu.classList.remove("active");

    menuOverlay.classList.remove("active");
  }

  menuToggle.addEventListener("click", openMenu);

  menuClose.addEventListener("click", closeMenu);

  menuOverlay.addEventListener("click", closeMenu);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  /* =========================================
     MY TRIPS DROPDOWN
     ========================================= */

  myTripsButton.addEventListener("click", () => {
    const expanded = myTripsSubmenu.classList.toggle("open");
    myTripsButton.setAttribute("aria-expanded", String(expanded));
    myTripsSubmenu.inert = !expanded;

    myTripsButton.classList.toggle("active");

    myTripsArrow.classList.toggle("open");
  });

  /* =========================================
     CURRENT PAGE HIGHLIGHT
     ========================================= */

  const currentPage = document.body.dataset.page;

  if (currentPage) {
    const activeLink = root.querySelector(`a[data-page="${currentPage}"]`);

    if (activeLink) {
      activeLink.classList.add("active");
      activeLink.setAttribute("aria-current", "page");
    }

    /* Automatically open My Trips
       if user is inside one of its pages */

    if (
      currentPage === "my-offertrips" ||
      currentPage === "my-bookings" ||
      currentPage === "passenger-requests"
    ) {
      myTripsSubmenu.classList.add("open");
      myTripsSubmenu.inert = false;
      myTripsButton.setAttribute("aria-expanded", "true");

      myTripsButton.classList.add("active");

      myTripsArrow.classList.add("open");
    }
  }
});
