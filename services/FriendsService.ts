import { getAuth } from "@react-native-firebase/auth";
import {
    arrayRemove,
    arrayUnion,
    collection,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    query,
    updateDoc,
    where
} from "@react-native-firebase/firestore";
import { createNotification } from "./NotificationsService";

export interface Friend {
  id: string;
  displayName: string;
  initials: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export class FriendsService {
  private db = getFirestore();
  
  async getFriends(): Promise<Friend[]> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        return [];
      }

      // Get current user's document to access their friends array
      const userDocRef = doc(this.db, "users", currentUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        return [];
      }

      const userData = userDoc.data();
      if (!userData) {
        return [];
      }
      
      const friendIds = userData.friends || [];
      
      if (friendIds.length === 0) {
        return [];
      }

      // Fetch friend user documents
      const friends: Friend[] = [];
      
      for (const friendId of friendIds) {
        const friendDocRef = doc(this.db, "users", friendId);
        const friendDoc = await getDoc(friendDocRef);
        
        if (friendDoc.exists()) {
          const friendData = friendDoc.data();
          if (friendData) {
            if (friendData.isPlatformAdmin) {
              continue;
            }
            friends.push({
              id: friendDoc.id,
              displayName: `${friendData.firstName || ''} ${friendData.lastName || ''}`.trim() || friendData.email || 'Unknown',
              initials: this.getInitials(`${friendData.firstName || ''} ${friendData.lastName || ''}`.trim() || friendData.email || 'UN'),
              email: friendData.email || '',
              firstName: friendData.firstName,
              lastName: friendData.lastName
            });
          }
        }
      }
      
