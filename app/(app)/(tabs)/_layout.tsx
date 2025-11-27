import { getUiIcon } from "@/utils/icons";
import { useIsFacility } from "@/stores/userStore";
import { Tabs } from "expo-router";
import React from "react";
import { Image } from "react-native";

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
            <Image
              source={getUiIcon('events')}
              style={{ width: size, height: size, tintColor: color }}
              resizeMode="contain"
            />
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