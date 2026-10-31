"use strict";

const PROFILE_KEY = "soride.profile.v1";
const profileScreen = document.getElementById("profileScreen");

let draftPhoto = "";
let photoBusy = false;

function readProfile() {
  return window.SoRideAuth?.user || null;
}

function saveProfile() { /* Identity is controlled by the server. */ }

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]
  );
}

function profileHeader(title, subtitle) {
  return `
    <header class="profile-page-header">
      <p class="profile-eyebrow">MY ACCOUNT</p>
      <h1>${title}</h1>
    </header>
  `;
}

function campusIllustration() {
  return `
    <img
      class="profile-campus"
      src="images/siit-campus.png"
      alt=""
      aria-hidden="true"
    />
  `;
}

function avatarContent(profile = {}) {
  const photo = profile.photo || "";

  if (
    /^https:\/\//.test(photo)
  ) {
    return `<img src="${escapeHTML(photo)}" alt="Profile photo" referrerpolicy="no-referrer" />`;
  }

  return escapeHTML(
    String(profile.fullName || "S").trim().charAt(0).toUpperCase() || "S"
  );
}

function googlePhoto(profile = readProfile() || {}) {
  return `<div class="profile-avatar">${avatarContent(profile)}</div><p class="profile-field-help">Photo from Google</p>`;
}

function profileFields(profile = readProfile() || {}) {
  return `<div class="profile-form-grid">${[
    ["fullName","Full Name","text"],["email","Email","email"],["phone","Phone Number","tel"]
  ].map(([key,label,type])=>`<div class="profile-field"><label for="${key}">${label}</label><input id="${key}" name="${key}" type="${type}" value="${escapeHTML(profile[key] || '')}" ${key==='phone' ? (readProfile() ? 'required pattern="0[0-9]{9}" maxlength="10" autocomplete="tel"' : 'disabled placeholder="Sign in to add your phone number"') : 'readonly placeholder="From Google after sign-in"'}></div>`).join('')}</div>`;
}

function renderSetup() {
  draftPhoto = "";

  profileScreen.innerHTML = `
    ${profileHeader(
      "Create your profile",
      "Set up your identity before you start travelling with SoRIDE."
    )}

    <section class="profile-setup-shell">
      <div class="profile-setup-hero">
        ${campusIllustration()}

        <div class="profile-setup-number">SORIDE · SIIT</div>

        <div class="profile-setup-copy">
          <h2>Your ride starts with you.</h2>
        </div>

        <div class="profile-setup-bottom">
          <span class="profile-setup-dot"></span>
          Made for the SIIT community.
        </div>
      </div>

      <div class="profile-setup-form-area">
        <div class="setup-form-heading">
          <h2>Student Information</h2>
        </div>

        <form id="profileSetupForm">
          ${googlePhoto()}
          ${profileFields()}

          <div class="profile-form-actions">
            <button
              type="submit"
              class="btn btn-primary profile-create-btn"
            >
              ${readProfile() ? "Save Phone Number →" : "Sign in with Google →"}
            </button>

            <span
              id="profileFormError"
              class="profile-form-error"
              aria-live="polite"
            ></span>
          </div>
        </form>
      </div>
    </section>
  `;



  document.getElementById("profileSetupForm")
    .addEventListener("submit", event => submitProfile(event, false));
}

async function submitProfile(event, editing) {
  event.preventDefault();
  if (!readProfile()) { location.assign('/login.html?next=/profile.html'); return; }
  const error = document.getElementById('profileFormError');
  try {
    await SoRideAuth.api('/students/me',{method:'PATCH',body:JSON.stringify({phone:event.currentTarget.elements.phone.value.trim()})});
    await SoRideAuth.loadUser();
    renderProfile();
  } catch(e) { error.textContent=e.message; }
}

function readStats() { return window.profileStats || {bookings:'—',rides:'—',vehicles:'—'}; }

function verificationBadge() {return '<span class="verification-badge pending">GOOGLE ACCOUNT</span>';}

function verificationInfo() {return '<div class="profile-verification-card"><div class="verification-card-mark">i</div><div><h3>Google identity</h3><p>Your name, email and photo are supplied by Google. Student verification is a separate process.</p></div></div>';}

