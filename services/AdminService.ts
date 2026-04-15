import { getAuth } from "@react-native-firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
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
    query(collection(db, "ads"), where("status", "==", "active")),
  );
  const now = new Date();
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title ?? "",
        imageUrl: data.imageUrl ?? "",
        link: data.link,
        status: data.status ?? "inactive",
        startDate: safeToDate(data.startDate),
        endDate: safeToDate(data.endDate),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        createdBy: data.createdBy ?? "",
      } as Ad;
    })
    .filter((ad) => ad.endDate >= now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
};

export const createAd = async (input: AdInput): Promise<string> => {
  const auth = getAuth();
  if (!auth.currentUser) throw new Error("Not authenticated");

  const ref = await addDoc(collection(db, "ads"), {
    title: input.title,
    imageUrl: input.imageUrl,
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
