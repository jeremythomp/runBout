/**
 * Facility Field Types Backfill Script
 *
 * Populates the `fieldTypes` array on existing facility documents (Firestore
 * `users` collection, `isFacility: true`) that don't have one yet, deriving
 * candidates from their legacy `facilityFeatures` list. Filters out entries
 * that look like building amenities (seating, changing rooms, showers,
 * restrooms, lighting, etc) rather than bookable playing spaces.
 *
 * This mirrors the keyword logic in utils/facilityFieldTypes.ts. Keep the two
 * lists in sync if either changes; this script is plain CommonJS (no
 * ts-node/tsx in the repo) so it can't import the TS module directly.
 *
 * Usage:
 *   node scripts/backfillFacilityFieldTypes.js            # dry run, prints proposed changes
 *   node scripts/backfillFacilityFieldTypes.js --apply     # writes the changes to Firestore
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

const APPLY = process.argv.includes('--apply');

// --- Firebase Admin initialisation (mirrors seedFacility.js) ---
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

// Keep in sync with utils/facilityFieldTypes.ts AMENITY_FEATURE_KEYWORDS
const AMENITY_FEATURE_KEYWORDS = [
  'seating',
  'changing room',
  'shower',
  'restroom',
  'bathroom',
  'toilet',
  'lighting',
  'parking',
  'locker',
  'wifi',
  'wi-fi',
  'canteen',
  'cafeteria',
  'concession',
  'air condition',
  'security',
  'cctv',
  'first aid',
  'reception',
  'lobby',
  'vending',
  'storage',
  'office',
];

const COURT_SURFACE_PREFIX = /^court surface:\s*/i;

const isAmenityFeatureName = (name) => {
  const lower = name.toLowerCase();
  return AMENITY_FEATURE_KEYWORDS.some((keyword) => lower.includes(keyword));
};

const deriveFieldTypesFromFeatures = (features) => {
  if (!Array.isArray(features)) return [];

  return features
    .filter((feature) => feature && typeof feature.name === 'string' && feature.name.trim())
    .filter((feature) => !isAmenityFeatureName(feature.name))
    .map((feature) => ({
      name: feature.name.replace(COURT_SURFACE_PREFIX, '').trim(),
      quantity: typeof feature.quantity === 'number' ? feature.quantity : 1,
    }))
    .filter((feature) => feature.name.length > 0);
};

async function backfillFacilityFieldTypes() {
  console.log(`\n🏟️  Backfilling facility field types${APPLY ? ' (APPLY mode)' : ' (dry run)'}\n`);

  const usersRef = db.collection('users');
  const facilitiesSnapshot = await usersRef.where('isFacility', '==', true).get();

  if (facilitiesSnapshot.empty) {
    console.log('No facility documents found.');
    return;
  }

  let candidateCount = 0;
  let skippedCount = 0;

  for (const docSnap of facilitiesSnapshot.docs) {
    const data = docSnap.data();
    const facilityName = data.facilityName || docSnap.id;

    const existingFieldTypes = Array.isArray(data.fieldTypes) ? data.fieldTypes : [];
    if (existingFieldTypes.length > 0) {
      skippedCount += 1;
      console.log(`⏭️  ${facilityName} (${docSnap.id}): already has ${existingFieldTypes.length} field type(s), skipping.`);
      continue;
    }

    const derived = deriveFieldTypesFromFeatures(data.facilityFeatures);
    candidateCount += 1;

    console.log(`\n📋 ${facilityName} (${docSnap.id})`);
    console.log(`   facilityFeatures: ${(data.facilityFeatures || []).map((f) => f.name).join(', ') || '(none)'}`);
    console.log(`   → derived fieldTypes: ${derived.map((f) => f.name).join(', ') || '(none — will fall back to facilityType at read time)'}`);

    if (APPLY && derived.length > 0) {
      await docSnap.ref.update({
        fieldTypes: derived,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      console.log('   ✅ Written to Firestore');
    }
  }

  console.log(`\nDone. ${candidateCount} facility(ies) needed backfill, ${skippedCount} already had fieldTypes.`);
  if (!APPLY) {
    console.log('This was a dry run — re-run with --apply to write these changes to Firestore.');
  }
}

if (require.main === module) {
  backfillFacilityFieldTypes()
    .then(() => {
      console.log('\n🎉 Done!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('💥 Fatal error:', err);
      process.exit(1);
    });
}

module.exports = { backfillFacilityFieldTypes, deriveFieldTypesFromFeatures };
