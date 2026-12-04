/* =========================================================
   MedBook - data.js
   Sample data for the front end.
 
   From week 17 this comes from MySQL instead. The SHAPE
   stays identical, which is why it is worth getting right.
   ========================================================= */
 
'use strict';
console.log('data.js loaded');
 
const CLINICIANS = [
  { id: 1, name: 'Dave Martinez',     role: 'GP',
    specialisms: ['Diabetes', 'Medicine'],
    bio: 'Dave Martinez is a highly experienced general practitioner with a passion for patient care. He has been with Northfield Surgery for over 10 years and is known for his compassionate approach to medicine. Dave is committed to staying up-to-date with the latest medical advancements and providing personalized care to each of his patients.',
    acceptingNew: true },
  { id: 2, name: 'Lucy Kushinada',   role: 'Dermatologist',
    specialisms: ['Skin Care', 'Minor surgery'],
    bio: 'Lucy Kushinada is a specialist in dermatology with a focus on skin health and cosmetic procedures. She has extensive experience in diagnosing and treating various skin conditions and is dedicated to helping her patients achieve healthy, radiant skin. Lucy is known for her friendly demeanor and her ability to put patients at ease during consultations.',
    acceptingNew: false },
  { id: 3, name: 'Rebecca', role: 'Cardiologist',
    specialisms: ['Vaccinations', 'Wound care'],
    bio: 'Rebecca is a cardiologist with a strong background in cardiovascular health and disease prevention. She has been practicing medicine for over 15 years and is passionate about helping her patients maintain heart health through lifestyle changes and medical interventions. Dr. Rebecca is highly regarded for her expertise and her commitment to patient education.',
    acceptingNew: true },
  { id: 4, name: 'Katsuo Tanaka',  role: 'Mental Health Specialist',
    specialisms: ['Counselling', 'Therapy', 'Medicine'],
    bio: 'Katsuo Tanaka is a mental health specialist with a focus on providing support and treatment for individuals dealing with mental health challenges. He has a wealth of experience in counseling and therapy and is dedicated to helping his patients achieve mental well-being. Katsuo is known for his empathetic approach and his ability to create a safe and supportive environment for his patients.',
    acceptingNew: true }
];
 
const APPOINTMENT_TYPES = [
  { code: 'gp',     label: 'GP appointment',        minutes: 10 },
  { code: 'derm',  label: 'Dermatology clinic',          minutes: 20 },
  { code: 'cardio', label: 'Cardiology consultation',            minutes: 30 },
  { code: 'mental',   label: 'Mental Health appointment', minutes: 15 },
  { code: 'phone',  label: 'Telephone consultation', minutes: 10 }
];
function getCliniciansByRole(role) {
  return CLINICIANS.filter(c => c.role === role);
}

function acceptingNew() {
    return CLINICIANS.filter(c => c.acceptingNew === true);
}

function findClinicianById(id) {
  return CLINICIANS.find(c => c.id === id);
}

function getClinicianNames() {
  return CLINICIANS.map(c => c.name);
}

function getAllSpecialisms() {
  const specialisms = new Set();
  CLINICIANS.forEach(c => c.specialisms.forEach(s => specialisms.add(s)));
  return Array.from(specialisms);
}

function getTypeByCode(code) {
  return APPOINTMENT_TYPES.find(t => t.code === code);
}

function getDurationByCode(code) {
  const type = getTypeByCode(code);
  return type ? type.minutes : null;
}

function countByRole(role) {
  return CLINICIANS.filter(c => c.role === role).length;
}

console.log(getCliniciansByRole('GP'));
console.log(acceptingNew());
console.log(findClinicianById(99));
console.table(findClinicianById(1));
console.log(getClinicianNames());
console.log(getAllSpecialisms());
console.log(getTypeByCode('gp'));
console.log(getDurationByCode('gp'));
console.log(countByRole('GP'));