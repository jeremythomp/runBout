import { CreateEventFormData, EditEventPayload } from '@/schemas/event';
import { Event, EventService, getEventById, getPublicEvents, getUserEvents, getUserJoinedEvents, joinEvent as joinEventService, leaveEvent as leaveEventService, removeEventParticipant as removeEventParticipantService, toggleEventLike as toggleEventLikeService, updateEvent as updateEventService } from '@/services/EventService';
import { getAuth } from '@react-native-firebase/auth';
import { create } from 'zustand';

// Event store state interface
interface EventState {
  // Events data
  userCreatedEvents: Event[]; // Events created by the user
  userJoinedEvents: Event[]; // Events joined by the user
  communityEvents: Event[]; // All public events
  lastCreatedEvent: Event | null; // The most recently created event
  
  // Loading states
  isLoadingUserCreatedEvents: boolean;
  isLoadingUserJoinedEvents: boolean;
  isLoadingCommunityEvents: boolean;
  isCreatingEvent: boolean;
  isJoiningOrLeavingEvent: boolean;
  isUpdatingEvent: boolean;
  
  // Error states
  userCreatedEventsError: string | null;
  userJoinedEventsError: string | null;
  communityEventsError: string | null;
  createEventError: string | null;
  joinLeaveError: string | null;
  updateEventError: string | null;
  
  // Last fetch timestamps for caching
  lastUserCreatedEventsFetch: Date | null;
  lastUserJoinedEventsFetch: Date | null;
  lastCommunityEventsFetch: Date | null;
}

// Event store actions interface
interface EventActions {
  // Load user's created events
  loadUserCreatedEvents: (forceRefresh?: boolean) => Promise<void>;
  
  // Load user's joined events
  loadUserJoinedEvents: (forceRefresh?: boolean) => Promise<void>;
  
  // Load community events (all public events)
  loadCommunityEvents: (forceRefresh?: boolean) => Promise<void>;
  
  // Load all user events (created + joined)
  loadAllUserEvents: (forceRefresh?: boolean) => Promise<void>;
  
  // Load all events
  loadAllEvents: (forceRefresh?: boolean) => Promise<void>;
  
  // Create event
  createEvent: (eventData: CreateEventFormData) => Promise<string>;
  
  // Toggle event like (app-wide state management)
  toggleEventLike: (eventId: string) => Promise<boolean>;
  
  // Update event's likedBy in all event arrays (internal helper)
  updateEventLikeStatus: (eventId: string, userId: string, isLiked: boolean) => void;
  
  // Check if event is liked by current user
  isEventLiked: (eventId: string) => boolean;

  /** Optimistically add/remove current user from participants across cached event lists */
  updateEventParticipantsForUser: (eventId: string, userId: string, add: boolean) => void;

  joinEvent: (eventId: string) => Promise<void>;
  leaveEvent: (eventId: string) => Promise<void>;
  /** Host-only: remove another participant from an event. */
  removeEventParticipant: (eventId: string, participantId: string) => Promise<void>;
  /** Host-only: update event metadata (Firestore + attendee notifications). */
  updateEvent: (eventId: string, payload: EditEventPayload) => Promise<void>;
  clearJoinLeaveError: () => void;
  clearUpdateEventError: () => void;
  
  // Clear error states
  clearUserCreatedEventsError: () => void;
  clearUserJoinedEventsError: () => void;
  clearCommunityEventsError: () => void;
  clearCreateEventError: () => void;
  clearAllErrors: () => void;
  
  // Reset store
  reset: () => void;
}

// Complete store type
type EventStore = EventState & EventActions;

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

// Helper function to check if data needs refresh
const needsRefresh = (lastFetch: Date | null, forceRefresh: boolean = false): boolean => {
  if (forceRefresh || !lastFetch) return true;
  return Date.now() - lastFetch.getTime() > CACHE_DURATION;
};

