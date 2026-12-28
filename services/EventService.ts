import { CreateEventFormData, EditEventPayload } from "@/schemas/event";
import { getAuth } from "@react-native-firebase/auth";
import { addDoc, arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, getFirestore, query, runTransaction, serverTimestamp, Timestamp, updateDoc, where } from "@react-native-firebase/firestore";
import { createNotification } from "./NotificationsService";

const db = getFirestore();

/**
 * Helper function to safely convert timestamp to Date
 * Handles ISO strings, Firestore Timestamps, and other formats
 */
const safeToDate = (timestamp: any): Date => {
  if (!timestamp) {
    return new Date();
  }
  
  // If it's already a Date object, return it
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  // If it's a string (ISO format like "2025-09-18T22:16:00.000Z"), parse it
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  
  // If it has a toDate method (Firestore Timestamp), call it
  if (timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate();
  }
  
  // If it's a timestamp object with seconds and nanoseconds
  if (timestamp && typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000);
  }
  
  // If it's a number (Unix timestamp), convert it
  if (typeof timestamp === 'number') {
    return new Date(timestamp);
  }
  
  // Fallback to current date
  return new Date();
};

export interface EventLocation {
  coordinates: [number, number]; // [latitude, longitude]
  name: string;
  address?: string;
}

export interface Event {
  id: string;
  name: string;
  type: string;
  location: EventLocation;
  startsAt: Date;
  endsAt: Date;
  description?: string;
  maxParticipants: number;
  visibility: "Public" | "Private";
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  currentParticipants?: number;
  participants?: string[];
  /** Users invited but not yet accepted (not counted in participants until they accept). */
  pendingInviteUserIds?: string[];
  likedBy?: string[]; // Array of user IDs who liked this event
  facilityId?: string; // Optional facility ID if event is hosted at a registered facility
}

export function mapEventFromFirestoreData(docId: string, data: any): Event {
  const participants: string[] = data.participants || [];
  const rawPending = data.pendingInviteUserIds;
  const pendingInviteUserIds: string[] | undefined =
    rawPending === undefined
      ? undefined
      : Array.isArray(rawPending)
        ? rawPending
        : [];
  return {
    id: docId,
    name: data.name,
    type: data.type,
    location: data.location,
    startsAt: safeToDate(data.startsAt),
    endsAt: safeToDate(data.endsAt),
    description: data.description,
    maxParticipants: data.maxParticipants,
    visibility: data.visibility,
    createdByUserId: data.createdByUserId,
    createdAt: safeToDate(data.createdAt),
    updatedAt: safeToDate(data.updatedAt),
    currentParticipants: participants.length,
    participants,
    pendingInviteUserIds,
    likedBy: data.likedBy || [],
    facilityId: data.facilityId,
  };
}

export const EVENT_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

const datesEffectivelyEqual = (a: Date, b: Date): boolean =>
  Math.abs(a.getTime() - b.getTime()) < 1000;

const locationsEffectivelyEqual = (
  a: EventLocation,
  b: EventLocation
): boolean =>
  a.name === b.name &&
  (a.address ?? "") === (b.address ?? "") &&
  a.coordinates[0] === b.coordinates[0] &&
  a.coordinates[1] === b.coordinates[1];

function collectEditChangeLabels(
  before: Event,
  after: {
    name: string;
    description?: string;
    startsAt: Date;
    endsAt: Date;
    location: EventLocation;
    maxParticipants: number;
    visibility: "Public" | "Private";
  },
  locationComparable: boolean
): string[] {
  const labels: string[] = [];
  const push = (s: string) => {
    if (!labels.includes(s)) labels.push(s);
  };
  if (before.name !== after.name) push("Name");
  if (
    !datesEffectivelyEqual(before.startsAt, after.startsAt) ||
    !datesEffectivelyEqual(before.endsAt, after.endsAt)
  ) {
    push("Time");
  }
  if (
    locationComparable &&
    !locationsEffectivelyEqual(before.location, after.location)
  ) {
    push("Location");
  }
  const descBefore = before.description ?? "";
  const descAfter = after.description ?? "";
  if (descBefore !== descAfter) push("Description");
  if (before.maxParticipants !== after.maxParticipants) {
    push("Max participants");
  }
  if (before.visibility !== after.visibility) push("Visibility");
  return labels;
}

