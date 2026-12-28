import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import EventCardMain from '@/components/EventCardMain';
import { Event } from '@/services/EventService';
import { useEventStore } from '@/stores/eventStore';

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

// Mock EventService
jest.mock('@/services/EventService', () => ({
  EventService: jest.fn(),
  getUserEvents: jest.fn(() => Promise.resolve([])),
  getUserJoinedEvents: jest.fn(() => Promise.resolve([])),
  getPublicEvents: jest.fn(() => Promise.resolve([])),
  getEventById: jest.fn(() => Promise.resolve(null)),
  toggleEventLike: jest.fn(() => Promise.resolve(true)),
}));

const makeEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 'event-1',
  name: 'Pickup Basketball',
  type: 'basketball',
  location: { coordinates: [10.6918, -61.2225], name: 'Queen\'s Park Savannah' },
  startsAt: new Date('2026-06-15T14:00:00.000Z'),
  endsAt: new Date('2026-06-15T16:00:00.000Z'),
  maxParticipants: 10,
  currentParticipants: 3,
  participants: ['user-1', 'user-2', 'user-3'],
  likedBy: [],
  visibility: 'Public',
  createdBy: 'user-abc',
  createdAt: new Date('2026-06-01T10:00:00.000Z'),
  ...overrides,
});

describe('EventCardMain', () => {
  beforeEach(() => {
    useEventStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('event name', () => {
    it('renders the event name', () => {
      render(<EventCardMain event={makeEvent()} />);
      expect(screen.getByText('Pickup Basketball')).toBeTruthy();
    });
  });

  describe('location', () => {
    it('renders the event location name', () => {
      render(<EventCardMain event={makeEvent()} />);
      expect(screen.getByText("Queen's Park Savannah")).toBeTruthy();
    });
  });

  describe('onPress', () => {
    it('calls onPress with the event when card is pressed', () => {
      const onPress = jest.fn();
      render(<EventCardMain event={makeEvent()} onPress={onPress} />);
      fireEvent.press(screen.getByText('Pickup Basketball'));
      expect(onPress).toHaveBeenCalledWith(expect.objectContaining({ id: 'event-1' }));
    });
  });

  describe('past event likes', () => {
    it('shows the like control when the current user attended', () => {
      render(
        <EventCardMain
          event={makeEvent({
            startsAt: new Date('2025-06-15T14:00:00.000Z'),
            participants: ['test-uid', 'user-2'],
          })}
          size="long"
        />
      );

      expect(screen.getByLabelText('Like event')).toBeTruthy();
    });

    it('hides the like control when the current user did not attend', () => {
      render(
        <EventCardMain
          event={makeEvent({
            startsAt: new Date('2025-06-15T14:00:00.000Z'),
            participants: ['user-2', 'user-3'],
          })}
          size="long"
        />
      );

      expect(screen.queryByLabelText('Like event')).toBeNull();
    });
  });

  describe('size variants', () => {
    it('renders without crashing in small size', () => {
      render(<EventCardMain event={makeEvent()} size="small" />);
      expect(screen.getByText('Pickup Basketball')).toBeTruthy();
    });

    it('renders without crashing in large size', () => {
      render(<EventCardMain event={makeEvent()} size="large" />);
      expect(screen.getByText('Pickup Basketball')).toBeTruthy();
    });

    it('renders without crashing in long size', () => {
      render(<EventCardMain event={makeEvent()} size="long" />);
      expect(screen.getByText('Pickup Basketball')).toBeTruthy();
    });
  });

  describe('snapshots', () => {
    it('matches snapshot for small size', () => {
      const tree = render(<EventCardMain event={makeEvent()} size="small" />).toJSON();
      expect(tree).toMatchSnapshot();
    });

    it('matches snapshot for long size', () => {
      const tree = render(<EventCardMain event={makeEvent()} size="long" />).toJSON();
      expect(tree).toMatchSnapshot();
    });
  });
});
