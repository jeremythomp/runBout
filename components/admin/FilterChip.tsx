import React from "react";
import { Pressable, Text, View } from "react-native";

interface FilterChipProps {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}

export default function FilterChip({
  label,
  count,
  active,
  onPress,
}: FilterChipProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      className={`shrink-0 flex-row items-center gap-1.5 rounded-full px-3.5 py-2 ${
        active ? "bg-[#00B0FF]" : "border-[1.5px] border-[#E7EBEF] bg-white"
      }`}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      <Text
        className={`text-[13px] font-semibold ${
          active ? "text-white" : "text-[#626670]"
        }`}
      >
        {label}
      </Text>
      <View
        className={`rounded-full px-[7px] py-px ${
          active ? "bg-white/20" : "bg-[#EBEFF2]"
        }`}
      >
        <Text
          className={`text-[11px] font-bold ${
            active ? "text-white" : "text-[#969696]"
          }`}
        >
          {count}
        </Text>
      </View>
    </Pressable>
  );
}