/**
 * Host-only: update editable fields. Locked within 24h of start.
 * Notifies current participants (excluding host) when something changed.
 */
export const updateEvent = async (
  eventId: string,
  updates: EditEventPayload
): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);
  const snap = await getDoc(eventRef);
  if (!snap.exists()) {
    throw new Error("Event not found");
  }
  const raw = snap.data()!;
  const existing = mapEventFromFirestoreData(eventId, raw);

  if (existing.createdByUserId !== user.uid) {
    throw new Error("Only the organiser can edit this event");
  }

  const mergedStartsAt = new Date(updates.startsAt);
  const mergedEndsAt = new Date(updates.endsAt);

  if (mergedStartsAt.getTime() - Date.now() <= EVENT_EDIT_WINDOW_MS) {
    throw new Error(
      "Event cannot be edited within 24 hours of the start time"
    );
  }

  const hasFacility = Boolean(existing.facilityId);
  const nextLocation = hasFacility ? existing.location : updates.location;

  const nextState = {
    name: updates.name,
    description: updates.description ?? "",
    startsAt: mergedStartsAt,
    endsAt: mergedEndsAt,
    location: nextLocation,
    maxParticipants: updates.maxParticipants,
    visibility: updates.visibility,
  };

  const changeLabels = collectEditChangeLabels(
    existing,
    nextState,
    !hasFacility
  );

  const payload: Record<string, unknown> = {
    name: nextState.name,
    startsAt: Timestamp.fromDate(mergedStartsAt),
    endsAt: Timestamp.fromDate(mergedEndsAt),
    description: nextState.description,
    maxParticipants: nextState.maxParticipants,
    visibility: nextState.visibility,
    updatedAt: serverTimestamp(),
  };
  if (!hasFacility) {
    payload.location = nextState.location;
  }

  await updateDoc(eventRef, payload);

  if (changeLabels.length === 0) {
    return;
  }

  const participantIds = existing.participants ?? [];
  const recipients = participantIds.filter(
    (id) => id !== existing.createdByUserId
  );
  const summary = changeLabels.join(", ");
  const title = `"${nextState.name}" has been updated`;
  const message = `The following was changed: ${summary}`;

  await Promise.all(
    recipients.map(async (participantId) => {
      try {
        await createNotification(
          participantId,
          "event_update",
          title,
          message,
          eventId,
          existing.createdByUserId
        );
      } catch (e) {
        console.error("updateEvent: notification error for", participantId, e);
      }
    })
  );
};

/**
 * Get all public events from Firestore
 */
export const getPublicEvents = async (): Promise<Event[]> => {
  try {
    // Check if user is authenticated (Firestore rules require auth)
    const auth = getAuth();
    if (!auth.currentUser) {
      return []; // Return empty array when not authenticated
    }

    const eventsRef = collection(db, "events");
    const publicEventsQuery = query(eventsRef, where("visibility", "==", "Public"));
    
    const querySnapshot = await getDocs(publicEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      events.push(mapEventFromFirestoreData(doc.id, doc.data()));
    });
    
    return events;
  } catch (error) {
    console.error("Error getting public events:", error);
    throw error;
  }
};

/**
 * Get events created by the current user
 */
export const getUserEvents = async (): Promise<Event[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return []; // Return empty array when not authenticated (e.g., during sign out)
    }

    const eventsRef = collection(db, "events");
    const userEventsQuery = query(eventsRef, where("createdByUserId", "==", user.uid));
    
    const querySnapshot = await getDocs(userEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      events.push(mapEventFromFirestoreData(doc.id, doc.data()));
    });
    
    return events;
  } catch (error) {
    console.error("Error getting user events:", error);
    throw error;
  }
};

