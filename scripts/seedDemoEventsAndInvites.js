/**
 * Seed demo public events near-future dates, add a target user to five hosts' friends
 * arrays, and create event_invitation notifications (Invites tab).
 *
 * Usage:
 *   node scripts/seedDemoEventsAndInvites.js
 *
 *   TARGET_UID=<firebase-auth-uid> node scripts/seedDemoEventsAndInvites.js
 *   SEED_TARGET_EMAIL=you@example.com node scripts/seedDemoEventsAndInvites.js
 *
 * Prerequisites: A Firebase **service account JSON** (recommended). Place it as
 * `serviceAccountKey.json` in the project root, or set:
 *   export GOOGLE_APPLICATION_CREDENTIALS="/absolute/path/to/serviceAccount.json"
 *
 * "Could not load the default credentials" means neither file above was found and
 * Application Default Credentials are not set up. `gcloud auth application-default login`
 * alone is often insufficient for Firebase Admin; prefer a downloaded service account key.
 *
 * The target user is resolved from Firestore `users` by email first (no Auth API).
 * Auth `getUserByEmail` is only used as a fallback if email is not on any user doc.
 */

const path = require("path");

// Initializes Firebase Admin (identical init path as seedFirestore.js)
require(path.join(__dirname, "seedFirestore.js"));

const admin = require("firebase-admin");

const db = admin.firestore();

const TARGET_EMAIL =
  process.env.SEED_TARGET_EMAIL || "jethompson21@gmail.com";
const HOST_COUNT = 5;

// Aligned with scripts/seedFirestore.js
const SPORTS = [
  "basketball",
  "cricket",
  "football",
  "hockey",
  "hiking",
  "circuit-training",
  "road-tennis",
  "pickleball",
  "running",
  "skating",
  "tennis",
  "volleyball",
];

const SAMPLE_LOCATIONS = [
  {
    name: "Kensington Oval",
    coordinates: [13.0985, -59.5855],
    address: "Kensington Oval, Bridgetown, St. Michael, Barbados",
  },
  {
    name: "National Stadium",
    coordinates: [13.1258, -59.5728],
    address: "Barbados National Stadium, Waterford, St. Michael, Barbados",
  },
  {
    name: "Garfield Sobers Sports Complex",
    coordinates: [13.125, -59.5735],
    address: "Garfield Sobers Sports Complex, Waterford, St. Michael, Barbados",
  },
  {
    name: "Wildey Gymnasium",
    coordinates: [13.1144, -59.5714],
    address: "Wildey Gymnasium, Wildey, St. Michael, Barbados",
  },
  {
    name: "Queens Park",
    coordinates: [13.0967, -59.615],
    address: "Queen's Park, Bridgetown, St. Michael, Barbados",
  },
  {
    name: "Independence Square",
    coordinates: [13.0943, -59.6167],
    address: "Independence Square, Bridgetown, St. Michael, Barbados",
  },
  {
    name: "Garrison Savannah",
    coordinates: [13.0794, -59.6053],
    address: "Garrison Savannah, The Garrison, St. Michael, Barbados",
  },
  {
    name: "Carlisle Bay Beach",
    coordinates: [13.0761, -59.6158],
    address: "Carlisle Bay, Bridgetown, St. Michael, Barbados",
  },
  {
    name: "Rockley Beach",
    coordinates: [13.0647, -59.5839],
    address: "Rockley Beach, Hastings, Christ Church, Barbados",
  },
  {
    name: "Paradise Beach",
    coordinates: [13.0686, -59.585],
    address: "Paradise Beach, Worthing, Christ Church, Barbados",
  },
  {
    name: "Sugar Hill Playing Field",
    coordinates: [13.1292, -59.5925],
    address: "Sugar Hill Playing Field, St. Michael, Barbados",
  },
  {
    name: "Cou Castle Sports Complex",
    coordinates: [13.2847, -59.6381],
    address: "Cou Castle Sports Complex, St. Philip, Barbados",
  },
];

function displayName(data) {
  const first = String(data.firstName || "").trim();
  const last = String(data.lastName || "").trim();
  const full = `${first} ${last}`.trim();
  if (full) return full;
  if (data.email) return String(data.email);
  return "Someone";
}

