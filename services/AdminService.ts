import { getAuth } from "@react-native-firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "@react-native-firebase/firestore";

const db = getFirestore();

const safeToDate = (timestamp: any): Date => {
  if (!timestamp) return new Date();
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === "string") {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  if (timestamp?.toDate) return timestamp.toDate();
  if (typeof timestamp?.seconds === "number")
    return new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1e6);
  if (typeof timestamp === "number") return new Date(timestamp);
  return new Date();
};

// ---------------------------------------------------------------------------
// Ads
// ---------------------------------------------------------------------------

export interface Ad {
  id: string;
  title: string;
  imageUrl: string;
  /** Full-screen / tap-through image; falls back to imageUrl in UI when absent */
  detailImageUrl?: string;
  link?: string;
  status: "active" | "inactive" | "scheduled";
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export type AdInput = Omit<Ad, "id" | "createdAt" | "updatedAt" | "createdBy">;

export const getAllAds = async (): Promise<Ad[]> => {
  const snap = await getDocs(query(collection(db, "ads"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: data.title ?? "",
      imageUrl: data.imageUrl ?? "",
      detailImageUrl: data.detailImageUrl ?? undefined,
      link: data.link,
      status: data.status ?? "inactive",
      startDate: safeToDate(data.startDate),
      endDate: safeToDate(data.endDate),
      createdAt: safeToDate(data.createdAt),
      updatedAt: safeToDate(data.updatedAt),
      createdBy: data.createdBy ?? "",
    };
  });
};

export const getActiveAds = async (): Promise<Ad[]> => {
  const snap = await getDocs(
    query(collection(db, "ads"), where("status", "in", ["active", "scheduled"])),
  );
  const now = new Date();
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title ?? "",
        imageUrl: data.imageUrl ?? "",
        detailImageUrl: data.detailImageUrl ?? undefined,
        link: data.link,
        status: data.status ?? "inactive",
        startDate: safeToDate(data.startDate),
        endDate: safeToDate(data.endDate),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        createdBy: data.createdBy ?? "",
      } as Ad;
    })
    .filter((ad) => {
      if (ad.status === "active") return ad.endDate >= now;
      return ad.startDate <= now && ad.endDate >= now;
    })
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
};

export const reconcileScheduledAds = async (ads: Ad[]): Promise<string[]> => {
  const now = new Date();
  const toPromote = ads.filter(
    (a) =>
      a.status === "scheduled" && a.startDate <= now && a.endDate >= now,
  );
  await Promise.all(
    toPromote.map((a) => updateAd(a.id, { status: "active" })),
  );
  return toPromote.map((a) => a.id);
};

export const createAd = async (input: AdInput): Promise<string> => {
  const auth = getAuth();
  if (!auth.currentUser) throw new Error("Not authenticated");

  const ref = await addDoc(collection(db, "ads"), {
    title: input.title,
    imageUrl: input.imageUrl,
    detailImageUrl: input.detailImageUrl?.trim() ? input.detailImageUrl.trim() : null,
    link: input.link ?? null,
    status: input.status,
    startDate: Timestamp.fromDate(input.startDate),
    endDate: Timestamp.fromDate(input.endDate),
    createdBy: auth.currentUser.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateAd = async (id: string, input: Partial<AdInput>): Promise<void> => {
  const updates: Record<string, any> = { updatedAt: serverTimestamp() };
  if (input.title !== undefined) updates.title = input.title;
  if (input.imageUrl !== undefined) updates.imageUrl = input.imageUrl;
  if (input.detailImageUrl !== undefined) {
    updates.detailImageUrl = input.detailImageUrl.trim() ? input.detailImageUrl.trim() : null;
  }
  if (input.link !== undefined) updates.link = input.link;
  if (input.status !== undefined) updates.status = input.status;
  if (input.startDate) updates.startDate = Timestamp.fromDate(input.startDate);
  if (input.endDate) updates.endDate = Timestamp.fromDate(input.endDate);

  await updateDoc(doc(db, "ads", id), updates);
};

export const deleteAd = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, "ads", id));
};

// ---------------------------------------------------------------------------
// Facilities (approval workflow)
// ---------------------------------------------------------------------------

export interface AdminFacility {
  id: string;
  facilityName: string;
  facilityType: string;
  address: string;
  phone: string;
  email: string;
  facilityStatus: "pending" | "approved" | "rejected";
  createdAt: Date;
  description?: string;
  initials: string;
}

const getInitials = (name: string): string =>
  name
    .split(" ")
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);

const mapFacilityDoc = (d: any): AdminFacility => {
  const data = d.data();
  const name = data.facilityName || "Unknown";
  return {
    id: d.id,
    facilityName: name,
    facilityType: data.facilityType || "Facility",
    address: data.address || data.location?.address || "",
    phone: data.phone || "",
    email: data.email || "",
    facilityStatus: data.facilityStatus || "approved",
    createdAt: safeToDate(data.createdAt),
    description: data.description,
    initials: getInitials(name),
  };
};

export const getPendingFacilities = async (): Promise<AdminFacility[]> => {
  const snap = await getDocs(
    query(
      collection(db, "users"),
      where("isFacility", "==", true),
      where("facilityStatus", "==", "pending")
    )
  );
  return snap.docs.map(mapFacilityDoc);
};

export const getAllFacilitiesByStatus = async (
  status?: "pending" | "approved" | "rejected"
): Promise<AdminFacility[]> => {
  let q;
  if (status) {
    q = query(
      collection(db, "users"),
      where("isFacility", "==", true),
      where("facilityStatus", "==", status)
    );
  } else {
    q = query(collection(db, "users"), where("isFacility", "==", true));
  }
  const snap = await getDocs(q);
  return snap.docs.map(mapFacilityDoc);
};

