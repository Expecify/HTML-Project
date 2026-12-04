'use strict';

const SURGERY_NAME  = 'Northfield Surgery';
const SURGERY_PHONE = '01752 000000';
const OPENING_HOUR  = 8;      // 24-hour clock
const CLOSING_HOUR  = 18.5;   // 6:30pm
const SLOT_MINUTES  = 30;
const bookedSlots   = ['09:30', '11:00', '14:00'];   // start times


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

// Run
console.log(getStatusMessage());

initDirectory();
populateClinicianSelect();
populateAppointmentTypes();
populateSlots();
setDateLimits();
