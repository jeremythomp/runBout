import Header from "@/components/Header";
import { useAdminStore } from "@/stores/adminStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface StatCardProps {
  label: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  onPress?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  accentColor = "#00B0FF",
  onPress,
}) => (
  <Pressable
    onPress={onPress ?? undefined}
    disabled={!onPress}
    className="min-w-0 flex-1"
    style={({ pressed }) => ({
      opacity: pressed && onPress ? 0.75 : 1,
    })}
  >
    <View className="min-h-[108px] flex-1 justify-between rounded-xl border border-gray-100 bg-white p-4">
      <View className="mb-2 flex-row items-start justify-between gap-2">
        <Text
          numberOfLines={2}
          className="min-w-0 flex-1 text-xs font-semibold uppercase tracking-wide text-gray-500"
        >
          {label}
        </Text>
        <Ionicons name={icon} size={20} color={accentColor} style={{ flexShrink: 0 }} />
      </View>
      <Text style={{ color: accentColor }} className="text-2xl font-bold">
        {value.toLocaleString()}
      </Text>
    </View>
  </Pressable>
);

interface QuickActionProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ label, icon, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    className="flex-row items-center justify-between border-b border-gray-100 px-4 py-4 active:bg-gray-50"
  >
    <View className="flex-row items-center gap-x-3">
      <View className="h-8 w-8 items-center justify-center">
        <Ionicons name={icon} size={22} color="#333" />
      </View>
      <Text className="text-base text-gray-800">{label}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#969696" />
  </TouchableOpacity>
);

export default function AdminDashboard() {
  const { stats, isLoadingStats, loadStats } = useAdminStore();

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const onRefresh = useCallback(async () => {
    await loadStats();
  }, [loadStats]);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top"]}>
      {/* Header */}
      <View className="px-6 py-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1" />
          <Header />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-8"
        refreshControl={
          <RefreshControl refreshing={isLoadingStats} onRefresh={onRefresh} tintColor="#00B0FF" />
        }
      >
        {/* Title */}
        <View className="px-6 pt-6 pb-4">
          <Text className="text-sm text-gray-500">Platform Admin</Text>
          <Text className="text-3xl font-bold text-gray-900">Dashboard</Text>
        </View>

        {/* Stat Cards */}
        {isLoadingStats && !stats ? (
          <View className="items-center py-8">
            <ActivityIndicator color="#00B0FF" />
          </View>
        ) : (
          <View className="mb-6 gap-4 px-6">
            <View className="flex-row gap-4">
              <StatCard
                label="Total Users"
                value={stats?.totalUsers ?? 0}
                icon="people-outline"
                onPress={() => router.push("/(app)/(admin)/(dashboard)/users")}
              />
              <StatCard
                label="Total Events"
                value={stats?.totalEvents ?? 0}
                icon="calendar-outline"
                onPress={() => router.push("/(app)/(admin)/(events)")}
              />
            </View>
            <View className="flex-row gap-4">
              <StatCard
                label="Pending Facilities"
                value={stats?.pendingFacilities ?? 0}
                icon="business-outline"
                accentColor="#3ADE53"
              />
              <StatCard
                label="Active Ads"
                value={stats?.activeAds ?? 0}
                icon="megaphone-outline"
                onPress={() => router.push("/(app)/(admin)/(ads)")}
              />
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View className="mb-6">
          <Text className="mb-3 px-6 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Quick Actions
          </Text>
          <View className="bg-white">
            <QuickAction
              label="Manage Users"
              icon="people-outline"
              onPress={() => router.push("/(app)/(admin)/(dashboard)/users")}
            />
            <QuickAction
              label="Review Pending Facilities"
              icon="checkmark-circle-outline"
              onPress={() => router.push("/(app)/(admin)/(facilities)")}
            />
            <QuickAction
              label="Manage Ads"
              icon="megaphone-outline"
              onPress={() => router.push("/(app)/(admin)/(ads)")}
            />
            <QuickAction
              label="View All Events"
              icon="calendar-outline"
              onPress={() => router.push("/(app)/(admin)/(events)")}
            />
          </View>
        </View>

        {/* Recent Activity placeholder */}
        <View className="mb-6">
          <Text className="mb-3 px-6 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Recent Activity
          </Text>
          <View className="bg-white px-4 py-6">
            <Text className="text-center text-sm text-gray-400">
              Activity feed coming soon
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