// Create the Zustand store
export const useEventStore = create<EventStore>((set, get) => ({
  // Initial state
  userCreatedEvents: [],
  userJoinedEvents: [],
  communityEvents: [],
  lastCreatedEvent: null,
  isLoadingUserCreatedEvents: false,
  isLoadingUserJoinedEvents: false,
  isLoadingCommunityEvents: false,
  isCreatingEvent: false,
  isJoiningOrLeavingEvent: false,
  isUpdatingEvent: false,
  userCreatedEventsError: null,
  userJoinedEventsError: null,
  communityEventsError: null,
  createEventError: null,
  joinLeaveError: null,
  updateEventError: null,
  lastUserCreatedEventsFetch: null, 
  lastUserJoinedEventsFetch: null,
  lastCommunityEventsFetch: null,

  // Load user's created events
  loadUserCreatedEvents: async (forceRefresh = false) => {
    const { lastUserCreatedEventsFetch, isLoadingUserCreatedEvents } = get();
    
    // Skip if already loading or if data is fresh and not forcing refresh
    if (isLoadingUserCreatedEvents || !needsRefresh(lastUserCreatedEventsFetch, forceRefresh)) {
      return;
    }

    set({ isLoadingUserCreatedEvents: true, userCreatedEventsError: null });
    
    try {
      const events = await getUserEvents();
      set({ 
        userCreatedEvents: events,
        isLoadingUserCreatedEvents: false,
        lastUserCreatedEventsFetch: new Date(),
        userCreatedEventsError: null
      });
    } catch (error) {
      console.error('Error loading user created events:', error);
      set({ 
        userCreatedEventsError: 'Failed to load your created events',
        isLoadingUserCreatedEvents: false 
      });
    }
  },

  // Load user's joined events
  loadUserJoinedEvents: async (forceRefresh = false) => {
    const { lastUserJoinedEventsFetch, isLoadingUserJoinedEvents } = get();
    
    // Skip if already loading or if data is fresh and not forcing refresh
    if (isLoadingUserJoinedEvents || !needsRefresh(lastUserJoinedEventsFetch, forceRefresh)) {
      return;
    }

    set({ isLoadingUserJoinedEvents: true, userJoinedEventsError: null });
    
    try {
      const events = await getUserJoinedEvents();
      set({ 
        userJoinedEvents: events,
        isLoadingUserJoinedEvents: false,
        lastUserJoinedEventsFetch: new Date(),
        userJoinedEventsError: null
      });
    } catch (error) {
      console.error('Error loading user joined events:', error);
      set({ 
        userJoinedEventsError: 'Failed to load your joined events',
        isLoadingUserJoinedEvents: false 
      });
    }
  },

  // Load community events (all public events)
  loadCommunityEvents: async (forceRefresh = false) => {
    const { lastCommunityEventsFetch, isLoadingCommunityEvents } = get();
    
    // Skip if already loading or if data is fresh and not forcing refresh
    if (isLoadingCommunityEvents || !needsRefresh(lastCommunityEventsFetch, forceRefresh)) {
      return;
    }

    set({ isLoadingCommunityEvents: true, communityEventsError: null });
    
    try {
      const events = await getPublicEvents();
      set({ 
        communityEvents: events,
        isLoadingCommunityEvents: false,
        lastCommunityEventsFetch: new Date(),
        communityEventsError: null
      });
    } catch (error) {
      console.error('Error loading community events:', error);
      set({ 
        communityEventsError: 'Failed to load community events',
        isLoadingCommunityEvents: false 
      });
    }
  },

  // Load all user events (created + joined)
  loadAllUserEvents: async (forceRefresh = false) => {
    const { loadUserCreatedEvents, loadUserJoinedEvents } = get();
    
    // Load both in parallel
    await Promise.all([
      loadUserCreatedEvents(forceRefresh),
      loadUserJoinedEvents(forceRefresh)
    ]);
  },

  // Load all events
  loadAllEvents: async (forceRefresh = false) => {
    const { loadUserCreatedEvents, loadUserJoinedEvents, loadCommunityEvents } = get();
    
    // Load all in parallel
    await Promise.all([
      loadUserCreatedEvents(forceRefresh),
      loadUserJoinedEvents(forceRefresh),
      loadCommunityEvents(forceRefresh)
    ]);
  },

  // Create event
  createEvent: async (eventData: CreateEventFormData) => {
    set({ isCreatingEvent: true, createEventError: null });
    
    try {
      const eventService = new EventService();
      const eventId = await eventService.createEvent(eventData);
      
      // Fetch the created event to store it
      const createdEvent = await getEventById(eventId);
      if (createdEvent) {
        set({ lastCreatedEvent: createdEvent });
      }
      
      // Refresh user created events after successful creation
      const { loadUserCreatedEvents } = get();
      await loadUserCreatedEvents(true);
      
      set({ isCreatingEvent: false });
      return eventId;
    } catch (error) {
      console.error('EventStore: Error creating event:', error);
      
      let errorMessage = 'Failed to create event. Please try again.';
      
      // Extract more specific error messages
      if (error instanceof Error) {
        errorMessage = error.message;
        
        // Check for Firebase-specific errors
        if (error.message.includes('auth/user-not-found') || error.message.includes('auth/invalid-user-token')) {
          errorMessage = 'Authentication error. Please log out and log back in.';
        } else if (error.message.includes('firestore/permission-denied')) {
          errorMessage = 'Permission denied. You may not have permission to create events.';
        } else if (error.message.includes('firestore/unavailable')) {
          errorMessage = 'Database is temporarily unavailable. Please try again later.';
        } else if (error.message.includes('network')) {
          errorMessage = 'Network error. Please check your internet connection.';
        }
      }
      
      set({ 
        createEventError: errorMessage,
        isCreatingEvent: false 
      });
      throw error;
    }
  },

  updateEvent: async (eventId: string, payload: EditEventPayload) => {
    set({ isUpdatingEvent: true, updateEventError: null });
    try {
      await updateEventService(eventId, payload);
      const fresh = await getEventById(eventId);
      if (fresh) {
        set((state) => {
          const replace = (events: Event[]): Event[] =>
            events.map((e) => (e.id === eventId ? fresh : e));
          return {
            userCreatedEvents: replace(state.userCreatedEvents),
            userJoinedEvents: replace(state.userJoinedEvents),
            communityEvents: replace(state.communityEvents),
            lastCreatedEvent:
              state.lastCreatedEvent?.id === eventId
                ? fresh
                : state.lastCreatedEvent,
          };
        });
      }
      set({ isUpdatingEvent: false });
    } catch (error) {
      console.error('EventStore: Error updating event:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to update event';
      set({ updateEventError: message, isUpdatingEvent: false });
      throw error;
    }
  },

  clearUpdateEventError: () => {
    set({ updateEventError: null });
  },

  // Update event's likedBy in all event arrays (internal helper)
  updateEventLikeStatus: (eventId: string, userId: string, isLiked: boolean) => {
    const state = get();
    
    // Helper to update an event in an array
    const updateEventInArray = (events: Event[]): Event[] => {
      return events.map(event => {
        if (event.id === eventId) {
          const currentLikedBy = event.likedBy || [];
          const newLikedBy = isLiked
            ? currentLikedBy.includes(userId) ? currentLikedBy : [...currentLikedBy, userId]
            : currentLikedBy.filter(id => id !== userId);
          
          return {
            ...event,
            likedBy: newLikedBy,
          };
        }
        return event;
      });
    };

    set({
      userCreatedEvents: updateEventInArray(state.userCreatedEvents),
      userJoinedEvents: updateEventInArray(state.userJoinedEvents),
      communityEvents: updateEventInArray(state.communityEvents),
      // Update lastCreatedEvent if it matches
      lastCreatedEvent: state.lastCreatedEvent?.id === eventId
        ? {
            ...state.lastCreatedEvent,
            likedBy: isLiked
              ? state.lastCreatedEvent.likedBy?.includes(userId)
                ? state.lastCreatedEvent.likedBy
                : [...(state.lastCreatedEvent.likedBy || []), userId]
              : state.lastCreatedEvent.likedBy?.filter(id => id !== userId) || [],
          }
        : state.lastCreatedEvent,
    });
  },

  // Toggle event like (app-wide state management)
  toggleEventLike: async (eventId: string): Promise<boolean> => {
    let previousLikeStatus: boolean | null = null;
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        throw new Error("No authenticated user found");
      }

      const state = get();
      
      // Get current like status from any event array
      const allEvents = [...state.userCreatedEvents, ...state.userJoinedEvents, ...state.communityEvents];
      const event = allEvents.find(e => e.id === eventId) || state.lastCreatedEvent;
      const currentLikedBy = event?.likedBy || [];
      const currentIsLiked = currentLikedBy.includes(user.uid);
      previousLikeStatus = currentIsLiked;
      
      // Optimistically update the UI
      state.updateEventLikeStatus(eventId, user.uid, !currentIsLiked);
      
      // Update Firestore
      const newLikedState = await toggleEventLikeService(eventId);
      
      // If Firestore update succeeded but differs from optimistic update, sync it
      if (newLikedState !== !currentIsLiked) {
        state.updateEventLikeStatus(eventId, user.uid, newLikedState);
      }
      
      return newLikedState;
    } catch (error) {
      console.error('EventStore: Error toggling event like:', error);
      
      // Revert optimistic update on error
      const auth = getAuth();
      const user = auth.currentUser;
      if (user && previousLikeStatus !== null) {
        const state = get();
        // Revert to previous state
        state.updateEventLikeStatus(eventId, user.uid, previousLikeStatus);
      }
      
      throw error;
    }
  },

  // Check if event is liked by current user
  isEventLiked: (eventId: string): boolean => {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return false;
    }

    const state = get();
    const allEvents = [...state.userCreatedEvents, ...state.userJoinedEvents, ...state.communityEvents];
    const event = allEvents.find(e => e.id === eventId) || state.lastCreatedEvent;
    
    if (!event || !event.likedBy) {
      return false;
    }
    
    return event.likedBy.includes(user.uid);
  },

  updateEventParticipantsForUser: (eventId: string, userId: string, add: boolean) => {
    const patch = (events: Event[]): Event[] =>
      events.map((e) => {
        if (e.id !== eventId) return e;
        const p = e.participants || [];
        const next = add
          ? p.includes(userId)
            ? p
            : [...p, userId]
          : p.filter((id) => id !== userId);
        return {
          ...e,
          participants: next,
          currentParticipants: next.length,
        };
      });

    set((state) => ({
      userCreatedEvents: patch(state.userCreatedEvents),
      userJoinedEvents: patch(state.userJoinedEvents),
      communityEvents: patch(state.communityEvents),
      lastCreatedEvent:
        state.lastCreatedEvent?.id === eventId
          ? (() => {
              const e = state.lastCreatedEvent;
              const p = e.participants || [];
              const next = add
                ? p.includes(userId)
                  ? p
                  : [...p, userId]
                : p.filter((id) => id !== userId);
              return { ...e, participants: next, currentParticipants: next.length };
            })()
          : state.lastCreatedEvent,
    }));
  },

  joinEvent: async (eventId: string) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      throw new Error("No authenticated user found");
    }
    set({ isJoiningOrLeavingEvent: true, joinLeaveError: null });
    get().updateEventParticipantsForUser(eventId, user.uid, true);
    try {
      await joinEventService(eventId);
      const { loadUserJoinedEvents, loadCommunityEvents } = get();
      await Promise.all([loadUserJoinedEvents(true), loadCommunityEvents(true)]);
    } catch (error) {
      get().updateEventParticipantsForUser(eventId, user.uid, false);
      const message =
        error instanceof Error ? error.message : "Failed to join event";
      set({ joinLeaveError: message });
      throw error;
    } finally {
      set({ isJoiningOrLeavingEvent: false });
    }
  },

  leaveEvent: async (eventId: string) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      throw new Error("No authenticated user found");
    }
    set({ isJoiningOrLeavingEvent: true, joinLeaveError: null });
    get().updateEventParticipantsForUser(eventId, user.uid, false);
    try {
      await leaveEventService(eventId);
      const { loadUserJoinedEvents, loadCommunityEvents } = get();
      await Promise.all([loadUserJoinedEvents(true), loadCommunityEvents(true)]);
    } catch (error) {
      get().updateEventParticipantsForUser(eventId, user.uid, true);
      const message =
        error instanceof Error ? error.message : "Failed to leave event";
      set({ joinLeaveError: message });
      throw error;
    } finally {
      set({ isJoiningOrLeavingEvent: false });
    }
  },

  removeEventParticipant: async (eventId: string, participantId: string) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      throw new Error("No authenticated user found");
    }
    set({ isJoiningOrLeavingEvent: true, joinLeaveError: null });
    get().updateEventParticipantsForUser(eventId, participantId, false);
    try {
      await removeEventParticipantService(eventId, participantId);
      const { loadUserJoinedEvents, loadCommunityEvents } = get();
      await Promise.all([loadUserJoinedEvents(true), loadCommunityEvents(true)]);
    } catch (error) {
      get().updateEventParticipantsForUser(eventId, participantId, true);
      const message =
        error instanceof Error ? error.message : "Could not remove attendee";
      set({ joinLeaveError: message });
      throw error;
    } finally {
      set({ isJoiningOrLeavingEvent: false });
    }
  },

  clearJoinLeaveError: () => {
    set({ joinLeaveError: null });
  },

  // Clear user created events error
  clearUserCreatedEventsError: () => {
    set({ userCreatedEventsError: null });
  },

  // Clear user joined events error
  clearUserJoinedEventsError: () => {
    set({ userJoinedEventsError: null });
  },

  // Clear community events error
  clearCommunityEventsError: () => {
    set({ communityEventsError: null });
  },

  // Clear create event error
  clearCreateEventError: () => {
    set({ createEventError: null });
  },

  // Clear all errors
  clearAllErrors: () => {
    set({ 
      userCreatedEventsError: null,
      userJoinedEventsError: null,
      communityEventsError: null,
      createEventError: null,
      joinLeaveError: null,
      updateEventError: null,
    });
  },
  reset: () => {
    set({
      userCreatedEvents: [],
      userJoinedEvents: [],
      communityEvents: [],
      lastCreatedEvent: null,
      isLoadingUserCreatedEvents: false,
      isLoadingUserJoinedEvents: false,
      isLoadingCommunityEvents: false,
      isCreatingEvent: false,
      isJoiningOrLeavingEvent: false,
      isUpdatingEvent: false,
      userCreatedEventsError: null,
      userJoinedEventsError: null,
      communityEventsError: null,
      createEventError: null,
      joinLeaveError: null,
      updateEventError: null,
      lastUserCreatedEventsFetch: null,
      lastUserJoinedEventsFetch: null,
      lastCommunityEventsFetch: null,
    });
  },
}));

