import EventCardMain from "@/components/EventCardMain";
import EventDetailsModal from "@/components/EventDetailsModal";
import FacilityCalendar from "@/components/FacilityCalendar";
import FacilityEventCard from "@/components/FacilityEventCard";
import Header from "@/components/Header";
import RequestsTab from "@/components/RequestsTab";
import { Event, getFacilityEvents } from "@/services/EventService";
import { useCurrentUser } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type FilterOption = "ascending" | "descending" | "own" | "external";

const FacilityHomeScreen = () => {
  const currentUser = useCurrentUser();
  const [activeTab, setActiveTab] = useState<"events" | "calendar" | "requests">("events");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Filter state for events tab
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption | null>(null);
  
  // Calendar state
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Tab configuration for animations
  const TAB_CONFIG = useMemo(
    () => ({
      events: { left: 0, width: 50, label: "Events" },
      calendar: { left: 82, width: 59, label: "Calendar" },
      requests: { left: 173, width: 63, label: "Requests" },
    }),
    []
  );

  type TabType = keyof typeof TAB_CONFIG;

  // Animated values for position and width
  const indicatorLeft = useSharedValue(0);
  const indicatorWidth = useSharedValue<number>(TAB_CONFIG["events"].width);

  const updateActiveTab = useCallback(
    (tab: TabType) => {
      setActiveTab(tab);

      const config = TAB_CONFIG[tab];
      indicatorLeft.value = withTiming(config.left, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
      indicatorWidth.value = withTiming(config.width, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
    },
    [indicatorLeft, indicatorWidth, TAB_CONFIG]
  );

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    left: indicatorLeft.value,
    width: indicatorWidth.value,
  }));

  // Load facility events when component mounts
  useEffect(() => {
    const loadEvents = async () => {
      if (!currentUser?.id) return;

      setIsLoading(true);
      try {
        // Get events created by facility + events hosted at facility
        const facilityEvents = await getFacilityEvents(currentUser.id, currentUser.id);
        setEvents(facilityEvents);
      } catch (error) {
        console.error("Error loading facility events:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadEvents();
  }, [currentUser?.id]);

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
          // Events created by facility
          result = result.filter(event => event.createdByUserId === currentUser?.id);
          break;
        case "external":
          // Events created by other users at this facility
          result = result.filter(event => event.createdByUserId !== currentUser?.id);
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
  }, [events, search, activeFilter, currentUser?.id]);

  // Get events for selected calendar date
  const eventsForSelectedDate = useMemo(() => {
    const selectedDateStr = selectedDate.toDateString();
    return events.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate.toDateString() === selectedDateStr;
    });
  }, [events, selectedDate]);

  // Calculate timeline height
  const getTimelineHeight = (eventCount: number) => {
    if (eventCount === 0) return 0;
    const cardHeight = 108;
    const cardGap = 16;
    const totalCardHeight = cardHeight + cardGap;
    return (eventCount - 1) * totalCardHeight + cardHeight + 54;
  };

  // Handle event card press
  const handleEventPress = useCallback((event: Event) => {
    setSelectedEvent(event);
    setModalVisible(true);
  }, []);

  // Handle modal close
  const handleModalClose = useCallback(() => {
    setModalVisible(false);
    setSelectedEvent(null);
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

  // Tab Button Component
  const TabButton = React.memo(
    ({
      tab,
      isActive,
      onPress,
    }: {
      tab: TabType;
      isActive: boolean;
      onPress: (tab: TabType) => void;
    }) => (
      <TouchableOpacity onPress={() => onPress(tab)} className="mr-8">
        <Text
          className={`text-[13px] font-semibold capitalize ${
            isActive ? "text-black" : "text-[#969696]"
          }`}
        >
          {TAB_CONFIG[tab].label}
        </Text>
      </TouchableOpacity>
    )
  );

  TabButton.displayName = "TabButton";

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
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-6 pt-2">
          <Header />
        </View>

        {/* Title Section */}
        <View className="mt-6 px-6">
          <Text className="text-2xl font-bold text-black">Events Dashboard</Text>
          {currentUser?.facilityName && (
            <Text className="text-[10px] text-black">
              {currentUser.facilityName}
            </Text>
          )}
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
        <View className="mt-6 px-6">
          <View className="relative">
            <View className="flex-row items-center pb-3">
              {Object.keys(TAB_CONFIG).map((tab) => (
                <TabButton
                  key={tab}
                  tab={tab as TabType}
                  isActive={activeTab === tab}
                  onPress={updateActiveTab}
                />
              ))}
            </View>
            {/* Gray separator line */}
            <View className="h-px bg-[#969696]" />
            {/* Green indicator - positioned on top of gray line */}
            <Animated.View
              className="absolute bottom-0 h-1 rounded-full bg-[#3ADE53]"
              style={[animatedIndicatorStyle, { transform: [{ translateY: 2 }] }]}
            />
          </View>
        </View>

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
              <View className="flex-row">
                {/* Timeline line with markers */}
                <View className="mr-4 w-6 items-center">
                  <View
                    className="w-0.5 bg-[#626670]"
                    style={{ height: getTimelineHeight(filteredEvents.length) }}
                  />
                  {filteredEvents.map((_, index) => (
                    <View
                      key={index}
                      className="absolute h-2 w-2 rounded-full border bg-[#EBEFF2]"
                      style={{
                        top: index * 124 + 54,
                        left: 5,
                        borderColor: "#00B0FF",
                      }}
                    />
                  ))}
                </View>

                {/* Events list */}
                <View className="flex-1">
                  {filteredEvents.map((event, index) => (
                    <View
                      key={event.id}
                      style={{
                        marginBottom: index < filteredEvents.length - 1 ? 16 : 0,
                      }}
                    >
                      <EventCardMain
                        event={event}
                        size="long"
                        onPress={handleEventPress}
                        borderColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                        iconColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                      />
                    </View>
                  ))}
                </View>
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
                <View className="flex-row">
                  {/* Timeline line with markers */}
                  <View className="mr-4 w-6 items-center">
                    <View
                      className="w-0.5 bg-[#626670]"
                      style={{ height: getTimelineHeight(eventsForSelectedDate.length) }}
                    />
                    {eventsForSelectedDate.map((_, index) => (
                      <View
                        key={index}
                        className="absolute h-2 w-2 rounded-full border bg-[#EBEFF2]"
                        style={{
                          top: index * 124 + 54,
                          left: 5,
                          borderColor: "#00B0FF",
                        }}
                      />
                    ))}
                  </View>

                  {/* Events list */}
                  <View className="flex-1">
                    {eventsForSelectedDate.map((event, index) => (
                      <View
                        key={event.id}
                        style={{
                          marginBottom: index < eventsForSelectedDate.length - 1 ? 16 : 0,
                        }}
                      >
                        <FacilityEventCard
                          event={event}
                          onPress={handleEventPress}
                        />
                      </View>
                    ))}
                  </View>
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
          <View className="mt-6 px-6 pb-6">
            <RequestsTab />
          </View>
        )}
      </ScrollView>

      {/* Event Details Modal */}
      <EventDetailsModal
        visible={modalVisible}
        event={selectedEvent}
        onClose={handleModalClose}
      />

      {/* Filter Modal */}
      <FilterModal />
    </SafeAreaView>
  );
};

export default FacilityHomeScreen;

