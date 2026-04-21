import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import Header from '@/components/Header';
import { useNotificationStore } from '@/stores/notificationStore';
import { router } from 'expo-router';

// Mock icons
jest.mock('@/utils/icons', () => ({
  getUiIcon: jest.fn(() => 'notifications-icon'),
  getSportIcon: jest.fn(() => 'basketball-icon'),
  getIcon: jest.fn(() => 'icon'),
}));

// Mock Avatar to avoid Firebase auth in sub-component
jest.mock('@/components/Avatar', () => {
  const { View } = require('react-native');
  return () => <View testID="avatar" />;
});

// Mock NotificationsService to prevent real calls
jest.mock('@/services/NotificationsService', () => ({
  getUnreadNotificationCount: jest.fn(() => Promise.resolve(0)),
}));

describe('Header', () => {
  beforeEach(() => {
    useNotificationStore.getState().reset();
    jest.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<Header />);
    expect(screen.getByTestId('avatar')).toBeTruthy();
  });

  it('does not show badge when unreadCount is 0', () => {
    useNotificationStore.setState({ unreadCount: 0 });
    render(<Header />);
    expect(screen.queryByText('0')).toBeNull();
  });

  it('shows badge with count when unreadCount > 0', () => {
    useNotificationStore.setState({ unreadCount: 5 });
    render(<Header />);
    expect(screen.getByText('5')).toBeTruthy();
  });

  it('shows "99+" when unreadCount exceeds 99', () => {
    useNotificationStore.setState({ unreadCount: 100 });
    render(<Header />);
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('navigates to notifications when notification icon is pressed', () => {
    useNotificationStore.setState({ unreadCount: 3 });
    render(<Header />);
    // Find and press the touchable wrapping the notification icon (which shows the badge)
    const badge = screen.getByText('3');
    // Press parent touchable - find via the badge's parent
    fireEvent(badge, 'press');
    // The onPress is on the TouchableOpacity wrapping the badge; test via router
    // (fireEvent.press on a child propagates to parent TouchableOpacity)
    expect(router.push).toHaveBeenCalledWith('/(app)/notifications');
  });

  it('navigates to profile when avatar is pressed', () => {
    render(<Header />);
    fireEvent.press(screen.getByTestId('avatar'));
    expect(router.push).toHaveBeenCalledWith('/(app)/profile');
  });
});
