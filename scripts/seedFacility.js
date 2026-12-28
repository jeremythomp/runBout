/**
 * Facility Seeding Script
 *
 * Seeds a specific facility document into the Firestore `users` collection
 * with isFacility: true, matching the shape expected by FacilityService and userStore.
 *
 * Usage:
 *   node scripts/seedFacility.js
 *
 * Prerequisites:
 *   - serviceAccountKey.json in the project root, OR
 *   - GOOGLE_APPLICATION_CREDENTIALS env var pointing to a service account key
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(path.dirname(require.main.filename), '..');
const projectId = 'runbout-6ebc5';

// --- Firebase Admin initialisation (mirrors seedFirestore.js) ---
let initialized = false;

const serviceAccountPaths = [
  path.join(projectRoot, 'serviceAccountKey.json'),
  process.env.GOOGLE_APPLICATION_CREDENTIALS,
].filter(Boolean);

for (const serviceAccountPath of serviceAccountPaths) {
  if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
    try {
      const serviceAccount = require(serviceAccountPath);
      if (serviceAccount.type === 'service_account' && serviceAccount.project_id) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId,
        });
        console.log(`✅ Firebase Admin SDK initialised with: ${path.basename(serviceAccountPath)}`);
        initialized = true;
        break;
      }
    } catch (err) {
      console.warn(`⚠️  Could not use ${serviceAccountPath}:`, err.message);
    }
  }
}

if (!initialized) {
  try {
    admin.initializeApp({ projectId });
    console.log('✅ Firebase Admin SDK initialised with Application Default Credentials');
    initialized = true;
  } catch (err) {
    if (err.code === 'app/duplicate-app') {
      console.log('✅ Firebase Admin SDK already initialised');
      initialized = true;
    } else {
      console.error('\n❌ Could not authenticate with Firebase Admin SDK');
      console.error('   Place serviceAccountKey.json in the project root and retry.\n');
      process.exit(1);
    }
  }
}

const db = admin.firestore();

// --- Facility document ---
const facility = {
  // Identity
  isFacility: true,
  accountType: 'facility',
  onboardingCompleted: true,

  // Basic info
  facilityName: 'Sir Garfield Sobers Sports Complex Gymnasium Ltd.',
  facilityType: 'Gymnasium',
  description:
    "The Sir Garfield Sobers Gymnasium, commonly known as the Wildey Gymnasium, is Barbados' premier government-owned, multi-purpose indoor sports facility in St. Michael, opened in 1992. It seats approximately 4,000 to 5,000 people and hosts regional/international basketball, volleyball, netball, and boxing. It includes a modern, multi-sport floor.",

  // Location
  address: 'Wildey, St. Michael, Barbados',
  location: {
    latitude: 13.0908,
    longitude: -59.5763, // Western Hemisphere — negative longitude
    address: 'Wildey, St. Michael, Barbados',
  },

  // Contact
  phone: '+1 246-437-6017',
  email: '',
  primaryContact: 'Jane Doe',
  businessRegistrationNumber: 'brn8748978',

  // Field types (bookable playing spaces — what event organizers pick from)
  fieldTypes: [
    { name: 'Multi-purpose indoor court', quantity: 1 },
    { name: 'Basketball', quantity: 2 },
    { name: 'Netball', quantity: 2 },
    { name: 'Volleyball', quantity: 2 },
    { name: 'Badminton', quantity: 4 },
    { name: 'Table Tennis', quantity: 6 },
  ],

  // Facility features (building amenities, not bookable spaces)
  facilityFeatures: [
    { name: 'Spectator Seating', quantity: 5000 },
    { name: 'Changing Rooms', quantity: 4 },
    { name: 'Shower Facilities', quantity: 8 },
    { name: 'Public Restrooms', quantity: 4 },
    { name: 'Indoor Lighting (competition grade)', quantity: 1 },
  ],

  // Amenities
  amenities: [
    'Main Arena (air-conditioned, glass floor – 17 sports)',
    'Spectator Seating (~4,000–5,000)',
    'Exercise / Warm-up Rooms',
    'Adjacent Aquatic Centre (swimming pool)',
    'Tennis Courts',
    'Astro Turf Playing Field',
    'Ample Onsite Parking',
    'Secure Access',
    'Event Hosting (concerts, cultural events, weddings)',
  ],

  // Equipment rentals
  equipment: [
    { name: 'Basketball', quantity: 20 },
    { name: 'Volleyball', quantity: 15 },
    { name: 'Netball', quantity: 15 },
    { name: 'Badminton Rackets', quantity: 24 },
    { name: 'Shuttlecocks (box)', quantity: 10 },
    { name: 'Table Tennis Paddles', quantity: 12 },
    { name: 'Table Tennis Balls (pack)', quantity: 8 },
    { name: 'Cones / Markers', quantity: 50 },
    { name: 'Scoreboard (portable)', quantity: 2 },
    { name: 'Referee Whistles', quantity: 10 },
  ],

  // Opening hours
  openingHours: {
    Monday:    { isOpen: true,  openTime: '07:00', closeTime: '22:00' },
    Tuesday:   { isOpen: true,  openTime: '07:00', closeTime: '22:00' },
    Wednesday: { isOpen: true,  openTime: '07:00', closeTime: '22:00' },
    Thursday:  { isOpen: true,  openTime: '07:00', closeTime: '22:00' },
    Friday:    { isOpen: true,  openTime: '07:00', closeTime: '22:00' },
    Saturday:  { isOpen: true,  openTime: '08:00', closeTime: '20:00' },
    Sunday:    { isOpen: false, openTime: '',       closeTime: ''      },
  },

  // Timestamps
  createdAt: admin.firestore.FieldValue.serverTimestamp(),
  updatedAt: admin.firestore.FieldValue.serverTimestamp(),
};

async function seedFacility() {
  console.log('\n🏟️  Seeding facility: Sir Garfield Sobers Sports Complex Gymnasium Ltd.\n');

  try {
    const docRef = await db.collection('users').add(facility);
    console.log(`✅ Facility created successfully!`);
    console.log(`   Document ID : ${docRef.id}`);
    console.log(`   Collection  : users`);
    console.log(`   isFacility  : true\n`);
  } catch (err) {
    console.error('❌ Error seeding facility:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  seedFacility()
    .then(() => {
      console.log('🎉 Done!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('💥 Fatal error:', err);
      process.exit(1);
    });
}

module.exports = { seedFacility };
