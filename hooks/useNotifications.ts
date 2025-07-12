import { router } from "expo-router";

export const useNotifications = () => {
  const openNotifications = () => {
    router.push("/(app)/notifications");
  };

  return {
    openNotifications,
  };
}; 