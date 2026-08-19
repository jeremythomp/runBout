/**
 * Create or update the platform admin Firebase Auth user and Firestore profile.
 *
 * Usage:
 *   PLATFORM_ADMIN_PASSWORD='your-secret' node scripts/createAdminUser.js
 *   node scripts/createAdminUser.js --password='your-secret'
 *
 * Optional env:
 *   PLATFORM_ADMIN_EMAIL (default: plat.admin@email.com)
 *
 * Prerequisites:
 *   - serviceAccountKey.json in project root, or GOOGLE_APPLICATION_CREDENTIALS
 *
 * Do not commit passwords or service account keys.
 */

const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

const projectRoot = path.resolve(path.dirname(require.main.filename), "..");
const projectId = "runbout-6ebc5";

const DEFAULT_EMAIL = "plat.admin@email.com";

const DEFAULT_NOTIFICATION_PREFERENCES = {
  invitations: true,
  reminders: true,
  friendRequests: true,
  eventUpdates: false,
  pushEnabled: true,
  emailEnabled: false,
};

function parsePasswordFromArgv() {
  const args = process.argv.slice(2);
  for (const a of args) {
    if (a.startsWith("--password=")) {
      return a.slice("--password=".length);
    }
  }
  return null;
}

function initAdmin() {
  let initialized = false;
  const serviceAccountPaths = [
    path.join(projectRoot, "serviceAccountKey.json"),
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
  ].filter(Boolean);

  for (const serviceAccountPath of serviceAccountPaths) {
    if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
      try {
        const serviceAccount = require(serviceAccountPath);
        if (serviceAccount.type === "service_account" && serviceAccount.project_id) {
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
      console.log("✅ Firebase Admin SDK initialised with Application Default Credentials");
      initialized = true;
    } catch (err) {
      if (err.code === "app/duplicate-app") {
        initialized = true;
      } else {
        console.error("\n❌ Could not authenticate with Firebase Admin SDK");
        console.error("   Place serviceAccountKey.json in the project root and retry.\n");
        process.exit(1);
      }
    }
  }
}

async function main() {
  const email = process.env.PLATFORM_ADMIN_EMAIL || DEFAULT_EMAIL;
  const password =
    process.env.PLATFORM_ADMIN_PASSWORD || parsePasswordFromArgv();

  if (!password || password.length < 6) {
    console.error(
      "\n❌ Set PLATFORM_ADMIN_PASSWORD or pass --password=... (min 6 characters, Firebase requirement).\n"
    );
    process.exit(1);
  }

  initAdmin();

  const auth = admin.auth();
  const db = admin.firestore();
  const FieldValue = admin.firestore.FieldValue;

  let uid;
  try {
    const existing = await auth.getUserByEmail(email);
    uid = existing.uid;
    await auth.updateUser(uid, { password, displayName: "Platform Admin" });
    console.log(`✅ Updated Auth user (password + displayName): ${email} → ${uid}`);
  } catch (err) {
    if (err.code === "auth/user-not-found") {
      const created = await auth.createUser({
        email,
        password,
        displayName: "Platform Admin",
        emailVerified: false,
      });
      uid = created.uid;
      console.log(`✅ Created Auth user: ${email} → ${uid}`);
    } else {
      console.error("❌ Auth error:", err.message);
      process.exit(1);
    }
  }

  const userDoc = {
    firstName: "Platform",
    lastName: "Admin",
    email,
    dateOfBirth: { day: 1, month: 1, year: 1990 },
    onboardingCompleted: true,
    isPlatformAdmin: true,
    isFacility: false,
    accountType: "individual",
    selectedSports: [],
    friends: [],
    notificationPreferences: DEFAULT_NOTIFICATION_PREFERENCES,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await db.collection("users").doc(uid).set(userDoc, { merge: true });
  console.log(`✅ Firestore users/${uid} updated with isPlatformAdmin: true`);

  await auth.setCustomUserClaims(uid, { isPlatformAdmin: true });
  console.log(`✅ Auth custom claim isPlatformAdmin: true set for ${uid}`);

  console.log("\nYou can sign in in the app with this email and password.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
