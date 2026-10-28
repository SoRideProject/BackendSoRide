const loginForm = document.querySelector('#adminLoginForm');
const dashboard = document.querySelector('#adminDashboard');
const message = document.querySelector('#adminMessage');
const logout = document.querySelector('#adminLogout');
const list = document.querySelector('#adminDrivers');
let adminToken = sessionStorage.getItem('sorideAdminToken') || '';
let revision = 0;
let studentRevision = 0;
function sessionView() {
  loginForm.hidden = Boolean(adminToken);
  dashboard.hidden = !adminToken;
  logout.hidden = !adminToken;
}
function clearSession() {
  adminToken = ''; revision++; studentRevision++;
  document.querySelector('#adminStudents').replaceChildren();
  document.querySelector('#studentsCount').textContent = '';
  document.querySelector('#studentsMessage').textContent = '';
  document.querySelector('#adminCount').textContent = '';
  sessionStorage.removeItem('sorideAdminToken');
  list.replaceChildren(); loginForm.reset(); sessionView();
}
async function adminApi(path, options = {}) {
  const response = await fetch(`/admin${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}) } });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== '/login') clearSession();
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}
async function loadDrivers() {
  const request = ++revision;
  message.textContent = 'Loading drivers…';
  list.replaceChildren();
  document.querySelector('#adminCount').textContent = '';
  try {
    const drivers = await adminApi(`/drivers?status=${encodeURIComponent(document.querySelector('#adminFilter').value)}&q=${encodeURIComponent(document.querySelector('#driverSearch').value.trim())}`);
    if (request !== revision || !adminToken) return;
    document.querySelector('#adminCount').textContent = `${drivers.length} driver(s)`;
    for (const driver of drivers) {
      const card = document.createElement('article'); card.className = 'ride-card';
      const details = document.createElement('div');
      const name = document.createElement('h2'); name.textContent = `${driver.first_name} ${driver.last_name}`;
      details.append(name);
      for (const value of [`Student ID: ${driver.student_id}`, driver.email, `Licence: ${driver.license_no}`, `Status: ${driver.driver_status}`]) {
        const p = document.createElement('p'); p.textContent = value; details.append(p);
      }
      const actions = document.createElement('div'); actions.className = 'vehicle-actions';
      for (const [status, label] of [['approved', 'Approve'], ['suspended', 'Suspend'], ['pending', 'Return to pending']]) {
        if (status === driver.driver_status) continue;
        const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
        button.addEventListener('click', async () => {
          if (!confirm(`${label} driver ${driver.first_name} ${driver.last_name} (${driver.student_id})?`)) return;
          actions.querySelectorAll('button').forEach(b => { b.disabled = true; });
          try {
            await adminApi(`/drivers/${driver.driver_id}/status`, { method: 'PATCH', body: JSON.stringify({ status, previous_status: driver.driver_status, license_no: driver.license_no }) });
            await loadDrivers();
            if (adminToken) message.textContent = `Driver status updated to ${status}.`;
          } catch (error) { message.textContent = error.message; }
          finally { actions.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
        });
        actions.append(button);
      }
      card.append(details, actions); list.append(card);
    }
    message.textContent = drivers.length ? '' : 'No drivers match this search and status. Try All drivers to search every status.';
  } catch (error) { if (request === revision || !adminToken) message.textContent = error.message; }
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault(); const button = loginForm.querySelector('button'); button.disabled = true;
  message.textContent = 'Signing in…';
  try {
    const data = await adminApi('/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(loginForm))) });
    adminToken = data.token; sessionStorage.setItem('sorideAdminToken', adminToken);
    loginForm.reset(); sessionView(); await Promise.all([loadDrivers(), loadStudents()]);
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; }
});
logout.addEventListener('click', () => { clearSession(); message.textContent = 'Admin signed out.'; });
document.querySelector('#adminFilter').addEventListener('change', loadDrivers);
document.querySelector('#adminRefresh').addEventListener('click', loadDrivers);
sessionView();
if (adminToken) { loadDrivers(); loadStudents(); }

async function loadStudents() {
  const request = ++studentRevision;
  const target = document.querySelector('#adminStudents');
  const status = document.querySelector('#studentsMessage');
  target.replaceChildren();
  document.querySelector('#studentsCount').textContent = '';
  if (!adminToken) return;
  status.textContent = 'Loading students…';
  try {
    const students = await adminApi(`/students?q=${encodeURIComponent(document.querySelector('#studentSearch').value.trim())}`);
    if (request !== studentRevision || !adminToken) return;
    document.querySelector('#studentsCount').textContent = `${students.length} student(s)`;
    status.textContent = students.length ? '' : 'No students match your search.';
    target.replaceChildren(...students.map(student => {
      const card = document.createElement('article'); card.className = 'ride-card';
      const details = document.createElement('div');
      const name = document.createElement('h3'); name.textContent = `${student.first_name} ${student.last_name}`;
      details.append(name);
      for (const text of [`Student ID: ${student.student_id}`, `Email: ${student.email}`, `Phone: ${student.phone || 'Not provided'}`]) {
        const line = document.createElement('p'); line.textContent = text; details.append(line);
      }
      card.append(details); return card;
    }));
  } catch (error) { if (request === studentRevision && adminToken) status.textContent = error.message; else if (!adminToken) message.textContent = error.message; }
}
document.querySelector('#driverSearchForm').addEventListener('submit', event => { event.preventDefault(); loadDrivers(); });
document.querySelector('#studentSearchForm').addEventListener('submit', event => { event.preventDefault(); loadStudents(); });
document.querySelector('#studentsRefresh').addEventListener('click', loadStudents);
