import { create } from 'zustand';
import { getUnreadNotificationCount } from '../services/NotificationsService';

interface NotificationState {
  unreadCount: number;
  isLoading: boolean;
}

interface NotificationActions {
  fetchUnreadCount: () => Promise<void>;
  incrementCount: () => void;
  decrementCount: () => void;
  resetCount: () => void;
  setCount: (count: number) => void;
  reset: () => void;
}

type NotificationStore = NotificationState & NotificationActions;

export const useNotificationStore = create<NotificationStore>((set) => ({
  unreadCount: 0,
  isLoading: false,

  fetchUnreadCount: async () => {
    try {
      set({ isLoading: true });
      const count = await getUnreadNotificationCount();
      set({ unreadCount: count, isLoading: false });
    } catch (error) {
      console.error('Error fetching unread notification count:', error);
      set({ isLoading: false });
    }
  },

  incrementCount: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),
  
  decrementCount: () => set((state) => ({ 
    unreadCount: Math.max(0, state.unreadCount - 1) 
  })),
  
  resetCount: () => set({ unreadCount: 0 }),
  
  setCount: (count: number) => set({ unreadCount: Math.max(0, count) }),
  
  reset: () => set({ unreadCount: 0, isLoading: false }),
}));