export const approveFacility = async (facilityId: string): Promise<void> => {
  await updateDoc(doc(db, "users", facilityId), {
    facilityStatus: "approved",
    updatedAt: serverTimestamp(),
  });
};

export const rejectFacility = async (facilityId: string): Promise<void> => {
  await updateDoc(doc(db, "users", facilityId), {
    facilityStatus: "rejected",
    updatedAt: serverTimestamp(),
  });
};

// ---------------------------------------------------------------------------
// Events (all platform events)
// ---------------------------------------------------------------------------

export interface AdminEvent {
  id: string;
  name: string;
  type: string;
  location: { coordinates: [number, number]; name: string; address?: string };
  startsAt: Date;
  endsAt: Date;
  description?: string;
  maxParticipants: number;
  visibility: "Public" | "Private";
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  currentParticipants: number;
  participants: string[];
  likedBy: string[];
  facilityId?: string;
}

export const getAllPlatformEvents = async (): Promise<AdminEvent[]> => {
  const snap = await getDocs(collection(db, "events"));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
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
      currentParticipants: data.participants?.length || 0,
      participants: data.participants || [],
      likedBy: data.likedBy || [],
      facilityId: data.facilityId,
    };
  });
};

// ---------------------------------------------------------------------------
// Users (admin management)
// ---------------------------------------------------------------------------

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
  type: 'individual' | 'facility';
  since: string;
  sports: string[];
  events: number;
  suspended: boolean;
  deactivated: boolean;
  isPlatformAdmin: boolean;
  facilityName?: string;
  facilityType?: string;
  facilityStatus?: 'pending' | 'approved' | 'rejected';
}

const AVATAR_COLORS_ADMIN = [
  '#00B0FF',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5A2B',
];

export const getAvatarColor = (name: string): string => {
  const hash = name.split('').reduce((a, b) => {
    a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
    return a;
  }, 0);
  return AVATAR_COLORS_ADMIN[Math.abs(hash) % AVATAR_COLORS_ADMIN.length];
};

export const getAllUsersForAdmin = async (): Promise<AdminUser[]> => {
  const [usersSnap, eventsSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'))),
    getDocs(collection(db, 'events')),
  ]);

  // Count events per creator
  const eventCounts: Record<string, number> = {};
  eventsSnap.docs.forEach((d) => {
    const uid = d.data().createdByUserId;
    if (uid) eventCounts[uid] = (eventCounts[uid] ?? 0) + 1;
  });

  const formatSince = (date: Date): string =>
    date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  return usersSnap.docs.map((d) => {
    const data = d.data();
    const isFacility = Boolean(data.isFacility);
    const displayName = isFacility
      ? data.facilityName || 'Unknown Facility'
      : data.displayName ||
        (data.firstName && data.lastName
          ? `${data.firstName} ${data.lastName}`.trim()
          : 'Unknown User');

    return {
      id: d.id,
      name: displayName,
      email: data.email || '',
      initials: getInitials(displayName),
      color: getAvatarColor(displayName),
      type: isFacility ? 'facility' : 'individual',
      since: formatSince(safeToDate(data.createdAt)),
      sports: data.selectedSports || [],
      events: eventCounts[d.id] ?? 0,
      suspended: data.suspended || false,
      deactivated: data.deactivated || false,
      isPlatformAdmin: data.isPlatformAdmin || false,
      facilityName: data.facilityName,
      facilityType: data.facilityType,
      facilityStatus: data.facilityStatus,
    } satisfies AdminUser;
  });
};

export const setUserSuspended = async (userId: string, suspended: boolean): Promise<void> => {
  await updateDoc(doc(db, 'users', userId), {
    suspended,
    updatedAt: serverTimestamp(),
  });
};

export const setUserPlatformAdmin = async (userId: string, isPlatformAdmin: boolean): Promise<void> => {
  await updateDoc(doc(db, 'users', userId), {
    isPlatformAdmin,
    updatedAt: serverTimestamp(),
  });
};

export const setUserDeactivated = async (userId: string, deactivated: boolean): Promise<void> => {
  await updateDoc(doc(db, 'users', userId), {
    deactivated,
    updatedAt: serverTimestamp(),
  });
};

export const setAdminUserFacilityStatus = async (
  userId: string,
  facilityStatus: 'pending' | 'approved' | 'rejected'
): Promise<void> => {
  await updateDoc(doc(db, 'users', userId), {
    facilityStatus,
    updatedAt: serverTimestamp(),
  });
};

// ---------------------------------------------------------------------------
// Dashboard stats
// ---------------------------------------------------------------------------

export interface PlatformStats {
  totalUsers: number;
  totalEvents: number;
  pendingFacilities: number;
  activeAds: number;
}

export const getPlatformStats = async (): Promise<PlatformStats> => {
  const [usersSnap, eventsSnap, pendingSnap, adsSnap] = await Promise.all([
    getCountFromServer(collection(db, "users")),
    getCountFromServer(collection(db, "events")),
    getCountFromServer(
      query(
        collection(db, "users"),
        where("isFacility", "==", true),
        where("facilityStatus", "==", "pending")
      )
    ),
    getCountFromServer(query(collection(db, "ads"), where("status", "==", "active"))),
  ]);

  return {
    totalUsers: usersSnap.data().count,
    totalEvents: eventsSnap.data().count,
    pendingFacilities: pendingSnap.data().count,
    activeAds: adsSnap.data().count,
  };
};