function formatInviteMessage(hostName, eventName, startsAt) {
  const eventDate = new Date(startsAt);
  const dateStr = eventDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeStr = eventDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${hostName} invited you to "${eventName}" on ${dateStr} at ${timeStr}`;
}

function printCredentialHelp() {
  console.error("\n📋 Firebase Admin needs credentials. Recommended:");
  console.error(
    "   • Save the service account JSON from Firebase Console → Project settings → Service accounts"
  );
  console.error("     as serviceAccountKey.json in the project root, or set:");
  console.error(
    '     export GOOGLE_APPLICATION_CREDENTIALS="/absolute/path/to/your-key.json"\n'
  );
}

async function seedDemoEventsAndInvites() {
  console.log("\n🌱 Seeding demo events, friends, and invites...\n");

  let allUsersSnap;
  try {
    allUsersSnap = await db.collection("users").get();
  } catch (e) {
    console.error("\n❌ Firestore request failed:", e.message || e);
    printCredentialHelp();
    process.exit(1);
  }

  const envUid = (process.env.TARGET_UID || process.env.SEED_TARGET_UID || "")
    .trim();
  const targetLower = TARGET_EMAIL.toLowerCase();

  let targetUid = envUid || null;

  if (!targetUid) {
    allUsersSnap.forEach((doc) => {
      const d = doc.data() || {};
      const em = String(d.email || "")
        .toLowerCase()
        .trim();
      if (em === targetLower) {
        targetUid = doc.id;
      }
    });
  }

  if (!targetUid) {
    try {
      const u = await admin.auth().getUserByEmail(TARGET_EMAIL);
      targetUid = u.uid;
      console.log(`✅ Resolved target via Auth API: ${targetUid}`);
    } catch (e) {
      console.error(
        `\n❌ Could not resolve target user for ${TARGET_EMAIL}:`,
        e.message || e
      );
      console.error(
        "   No users/* document matched this email, and Auth lookup failed."
      );
      console.error(
        "   Set TARGET_UID to your Firebase Auth UID, or fix credentials and ensure"
      );
      console.error(
        "   your email is stored on your Firestore user document.\n"
      );
      printCredentialHelp();
      process.exit(1);
    }
  } else if (envUid) {
    console.log(`✅ Using target UID from TARGET_UID / SEED_TARGET_UID: ${targetUid}`);
  } else {
    console.log(
      `✅ Resolved target via Firestore email ${TARGET_EMAIL}: ${targetUid}`
    );
  }

  const targetDoc = await db.collection("users").doc(targetUid).get();
  if (!targetDoc.exists) {
    console.warn(
      `⚠️  No Firestore document at users/${targetUid} — Invites may show limited inviter info.\n`
    );
  }

  const candidates = [];
  allUsersSnap.forEach((doc) => {
    if (doc.id === targetUid) return;
    const d = doc.data() || {};
    if (d.isFacility === true) return;
    const em = String(d.email || "")
      .toLowerCase()
      .trim();
    if (em === targetLower) return;
    candidates.push({ id: doc.id, data: d });
  });

  if (candidates.length < HOST_COUNT) {
    console.error(
      `\n❌ Need at least ${HOST_COUNT} individual user documents (isFacility !== true, excluding ${TARGET_EMAIL}). Found ${candidates.length}.\n`
    );
    process.exit(1);
  }

  candidates.sort((a, b) => a.id.localeCompare(b.id));
  const hosts = candidates.slice(0, HOST_COUNT);

  console.log(
    `✅ Using ${HOST_COUNT} hosts:`,
    hosts.map((h) => h.id).join(", ")
  );

  const now = new Date();

  for (let i = 0; i < HOST_COUNT; i++) {
    const host = hosts[i];
    const daysAhead = 2 + i * 2;
    const startsAt = new Date(
      now.getTime() + daysAhead * 24 * 60 * 60 * 1000
    );
    startsAt.setHours(10 + i, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);

    const sport = SPORTS[i % SPORTS.length];
    const location = SAMPLE_LOCATIONS[i % SAMPLE_LOCATIONS.length];
    const eventName = `${sport.charAt(0).toUpperCase() + sport.slice(1)} Demo ${i + 1}`;

    await db
      .collection("users")
      .doc(host.id)
      .update({
        friends: admin.firestore.FieldValue.arrayUnion(targetUid),
      });
    console.log(`   👥 Added ${TARGET_EMAIL} to friends for host ${host.id}`);

    const eventRef = await db.collection("events").add({
      name: eventName,
      type: sport,
      description: `Seeded public demo: ${sport}. All welcome.`,
      location: {
        coordinates: location.coordinates,
        name: location.name,
        address: location.address,
      },
      startsAt: admin.firestore.Timestamp.fromDate(startsAt),
      endsAt: admin.firestore.Timestamp.fromDate(endsAt),
      maxParticipants: 12,
      visibility: "Public",
      participants: [],
      pendingInviteUserIds: [targetUid],
      likedBy: [],
      facilityId: null,
      createdByUserId: host.id,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const hostName = displayName(host.data);
    const message = formatInviteMessage(hostName, eventName, startsAt);

    await db.collection("notifications").add({
      userId: targetUid,
      type: "event_invitation",
      title: "Event Invitation",
      message,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      relatedEventId: eventRef.id,
      relatedUserId: host.id,
    });

    console.log(
      `   📅 Event "${eventName}" (${eventRef.id}) + invite notification`
    );
  }

  console.log("\n✅ Demo seed complete.\n");
}

if (require.main === module) {
  seedDemoEventsAndInvites()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("💥 Fatal error:", err);
      process.exit(1);
    });
}

module.exports = { seedDemoEventsAndInvites };
