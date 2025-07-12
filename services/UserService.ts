import { getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, updateDoc } from "@react-native-firebase/firestore";

const db = getFirestore();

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

    console.log("User sports updated successfully");
  } catch (error) {
    console.error("Error updating user sports:", error);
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

    console.log("User onboarding completed successfully");
  } catch (error) {
    console.error("Error completing onboarding:", error);
    throw error;
  }
};