/**
 * Get events that the user has joined
 */
export const getUserJoinedEvents = async (): Promise<Event[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return []; // Return empty array when not authenticated (e.g., during sign out)
    }

    const eventsRef = collection(db, "events");
    const joinedEventsQuery = query(eventsRef, where("participants", "array-contains", user.uid));
    
    const querySnapshot = await getDocs(joinedEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      events.push(mapEventFromFirestoreData(doc.id, doc.data()));
    });
    
    return events;
  } catch (error) {
    console.error("Error getting user joined events:", error);
    throw error;
  }
};

/**
 * Get all events (created by user + joined by user) - for "Your Events" tab
 */
export const getAllUserEvents = async (): Promise<Event[]> => {
  try {
    const [createdEvents, joinedEvents] = await Promise.all([
      getUserEvents(),
      getUserJoinedEvents()
    ]);
    
    // Combine and deduplicate events
    const eventMap = new Map<string, Event>();
    
    [...createdEvents, ...joinedEvents].forEach(event => {
      eventMap.set(event.id, event);
    });
    
    return Array.from(eventMap.values());
  } catch (error) {
    console.error("Error getting all user events:", error);
    throw error;
  }
};

/**
 * Get community events based on user's sports interests
 */
export const getCommunityEventsBySports = async (userSports: string[]): Promise<Event[]> => {
  try {
    if (!userSports || userSports.length === 0) {
      return [];
    }

    const eventsRef = collection(db, "events");
    const publicEventsQuery = query(eventsRef, where("visibility", "==", "Public"));
    
    const querySnapshot = await getDocs(publicEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Only include events that match user's sports interests
      if (userSports.includes(data.type)) {
        events.push(mapEventFromFirestoreData(doc.id, data));
      }
    });
    
    return events;
  } catch (error) {
    console.error("Error getting community events by sports:", error);
    throw error;
  }
};

/**
 * Get events to join - events that match user's sports interests, are not created by the user, and are upcoming
 */
export const getEventsToJoin = async (userSports: string[], excludeUserId: string): Promise<Event[]> => {
  try {
    if (!userSports || userSports.length === 0) {
      return [];
    }

    const eventsRef = collection(db, "events");
    const publicEventsQuery = query(eventsRef, where("visibility", "==", "Public"));
    
    const querySnapshot = await getDocs(publicEventsQuery);
    const now = new Date();
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Filter events that:
      // 1. Match user's sports interests
      // 2. Are not created by the user
      // 3. Are upcoming (startsAt >= now)
      const eventDate = safeToDate(data.startsAt);
      
      if (
        userSports.includes(data.type) &&
        data.createdByUserId !== excludeUserId &&
        eventDate >= now
      ) {
        events.push(mapEventFromFirestoreData(doc.id, data));
      }
    });
    
    // Sort by date (closest first)
    events.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    
    return events;
  } catch (error) {
    console.error("Error getting events to join:", error);
    throw error;
  }
};

/**
 * Get events hosted at a specific facility by facilityId
 */
export const getEventsByFacilityId = async (facilityId: string): Promise<Event[]> => {
  try {
    const eventsRef = collection(db, "events");
    const facilityEventsQuery = query(eventsRef, where("facilityId", "==", facilityId));
    
    const querySnapshot = await getDocs(facilityEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      events.push(mapEventFromFirestoreData(doc.id, doc.data()));
    });
    
    return events;
  } catch (error) {
    console.error("Error getting events by facility ID:", error);
    throw error;
  }
};

/**
 * Get all events for a facility (events created by facility + events hosted at facility)
 * @param facilityUserId - The user ID of the facility account
 * @param facilityId - The facility's document ID (same as facilityUserId for facility accounts)
 */
