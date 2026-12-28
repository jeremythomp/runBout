import { useUserStore } from "@/stores/userStore";
import { getAuth, signOut } from "@react-native-firebase/auth";
import { router } from "expo-router";

export type AccountBlockedReason = "suspended" | "deactivated";

export async function signOutAndShowAccountBlocked(
  reason: AccountBlockedReason
): Promise<void> {
  useUserStore.getState().setCurrentUser(null);
  try {
    const auth = getAuth();
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch (error) {
    console.error("Error signing out blocked account:", error);
  }
  router.replace({
    pathname: "/(auth)/account-blocked",
    params: { reason },
  });
}

export function isUserAccountBlocked(data: {
  suspended?: boolean;
  deactivated?: boolean;
}): AccountBlockedReason | null {
  if (data.deactivated) return "deactivated";
  if (data.suspended) return "suspended";
  return null;
}
