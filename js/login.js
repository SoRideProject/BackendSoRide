(async () => {

  // =====================================
  // DOM ELEMENTS
  // =====================================

  const message = document.querySelector('#message');
  const status = document.querySelector('#googleStatus');

  const mode = document.querySelector('#authMode');
  const signupFields = document.querySelector('#signupFields');
  const signupPhone = document.querySelector('#signupPhone');

  const authTabs = document.querySelectorAll('.auth-tab');

  const authDescription = document.querySelector('#authDescription');
  const googleInstruction = document.querySelector('#googleInstruction');

  let busy = false;


  // =====================================
  // LOGIN / SIGN UP TAB SWITCHING
  // =====================================

  function setAuthMode(selectedMode) {

    if (busy) return;

    // Store current authentication mode
    mode.value = selectedMode;

    const isSignup = selectedMode === 'signup';

    // Show phone field only for Sign Up
    signupFields.hidden = !isSignup;

    // Clear previous messages
    message.textContent = '';

    // Update selected tab
    authTabs.forEach((tab) => {

      const isActive = tab.dataset.mode === selectedMode;

      tab.classList.toggle('is-active', isActive);

      tab.setAttribute(
        'aria-pressed',
        String(isActive)
      );

    });

    // Update description
    if (isSignup) {

      authDescription.textContent =
        'Join the SoRIDE community. Create your account ' +
        'to book seats and share rides.';

      googleInstruction.textContent =
        'Sign up with your SIIT Google account';

    } else {

      authDescription.textContent =
        'Your next shared ride starts here. ' +
        'Sign in to book a seat or offer a ride.';

      googleInstruction.textContent =
        'Continue with your SIIT Google account';

    }

  }


  // =====================================
  // HANDLE TAB CLICKS
  // =====================================

  authTabs.forEach((tab) => {

    tab.addEventListener('click', () => {

      if (busy) return;

      setAuthMode(tab.dataset.mode);

    });

  });


  // =====================================
  // DISPLAY ERROR MESSAGE
  // =====================================

  function showError(text) {

    message.textContent = text;

    status.hidden = true;

  }


  // =====================================
  // GOOGLE LOGIN / SIGN UP
  // =====================================

  async function handleGoogle({ credential }) {

    if (busy) return;

    const signup = mode.value === 'signup';

    const phone = signupPhone.value.trim();


    // ===================================
    // VALIDATE PHONE NUMBER
    // ===================================

    if (signup && !/^0[0-9]{9}$/.test(phone)) {

      showError(
        'Please enter a valid 10-digit Thai phone number.'
      );

      return;

    }


    // ===================================
    // START AUTHENTICATION
    // ===================================

    busy = true;

    mode.disabled = true;

    authTabs.forEach((tab) => {
      tab.disabled = true;
    });

    message.textContent = signup
      ? 'Creating your account…'
      : 'Signing in…';


    try {

      // =================================
      // SEND GOOGLE CREDENTIAL TO BACKEND
      // =================================

      const result = await SoRideAuth.api(

        signup
          ? '/auth/signup'
          : '/auth/google',

        {
          method: 'POST',

          body: JSON.stringify({

            credential,

            ...(signup ? { phone } : {})

          })
        }

      );


      // =================================
      // SUCCESSFUL SIGN UP
      // =================================

      if (signup) {

        // Switch back to Log In
        mode.value = 'login';

        signupFields.hidden = true;

        authTabs.forEach((tab) => {

          const isActive =
            tab.dataset.mode === 'login';

          tab.classList.toggle(
            'is-active',
            isActive
          );

          tab.setAttribute(
            'aria-pressed',
            String(isActive)
          );

        });

        authDescription.textContent =
          'Your account is ready! Sign in to ' +
          'start sharing rides.';

        googleInstruction.textContent =
          'Continue with your SIIT Google account';

        message.textContent =
          'Registration complete! ' +
          'Click Google again to log in.';

        return;

      }


      // =================================
      // CHECK LOGIN TOKEN
      // =================================

      if (!result.token) {

        throw new Error(
          'Login did not return an access token.'
        );

      }


      // =================================
      // SAVE LOGIN SESSION
      // =================================

      sessionStorage.setItem(
        'sorideToken',
        result.token
      );


      // =================================
      // LOAD USER PROFILE
      // =================================

      const user = await SoRideAuth.loadUser();

      if (!user) {

        throw new Error(
          'Your session could not be loaded. ' +
          'Please log in again.'
        );

      }


      // =================================
      // RETURN TO INTENDED PAGE
      // =================================

      const next = new URLSearchParams(
        location.search
      ).get('next');

      // Only allow redirects within this website
      const safeNext =
        next &&
        /^\/(?!\/)/.test(next) &&
        !next.includes('\\')
          ? next
          : '/index.html';


      // If phone is missing, complete profile first
      location.assign(
        user.phone
          ? safeNext
          : '/profile.html'
      );


    } catch (error) {

      showError(error.message);


    } finally {

      busy = false;

      mode.disabled = false;

      authTabs.forEach((tab) => {
        tab.disabled = false;
      });

    }

  }


  // =====================================
  // INITIALIZE GOOGLE SIGN-IN
  // =====================================

  try {

    // Fetch Google Client ID from backend
    const { googleClientId } =
      await SoRideAuth.api('/config');


    if (!googleClientId) {

      throw new Error(
        'Google sign-in is not configured on the server.'
      );

    }


    // ===================================
    // WAIT FOR GOOGLE SCRIPT
    // ===================================

    let attempts = 0;

    const timer = setInterval(() => {

      if (!window.google?.accounts?.id) {

        attempts++;

        if (attempts >= 100) {

          clearInterval(timer);

          showError(
            'Google could not load. ' +
            'Refresh and try again.'
          );

        }

        return;

      }


      clearInterval(timer);


      // ===================================
      // INITIALIZE GOOGLE AUTHENTICATION
      // ===================================

      google.accounts.id.initialize({

        client_id: googleClientId,

        callback: handleGoogle

      });


      // ===================================
      // RENDER GOOGLE BUTTON
      // ===================================

      const area = document.querySelector(
        '.google-signin-area'
      );

      const width = Math.max(
        200,
        Math.min(
          345,
          Math.floor(
            area.getBoundingClientRect().width
          )
        )
      );


      google.accounts.id.renderButton(

        document.querySelector('#googleButton'),

        {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          width
        }

      );


      // Hide loading message
      status.hidden = true;

    }, 100);


  } catch (error) {

    showError(error.message);

  }

})();