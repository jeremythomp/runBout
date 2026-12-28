import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";

interface AdminActionRowProps {
  icon: React.ReactNode;
  tintColor: string;
  label: string;
  sub?: string;
  danger?: boolean;
  onPress: () => void;
}

export default function AdminActionRow({
  icon,
  tintColor,
  label,
  sub,
  danger = false,
  onPress,
}: AdminActionRowProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-[13px] rounded-[14px] border border-[#E7EBEF] bg-white px-3.5 py-[13px]"
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#F5F7F9" : "#FFFFFF",
        borderCurve: "continuous",
      })}
    >
      <View
        className="h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px]"
        style={{ backgroundColor: tintColor, borderCurve: "continuous" }}
      >
        {icon}
      </View>

      <View className="min-w-0 flex-1">
        <Text
          className={`text-sm font-semibold ${
            danger ? "text-[#C03939]" : "text-black"
          }`}
        >
          {label}
        </Text>
        {sub ? (
          <Text className="mt-px text-[11.5px] text-[#626670]">{sub}</Text>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={16} color="#969696" />
    </Pressable>
  );
}
