import { BookingRequest, ParticipationRequest, Request, RequestStatusType } from "@/schemas/request";
import {
  approveBookingRequest,
  getAllRequestsForFacility,
  getBookingRequestsByUser,
  getBookingRequestsForFacility,
  getParticipationRequestsByUser,
  getParticipationRequestsForFacility,
  rejectBookingRequest,
  updateRequestStatus,
} from "@/services/RequestService";
import { create } from "zustand";

interface RequestState {
  // Data
  bookingRequests: BookingRequest[];
  participationRequests: ParticipationRequest[];
  allRequests: Request[];
  userBookingRequests: BookingRequest[];
  userParticipationRequests: ParticipationRequest[];

  // Loading states
  isLoading: boolean;
  isLoadingBooking: boolean;
  isLoadingParticipation: boolean;
  isLoadingUserRequests: boolean;

  // Error states
  error: string | null;

  // Cache timestamps
  lastFetchTime: number | null;
  lastUserRequestsFetchTime: number | null;

  // Notification-driven focus (jump to a specific request from the Requests tab)
  focusedRequestId: string | null;
  requestsFocusToken: number;

  // Actions
  loadAllRequestsForFacility: (facilityId: string, forceRefresh?: boolean) => Promise<void>;
  loadBookingRequestsForFacility: (facilityId: string, forceRefresh?: boolean) => Promise<void>;
  loadParticipationRequestsForFacility: (facilityId: string, forceRefresh?: boolean) => Promise<void>;
  loadUserRequests: (userId: string, forceRefresh?: boolean) => Promise<void>;
  updateStatus: (requestId: string, status: RequestStatusType) => Promise<void>;
  approveRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
  focusRequests: (requestId?: string | null) => void;
  clearRequestsFocus: () => void;
  clearRequests: () => void;
  clearError: () => void;
  reset: () => void;
}

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