export const getFacilityEvents = async (facilityUserId: string, facilityId: string): Promise<Event[]> => {
  try {
    // Get events created by the facility user
    const eventsRef = collection(db, "events");
    const createdByFacilityQuery = query(eventsRef, where("createdByUserId", "==", facilityUserId));
    
    // Get events hosted at the facility
    const hostedAtFacilityQuery = query(eventsRef, where("facilityId", "==", facilityId));
    
    // Execute both queries in parallel
    const [createdSnapshot, hostedSnapshot] = await Promise.all([
      getDocs(createdByFacilityQuery),
      getDocs(hostedAtFacilityQuery)
    ]);
    
    // Use a Map to deduplicate events (an event created by facility at their facility would appear in both)
    const eventMap = new Map<string, Event>();
    
    // Process events created by facility
    createdSnapshot.forEach((doc) => {
      eventMap.set(doc.id, mapEventFromFirestoreData(doc.id, doc.data()));
    });
    
    // Process events hosted at facility (will not duplicate if already in map)
    hostedSnapshot.forEach((doc) => {
      if (!eventMap.has(doc.id)) {
        eventMap.set(doc.id, mapEventFromFirestoreData(doc.id, doc.data()));
      }
    });
    
    return Array.from(eventMap.values());
  } catch (error) {
    console.error("Error getting facility events:", error);
    throw error;
  }
};

/**
 * Get a single event by ID from Firestore
 */
export const getEventById = async (eventId: string): Promise<Event | null> => {
  try {
    const eventRef = doc(db, "events", eventId);
    const eventSnap = await getDoc(eventRef);
    
    if (!eventSnap.exists()) {
      return null;
    }
    
    const data = eventSnap.data();
    if (!data) {
      return null;
    }

    return mapEventFromFirestoreData(eventSnap.id, data);
  } catch (error) {
    console.error("Error getting event by ID:", error);
    throw error;
  }
};

/**
 * Like or unlike an event
 * Uses Firestore transactions to atomically update both event and user documents
 */
export const toggleEventLike = async (eventId: string): Promise<boolean> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const eventRef = doc(db, "events", eventId);
    const userRef = doc(db, "users", user.uid);

    // Use a transaction to ensure both updates succeed or fail together
    const isLiked = await runTransaction(db, async (transaction) => {
      const eventDoc = await transaction.get(eventRef);
      const userDoc = await transaction.get(userRef);

      if (!eventDoc.exists()) {
        throw new Error("Event not found");
      }

      if (!userDoc.exists()) {
        throw new Error("User not found");
      }

      const eventData = eventDoc.data();
      const likedBy = eventData?.likedBy || [];
      const participants = eventData?.participants || [];
      const isCurrentlyLiked = likedBy.includes(user.uid);

      if (isCurrentlyLiked) {
        // Unlike: Remove user ID from event's likedBy array and event ID from user's likedEvents array
        transaction.update(eventRef, {
          likedBy: arrayRemove(user.uid),
          updatedAt: serverTimestamp(),
        });
        
        transaction.update(userRef, {
          likedEvents: arrayRemove(eventId),
          updatedAt: serverTimestamp(),
        });
      } else {
        if (!participants.includes(user.uid)) {
          throw new Error("Only attendees can like this event");
        }
        if (safeToDate(eventData?.endsAt).getTime() >= Date.now()) {
          throw new Error("Only attendees can like past events");
        }

        // Like: Add user ID to event's likedBy array and event ID to user's likedEvents array
        transaction.update(eventRef, {
          likedBy: arrayUnion(user.uid),
          updatedAt: serverTimestamp(),
        });
        
        transaction.update(userRef, {
          likedEvents: arrayUnion(eventId),
          updatedAt: serverTimestamp(),
        });
      }

      return !isCurrentlyLiked; // Return new state
    });

    return isLiked;
  } catch (error) {
    console.error("Error toggling event like:", error);
    throw error;
  }
};

/**
 * Resolve display name for notifications (join/leave).
 */
