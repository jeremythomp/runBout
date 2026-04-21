import { useNotificationStore } from '@/stores/notificationStore';

// Mock the NotificationsService
jest.mock('@/services/NotificationsService', () => ({
  getUnreadNotificationCount: jest.fn(),
}));

import { getUnreadNotificationCount } from '@/services/NotificationsService';

const mockedGetUnreadCount = getUnreadNotificationCount as jest.MockedFunction<typeof getUnreadNotificationCount>;

describe('notificationStore', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useNotificationStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('starts with unreadCount of 0', () => {
      expect(useNotificationStore.getState().unreadCount).toBe(0);
    });

    it('starts with isLoading false', () => {
      expect(useNotificationStore.getState().isLoading).toBe(false);
    });
  });

  describe('fetchUnreadCount', () => {
    it('sets the unread count from the service', async () => {
      mockedGetUnreadCount.mockResolvedValueOnce(5);
      await useNotificationStore.getState().fetchUnreadCount();
      expect(useNotificationStore.getState().unreadCount).toBe(5);
    });

    it('sets isLoading to true while loading, then false', async () => {
      let resolveFn!: (value: number) => void;
      mockedGetUnreadCount.mockReturnValueOnce(new Promise((r) => { resolveFn = r; }));

      const fetchPromise = useNotificationStore.getState().fetchUnreadCount();
      expect(useNotificationStore.getState().isLoading).toBe(true);

      resolveFn(3);
      await fetchPromise;
      expect(useNotificationStore.getState().isLoading).toBe(false);
    });

    it('sets isLoading to false on error', async () => {
      mockedGetUnreadCount.mockRejectedValueOnce(new Error('Network error'));
      await useNotificationStore.getState().fetchUnreadCount();
      expect(useNotificationStore.getState().isLoading).toBe(false);
    });
  });

  describe('incrementCount', () => {
    it('increments unread count by 1', () => {
      useNotificationStore.setState({ unreadCount: 3 });
      useNotificationStore.getState().incrementCount();
      expect(useNotificationStore.getState().unreadCount).toBe(4);
    });

    it('can increment from 0', () => {
      useNotificationStore.getState().incrementCount();
      expect(useNotificationStore.getState().unreadCount).toBe(1);
    });
  });

  describe('decrementCount', () => {
    it('decrements unread count by 1', () => {
      useNotificationStore.setState({ unreadCount: 5 });
      useNotificationStore.getState().decrementCount();
      expect(useNotificationStore.getState().unreadCount).toBe(4);
    });

    it('clamps to 0 and does not go negative', () => {
      useNotificationStore.setState({ unreadCount: 0 });
      useNotificationStore.getState().decrementCount();
      expect(useNotificationStore.getState().unreadCount).toBe(0);
    });
  });

  describe('resetCount', () => {
    it('resets unread count to 0', () => {
      useNotificationStore.setState({ unreadCount: 10 });
      useNotificationStore.getState().resetCount();
      expect(useNotificationStore.getState().unreadCount).toBe(0);
    });
  });

  describe('setCount', () => {
    it('sets unread count to a specific value', () => {
      useNotificationStore.getState().setCount(7);
      expect(useNotificationStore.getState().unreadCount).toBe(7);
    });

    it('clamps negative values to 0', () => {
      useNotificationStore.getState().setCount(-5);
      expect(useNotificationStore.getState().unreadCount).toBe(0);
    });
  });

  describe('reset', () => {
    it('resets everything to initial state', () => {
      useNotificationStore.setState({ unreadCount: 10, isLoading: true });
      useNotificationStore.getState().reset();
      const state = useNotificationStore.getState();
      expect(state.unreadCount).toBe(0);
      expect(state.isLoading).toBe(false);
    });
  });
});
