/**
 * Tests that createBookingRequest wires the newly created request id through
 * to the facility notification, so tapping the notification can jump
 * straight to the specific request.
 */

jest.mock("@/services/EventService", () => ({
  createEventForUser: jest.fn(),
}));

jest.mock("@/services/NotificationsService", () => ({
  createNotification: jest.fn(),
}));

const mockGetDocs = jest.fn();
const mockAddDoc = jest.fn();

jest.mock("@react-native-firebase/firestore", () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn((_db: unknown, name: string) => ({ __name: name })),
  doc: jest.fn((_db: unknown, ...path: string[]) => ({ __path: path })),
  getDoc: jest.fn(),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
  query: jest.fn((...args: unknown[]) => args),
  where: jest.fn((...args: unknown[]) => args),
  serverTimestamp: jest.fn(() => ({ __serverTimestamp: true })),
  updateDoc: jest.fn(),
  Timestamp: {
    fromDate: jest.fn((d: Date) => ({ __timestamp: d.toISOString() })),
  },
}));

import { createBookingRequest } from "@/services/RequestService";
import { createNotification } from "@/services/NotificationsService";
import { CreateBookingRequest } from "@/schemas/request";

const buildRequestData = (): CreateBookingRequest => ({
  userId: "user-1",
  facilityId: "facility-1",
  eventDetails: {
    name: "Test cricket",
    type: "Cricket",
    description: "",
    maxParticipants: 10,
    location: { coordinates: [0, 0], name: "Field", address: "123 Main St" },
    startsAt: new Date(Date.now() + 3600 * 1000),
    endsAt: new Date(Date.now() + 2 * 3600 * 1000),
    participants: [],
    visibility: "Public",
  },
  requestedDate: new Date(),
  requestedStartTime: new Date(Date.now() + 3600 * 1000),
  requestedEndTime: new Date(Date.now() + 2 * 3600 * 1000),
  fieldType: "Basketball court",
  message: "",
});

describe("createBookingRequest", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // No existing events/requests, so the overlap pre-check always passes.
    mockGetDocs.mockResolvedValue({ forEach: jest.fn() });
    mockAddDoc.mockResolvedValue({ id: "request-123" });
  });

  it("notifies the facility with the new request id as relatedRequestId", async () => {
    const result = await createBookingRequest(buildRequestData());

    expect(result.id).toBe("request-123");
    expect(createNotification).toHaveBeenCalledWith(
      "facility-1",
      "booking_request",
      "New Booking Request",
      expect.stringContaining("Test cricket"),
      undefined,
      "user-1",
      "request-123"
    );
  });

  it("still returns the confirmation number even if the notification fails", async () => {
    (createNotification as jest.Mock).mockRejectedValueOnce(new Error("notify failed"));

    const result = await createBookingRequest(buildRequestData());

    expect(result.id).toBe("request-123");
    expect(result.confirmationNumber).toMatch(/^RB-/);
  });

  it("persists the selected fieldType on the request document", async () => {
    await createBookingRequest(buildRequestData());

    expect(mockAddDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fieldType: "Basketball court" })
    );
  });

  it("writes an empty string when no fieldType was selected", async () => {
    const { fieldType, ...withoutFieldType } = buildRequestData();
    await createBookingRequest(withoutFieldType);

    expect(mockAddDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fieldType: "" })
    );
  });
});
