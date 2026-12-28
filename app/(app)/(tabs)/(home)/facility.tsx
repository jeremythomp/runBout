import AnimatedTabBar from "@/components/AnimatedTabBar";
import EventCardMain from "@/components/EventCardMain";
import FacilityCalendar from "@/components/FacilityCalendar";
import FacilityEventCard from "@/components/FacilityEventCard";
import Header from "@/components/Header";
import RequestsTab from "@/components/RequestsTab";
import { Event, getFacilityEvents } from "@/services/EventService";
import {
  useBookingRequests,
  useLoadAllRequestsForFacility,
  useRequestsFocusToken,
} from "@/stores/requestStore";
import { useCurrentUser } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  LayoutChangeEvent,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type FilterOption = "ascending" | "descending" | "own" | "external";

export interface FacilityHomeScreenProps {
  facilityId?: string;
  facilityName?: string;
  isDelegated?: boolean;
}

function timelineAccentForEvent(event: Event, index: number): string {
  if (new Date(event.startsAt) < new Date()) {
    return "#000000";
  }
  return index % 2 === 0 ? "#00B0FF" : "#3ADE53";
}

const FacilityHomeScreen = ({
  facilityId: facilityIdProp,
  facilityName: facilityNameProp,
  isDelegated = false,
}: FacilityHomeScreenProps) => {
  const currentUser = useCurrentUser();
  const resolvedFacilityId = facilityIdProp ?? currentUser?.id ?? "";
  const resolvedFacilityName =
    facilityNameProp ?? currentUser?.facilityName ?? "";
  const [activeTab, setActiveTab] = useState<"events" | "calendar" | "requests">("events");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter state for events tab
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption | null>(null);
  
  // Calendar state
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  type TabType = "events" | "calendar" | "requests";

  const FACILITY_TABS = useMemo(
    () => [
      { key: "events", label: "Events" },
      { key: "calendar", label: "Calendar" },
      { key: "requests", label: "Requests" },
    ],
    []
  );

  const bookingRequests = useBookingRequests();
  const loadAllRequests = useLoadAllRequestsForFacility();
  const requestsFocusToken = useRequestsFocusToken();

  useEffect(() => {
    if (resolvedFacilityId) {
      void loadAllRequests(resolvedFacilityId);
    }
  }, [resolvedFacilityId, loadAllRequests]);

  // Scroll position of the Requests section, captured via onLayout so we can
  // jump straight to it when a booking request notification is tapped.
  const scrollViewRef = useRef<ScrollView>(null);
  const requestsSectionY = useRef(0);
  const onRequestsSectionLayout = useCallback((event: LayoutChangeEvent) => {
    requestsSectionY.current = event.nativeEvent.layout.y;
  }, []);

  // React to notification-driven focus: jump to the Requests tab, refresh
  // with the latest data, and scroll to the section.
  useEffect(() => {
    if (requestsFocusToken === 0 || !resolvedFacilityId) return;
    setActiveTab("requests");
    void loadAllRequests(resolvedFacilityId, true);
    const timeout = setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: requestsSectionY.current, animated: true });
    }, 150);
    return () => clearTimeout(timeout);
  }, [requestsFocusToken, resolvedFacilityId, loadAllRequests]);

  const loadFacilityEvents = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!resolvedFacilityId) return;
      const silent = options?.silent === true;
      try {
        if (!silent) {
          setIsLoading(true);
        }
        const facilityEvents = await getFacilityEvents(
          resolvedFacilityId,
          resolvedFacilityId
        );
        setEvents(facilityEvents);
      } catch (error) {
        console.error("Error loading facility events:", error);
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [resolvedFacilityId]
  );

  useEffect(() => {
    void loadFacilityEvents();
  }, [loadFacilityEvents]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadFacilityEvents({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [loadFacilityEvents]);

  // Filter events based on search and active filter
  const filteredEvents = useMemo(() => {
    let result = events;
    
    // Apply search filter
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      result = result.filter(event =>
        event.name.toLowerCase().includes(searchLower) ||
        event.type.toLowerCase().includes(searchLower) ||
        event.location.address?.toLowerCase().includes(searchLower)
      );
    }
    
    // Apply filter options
    if (activeFilter) {
      switch (activeFilter) {
        case "own":
          result = result.filter(
            (event) => event.createdByUserId === resolvedFacilityId
          );
          break;
        case "external":
          result = result.filter(
            (event) => event.createdByUserId !== resolvedFacilityId
          );
          break;
        case "ascending":
          result = [...result].sort((a, b) => 
            new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
          );
          break;
        case "descending":
          result = [...result].sort((a, b) => 
            new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
          );
          break;
      }
    }
    
    return result;
  }, [events, search, activeFilter, resolvedFacilityId]);

  // Get events for selected calendar date
  const eventsForSelectedDate = useMemo(() => {
    const selectedDateStr = selectedDate.toDateString();
    return events.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate.toDateString() === selectedDateStr;
    });
  }, [events, selectedDate]);

  // Handle event card press — navigate to full event detail screen.
  const handleEventPress = useCallback((event: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: event.id } });
  }, []);

  // Handle filter selection
  const handleFilterSelect = useCallback((filter: FilterOption) => {
    setActiveFilter(prev => prev === filter ? null : filter);
    setFilterModalVisible(false);
  }, []);

  // Handle calendar date selection
  const handleDateSelect = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  // Filter Modal Component
  const FilterModal = () => (
    <Modal
      visible={filterModalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setFilterModalVisible(false)}
    >
      <TouchableOpacity
        className="flex-1 bg-black/30"
        activeOpacity={1}
        onPress={() => setFilterModalVisible(false)}
      >
        <View className="absolute right-6 top-[280px] rounded-[10px] bg-white p-4 shadow-lg">
          <Text className="mb-3 text-[12px] font-bold text-[#626670]">Sort & Filter</Text>
          
          <TouchableOpacity
            className={`mb-2 rounded-lg px-4 py-2 ${activeFilter === "ascending" ? "bg-[#00B0FF]" : "bg-gray-100"}`}
            onPress={() => handleFilterSelect("ascending")}
          >
            <Text className={`text-[11px] ${activeFilter === "ascending" ? "text-white" : "text-black"}`}>
              Ascending (Date)
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className={`mb-2 rounded-lg px-4 py-2 ${activeFilter === "descending" ? "bg-[#00B0FF]" : "bg-gray-100"}`}
            onPress={() => handleFilterSelect("descending")}
          >
            <Text className={`text-[11px] ${activeFilter === "descending" ? "text-white" : "text-black"}`}>
              Descending (Date)
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className={`mb-2 rounded-lg px-4 py-2 ${activeFilter === "own" ? "bg-[#00B0FF]" : "bg-gray-100"}`}
            onPress={() => handleFilterSelect("own")}
          >
            <Text className={`text-[11px] ${activeFilter === "own" ? "text-white" : "text-black"}`}>
              Own Events
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className={`rounded-lg px-4 py-2 ${activeFilter === "external" ? "bg-[#00B0FF]" : "bg-gray-100"}`}
            onPress={() => handleFilterSelect("external")}
          >
            <Text className={`text-[11px] ${activeFilter === "external" ? "text-white" : "text-black"}`}>
              External Events
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={['top']}>
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#00B0FF"
            colors={["#00B0FF"]}
          />
        }
      >
        {/* Header */}
        <View className="px-6 pt-2">
          <Header />
        </View>

        {/* Title Section */}
        <View className="mt-6 px-6">
          <Text className="text-2xl font-bold text-black">Events Dashboard</Text>
          {resolvedFacilityName ? (
            <Text className="text-[10px] text-black">
              {resolvedFacilityName}
              {isDelegated ? " (Managing)" : ""}
            </Text>
          ) : null}
        </View>

        {/* Search Bar and Create Event Button - Same Row */}
        <View className="mt-4 flex-row items-center gap-2 px-6">
          {/* Search Bar - 2/3 width */}
          <View className="relative flex-[2]">
            <View className="h-[37px] flex-row items-center rounded-[10px] bg-white px-4">
              <TextInput
                placeholder="Search Events"
                value={search}
                onChangeText={setSearch}
                className="flex-1 text-[14px] text-black"
                placeholderTextColor="#969696"
              />
              <Image
                source={require("@/assets/images/icons/sports/Runbout_Icons__Search.png")}
                className="h-5 w-5"
                resizeMode="contain"
                tintColor="#969696"
              />
            </View>
          </View>
          
          {/* Create Event Button - 1/3 width */}
          <TouchableOpacity
            onPress={() => router.push("/(app)/(tabs)/(create)")}
            className="h-[37px] flex-1 items-center justify-center rounded-[10px] bg-[#53E8F9]"
          >
            <Text className="text-[12px] font-bold text-black">Create Event</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs Section */}
        <AnimatedTabBar
          tabs={FACILITY_TABS}
          activeTab={activeTab}
          onTabChange={(key) => setActiveTab(key as TabType)}
          containerClassName="mt-6 px-6"
          tabRowClassName="flex-row items-center pb-3"
          tabClassName="mr-8"
          activeTextClassName="text-[13px] font-semibold capitalize text-black"
          inactiveTextClassName="text-[13px] font-semibold capitalize text-[#969696]"
          separatorClassName="h-px bg-[#969696]"
        />

        {/* Filter Controls - Only show for events and calendar tabs */}
        {(activeTab === "events" || activeTab === "calendar") && (
          <View className="mt-4 flex-row items-center justify-end gap-2 px-6">
            {activeTab === "events" && (
              <>
                <Text className="text-[10px] font-bold tracking-wider text-[#626670]">
                  {activeFilter ? activeFilter.toUpperCase() : "ALL"}
                </Text>
                <TouchableOpacity onPress={() => setFilterModalVisible(true)}>
                  <Ionicons name="options-outline" size={15} color="#626670" />
                </TouchableOpacity>
              </>
            )}
            {activeTab === "calendar" && (
              <>
                <TouchableOpacity onPress={() => setSelectedDate(new Date())}>
                  <Text className="text-[10px] font-bold tracking-wider text-[#626670]">
                    Today
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setFilterModalVisible(true)}>
                  <Ionicons name="options-outline" size={15} color="#626670" />
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Tab Content */}
        {activeTab === "events" && (
          <View className="mt-2 px-6 pb-6">
            {isLoading ? (
              <View className="py-12">
                <ActivityIndicator size="large" color="#00B0FF" />
              </View>
            ) : filteredEvents.length > 0 ? (
              <View>
                {filteredEvents.map((event, index) => {
                  const accentColor = timelineAccentForEvent(event, index);
                  const isLast = index === filteredEvents.length - 1;
                  const barHeight = 108;
                  const connectorHeight = isLast ? 0 : 12;
                  return (
                    <View
                      key={event.id}
                      style={{
                        flexDirection: "row",
                        marginBottom: isLast ? 0 : connectorHeight,
                      }}
                    >
                      <View
                        style={{
                          width: 14,
                          marginRight: 8,
                          alignItems: "center",
                        }}
                      >
                        <View
                          style={{
                            width: 4,
                            height: barHeight,
                            backgroundColor: accentColor,
                            borderRadius: 2,
                          }}
                        />
                        {!isLast && (
                          <View
                            style={{
                              width: 2,
                              height: connectorHeight,
                              backgroundColor: "#D0D0D0",
                            }}
                          />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <EventCardMain
                          event={event}
                          size="long"
                          onPress={handleEventPress}
                          borderColor={accentColor}
                          iconColor={accentColor}
                          showSpacesLeft={true}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="py-12">
                <Text className="text-center text-[#969696]">
                  {search.trim()
                    ? "No events found matching your search."
                    : "No events yet. Create your first event to get started!"}
                </Text>
              </View>
            )}
          </View>
        )}

        {activeTab === "calendar" && (
          <View className="mt-2 pb-6">
            {/* Calendar Component */}
            <View className="px-6">
              <FacilityCalendar
                events={events}
                pendingRequests={bookingRequests.filter((r) => r.status === "pending")}
                selectedDate={selectedDate}
                onDateSelect={handleDateSelect}
              />
            </View>

            {/* Events for Selected Date */}
            <View className="mt-6 px-6">
              {isLoading ? (
                <View className="py-12">
                  <ActivityIndicator size="large" color="#00B0FF" />
                </View>
              ) : eventsForSelectedDate.length > 0 ? (
                <View>
                  {eventsForSelectedDate.map((event, index) => {
                    const accentColor = timelineAccentForEvent(event, index);
                    const isLast = index === eventsForSelectedDate.length - 1;
                    const barHeight = 92;
                    const connectorHeight = isLast ? 0 : 12;
                    return (
                      <View
                        key={event.id}
                        style={{
                          flexDirection: "row",
                          marginBottom: isLast ? 0 : connectorHeight,
                        }}
                      >
                        <View
                          style={{
                            width: 14,
                            marginRight: 8,
                            alignItems: "center",
                          }}
                        >
                          <View
                            style={{
                              width: 4,
                              height: barHeight,
                              backgroundColor: accentColor,
                              borderRadius: 2,
                            }}
                          />
                          {!isLast && (
                            <View
                              style={{
                                width: 2,
                                height: connectorHeight,
                                backgroundColor: "#D0D0D0",
                              }}
                            />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <FacilityEventCard
                            event={event}
                            onPress={handleEventPress}
                            borderColor={accentColor}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View className="py-12">
                  <Text className="text-center text-[#969696]">
                    No events scheduled for {selectedDate.toLocaleDateString("en-US", { 
                      weekday: "long", 
                      month: "long", 
                      day: "numeric" 
                    })}.
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {activeTab === "requests" && (
          <View className="mt-6 px-6 pb-6" onLayout={onRequestsSectionLayout}>
            <RequestsTab
              facilityId={resolvedFacilityId}
              isDelegated={isDelegated}
            />
          </View>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <FilterModal />
    </SafeAreaView>
  );
};

export default FacilityHomeScreen;

