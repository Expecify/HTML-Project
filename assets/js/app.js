'use strict';

const SURGERY_NAME  = 'Northfield Surgery';
const SURGERY_PHONE = '01752 000000';
const OPENING_HOUR  = 8;
const CLOSING_HOUR  = 18.5;
const SLOT_MINUTES  = 30;
const bookedSlots   = ['09:30', '11:00', '14:00'];
const FIELD_LABELS = {
  name: 'your full name',
  email: 'your email address',
  phone: 'your phone number',
  NHS: 'your NHS number',
  dob: 'your date of birth',
  reason: 'a reason for the appointment',
  date: 'a preferred date',
  clinician: 'a clinician (or "No preference")'
};


function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function isWithinOpeningHours(date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  return hour >= OPENING_HOUR && hour < CLOSING_HOUR;
}

function isSurgeryOpen(date = new Date()) {
  return !isWeekend(date) && isWithinOpeningHours(date);
}


function formatTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getStatusMessage(date = new Date()) {
  if (isSurgeryOpen(date)) {
    return `${SURGERY_NAME} is open now. Call us on ${SURGERY_PHONE}.`;
  }
  const day = date.getDay();
  const beforeOpening = !isWeekend(date) && date.getHours() < OPENING_HOUR;
  let when = 'tomorrow';
  if (beforeOpening) when = 'today';
  else if (day === 5 || day === 6 || day === 0) when = 'on Monday';
  return `${SURGERY_NAME} is closed now. We open ${when} at ${formatTime(OPENING_HOUR * 60)}.`;
}

// ---------- Slots ----------
// Returns: [{ time: '08:00', available: true }, ...]
function generateSlots(startHour, endHour, minutesEach, booked = []) {
  const slots = [];
  const end = Math.round(endHour * 60);

  for (let start = Math.round(startHour * 60); start + minutesEach <= end; start += minutesEach) {
    const time = formatTime(start);
    slots.push({ time: time, available: !booked.includes(time) });
  }
  return slots;
}

function getAvailableSlots(slots) {
  return slots.filter(slot => slot.available);
}
function countAvailableSlots(slots) {
  return getAvailableSlots(slots).length;
}
function nextAvailableSlot(slots) {
  const available = getAvailableSlots(slots);
  return available.length > 0 ? available[0] : null;
}


function saveDraft(data) {
  try {
    localStorage.setItem('medbook:bookingDraft', JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn('Could not save draft:', error.message);
    return false;
  }
}

function loadDraft() {
  try {
    const raw = localStorage.getItem('medbook:bookingDraft');
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn('Could not read draft:', error.message);
    return null;
  }
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('');
}

function createClinicianCard(c) {
  const card = document.createElement('article');
  card.className = 'card clinician-card';
  card.dataset.clinicianId = c.id;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');   
  avatar.textContent = getInitials(c.name);

  const name = document.createElement('h3');
  name.textContent = c.name;

  const role = document.createElement('p');
  role.className = 'clinician-role';
  role.textContent = c.role;

  const tags = document.createElement('ul');
  tags.className = 'tags';
  c.specialisms.forEach(s => {
    const tag = document.createElement('li');
    tag.className = 'tag';
    tag.textContent = s;
    tags.appendChild(tag);
  });

  card.append(avatar, name, role, tags);
  return card;
}

function renderClinicians(clinicians, container) {
  container.replaceChildren();                    
  if (!Array.isArray(clinicians) || clinicians.length === 0) {
    const msg = document.createElement('p');
    msg.className = 'empty-state';
    msg.textContent = 'No clinicians match your search.';
    container.appendChild(msg);
    return;
  }

  const fragment = document.createDocumentFragment();
  clinicians.forEach(c => fragment.appendChild(createClinicianCard(c)));
  container.appendChild(fragment);
}

function initDirectory() {
  const listContainer = document.getElementById('clinician-list');
  if (!listContainer) return;

  const searchInput = document.getElementById('clinician-search');
  const status      = document.getElementById('search-status');
  const filterBar   = document.getElementById('role-filters');

  let searchTerm = '';
  let activeRole = 'all';

  function applyFilters() {
    const results = CLINICIANS.filter(c => {
      const matchesRole = activeRole === 'all' || c.role === activeRole;
      const matchesTerm =
        searchTerm === '' ||
        c.name.toLowerCase().includes(searchTerm) ||
        c.specialisms.some(s => s.toLowerCase().includes(searchTerm));
      return matchesRole && matchesTerm;
    });

    renderClinicians(results, listContainer);
    status.textContent =
      `${results.length} clinician${results.length === 1 ? '' : 's'} found`;
  }

  searchInput.addEventListener('input', event => {
    searchTerm = event.target.value.trim().toLowerCase();
    applyFilters();
  });


  filterBar.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !filterBar.contains(button)) return;   

    activeRole = button.dataset.role;
    filterBar.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', String(b === button));
    });
    applyFilters();
  });

  applyFilters();                                 
}


function populateClinicianSelect() {
  const select = document.getElementById('clinician');
  if (!select) return;

  CLINICIANS.filter(c => c.acceptingNew).forEach(c => {
    const option = document.createElement('option');
    option.value = c.id;
    option.textContent = c.name;
    select.appendChild(option);
  });
}

function populateAppointmentTypes() {
  const container = document.getElementById('type-options');
  if (!container) return;

  APPOINTMENT_TYPES.forEach(type => {
    const id = `apptype-${type.code}`;             

    const wrapper = document.createElement('div');
    wrapper.className = 'option';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'apptype';
    input.id = id;
    input.value = type.code;
    input.required = true;

    const label = document.createElement('label');
    label.htmlFor = id;                            
    label.textContent = `${type.label} (${type.minutes} min)`;

    wrapper.append(input, label);
    container.appendChild(wrapper);
  });
}

