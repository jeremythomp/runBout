import { useRequestStore } from '@/stores/requestStore';

jest.mock('@/services/RequestService', () => ({
  getAllRequestsForFacility: jest.fn(),
  getBookingRequestsForFacility: jest.fn(),
  getParticipationRequestsForFacility: jest.fn(),
  getBookingRequestsByUser: jest.fn(),
  getParticipationRequestsByUser: jest.fn(),
  updateRequestStatus: jest.fn(),
  approveBookingRequest: jest.fn(),
  rejectBookingRequest: jest.fn(),
}));

import {
  getAllRequestsForFacility,
  getBookingRequestsForFacility,
  approveBookingRequest,
  rejectBookingRequest,
  updateRequestStatus,
  getBookingRequestsByUser,
  getParticipationRequestsByUser,
} from '@/services/RequestService';
import { BookingRequest, ParticipationRequest } from '@/schemas/request';

const makeBookingRequest = (id: string, status: string = 'pending'): BookingRequest => ({
  id,
  facilityId: 'facility-1',
  userId: 'user-1',
  status: status as BookingRequest['status'],
  type: 'booking',
  createdAt: new Date(),
  updatedAt: new Date(),
  eventId: 'event-1',
  eventName: 'Test Event',
  requestedDate: new Date(),
} as unknown as BookingRequest);

const makeParticipationRequest = (id: string): ParticipationRequest => ({
  id,
  facilityId: 'facility-1',
  userId: 'user-1',
  status: 'pending',
  type: 'participation',
  createdAt: new Date(),
  updatedAt: new Date(),
} as unknown as ParticipationRequest);

describe('requestStore', () => {
  beforeEach(() => {
    useRequestStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('has empty request arrays', () => {
      const state = useRequestStore.getState();
      expect(state.bookingRequests).toEqual([]);
      expect(state.participationRequests).toEqual([]);
      expect(state.allRequests).toEqual([]);
      expect(state.userBookingRequests).toEqual([]);
      expect(state.userParticipationRequests).toEqual([]);
    });

    it('has no loading states active', () => {
      const state = useRequestStore.getState();
      expect(state.isLoading).toBe(false);
      expect(state.isLoadingBooking).toBe(false);
      expect(state.isLoadingParticipation).toBe(false);
    });

    it('has null error', () => {
      expect(useRequestStore.getState().error).toBeNull();
    });
  });

  describe('loadAllRequestsForFacility', () => {
    it('splits booking and participation requests', async () => {
      const bookings = [makeBookingRequest('br-1'), makeBookingRequest('br-2')];
      const participations = [makeParticipationRequest('pr-1')];
      (getAllRequestsForFacility as jest.Mock).mockResolvedValueOnce([
        ...bookings,
        ...participations,
      ]);

      await useRequestStore.getState().loadAllRequestsForFacility('facility-1', true);

      const state = useRequestStore.getState();
      expect(state.bookingRequests).toHaveLength(2);
      expect(state.participationRequests).toHaveLength(1);
    });

    it('sets error on failure', async () => {
      (getAllRequestsForFacility as jest.Mock).mockRejectedValueOnce(new Error('DB error'));
      await useRequestStore.getState().loadAllRequestsForFacility('facility-1', true);
      expect(useRequestStore.getState().error).toBeTruthy();
    });

    it('uses cache when data is fresh and allRequests is populated', async () => {
      useRequestStore.setState({
        lastFetchTime: Date.now(),
        allRequests: [makeBookingRequest('br-cached')],
      });
      await useRequestStore.getState().loadAllRequestsForFacility('facility-1', false);
      expect(getAllRequestsForFacility).not.toHaveBeenCalled();
    });
  });

  describe('loadUserRequests', () => {
    it('loads booking and participation requests for the user', async () => {
      (getBookingRequestsByUser as jest.Mock).mockResolvedValueOnce([makeBookingRequest('ubr-1')]);
      (getParticipationRequestsByUser as jest.Mock).mockResolvedValueOnce([makeParticipationRequest('upr-1')]);

      await useRequestStore.getState().loadUserRequests('user-1', true);

      const state = useRequestStore.getState();
      expect(state.userBookingRequests).toHaveLength(1);
      expect(state.userParticipationRequests).toHaveLength(1);
    });
  });

  describe('approveRequest', () => {
    it('calls approveBookingRequest service and patches local status', async () => {
      (approveBookingRequest as jest.Mock).mockResolvedValueOnce(undefined);
      useRequestStore.setState({
        bookingRequests: [makeBookingRequest('br-1', 'pending')],
        allRequests: [makeBookingRequest('br-1', 'pending')],
      });

      await useRequestStore.getState().approveRequest('br-1');

      expect(approveBookingRequest).toHaveBeenCalledWith('br-1');
      const updated = useRequestStore.getState().bookingRequests.find((r) => r.id === 'br-1');
      expect(updated?.status).toBe('approved');
    });
  });

  describe('rejectRequest', () => {
    it('calls rejectBookingRequest service and patches local status', async () => {
      (rejectBookingRequest as jest.Mock).mockResolvedValueOnce(undefined);
      useRequestStore.setState({
        bookingRequests: [makeBookingRequest('br-2', 'pending')],
        allRequests: [makeBookingRequest('br-2', 'pending')],
      });

      await useRequestStore.getState().rejectRequest('br-2');

      expect(rejectBookingRequest).toHaveBeenCalledWith('br-2');
      const updated = useRequestStore.getState().bookingRequests.find((r) => r.id === 'br-2');
      expect(updated?.status).toBe('rejected');
    });
  });

  describe('clearRequests', () => {
    it('resets all request arrays', () => {
      useRequestStore.setState({
        bookingRequests: [makeBookingRequest('br-1')],
        participationRequests: [makeParticipationRequest('pr-1')],
      });
      useRequestStore.getState().clearRequests();
      const state = useRequestStore.getState();
      expect(state.bookingRequests).toEqual([]);
      expect(state.participationRequests).toEqual([]);
    });
  });

  describe('clearError', () => {
    it('clears the error field', () => {
      useRequestStore.setState({ error: 'Some error' });
      useRequestStore.getState().clearError();
      expect(useRequestStore.getState().error).toBeNull();
    });
  });

  describe('reset', () => {
    it('resets entire store to initial state', () => {
      useRequestStore.setState({
        bookingRequests: [makeBookingRequest('br-1')],
        error: 'error',
        isLoading: true,
      });
      useRequestStore.getState().reset();
      const state = useRequestStore.getState();
      expect(state.bookingRequests).toEqual([]);
      expect(state.error).toBeNull();
      expect(state.isLoading).toBe(false);
    });
  });
});
