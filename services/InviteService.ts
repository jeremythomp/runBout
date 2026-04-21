import { getAuth } from "@react-native-firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  where,
} from "@react-native-firebase/firestore";
import { mapEventFromFirestoreData, type Event } from "./EventService";
import {
  markNotificationAsRead,
  markNotificationAsUnread,
  type Notification,
} from "./NotificationsService";

const db = getFirestore();

const safeToDate = (timestamp: unknown): Date => {
  if (!timestamp) return new Date();
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === "string") {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  if (
    typeof timestamp === "object" &&
    timestamp !== null &&
    "toDate" in timestamp &&
    typeof (timestamp as { toDate: () => Date }).toDate === "function"
  ) {
    return (timestamp as { toDate: () => Date }).toDate();
  }
  if (
    typeof timestamp === "object" &&
    timestamp !== null &&
    "seconds" in timestamp &&
    typeof (timestamp as { seconds: number }).seconds === "number"
  ) {
    const t = timestamp as { seconds: number; nanoseconds?: number };
    return new Date(t.seconds * 1000 + (t.nanoseconds || 0) / 1e6);
  }
  if (typeof timestamp === "number") return new Date(timestamp);
  return new Date();
};

const AVATAR_COLORS = ["#00B0FF", "#B718EC", "#3ADE53", "#8B5CF6", "#F59E0B"];

function colorFromUserId(userId: string): string {
  const hash = userId.split("").reduce((a, b) => {
    a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
    return a;
  }, 0);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initialsFromNameOrEmail(name: string, email?: string): string {
  const trimmed = name.trim();
  if (trimmed) {
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      return (
        (parts[0][0] || "") + (parts[parts.length - 1][0] || "")
      ).toUpperCase();
    }
    return (trimmed[0] + (trimmed[1] || "")).toUpperCase();
  }
  if (email) {
    const local = email.split("@")[0];
    const bits = local.split(".");
    if (bits.length >= 2) {
      return (bits[0][0] + bits[1][0]).toUpperCase();
    }
    return (local[0] + (local[1] || "U")).toUpperCase();
  }
  return "??";
}

function displayNameFromUserData(data: Record<string, unknown> | undefined): string {
  if (!data) return "Someone";
  const first = String(data.firstName || "");
  const last = String(data.lastName || "");
  const full = `${first} ${last}`.trim();
  if (full) return full;
  if (data.email && typeof data.email === "string") return data.email;
  return "Someone";
}

export interface InviteOthersGoing {
  initials: string;
  color: string;
  userId: string;
}

export interface InviteFeedItem {
  /** Firestore notification doc id when an invitation notification exists */
  notificationId: string | null;
  read: boolean;
  relatedEventId: string;
  relatedUserId: string | undefined;
  message: string;
  createdAt: Date;
  /** Optional extra copy if we detect non-template content */
  personalNote: string | null;
  event: Event;
  inviterName: string;
  inviterInitials: string;
  inviterColor: string;
  othersGoing: InviteOthersGoing[];
  extraGoing: number;
}

async function fetchUserSummary(userId: string): Promise<{
  name: string;
  initials: string;
  color: string;
}> {
  try {
    const snap = await getDoc(doc(db, "users", userId));
    const data = snap.exists() ? snap.data() : undefined;
    const name = displayNameFromUserData(data as Record<string, unknown> | undefined);
    const email = data?.email as string | undefined;
    return {
      name,
      initials: initialsFromNameOrEmail(name, email),
      color: colorFromUserId(userId),
    };
  } catch {
    return {
      name: "Someone",
      initials: "?",
      color: colorFromUserId(userId),
    };
  }
}

async function buildOthersGoing(
  event: Event,
  currentUserId: string,
  inviterId: string | undefined
): Promise<{ othersGoing: InviteOthersGoing[]; extraGoing: number }> {
  const ids = (event.participants || []).filter(
    (id) => id !== currentUserId && id !== inviterId
  );
  const maxShow = 3;
  const slice = ids.slice(0, maxShow);
  const othersGoing: InviteOthersGoing[] = [];
  for (const uid of slice) {
    const s = await fetchUserSummary(uid);
    othersGoing.push({
      userId: uid,
      initials: s.initials,
      color: s.color,
    });
  }
  const extraGoing = Math.max(0, ids.length - maxShow);
  return { othersGoing, extraGoing };
}

