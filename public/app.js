const message = document.querySelector('#message');
async function loadRides() {
  const response = await fetch('/rides');
  const rides = await response.json();
  const list = document.querySelector('#rides');
  list.replaceChildren();
  for (const ride of rides) {
    const li = document.createElement('li');
    li.textContent = `${ride.origin} → ${ride.destination} · ${new Date(ride.departure_time).toLocaleString()} · ${ride.available_seats} seats`;
    list.append(li);
  }
}
document.querySelector('#refresh').addEventListener('click', () => loadRides().catch(() => { message.textContent = 'Could not load rides'; }));
loadRides().catch(() => { message.textContent = 'Could not load rides'; });
async function onGoogleCredential(response) {
  const studentId = document.querySelector('#studentId').value.trim();
  if (!/^\d{10}$/.test(studentId)) { message.textContent = 'Enter your 10-digit student ID first'; return; }
  try {
    const result = await fetch('/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: response.credential, student_id: studentId }) });
    const data = await result.json();
    if (!result.ok) throw new Error(data.error || 'Sign-in failed');
    // Demo only: keep the bearer token in memory, not localStorage.
    window.sorideToken = data.token;
    message.textContent = `Signed in as ${data.student_id}. Use the API with your bearer token.`;
  } catch (error) { message.textContent = error.message; }
}
fetch('/config').then(r => r.json()).then(({ googleClientId }) => {
  if (!googleClientId) return;
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.onload = () => { google.accounts.id.initialize({ client_id: googleClientId, callback: onGoogleCredential }); google.accounts.id.renderButton(document.querySelector('#googleButton'), { theme: 'outline', size: 'large' }); };
  document.head.append(script);
});
