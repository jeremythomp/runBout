import {
  followUser as followUserService,
  isFollowing as isFollowingService,
  unfollowUser as unfollowUserService,
} from "@/services/FollowService";
import { useUserStore } from "@/stores/userStore";
import { getAuth } from "@react-native-firebase/auth";
import { useCallback, useEffect } from "react";
import { create } from "zustand";

interface FollowState {
  /** Map of followedUserId -> boolean (true = currently following). */
  followMap: Record<string, boolean>;
  /** Map of followedUserId -> boolean for in-flight toggles. */
  pendingMap: Record<string, boolean>;

  /** Hydrate `followMap` for a single target. Resolves to the follow status. */
  hydrateStatus: (followedUserId: string) => Promise<boolean>;
  /** Optimistically set the follow status for a target. */
  setStatus: (followedUserId: string, following: boolean) => void;
  /** Toggle follow for the given target. Returns the resulting status. */
  toggleFollow: (followedUserId: string) => Promise<boolean>;
  reset: () => void;
}

export const useFollowStore = create<FollowState>((set, get) => ({
  followMap: {},
  pendingMap: {},

  hydrateStatus: async (followedUserId) => {
    const auth = getAuth();
    const uid = auth.currentUser?.uid;
    if (!uid || !followedUserId || uid === followedUserId) {
      set((state) => ({
        followMap: { ...state.followMap, [followedUserId]: false },
      }));
      return false;
    }
    const status = await isFollowingService(uid, followedUserId);
    set((state) => ({
      followMap: { ...state.followMap, [followedUserId]: status },
    }));
    return status;
  },

  setStatus: (followedUserId, following) => {
    set((state) => ({
      followMap: { ...state.followMap, [followedUserId]: following },
    }));
  },

  toggleFollow: async (followedUserId) => {
    const auth = getAuth();
    const uid = auth.currentUser?.uid;
    if (!uid) {
      throw new Error("No authenticated user found");
    }
    if (uid === followedUserId) {
      throw new Error("You cannot follow yourself");
    }
    if (useUserStore.getState().currentUser?.isPlatformAdmin) {
      throw new Error("Platform administrators cannot follow users or facilities.");
    }

    const current = get().followMap[followedUserId] ?? false;
    const next = !current;

    set((state) => ({
      followMap: { ...state.followMap, [followedUserId]: next },
      pendingMap: { ...state.pendingMap, [followedUserId]: true },
    }));

    try {
      if (next) {
        await followUserService(followedUserId);
      } else {
        await unfollowUserService(followedUserId);
      }
      return next;
    } catch (err) {
      set((state) => ({
        followMap: { ...state.followMap, [followedUserId]: current },
      }));
      throw err;
    } finally {
      set((state) => ({
        pendingMap: { ...state.pendingMap, [followedUserId]: false },
      }));
    }
  },

  reset: () => set({ followMap: {}, pendingMap: {} }),
}));

/** Subscribes to follow status for a user, hydrating from Firestore once. */
export const useIsFollowing = (followedUserId?: string): boolean => {
  const status = useFollowStore((state) =>
    followedUserId ? state.followMap[followedUserId] ?? false : false
  );
  const hydrate = useFollowStore((state) => state.hydrateStatus);

  useEffect(() => {
    if (followedUserId) {
      void hydrate(followedUserId);
    }
  }, [followedUserId, hydrate]);

  return status;
};

export const useIsFollowPending = (followedUserId?: string): boolean =>
  useFollowStore((state) =>
    followedUserId ? Boolean(state.pendingMap[followedUserId]) : false
  );

export const useToggleFollow = () => {
  const toggle = useFollowStore((state) => state.toggleFollow);
  return useCallback(
    (followedUserId: string) => toggle(followedUserId),
    [toggle]
  );
};
