export const mockCurrentUser = {
  uid: 'test-uid',
  email: 'test@example.com',
  displayName: 'Test User',
  photoURL: null,
  emailVerified: true,
  metadata: {
    creationTime: 'Thu, 01 Jan 2025 00:00:00 GMT',
    lastSignInTime: 'Thu, 01 Jan 2025 00:00:00 GMT',
  },
};

export const mockAuth = {
  currentUser: mockCurrentUser,
  onAuthStateChanged: jest.fn((callback: (user: typeof mockCurrentUser | null) => void) => {
    callback(mockCurrentUser);
    return jest.fn(); // unsubscribe
  }),
  signInWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: mockCurrentUser })),
  createUserWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: mockCurrentUser })),
  signOut: jest.fn(() => Promise.resolve()),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  fetchSignInMethodsForEmail: jest.fn(() => Promise.resolve([])),
  signInWithCredential: jest.fn(() => Promise.resolve({ user: mockCurrentUser })),
};

export const getAuth = jest.fn(() => mockAuth);

export const GoogleAuthProvider = {
  credential: jest.fn(() => ({ providerId: 'google.com' })),
  PROVIDER_ID: 'google.com',
};

export const FirebaseAuthTypes = {};

export default {
  getAuth,
  GoogleAuthProvider,
  FirebaseAuthTypes,
};
