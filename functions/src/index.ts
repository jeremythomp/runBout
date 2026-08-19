import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import {
  isNotificationTypeEnabled,
  normalizeNotificationPreferences,
} from "./notificationPreferences";

initializeApp();

const BATCH_LIMIT = 400; // Firestore supports 500, leave headroom.

interface EventDoc {
  name?: string;
  type?: string;
  createdByUserId?: string;
  visibility?: "Public" | "Private" | string;
  location?: { name?: string };
}

interface UserDoc {
  selectedSports?: string[];
  isFacility?: boolean;
  firstName?: string;
  facilityName?: string;
  displayName?: string;
  notificationPreferences?: unknown;
}

/** Normalize `users` document `friends` field to a list of non-empty string UIDs. */
function getFriendIds(data: Record<string, unknown> | undefined): string[] {
  const raw = data?.friends;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (id): id is string => typeof id === "string" && id.length > 0
  );
}

const describeOrganiser = (user: UserDoc | undefined): string => {
  if (!user) return "Someone you follow";
  if (user.isFacility && user.facilityName) return user.facilityName;
  if (user.firstName) return user.firstName;
  if (user.displayName) return user.displayName;
  return "Someone you follow";
};

/**
 * Fan-out notifications to every follower whose `selectedSports` includes
 * the new event's `type`. Triggered whenever an event document is created.
 */
export const onEventCreated = onDocumentCreated(
  "events/{eventId}",
  async (eventCtx) => {
    const snap = eventCtx.data;
    if (!snap) return;

    const event = snap.data() as EventDoc;
    const eventId = eventCtx.params.eventId;
    const organiserId = event.createdByUserId;

    if (!organiserId) {
      logger.warn("Event created without createdByUserId", { eventId });
      return;
    }

    // Only notify for public events. Private events are invite-only.
    const visibility = String(event.visibility ?? "").toLowerCase();
    if (visibility !== "public") {
      logger.info("Skipping fan-out for non-public event", {
        eventId,
        visibility,
      });
      return;
    }

    const db = getFirestore();

    // Find everyone following the organiser.
    const followsSnap = await db
      .collection("follows")
      .where("followedUserId", "==", organiserId)
      .get();

    if (followsSnap.empty) {
      logger.info("No followers to notify", { eventId, organiserId });
      return;
    }

    const followerIds: string[] = [];
    followsSnap.forEach((doc) => {
      const followerId = doc.get("followerId") as string | undefined;
      if (followerId && followerId !== organiserId) {
        followerIds.push(followerId);
      }
    });

    if (followerIds.length === 0) return;

    // Load the organiser's profile so we can write a nice message.
    const organiserDoc = await db.collection("users").doc(organiserId).get();
    const organiser = (organiserDoc.data() as UserDoc | undefined) || undefined;
    const organiserName = describeOrganiser(organiser);

    // Batch-read followers with the Admin SDK's `getAll` (up to ~1000 per call).
    const eligibleFollowers: string[] = [];
    const eventType = (event.type || "").toString();
    const CHUNK = 100;
    for (let i = 0; i < followerIds.length; i += CHUNK) {
      const chunk = followerIds.slice(i, i + CHUNK);
      const refs = chunk.map((uid) => db.collection("users").doc(uid));
      const userDocs = await db.getAll(...refs);
      userDocs.forEach((userDoc) => {
        if (!userDoc.exists) return;
        const data = (userDoc.data() as UserDoc) || {};
        const sports = Array.isArray(data.selectedSports)
          ? data.selectedSports
          : [];
        const prefs = normalizeNotificationPreferences(data.notificationPreferences);
        if (!isNotificationTypeEnabled(prefs, "organiser_new_event")) {
          return;
        }
        // Notify when the event's sport matches an interest. If the follower has
        // no declared interests, fall through and notify (they opted in by
        // following the organiser).
        if (!eventType || sports.length === 0 || sports.includes(eventType)) {
          eligibleFollowers.push(userDoc.id);
        }
      });
    }

    if (eligibleFollowers.length === 0) {
      logger.info("No followers matched interests", {
        eventId,
        eventType,
        organiserId,
      });
      return;
    }

    const title = `${organiserName} just posted an event`;
    const locationPart = event.location?.name ? ` at ${event.location.name}` : "";
    const message = event.name
      ? `"${event.name}"${locationPart}`
      : `New ${eventType || "event"}${locationPart}`;

    // Write notifications in batches.
    const notificationsRef = db.collection("notifications");
    let writeCount = 0;
    let batch = db.batch();
    for (const followerId of eligibleFollowers) {
      const ref = notificationsRef.doc();
      batch.set(ref, {
        userId: followerId,
        type: "organiser_new_event",
        title,
        message,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
        relatedEventId: eventId,
        relatedUserId: organiserId,
      });
      writeCount += 1;
      if (writeCount % BATCH_LIMIT === 0) {
        await batch.commit();
        batch = db.batch();
      }
    }
    if (writeCount % BATCH_LIMIT !== 0) {
      await batch.commit();
    }

    logger.info("Fan-out complete", {
      eventId,
      organiserId,
      followers: eligibleFollowers.length,
    });
  }
);

