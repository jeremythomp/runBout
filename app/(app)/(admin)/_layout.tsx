import { Ionicons } from "@expo/vector-icons";
import { useCurrentUser, useIsPlatformAdmin } from "@/stores/userStore";
import { Tabs, router } from "expo-router";
import type { ReactElement } from "react";
import { useEffect } from "react";

export default function AdminLayout(): ReactElement | null {
  const isPlatformAdmin = useIsPlatformAdmin();
  const currentUser = useCurrentUser();

  useEffect(() => {
    if (currentUser === null) return;
    if (!isPlatformAdmin) {
      router.replace("/(app)/(tabs)/(home)");
    }
  }, [currentUser, isPlatformAdmin]);

  if (!isPlatformAdmin) {
    return null;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#00B0FF",
        tabBarInactiveTintColor: "#666",
        tabBarStyle: {
          backgroundColor: "white",
          paddingBottom: 8,
          paddingTop: 8,
          height: 85,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="(dashboard)"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="speedometer-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="(ads)"
        options={{
          title: "Ads",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="megaphone-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="(facilities)"
        options={{
          title: "Facilities",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="business-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="(events)"
        options={{
          title: "Events",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="(settings)"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
