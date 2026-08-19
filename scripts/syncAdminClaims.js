/**
 * One-time sync: set Auth custom claim `isPlatformAdmin` for every Firestore
 * user with isPlatformAdmin === true. Required after switching Storage rules
 * from cross-service Firestore lookups to auth-token claims.
 *
 * Usage:
 *   node scripts/syncAdminClaims.js
 *
 * Prerequisites:
 *   - serviceAccountKey.json in project root, or GOOGLE_APPLICATION_CREDENTIALS
 */

const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

const projectRoot = path.resolve(path.dirname(require.main.filename), "..");
const projectId = "runbout-6ebc5";

function initAdmin() {
  const serviceAccountPaths = [
    path.join(projectRoot, "serviceAccountKey.json"),
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
  ].filter(Boolean);

  for (const serviceAccountPath of serviceAccountPaths) {
    if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
      const serviceAccount = require(serviceAccountPath);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId,
      });
      console.log(`✅ Using ${path.basename(serviceAccountPath)}`);
      return;
    }
  }

  admin.initializeApp({ projectId });
  console.log("✅ Using Application Default Credentials");
}

async function main() {
  initAdmin();

  const db = admin.firestore();
  const auth = admin.auth();

  const snapshot = await db
    .collection("users")
    .where("isPlatformAdmin", "==", true)
    .get();

  if (snapshot.empty) {
    console.log("No platform admin users found.");
    return;
  }

  for (const doc of snapshot.docs) {
    const uid = doc.id;
    const authUser = await auth.getUser(uid);
    const existingClaims = authUser.customClaims ?? {};
    await auth.setCustomUserClaims(uid, {
      ...existingClaims,
      isPlatformAdmin: true,
    });
    console.log(`✅ isPlatformAdmin claim set for ${uid} (${doc.data().email ?? "no email"})`);
  }

  console.log(`\nDone. ${snapshot.size} admin(s) synced. Ask admins to re-open the app or retry upload.\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
