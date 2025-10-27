import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, updateDoc } from "@react-native-firebase/firestore";

const db = getFirestore();

/**
 * Get user's selected sports from Firestore
 */
export const getUserSports = async (): Promise<string[]> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const userDocRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return userData?.selectedSports || [];
    }
    
    return [];
  } catch (error) {
    console.error("Error getting user sports:", error);
    return [];
  }
};

/**
 * Update user's selected sports in Firestore
 */
export const updateUserSports = async (selectedSports: string[]): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const userDocRef = doc(db, "users", user.uid);
    
    await updateDoc(userDocRef, {
      selectedSports: selectedSports,
      updatedAt: new Date(),
    });

  } catch (error) {
    console.error("Error updating user sports:", error);
    throw error;
  }
};

/**
 * Update user's interests in Firestore
 */
export const updateUserInterests = async (interests: string[]): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const userDocRef = doc(db, "users", user.uid);
    
    await updateDoc(userDocRef, {
      selectedSports: interests,
      updatedAt: new Date(),
    });

  } catch (error) {
    console.error("Error updating user interests:", error);
    throw error;
  }
};

/**
 * Complete user onboarding process
 */
export const completeOnboarding = async (selectedSports: string[]): Promise<void> => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error("No authenticated user found");
    }

    const userDocRef = doc(db, "users", user.uid);
    
    await updateDoc(userDocRef, {
      selectedSports: selectedSports,
      onboardingCompleted: true,
      updatedAt: new Date(),
    });

  } catch (error) {
    console.error("Error completing onboarding:", error);
    throw error;
  }
};