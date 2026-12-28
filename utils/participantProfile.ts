import { Friend } from "@/services/FriendsService";

function initialsFromName(name: string): string {
  if (!name.trim()) return "??";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

/**
 * Maps a Firestore `users/{uid}` document to the Friend-shaped row model used by list modals.
 */
export function friendLikeFromUserDoc(
  uid: string,
  data: Record<string, unknown>
): Friend {
  const isFacility = Boolean(data.isFacility);
  const displayName = isFacility
    ? String(data.facilityName || "Facility")
    : [data.firstName, data.lastName].filter(Boolean).join(" ").trim() ||
      String(data.displayName || "") ||
      String(data.email || "Unknown");

  return {
    id: uid,
    displayName,
    initials: initialsFromName(displayName),
    email: String(data.email || ""),
    firstName: typeof data.firstName === "string" ? data.firstName : undefined,
    lastName: typeof data.lastName === "string" ? data.lastName : undefined,
  };
}

/** Fallback when user doc is missing (deleted account, permission edge). */
export function fallbackParticipantFriend(uid: string): Friend {
  return {
    id: uid,
    displayName: "Unknown user",
    initials: uid.substring(0, 2).toUpperCase(),
    email: "",
  };
}
