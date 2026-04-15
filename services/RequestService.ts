import {
  BookingRequest,
  CreateBookingRequest,
  CreateParticipationRequest,
  ParticipationRequest,
  Request,
  RequestStatusType,
} from "@/schemas/request";
import { createEventForUser } from "@/services/EventService";
import { createNotification } from "@/services/NotificationsService";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "@react-native-firebase/firestore";

const db = getFirestore();

/**
 * Helper function to safely convert Firestore Timestamp to Date
 */
const safeToDate = (timestamp: any): Date => {
  if (!timestamp) return new Date();
  if (timestamp instanceof Date) return timestamp;
  if (timestamp?.toDate && typeof timestamp.toDate === "function") {
    return timestamp.toDate();
  }
  if (timestamp?.seconds) {
    return new Date(timestamp.seconds * 1000);
  }
  return new Date();
};

/**
 * Create a new booking request.
 * Stores the full event payload so the event can be created on approval.
 * After writing, sends a booking_request notification to the facility account.
 */
export const createBookingRequest = async (
  requestData: CreateBookingRequest
): Promise<string> => {
  try {
    const requestsRef = collection(db, "requests");

    const requestDoc = {
      type: "booking",
      userId: requestData.userId,
      facilityId: requestData.facilityId,
      eventDetails: {
        name: requestData.eventDetails.name,
        type: requestData.eventDetails.type,
        description: requestData.eventDetails.description || "",
        maxParticipants: requestData.eventDetails.maxParticipants,
        location: requestData.eventDetails.location,
        startsAt: Timestamp.fromDate(new Date(requestData.eventDetails.startsAt)),
        endsAt: Timestamp.fromDate(new Date(requestData.eventDetails.endsAt)),
        participants: requestData.eventDetails.participants || [],
        visibility: requestData.eventDetails.visibility,
      },
      requestedDate: Timestamp.fromDate(new Date(requestData.requestedDate)),
      requestedStartTime: Timestamp.fromDate(new Date(requestData.requestedStartTime)),
      requestedEndTime: Timestamp.fromDate(new Date(requestData.requestedEndTime)),
      status: "pending",
      message: requestData.message || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(requestsRef, requestDoc);

    // Notify the facility that a new booking request has arrived
    try {
      await createNotification(
        requestData.facilityId,
        "booking_request",
        "New Booking Request",
        `A new booking request for "${requestData.eventDetails.name}" has been submitted and is awaiting your approval.`,
        undefined,
        requestData.userId
      );
    } catch (notificationError) {
      console.error("Error sending booking_request notification:", notificationError);
    }

    return docRef.id;
  } catch (error) {
    console.error("Error creating booking request:", error);
    throw error;
  }
};

/**
 * Create a new participation request
 */
export const createParticipationRequest = async (
  requestData: CreateParticipationRequest
): Promise<string> => {
  try {
    const requestsRef = collection(db, "requests");

    const requestDoc = {
      type: "participation",
      userId: requestData.userId,
      facilityId: requestData.facilityId,
      eventId: requestData.eventId,
      status: "pending",
      message: requestData.message || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(requestsRef, requestDoc);
    return docRef.id;
  } catch (error) {
    console.error("Error creating participation request:", error);
    throw error;
  }
};

/**
 * Get all booking requests for a facility
 */
export const getBookingRequestsForFacility = async (
  facilityId: string
): Promise<BookingRequest[]> => {
  try {
    const requestsRef = collection(db, "requests");
    const bookingQuery = query(
      requestsRef,
      where("facilityId", "==", facilityId),
      where("type", "==", "booking")
    );

    const querySnapshot = await getDocs(bookingQuery);

    const requests: BookingRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        type: "booking",
        userId: data.userId,
        facilityId: data.facilityId,
        eventDetails: data.eventDetails,
        requestedDate: safeToDate(data.requestedDate),
        requestedStartTime: safeToDate(data.requestedStartTime),
        requestedEndTime: safeToDate(data.requestedEndTime),
        status: data.status,
        message: data.message,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      } as BookingRequest);
    });

    return requests;
  } catch (error) {
    console.error("Error getting booking requests:", error);
    throw error;
  }
};

/**
 * Get all participation requests for a facility
 */
export const getParticipationRequestsForFacility = async (
  facilityId: string
): Promise<ParticipationRequest[]> => {
  try {
    const requestsRef = collection(db, "requests");
    const participationQuery = query(
      requestsRef,
      where("facilityId", "==", facilityId),
      where("type", "==", "participation")
    );

    const querySnapshot = await getDocs(participationQuery);

    const requests: ParticipationRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        type: "participation",
        userId: data.userId,
        facilityId: data.facilityId,
        eventId: data.eventId,
        status: data.status,
        message: data.message,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      } as ParticipationRequest);
    });

    return requests;
  } catch (error) {
    console.error("Error getting participation requests:", error);
    throw error;
  }
};

/**
 * Get all requests for a facility (both booking and participation)
 */
