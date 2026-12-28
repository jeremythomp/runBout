import { useEventStore } from '@/stores/eventStore';
import { Event } from '@/services/EventService';

// Mock all EventService exports used by the store
jest.mock('@/services/EventService', () => ({
  EventService: jest.fn().mockImplementation(() => ({
    createEvent: jest.fn(),
  })),
  getUserEvents: jest.fn(),
  getUserJoinedEvents: jest.fn(),
  getPublicEvents: jest.fn(),
  getEventById: jest.fn(),
  joinEvent: jest.fn(),
  leaveEvent: jest.fn(),
  removeEventParticipant: jest.fn(),
  toggleEventLike: jest.fn(),
}));

// Mock Firebase auth for like/join features
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'test-user-id', email: 'test@example.com' },
  })),
}));

import {
  EventService,
  getUserEvents,
  getUserJoinedEvents,
  getPublicEvents,
  getEventById,
  joinEvent as joinEventService,
  leaveEvent as leaveEventService,
  removeEventParticipant as removeEventParticipantService,
  toggleEventLike as toggleEventLikeService,
} from '@/services/EventService';

const makeEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 'event-1',
  name: 'Pickup Basketball',
  type: 'basketball',
  location: { coordinates: [10.6918, -61.2225], name: 'Savannah' },
  startsAt: new Date(Date.now() + 3600000),
  endsAt: new Date(Date.now() + 7200000),
  maxParticipants: 10,
  currentParticipants: 0,
  participants: [],
  likedBy: [],
  visibility: 'Public',
  createdBy: 'user-abc',
  createdAt: new Date(),
  ...overrides,
});

