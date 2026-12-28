import {
  getActiveMembershipsForUser,
  getPendingInvitesForUser,
  type FacilityMembership,
} from "@/services/FacilityMembershipService";
import { create } from "zustand";

interface FacilityMembershipState {
  activeMemberships: FacilityMembership[];
  pendingInvites: FacilityMembership[];
  activeManagedFacilityId: string | null;
  isLoading: boolean;
  error: string | null;
  lastFetchTime: number | null;

  loadUserMemberships: (userId: string, forceRefresh?: boolean) => Promise<void>;
  setActiveManagedFacilityId: (facilityId: string | null) => void;
  clearActiveManagedFacilityIfRevoked: (facilityId: string) => void;
  reset: () => void;
}

const CACHE_DURATION = 2 * 60 * 1000;

export const useFacilityMembershipStore = create<FacilityMembershipState>(
  (set, get) => ({
    activeMemberships: [],
    pendingInvites: [],
    activeManagedFacilityId: null,
    isLoading: false,
    error: null,
    lastFetchTime: null,

    loadUserMemberships: async (userId: string, forceRefresh = false) => {
      const state = get();
      const now = Date.now();
      const isCacheValid =
        state.lastFetchTime != null &&
        now - state.lastFetchTime < CACHE_DURATION;

      if (!forceRefresh && isCacheValid && !state.isLoading) {
        return;
      }

      set({ isLoading: true, error: null });

      try {
        const [activeMemberships, pendingInvites] = await Promise.all([
          getActiveMembershipsForUser(userId),
          getPendingInvitesForUser(userId),
        ]);

        set((prev) => {
          const stillActive = activeMemberships.some(
            (m) => m.facilityId === prev.activeManagedFacilityId
          );
          return {
            activeMemberships,
            pendingInvites,
            activeManagedFacilityId: stillActive
              ? prev.activeManagedFacilityId
              : null,
            isLoading: false,
            error: null,
            lastFetchTime: now,
          };
        });
      } catch (error) {
        set({
          isLoading: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to load facility memberships",
        });
      }
    },

    setActiveManagedFacilityId: (facilityId) => {
      set({ activeManagedFacilityId: facilityId });
    },

    clearActiveManagedFacilityIfRevoked: (facilityId) => {
      set((prev) => ({
        activeManagedFacilityId:
          prev.activeManagedFacilityId === facilityId
            ? null
            : prev.activeManagedFacilityId,
      }));
    },

    reset: () =>
      set({
        activeMemberships: [],
        pendingInvites: [],
        activeManagedFacilityId: null,
        isLoading: false,
        error: null,
        lastFetchTime: null,
      }),
  })
);

export const useActiveMemberships = () =>
  useFacilityMembershipStore((s) => s.activeMemberships);

export const usePendingFacilityInvites = () =>
  useFacilityMembershipStore((s) => s.pendingInvites);

export const useActiveManagedFacilityId = () =>
  useFacilityMembershipStore((s) => s.activeManagedFacilityId);

export const useIsManagingFacility = () =>
  useFacilityMembershipStore((s) => s.activeManagedFacilityId != null);

export const useLoadUserMemberships = () =>
  useFacilityMembershipStore((s) => s.loadUserMemberships);

export const useSetActiveManagedFacilityId = () =>
  useFacilityMembershipStore((s) => s.setActiveManagedFacilityId);