// Selector hooks for better performance and easier usage
export const useUserCreatedEvents = () => useEventStore(state => state.userCreatedEvents);
export const useUserJoinedEvents = () => useEventStore(state => state.userJoinedEvents);
export const useCommunityEvents = () => useEventStore(state => state.communityEvents);
export const useLastCreatedEvent = () => useEventStore(state => state.lastCreatedEvent);
export const useUserCreatedEventsLoading = () => useEventStore(state => state.isLoadingUserCreatedEvents);
export const useUserJoinedEventsLoading = () => useEventStore(state => state.isLoadingUserJoinedEvents);
export const useCommunityEventsLoading = () => useEventStore(state => state.isLoadingCommunityEvents);
export const useUserCreatedEventsError = () => useEventStore(state => state.userCreatedEventsError);
export const useUserJoinedEventsError = () => useEventStore(state => state.userJoinedEventsError);
export const useCommunityEventsError = () => useEventStore(state => state.communityEventsError);
export const useIsCreatingEvent = () => useEventStore(state => state.isCreatingEvent);
export const useCreateEventError = () => useEventStore(state => state.createEventError);

// Action hooks
export const useLoadUserCreatedEvents = () => useEventStore(state => state.loadUserCreatedEvents);
export const useLoadUserJoinedEvents = () => useEventStore(state => state.loadUserJoinedEvents);
export const useLoadCommunityEvents = () => useEventStore(state => state.loadCommunityEvents);
export const useLoadAllUserEvents = () => useEventStore(state => state.loadAllUserEvents);
export const useLoadAllEvents = () => useEventStore(state => state.loadAllEvents);
export const useClearUserCreatedEventsError = () => useEventStore(state => state.clearUserCreatedEventsError);
export const useClearUserJoinedEventsError = () => useEventStore(state => state.clearUserJoinedEventsError);
export const useClearCommunityEventsError = () => useEventStore(state => state.clearCommunityEventsError);
export const useClearCreateEventError = () => useEventStore(state => state.clearCreateEventError);
export const useClearAllEventsErrors = () => useEventStore(state => state.clearAllErrors);
export const useResetEventStore = () => useEventStore(state => state.reset);
export const useCreateEvent = () => useEventStore(state => state.createEvent);
export const useToggleEventLike = () => useEventStore(state => state.toggleEventLike);
export const useJoinEvent = () => useEventStore((state) => state.joinEvent);
export const useLeaveEvent = () => useEventStore((state) => state.leaveEvent);
export const useRemoveEventParticipant = () =>
  useEventStore((state) => state.removeEventParticipant);
