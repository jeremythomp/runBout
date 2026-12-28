import { getAuth } from "@react-native-firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "@react-native-firebase/firestore";
import { createNotification } from "@/services/NotificationsService";

const db = getFirestore();

export type FacilityMembershipStatus = "pending" | "active";
export type FacilityMembershipRole = "admin";

export interface FacilityMembership {
  id: string;
  facilityId: string;
  userId: string;
  role: FacilityMembershipRole;
  status: FacilityMembershipStatus;
  facilityName: string;
  userDisplayName: string;
  userEmail: string;
  invitedAt: Date;
  respondedAt?: Date;
}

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

export function membershipDocId(facilityId: string, userId: string): string {
  return `${facilityId}_${userId}`;
}

function mapMembershipDoc(
  docId: string,
  data: Record<string, unknown>
): FacilityMembership {
  return {
    id: docId,
    facilityId: String(data.facilityId ?? ""),
    userId: String(data.userId ?? ""),
    role: (data.role as FacilityMembershipRole) ?? "admin",
    status: (data.status as FacilityMembershipStatus) ?? "pending",
    facilityName: String(data.facilityName ?? ""),
    userDisplayName: String(data.userDisplayName ?? ""),
    userEmail: String(data.userEmail ?? ""),
    invitedAt: safeToDate(data.invitedAt),
    respondedAt: data.respondedAt ? safeToDate(data.respondedAt) : undefined,
  };
}

function displayNameFromUserData(data: Record<string, unknown> | undefined): string {
  if (!data) return "Unknown User";
  const first = String(data.firstName ?? "");
  const last = String(data.lastName ?? "");
  const full = `${first} ${last}`.trim();
  if (full) return full;
  if (data.displayName && typeof data.displayName === "string") return data.displayName;
  if (data.email && typeof data.email === "string") return data.email;
  return "Unknown User";
}

async function getMembershipById(
  membershipId: string
): Promise<FacilityMembership | null> {
  const snap = await getDoc(doc(db, "facilityMemberships", membershipId));
  if (!snap.exists()) return null;
  return mapMembershipDoc(snap.id, snap.data() as Record<string, unknown>);
}

export async function inviteFacilityAdmin(
  facilityId: string,
  inviteeUserId: string
): Promise<void> {
  const auth = getAuth();
  const caller = auth.currentUser;
  if (!caller) throw new Error("No authenticated user found");
  if (caller.uid !== facilityId) {
    throw new Error("Only the facility account can invite admins");
  }
  if (inviteeUserId === facilityId) {
    throw new Error("Cannot invite the facility account as an admin");
  }

  const membershipId = membershipDocId(facilityId, inviteeUserId);
  const existing = await getMembershipById(membershipId);
  if (existing) {
    throw new Error("This user already has a pending or active admin invite");
  }

  const [facilitySnap, inviteeSnap] = await Promise.all([
    getDoc(doc(db, "users", facilityId)),
    getDoc(doc(db, "users", inviteeUserId)),
  ]);

  if (!facilitySnap.exists() || !facilitySnap.data()?.isFacility) {
    throw new Error("Facility account not found");
  }
  if (!inviteeSnap.exists()) {
    throw new Error("User not found");
  }

  const inviteeData = inviteeSnap.data() as Record<string, unknown>;
  if (inviteeData.isFacility || inviteeData.accountType === "facility") {
    throw new Error("Facility accounts cannot be invited as admins");
  }
  if (inviteeData.isPlatformAdmin) {
    throw new Error("Platform admins cannot be invited as facility admins");
  }

  const facilityData = facilitySnap.data() as Record<string, unknown>;
  const facilityName = String(facilityData.facilityName ?? "Facility");
  const userDisplayName = displayNameFromUserData(inviteeData);
  const userEmail = String(inviteeData.email ?? "");

  await setDoc(doc(db, "facilityMemberships", membershipId), {
    facilityId,
    userId: inviteeUserId,
    role: "admin",
    status: "pending",
    facilityName,
    userDisplayName,
    userEmail,
    invitedAt: serverTimestamp(),
  });

  await createNotification(
    inviteeUserId,
    "facility_admin_invite",
    "Facility admin invite",
    `${facilityName} invited you to manage their facility as an admin.`,
    undefined,
    facilityId
  );
}

