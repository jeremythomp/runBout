import AnimatedTabBar from "@/components/AnimatedTabBar";
import Header from "@/components/Header";
import { AdminFacility } from "@/services/AdminService";
import { useAdminStore } from "@/stores/adminStore";
import { truncateText } from "@/utils/text";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type FacilityTab = "pending" | "approved" | "rejected";

const TABS: { key: FacilityTab; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const AVATAR_COLORS = [
  "#00B0FF",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5A2B",
];

const getAvatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// ---------------------------------------------------------------------------
// Pending Card
// ---------------------------------------------------------------------------

interface PendingCardProps {
  facility: AdminFacility;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

const PendingCard: React.FC<PendingCardProps> = ({
  facility,
  onApprove,
  onReject,
}) => (
  <View className="rounded-xl bg-white border-2 border-[#00B0FF] p-4 mb-3">
    <View className="flex-row items-center mb-3">
      <View
        style={{ backgroundColor: getAvatarColor(facility.facilityName) }}
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
      >
        <Text className="text-white font-bold text-sm">{facility.initials}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-gray-900">
          {facility.facilityName}
        </Text>
        <Text className="text-xs text-gray-500">
          {facility.facilityType} | Applied{" "}
          {facility.createdAt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </Text>
        {facility.address ? (
          <Text className="text-xs text-gray-400" numberOfLines={1} ellipsizeMode="tail">
            {truncateText(facility.address)}
          </Text>
        ) : null}
      </View>
    </View>
    <View className="flex-row gap-x-3">
      <TouchableOpacity
        onPress={() => onApprove(facility.id)}
        className="flex-1 items-center rounded-lg bg-[#3ADE53] py-2.5 active:scale-95"
      >
        <Text className="text-white font-semibold">Approve</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => onReject(facility.id)}
        className="flex-1 items-center rounded-lg bg-red-500 py-2.5 active:scale-95"
      >
        <Text className="text-white font-semibold">Reject</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// ---------------------------------------------------------------------------
// List Row (approved / rejected)
// ---------------------------------------------------------------------------

interface FacilityRowProps {
  facility: AdminFacility;
  onPress: (id: string) => void;
}

const FacilityRow: React.FC<FacilityRowProps> = ({ facility, onPress }) => (
  <View className="mb-3 flex-row items-center rounded-xl border-2 border-[#E5E7EB] bg-white p-4">
    <View
      style={{ backgroundColor: getAvatarColor(facility.facilityName) }}
      className="mr-3 h-10 w-10 items-center justify-center rounded-full"
    >
      <Text className="text-sm font-bold text-white">{facility.initials}</Text>
    </View>
    <View className="flex-1">
      <Text className="text-base font-semibold text-gray-900">
        {facility.facilityName}
      </Text>
      <Text className="text-xs text-gray-500">{facility.facilityType}</Text>
      {facility.address ? (
        <Text className="text-xs text-gray-400" numberOfLines={1} ellipsizeMode="tail">
          {truncateText(facility.address)}
        </Text>
      ) : null}
    </View>
    <TouchableOpacity
      onPress={() => onPress(facility.id)}
      className="ml-3 rounded-[10px] bg-black px-3 py-1.5 active:opacity-80"
    >
      <Text className="text-[10px] font-bold text-white">Details</Text>
    </TouchableOpacity>
  </View>
);

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function FacilitiesAdmin() {
  const { push } = useRouter();
  const {
    facilities,
    isLoadingFacilities,
    loadFacilities,
    approve,
    reject,
  } = useAdminStore();

  const [activeTab, setActiveTab] = useState<FacilityTab>("pending");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadFacilities(activeTab);
  }, [activeTab, loadFacilities]);

  const handleFacilityPress = useCallback(
    (id: string) => {
      push({ pathname: "/(app)/facility/[id]", params: { id } });
    },
    [push]
  );

  const filtered = useMemo(() => {
    const tabFacilities = facilities.filter(
      (f) => f.facilityStatus === activeTab
    );
    if (!search.trim()) return tabFacilities;
    const q = search.toLowerCase();
    return tabFacilities.filter(
      (f) =>
        f.facilityName.toLowerCase().includes(q) ||
        f.facilityType.toLowerCase().includes(q)
    );
  }, [facilities, search, activeTab]);

  const pendingCount = useMemo(
    () => facilities.filter((f) => f.facilityStatus === "pending").length,
    [facilities]
  );

  const displayTabs = useMemo(
    () =>
      TABS.map((tab) => ({
        ...tab,
        label:
          tab.key === "pending" && pendingCount > 0
            ? `${tab.label} (${pendingCount})`
            : tab.label,
      })),
    [pendingCount]
  );

  const handleApprove = useCallback(
    (id: string) => {
      const f = facilities.find((x) => x.id === id);
      Alert.alert("Approve Facility", `Approve "${f?.facilityName}"?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Approve", onPress: () => approve(id) },
      ]);
    },
    [approve, facilities]
  );

  const handleReject = useCallback(
    (id: string) => {
      const f = facilities.find((x) => x.id === id);
      Alert.alert("Reject Facility", `Reject "${f?.facilityName}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () => reject(id),
        },
      ]);
    },
    [reject, facilities]
  );

  const onRefresh = useCallback(() => {
    loadFacilities(activeTab);
  }, [activeTab, loadFacilities]);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top"]}>
      {/* Header */}
      <View className="px-6 py-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1" />
          <Header />
        </View>
      </View>

      {/* Title */}
      <View className="px-6 pt-6 pb-2">
        <Text className="text-3xl font-bold text-gray-900">Facilities</Text>
      </View>

      {/* Search */}
      <View className="px-6 pb-2">
        <View className="flex-row items-center rounded-xl bg-white px-4 py-3">
          <Ionicons name="search" size={20} color="#00B0FF" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search facilities..."
            className="flex-1 ml-3 text-base text-gray-900"
            placeholderTextColor="#969696"
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            blurOnSubmit
          />
        </View>
      </View>

      {/* Tabs */}
      <AnimatedTabBar
        tabs={displayTabs}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as FacilityTab)}
      />

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingFacilities}
            onRefresh={onRefresh}
            tintColor="#00B0FF"
          />
        }
        renderItem={({ item }) =>
          activeTab === "pending" ? (
            <PendingCard
              facility={item}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          ) : (
            <FacilityRow facility={item} onPress={handleFacilityPress} />
          )
        }
        ListEmptyComponent={
          <View className="items-center py-12">
            {isLoadingFacilities ? (
              <ActivityIndicator color="#00B0FF" />
            ) : (
              <>
                <Ionicons name="business-outline" size={48} color="#969696" />
                <Text className="text-gray-400 mt-3">
                  No {activeTab} facilities
                </Text>
              </>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}