function populateSlots() {
  const container = document.getElementById('slot-options');
  if (!container) return;

  generateSlots(9, 17, 30, bookedSlots).forEach(slot => {
    const id = `slot-${slot.time.replace(':', '')}`;

    const wrapper = document.createElement('div');
    wrapper.className = 'slot';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'time';
    input.id = id;
    input.value = slot.time;
    input.required = true;
    input.disabled = !slot.available;              

    const label = document.createElement('label');
    label.htmlFor = id;
    label.className = 'slot__label';
    if (!slot.available) label.classList.add('slot--booked');
    label.textContent = slot.time;

    wrapper.append(input, label);
    container.appendChild(wrapper);
  });
}

function setDateLimits() {
  const date = document.getElementById('date');
  if (!date) return;
  const today = new Date();
  const next  = new Date(today);
  next.setFullYear(today.getFullYear() + 1);
  const iso = d => d.toISOString().slice(0, 10);   
  date.min = iso(today);
  date.max = iso(next);
}
function errorIdFor(input) {
  return `${input.type === 'radio' ? input.name : input.id}-error`;
}

function showError(input, message) {
  const errorId = errorIdFor(input);
  let error = document.getElementById(errorId);

  if (!error) {
    error = document.createElement('p');
    error.id = errorId;
    error.className = 'field-error';
    const anchor = input.type === 'radio' ? input.closest('fieldset') : input;
    anchor.insertAdjacentElement('afterend', error);
  }

  error.textContent = message;
  input.classList.add('field--invalid');
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', errorId);
}

function clearError(input) {
  const error = document.getElementById(errorIdFor(input));
  if (error) error.remove();

  input.classList.remove('field--invalid');
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
}
function clearAllErrors(form) {
  form.querySelectorAll('.field-error').forEach(error => error.remove());
  form.querySelectorAll('.field--invalid').forEach(input => {
    input.classList.remove('field--invalid');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  });
}
function validateField(input) {
  clearError(input);

  if (input.validity.valid) return true;

  const v = input.validity;
  const what = FIELD_LABELS[input.id] || 'this field';
  let message = 'Please check this field.';

  if (v.valueMissing) {
    if (input.type === 'radio')
      message = `Please choose an option.`;
    else if (input.type === 'checkbox')
      message = 'You must tick this box to continue.';
    else
      message = `Please enter ${what}.`;
  } else if (v.typeMismatch) {
    message = `That doesn't look like a valid ${input.type}.`;
  } else if (v.patternMismatch) {
    message = input.id === 'NHS'
      ? 'NHS number must be exactly 10 digits, with no spaces.'
      : 'Please match the requested format.';
  } else if (v.rangeUnderflow || v.rangeOverflow) {
    message = 'That date is outside the allowed range.';
  }

  showError(input, message);
  return false;
}

function validateForm(form) {
  let allValid = true;
  const checkedGroups = new Set();

  Array.from(form.elements).forEach(el => {
    if (!el.willValidate || el.type === 'submit' || el.type === 'button') return;

    if (el.type === 'radio') {
      if (checkedGroups.has(el.name)) return;
      checkedGroups.add(el.name);
    }

    if (!validateField(el)) allValid = false;
  });

  return allValid;
}
function buildErrorSummary(form) {
  const old = document.getElementById('error-summary');
  if (old) old.remove();

  const invalid = form.querySelectorAll('[aria-invalid="true"]');
  if (invalid.length === 0) return null;

  const summary = document.createElement('div');
  summary.id = 'error-summary';
  summary.tabIndex = -1;

  const list = document.createElement('ul');
  invalid.forEach(input => {
    const message = document.getElementById(`${input.id}-error`).textContent;

    const link = document.createElement('a');
    link.href = `#${input.id}`;
    link.textContent = message;

    const item = document.createElement('li');
    item.appendChild(link);
    list.appendChild(item);
  });

  summary.appendChild(list);
  form.prepend(summary);
  return summary;
}

function initBookingForm() {
  const form = document.querySelector('form[action="submit_appointment.php"]');
  if (!form) return;
  form.noValidate = true;

  form.addEventListener('submit', event => {
    event.preventDefault();

    if (validateForm(form)) {
      console.log(Object.fromEntries(new FormData(form)));
      const old = document.getElementById('error-summary');
      if (old) old.remove();

      const success = document.createElement('p');
      success.textContent = 'Thank you, your request has been received.';
      form.replaceWith(success);
    } else {
      buildErrorSummary(form).focus();
    }
  });

  form.addEventListener('blur', event => {
    if (event.target.matches('input, select, textarea')) validateField(event.target);
  }, true);

  form.addEventListener('input', event => {
    if (event.target.getAttribute('aria-invalid') === 'true') clearError(event.target);
  });
}
function initNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;

  function openMenu() {
    nav.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    nav.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', () => {
    if (nav.hidden) openMenu();
    else closeMenu();
  });

  // close when a link inside the menu is clicked
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });

  // Escape closes the menu and returns focus to the button
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || nav.hidden) return;
    closeMenu();
    toggle.focus();
  });
}
// Run
console.log(getStatusMessage());

initDirectory();
populateClinicianSelect();
populateAppointmentTypes();
populateSlots();
setDateLimits();

const bookingForm = document.querySelector('form[action="submit_appointment.php"]');

if (bookingForm) {
  bookingForm.noValidate = true;

  bookingForm.addEventListener('submit', event => {
    if (!validateForm(bookingForm)) event.preventDefault();
  });

  bookingForm.addEventListener('blur', event => {
    if (event.target.matches('input, select, textarea')) validateField(event.target);
  }, true);
}