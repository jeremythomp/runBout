import { initializeApp } from "firebase-admin/app";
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
