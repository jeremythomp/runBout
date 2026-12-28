import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

export function TypeBadgeIndividual(): React.ReactElement {
  return (
    <View className="rounded-full bg-[#E4F5FF] px-[9px] py-[3px]">
      <Text className="text-[10px] font-bold tracking-wide text-[#0083BD]">
        Individual
      </Text>
    </View>
  );
}

export function TypeBadgeFacility(): React.ReactElement {
  return (
    <View className="flex-row items-center gap-[3px] rounded-full bg-[#E6FAEE] px-2 py-[3px]">
      <Ionicons name="business-outline" size={11} color="#1C8A4B" />
      <Text className="text-[10px] font-bold tracking-wide text-[#1C8A4B]">
        Facility
      </Text>
    </View>
  );
}

export function AdminBadge(): React.ReactElement {
  return (
    <View className="flex-row items-center gap-[3px] rounded-full bg-[#F3EDFE] px-2 py-[3px]">
      <Ionicons name="shield-checkmark-outline" size={11} color="#6C2BD9" />
      <Text className="text-[10px] font-bold tracking-wide text-[#6C2BD9]">
        Admin
      </Text>
    </View>
  );
}

const FACILITY_STATUS_CLASSES: Record<
  "pending" | "approved" | "rejected",
  { container: string; text: string; label: string }
> = {
  pending: {
    container: "rounded-full bg-[#FFF6E0] px-[9px] py-[3px]",
    text: "text-[10px] font-bold tracking-wide text-[#B88B0B]",
    label: "Pending",
  },
  approved: {
    container: "rounded-full bg-[#E6FAEE] px-[9px] py-[3px]",
    text: "text-[10px] font-bold tracking-wide text-[#1C8A4B]",
    label: "Approved",
  },
  rejected: {
    container: "rounded-full bg-[#FDEAEA] px-[9px] py-[3px]",
    text: "text-[10px] font-bold tracking-wide text-[#C03939]",
    label: "Rejected",
  },
};

export function FacilityStatusBadge({
  status,
}: {
  status: "pending" | "approved" | "rejected";
}): React.ReactElement {
  const s = FACILITY_STATUS_CLASSES[status];
  return (
    <View className={s.container}>
      <Text className={s.text}>{s.label}</Text>
    </View>
  );
}

export function SuspendedTag(): React.ReactElement {
  return (
    <View className="rounded-[5px] bg-[#FDEAEA] px-1.5 py-0.5">
      <Text className="text-[9px] font-bold uppercase tracking-wide text-[#C03939]">
        Suspended
      </Text>
    </View>
  );
}