describe('eventStore', () => {
  beforeEach(() => {
    useEventStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('has empty event arrays', () => {
      const state = useEventStore.getState();
      expect(state.userCreatedEvents).toEqual([]);
      expect(state.userJoinedEvents).toEqual([]);
      expect(state.communityEvents).toEqual([]);
    });

    it('has null lastCreatedEvent', () => {
      expect(useEventStore.getState().lastCreatedEvent).toBeNull();
    });

    it('has no loading states active', () => {
      const state = useEventStore.getState();
      expect(state.isCreatingEvent).toBe(false);
      expect(state.isLoadingUserCreatedEvents).toBe(false);
      expect(state.isLoadingCommunityEvents).toBe(false);
    });
  });

  describe('loadUserCreatedEvents', () => {
    it('loads events into userCreatedEvents', async () => {
      const events = [makeEvent({ id: 'e1' }), makeEvent({ id: 'e2' })];
      (getUserEvents as jest.Mock).mockResolvedValueOnce(events);

      await useEventStore.getState().loadUserCreatedEvents(true);
      expect(useEventStore.getState().userCreatedEvents).toHaveLength(2);
    });

    it('sets error on failure', async () => {
      (getUserEvents as jest.Mock).mockRejectedValueOnce(new Error('Network error'));
      await useEventStore.getState().loadUserCreatedEvents(true);
      expect(useEventStore.getState().userCreatedEventsError).toBe('Failed to load your created events');
    });

    it('skips fetch when data is fresh (no forceRefresh)', async () => {
      // Set a recent fetch timestamp
      useEventStore.setState({ lastUserCreatedEventsFetch: new Date() });
      await useEventStore.getState().loadUserCreatedEvents(false);
      expect(getUserEvents).not.toHaveBeenCalled();
    });
  });

  describe('loadCommunityEvents', () => {
    it('loads events into communityEvents', async () => {
      const events = [makeEvent({ id: 'ce1', visibility: 'Public' })];
      (getPublicEvents as jest.Mock).mockResolvedValueOnce(events);

      await useEventStore.getState().loadCommunityEvents(true);
      expect(useEventStore.getState().communityEvents).toHaveLength(1);
    });

    it('sets communityEventsError on failure', async () => {
      (getPublicEvents as jest.Mock).mockRejectedValueOnce(new Error('DB error'));
      await useEventStore.getState().loadCommunityEvents(true);
      expect(useEventStore.getState().communityEventsError).toBe('Failed to load community events');
    });
  });

  describe('createEvent', () => {
    const mockEventData = {
      name: 'New Pickup Game',
      type: 'basketball',
      location: { coordinates: [10.6918, -61.2225] as [number, number], name: 'Park' },
      startsAt: new Date(Date.now() + 3600000),
      endsAt: new Date(Date.now() + 7200000),
      maxParticipants: 8,
      visibility: 'Public' as const,
      participants: [],
    };

    it('stores lastCreatedEvent after successful creation', async () => {
      const mockCreate = jest.fn().mockResolvedValue('new-event-id');
      (EventService as jest.Mock).mockImplementation(() => ({ createEvent: mockCreate }));
      const createdEvent = makeEvent({ id: 'new-event-id', name: 'New Pickup Game' });
      (getEventById as jest.Mock).mockResolvedValueOnce(createdEvent);
      (getUserEvents as jest.Mock).mockResolvedValueOnce([createdEvent]);

      await useEventStore.getState().createEvent(mockEventData);
      expect(useEventStore.getState().lastCreatedEvent?.id).toBe('new-event-id');
    });

    it('sets createEventError on failure', async () => {
      const mockCreate = jest.fn().mockRejectedValue(new Error('Permission denied'));
      (EventService as jest.Mock).mockImplementation(() => ({ createEvent: mockCreate }));

      await expect(useEventStore.getState().createEvent(mockEventData)).rejects.toThrow();
      expect(useEventStore.getState().createEventError).toBeTruthy();
      expect(useEventStore.getState().isCreatingEvent).toBe(false);
    });
  });

  describe('updateEventLikeStatus', () => {
    it('adds userId to likedBy when isLiked is true', () => {
      const event = makeEvent({ id: 'e1', likedBy: [] });
      useEventStore.setState({ userCreatedEvents: [event] });

      useEventStore.getState().updateEventLikeStatus('e1', 'user-abc', true);
      const updated = useEventStore.getState().userCreatedEvents[0];
      expect(updated.likedBy).toContain('user-abc');
    });

    it('removes userId from likedBy when isLiked is false', () => {
      const event = makeEvent({ id: 'e1', likedBy: ['user-abc'] });
      useEventStore.setState({ userCreatedEvents: [event] });

      useEventStore.getState().updateEventLikeStatus('e1', 'user-abc', false);
      const updated = useEventStore.getState().userCreatedEvents[0];
      expect(updated.likedBy).not.toContain('user-abc');
    });
  });

  describe('isEventLiked', () => {
    it('returns true when current user has liked the event', () => {
      const event = makeEvent({ id: 'e1', likedBy: ['test-user-id'] });
      useEventStore.setState({ userCreatedEvents: [event] });
      expect(useEventStore.getState().isEventLiked('e1')).toBe(true);
    });

    it('returns false when current user has not liked the event', () => {
      const event = makeEvent({ id: 'e1', likedBy: [] });
      useEventStore.setState({ userCreatedEvents: [event] });
      expect(useEventStore.getState().isEventLiked('e1')).toBe(false);
    });
  });

  describe('toggleEventLike', () => {
    it('reverts the optimistic like when the service rejects it', async () => {
      const event = makeEvent({ id: 'e1', likedBy: [] });
      useEventStore.setState({ communityEvents: [event] });
      (toggleEventLikeService as jest.Mock).mockRejectedValueOnce(
        new Error('Only attendees can like this event')
      );

      await expect(useEventStore.getState().toggleEventLike('e1')).rejects.toThrow(
        /Only attendees/
      );

      const updated = useEventStore.getState().communityEvents[0];
      expect(updated.likedBy).not.toContain('test-user-id');
    });
  });

  describe('updateEventParticipantsForUser', () => {
    it('adds user to participants when add is true', () => {
      const event = makeEvent({ id: 'e1', participants: [] });
      useEventStore.setState({ communityEvents: [event] });

      useEventStore.getState().updateEventParticipantsForUser('e1', 'user-xyz', true);
      const updated = useEventStore.getState().communityEvents[0];
      expect(updated.participants).toContain('user-xyz');
    });

    it('removes user from participants when add is false', () => {
      const event = makeEvent({ id: 'e1', participants: ['user-xyz'] });
      useEventStore.setState({ communityEvents: [event] });

      useEventStore.getState().updateEventParticipantsForUser('e1', 'user-xyz', false);
      const updated = useEventStore.getState().communityEvents[0];
      expect(updated.participants).not.toContain('user-xyz');
    });
  });

  describe('removeEventParticipant', () => {
    it('calls removeEventParticipant service and refreshes joined/community lists', async () => {
      (removeEventParticipantService as jest.Mock).mockResolvedValue(undefined);
      (getUserJoinedEvents as jest.Mock).mockResolvedValue([]);
      (getPublicEvents as jest.Mock).mockResolvedValue([]);

      await useEventStore.getState().removeEventParticipant('e1', 'other-id');

      expect(removeEventParticipantService).toHaveBeenCalledWith('e1', 'other-id');
      expect(getUserJoinedEvents).toHaveBeenCalled();
      expect(getPublicEvents).toHaveBeenCalled();
    });

    it('reverts optimistic participant removal when service fails', async () => {
      const event = makeEvent({
        id: 'e1',
        participants: ['test-user-id', 'other-id'],
      });
      useEventStore.setState({ communityEvents: [event] });
      (removeEventParticipantService as jest.Mock).mockRejectedValueOnce(
        new Error('Only the organiser can remove attendees')
      );

      await expect(
        useEventStore.getState().removeEventParticipant('e1', 'other-id')
      ).rejects.toThrow();

      const updated = useEventStore.getState().communityEvents[0];
      expect(updated.participants).toContain('other-id');
    });
  });

  describe('clearAllErrors', () => {
    it('clears all error fields', () => {
      useEventStore.setState({
        userCreatedEventsError: 'err1',
        userJoinedEventsError: 'err2',
        communityEventsError: 'err3',
        createEventError: 'err4',
      });
      useEventStore.getState().clearAllErrors();
      const state = useEventStore.getState();
      expect(state.userCreatedEventsError).toBeNull();
      expect(state.userJoinedEventsError).toBeNull();
      expect(state.communityEventsError).toBeNull();
      expect(state.createEventError).toBeNull();
    });
  });

  describe('reset', () => {
    it('resets all state to initial values', () => {
      useEventStore.setState({
        userCreatedEvents: [makeEvent()],
        communityEvents: [makeEvent()],
        lastCreatedEvent: makeEvent(),
      });
      useEventStore.getState().reset();
      const state = useEventStore.getState();
      expect(state.userCreatedEvents).toEqual([]);
      expect(state.communityEvents).toEqual([]);
      expect(state.lastCreatedEvent).toBeNull();
    });
  });
});
