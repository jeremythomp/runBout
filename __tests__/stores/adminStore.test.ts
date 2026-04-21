import { useAdminStore } from '@/stores/adminStore';

jest.mock('@/services/AdminService', () => ({
  getPlatformStats: jest.fn(),
  getAllAds: jest.fn(),
  createAd: jest.fn(),
  updateAd: jest.fn(),
  deleteAd: jest.fn(),
  getAllFacilitiesByStatus: jest.fn(),
  approveFacility: jest.fn(),
  rejectFacility: jest.fn(),
  getAllPlatformEvents: jest.fn(),
}));

import {
  getPlatformStats,
  getAllAds,
  createAd,
  updateAd,
  deleteAd,
  getAllFacilitiesByStatus,
  approveFacility,
  rejectFacility,
  getAllPlatformEvents,
  Ad,
  AdInput,
  AdminFacility,
  PlatformStats,
  AdminEvent,
} from '@/services/AdminService';

const mockStats: PlatformStats = {
  totalUsers: 100,
  totalEvents: 50,
  totalFacilities: 10,
  pendingFacilities: 3,
};

const mockAd: Ad = {
  id: 'ad-1',
  title: 'Test Ad',
  imageUrl: 'https://example.com/ad.jpg',
  linkUrl: 'https://example.com',
  isActive: true,
  createdAt: new Date(),
};

const mockFacility: AdminFacility = {
  id: 'facility-1',
  facilityName: 'City Sports',
  status: 'pending',
  email: 'facility@test.com',
  createdAt: new Date(),
} as unknown as AdminFacility;

const mockEvent: AdminEvent = {
  id: 'event-1',
  name: 'Test Event',
  type: 'basketball',
  createdAt: new Date(),
} as unknown as AdminEvent;

