import { getAuth } from "@react-native-firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import {
  isNotificationTypeEnabled,
  normalizeNotificationPreferences,
} from "@/utils/notificationPreferences";

const db = getFirestore();

/**
 * Helper function to safely convert timestamp to Date
 */
const safeToDate = (timestamp: any): Date => {
  if (!timestamp) {
    return new Date();
  }
  
  if (timestamp instanceof Date) {
    return timestamp;
  }
  
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  
  if (timestamp && typeof timestamp.toDate === 'function') {
    return timestamp.toDate();
  }
  
  if (timestamp && typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000);
  }
  
  if (typeof timestamp === 'number') {
    return new Date(timestamp);
  }
  
  return new Date();
};

export interface Notification {
  id: string;
  userId: string;
  type:
    | 'event_invitation'
    | 'event_reminder'
    | 'friend_request'
    | 'event_update'
    | 'event_cancelled'
    | 'booking_request'
    | 'booking_approved'
    | 'booking_rejected'
    | 'event_joined'
    | 'event_left'
    | 'organiser_new_event'
    | 'event_invite_accepted'
    | 'event_invite_declined'
    | 'facility_admin_invite'
    | 'facility_admin_accepted'
    | 'facility_admin_declined'
    | 'facility_admin_removed';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  relatedEventId?: string;
  relatedUserId?: string;
  relatedRequestId?: string;
}

/**
 * Get all notifications for the current user
 */
export const getUserNotifications = async (): Promise<Notification[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const notificationsRef = collection(db, "notifications");
    const userNotificationsQuery = query(
      notificationsRef,
      where("userId", "==", user.uid)
    );
    
    const querySnapshot = await getDocs(userNotificationsQuery);
    
    const notifications: Notification[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      notifications.push({
        id: doc.id,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        read: data.read || false,
        createdAt: safeToDate(data.createdAt),
        relatedEventId: data.relatedEventId,
        relatedUserId: data.relatedUserId,
        relatedRequestId: data.relatedRequestId,
      });
    });
    
    // Sort by creation date, newest first, and cap at 15
    return notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 15);
  } catch (error) {
    console.error("Error getting user notifications:", error);
    throw error;
  }
};

/**
 * Clear all notifications for the current user
 */
export const clearAllNotifications = async (): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const notificationsRef = collection(db, "notifications");
    const userNotificationsQuery = query(
      notificationsRef,
      where("userId", "==", user.uid)
    );
    
    const querySnapshot = await getDocs(userNotificationsQuery);
    
    if (querySnapshot.empty) {
      return; // No notifications to clear
    }
    
    // Use batch to delete all notifications
    const batch = writeBatch(db);
    querySnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
  } catch (error) {
    console.error("Error clearing notifications:", error);
    throw error;
  }
};

/**
 * Mark a notification as read
 */
export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const notificationRef = doc(db, "notifications", notificationId);
    const notificationDoc = await getDoc(notificationRef);
    
    if (!notificationDoc.exists()) {
      throw new Error("Notification not found");
    }
    
    const notificationData = notificationDoc.data();
    if (notificationData.userId !== user.uid) {
      throw new Error("Unauthorized: Cannot update another user's notification");
    }
    
    await updateDoc(notificationRef, {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw error;
  }
};

/**
 * Mark a notification as unread (e.g. undo accept on an invite)
 */
export const markNotificationAsUnread = async (
  notificationId: string
): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      throw new Error("No authenticated user found");
    }

    const notificationRef = doc(db, "notifications", notificationId);
    const notificationDoc = await getDoc(notificationRef);

    if (!notificationDoc.exists()) {
      throw new Error("Notification not found");
    }

    const notificationData = notificationDoc.data();
    if (notificationData.userId !== user.uid) {
      throw new Error("Unauthorized: Cannot update another user's notification");
    }

    await updateDoc(notificationRef, {
      read: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error marking notification as unread:", error);
    throw error;
  }
};

/**
 * Delete a single notification
 */
export const deleteNotification = async (notificationId: string): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const notificationRef = doc(db, "notifications", notificationId);
    const notificationDoc = await getDoc(notificationRef);
    
    if (!notificationDoc.exists()) {
      throw new Error("Notification not found");
    }
    
    const notificationData = notificationDoc.data();
    if (notificationData.userId !== user.uid) {
      throw new Error("Unauthorized: Cannot delete another user's notification");
    }
    
    await deleteDoc(notificationRef);
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
};

/**
 * Create a notification for a user
 */
export const createNotification = async (
  userId: string,
  type: Notification["type"],
  title: string,
  message: string,
  relatedEventId?: string,
  relatedUserId?: string,
  relatedRequestId?: string
): Promise<void> => {
  try {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      throw new Error("No authenticated user found");
    }

    const recipientRef = doc(db, "users", userId);
    const recipientSnap = await getDoc(recipientRef);
    const prefs = normalizeNotificationPreferences(
      recipientSnap.exists() ? recipientSnap.data()?.notificationPreferences : undefined
    );
    if (!isNotificationTypeEnabled(prefs, type)) {
      return;
    }

    const notificationsRef = collection(db, "notifications");
    
    await addDoc(notificationsRef, {
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: serverTimestamp(),
      relatedEventId: relatedEventId || null,
      relatedUserId: relatedUserId || null,
      relatedRequestId: relatedRequestId || null,
    });
  } catch (error) {
    console.error("Error creating notification:", error);
    throw error;
  }
};

/**
 * Get unread notification count for the current user
 */
export const getUnreadNotificationCount = async (): Promise<number> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return 0;
    }

    const notificationsRef = collection(db, "notifications");
    const unreadQuery = query(
      notificationsRef,
      where("userId", "==", user.uid),
      where("read", "==", false)
    );
    
    const querySnapshot = await getDocs(unreadQuery);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error getting unread notification count:", error);
    return 0;
  }
};