const getUserDisplayNameForNotification = async (userId: string): Promise<string> => {
  try {
    const userDoc = await getDoc(doc(db, "users", userId));
    if (!userDoc.exists()) return "Someone";
    const d = userDoc.data();
    const full = `${d?.firstName || ""} ${d?.lastName || ""}`.trim();
    return full || d?.displayName || d?.email || "Someone";
  } catch {
    return "Someone";
  }
};

/**
 * Join a public event (instant add to participants) if space remains and event is upcoming.
 * If the user has a pending invite, accepts the invite (same as acceptEventInvite) even for private events.
 * Uses a transaction for capacity safety. Notifies the event creator.
 */
export const joinEvent = async (eventId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);
  let joinedViaPendingInvite = false;

  await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error("Event not found");
    }
    const data = eventSnap.data()!;
    if (data.createdByUserId === user.uid) {
      throw new Error("You are the host of this event");
    }
    const startsAt = safeToDate(data.startsAt);
    if (startsAt < new Date()) {
      throw new Error("This event has already started or ended");
    }

    const participants: string[] = data.participants || [];
    const pending: string[] = data.pendingInviteUserIds || [];

    if (participants.includes(user.uid)) {
      throw new Error("You are already in this event");
    }

    const max = typeof data.maxParticipants === "number" ? data.maxParticipants : 0;
    if (max > 0 && participants.length >= max) {
      throw new Error("This event is full");
    }

    if (pending.includes(user.uid)) {
      joinedViaPendingInvite = true;
      transaction.update(eventRef, {
        participants: arrayUnion(user.uid),
        pendingInviteUserIds: arrayRemove(user.uid),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    if (String(data.visibility ?? "").toLowerCase() !== "public") {
      throw new Error("Only public events can be joined this way");
    }

    transaction.update(eventRef, {
      participants: arrayUnion(user.uid),
      updatedAt: serverTimestamp(),
    });
  });

  const joinerName = await getUserDisplayNameForNotification(user.uid);
  try {
    const eventSnap = await getDoc(eventRef);
    const name = eventSnap.exists() ? eventSnap.data()?.name || "an event" : "an event";
    const creatorId = eventSnap.exists() ? eventSnap.data()?.createdByUserId : undefined;
    if (creatorId && creatorId !== user.uid) {
      if (joinedViaPendingInvite) {
        await createNotification(
          creatorId,
          "event_invite_accepted",
          "Invite accepted",
          `${joinerName} accepted your invite to "${name}".`,
          eventId,
          user.uid
        );
      } else {
        await createNotification(
          creatorId,
          "event_joined",
          "Someone joined your event",
          `${joinerName} joined "${name}".`,
          eventId,
          user.uid
        );
      }
    }
  } catch (e) {
    console.error("joinEvent: notification error", e);
  }
};

/**
 * Accept a pending event invitation: add the user to participants and remove from pending invites.
 * Notifies the event host.
 */
export const acceptEventInvite = async (eventId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);
  let didAccept = false;

  await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error("Event not found");
    }
    const data = eventSnap.data()!;
    const pending: string[] = data.pendingInviteUserIds || [];
    const participants: string[] = data.participants || [];

    if (participants.includes(user.uid)) {
      return;
    }
    if (!pending.includes(user.uid)) {
      throw new Error("You don’t have a pending invite for this event");
    }

    const startsAt = safeToDate(data.startsAt);
    if (startsAt < new Date()) {
      throw new Error("This event has already started or ended");
    }

    const max = typeof data.maxParticipants === "number" ? data.maxParticipants : 0;
    if (max > 0 && participants.length >= max) {
      throw new Error("This event is full");
    }

    didAccept = true;
    transaction.update(eventRef, {
      participants: arrayUnion(user.uid),
      pendingInviteUserIds: arrayRemove(user.uid),
      updatedAt: serverTimestamp(),
    });
  });

  if (!didAccept) {
    return;
  }

  const inviteeName = await getUserDisplayNameForNotification(user.uid);
  try {
    const eventSnap = await getDoc(eventRef);
    const name = eventSnap.exists() ? eventSnap.data()?.name || "an event" : "an event";
    const creatorId = eventSnap.exists() ? eventSnap.data()?.createdByUserId : undefined;
    if (creatorId && creatorId !== user.uid) {
      await createNotification(
        creatorId,
        "event_invite_accepted",
        "Invite accepted",
        `${inviteeName} accepted your invite to "${name}".`,
        eventId,
        user.uid
      );
    }
  } catch (e) {
    console.error("acceptEventInvite: notification error", e);
  }
};