function renderProfile() {
  const profile = readProfile();

  if (!profile) {
    renderSetup();
    return;
  }

  const stats = readStats();

  const details = [
    ["Full Name", profile.fullName],
    ["Email", profile.email],
    ["Phone Number", profile.phone]
  ];

  profileScreen.innerHTML = `
    ${profileHeader(
      "Profile",
      "Your identity and activity on SoRIDE."
    )}

    <section class="profile-hero">
      <div class="profile-hero-top">
        <div class="profile-person">
          <div class="profile-avatar-column">
            <div class="profile-avatar">
              ${avatarContent(profile)}
            </div>

            <span class="profile-field-help">Google photo</span>
          </div>

          <div class="profile-name-block">
            <h2>${escapeHTML(profile.fullName)}</h2>

            <p class="profile-student-number">
              ${escapeHTML(profile.email)}
            </p>

            <div class="profile-role-row">
              <span class="profile-role">PASSENGER</span>
              <span class="profile-role">DRIVER</span>
            </div>
          </div>
        </div>

        ${verificationBadge(profile.verificationStatus)}
      </div>

      <div class="profile-stats">
        <div class="profile-stat">
          <strong>${stats.bookings}</strong>
          <span>Bookings</span>
        </div>

        <div class="profile-stat">
          <strong>${stats.rides}</strong>
          <span>Offered Trips</span>
        </div>

        <div class="profile-stat">
          <strong>${stats.vehicles}</strong>
          <span>Vehicles</span>
        </div>
      </div>
    </section>

    <section class="profile-details-section">
      <div class="profile-section-heading">
        <div>
          <h2>Personal Information</h2>
        </div>

        <button
          type="button"
          id="editProfileBtn"
          class="btn btn-outline profile-edit-btn"
        >
          Edit Profile
        </button>
      </div>

      <div class="profile-info-grid">
        ${details.map(([label, value]) => `
          <article class="profile-info-card">
            <span class="profile-info-label">${label}</span>
            <strong class="profile-info-value">
              ${escapeHTML(value)}
            </strong>
          </article>
        `).join("")}
      </div>


    </section>
  `;

  document.getElementById("editProfileBtn")
    .addEventListener("click", renderEdit);


}

function renderEdit() {
  const profile = readProfile();

  if (!profile) {
    renderSetup();
    return;
  }

  draftPhoto = profile.photo || "";

  profileScreen.innerHTML = `
    ${profileHeader(
      "Edit Profile",
      "Update your SoRIDE student information."
    )}

    <section class="profile-edit-panel">
      <div class="profile-edit-heading">
        <h2>Personal Information</h2>
      </div>

      <form id="profileEditForm">
        ${googlePhoto(profile)}
        ${profileFields(profile)}

        <div class="profile-edit-actions">
          <button type="submit" class="btn btn-primary">
            Save Changes
          </button>

          <button
            type="button"
            id="cancelEditBtn"
            class="btn btn-outline"
          >
            Cancel
          </button>

          <span
            id="profileFormError"
            class="profile-form-error"
            aria-live="polite"
          ></span>
        </div>
      </form>
    </section>
  `;



  document.getElementById("profileEditForm")
    .addEventListener("submit", event => submitProfile(event, true));

  document.getElementById("cancelEditBtn")
    .addEventListener("click", renderProfile);
}

SoRideAuth.loadUser().then(async()=>{if(readProfile()){const results=await Promise.all(['/bookings/mine','/rides/mine','/vehicles/mine'].map(p=>SoRideAuth.api(p)));window.profileStats={bookings:results[0].length,rides:results[1].length,vehicles:results[2].length};}if(readProfile()?.phone)renderProfile();else renderSetup();}).catch(e=>{profileScreen.textContent=e.message;});

window.addEventListener("storage", event => {
  const storeKey =
    typeof SoRideStore !== "undefined" ? SoRideStore.key : null;

  if (
    event.key === null ||
    event.key === PROFILE_KEY ||
    (storeKey && event.key === storeKey)
  ) {
    if (readProfile()?.phone) {
      renderProfile();
    } else {
      renderSetup();
    }
  }
});