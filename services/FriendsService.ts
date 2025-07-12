import { getAuth } from "@react-native-firebase/auth";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    getFirestore,
    query,
    where
} from "@react-native-firebase/firestore";

export interface Friend {
  id: string;
  displayName: string;
  initials: string;
  email: string;
  addedDate: string;
}

export class FriendsService {
  private db = getFirestore();
  
  async getFriends(): Promise<Friend[]> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        console.log("No authenticated user found");
        return [];
      }

      const friendsQuery = query(
        collection(this.db, "friends"),
        where("userId", "==", currentUser.uid)
      );
      
      const querySnapshot = await getDocs(friendsQuery);
      const friends: Friend[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        friends.push({
          id: doc.id,
          displayName: data.displayName,
          initials: data.initials,
          email: data.email,
          addedDate: data.addedDate
        });
      });
      
      return friends;
    } catch (error: any) {
      console.error("Error getting friends:", error);
      
      // Handle permission denied errors gracefully
      if (error.code === 'firestore/permission-denied') {
        console.log("Permission denied - returning empty friends list");
        return [];
      }
      
      // For other errors, still return empty array to prevent crashes
      return [];
    }
  }

  async addFriend(friendData: Omit<Friend, 'id'>): Promise<void> {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      
      if (!currentUser) {
        throw new Error("No authenticated user");
      }

      await addDoc(collection(this.db, "friends"), {
        userId: currentUser.uid,
        displayName: friendData.displayName,
        initials: friendData.initials,
        email: friendData.email,
        addedDate: friendData.addedDate
      });
    } catch (error: any) {
      console.error("Error adding friend:", error);
      
      if (error.code === 'firestore/permission-denied') {
        throw new Error("Permission denied. Please check your Firestore security rules.");
      }
      
      throw error;
    }
  }

  async removeFriend(friendId: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, "friends", friendId));
    } catch (error: any) {
      console.error("Error removing friend:", error);
      
      if (error.code === 'firestore/permission-denied') {
        throw new Error("Permission denied. Please check your Firestore security rules.");
      }
      
      throw error;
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