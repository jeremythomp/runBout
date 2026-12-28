jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'facility-1' },
  })),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'SERVER_TS'),
}));

jest.mock('@/services/NotificationsService', () => ({
  createNotification: jest.fn(),
}));

import {
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
} from '@react-native-firebase/firestore';
import { createNotification } from '@/services/NotificationsService';
import {
  acceptInvite,
  declineInvite,
  inviteFacilityAdmin,
  leaveMembership,
  membershipDocId,
  revokeMembership,
} from '@/services/FacilityMembershipService';

const mockGetDoc = getDoc as jest.Mock;
const mockSetDoc = setDoc as jest.Mock;
const mockUpdateDoc = updateDoc as jest.Mock;
const mockDeleteDoc = deleteDoc as jest.Mock;
const mockGetDocs = getDocs as jest.Mock;
const mockCreateNotification = createNotification as jest.Mock;

describe('FacilityMembershipService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const auth = require('@react-native-firebase/auth');
    auth.getAuth.mockReturnValue({ currentUser: { uid: 'facility-1' } });
  });

  describe('membershipDocId', () => {
    it('builds deterministic doc id', () => {
      expect(membershipDocId('fac-1', 'user-2')).toBe('fac-1_user-2');
    });
  });

  describe('inviteFacilityAdmin', () => {
    it('creates pending membership and notification', async () => {
      mockGetDoc
        .mockResolvedValueOnce({ exists: () => false })
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({ isFacility: true, facilityName: 'East Arena' }),
        })
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({
            firstName: 'Jane',
            lastName: 'Doe',
            email: 'jane@example.com',
          }),
        });

      await inviteFacilityAdmin('facility-1', 'user-2');

      expect(mockSetDoc).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({
          facilityId: 'facility-1',
          userId: 'user-2',
          status: 'pending',
          role: 'admin',
        })
      );
      expect(mockCreateNotification).toHaveBeenCalledWith(
        'user-2',
        'facility_admin_invite',
        expect.any(String),
        expect.stringContaining('East Arena'),
        undefined,
        'facility-1'
      );
    });

    it('rejects duplicate invite', async () => {
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ status: 'pending' }),
      });

      await expect(inviteFacilityAdmin('facility-1', 'user-2')).rejects.toThrow(
        'already has a pending or active admin invite'
      );
    });
  });

  describe('acceptInvite', () => {
    it('activates membership and notifies facility', async () => {
      const auth = require('@react-native-firebase/auth');
      auth.getAuth.mockReturnValue({ currentUser: { uid: 'user-2' } });

      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          userId: 'user-2',
          facilityId: 'facility-1',
          status: 'pending',
          userDisplayName: 'Jane Doe',
        }),
      });

      await acceptInvite('facility-1_user-2');

      expect(mockUpdateDoc).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({ status: 'active' })
      );
      expect(mockCreateNotification).toHaveBeenCalledWith(
        'facility-1',
        'facility_admin_accepted',
        expect.any(String),
        expect.stringContaining('Jane Doe'),
        undefined,
        'user-2'
      );
    });
  });

  describe('declineInvite', () => {
    it('deletes membership and notifies facility', async () => {
      const auth = require('@react-native-firebase/auth');
      auth.getAuth.mockReturnValue({ currentUser: { uid: 'user-2' } });

      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          userId: 'user-2',
          facilityId: 'facility-1',
          status: 'pending',
          userDisplayName: 'Jane Doe',
        }),
      });

      await declineInvite('facility-1_user-2');

      expect(mockDeleteDoc).toHaveBeenCalled();
      expect(mockCreateNotification).toHaveBeenCalledWith(
        'facility-1',
        'facility_admin_declined',
        expect.any(String),
        expect.stringContaining('Jane Doe'),
        undefined,
        'user-2'
      );
    });
  });

  describe('revokeMembership', () => {
    it('deletes active membership and notifies user', async () => {
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          userId: 'user-2',
          facilityId: 'facility-1',
          status: 'active',
          facilityName: 'East Arena',
        }),
      });

      await revokeMembership('facility-1_user-2');

      expect(mockDeleteDoc).toHaveBeenCalled();
      expect(mockCreateNotification).toHaveBeenCalledWith(
        'user-2',
        'facility_admin_removed',
        expect.any(String),
        expect.stringContaining('East Arena'),
        undefined,
        'facility-1'
      );
    });
  });

  describe('leaveMembership', () => {
    it('deletes membership and notifies facility', async () => {
      const auth = require('@react-native-firebase/auth');
      auth.getAuth.mockReturnValue({ currentUser: { uid: 'user-2' } });

      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          userId: 'user-2',
          facilityId: 'facility-1',
          status: 'active',
          userDisplayName: 'Jane Doe',
        }),
      });

      await leaveMembership('facility-1_user-2');

      expect(mockDeleteDoc).toHaveBeenCalled();
      expect(mockCreateNotification).toHaveBeenCalledWith(
        'facility-1',
        'facility_admin_removed',
        expect.any(String),
        expect.stringContaining('Jane Doe'),
        undefined,
        'user-2'
      );
    });
  });
});
