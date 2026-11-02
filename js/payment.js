(async () => {
  if (!await SoRideAuth.requireMember()) return;
  const target = document.querySelector('main');
  const id = new URLSearchParams(location.search).get('id');
  if (!id) throw new Error('Choose a booking from My Bookings first.');
  const payment = await SoRideAuth.api('/payments', {
    method: 'POST', body: JSON.stringify({ booking_id: Number(id) }),
  });
  target.innerHTML = `
    <header class="payment-page-header find-header"><p class="page-label">PASSENGER</p><h1>Payment</h1><p class="find-subtitle">One last step before your shared ride.</p></header>
    <section class="payment-demo-card" aria-labelledby="payment-title">
      <div class="payment-card-top"><span class="payment-demo-tag">DEMO PAYMENT</span><span class="payment-state">Awaiting confirmation</span></div>
      <h2 id="payment-title">Your ride fare</h2>
      <p class="payment-booking"></p>
      <div class="payment-total">&#3647;40 <span>THB</span></div>
      <p class="payment-demo-notice"><strong>This is a demo only.</strong><br>No money is transferred. Do not make a real transfer.</p>
      <div class="payment-qr-panel"><img class="payment-qr-image" src="/images/demo-qr.png" alt="Demo payment QR image" width="220"><p>Sample QR for demonstration</p></div>
      <p class="payment-result" role="status" aria-live="polite"></p>
      <div class="payment-demo-actions"><button type="button" class="btn btn-primary">Confirm demo payment</button><a class="btn btn-outline" href="my-bookings.html">Back to My Bookings</a></div>
    </section>`;
  target.querySelector('.payment-booking').textContent = 'Booking #' + id;
  const status = target.querySelector('.payment-result');
  const button = target.querySelector('button');
  function paid() {
    target.innerHTML = `
      <section class="payment-success" aria-labelledby="payment-success-title">
        <div class="payment-success-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="m12 25 9 10 16-25" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <p class="payment-success-label">PAYMENT CONFIRMED</p>
        <h1 id="payment-success-title" tabindex="-1">Payment successful!</h1>
        <p>Your demo payment has been confirmed. You can view your ride in My Bookings.</p>
        <dl class="payment-success-summary">
          <div><dt>Booking</dt><dd id="paid-booking"></dd></div>
          <div><dt>Amount</dt><dd>&#3647;40</dd></div>
          <div><dt>Payment status</dt><dd class="payment-success-status">Paid · Demo</dd></div>
        </dl>
        <div class="payment-success-actions"><a class="btn btn-primary" href="my-bookings.html">My Bookings</a></div>
        <a class="payment-success-home" href="index.html">Return to Home</a>
        <p class="payment-success-note">Demo only — no money was transferred.<br>Paid bookings cannot be cancelled.</p>
      </section>`;
    target.querySelector('#paid-booking').textContent = '#' + id;
    target.querySelector('#payment-success-title').focus();
  }
  button.onclick = async () => {
    button.disabled = true;
    button.textContent = 'Confirming payment...';
    status.textContent = '';
    try {
      await SoRideAuth.api('/payments/' + payment.payment_id + '/paid', { method: 'PATCH', body: '{}' });
      paid();
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
      button.textContent = 'Confirm demo payment';
    }
  };
  if (payment.payment_status === 'paid') paid();
})().catch(error => {
  const target = document.querySelector('main');
  target.innerHTML = '<section class="payment-demo-card"><h1>Payment unavailable</h1><p class="payment-result" role="alert"></p><a class="btn btn-outline" href="my-bookings.html">Back to My Bookings</a></section>';
  target.querySelector('.payment-result').textContent = error.message;
});
