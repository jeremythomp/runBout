import Avatar from "@/components/Avatar";
import { getUiIcon } from "@/utils/icons";
import { useNotificationStore } from "@/stores/notificationStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface InviteHeaderProps {
  newCount: number;
}

const InviteHeader: React.FC<InviteHeaderProps> = ({ newCount }) => {
  const { unreadCount, fetchUnreadCount } = useNotificationStore();

  useEffect(() => {
    void fetchUnreadCount();
  }, [fetchUnreadCount]);

  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 14,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "#FFFFFF",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color="#000" />
        </TouchableOpacity>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <TouchableOpacity
            onPress={() => router.push("/(app)/notifications")}
            style={{ position: "relative" }}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Image
              source={getUiIcon("notifications")}
              style={{ width: 22, height: 22, tintColor: "#111" }}
              resizeMode="contain"
            />
            {unreadCount > 0 ? (
              <View
                style={{
                  position: "absolute",
                  top: -1,
                  right: -1,
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: "#FF3D00",
                  borderWidth: 1.5,
                  borderColor: "#EBEFF2",
                }}
              />
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/(app)/profile")}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Avatar size={34} textSize={14} />
          </TouchableOpacity>
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          gap: 12,
          marginTop: 8,
          flexWrap: "wrap",
        }}
      >
        <Text
          style={{
            fontSize: 28,
            fontWeight: "700",
            color: "#000",
            letterSpacing: -0.3,
          }}
        >
          Invites
        </Text>
        {newCount > 0 ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: "#FF3D00",
            }}
          >
            <Ionicons name="star" size={10} color="#FFFFFF" />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: "#FFFFFF",
                letterSpacing: 0.3,
              }}
            >
              {newCount} new
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        style={{
          fontSize: 13,
          color: "#626670",
          marginTop: 6,
          lineHeight: 19,
          marginBottom: 4,
        }}
      >
        Friends want to run, ride, play. Don&apos;t leave them hanging.
      </Text>
    </View>
  );
};

export default InviteHeader;
