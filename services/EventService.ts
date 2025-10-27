import { CreateEventFormData } from "@/schemas/event";
import { getAuth } from "@react-native-firebase/auth";
import { addDoc, collection, doc, getDoc, getDocs, getFirestore, query, serverTimestamp, Timestamp, where } from "@react-native-firebase/firestore";

const db = getFirestore();

/**
 * Helper function to safely convert timestamp to Date
 * Handles ISO strings, Firestore Timestamps, and other formats
 */
const safeToDate = (timestamp: any): Date => {
  if (!timestamp) {
    return new Date();
  }
  
  // If it's already a Date object, return it
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  // If it's a string (ISO format like "2025-09-18T22:16:00.000Z"), parse it
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  
  // If it has a toDate method (Firestore Timestamp), call it
  if (timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate();
  }
  
  // If it's a timestamp object with seconds and nanoseconds
  if (timestamp && typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000);
  }
  
  // If it's a number (Unix timestamp), convert it
  if (typeof timestamp === 'number') {
    return new Date(timestamp);
  }
  
  // Fallback to current date
  console.warn('Unable to parse timestamp:', timestamp);
  return new Date();
};

export interface EventLocation {
  coordinates: [number, number]; // [latitude, longitude]
  name: string;
  address?: string;
}

export interface Event {
  id: string;
  name: string;
  type: string;
  location: EventLocation;
  startsAt: Date;
  endsAt: Date;
  description?: string;
  maxParticipants: number;
  visibility: "Public" | "Private";
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  currentParticipants?: number;
  participants?: string[];
}

/**
 * Get all public events from Firestore
 */
export const getPublicEvents = async (): Promise<Event[]> => {
  try {
    const eventsRef = collection(db, "events");
    const publicEventsQuery = query(eventsRef, where("visibility", "==", "Public"));
    
    const querySnapshot = await getDocs(publicEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      


      events.push({
        id: doc.id,
        name: data.name,
        type: data.type,
        location: data.location,
        startsAt: safeToDate(data.startsAt),
        endsAt: safeToDate(data.endsAt),
        description: data.description,
        maxParticipants: data.maxParticipants,
        visibility: data.visibility,
        createdByUserId: data.createdByUserId,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        currentParticipants: data.participants?.length || 0,
        participants: data.participants || [],
      });
    });
    
    return events;
  } catch (error) {
    console.error("Error getting public events:", error);
    throw error;
  }
};

/**
 * Get events created by the current user
 */
export const getUserEvents = async (): Promise<Event[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const eventsRef = collection(db, "events");
    const userEventsQuery = query(eventsRef, where("createdByUserId", "==", user.uid));
    
    const querySnapshot = await getDocs(userEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      events.push({
        id: doc.id,
        name: data.name,
        type: data.type,
        location: data.location,
        startsAt: safeToDate(data.startsAt),
        endsAt: safeToDate(data.endsAt),
        description: data.description,
        maxParticipants: data.maxParticipants,
        visibility: data.visibility,
        createdByUserId: data.createdByUserId,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        currentParticipants: data.participants?.length || 0,
        participants: data.participants || [],
      });
    });
    
    return events;
  } catch (error) {
    console.error("Error getting user events:", error);
    throw error;
  }
};

/**
 * Get events that the user has joined
 */
export const getUserJoinedEvents = async (): Promise<Event[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const eventsRef = collection(db, "events");
    const joinedEventsQuery = query(eventsRef, where("participants", "array-contains", user.uid));
    
    const querySnapshot = await getDocs(joinedEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      events.push({
        id: doc.id,
        name: data.name,
        type: data.type,
        location: data.location,
        startsAt: safeToDate(data.startsAt),
        endsAt: safeToDate(data.endsAt),
        description: data.description,
        maxParticipants: data.maxParticipants,
        visibility: data.visibility,
        createdByUserId: data.createdByUserId,
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        currentParticipants: data.participants?.length || 0,
        participants: data.participants || [],
      });
    });
    
    return events;
  } catch (error) {
    console.error("Error getting user joined events:", error);
    throw error;
  }
};

