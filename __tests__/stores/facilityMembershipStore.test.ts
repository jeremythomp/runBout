jest.mock('@/services/FacilityMembershipService', () => ({
  getActiveMembershipsForUser: jest.fn(),
  getPendingInvitesForUser: jest.fn(),
}));

import {
  getActiveMembershipsForUser,
  getPendingInvitesForUser,
} from '@/services/FacilityMembershipService';
import { useFacilityMembershipStore } from '@/stores/facilityMembershipStore';

const mockGetActive = getActiveMembershipsForUser as jest.Mock;
const mockGetPending = getPendingInvitesForUser as jest.Mock;

const activeMembership = {
  id: 'fac-1_user-1',
  facilityId: 'fac-1',
  userId: 'user-1',
  role: 'admin' as const,
  status: 'active' as const,
  facilityName: 'East Arena',
  userDisplayName: 'Jane Doe',
  userEmail: 'jane@example.com',
  invitedAt: new Date(),
};

describe('facilityMembershipStore', () => {
  beforeEach(() => {
    useFacilityMembershipStore.getState().reset();
    jest.clearAllMocks();
  });

  it('loads active memberships and pending invites', async () => {
    mockGetActive.mockResolvedValueOnce([activeMembership]);
    mockGetPending.mockResolvedValueOnce([]);

    await useFacilityMembershipStore.getState().loadUserMemberships('user-1', true);

    const state = useFacilityMembershipStore.getState();
    expect(state.activeMemberships).toHaveLength(1);
    expect(state.pendingInvites).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('clears managed facility when revoked', () => {
    useFacilityMembershipStore.setState({
      activeManagedFacilityId: 'fac-1',
    });

    useFacilityMembershipStore.getState().clearActiveManagedFacilityIfRevoked('fac-1');

    expect(useFacilityMembershipStore.getState().activeManagedFacilityId).toBeNull();
  });

  it('resets managed facility when it is no longer active after reload', async () => {
    useFacilityMembershipStore.setState({
      activeManagedFacilityId: 'fac-1',
    });
    mockGetActive.mockResolvedValueOnce([]);
    mockGetPending.mockResolvedValueOnce([]);

    await useFacilityMembershipStore.getState().loadUserMemberships('user-1', true);

    expect(useFacilityMembershipStore.getState().activeManagedFacilityId).toBeNull();
  });
});
