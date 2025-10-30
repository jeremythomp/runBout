import Avatar from "@/components/Avatar";
import { getUiIcon } from "@/utils/icons";
import { useNotificationStore } from "@/stores/notificationStore";
import { router } from "expo-router";
import React, { useEffect } from 'react';
import { Image, Text, TouchableOpacity, View } from "react-native";

const Header = React.memo(() => {
  const { unreadCount, fetchUnreadCount } = useNotificationStore();

  useEffect(() => {
    // Fetch unread count when component mounts
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  return (
    <View className="flex-row items-center justify-end gap-x-6">
      <TouchableOpacity
        onPress={() => router.push("/(app)/notifications")}
        className="relative"
      >
        <Image
          source={getUiIcon('notifications')}
          style={{
            width: 24,
            height: 24,
            tintColor: "#333",
          }}
          resizeMode="contain"
        />
        {unreadCount > 0 && (
          <View className="absolute -right-1 -top-1 min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-500 px-1">
            <Text className="text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.push("/(app)/profile")}>
        <Avatar size={44} textSize={18} />
      </TouchableOpacity>
    </View>
  );
});

Header.displayName = 'Header';

export default Header;
