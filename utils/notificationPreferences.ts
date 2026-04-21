/**
 * User notification preferences (Firestore `users/{uid}.notificationPreferences`).
 * Keep in sync with `functions/src/notificationPreferences.ts`.
 */

export type NotificationPreferenceCategoryKey =
  | "invitations"
  | "reminders"
  | "friendRequests"
  | "eventUpdates";

export interface NotificationPreferences {
  invitations: boolean;
  reminders: boolean;
  friendRequests: boolean;
  eventUpdates: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  invitations: true,
  reminders: true,
  friendRequests: true,
  eventUpdates: false,
  pushEnabled: true,
  emailEnabled: false,
};

export function normalizeNotificationPreferences(
  raw: unknown
): NotificationPreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }
  const o = raw as Record<string, unknown>;
  return {
    invitations:
      typeof o.invitations === "boolean"
        ? o.invitations
        : DEFAULT_NOTIFICATION_PREFERENCES.invitations,
    reminders:
      typeof o.reminders === "boolean"
        ? o.reminders
        : DEFAULT_NOTIFICATION_PREFERENCES.reminders,
    friendRequests:
      typeof o.friendRequests === "boolean"
        ? o.friendRequests
        : DEFAULT_NOTIFICATION_PREFERENCES.friendRequests,
    eventUpdates:
      typeof o.eventUpdates === "boolean"
        ? o.eventUpdates
        : DEFAULT_NOTIFICATION_PREFERENCES.eventUpdates,
    pushEnabled:
      typeof o.pushEnabled === "boolean"
        ? o.pushEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.pushEnabled,
    emailEnabled:
      typeof o.emailEnabled === "boolean"
        ? o.emailEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.emailEnabled,
  };
}

export function notificationTypeToPreferenceKey(
  type: string
): NotificationPreferenceCategoryKey | null {
  switch (type) {
    case "event_invitation":
    case "event_invite_accepted":
    case "event_invite_declined":
      return "invitations";
    case "event_reminder":
      return "reminders";
    case "friend_request":
      return "friendRequests";
    case "event_update":
    case "event_cancelled":
    case "event_joined":
    case "event_left":
    case "organiser_new_event":
    case "booking_request":
    case "booking_approved":
    case "booking_rejected":
      return "eventUpdates";
    default:
      return null;
  }
}

export function isNotificationTypeEnabled(
  prefs: NotificationPreferences,
  type: string
): boolean {
  const key = notificationTypeToPreferenceKey(type);
  if (key === null) {
    return true;
  }
  return prefs[key];
}