/**
 * Get all events (created by user + joined by user) - for "Your Events" tab
 */
export const getAllUserEvents = async (): Promise<Event[]> => {
  try {
    const [createdEvents, joinedEvents] = await Promise.all([
      getUserEvents(),
      getUserJoinedEvents()
    ]);
    
    // Combine and deduplicate events
    const eventMap = new Map<string, Event>();
    
    [...createdEvents, ...joinedEvents].forEach(event => {
      eventMap.set(event.id, event);
    });
    
    return Array.from(eventMap.values());
  } catch (error) {
    console.error("Error getting all user events:", error);
    throw error;
  }
};

/**
 * Get community events based on user's sports interests
 */
export const getCommunityEventsBySports = async (userSports: string[]): Promise<Event[]> => {
  try {
    if (!userSports || userSports.length === 0) {
      return [];
    }

    const eventsRef = collection(db, "events");
    const publicEventsQuery = query(eventsRef, where("visibility", "==", "Public"));
    
    const querySnapshot = await getDocs(publicEventsQuery);
    
    const events: Event[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Only include events that match user's sports interests
      if (userSports.includes(data.type)) {
        events.push({
          id: doc.id,
          name: data.name,
          type: data.type,
          location: data.location,
          startsAt: safeToDate(data.startsAt),
          endsAt: safeToDate(data.endsAt),
          description: data.description,
          maxParticipants: data.maxParticipants,
          visibility: data.visibility,
          createdByUserId: data.createdByUserId,
          createdAt: safeToDate(data.createdAt),
          updatedAt: safeToDate(data.updatedAt),
          currentParticipants: data.participants?.length || 0,
          participants: data.participants || [],
        });
      }
    });
    
    return events;
  } catch (error) {
    console.error("Error getting community events by sports:", error);
    throw error;
  }
};

/**
 * Get a single event by ID from Firestore
 */
export const getEventById = async (eventId: string): Promise<Event | null> => {
  try {
    const eventRef = doc(db, "events", eventId);
    const eventSnap = await getDoc(eventRef);
    
    if (!eventSnap.exists()) {
      return null;
    }
    
    const data = eventSnap.data();
    if (!data) {
      return null;
    }
    
    return {
      id: eventSnap.id,
      name: data.name,
      type: data.type,
      location: data.location,
      startsAt: safeToDate(data.startsAt),
      endsAt: safeToDate(data.endsAt),
      description: data.description,
      maxParticipants: data.maxParticipants,
      visibility: data.visibility,
      createdByUserId: data.createdByUserId,
      createdAt: safeToDate(data.createdAt),
      updatedAt: safeToDate(data.updatedAt),
      currentParticipants: data.participants?.length || 0,
      participants: data.participants || [],
    };
  } catch (error) {
    console.error("Error getting event by ID:", error);
    throw error;
  }
};

/**
 * EventService class for managing event operations
 */
export class EventService {
  /**
   * Create a new event
   */
  async createEvent(eventData: CreateEventFormData): Promise<string> {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (!user) {
        throw new Error("No authenticated user found");
      }

      const eventsRef = collection(db, "events");
      
      const eventDoc = {
        name: eventData.name,
        type: eventData.type,
        location: eventData.location,
        startsAt: Timestamp.fromDate(new Date(eventData.startsAt)),
        endsAt: Timestamp.fromDate(new Date(eventData.endsAt)),
        description: eventData.description || "",
        maxParticipants: eventData.maxParticipants,
        visibility: eventData.visibility,
        participants: eventData.participants || [],
        createdByUserId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(eventsRef, eventDoc);
      return docRef.id;
    } catch (error) {
      console.error("Error creating event:", error);
      throw error;
    }
  }
}
