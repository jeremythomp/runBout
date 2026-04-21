/**
 * Diagnose and repair Firestore so jethompson21@gmail.com sees pending event invites again.
 *
 * Fixes:
 * 1. User only in `participants` (legacy): move to `pendingInviteUserIds`, remove from `participants`.
 * 2. User in both `participants` and `pendingInviteUserIds`: remove from `participants` only.
 * 3. For every event where the user is in `pendingInviteUserIds`, ensure an `event_invitation`
 *    notification exists (creates if missing).
 *
 * Usage:
 *   node scripts/fixInvitesForUser.js
 */

const path = require("path");
require(path.join(__dirname, "seedFirestore.js"));

const admin = require("firebase-admin");
const db = admin.firestore();

const TARGET_EMAIL =
  (process.env.SEED_TARGET_EMAIL || "jethompson21@gmail.com").toLowerCase();

function displayName(data) {
  if (!data) return "Someone";
  const first = String(data.firstName || "").trim();
  const last = String(data.lastName || "").trim();
  const full = `${first} ${last}`.trim();
  if (full) return full;
  if (data.email) return String(data.email);
  return "Someone";
}

function formatInviteMessage(hostName, eventName, startsAt) {
  let eventDate;
  if (startsAt && typeof startsAt.toDate === "function") {
    eventDate = startsAt.toDate();
  } else {
    eventDate = new Date(startsAt);
  }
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

async function resolveTargetUid() {
  const snap = await db.collection("users").get();
  let uid = null;
  snap.forEach((doc) => {
    const em = String((doc.data() || {}).email || "")
      .toLowerCase()
      .trim();
    if (em === TARGET_EMAIL) uid = doc.id;
  });
  return uid;
}

async function hasInviteNotification(targetUid, eventId) {
  const q = await db
    .collection("notifications")
    .where("userId", "==", targetUid)
    .limit(500)
    .get();
  return q.docs.some((d) => {
    const x = d.data();
    return x.relatedEventId === eventId && x.type === "event_invitation";
  });
}

async function main() {
  console.log("\n🔍 fixInvitesForUser —", TARGET_EMAIL, "\n");

  const targetUid = await resolveTargetUid();
  if (!targetUid) {
    console.error("No users/* document with email", TARGET_EMAIL);
    process.exit(1);
  }
  console.log("Target UID:", targetUid);

  const eventsSnap = await db.collection("events").get();
  let eventsAdjusted = 0;

  for (const doc of eventsSnap.docs) {
    const data = doc.data();
    const participants = data.participants || [];
    const pendingRaw = data.pendingInviteUserIds;
    const pending = Array.isArray(pendingRaw) ? pendingRaw : [];

    const inP = participants.includes(targetUid);
    const inPending = pending.includes(targetUid);

    if (inP && !inPending) {
      console.log(
        `  ↻ ${doc.id}: move ${TARGET_EMAIL} from participants → pendingInviteUserIds`
      );
      await db
        .collection("events")
        .doc(doc.id)
        .update({
          participants: admin.firestore.FieldValue.arrayRemove(targetUid),
          pendingInviteUserIds: admin.firestore.FieldValue.arrayUnion(targetUid),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      eventsAdjusted += 1;
    } else if (inP && inPending) {
      console.log(`  ↻ ${doc.id}: remove from participants (already pending)`);
      await db
        .collection("events")
        .doc(doc.id)
        .update({
          participants: admin.firestore.FieldValue.arrayRemove(targetUid),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      eventsAdjusted += 1;
    }
  }

  const eventsSnap2 = await db.collection("events").get();
  let addedNotifications = 0;

  for (const doc of eventsSnap2.docs) {
    const data = doc.data();
    const pending = Array.isArray(data.pendingInviteUserIds)
      ? data.pendingInviteUserIds
      : [];
    if (!pending.includes(targetUid)) continue;

    if (await hasInviteNotification(targetUid, doc.id)) continue;

    const hostId = data.createdByUserId;
    const hostDoc = hostId
      ? await db.collection("users").doc(hostId).get()
      : null;
    const hostName = displayName(hostDoc?.data());
    const message = formatInviteMessage(
      hostName,
      data.name || "Event",
      data.startsAt
    );

    await db.collection("notifications").add({
      userId: targetUid,
      type: "event_invitation",
      title: "Event Invitation",
      message,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      relatedEventId: doc.id,
      relatedUserId: hostId || null,
    });
    console.log(`  + notification for event ${doc.id}`);
    addedNotifications += 1;
  }

  console.log("\n✅ Done.");
  console.log(`   Event documents adjusted: ${eventsAdjusted}`);
  console.log(`   Notifications added: ${addedNotifications}\n`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
