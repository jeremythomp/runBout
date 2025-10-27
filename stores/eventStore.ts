import { CreateEventFormData } from '@/schemas/event';
import { Event, EventService, getEventById, getPublicEvents, getUserEvents, getUserJoinedEvents } from '@/services/EventService';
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
  
  // Error states
  userCreatedEventsError: string | null;
  userJoinedEventsError: string | null;
  communityEventsError: string | null;
  createEventError: string | null;
  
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
  userCreatedEventsError: null,
  userJoinedEventsError: null,
  communityEventsError: null,
  createEventError: null,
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
      createEventError: null
    });
  },

  // Reset store to initial state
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
      userCreatedEventsError: null,
      userJoinedEventsError: null,
      communityEventsError: null,
      createEventError: null,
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