export const getAllRequestsForFacility = async (
  facilityId: string
): Promise<Request[]> => {
  try {
    const requestsRef = collection(db, "requests");
    const allRequestsQuery = query(requestsRef, where("facilityId", "==", facilityId));

    const querySnapshot = await getDocs(allRequestsQuery);

    const requests: Request[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      if (data.type === "booking") {
        requests.push({
          id: doc.id,
          type: "booking",
          userId: data.userId,
          facilityId: data.facilityId,
          eventDetails: data.eventDetails,
          requestedDate: safeToDate(data.requestedDate),
          requestedStartTime: safeToDate(data.requestedStartTime),
          requestedEndTime: safeToDate(data.requestedEndTime),
          status: data.status,
          message: data.message,
          createdAt: safeToDate(data.createdAt),
          updatedAt: safeToDate(data.updatedAt),
        } as BookingRequest);
      } else if (data.type === "participation") {
        requests.push({
          id: doc.id,
          type: "participation",
          userId: data.userId,
          facilityId: data.facilityId,
          eventId: data.eventId,
          status: data.status,
          message: data.message,
          createdAt: safeToDate(data.createdAt),
          updatedAt: safeToDate(data.updatedAt),
        } as ParticipationRequest);
      }
    });

    return requests;
  } catch (error) {
    console.error("Error getting all requests:", error);
    throw error;
  }
};

/**
 * Update the status of a request
 */
export const updateRequestStatus = async (
  requestId: string,
  status: RequestStatusType
): Promise<void> => {
  try {
    const requestRef = doc(db, "requests", requestId);
    await updateDoc(requestRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating request status:", error);
    throw error;
  }
};

/**
 * Get booking requests made by a specific user
 */
export const getBookingRequestsByUser = async (
  userId: string
): Promise<BookingRequest[]> => {
  try {
    const requestsRef = collection(db, "requests");
    const userBookingQuery = query(
      requestsRef,
      where("userId", "==", userId),
      where("type", "==", "booking")
    );

    const querySnapshot = await getDocs(userBookingQuery);

    const requests: BookingRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        type: "booking",
        userId: data.userId,
        facilityId: data.facilityId,
        eventDetails: data.eventDetails,
        requestedDate: safeToDate(data.requestedDate),
        requestedStartTime: safeToDate(data.requestedStartTime),
        requestedEndTime: safeToDate(data.requestedEndTime),
        status: data.status,
        message: data.message,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      } as BookingRequest);
    });

    return requests;
  } catch (error) {
    console.error("Error getting user booking requests:", error);
    throw error;
  }
};

/**
 * Get participation requests made by a specific user
 */
export const getParticipationRequestsByUser = async (
  userId: string
): Promise<ParticipationRequest[]> => {
  try {
    const requestsRef = collection(db, "requests");
    const userParticipationQuery = query(
      requestsRef,
      where("userId", "==", userId),
      where("type", "==", "participation")
    );

    const querySnapshot = await getDocs(userParticipationQuery);

    const requests: ParticipationRequest[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        type: "participation",
        userId: data.userId,
        facilityId: data.facilityId,
        eventId: data.eventId,
        status: data.status,
        message: data.message,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      } as ParticipationRequest);
    });

    return requests;
  } catch (error) {
    console.error("Error getting user participation requests:", error);
    throw error;
  }
};

/**
 * Approve a booking request.
 * Creates the event from the stored payload, updates the request status,
 * and notifies the requesting user.
 */
export const approveBookingRequest = async (requestId: string): Promise<void> => {
  try {
    const requestRef = doc(db, "requests", requestId);
    const requestSnap = await getDoc(requestRef);

    if (!requestSnap.exists()) {
      throw new Error("Booking request not found");
    }

    // exists() has been verified above; non-null assertion is safe here
    const data = requestSnap.data()!;

    // Build event data from stored request details
    const eventData = {
      name: data.eventDetails.name,
      type: data.eventDetails.type,
      description: data.eventDetails.description || "",
      maxParticipants: data.eventDetails.maxParticipants,
      location: data.eventDetails.location,
      startsAt: safeToDate(data.eventDetails.startsAt),
      endsAt: safeToDate(data.eventDetails.endsAt),
      participants: data.eventDetails.participants || [],
      visibility: data.eventDetails.visibility as "Public" | "Private",
      facilityId: data.facilityId as string,
    };

    // Create the event with the original requesting user as owner
    const eventId = await createEventForUser(eventData, data.userId);

    // Update request to approved and record the new event ID
    await updateDoc(requestRef, {
      status: "approved",
      eventId,
      updatedAt: serverTimestamp(),
    });

    // Notify the requesting user that their booking was approved
    try {
      await createNotification(
        data.userId,
        "booking_approved",
        "Booking Approved",
        `Your booking request for "${data.eventDetails.name}" has been approved! Your event is now live.`,
        eventId,
        data.facilityId
      );
    } catch (notificationError) {
      console.error("Error sending booking_approved notification:", notificationError);
    }
  } catch (error) {
    console.error("Error approving booking request:", error);
    throw error;
  }
};

/**
 * Reject a booking request.
 * Updates the request status and notifies the requesting user.
 */
export const rejectBookingRequest = async (requestId: string): Promise<void> => {
  try {
    const requestRef = doc(db, "requests", requestId);
    const requestSnap = await getDoc(requestRef);

    if (!requestSnap.exists()) {
      throw new Error("Booking request not found");
    }

    // exists() has been verified above; non-null assertion is safe here
    const data = requestSnap.data()!;

    await updateDoc(requestRef, {
      status: "rejected",
      updatedAt: serverTimestamp(),
    });

    // Notify the requesting user that their booking was rejected
    try {
      await createNotification(
        data.userId,
        "booking_rejected",
        "Booking Request Declined",
        `Your booking request for "${data.eventDetails.name}" was not approved by the facility.`,
        undefined,
        data.facilityId
      );
    } catch (notificationError) {
      console.error("Error sending booking_rejected notification:", notificationError);
    }
  } catch (error) {
    console.error("Error rejecting booking request:", error);
    throw error;
  }
};