/** Returns true when two time windows overlap: [aStart, aEnd) ∩ [bStart, bEnd) ≠ ∅ */
function slotsOverlap(
  aStart: FirebaseFirestore.Timestamp | null,
  aEnd: FirebaseFirestore.Timestamp | null,
  bStart: FirebaseFirestore.Timestamp | null,
  bEnd: FirebaseFirestore.Timestamp | null,
): boolean {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart.toMillis() < bEnd.toMillis() && aEnd.toMillis() > bStart.toMillis();
}

/**
 * Authoritative conflict guard: when a booking request is created with
 * status "pending", check whether its requested time slot overlaps any
 * existing event or pending/approved booking at the same facility.
 * If a conflict is found, the request is immediately rejected so the
 * facility operator never has to act on an un-fulfillable request.
 */
export const onRequestCreate = onDocumentCreated(
  "requests/{requestId}",
  async (ctx) => {
    const snap = ctx.data;
    if (!snap) return;

    const data = snap.data();
    const requestId = ctx.params.requestId;

    if (data.type !== "booking" || data.status !== "pending") return;

    const facilityId = data.facilityId as string | undefined;
    if (!facilityId) {
      logger.warn("Booking request missing facilityId", { requestId });
      return;
    }

    const newStart = data.requestedStartTime as FirebaseFirestore.Timestamp | null;
    const newEnd = data.requestedEndTime as FirebaseFirestore.Timestamp | null;

    if (!newStart || !newEnd) {
      logger.warn("Booking request missing time fields", { requestId });
      return;
    }

    const db = getFirestore();

    const [eventsSnap, requestsSnap] = await Promise.all([
      db.collection("events").where("facilityId", "==", facilityId).get(),
      db
        .collection("requests")
        .where("facilityId", "==", facilityId)
        .where("type", "==", "booking")
        .get(),
    ]);

    let conflictFound = false;

    eventsSnap.forEach((d) => {
      if (conflictFound) return;
      const e = d.data();
      if (slotsOverlap(newStart, newEnd, e.startsAt ?? null, e.endsAt ?? null)) {
        conflictFound = true;
      }
    });

    if (!conflictFound) {
      requestsSnap.forEach((d) => {
        if (conflictFound) return;
        if (d.id === requestId) return;
        const r = d.data();
        if (r.status !== "pending" && r.status !== "approved") return;
        if (
          slotsOverlap(
            newStart,
            newEnd,
            r.requestedStartTime ?? null,
            r.requestedEndTime ?? null,
          )
        ) {
          conflictFound = true;
        }
      });
    }

    if (!conflictFound) return;

    const requestRef = db.collection("requests").doc(requestId);
    await requestRef.update({
      status: "rejected",
      rejectionReason: "Time slot conflict",
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Notify the requesting user
    const userId = data.userId as string | undefined;
    if (userId) {
      const eventName = (data.eventDetails?.name as string | undefined) ?? "your event";
      await db.collection("notifications").add({
        userId,
        type: "booking_rejected",
        title: "Booking Request Declined",
        message: `Your booking request for "${eventName}" could not be confirmed — the time slot conflicts with an existing booking.`,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
        relatedUserId: facilityId,
      });
    }

    logger.info("Conflicting booking request auto-rejected", {
      requestId,
      facilityId,
    });
  }
);

/**
 * When user U adds or removes a friend F in `users/U.friends`, mirror the edge on
 * `users/F.friends` so friendship is bidirectional. Clients may only write their
 * own user document; this runs with the Admin SDK.
 *
 * In-app "new friend" notifications stay in {@link FriendsService.addFriend} (client).
 */
export const onUserFriendsMirror = onDocumentUpdated(
  "users/{userId}",
  async (event) => {
    const userId = event.params.userId;
    const change = event.data;
    if (!change) {
      return;
    }
    const before = change.before.data() as Record<string, unknown> | undefined;
    const after = change.after.data() as Record<string, unknown> | undefined;

    const beforeFriends = getFriendIds(before);
    const afterFriends = getFriendIds(after);

    const beforeSet = new Set(beforeFriends);
    const afterSet = new Set(afterFriends);

    const added = afterFriends.filter(
      (id) => !beforeSet.has(id) && id !== userId
    );
    const removed = beforeFriends.filter(
      (id) => !afterSet.has(id) && id !== userId
    );

    if (added.length === 0 && removed.length === 0) {
      return;
    }

    const db = getFirestore();
    const usersCol = db.collection("users");

    type MirrorOp = {
      ref: FirebaseFirestore.DocumentReference;
      data: Record<string, unknown>;
    };
    const ops: MirrorOp[] = [];

    for (const peerId of added) {
      ops.push({
        ref: usersCol.doc(peerId),
        data: { friends: FieldValue.arrayUnion(userId) },
      });
    }
    for (const peerId of removed) {
      ops.push({
        ref: usersCol.doc(peerId),
        data: { friends: FieldValue.arrayRemove(userId) },
      });
    }

    let batch = db.batch();
    let opsInBatch = 0;
    for (const op of ops) {
      batch.update(op.ref, op.data);
      opsInBatch += 1;
      if (opsInBatch >= BATCH_LIMIT) {
        await batch.commit();
        batch = db.batch();
        opsInBatch = 0;
      }
    }
    if (opsInBatch > 0) {
      await batch.commit();
    }

    logger.info("Friends mirror applied", {
      userId,
      addedPeers: added.length,
      removedPeers: removed.length,
    });
  }
);

interface UserAccountStatusDoc {
  suspended?: boolean;
  deactivated?: boolean;
}

/**
 * When an admin suspends or deactivates a user, sync Firebase Auth `disabled`
 * so sign-in is blocked (auth/user-disabled). Re-enable when both flags are clear.
 */
export const onUserAccountStatusChanged = onDocumentUpdated(
  "users/{userId}",
  async (event) => {
    const before = event.data?.before.data() as UserAccountStatusDoc | undefined;
    const after = event.data?.after.data() as UserAccountStatusDoc | undefined;
    if (!after) return;

    const beforeSuspended = !!before?.suspended;
    const afterSuspended = !!after.suspended;
    const beforeDeactivated = !!before?.deactivated;
    const afterDeactivated = !!after.deactivated;

    if (
      beforeSuspended === afterSuspended &&
      beforeDeactivated === afterDeactivated
    ) {
      return;
    }

    const userId = event.params.userId;
    const disabled = afterDeactivated || afterSuspended;

    try {
      await getAuth().updateUser(userId, { disabled });
      logger.info("Synced Auth disabled with account status", {
        userId,
        disabled,
      });
    } catch (error) {
      logger.error("Failed to sync Auth disabled with account status", {
        userId,
        disabled,
        error,
      });
    }
  }
);

interface UserPlatformAdminDoc {
  isPlatformAdmin?: boolean;
}

/**
 * Keep Auth custom claims in sync with Firestore `isPlatformAdmin` so Storage
 * rules can authorize admin uploads without cross-service Firestore lookups.
 */
export const onUserPlatformAdminChanged = onDocumentUpdated(
  "users/{userId}",
  async (event) => {
    const before = event.data?.before.data() as UserPlatformAdminDoc | undefined;
    const after = event.data?.after.data() as UserPlatformAdminDoc | undefined;
    if (!after) return;

    const beforeAdmin = !!before?.isPlatformAdmin;
    const afterAdmin = !!after.isPlatformAdmin;
    if (beforeAdmin === afterAdmin) return;

    const userId = event.params.userId;

    try {
      const authUser = await getAuth().getUser(userId);
      const existingClaims = authUser.customClaims ?? {};
      await getAuth().setCustomUserClaims(userId, {
        ...existingClaims,
        isPlatformAdmin: afterAdmin,
      });
      logger.info("Synced Auth custom claim with platform admin status", {
        userId,
        isPlatformAdmin: afterAdmin,
      });
    } catch (error) {
      logger.error("Failed to sync Auth custom claim with platform admin status", {
        userId,
        isPlatformAdmin: afterAdmin,
        error,
      });
    }
  }
);