export const useRequestStore = create<RequestState>((set, get) => ({
  // Initial data state
  bookingRequests: [],
  participationRequests: [],
  allRequests: [],
  userBookingRequests: [],
  userParticipationRequests: [],

  // Initial loading states
  isLoading: false,
  isLoadingBooking: false,
  isLoadingParticipation: false,
  isLoadingUserRequests: false,

  // Initial error state
  error: null,

  // Initial cache timestamps
  lastFetchTime: null,
  lastUserRequestsFetchTime: null,

  // Initial notification-driven focus state
  focusedRequestId: null,
  requestsFocusToken: 0,

  /**
   * Load all requests (booking + participation) for a facility
   */
  loadAllRequestsForFacility: async (facilityId: string, forceRefresh = false) => {
    const state = get();

    // Check if we need to fetch (cache expired or force refresh)
    const now = Date.now();
    const isCacheValid = state.lastFetchTime && now - state.lastFetchTime < CACHE_DURATION;

    if (!forceRefresh && isCacheValid && state.allRequests.length > 0) {
      return; // Use cached data
    }

    set({ isLoading: true, error: null });

    try {
      const requests = await getAllRequestsForFacility(facilityId);

      // Separate by type
      const booking = requests.filter((r) => r.type === "booking") as BookingRequest[];
      const participation = requests.filter((r) => r.type === "participation") as ParticipationRequest[];

      set({
        allRequests: requests,
        bookingRequests: booking,
        participationRequests: participation,
        lastFetchTime: now,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      console.error("Error loading all requests:", error);
      set({
        error: error instanceof Error ? error.message : "Failed to load requests",
        isLoading: false,
      });
    }
  },

  /**
   * Load only booking requests for a facility
   */
  loadBookingRequestsForFacility: async (facilityId: string, forceRefresh = false) => {
    const state = get();

    // Check cache
    const now = Date.now();
    const isCacheValid = state.lastFetchTime && now - state.lastFetchTime < CACHE_DURATION;

    if (!forceRefresh && isCacheValid && state.bookingRequests.length > 0) {
      return;
    }

    set({ isLoadingBooking: true, error: null });

    try {
      const requests = await getBookingRequestsForFacility(facilityId);

      set({
        bookingRequests: requests,
        lastFetchTime: now,
        isLoadingBooking: false,
        error: null,
      });
    } catch (error) {
      console.error("Error loading booking requests:", error);
      set({
        error: error instanceof Error ? error.message : "Failed to load booking requests",
        isLoadingBooking: false,
      });
    }
  },

  /**
   * Load only participation requests for a facility
   */
  loadParticipationRequestsForFacility: async (facilityId: string, forceRefresh = false) => {
    const state = get();

    // Check cache
    const now = Date.now();
    const isCacheValid = state.lastFetchTime && now - state.lastFetchTime < CACHE_DURATION;

    if (!forceRefresh && isCacheValid && state.participationRequests.length > 0) {
      return;
    }

    set({ isLoadingParticipation: true, error: null });

    try {
      const requests = await getParticipationRequestsForFacility(facilityId);

      set({
        participationRequests: requests,
        lastFetchTime: now,
        isLoadingParticipation: false,
        error: null,
      });
    } catch (error) {
      console.error("Error loading participation requests:", error);
      set({
        error: error instanceof Error ? error.message : "Failed to load participation requests",
        isLoadingParticipation: false,
      });
    }
  },

  /**
   * Load all requests made by a specific user
   */
  loadUserRequests: async (userId: string, forceRefresh = false) => {
    const state = get();

    // Check cache
    const now = Date.now();
    const isCacheValid =
      state.lastUserRequestsFetchTime &&
      now - state.lastUserRequestsFetchTime < CACHE_DURATION;

    if (
      !forceRefresh &&
      isCacheValid &&
      (state.userBookingRequests.length > 0 || state.userParticipationRequests.length > 0)
    ) {
      return;
    }

    set({ isLoadingUserRequests: true, error: null });

    try {
      const [bookingRequests, participationRequests] = await Promise.all([
        getBookingRequestsByUser(userId),
        getParticipationRequestsByUser(userId),
      ]);

      set({
        userBookingRequests: bookingRequests,
        userParticipationRequests: participationRequests,
        lastUserRequestsFetchTime: now,
        isLoadingUserRequests: false,
        error: null,
      });
    } catch (error) {
      console.error("Error loading user requests:", error);
      set({
        error: error instanceof Error ? error.message : "Failed to load user requests",
        isLoadingUserRequests: false,
      });
    }
  },

  /**
   * Update the status of a request
   */
  updateStatus: async (requestId: string, status: RequestStatusType) => {
    set({ error: null });

    try {
      await updateRequestStatus(requestId, status);

      // Update local state
      const state = get();

      // Update in bookingRequests
      const updatedBookingRequests = state.bookingRequests.map((req) =>
        (req as any).id === requestId ? { ...req, status } : req
      );

      // Update in participationRequests
      const updatedParticipationRequests = state.participationRequests.map((req) =>
        (req as any).id === requestId ? { ...req, status } : req
      );

      // Update in allRequests
      const updatedAllRequests = state.allRequests.map((req) =>
        (req as any).id === requestId ? { ...req, status } : req
      );

      set({
        bookingRequests: updatedBookingRequests,
        participationRequests: updatedParticipationRequests,
        allRequests: updatedAllRequests,
        error: null,
      });
    } catch (error) {
      console.error("Error updating request status:", error);
      set({
        error: error instanceof Error ? error.message : "Failed to update request status",
      });
      throw error;
    }
  },

  /**
   * Approve a booking request: creates the event, updates status, notifies user
   */
  approveRequest: async (requestId: string) => {
    set({ error: null });
    try {
      await approveBookingRequest(requestId);

      // Update local state to reflect approval
      const state = get();
      const updateList = (list: any[]) =>
        list.map((r) => (r.id === requestId ? { ...r, status: "approved" } : r));

      set({
        bookingRequests: updateList(state.bookingRequests) as BookingRequest[],
        allRequests: updateList(state.allRequests) as Request[],
      });
    } catch (error) {
      console.error("Error approving booking request:", error);
      set({ error: error instanceof Error ? error.message : "Failed to approve request" });
      throw error;
    }
  },

  /**
   * Reject a booking request: updates status, notifies user
   */
  rejectRequest: async (requestId: string) => {
    set({ error: null });
    try {
      await rejectBookingRequest(requestId);

      const state = get();
      const updateList = (list: any[]) =>
        list.map((r) => (r.id === requestId ? { ...r, status: "rejected" } : r));

      set({
        bookingRequests: updateList(state.bookingRequests) as BookingRequest[],
        allRequests: updateList(state.allRequests) as Request[],
      });
    } catch (error) {
      console.error("Error rejecting booking request:", error);
      set({ error: error instanceof Error ? error.message : "Failed to reject request" });
      throw error;
    }
  },

  /**
   * Focus a specific request (e.g. from a notification tap) so the
   * Requests tab can filter to it, pin it to the top, and highlight it.
   * Increments a token on every call so repeat taps on the same request
   * still re-trigger the focus effect.
   */
  focusRequests: (requestId?: string | null) => {
    set((state) => ({
      focusedRequestId: requestId ?? null,
      requestsFocusToken: state.requestsFocusToken + 1,
    }));
  },

  /**
   * Clear the current focus once it has been consumed by the Requests tab.
   * Resets the token too so a later, unrelated remount of the Requests tab
   * doesn't re-trigger the booking filter/highlight from a stale token.
   */
  clearRequestsFocus: () => {
    set({ focusedRequestId: null, requestsFocusToken: 0 });
  },

  /**
   * Clear all requests from store
   */
  clearRequests: () => {
    set({
      bookingRequests: [],
      participationRequests: [],
      allRequests: [],
      userBookingRequests: [],
      userParticipationRequests: [],
      lastFetchTime: null,
      lastUserRequestsFetchTime: null,
      error: null,
      focusedRequestId: null,
      requestsFocusToken: 0,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },

  /**
   * Reset store to initial state (used during sign out)
   */
  reset: () => {
    set({
      bookingRequests: [],
      participationRequests: [],
      allRequests: [],
      userBookingRequests: [],
      userParticipationRequests: [],
      isLoading: false,
      isLoadingBooking: false,
      isLoadingParticipation: false,
      isLoadingUserRequests: false,
      error: null,
      lastFetchTime: null,
      lastUserRequestsFetchTime: null,
      focusedRequestId: null,
      requestsFocusToken: 0,
    });
  },
}));

// Selector hooks for easier component access
export const useAllRequests = () => useRequestStore((state) => state.allRequests);
export const useBookingRequests = () => useRequestStore((state) => state.bookingRequests);
export const useParticipationRequests = () => useRequestStore((state) => state.participationRequests);
export const useUserBookingRequests = () => useRequestStore((state) => state.userBookingRequests);
export const useUserParticipationRequests = () => useRequestStore((state) => state.userParticipationRequests);
export const useIsLoadingRequests = () => useRequestStore((state) => state.isLoading);
export const useIsLoadingBooking = () => useRequestStore((state) => state.isLoadingBooking);
export const useIsLoadingParticipation = () => useRequestStore((state) => state.isLoadingParticipation);
export const useIsLoadingUserRequests = () => useRequestStore((state) => state.isLoadingUserRequests);
export const useRequestError = () => useRequestStore((state) => state.error);
export const useLoadAllRequestsForFacility = () =>
  useRequestStore((state) => state.loadAllRequestsForFacility);
export const useLoadBookingRequestsForFacility = () =>
  useRequestStore((state) => state.loadBookingRequestsForFacility);
export const useLoadParticipationRequestsForFacility = () =>
  useRequestStore((state) => state.loadParticipationRequestsForFacility);
export const useLoadUserRequests = () => useRequestStore((state) => state.loadUserRequests);
export const useUpdateRequestStatus = () => useRequestStore((state) => state.updateStatus);
export const useApproveRequest = () => useRequestStore((state) => state.approveRequest);
export const useRejectRequest = () => useRequestStore((state) => state.rejectRequest);
export const useClearRequests = () => useRequestStore((state) => state.clearRequests);
export const useClearRequestError = () => useRequestStore((state) => state.clearError);
export const useFocusedRequestId = () => useRequestStore((state) => state.focusedRequestId);
export const useRequestsFocusToken = () => useRequestStore((state) => state.requestsFocusToken);
export const useFocusRequests = () => useRequestStore((state) => state.focusRequests);
export const useClearRequestsFocus = () => useRequestStore((state) => state.clearRequestsFocus);


