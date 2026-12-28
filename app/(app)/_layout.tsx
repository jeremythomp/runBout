import { useAccountStatusGuard } from "@/hooks/useAccountStatusGuard";
import { useIsPlatformAdmin } from "@/stores/userStore";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { Stack } from "expo-router";
import type { ReactElement } from "react";

export default function AppLayout(): ReactElement {
  useAccountStatusGuard();
  const isPlatformAdmin = useIsPlatformAdmin();

  return (
    <Stack screenOptions={{
      headerShown: false
    }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="(admin)"
        options={
          !isPlatformAdmin
            ? ({ href: null } as NativeStackNavigationOptions)
            : undefined
        }
      />
      <Stack.Screen name="profile" />
      <Stack.Screen name="profileEdit" />
      <Stack.Screen name="notifications" />
      <Stack.Screen
        name="invites"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="event/[id]"
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="editEvent/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="facility/[id]"
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen 
        name="eventCreated" 
        options={{
          presentation: 'fullScreenModal'
        }}
      />
    </Stack>
  );
}