/**
 * Decline a pending invitation: remove the user from pendingInviteUserIds only.
 * Notifies the event host. Idempotent if there is no pending invite.
 */
export const declineEventInvite = async (eventId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);
  let removedPending = false;
  /** Only notify host when decline happens before the event start (parity with accept). */
  let shouldNotifyHostDecline = false;

  await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error("Event not found");
    }
    const data = eventSnap.data()!;
    const pending: string[] = data.pendingInviteUserIds || [];
    if (!pending.includes(user.uid)) {
      return;
    }

    const startsAt = safeToDate(data.startsAt);
    shouldNotifyHostDecline = startsAt >= new Date();

    removedPending = true;
    transaction.update(eventRef, {
      pendingInviteUserIds: arrayRemove(user.uid),
      updatedAt: serverTimestamp(),
    });
  });

  if (!removedPending) {
    return;
  }

  if (!shouldNotifyHostDecline) {
    return;
  }

  const inviteeName = await getUserDisplayNameForNotification(user.uid);
  try {
    const eventSnap = await getDoc(eventRef);
    const name = eventSnap.exists() ? eventSnap.data()?.name || "an event" : "an event";
    const creatorId = eventSnap.exists() ? eventSnap.data()?.createdByUserId : undefined;
    if (creatorId && creatorId !== user.uid) {
      await createNotification(
        creatorId,
        "event_invite_declined",
        "Invite declined",
        `${inviteeName} declined your invite to "${name}".`,
        eventId,
        user.uid
      );
    }
  } catch (e) {
    console.error("declineEventInvite: notification error", e);
  }
};

/**
 * Invite friends to an existing event. Only the owner may invite to a private event.
 * For public events, the owner or any current participant may invite.
 * Adds to pendingInviteUserIds and sends event_invitation notifications.
 */
export const inviteFriendsToEvent = async (
  eventId: string,
  friendIds: string[]
): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }
  if (!friendIds.length) {
    return;
  }

  const eventRef = doc(db, "events", eventId);
  const eventSnap = await getDoc(eventRef);
  if (!eventSnap.exists()) {
    throw new Error("Event not found");
  }

  const data = eventSnap.data()!;
  const visibility = String(data.visibility ?? "");
  const isPublic = visibility.toLowerCase() === "public";
  const isOwner = data.createdByUserId === user.uid;
  const participants: string[] = data.participants || [];
  const isParticipant = participants.includes(user.uid);

  if (!isOwner && !(isPublic && isParticipant)) {
    throw new Error(
      "You don’t have permission to invite people to this event"
    );
  }

  const startsAt = safeToDate(data.startsAt);
  if (startsAt < new Date()) {
    throw new Error("This event has already started or ended");
  }

  const existing: string[] = [
    data.createdByUserId,
    ...participants,
    ...(data.pendingInviteUserIds || []),
  ];
  const toInvite = friendIds.filter((id) => !existing.includes(id));
  if (!toInvite.length) {
    return;
  }

  await updateDoc(eventRef, {
    pendingInviteUserIds: arrayUnion(...toInvite),
    updatedAt: serverTimestamp(),
  });

  const inviterName = await getUserDisplayNameForNotification(user.uid);
  const eventName: string = data.name || "an event";
  const dateStr = startsAt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const timeStr = startsAt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  await Promise.all(
    toInvite.map(async (friendId) => {
      try {
        await createNotification(
          friendId,
          "event_invitation",
          "Event Invitation",
          `${inviterName} invited you to "${eventName}" on ${dateStr} at ${timeStr}`,
          eventId,
          user.uid
        );
      } catch (e) {
        console.error("inviteFriendsToEvent: notification error for", friendId, e);
      }
    })
  );
};

