import { useUserStore } from "@/stores/userStore";
import { signOutAndShowAccountBlocked } from "@/utils/accountBlocked";
import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";

/**
 * Re-checks the current user's suspended/deactivated flags when the app is
 * foregrounded and signs out if the account was blocked while in session.
 */
export function useAccountStatusGuard(): void {
  const loadCurrentUser = useUserStore((s) => s.loadCurrentUser);
  const suspended = useUserStore((s) => s.currentUser?.suspended === true);
  const deactivated = useUserStore((s) => s.currentUser?.deactivated === true);
  const isHandlingRef = useRef(false);

  useEffect(() => {
    const refresh = () => {
      void loadCurrentUser(true);
    };
    refresh();

    const sub = AppState.addEventListener("change", (state: AppStateStatus) => {
      if (state === "active") {
        refresh();
      }
    });

    return () => sub.remove();
  }, [loadCurrentUser]);

  useEffect(() => {
    if (isHandlingRef.current) return;
    if (!suspended && !deactivated) return;

    isHandlingRef.current = true;
    const reason = deactivated ? "deactivated" : "suspended";
    void signOutAndShowAccountBlocked(reason).finally(() => {
      isHandlingRef.current = false;
    });
  }, [suspended, deactivated]);
}
