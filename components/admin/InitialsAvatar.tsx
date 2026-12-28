import React from "react";
import { Text, View } from "react-native";

interface InitialsAvatarProps {
  initials: string;
  color: string;
  size?: number;
}

export default function InitialsAvatar({
  initials,
  color,
  size = 44,
}: InitialsAvatarProps): React.ReactElement {
  const fontSize = Math.round(size * 0.38);
  return (
    <View
      className="shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderCurve: "continuous",
      }}
    >
      <Text
        className="font-bold text-white"
        style={{ fontSize, letterSpacing: 0.3 }}
      >
        {initials}
      </Text>
    </View>
  );
}