/**
 * Leave an event (remove self from participants). Notifies the event creator.
 */
export const leaveEvent = async (eventId: string): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);

  await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error("Event not found");
    }
    const data = eventSnap.data()!;
    const startsAt = safeToDate(data.startsAt);
    if (startsAt < new Date()) {
      throw new Error("You cannot leave an event that has already started or ended");
    }
    const participants: string[] = data.participants || [];
    if (!participants.includes(user.uid)) {
      throw new Error("You are not in this event");
    }

    transaction.update(eventRef, {
      participants: arrayRemove(user.uid),
      updatedAt: serverTimestamp(),
    });
  });

  const leaverName = await getUserDisplayNameForNotification(user.uid);
  try {
    const eventSnap = await getDoc(eventRef);
    const name = eventSnap.exists() ? eventSnap.data()?.name || "an event" : "an event";
    const creatorId = eventSnap.exists() ? eventSnap.data()?.createdByUserId : undefined;
    if (creatorId && creatorId !== user.uid) {
      await createNotification(
        creatorId,
        "event_left",
        "Someone left your event",
        `${leaverName} left "${name}".`,
        eventId,
        user.uid
      );
    }
  } catch (e) {
    console.error("leaveEvent: notification error", e);
  }
};

/**
 * Host-only: remove another user from participants. Cannot remove the organiser or oneself via this API (organiser uses Leave).
 */
export const removeEventParticipant = async (
  eventId: string,
  participantIdToRemove: string
): Promise<void> => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No authenticated user found");
  }

  const eventRef = doc(db, "events", eventId);

  await runTransaction(db, async (transaction) => {
    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists()) {
      throw new Error("Event not found");
    }
    const data = eventSnap.data()!;
    const hostId = data.createdByUserId as string;
    if (hostId !== user.uid) {
      throw new Error("Only the organiser can remove attendees");
    }
    if (participantIdToRemove === user.uid) {
      throw new Error("Use Leave event to remove yourself");
    }
    if (participantIdToRemove === hostId) {
      throw new Error("You cannot remove the organiser from the attendee list");
    }

    const startsAt = safeToDate(data.startsAt);
    if (startsAt < new Date()) {
      throw new Error("You cannot change attendees after the event has started");
    }

    const participants: string[] = data.participants || [];
    if (!participants.includes(participantIdToRemove)) {
      throw new Error("That user is not on this attendee list");
    }

    transaction.update(eventRef, {
      participants: arrayRemove(participantIdToRemove),
      updatedAt: serverTimestamp(),
    });
  });
};

/**
 * Creates an event on behalf of a specific user (used during booking approval).
 * Unlike EventService.createEvent, this accepts an explicit createdByUserId so
 * the facility operator can trigger event creation without becoming the owner.
 */