      return friends;
    } catch (error: any) {
      console.error("Error getting friends:", error);
      
      // Handle permission denied errors gracefully
      if (error.code === 'firestore/permission-denied') {
        return [];
      }
      
      // For other errors, still return empty array to prevent crashes
      return [];
    }
  }

  async addFriend(friendUserId: string): Promise<void> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        throw new Error("No authenticated user");
      }

      if (friendUserId === currentUser.uid) {
        throw new Error("Cannot add yourself as a friend");
      }

      // Check if friend user exists
      const friendDocRef = doc(this.db, "users", friendUserId);
      const friendDoc = await getDoc(friendDocRef);
      
      if (!friendDoc.exists()) {
        throw new Error("User not found");
      }

      const friendDataPreview = friendDoc.data();
      if (friendDataPreview?.isPlatformAdmin) {
        throw new Error("You cannot add the platform admin as a friend");
      }

      // Add friend to current user's friends array (Cloud Function `onUserFriendsMirror`
      // mirrors this onto the other user's document for a bidirectional link).
      const userDocRef = doc(this.db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        friends: arrayUnion(friendUserId)
      });

      // Get current user's name for the notification
      const currentUserDocRef = doc(this.db, "users", currentUser.uid);
      const currentUserDoc = await getDoc(currentUserDocRef);
      const currentUserData = currentUserDoc.exists() ? currentUserDoc.data() : null;
      
      const currentUserName = currentUserData
        ? `${currentUserData.firstName || ''} ${currentUserData.lastName || ''}`.trim() || currentUserData.email || 'Someone'
        : 'Someone';

      // Create a notification for the friend
      try {
        await createNotification(
          friendUserId,
          "friend_request",
          "New Friend Added",
          `${currentUserName} added you as a friend!`,
          undefined,
          currentUser.uid
        );
      } catch (notificationError) {
        // Don't fail the friend add if notification fails
        console.error("Error creating friend notification:", notificationError);
      }

    } catch (error: any) {
      console.error("Error adding friend:", error);
      
      if (error.code === 'firestore/permission-denied') {
        throw new Error("Permission denied. Please check your Firestore security rules.");
      }
      
      throw error;
    }
  }

  async removeFriend(friendUserId: string): Promise<void> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        throw new Error("No authenticated user");
      }

      // Remove friend from current user's friends array
      const userDocRef = doc(this.db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        friends: arrayRemove(friendUserId)
      });

    } catch (error: any) {
      console.error("Error removing friend:", error);
      
      if (error.code === 'firestore/permission-denied') {
        throw new Error("Permission denied. Please check your Firestore security rules.");
      }
      
      throw error;
    }
  }

  async searchUsersByEmail(email: string): Promise<Friend[]> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        throw new Error("No authenticated user");
      }

      const usersQuery = query(
        collection(this.db, "users"),
        where("email", "==", email.toLowerCase())
      );
      
      const querySnapshot = await getDocs(usersQuery);
      const users: Friend[] = [];
      
      querySnapshot.forEach((doc) => {
        // Don't include current user in search results
        if (doc.id !== currentUser.uid) {
          const data = doc.data();
          users.push({
            id: doc.id,
            displayName: `${data.firstName || ''} ${data.lastName || ''}`.trim() || data.email || 'Unknown',
            initials: this.getInitials(`${data.firstName || ''} ${data.lastName || ''}`.trim() || data.email || 'UN'),
            email: data.email || '',
            firstName: data.firstName,
            lastName: data.lastName
          });
        }
      });
      
      return users;
    } catch (error: any) {
      console.error("Error searching users:", error);
      return [];
    }
  }

  // This method is now deprecated in favor of using the global user store
  // Keeping for backward compatibility but the global store should be used instead
  async searchUsers(searchTerm: string): Promise<Friend[]> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        throw new Error("No authenticated user");
      }

      if (!searchTerm.trim()) {
        return [];
      }

      const searchTermLower = searchTerm.toLowerCase();
      const users: Friend[] = [];
      
      // Get current user's friends first
      const currentUserDocRef = doc(this.db, "users", currentUser.uid);
      const currentUserDoc = await getDoc(currentUserDocRef);
      
      if (!currentUserDoc.exists()) {
        return [];
      }

      const currentUserData = currentUserDoc.data();
      if (!currentUserData) {
        return [];
      }

      const friendIds = currentUserData.friends || [];
      
      // Search through current user's friends only
      // Note: This is limited to existing friends due to security rules
      // For a full search, you would need to update Firestore security rules
      for (const friendId of friendIds) {
        try {
          const friendDocRef = doc(this.db, "users", friendId);
          const friendDoc = await getDoc(friendDocRef);
          
          if (friendDoc.exists()) {
            const friendData = friendDoc.data();
            if (friendData) {
              const firstName = friendData.firstName || '';
              const lastName = friendData.lastName || '';
              const email = friendData.email || '';
              const fullName = `${firstName} ${lastName}`.trim();
              
              // Check if search term matches name or email
              const matchesName = fullName.toLowerCase().includes(searchTermLower);
              const matchesEmail = email.toLowerCase().includes(searchTermLower);
              const matchesFirstName = firstName.toLowerCase().includes(searchTermLower);
              const matchesLastName = lastName.toLowerCase().includes(searchTermLower);
              
              if (matchesName || matchesEmail || matchesFirstName || matchesLastName) {
                users.push({
                  id: friendDoc.id,
                  displayName: fullName || email || 'Unknown',
                  initials: this.getInitials(fullName || email || 'UN'),
                  email: email,
                  firstName: firstName,
                  lastName: lastName
                });
              }
            }
          }
        } catch (error) {
          // Continue with other friends even if one fails
        }
      }
      
      // Sort results: exact matches first, then partial matches
      return users.sort((a, b) => {
        const aName = a.displayName.toLowerCase();
        const bName = b.displayName.toLowerCase();
        const aEmail = a.email.toLowerCase();
        const bEmail = b.email.toLowerCase();
        
        // Check for exact matches
        const aExactName = aName === searchTermLower;
        const bExactName = bName === searchTermLower;
        const aExactEmail = aEmail === searchTermLower;
        const bExactEmail = bEmail === searchTermLower;
        
        if (aExactName && !bExactName) return -1;
        if (!aExactName && bExactName) return 1;
        if (aExactEmail && !bExactEmail) return -1;
        if (!aExactEmail && bExactEmail) return 1;
        
        // Then sort alphabetically
        return aName.localeCompare(bName);
      }).slice(0, 10); // Limit to 10 results
      
    } catch (error: any) {
      console.error("Error searching users:", error);
      return [];
    }
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
} 