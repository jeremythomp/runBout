import { useUserStore, User } from '@/stores/userStore';

// Mock Firebase auth
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'test-uid', email: 'test@example.com' },
  })),
}));

// Mock Firebase Firestore
const mockUserDoc = {
  id: 'test-uid',
  displayName: 'John Smith',
  email: 'john@example.com',
  firstName: 'John',
  lastName: 'Smith',
  isFacility: false,
  accountType: 'individual',
  isPlatformAdmin: false,
  selectedSports: ['basketball'],
  createdAt: null,
  updatedAt: null,
  initials: 'JS',
};

const mockDocs = [
  {
    id: 'user-2',
    data: () => ({
      displayName: 'Jane Doe',
      email: 'jane@example.com',
      firstName: 'Jane',
      isFacility: false,
    }),
  },
];

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
  getDoc: jest.fn(() =>
    Promise.resolve({
      exists: jest.fn(() => true),
      id: 'test-uid',
      data: () => mockUserDoc,
    })
  ),
  getDocs: jest.fn(() =>
    Promise.resolve({
      docs: mockDocs,
      forEach: jest.fn((cb: (doc: typeof mockDocs[0]) => void) => mockDocs.forEach(cb)),
      empty: false,
      size: mockDocs.length,
    })
  ),
  updateDoc: jest.fn(() => Promise.resolve()),
  query: jest.fn((...args: unknown[]) => args[0]),
  limit: jest.fn(() => ({})),
}));

import { getDoc, getDocs, updateDoc } from '@react-native-firebase/firestore';

describe('userStore', () => {
  beforeEach(() => {
    useUserStore.getState().reset();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('has null currentUser', () => {
      expect(useUserStore.getState().currentUser).toBeNull();
    });

    it('has empty allUsers array', () => {
      expect(useUserStore.getState().allUsers).toEqual([]);
    });

    it('has empty searchResults', () => {
      expect(useUserStore.getState().searchResults).toEqual([]);
    });
  });

  describe('setCurrentUser', () => {
    it('sets currentUser directly', () => {
      const user: User = {
        id: 'u1',
        displayName: 'Test User',
        initials: 'TU',
        email: 'test@example.com',
      };
      useUserStore.getState().setCurrentUser(user);
      expect(useUserStore.getState().currentUser).toEqual(user);
    });

    it('accepts null to clear currentUser', () => {
      useUserStore.setState({ currentUser: { id: 'u1', displayName: 'X', initials: 'X', email: 'x@x.com' } });
      useUserStore.getState().setCurrentUser(null);
      expect(useUserStore.getState().currentUser).toBeNull();
    });
  });

  describe('loadCurrentUser', () => {
    it('loads and sets currentUser from Firestore', async () => {
      await useUserStore.getState().loadCurrentUser(true);
      const user = useUserStore.getState().currentUser;
      expect(user).not.toBeNull();
      expect(user?.email).toBe('john@example.com');
    });

    it('sets error when Firestore throws', async () => {
      (getDoc as jest.Mock).mockRejectedValueOnce(new Error('Firestore error'));
      await useUserStore.getState().loadCurrentUser(true);
      expect(useUserStore.getState().currentUserError).toBeTruthy();
    });

    it('uses cache when data is fresh', async () => {
      useUserStore.setState({ lastCurrentUserFetch: new Date() });
      await useUserStore.getState().loadCurrentUser(false);
      expect(getDoc).not.toHaveBeenCalled();
    });
  });

  describe('loadAllUsers', () => {
    it('loads users into allUsers', async () => {
      await useUserStore.getState().loadAllUsers(true);
      expect(useUserStore.getState().allUsers.length).toBeGreaterThan(0);
    });

    it('sets error on failure', async () => {
      (getDocs as jest.Mock).mockRejectedValueOnce(new Error('Permission denied'));
      await useUserStore.getState().loadAllUsers(true);
      expect(useUserStore.getState().allUsersError).toBeTruthy();
    });
  });

  describe('searchUsers', () => {
    it('filters users by name', async () => {
      // Populate allUsers first
      useUserStore.setState({
        allUsers: [
          { id: '1', displayName: 'John Smith', initials: 'JS', email: 'john@example.com' },
          { id: '2', displayName: 'Alice Brown', initials: 'AB', email: 'alice@example.com' },
        ],
        lastAllUsersFetch: new Date(),
      });

      await useUserStore.getState().searchUsers('john');
      const results = useUserStore.getState().searchResults;
      expect(results.length).toBe(1);
      expect(results[0].displayName).toBe('John Smith');
    });

    it('is case-insensitive', async () => {
      useUserStore.setState({
        allUsers: [
          { id: '1', displayName: 'John Smith', initials: 'JS', email: 'JOHN@EXAMPLE.COM' },
        ],
        lastAllUsersFetch: new Date(),
      });

      await useUserStore.getState().searchUsers('JOHN');
      expect(useUserStore.getState().searchResults).toHaveLength(1);
    });

    it('returns empty array for no matches', async () => {
      useUserStore.setState({
        allUsers: [
          { id: '1', displayName: 'John Smith', initials: 'JS', email: 'john@example.com' },
        ],
        lastAllUsersFetch: new Date(),
      });

      await useUserStore.getState().searchUsers('zzz');
      expect(useUserStore.getState().searchResults).toHaveLength(0);
    });
  });

  describe('clearSearchResults', () => {
    it('clears the search results', () => {
      useUserStore.setState({
        searchResults: [{ id: '1', displayName: 'X', initials: 'X', email: 'x@x.com' }],
      });
      useUserStore.getState().clearSearchResults();
      expect(useUserStore.getState().searchResults).toEqual([]);
    });
  });

  describe('clearAllErrors', () => {
    it('clears all error fields', () => {
      useUserStore.setState({
        allUsersError: 'err1',
        currentUserError: 'err2',
        searchError: 'err3',
      });
      useUserStore.getState().clearAllErrors();
      const state = useUserStore.getState();
      expect(state.allUsersError).toBeNull();
      expect(state.currentUserError).toBeNull();
      expect(state.searchError).toBeNull();
    });
  });

  describe('reset', () => {
    it('resets all fields to initial values', () => {
      useUserStore.setState({
        currentUser: { id: 'u1', displayName: 'Test', initials: 'T', email: 't@t.com' },
        allUsers: [{ id: 'u2', displayName: 'Other', initials: 'O', email: 'o@o.com' }],
        allUsersError: 'error',
      });
      useUserStore.getState().reset();
      const state = useUserStore.getState();
      expect(state.currentUser).toBeNull();
      expect(state.allUsers).toEqual([]);
      expect(state.allUsersError).toBeNull();
    });
  });
});
