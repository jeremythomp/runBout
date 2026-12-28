import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface ConfirmDialogData {
  title: string;
  body: string;
  confirmLabel: string;
  confirmColor: string;
  tintColor: string;
  icon: React.ReactNode;
  onConfirm: () => void;
}

interface ConfirmDialogProps {
  data: ConfirmDialogData | null;
  onCancel: () => void;
}

export default function ConfirmDialog({
  data,
  onCancel,
}: ConfirmDialogProps): React.ReactElement | null {
  if (!data) return null;

  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      className="items-center justify-center bg-black/50 px-7"
      onPress={onCancel}
    >
      <Pressable
        onPress={() => {}}
        className="w-full rounded-[20px] bg-white p-[22px]"
        style={{
          borderCurve: "continuous",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 20 },
          shadowOpacity: 0.28,
          shadowRadius: 25,
          elevation: 16,
        }}
      >
        <View className="mb-4 flex-row items-start gap-[13px]">
          <View
            className="h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: data.tintColor,
              borderCurve: "continuous",
            }}
          >
            {data.icon}
          </View>
          <View className="flex-1">
            <Text className="text-[16.5px] font-bold text-black">
              {data.title}
            </Text>
            <Text className="mt-[3px] text-[12.5px] leading-[18px] text-[#626670]">
              {data.body}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2">
          <Pressable
            onPress={onCancel}
            className="h-[46px] flex-1 items-center justify-center rounded-xl border-[1.5px] border-[#E7EBEF] bg-white"
            style={({ pressed }) => ({
              backgroundColor: pressed ? "#F5F7F9" : "#FFFFFF",
              borderCurve: "continuous",
            })}
          >
            <Text className="text-[13.5px] font-semibold text-black">
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={data.onConfirm}
            className="h-[46px] flex-1 items-center justify-center rounded-xl"
            style={({ pressed }) => ({
              backgroundColor: data.confirmColor,
              opacity: pressed ? 0.8 : 1,
              borderCurve: "continuous",
            })}
          >
            <Text className="text-[13.5px] font-bold text-white">
              {data.confirmLabel}
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );
}
