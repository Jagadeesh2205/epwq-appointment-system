// ── CONFIG ──────────────────────────────────────────────────────────────────
const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:3001/api'
  : '/api';

// ── DOM REFS ────────────────────────────────────────────────────────────────
const form       = document.getElementById('appointmentForm');
const submitBtn  = document.getElementById('submitBtn');
const btnText    = submitBtn.querySelector('.btn-text');
const btnSpinner = submitBtn.querySelector('.btn-spinner');
const alertBox   = document.getElementById('alert');
const tbody      = document.getElementById('appointmentsBody');
const lastUpdated = document.getElementById('lastUpdated');
const refreshBtn = document.getElementById('refreshBtn');

// ── UTILITIES ────────────────────────────────────────────────────────────────
function showAlert(message, type = 'success') {
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
  setTimeout(() => { alertBox.className = 'alert hidden'; }, 5000);
}

function clearErrors() {
  document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  document.querySelectorAll('input').forEach(el => el.classList.remove('invalid'));
}

function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  btnText.classList.toggle('hidden', isLoading);
  btnSpinner.classList.toggle('hidden', !isLoading);
}

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function isWithinOneHour(isoString) {
  const diff = new Date(isoString) - new Date();
  return diff > 0 && diff <= 60 * 60 * 1000;
}

// ── FORM VALIDATION ──────────────────────────────────────────────────────────
function validateForm(name, phone, time) {
  let valid = true;

  if (!name.trim()) {
    document.getElementById('err-name').textContent = 'Name is required.';
    document.getElementById('customer_name').classList.add('invalid');
    valid = false;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    document.getElementById('err-phone').textContent = 'Use E.164 format: +15551234567';
    document.getElementById('phone_number').classList.add('invalid');
    valid = false;
  }

  if (!time) {
    document.getElementById('err-time').textContent = 'Please select a date and time.';
    document.getElementById('appointment_time').classList.add('invalid');
    valid = false;
  } else if (new Date(time) <= new Date()) {
    document.getElementById('err-time').textContent = 'Appointment must be in the future.';
    document.getElementById('appointment_time').classList.add('invalid');
    valid = false;
  }

  return valid;
}

// ── FORM SUBMIT ──────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();

  const name  = document.getElementById('customer_name').value;
  const phone = document.getElementById('phone_number').value.trim();
  const time  = document.getElementById('appointment_time').value;

  if (!validateForm(name, phone, time)) return;

  setLoading(true);

  try {
    const res = await fetch(`${API_BASE}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: name,
        phone_number: phone,
        appointment_time: new Date(time).toISOString(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      showAlert(data.error || 'Failed to create appointment.', 'error');
      return;
    }

    const smsStatus = data.confirmation_sent
      ? 'Confirmation WhatsApp sent!'
      : 'Appointment saved (WhatsApp delivery may be delayed).';

    showAlert(`✓ Appointment booked for ${name}. ${smsStatus}`, 'success');
    form.reset();
    await loadAppointments();

  } catch (err) {
    showAlert('Network error. Is the backend running?', 'error');
    console.error(err);
  } finally {
    setLoading(false);
  }
});

// ── LOAD DASHBOARD ───────────────────────────────────────────────────────────
async function loadAppointments() {
  try {
    const res = await fetch(`${API_BASE}/appointments`);
    if (!res.ok) throw new Error('Bad response');
    const { appointments } = await res.json();

    tbody.innerHTML = '';

    if (!appointments || appointments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-row">No appointments yet.</td></tr>';
      return;
    }

    appointments.forEach(appt => {
      const row = document.createElement('tr');
      const soonBadge = isWithinOneHour(appt.appointment_time)
        ? '<span class="badge badge-warning">Soon</span>' : '';

      row.innerHTML = `
        <td>${escapeHtml(appt.customer_name)}</td>
        <td><span class="mono">${escapeHtml(appt.phone_number)}</span></td>
        <td>${formatDateTime(appt.appointment_time)} ${soonBadge}</td>
        <td><span class="badge badge-${appt.status}">${appt.status}</span></td>
        <td>${appt.confirmation_sent ? '<span class="check">✓</span>' : '<span class="dash">—</span>'}</td>
        <td>${appt.reminder_sent ? '<span class="check">✓</span>' : '<span class="dash">—</span>'}</td>
        <td>
          <button class="delete-btn" data-id="${appt.id}" title="Delete">✕</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    // Attach delete handlers
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteAppointment(btn.dataset.id));
    });

    lastUpdated.textContent = 'Updated: ' + new Date().toLocaleTimeString();

  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row error-row">Failed to load. Retrying…</td></tr>';
    console.error(err);
  }
}

// ── DELETE ───────────────────────────────────────────────────────────────────
async function deleteAppointment(id) {
  if (!confirm('Delete this appointment?')) return;
  try {
    await fetch(`${API_BASE}/appointments/${id}`, { method: 'DELETE' });
    await loadAppointments();
  } catch (err) {
    showAlert('Failed to delete.', 'error');
  }
}

// ── SECURITY: escape HTML to prevent XSS ─────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── REFRESH BUTTON ANIMATION ─────────────────────────────────────────────────
refreshBtn.addEventListener('click', () => {
  refreshBtn.classList.add('spinning');
  loadAppointments().finally(() => {
    setTimeout(() => refreshBtn.classList.remove('spinning'), 600);
  });
});

// ── INIT ─────────────────────────────────────────────────────────────────────
loadAppointments();
setInterval(loadAppointments, 30_000); // auto-refresh every 30 seconds