export async function acceptInvite(membershipId: string): Promise<void> {
  const auth = getAuth();
  const caller = auth.currentUser;
  if (!caller) throw new Error("No authenticated user found");

  const membership = await getMembershipById(membershipId);
  if (!membership) throw new Error("Invite not found");
  if (membership.userId !== caller.uid) {
    throw new Error("Unauthorized: this invite is not for you");
  }
  if (membership.status !== "pending") {
    throw new Error("This invite is no longer pending");
  }

  await updateDoc(doc(db, "facilityMemberships", membershipId), {
    status: "active",
    respondedAt: serverTimestamp(),
  });

  await createNotification(
    membership.facilityId,
    "facility_admin_accepted",
    "Admin invite accepted",
    `${membership.userDisplayName} accepted your facility admin invite.`,
    undefined,
    caller.uid
  );
}

export async function declineInvite(membershipId: string): Promise<void> {
  const auth = getAuth();
  const caller = auth.currentUser;
  if (!caller) throw new Error("No authenticated user found");

  const membership = await getMembershipById(membershipId);
  if (!membership) throw new Error("Invite not found");
  if (membership.userId !== caller.uid) {
    throw new Error("Unauthorized: this invite is not for you");
  }
  if (membership.status !== "pending") {
    throw new Error("This invite is no longer pending");
  }

  await deleteDoc(doc(db, "facilityMemberships", membershipId));

  await createNotification(
    membership.facilityId,
    "facility_admin_declined",
    "Admin invite declined",
    `${membership.userDisplayName} declined your facility admin invite.`,
    undefined,
    caller.uid
  );
}

export async function revokeMembership(membershipId: string): Promise<void> {
  const auth = getAuth();
  const caller = auth.currentUser;
  if (!caller) throw new Error("No authenticated user found");

  const membership = await getMembershipById(membershipId);
  if (!membership) throw new Error("Membership not found");
  if (membership.facilityId !== caller.uid) {
    throw new Error("Only the facility can revoke admin access");
  }

  await deleteDoc(doc(db, "facilityMemberships", membershipId));

  if (membership.status === "active") {
    await createNotification(
      membership.userId,
      "facility_admin_removed",
      "Facility admin access removed",
      `${membership.facilityName} removed your admin access.`,
      undefined,
      membership.facilityId
    );
  }
}

export async function leaveMembership(membershipId: string): Promise<void> {
  const auth = getAuth();
  const caller = auth.currentUser;
  if (!caller) throw new Error("No authenticated user found");

  const membership = await getMembershipById(membershipId);
  if (!membership) throw new Error("Membership not found");
  if (membership.userId !== caller.uid) {
    throw new Error("Unauthorized: you can only leave your own memberships");
  }
  if (membership.status !== "active") {
    throw new Error("Only active memberships can be left");
  }

  await deleteDoc(doc(db, "facilityMemberships", membershipId));

  await createNotification(
    membership.facilityId,
    "facility_admin_removed",
    "Admin left facility",
    `${membership.userDisplayName} revoked their admin access for your facility.`,
    undefined,
    caller.uid
  );
}

export async function getMembershipsForFacility(
  facilityId: string
): Promise<FacilityMembership[]> {
  const snap = await getDocs(
    query(
      collection(db, "facilityMemberships"),
      where("facilityId", "==", facilityId)
    )
  );
  return snap.docs.map((d) =>
    mapMembershipDoc(d.id, d.data() as Record<string, unknown>)
  );
}

export async function getActiveMembershipsForUser(
  userId: string
): Promise<FacilityMembership[]> {
  const snap = await getDocs(
    query(
      collection(db, "facilityMemberships"),
      where("userId", "==", userId),
      where("status", "==", "active")
    )
  );
  return snap.docs.map((d) =>
    mapMembershipDoc(d.id, d.data() as Record<string, unknown>)
  );
}

export async function getPendingInvitesForUser(
  userId: string
): Promise<FacilityMembership[]> {
  const snap = await getDocs(
    query(
      collection(db, "facilityMemberships"),
      where("userId", "==", userId),
      where("status", "==", "pending")
    )
  );
  return snap.docs.map((d) =>
    mapMembershipDoc(d.id, d.data() as Record<string, unknown>)
  );
}

export async function getPendingInviteForUserAndFacility(
  userId: string,
  facilityId: string
): Promise<FacilityMembership | null> {
  return getMembershipById(membershipDocId(facilityId, userId));
}

export async function getMembershipByFacilityAndUser(
  facilityId: string,
  userId: string
): Promise<FacilityMembership | null> {
  return getMembershipById(membershipDocId(facilityId, userId));
}

export async function isUserActiveAdminOfFacility(
  userId: string,
  facilityId: string
): Promise<boolean> {
  const membership = await getMembershipByFacilityAndUser(facilityId, userId);
  return membership?.status === "active";
}
