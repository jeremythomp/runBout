/**
 * Firestore Seeding Script
 * 
 * This script seeds the Firebase Firestore database with sample data.
 * 
 * Usage:
 *   node scripts/seedFirestore.js
 * 
 * Prerequisites:
 *   - Set GOOGLE_APPLICATION_CREDENTIALS environment variable to your service account key
 *   - Or ensure Firebase Admin SDK is initialized with credentials
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Get project root directory (script is in scripts/ folder)
const projectRoot = path.resolve(path.dirname(require.main.filename), '..');

// Initialize Firebase Admin SDK
let initialized = false;
const projectId = 'my-runbout-app';

// Try to initialize with service account key file first (most reliable)
const serviceAccountPaths = [
  path.join(projectRoot, 'serviceAccountKey.json'),
  process.env.GOOGLE_APPLICATION_CREDENTIALS
].filter(Boolean);

for (const serviceAccountPath of serviceAccountPaths) {
  if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
    try {
      const serviceAccount = require(serviceAccountPath);
      
      // Verify it's a valid service account key
      if (serviceAccount.type === 'service_account' && serviceAccount.project_id) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: projectId
        });
        console.log(`✅ Firebase Admin SDK initialized with service account: ${path.basename(serviceAccountPath)}`);
        initialized = true;
        break;
      } else {
        console.warn(`⚠️  ${path.basename(serviceAccountPath)} is not a valid service account key (missing type or project_id)`);
      }
    } catch (error) {
      console.warn(`⚠️  Could not use ${serviceAccountPath}:`, error.message);
    }
  }
}

// If not initialized yet, try Application Default Credentials
if (!initialized) {
  try {
    // This will work if:
    // 1. GOOGLE_APPLICATION_CREDENTIALS env var points to a valid key file
    // 2. User has run: gcloud auth application-default login
    admin.initializeApp({
      projectId: projectId
    });
    console.log('✅ Firebase Admin SDK initialized with Application Default Credentials');
    initialized = true;
  } catch (error) {
    if (error.code === 'app/duplicate-app') {
      console.log('✅ Firebase Admin SDK already initialized');
      initialized = true;
    } else {
      console.error('\n❌ Error: Could not authenticate with Firebase Admin SDK');
      console.error('\n📋 Authentication Setup Instructions:');
      console.error('\n1. OPTION 1 - Service Account Key (Recommended):');
      console.error('   a) Go to: https://console.firebase.google.com/project/my-runbout-app/settings/serviceaccounts/adminsdk');
      console.error('   b) Click "Generate New Private Key"');
      console.error('   c) Save the JSON file as "serviceAccountKey.json" in the project root');
      console.error('   d) The script will automatically use it');
      console.error('\n2. OPTION 2 - Environment Variable:');
      console.error('   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"');
      console.error('\n3. OPTION 3 - Firebase CLI:');
      console.error('   npm install -g firebase-tools');
      console.error('   firebase login');
      console.error('   firebase login:application-default');
      console.error('\n⚠️  Note: Service Account Key (Option 1) is the most reliable method for seeding scripts.\n');
      process.exit(1);
    }
  }
}

const db = admin.firestore();

// Sport types available in the app
const SPORTS = [
  'basketball',
  'cricket',
  'football',
  'hockey',
  'hiking',
  'circuit-training',
  'road-tennis',
  'pickleball',
  'running',
  'skating',
  'tennis',
  'volleyball'
];

// Sample locations in Barbados
const SAMPLE_LOCATIONS = [
  {
    name: 'Kensington Oval',
    coordinates: [13.0985, -59.5855],
    address: 'Kensington Oval, Bridgetown, St. Michael, Barbados'
  },
  {
    name: 'National Stadium',
    coordinates: [13.1258, -59.5728],
    address: 'Barbados National Stadium, Waterford, St. Michael, Barbados'
  },
  {
    name: 'Garfield Sobers Sports Complex',
    coordinates: [13.1250, -59.5735],
    address: 'Garfield Sobers Sports Complex, Waterford, St. Michael, Barbados'
  },
  {
    name: 'Wildey Gymnasium',
    coordinates: [13.1144, -59.5714],
    address: 'Wildey Gymnasium, Wildey, St. Michael, Barbados'
  },
  {
    name: 'Queens Park',
    coordinates: [13.0967, -59.6150],
    address: "Queen's Park, Bridgetown, St. Michael, Barbados"
  },
  {
    name: 'Independence Square',
    coordinates: [13.0943, -59.6167],
    address: 'Independence Square, Bridgetown, St. Michael, Barbados'
  },
  {
    name: 'Garrison Savannah',
    coordinates: [13.0794, -59.6053],
    address: 'Garrison Savannah, The Garrison, St. Michael, Barbados'
  },
  {
    name: 'Carlisle Bay Beach',
    coordinates: [13.0761, -59.6158],
    address: 'Carlisle Bay, Bridgetown, St. Michael, Barbados'
  },
  {
    name: 'Rockley Beach',
    coordinates: [13.0647, -59.5839],
    address: 'Rockley Beach, Hastings, Christ Church, Barbados'
  },
  {
    name: 'Paradise Beach',
    coordinates: [13.0686, -59.5850],
    address: 'Paradise Beach, Worthing, Christ Church, Barbados'
  },
  {
    name: 'Sugar Hill Playing Field',
    coordinates: [13.1292, -59.5925],
    address: 'Sugar Hill Playing Field, St. Michael, Barbados'
  },
  {
    name: 'Cou Castle Sports Complex',
    coordinates: [13.2847, -59.6381],
    address: 'Cou Castle Sports Complex, St. Philip, Barbados'
  }
];

// Generate sample events
function generateSampleEvents(userIds) {
  const events = [];
  const now = new Date();
  
  for (let i = 0; i < 15; i++) {
    // Generate events 1-30 days in the future (ensuring they're all future dates)
    const daysAhead = 1 + Math.floor(Math.random() * 30); // Events 1-30 days ahead
    const hoursDuration = 1 + Math.random() * 3; // 1-4 hour events
    const startsAt = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
    // Set time between 6 AM and 8 PM
    startsAt.setHours(6 + Math.floor(Math.random() * 14), Math.floor(Math.random() * 60), 0, 0);
    const endsAt = new Date(startsAt.getTime() + hoursDuration * 60 * 60 * 1000);
    
    const location = SAMPLE_LOCATIONS[Math.floor(Math.random() * SAMPLE_LOCATIONS.length)];
    const sport = SPORTS[Math.floor(Math.random() * SPORTS.length)];
    
    // Randomly include some participants
    const numParticipants = Math.floor(Math.random() * Math.min(3, userIds.length));
    const participants = userIds
      .sort(() => Math.random() - 0.5)
      .slice(0, numParticipants);
    
    events.push({
      name: `${sport.charAt(0).toUpperCase() + sport.slice(1)} Session ${i + 1}`,
      type: sport,
      description: `Join us for a fun ${sport} session! All skill levels welcome.`,
      location: {
        coordinates: location.coordinates,
        name: location.name,
        address: location.address
      },
      startsAt: admin.firestore.Timestamp.fromDate(startsAt),
      endsAt: admin.firestore.Timestamp.fromDate(endsAt),
      maxParticipants: 4 + Math.floor(Math.random() * 12), // 4-16 participants
      visibility: Math.random() > 0.3 ? 'Public' : 'Private', // 70% public
      participants: participants,
      createdByUserId: userIds[Math.floor(Math.random() * userIds.length)],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  
  return events;
}

// Generate sample users (without auth accounts - just Firestore documents)
function generateSampleUsers() {
  const firstNames = ['Marcus', 'Keisha', 'Javed', 'Shanice', 'Damian', 'Tia', 'Kwame', 'Aaliyah', 'Dwayne', 'Chelsea'];
  const lastNames = ['Brathwaite', 'Hunte', 'Clarke', 'Holder', 'Alleyne', 'Bourne', 'Sealy', 'Walcott', 'Griffith', 'Bishop'];
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'barbados.net'];
  
  const users = [];
  
  for (let i = 0; i < 10; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domains[Math.floor(Math.random() * domains.length)]}`;
    
    // Select 2-5 random sports
    const numSports = 2 + Math.floor(Math.random() * 4);
    const selectedSports = SPORTS
      .sort(() => Math.random() - 0.5)
      .slice(0, numSports);
    
    // Generate date of birth (age 18-50)
    const age = 18 + Math.floor(Math.random() * 33);
    const birthYear = new Date().getFullYear() - age;
    const birthMonth = 1 + Math.floor(Math.random() * 12);
    const birthDay = 1 + Math.floor(Math.random() * 28);
    
    users.push({
      firstName,
      lastName,
      email,
      dateOfBirth: {
        day: birthDay,
        month: birthMonth,
        year: birthYear
      },
      selectedSports,
      onboardingCompleted: true,
      friends: [],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  
  return users;
}

// Main seeding function
async function seedDatabase() {
  console.log('\n🌱 Starting Firestore database seeding...\n');
  
  try {
    // Step 1: Create sample users
    console.log('📝 Creating sample users...');
    const userRefs = [];
    const users = generateSampleUsers();
    
    for (const user of users) {
      const userRef = db.collection('users').doc();
      await userRef.set(user);
      userRefs.push(userRef.id);
      console.log(`   ✅ Created user: ${user.firstName} ${user.lastName} (${userRef.id})`);
    }
    
    // Step 2: Create some friend relationships
    console.log('\n👥 Adding friend relationships...');
    for (let i = 0; i < userRefs.length; i++) {
      const userId = userRefs[i];
      const numFriends = Math.floor(Math.random() * 3); // 0-2 friends per user
      const friends = userRefs
        .filter(id => id !== userId)
        .sort(() => Math.random() - 0.5)
        .slice(0, numFriends);
      
      if (friends.length > 0) {
        await db.collection('users').doc(userId).update({
          friends: admin.firestore.FieldValue.arrayUnion(...friends)
        });
        console.log(`   ✅ Added ${friends.length} friend(s) to user ${userId}`);
      }
    }
    
    // Step 3: Create sample events
    console.log('\n📅 Creating sample events...');
    const events = generateSampleEvents(userRefs);
    
    for (const event of events) {
      const eventRef = await db.collection('events').add(event);
      console.log(`   ✅ Created event: ${event.name} (${eventRef.id})`);
    }
    
    console.log('\n✅ Database seeding completed successfully!\n');
    console.log(`📊 Summary:`);
    console.log(`   - ${users.length} users created`);
    console.log(`   - ${events.length} events created`);
    console.log(`   - Friend relationships added`);
    console.log('\n');
    
  } catch (error) {
    console.error('\n❌ Error seeding database:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

// Run the seeding script
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };

