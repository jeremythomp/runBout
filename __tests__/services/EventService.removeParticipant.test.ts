/**
 * Tests removeEventParticipant authorization paths via mocked Firestore transaction.
 */

jest.mock("@/services/NotificationsService", () => ({
  createNotification: jest.fn(),
}));

const mockTransactionGet = jest.fn();
const mockTransactionUpdate = jest.fn();

jest.mock("@react-native-firebase/firestore", () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn(() => ({ path: "events/mock-id" })),
  arrayRemove: jest.fn((x: string) => ({ __remove: x })),
  serverTimestamp: jest.fn(() => ({})),
  runTransaction: jest.fn(async (_db: unknown, fn: (tx: unknown) => Promise<void>) => {
    await fn({
      get: mockTransactionGet,
      update: mockTransactionUpdate,
    });
  }),
}));

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: "host-uid" },
  })),
}));

import { getAuth } from "@react-native-firebase/auth";
import { removeEventParticipant } from "@/services/EventService";

describe("removeEventParticipant", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuth as jest.Mock).mockReturnValue({
      currentUser: { uid: "host-uid" },
    });
  });

  it("removes another participant when current user is the organiser and event is upcoming", async () => {
    mockTransactionGet.mockResolvedValue({
      exists: () => true,
      data: () => ({
        createdByUserId: "host-uid",
        participants: ["host-uid", "participant-two"],
        startsAt: new Date(Date.now() + 3600000),
      }),
    });

    await removeEventParticipant("event-1", "participant-two");

    expect(mockTransactionUpdate).toHaveBeenCalled();
  });

  it("throws when caller is not the organiser", async () => {
    (getAuth as jest.Mock).mockReturnValue({
      currentUser: { uid: "participant-two" },
    });

    mockTransactionGet.mockResolvedValue({
      exists: () => true,
      data: () => ({
        createdByUserId: "host-uid",
        participants: ["host-uid", "participant-two"],
        startsAt: new Date(Date.now() + 3600000),
      }),
    });

    await expect(
      removeEventParticipant("event-1", "participant-two")
    ).rejects.toThrow(/organiser/);

    expect(mockTransactionUpdate).not.toHaveBeenCalled();
  });

  it("throws when organiser tries to remove themselves via this API", async () => {
    mockTransactionGet.mockResolvedValue({
      exists: () => true,
      data: () => ({
        createdByUserId: "host-uid",
        participants: ["host-uid", "participant-two"],
        startsAt: new Date(Date.now() + 3600000),
      }),
    });

    await expect(
      removeEventParticipant("event-1", "host-uid")
    ).rejects.toThrow(/Leave event/);

    expect(mockTransactionUpdate).not.toHaveBeenCalled();
  });

  it("throws when event has already started", async () => {
    mockTransactionGet.mockResolvedValue({
      exists: () => true,
      data: () => ({
        createdByUserId: "host-uid",
        participants: ["host-uid", "participant-two"],
        startsAt: new Date(Date.now() - 3600000),
      }),
    });

    await expect(
      removeEventParticipant("event-1", "participant-two")
    ).rejects.toThrow(/started/);

    expect(mockTransactionUpdate).not.toHaveBeenCalled();
  });

  it("throws when no authenticated user", async () => {
    (getAuth as jest.Mock).mockReturnValueOnce({ currentUser: null });

    await expect(
      removeEventParticipant("event-1", "participant-two")
    ).rejects.toThrow(/authenticated/);
  });
});
