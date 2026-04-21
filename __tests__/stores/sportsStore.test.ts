import { useSportsStore } from '@/stores/sportsStore';

// Mock asset imports so they don't fail in tests
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Basketball.png', () => 'basketball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Cricket.png', () => 'cricket-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Football.png', () => 'football-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hockey.png', () => 'hockey-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__hiking.png', () => 'hiking-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Circuit.png', () => 'circuit-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Road_Tennis.png', () => 'road-tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Pickleball.png', () => 'pickleball-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Running.png', () => 'running-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Skating.png', () => 'skating-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Tennis.png', () => 'tennis-icon');
jest.mock('@/assets/images/icons/sports/Runbout_Icons__Volleyball.png', () => 'volleyball-icon');

// Mock UserService
jest.mock('@/services/UserService', () => ({
  getUserSports: jest.fn(),
  updateUserSports: jest.fn(),
}));

import { getUserSports, updateUserSports } from '@/services/UserService';

const mockedGetUserSports = getUserSports as jest.MockedFunction<typeof getUserSports>;
const mockedUpdateUserSports = updateUserSports as jest.MockedFunction<typeof updateUserSports>;

describe('sportsStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useSportsStore.setState({
      userSportsInterests: [],
      isLoading: false,
      isUpdating: false,
      error: null,
    });
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('has 12 sports in allSports', () => {
      expect(useSportsStore.getState().allSports).toHaveLength(12);
    });

    it('includes basketball in allSports', () => {
      const sports = useSportsStore.getState().allSports;
      expect(sports.some((s) => s.id === 'basketball')).toBe(true);
    });

    it('includes all expected sports', () => {
      const sports = useSportsStore.getState().allSports;
      const ids = sports.map((s) => s.id);
      expect(ids).toContain('basketball');
      expect(ids).toContain('tennis');
      expect(ids).toContain('volleyball');
      expect(ids).toContain('running');
      expect(ids).toContain('circuit-training');
      expect(ids).toContain('road-tennis');
    });

    it('starts with empty userSportsInterests', () => {
      expect(useSportsStore.getState().userSportsInterests).toEqual([]);
    });
  });

  describe('initializeSports', () => {
    it('populates allSports with all sports', () => {
      useSportsStore.setState({ allSports: [] });
      useSportsStore.getState().initializeSports();
      expect(useSportsStore.getState().allSports).toHaveLength(12);
    });
  });

  describe('loadUserSportsInterests', () => {
    it('sets userSportsInterests from service', async () => {
      mockedGetUserSports.mockResolvedValueOnce(['basketball', 'tennis']);
      await useSportsStore.getState().loadUserSportsInterests();
      expect(useSportsStore.getState().userSportsInterests).toEqual(['basketball', 'tennis']);
    });

    it('sets isLoading to false after success', async () => {
      mockedGetUserSports.mockResolvedValueOnce(['running']);
      await useSportsStore.getState().loadUserSportsInterests();
      expect(useSportsStore.getState().isLoading).toBe(false);
    });

    it('sets error message on failure', async () => {
      mockedGetUserSports.mockRejectedValueOnce(new Error('Service error'));
      await useSportsStore.getState().loadUserSportsInterests();
      expect(useSportsStore.getState().error).toBe('Failed to load sports interests');
      expect(useSportsStore.getState().isLoading).toBe(false);
    });
  });

  describe('updateUserSportsInterests', () => {
    it('calls updateUserSports service with the provided IDs', async () => {
      mockedUpdateUserSports.mockResolvedValueOnce(undefined);
      await useSportsStore.getState().updateUserSportsInterests(['basketball', 'cricket']);
      expect(mockedUpdateUserSports).toHaveBeenCalledWith(['basketball', 'cricket']);
    });

    it('updates local state on success', async () => {
      mockedUpdateUserSports.mockResolvedValueOnce(undefined);
      await useSportsStore.getState().updateUserSportsInterests(['volleyball']);
      expect(useSportsStore.getState().userSportsInterests).toEqual(['volleyball']);
    });

    it('sets isUpdating to false after success', async () => {
      mockedUpdateUserSports.mockResolvedValueOnce(undefined);
      await useSportsStore.getState().updateUserSportsInterests([]);
      expect(useSportsStore.getState().isUpdating).toBe(false);
    });

    it('sets error and throws on failure', async () => {
      mockedUpdateUserSports.mockRejectedValueOnce(new Error('Update failed'));
      await expect(
        useSportsStore.getState().updateUserSportsInterests(['hockey'])
      ).rejects.toThrow();
      expect(useSportsStore.getState().error).toBe('Failed to update sports interests');
      expect(useSportsStore.getState().isUpdating).toBe(false);
    });
  });

  describe('toggleSportInterest', () => {
    it('adds a sport when it is not in interests', async () => {
      mockedUpdateUserSports.mockResolvedValueOnce(undefined);
      useSportsStore.setState({ userSportsInterests: ['tennis'] });
      await useSportsStore.getState().toggleSportInterest('basketball');
      expect(useSportsStore.getState().userSportsInterests).toContain('basketball');
      expect(useSportsStore.getState().userSportsInterests).toContain('tennis');
    });

    it('removes a sport when it is already in interests', async () => {
      mockedUpdateUserSports.mockResolvedValueOnce(undefined);
      useSportsStore.setState({ userSportsInterests: ['tennis', 'basketball'] });
      await useSportsStore.getState().toggleSportInterest('tennis');
      expect(useSportsStore.getState().userSportsInterests).not.toContain('tennis');
      expect(useSportsStore.getState().userSportsInterests).toContain('basketball');
    });
  });

  describe('clearError', () => {
    it('clears the error state', () => {
      useSportsStore.setState({ error: 'Some error' });
      useSportsStore.getState().clearError();
      expect(useSportsStore.getState().error).toBeNull();
    });
  });
});
