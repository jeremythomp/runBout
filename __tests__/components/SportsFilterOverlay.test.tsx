import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import SportsFilterOverlay from '@/components/SportsFilterOverlay';

// Mock all sport icon assets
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
jest.mock('@/assets/images/icons/sports/Runbout_Icons__filters.png', () => 'filters-icon');

// Mock UserService so sports store doesn't make network calls
jest.mock('@/services/UserService', () => ({
  getUserSports: jest.fn(() => Promise.resolve([])),
  updateUserSports: jest.fn(() => Promise.resolve()),
}));

// Mock the store selectors so the component sees data and renders
jest.mock('@/stores/sportsStore', () => ({
  useSportsStore: jest.fn(),
  useUserSportsInterests: jest.fn(() => ['basketball', 'football', 'tennis', 'cricket', 'running']),
  useLoadUserSportsInterests: jest.fn(() => jest.fn()),
  useSportsLoading: jest.fn(() => false),
  useInitializeSports: jest.fn(() => jest.fn()),
}));

describe('SportsFilterOverlay', () => {
  const onToggleSport = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    // Re-apply mocked return values after clearAllMocks
    const sportsStore = require('@/stores/sportsStore');
    (sportsStore.useUserSportsInterests as jest.Mock).mockReturnValue([
      'basketball', 'football', 'tennis', 'cricket', 'running',
    ]);
    (sportsStore.useLoadUserSportsInterests as jest.Mock).mockReturnValue(jest.fn());
    (sportsStore.useSportsLoading as jest.Mock).mockReturnValue(false);
    (sportsStore.useInitializeSports as jest.Mock).mockReturnValue(jest.fn());
  });

  it('renders without crashing', () => {
    render(
      <SportsFilterOverlay onToggleSport={onToggleSport} selectedSports={[]} />
    );
    expect(true).toBe(true);
  });

  it('renders sport button touchables', () => {
    const { UNSAFE_root } = render(
      <SportsFilterOverlay onToggleSport={onToggleSport} selectedSports={[]} />
    );
    const touchables = UNSAFE_root.findAllByType(require('react-native').TouchableOpacity);
    expect(touchables.length).toBeGreaterThan(0);
  });

  it('calls onToggleSport when a sport button is pressed', () => {
    const { UNSAFE_root } = render(
      <SportsFilterOverlay onToggleSport={onToggleSport} selectedSports={[]} />
    );
    const touchables = UNSAFE_root.findAllByType(require('react-native').TouchableOpacity);
    if (touchables.length > 0) {
      fireEvent.press(touchables[0]);
      expect(onToggleSport).toHaveBeenCalled();
    }
  });

  it('matches snapshot', () => {
    const tree = render(
      <SportsFilterOverlay onToggleSport={onToggleSport} selectedSports={[]} />
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
