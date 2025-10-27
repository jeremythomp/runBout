import Avatar from "@/components/Avatar";
import { getUiIcon } from "@/utils/icons";
import { router } from "expo-router";
import React from 'react';
import { Image, TouchableOpacity, View } from "react-native";

const Header = React.memo(() => (
  <View className="flex-row items-center justify-end gap-x-6">
    <TouchableOpacity
      onPress={() => router.push("/(app)/notifications")}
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
    </TouchableOpacity>
    <TouchableOpacity onPress={() => router.push("/(app)/profile")}>
      <Avatar size={44} textSize={18} />
    </TouchableOpacity>
  </View>
));

Header.displayName = 'Header';

export default Header;