export const useUpdateEvent = () => useEventStore((state) => state.updateEvent);
export const useIsUpdatingEvent = () =>
  useEventStore((state) => state.isUpdatingEvent);
export const useUpdateEventError = () =>
  useEventStore((state) => state.updateEventError);
export const useClearUpdateEventError = () =>
  useEventStore((state) => state.clearUpdateEventError);
export const useIsJoiningOrLeavingEvent = () =>
  useEventStore((state) => state.isJoiningOrLeavingEvent);
export const useJoinLeaveError = () => useEventStore((state) => state.joinLeaveError);
export const useClearJoinLeaveError = () =>
  useEventStore((state) => state.clearJoinLeaveError);
export const useUpdateEventParticipantsForUser = () =>
  useEventStore((state) => state.updateEventParticipantsForUser);

// Hook to check if event is liked by current user (subscribes to store updates)
export const useIsEventLiked = (eventId: string) => {
  return useEventStore(state => {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return false;
    }

    // Check all event arrays for the event
    const allEvents = [...state.userCreatedEvents, ...state.userJoinedEvents, ...state.communityEvents];
    const event = allEvents.find(e => e.id === eventId) || state.lastCreatedEvent;
    
    if (!event || !event.likedBy) {
      return false;
    }
    
    return event.likedBy.includes(user.uid);
  });
};

// Combined selectors for convenience
export const useAllEventsLoading = () => useEventStore(state => 
  state.isLoadingUserCreatedEvents || state.isLoadingUserJoinedEvents || state.isLoadingCommunityEvents
);

export const useAnyEventsError = () => useEventStore(state => 
  state.userCreatedEventsError || state.userJoinedEventsError || state.communityEventsError || state.createEventError
);

// Legacy selector for backward compatibility (combines created and joined events)
export const useUserEvents = () => useEventStore(state => [...state.userCreatedEvents, ...state.userJoinedEvents]);
export const useUserEventsLoading = () => useEventStore(state => 
  state.isLoadingUserCreatedEvents || state.isLoadingUserJoinedEvents
);
export const useUserEventsError = () => useEventStore(state => 
  state.userCreatedEventsError || state.userJoinedEventsError
);
export const useLoadUserEvents = () => useEventStore(state => state.loadAllUserEvents);
