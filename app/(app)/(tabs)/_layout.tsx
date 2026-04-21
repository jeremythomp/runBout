import { getUiIcon } from "@/utils/icons";
import { useInviteStore } from "@/stores/inviteStore";
import { useIsFacility } from "@/stores/userStore";
import { Tabs, usePathname } from "expo-router";
import React, { useEffect } from "react";
import { Image, View } from "react-native";

function EventsTabIcon({
  color,
  size,
}: {
  color: string;
  size: number;
}): React.ReactElement {
  const unreadInviteCount = useInviteStore((s) => s.unreadInviteCount);
  const fetchUnreadInviteCount = useInviteStore((s) => s.fetchUnreadInviteCount);
  const pathname = usePathname();

  useEffect(() => {
    void fetchUnreadInviteCount();
  }, [pathname, fetchUnreadInviteCount]);

  return (
    <View style={{ width: size, height: size, position: "relative" }}>
      <Image
        source={getUiIcon("events")}
        style={{ width: size, height: size, tintColor: color }}
        resizeMode="contain"
      />
      {unreadInviteCount > 0 ? (
        <View
          style={{
            position: "absolute",
            top: -2,
            right: -2,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: "#EF4444",
            borderWidth: 1.5,
            borderColor: "#FFFFFF",
          }}
        />
      ) : null}
    </View>
  );
}

export default function AppLayout() {
  const isFacility = useIsFacility();
  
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
        name="(home)"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Image
              source={getUiIcon('home')}
              style={{ width: size, height: size, tintColor: color }}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="(map)"
        options={{
          title: "Map",
          href: isFacility ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <Image
              source={getUiIcon('mapView')}
              style={{ width: size, height: size, tintColor: color }}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="(create)"
        options={{
          title: "Create",
          tabBarIcon: ({ color, size }) => (
            <Image
              source={getUiIcon('create')}
              style={{ width: size, height: size, tintColor: color }}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="(events)"
        options={{
          title: "Events",
          href: isFacility ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <EventsTabIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="(settings)"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Image
              source={getUiIcon('settings')}
              style={{ width: size, height: size, tintColor: color }}
              resizeMode="contain"
            />
          ),
        }}
      />
    </Tabs>
  );
}