describe('adminStore', () => {
  beforeEach(() => {
    useAdminStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('has null stats', () => {
      expect(useAdminStore.getState().stats).toBeNull();
    });

    it('has empty arrays', () => {
      const state = useAdminStore.getState();
      expect(state.ads).toEqual([]);
      expect(state.facilities).toEqual([]);
      expect(state.events).toEqual([]);
    });

    it('has no loading states active', () => {
      const state = useAdminStore.getState();
      expect(state.isLoadingStats).toBe(false);
      expect(state.isLoadingAds).toBe(false);
      expect(state.isLoadingFacilities).toBe(false);
    });
  });

  describe('loadStats', () => {
    it('loads and sets platform stats', async () => {
      (getPlatformStats as jest.Mock).mockResolvedValueOnce(mockStats);
      await useAdminStore.getState().loadStats();
      expect(useAdminStore.getState().stats).toEqual(mockStats);
      expect(useAdminStore.getState().isLoadingStats).toBe(false);
    });

    it('sets statsError on failure', async () => {
      (getPlatformStats as jest.Mock).mockRejectedValueOnce(new Error('Network error'));
      await useAdminStore.getState().loadStats();
      expect(useAdminStore.getState().statsError).toBeTruthy();
      expect(useAdminStore.getState().isLoadingStats).toBe(false);
    });
  });

  describe('loadAds', () => {
    it('loads and sets ads', async () => {
      (getAllAds as jest.Mock).mockResolvedValueOnce([mockAd]);
      await useAdminStore.getState().loadAds();
      expect(useAdminStore.getState().ads).toHaveLength(1);
      expect(useAdminStore.getState().ads[0].id).toBe('ad-1');
    });

    it('sets adsError on failure', async () => {
      (getAllAds as jest.Mock).mockRejectedValueOnce(new Error('DB error'));
      await useAdminStore.getState().loadAds();
      expect(useAdminStore.getState().adsError).toBeTruthy();
    });
  });

  describe('addAd', () => {
    const newAdInput: AdInput = {
      title: 'New Ad',
      imageUrl: 'https://example.com/new.jpg',
      linkUrl: 'https://example.com/new',
      isActive: true,
    };

    it('creates an ad and reloads ads list', async () => {
      (createAd as jest.Mock).mockResolvedValueOnce('ad-2');
      (getAllAds as jest.Mock).mockResolvedValueOnce([mockAd, { ...mockAd, id: 'ad-2', title: 'New Ad' }]);

      await useAdminStore.getState().addAd(newAdInput);
      expect(createAd).toHaveBeenCalledWith(newAdInput);
      expect(getAllAds).toHaveBeenCalled();
    });
  });

  describe('editAd', () => {
    it('updates an ad and reloads the ads list', async () => {
      (updateAd as jest.Mock).mockResolvedValueOnce(undefined);
      (getAllAds as jest.Mock).mockResolvedValueOnce([{ ...mockAd, title: 'Updated Title' }]);
      useAdminStore.setState({ ads: [mockAd] });

      await useAdminStore.getState().editAd('ad-1', { title: 'Updated Title' });

      expect(updateAd).toHaveBeenCalledWith('ad-1', { title: 'Updated Title' });
      expect(getAllAds).toHaveBeenCalled();
    });
  });

  describe('removeAd', () => {
    it('removes the ad from local state', async () => {
      (deleteAd as jest.Mock).mockResolvedValueOnce(undefined);
      useAdminStore.setState({ ads: [mockAd, { ...mockAd, id: 'ad-2' }] });

      await useAdminStore.getState().removeAd('ad-1');

      expect(deleteAd).toHaveBeenCalledWith('ad-1');
      expect(useAdminStore.getState().ads).toHaveLength(1);
      expect(useAdminStore.getState().ads[0].id).toBe('ad-2');
    });
  });

  describe('loadFacilities', () => {
    it('loads facilities by status', async () => {
      (getAllFacilitiesByStatus as jest.Mock).mockResolvedValueOnce([mockFacility]);
      await useAdminStore.getState().loadFacilities('pending');
      expect(useAdminStore.getState().facilities).toHaveLength(1);
      expect(getAllFacilitiesByStatus).toHaveBeenCalledWith('pending');
    });
  });

  describe('approve', () => {
    it('calls approveFacility and removes facility from list', async () => {
      (approveFacility as jest.Mock).mockResolvedValueOnce(undefined);
      (getPlatformStats as jest.Mock).mockResolvedValueOnce(mockStats);
      useAdminStore.setState({ facilities: [mockFacility] });

      await useAdminStore.getState().approve('facility-1');

      expect(approveFacility).toHaveBeenCalledWith('facility-1');
      expect(useAdminStore.getState().facilities).toHaveLength(0);
    });
  });

  describe('reject', () => {
    it('calls rejectFacility and removes facility from list', async () => {
      (rejectFacility as jest.Mock).mockResolvedValueOnce(undefined);
      (getPlatformStats as jest.Mock).mockResolvedValueOnce(mockStats);
      useAdminStore.setState({ facilities: [mockFacility] });

      await useAdminStore.getState().reject('facility-1');

      expect(rejectFacility).toHaveBeenCalledWith('facility-1');
      expect(useAdminStore.getState().facilities).toHaveLength(0);
    });
  });

  describe('loadEvents', () => {
    it('loads platform events', async () => {
      (getAllPlatformEvents as jest.Mock).mockResolvedValueOnce([mockEvent]);
      await useAdminStore.getState().loadEvents();
      expect(useAdminStore.getState().events).toHaveLength(1);
    });
  });

  describe('reset', () => {
    it('resets all state to initial values', () => {
      useAdminStore.setState({ stats: mockStats, ads: [mockAd], isLoadingStats: true });
      useAdminStore.getState().reset();
      const state = useAdminStore.getState();
      expect(state.stats).toBeNull();
      expect(state.ads).toEqual([]);
      expect(state.isLoadingStats).toBe(false);
    });
  });
});