export const createEventForUser = async (
  eventData: {
    name: string;
    type: string;
    location: EventLocation;
    startsAt: Date;
    endsAt: Date;
    description?: string;
    maxParticipants: number;
    visibility: "Public" | "Private";
    participants?: string[];
    facilityId?: string | null;
  },
  createdByUserId: string
): Promise<string> => {
  const auth = getAuth();
  if (!auth.currentUser) {
    throw new Error("No authenticated user found");
  }

  const eventsRef = collection(db, "events");
  const invitedIds = eventData.participants || [];

  const eventDoc = {
    name: eventData.name,
    type: eventData.type,
    location: eventData.location,
    startsAt: Timestamp.fromDate(new Date(eventData.startsAt)),
    endsAt: Timestamp.fromDate(new Date(eventData.endsAt)),
    description: eventData.description || "",
    maxParticipants: eventData.maxParticipants,
    visibility: eventData.visibility,
    participants: [],
    pendingInviteUserIds: invitedIds,
    likedBy: [],
    facilityId: eventData.facilityId || null,
    createdByUserId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: "active",
  };

  const docRef = await addDoc(eventsRef, eventDoc);
  const eventId = docRef.id;

  // Fetch creator's name to use in participant invitation notifications
  const creatorDocRef = doc(db, "users", createdByUserId);
  const creatorDoc = await getDoc(creatorDocRef);
  const creatorData = creatorDoc.exists() ? creatorDoc.data() : null;
  const creatorName = creatorData
    ? `${creatorData.firstName || ""} ${creatorData.lastName || ""}`.trim() ||
      creatorData.email ||
      "Someone"
    : "Someone";

  const eventDate = new Date(eventData.startsAt);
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

  if (eventData.participants && eventData.participants.length > 0) {
    const notificationPromises = eventData.participants.map(
      async (participantId) => {
        try {
          await createNotification(
            participantId,
            "event_invitation",
            "Event Invitation",
            `${creatorName} invited you to "${eventData.name}" on ${dateStr} at ${timeStr}`,
            eventId,
            createdByUserId
          );
        } catch (notificationError) {
          console.error(
            `Error creating invitation notification for ${participantId}:`,
            notificationError
          );
        }
      }
    );
    await Promise.allSettled(notificationPromises);
  }

  return eventId;
};

/**
 * EventService class for managing event operations
 */
export class EventService {
  /**
   * Create a new event
   */
  async createEvent(eventData: CreateEventFormData): Promise<string> {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        throw new Error("No authenticated user found");
      }

      const eventsRef = collection(db, "events");
      const invitedIds = eventData.participants || [];

      const eventDoc = {
        name: eventData.name,
        type: eventData.type,
        location: eventData.location,
        startsAt: Timestamp.fromDate(new Date(eventData.startsAt)),
        endsAt: Timestamp.fromDate(new Date(eventData.endsAt)),
        description: eventData.description || "",
        maxParticipants: eventData.maxParticipants,
        visibility: eventData.visibility,
        participants: [],
        pendingInviteUserIds: invitedIds,
        likedBy: [], // Initialize empty likes array
        facilityId: eventData.facilityId || null, // Include facilityId if provided
        createdByUserId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(eventsRef, eventDoc);
      const eventId = docRef.id;

      // Get current user's name for the notification
      const currentUserDocRef = doc(db, "users", user.uid);
      const currentUserDoc = await getDoc(currentUserDocRef);
      const currentUserData = currentUserDoc.exists() ? currentUserDoc.data() : null;
      
      const currentUserName = currentUserData
        ? `${currentUserData.firstName || ''} ${currentUserData.lastName || ''}`.trim() || currentUserData.email || 'Someone'
        : 'Someone';

      // Format the event date and time
      const eventDate = new Date(eventData.startsAt);
      const dateStr = eventDate.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
      const timeStr = eventDate.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });

      // Create notifications for each invited participant
      if (eventData.participants && eventData.participants.length > 0) {
        const notificationPromises = eventData.participants.map(async (participantId) => {
          try {
            await createNotification(
              participantId,
              "event_invitation",
              "Event Invitation",
              `${currentUserName} invited you to "${eventData.name}" on ${dateStr} at ${timeStr}`,
              eventId,
              user.uid
            );
          } catch (notificationError) {
            // Don't fail the event creation if notification fails
            console.error(`Error creating notification for participant ${participantId}:`, notificationError);
          }
        });

        // Wait for all notifications to be sent (but don't block if they fail)
        await Promise.allSettled(notificationPromises);
      }

      return eventId;
    } catch (error) {
      console.error("Error creating event:", error);
      throw error;
    }
  }
}
