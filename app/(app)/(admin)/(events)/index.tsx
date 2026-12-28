import AnimatedTabBar from "@/components/AnimatedTabBar";
import EventCardMain from "@/components/EventCardMain";
import Header from "@/components/Header";
import { Event } from "@/services/EventService";
import { useAdminStore } from "@/stores/adminStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type EventTab = "upcoming" | "active" | "past";

const TABS: { key: EventTab; label: string }[] = [
  { key: "upcoming", label: "Upcoming" },
  { key: "active", label: "Active Now" },
  { key: "past", label: "Past" },
];

export default function AdminEvents() {
  const { events, isLoadingEvents, loadEvents } = useAdminStore();
  const [activeTab, setActiveTab] = useState<EventTab>("upcoming");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const now = useMemo(() => new Date(), []);

  const filteredEvents = useMemo(() => {
    let result = events.filter((e) => {
      switch (activeTab) {
        case "upcoming":
          return e.startsAt > now;
        case "active":
          return e.startsAt <= now && e.endsAt >= now;
        case "past":
          return e.endsAt < now;
      }
    });

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.type.toLowerCase().includes(q) ||
          e.location?.name?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (activeTab === "past") return b.startsAt.getTime() - a.startsAt.getTime();
      return a.startsAt.getTime() - b.startsAt.getTime();
    });

    return result;
  }, [events, activeTab, search, now]);

  const onRefresh = useCallback(() => {
    loadEvents();
  }, [loadEvents]);

  const handleEventPress = useCallback((e: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: e.id } });
  }, []);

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
        <Text className="text-3xl font-bold text-gray-900">All Events</Text>
      </View>

      {/* Search */}
      <View className="px-6 pb-2">
        <View className="flex-row items-center rounded-xl bg-white px-4 py-3">
          <Ionicons name="search" size={20} color="#00B0FF" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search events..."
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
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as EventTab)}
      />

      {/* Event List */}
      <FlatList
        data={filteredEvents}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingEvents}
            onRefresh={onRefresh}
            tintColor="#00B0FF"
          />
        }
        renderItem={({ item, index }) => (
          <View className="mb-3">
            <EventCardMain
              event={item as unknown as Event}
              size="long"
              index={index}
              onPress={handleEventPress}
            />
          </View>
        )}
        ListEmptyComponent={
          <View className="items-center py-12">
            {isLoadingEvents ? (
              <ActivityIndicator color="#00B0FF" />
            ) : (
              <>
                <Ionicons name="calendar-outline" size={48} color="#969696" />
                <Text className="text-gray-400 mt-3">
                  No {activeTab === "active" ? "active" : activeTab} events
                </Text>
              </>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}
