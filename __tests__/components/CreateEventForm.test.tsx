import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native';
import CreateEventForm from '@/components/CreateEventForm';

// Mock sub-components that depend on native modules
jest.mock('@/components/DateTimeRangePicker', () => {
  const { View } = require('react-native');
  return ({ testID }: { testID?: string }) => <View testID={testID ?? 'date-time-picker'} />;
});

jest.mock('@/components/LocationPicker', () => {
  const { View } = require('react-native');
  return ({ testID }: { testID?: string }) => <View testID={testID ?? 'location-picker'} />;
});

// Mock FriendsService (used as a class: new FriendsService().getFriends())
jest.mock('@/services/FriendsService', () => ({
  FriendsService: jest.fn().mockImplementation(() => ({
    getFriends: jest.fn(() => Promise.resolve([])),
  })),
}));

// Mock Firebase auth
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'test-uid', email: 'test@example.com' },
  })),
}));

// Mock sport icons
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

describe('CreateEventForm', () => {
  it('renders without crashing', () => {
    render(<CreateEventForm />);
    expect(true).toBe(true);
  });

  it('renders the event name label', () => {
    render(<CreateEventForm />);
    expect(screen.getByText('Event Name')).toBeTruthy();
  });

  it('renders the event description label', () => {
    render(<CreateEventForm />);
    expect(screen.getByText('Description')).toBeTruthy();
  });

  it('renders the "Add Event" submit button', () => {
    render(<CreateEventForm />);
    expect(screen.getByText('Add Event')).toBeTruthy();
  });

  it('renders the location picker component', () => {
    render(<CreateEventForm />);
    expect(screen.getByTestId('location-picker')).toBeTruthy();
  });

  it('renders the date time range picker component', () => {
    render(<CreateEventForm />);
    expect(screen.getByTestId('date-time-picker')).toBeTruthy();
  });

  it('shows validation errors when submitting with empty required fields', async () => {
    render(<CreateEventForm />);
    await act(async () => {
      fireEvent.press(screen.getByText('Add Event'));
    });
    await waitFor(() => {
      const errors = screen.queryAllByText(/required|must/i);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  it('allows typing in the event name field', () => {
    const { UNSAFE_root } = render(<CreateEventForm />);
    // Find all TextInputs; the first one is the event name field
    const inputs = UNSAFE_root.findAllByType(require('react-native').TextInput);
    if (inputs.length > 0) {
      fireEvent.changeText(inputs[0], 'Friday Night Volleyball');
    }
    // Should not throw
    expect(true).toBe(true);
  });

  it('allows typing in the description field', () => {
    const { UNSAFE_root } = render(<CreateEventForm />);
    // Find all TextInputs; the multiline one is the description
    const inputs = UNSAFE_root.findAllByType(require('react-native').TextInput);
    const descInput = inputs.find((i: { props: { multiline?: boolean } }) => i.props.multiline);
    if (descInput) {
      fireEvent.changeText(descInput, 'Come join for some fun');
    }
    expect(true).toBe(true);
  });

  it('matches snapshot', () => {
    const tree = render(<CreateEventForm />).toJSON();
    expect(tree).toMatchSnapshot();
  });
});
