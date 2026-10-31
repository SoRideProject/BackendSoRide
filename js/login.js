(async () => {
  const message = document.querySelector('#message');
  const status = document.querySelector('#googleStatus');
  const mode = document.querySelector('#authMode');
  const signupFields = document.querySelector('#signupFields');
  let busy = false;

  mode.addEventListener('change', () => {
    signupFields.hidden = mode.value !== 'signup';
    message.textContent = '';
  });

  function showError(text) {
    message.textContent = text;
    status.hidden = true;
  }

  async function handleGoogle({ credential }) {
    if (busy) return;

    const signup = mode.value === 'signup';
    const phone = document.querySelector('#signupPhone').value.trim();

    if (signup && !/^0[0-9]{9}$/.test(phone)) {
      showError('Enter your 10-digit Thai phone number.');
      return;
    }

    busy = true;
    mode.disabled = true;
    message.textContent = signup ? 'Registering…' : 'Signing in…';

    try {
      const result = await SoRideAuth.api(
        signup ? '/auth/signup' : '/auth/google',
        {
          method: 'POST',
          body: JSON.stringify({
            credential,
            ...(signup ? { phone } : {})
          })
        }
      );

      if (signup) {
        mode.value = 'login';
        signupFields.hidden = true;
        message.textContent =
          'Registration complete. Click Google again to log in.';
        return;
      }

      if (!result.token) {
        throw new Error('Login did not return an access token.');
      }

      sessionStorage.setItem('sorideToken', result.token);

      const user = await SoRideAuth.loadUser();
      if (!user) {
        throw new Error('Your session could not be loaded. Please log in again.');
      }

      // Only permit redirects within this website.
      const next = new URLSearchParams(location.search).get('next');
      const safeNext =
        next &&
        /^\/(?!\/)/.test(next) &&
        !next.includes('\\')
          ? next
          : '/index.html';

      location.assign(user.phone ? safeNext : '/profile.html');
    } catch (error) {
      showError(error.message);
    } finally {
      busy = false;
      mode.disabled = false;
    }
  }

  try {
    const { googleClientId } = await SoRideAuth.api('/config');

    if (!googleClientId) {
      throw new Error('Google sign-in is not configured on the server.');
    }

    // Google's script loads asynchronously; wait for it to become available.
    let attempts = 0;

    const timer = setInterval(() => {
      if (!window.google?.accounts?.id) {
        attempts++;

        if (attempts >= 100) {
          clearInterval(timer);
          showError('Google could not load. Refresh and try again.');
        }

        return;
      }

      clearInterval(timer);

      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogle
      });

      const area = document.querySelector('.google-signin-area');
      const width = Math.max(
        200,
        Math.min(345, Math.floor(area.getBoundingClientRect().width))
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

      status.hidden = true;
    }, 100);
  } catch (error) {
    showError(error.message);
  }
})();