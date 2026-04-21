import {
  getUserFirstName,
  getUserInitials,
  getUserMemberSince,
  getTimeBasedGreeting,
  getUserWelcomeData,
} from '@/utils/userHelpers';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';

// Helper to build a mock FirebaseAuthTypes.User shape
const mockUser = (
  overrides: Partial<{
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
    metadata: { creationTime: string; lastSignInTime: string };
  }> = {}
): FirebaseAuthTypes.User => ({
  uid: 'test-uid',
  displayName: null,
  email: null,
  photoURL: null,
  emailVerified: true,
  isAnonymous: false,
  metadata: { creationTime: undefined, lastSignInTime: undefined },
  providerData: [],
  providerId: 'firebase',
  refreshToken: '',
  tenantId: null,
  delete: jest.fn(),
  getIdToken: jest.fn(),
  getIdTokenResult: jest.fn(),
  linkWithCredential: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  reload: jest.fn(),
  sendEmailVerification: jest.fn(),
  toJSON: jest.fn(),
  unlink: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
  updatePhoneNumber: jest.fn(),
  updateProfile: jest.fn(),
  verifyBeforeUpdateEmail: jest.fn(),
  ...overrides,
} as unknown as FirebaseAuthTypes.User);

// ---------------------------------------------------------------------------
// getUserInitials
// ---------------------------------------------------------------------------
describe('getUserInitials', () => {
  it('returns empty string for null user', () => {
    expect(getUserInitials(null)).toBe('');
  });

  it('returns initials from two-part display name', () => {
    expect(getUserInitials(mockUser({ displayName: 'John Smith' }))).toBe('JS');
  });

  it('returns initials from three-part display name (first + last)', () => {
    expect(getUserInitials(mockUser({ displayName: 'John Michael Smith' }))).toBe('JS');
  });

  it('returns two characters from single-word display name', () => {
    const initials = getUserInitials(mockUser({ displayName: 'John' }));
    expect(initials).toBe('JO');
  });

  it('falls back to email when no display name', () => {
    const initials = getUserInitials(mockUser({ email: 'john.smith@example.com' }));
    expect(initials).toBe('JS');
  });

  it('falls back to first two chars of email local-part when no dot', () => {
    const initials = getUserInitials(mockUser({ email: 'johnsmith@example.com' }));
    expect(initials).toBe('JO');
  });

  it('returns U when both display name and email are null', () => {
    expect(getUserInitials(mockUser())).toBe('U');
  });

  it('returns uppercase initials', () => {
    const initials = getUserInitials(mockUser({ displayName: 'alice bob' }));
    expect(initials).toBe(initials.toUpperCase());
  });
});

// ---------------------------------------------------------------------------
// getUserFirstName
// ---------------------------------------------------------------------------
describe('getUserFirstName', () => {
  it('returns "User" for null user', () => {
    expect(getUserFirstName(null)).toBe('User');
  });

  it('returns first name from display name', () => {
    expect(getUserFirstName(mockUser({ displayName: 'John Smith' }))).toBe('John');
  });

  it('returns single word from display name when no space', () => {
    expect(getUserFirstName(mockUser({ displayName: 'John' }))).toBe('John');
  });

  it('falls back to email local part when no display name', () => {
    const name = getUserFirstName(mockUser({ email: 'john.smith@example.com' }));
    expect(name).toBe('John');
  });

  it('capitalizes email-derived first name', () => {
    const name = getUserFirstName(mockUser({ email: 'alice@example.com' }));
    expect(name[0]).toBe(name[0].toUpperCase());
  });

  it('returns "User" when both display name and email are null', () => {
    expect(getUserFirstName(mockUser())).toBe('User');
  });
});

// ---------------------------------------------------------------------------
// getTimeBasedGreeting
// ---------------------------------------------------------------------------
describe('getTimeBasedGreeting', () => {
  const realDate = Date;

  afterEach(() => {
    // Restore the real Date
    global.Date = realDate;
  });

  const mockHour = (hour: number) => {
    const mockDate = new Date(2025, 0, 1, hour, 0, 0);
    jest.spyOn(global, 'Date').mockImplementation((...args: unknown[]) => {
      if (args.length === 0) return mockDate;
      return new realDate(...(args as ConstructorParameters<typeof Date>));
    });
    (global.Date as unknown as typeof Date).now = realDate.now;
  };

  it('returns "Good Morning" before noon', () => {
    mockHour(8);
    expect(getTimeBasedGreeting()).toBe('Good Morning');
  });

  it('returns "Good Morning" at midnight (hour 0)', () => {
    mockHour(0);
    expect(getTimeBasedGreeting()).toBe('Good Morning');
  });

  it('returns "Good Afternoon" at noon (hour 12)', () => {
    mockHour(12);
    expect(getTimeBasedGreeting()).toBe('Good Afternoon');
  });

  it('returns "Good Afternoon" at 3pm (hour 15)', () => {
    mockHour(15);
    expect(getTimeBasedGreeting()).toBe('Good Afternoon');
  });

  it('returns "Good Evening" at 5pm (hour 17)', () => {
    mockHour(17);
    expect(getTimeBasedGreeting()).toBe('Good Evening');
  });

  it('returns "Good Evening" at 11pm (hour 23)', () => {
    mockHour(23);
    expect(getTimeBasedGreeting()).toBe('Good Evening');
  });
});

// ---------------------------------------------------------------------------
// getUserMemberSince
// ---------------------------------------------------------------------------
describe('getUserMemberSince', () => {
  it('returns empty string for null user', () => {
    expect(getUserMemberSince(null)).toBe('');
  });

  it('returns empty string when metadata has no creationTime', () => {
    expect(getUserMemberSince(mockUser())).toBe('');
  });

  it('formats creation time as "Member since Month YYYY"', () => {
    const result = getUserMemberSince(
      mockUser({ metadata: { creationTime: 'Wed, 15 Jan 2025 12:00:00 GMT', lastSignInTime: '' } })
    );
    expect(result).toBe('Member since Jan 2025');
  });

  it('formats February 2024 correctly', () => {
    const result = getUserMemberSince(
      mockUser({ metadata: { creationTime: 'Thu, 15 Feb 2024 12:00:00 GMT', lastSignInTime: '' } })
    );
    expect(result).toBe('Member since Feb 2024');
  });
});

// ---------------------------------------------------------------------------
// getUserWelcomeData
// ---------------------------------------------------------------------------
describe('getUserWelcomeData', () => {
  it('returns all three fields', () => {
    const user = mockUser({ displayName: 'Jane Doe' });
    const data = getUserWelcomeData(user);
    expect(data).toHaveProperty('initials');
    expect(data).toHaveProperty('firstName');
    expect(data).toHaveProperty('greeting');
  });

  it('returns correct initials and firstName for a named user', () => {
    const user = mockUser({ displayName: 'Jane Doe' });
    const data = getUserWelcomeData(user);
    expect(data.initials).toBe('JD');
    expect(data.firstName).toBe('Jane');
  });

  it('handles null user gracefully', () => {
    const data = getUserWelcomeData(null);
    expect(data.initials).toBe('');
    expect(data.firstName).toBe('User');
    expect(['Good Morning', 'Good Afternoon', 'Good Evening']).toContain(data.greeting);
  });
});
