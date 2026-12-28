import {
  Ad,
  AdInput,
  AdminEvent,
  AdminFacility,
  AdminUser,
  PlatformStats,
  approveFacility,
  createAd,
  deleteAd,
  getAllAds,
  getAllFacilitiesByStatus,
  getAllPlatformEvents,
  getAllUsersForAdmin,
  getPlatformStats,
  rejectFacility,
  setAdminUserFacilityStatus,
  setUserDeactivated,
  setUserPlatformAdmin,
  setUserSuspended,
  updateAd,
} from "@/services/AdminService";
import { create } from "zustand";

interface AdminState {
  stats: PlatformStats | null;
  ads: Ad[];
  facilities: AdminFacility[];
  events: AdminEvent[];
  users: AdminUser[];

  isLoadingStats: boolean;
  isLoadingAds: boolean;
  isLoadingFacilities: boolean;
  isLoadingEvents: boolean;
  isLoadingUsers: boolean;

  statsError: string | null;
  adsError: string | null;
  facilitiesError: string | null;
  eventsError: string | null;
  usersError: string | null;
}

interface AdminActions {
  loadStats: () => Promise<void>;

  loadAds: () => Promise<void>;
  addAd: (input: AdInput) => Promise<string>;
  editAd: (id: string, input: Partial<AdInput>) => Promise<void>;
  removeAd: (id: string) => Promise<void>;

  loadFacilities: (status?: "pending" | "approved" | "rejected") => Promise<void>;
  approve: (id: string) => Promise<void>;
  reject: (id: string) => Promise<void>;

  loadEvents: () => Promise<void>;

  loadUsers: () => Promise<void>;
  suspendUser: (id: string, suspended: boolean) => Promise<void>;
  setUserAdmin: (id: string, isPlatformAdmin: boolean) => Promise<void>;
  setUserFacilityStatus: (id: string, status: "pending" | "approved" | "rejected") => Promise<void>;
  deactivateUser: (id: string) => Promise<void>;
  reactivateUser: (id: string) => Promise<void>;

  reset: () => void;
}

type AdminStore = AdminState & AdminActions;

const initialState: AdminState = {
  stats: null,
  ads: [],
  facilities: [],
  events: [],
  users: [],
  isLoadingStats: false,
  isLoadingAds: false,
  isLoadingFacilities: false,
  isLoadingEvents: false,
  isLoadingUsers: false,
  statsError: null,
  adsError: null,
  facilitiesError: null,
  eventsError: null,
  usersError: null,
};

export const useAdminStore = create<AdminStore>((set, get) => ({
  ...initialState,

  loadStats: async () => {
    set({ isLoadingStats: true, statsError: null });
    try {
      const stats = await getPlatformStats();
      set({ stats, isLoadingStats: false });
    } catch (e: any) {
      set({ statsError: e.message ?? "Failed to load stats", isLoadingStats: false });
    }
  },

  // -- Ads --
  loadAds: async () => {
    set({ isLoadingAds: true, adsError: null });
    try {
      const ads = await getAllAds();
      set({ ads, isLoadingAds: false });
    } catch (e: any) {
      set({ adsError: e.message ?? "Failed to load ads", isLoadingAds: false });
    }
  },

  addAd: async (input) => {
    const id = await createAd(input);
    await get().loadAds();
    return id;
  },

  editAd: async (id, input) => {
    await updateAd(id, input);
    await get().loadAds();
  },

  removeAd: async (id) => {
    await deleteAd(id);
    set((s) => ({ ads: s.ads.filter((a) => a.id !== id) }));
  },

  // -- Facilities --
  loadFacilities: async (status) => {
    set({ isLoadingFacilities: true, facilitiesError: null });
    try {
      const facilities = await getAllFacilitiesByStatus(status);
      set({ facilities, isLoadingFacilities: false });
    } catch (e: any) {
      set({ facilitiesError: e.message ?? "Failed to load facilities", isLoadingFacilities: false });
    }
  },

  approve: async (id) => {
    await approveFacility(id);
    set((s) => ({ facilities: s.facilities.filter((f) => f.id !== id) }));
    get().loadStats();
  },

  reject: async (id) => {
    await rejectFacility(id);
    set((s) => ({ facilities: s.facilities.filter((f) => f.id !== id) }));
    get().loadStats();
  },

  // -- Events --
  loadEvents: async () => {
    set({ isLoadingEvents: true, eventsError: null });
    try {
      const events = await getAllPlatformEvents();
      set({ events, isLoadingEvents: false });
    } catch (e: any) {
      set({ eventsError: e.message ?? "Failed to load events", isLoadingEvents: false });
    }
  },

  // -- Users --
  loadUsers: async () => {
    set({ isLoadingUsers: true, usersError: null });
    try {
      const users = await getAllUsersForAdmin();
      set({ users, isLoadingUsers: false });
    } catch (e: any) {
      set({ usersError: e.message ?? "Failed to load users", isLoadingUsers: false });
    }
  },

  suspendUser: async (id, suspended) => {
    await setUserSuspended(id, suspended);
    set((s) => ({
      users: s.users.map((u) => u.id === id ? { ...u, suspended } : u),
    }));
  },

  setUserAdmin: async (id, isPlatformAdmin) => {
    await setUserPlatformAdmin(id, isPlatformAdmin);
    set((s) => ({
      users: s.users.map((u) => u.id === id ? { ...u, isPlatformAdmin } : u),
    }));
  },

  setUserFacilityStatus: async (id, status) => {
    await setAdminUserFacilityStatus(id, status);
    set((s) => ({
      users: s.users.map((u) =>
        u.id === id ? { ...u, facilityStatus: status } : u
      ),
    }));
    get().loadStats();
  },

  deactivateUser: async (id) => {
    await setUserDeactivated(id, true);
    set((s) => ({
      users: s.users.map((u) => u.id === id ? { ...u, deactivated: true } : u),
    }));
  },

  reactivateUser: async (id) => {
    await setUserDeactivated(id, false);
    set((s) => ({
      users: s.users.map((u) => u.id === id ? { ...u, deactivated: false } : u),
    }));
  },

  reset: () => set(initialState),
}));
