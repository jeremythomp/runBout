jest.mock("@/services/NotificationsService", () => ({
  createNotification: jest.fn(),
}));

const mockTransactionGet = jest.fn();
const mockTransactionUpdate = jest.fn();

jest.mock("@react-native-firebase/firestore", () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db: unknown, collectionName: string, id: string) => ({
    path: `${collectionName}/${id}`,
  })),
  addDoc: jest.fn(),
  arrayRemove: jest.fn((x: string) => ({ __remove: x })),
  arrayUnion: jest.fn((x: string) => ({ __union: x })),
  collection: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  serverTimestamp: jest.fn(() => ({})),
  Timestamp: {},
  updateDoc: jest.fn(),
  where: jest.fn(),
  runTransaction: jest.fn(async (_db: unknown, fn: (tx: unknown) => Promise<boolean>) =>
    fn({
      get: mockTransactionGet,
      update: mockTransactionUpdate,
    })
  ),
}));

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: "test-user-id" },
  })),
}));

import { toggleEventLike } from "@/services/EventService";

const eventDoc = (data: Record<string, unknown>) => ({
  exists: () => true,
  data: () => data,
});

const userDoc = () => ({
  exists: () => true,
  data: () => ({}),
});

describe("toggleEventLike", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it("throws when a non-attendee tries to like an event", async () => {
    mockTransactionGet
      .mockResolvedValueOnce(
        eventDoc({
          participants: ["other-user"],
          likedBy: [],
          endsAt: new Date("2025-06-15T16:00:00.000Z"),
        })
      )
      .mockResolvedValueOnce(userDoc());

    await expect(toggleEventLike("event-1")).rejects.toThrow(/Only attendees/);

    expect(mockTransactionUpdate).not.toHaveBeenCalled();
  });

  it("throws when an attendee tries to like an upcoming event", async () => {
    mockTransactionGet
      .mockResolvedValueOnce(
        eventDoc({
          participants: ["test-user-id"],
          likedBy: [],
          endsAt: new Date(Date.now() + 3600000),
        })
      )
      .mockResolvedValueOnce(userDoc());

    await expect(toggleEventLike("event-1")).rejects.toThrow(/past events/);

    expect(mockTransactionUpdate).not.toHaveBeenCalled();
  });

  it("allows an attendee to like an event", async () => {
    mockTransactionGet
      .mockResolvedValueOnce(
        eventDoc({
          participants: ["test-user-id"],
          likedBy: [],
          endsAt: new Date("2025-06-15T16:00:00.000Z"),
        })
      )
      .mockResolvedValueOnce(userDoc());

    await expect(toggleEventLike("event-1")).resolves.toBe(true);

    expect(mockTransactionUpdate).toHaveBeenCalledTimes(2);
  });

  it("allows an existing like to be removed even if attendance changed later", async () => {
    mockTransactionGet
      .mockResolvedValueOnce(
        eventDoc({
          participants: [],
          likedBy: ["test-user-id"],
          endsAt: new Date(Date.now() + 3600000),
        })
      )
      .mockResolvedValueOnce(userDoc());

    await expect(toggleEventLike("event-1")).resolves.toBe(false);

    expect(mockTransactionUpdate).toHaveBeenCalledTimes(2);
  });
});