const STANDARD_INVITE_PREFIX = "invited you to";

function extractPersonalNote(message: string): string | null {
  const trimmed = message.trim();
  if (!trimmed.includes(STANDARD_INVITE_PREFIX)) {
    return trimmed.length > 0 ? trimmed : null;
  }
  const parts = trimmed.split("\n").map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1) {
    return parts.slice(1).join("\n");
  }
  return null;
}

/**
 * Stable key for invite list/session state when notification doc may be absent.
 */
export function inviteFeedItemKey(item: InviteFeedItem): string {
  return item.notificationId ?? item.relatedEventId;
}

async function buildInviteFeedItemFromEvent(
  event: Event,
  n: Notification | null,
  currentUserId: string
): Promise<InviteFeedItem | null> {
  const pending = event.pendingInviteUserIds;
  if (pending !== undefined) {
    if (!pending.includes(currentUserId)) {
      return null;
    }
  } else if (event.participants?.includes(currentUserId)) {
    return null;
  }

  const inviterId = n?.relatedUserId ?? event.createdByUserId;
  const inviter = await fetchUserSummary(inviterId);

  const message =
    n?.message ??
    `${inviter.name} invited you to "${event.name}".`;
  const createdAt = n?.createdAt ?? safeToDate(event.createdAt);

  const { othersGoing, extraGoing } = await buildOthersGoing(
    event,
    currentUserId,
    inviterId
  );

  return {
    notificationId: n?.id ?? null,
    read: n?.read ?? false,
    relatedEventId: event.id,
    relatedUserId: inviterId,
    message,
    createdAt,
    personalNote: extractPersonalNote(message),
    event,
    inviterName: inviter.name,
    inviterInitials: inviter.initials,
    inviterColor: inviter.color,
    othersGoing,
    extraGoing,
  };
}

/**
 * Pending event invitations for the current user (source of truth: `events.pendingInviteUserIds`).
 * Includes invitations even if the notification was marked read before accept/decline.
 */
export async function getPendingEventInvitations(): Promise<InviteFeedItem[]> {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) return [];

  try {
    const eventsQ = query(
      collection(db, "events"),
      where("pendingInviteUserIds", "array-contains", user.uid)
    );
    const eventsSnap = await getDocs(eventsQ);
    if (eventsSnap.empty) return [];

    const notifQ = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      where("type", "==", "event_invitation")
    );
    const notifSnap = await getDocs(notifQ);
    const notifByEventId = new Map<string, Notification>();
    notifSnap.forEach((d) => {
      const data = d.data();
      const relatedEventId = data.relatedEventId as string | undefined;
      if (!relatedEventId) return;
      const n: Notification = {
        id: d.id,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        read: data.read || false,
        createdAt: safeToDate(data.createdAt),
        relatedEventId,
        relatedUserId: data.relatedUserId,
      };
      const existing = notifByEventId.get(relatedEventId);
      if (!existing || n.createdAt.getTime() > existing.createdAt.getTime()) {
        notifByEventId.set(relatedEventId, n);
      }
    });

    const eventsList: Event[] = [];
    eventsSnap.forEach((d) => {
      eventsList.push(mapEventFromFirestoreData(d.id, d.data()));
    });
    eventsList.sort(
      (a, b) => b.startsAt.getTime() - a.startsAt.getTime()
    );

    const items: InviteFeedItem[] = [];
    for (const event of eventsList) {
      const n = notifByEventId.get(event.id) ?? null;
      const item = await buildInviteFeedItemFromEvent(event, n, user.uid);
      if (item) items.push(item);
    }
    return items;
  } catch (e) {
    console.error("getPendingEventInvitations:", e);
    return [];
  }
}

/**
 * Pending invites for the Invites tab (same as {@link getPendingEventInvitations}).
 */
export async function getUnreadEventInvitations(): Promise<InviteFeedItem[]> {
  return getPendingEventInvitations();
}

export async function getUnreadInviteCount(): Promise<number> {
  try {
    const items = await getPendingEventInvitations();
    return items.filter((i) => !i.read).length;
  } catch (e) {
    console.error("getUnreadInviteCount:", e);
    return 0;
  }
}

export async function markInviteRead(notificationId: string): Promise<void> {
  await markNotificationAsRead(notificationId);
}

export async function markInviteUnread(notificationId: string): Promise<void> {
  await markNotificationAsUnread(notificationId);
}
