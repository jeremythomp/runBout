import { getUnreadInviteCount } from "@/services/InviteService";
import { create } from "zustand";

interface InviteState {
  unreadInviteCount: number;
  isLoading: boolean;
}

interface InviteActions {
  fetchUnreadInviteCount: () => Promise<void>;
  decrementInviteCount: () => void;
  incrementInviteCount: () => void;
  reset: () => void;
}

type InviteStore = InviteState & InviteActions;

export const useInviteStore = create<InviteStore>((set) => ({
  unreadInviteCount: 0,
  isLoading: false,

  fetchUnreadInviteCount: async () => {
    try {
      set({ isLoading: true });
      const count = await getUnreadInviteCount();
      set({ unreadInviteCount: count, isLoading: false });
    } catch (error) {
      console.error("Error fetching unread invite count:", error);
      set({ isLoading: false });
    }
  },

  decrementInviteCount: () =>
    set((state) => ({
      unreadInviteCount: Math.max(0, state.unreadInviteCount - 1),
    })),

  incrementInviteCount: () =>
    set((state) => ({
      unreadInviteCount: state.unreadInviteCount + 1,
    })),

  reset: () => set({ unreadInviteCount: 0, isLoading: false }),
}));
