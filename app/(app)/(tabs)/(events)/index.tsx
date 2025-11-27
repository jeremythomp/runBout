import EventCardMain from "@/components/EventCardMain";
import EventDetailsModal from "@/components/EventDetailsModal";
import Header from "@/components/Header";
import { Event, getCommunityEventsBySports } from "@/services/EventService";
import { useEventStore, useLoadUserCreatedEvents } from "@/stores/eventStore";
import { useUserStore } from "@/stores/userStore";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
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

const Events = () => {
  const [search, setSearch] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [communityEvents, setCommunityEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  const createdEvents = useEventStore((state) => state.userCreatedEvents || []);
  const loadUserCreatedEvents = useLoadUserCreatedEvents();
  
  // Get current user and sports interests from store
  const currentUser = useUserStore((state) => state.currentUser);
  const loadCurrentUser = useUserStore((state) => state.loadCurrentUser);
  const userSports = useMemo(() => currentUser?.selectedSports || [], [currentUser?.selectedSports]);

  // Load user created events and current user data when component mounts
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load user created events
        await loadUserCreatedEvents();
        
        // Load current user data (including sports interests)
        await loadCurrentUser();
      } catch (error) {
        console.error("Error loading data:", error);
      }
    };

    loadData();
  }, [loadUserCreatedEvents, loadCurrentUser]);

  // Load community events when user sports change
  useEffect(() => {
    const loadCommunityEvents = async () => {
      if (userSports.length > 0) {
        try {
          const community = await getCommunityEventsBySports(userSports);
          setCommunityEvents(community);
        } catch (error) {
          console.error("Error loading community events:", error);
        }
      } else {
        setCommunityEvents([]);
      }
    };

    loadCommunityEvents();
  }, [userSports]);

  // Calculate timeline height based on number of events
  const getTimelineHeight = (eventCount: number) => {
    if (eventCount === 0) return 0;
    const cardHeight = 108; // Height of each event card
    const cardGap = 16; // Gap between cards
    const totalCardHeight = cardHeight + cardGap;
    return (eventCount - 1) * totalCardHeight + cardHeight + 54; // Add padding
  };

  // Combine user events and community events, removing duplicates
  const allEvents = useMemo(() => {
    const eventMap = new Map<string, any>();
    
    // Add user created events first
    createdEvents.forEach(event => {
      eventMap.set(event.id, { ...event, isUserEvent: true });
    });
    
    // Add community events, but don't override user events
    communityEvents.forEach(event => {
      if (!eventMap.has(event.id)) {
        eventMap.set(event.id, { ...event, isUserEvent: false });
      }
    });
    
    return Array.from(eventMap.values());
  }, [createdEvents, communityEvents]);

  // Filter upcoming events (current date to 1 month in future)
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    const oneMonthFromNow = new Date();
    oneMonthFromNow.setMonth(oneMonthFromNow.getMonth() + 1);
    
    return allEvents.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate >= now && eventDate <= oneMonthFromNow;
    });
  }, [allEvents]);

  // Filter past events (before current date)
  const pastEvents = useMemo(() => {
    const now = new Date();
    return allEvents.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate < now;
    });
  }, [allEvents]);

  const TAB_CONFIG = useMemo(
    () => ({
      upcoming: { left: 0, width: 140, label: "Upcoming Events" },
      past: { left: 160, width: 120, label: "Past Events" },
    }),
    []
  );

  type TabType = keyof typeof TAB_CONFIG;

  // Animated values for position and width
  const indicatorLeft = useSharedValue(0);
  const indicatorWidth = useSharedValue<number>(TAB_CONFIG["upcoming"].width);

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

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    left: indicatorLeft.value,
    width: indicatorWidth.value,
  }));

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
      <TouchableOpacity onPress={() => onPress(tab)}>
        <Text
          className={`text-xl font-bold ${
            isActive ? "text-black" : "text-[#969696]"
          }`}
        >
          {TAB_CONFIG[tab].label}
        </Text>
      </TouchableOpacity>
    )
  );

  TabButton.displayName = "TabButton";

  return (
    <SafeAreaView className="relative mx-8 flex-1">
      <Header />
      <View className="flex-row items-center justify-between">
        <Text className="text-3xl font-bold text-gray-800">Events</Text>
      </View>
      {/* search bar */}
      <View className="relative mt-8">
        <TextInput
          placeholder="Search Events"
          value={search}
          onChangeText={setSearch}
          className="rounded-xl bg-white px-6 py-3"
        />
        <TouchableOpacity className="absolute right-8 top-1/2 -translate-y-1/2">
          <Image
            source={require("@/assets/images/icons/sports/Runbout_Icons__Search.png")}
            className="h-5 w-5"
            resizeMode="contain"
            tintColor="#00B0FF"
          />
        </TouchableOpacity>
      </View>
      <View className="mt-6 flex-row items-center justify-between gap-x-4">
        <View className="w-1/2 rounded-xl bg-white p-4">
          <Text className="text-xl font-bold">Host{"\n"}an Event</Text>
          <Text className="my-2 leading-tight">
            Plan it. Invite friends. Make it happen!
          </Text>
          <TouchableOpacity
            className="center rounded-xl bg-[#53E8F9] p-2"
            onPress={() => router.push("/(app)/(tabs)/(create)")}
          >
            <Text className="text-center font-bold">Create Event</Text>
          </TouchableOpacity>
        </View>

        <View className="w-1/2 rounded-xl bg-white p-4">
          <Text className="text-xl font-bold">
            You&apos;ve{"\n"}Got Invites
          </Text>
          <Text className="my-2 leading-tight">
            Check your invites and RSVP now
          </Text>
          <TouchableOpacity className="center rounded-xl bg-[##51F582] p-2">
            <Text className="text-center font-bold">View Invites</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="mb-2 mt-8 border-b border-[#969696] pb-4">
        <Text className="text-base font-semibold uppercase">CREATED EVENTS</Text>
      </View>
      {/* created events list */}
      <View className="h-auto">
        <FlatList
          data={createdEvents}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 16, paddingVertical: 4 }}
          scrollEnabled={createdEvents.length > 0}
          onViewableItemsChanged={({ viewableItems }) => {
            if (viewableItems.length > 0) {
              setCurrentIndex(viewableItems[0].index || 0);
            }
          }}
          viewabilityConfig={{
            itemVisiblePercentThreshold: 50,
          }}
          renderItem={({ item, index }) => (
            <View style={{ width: 220 }}>
              <EventCardMain 
                event={item} 
                size="small" 
                index={index} 
                onPress={handleEventPress}
              />
            </View>
          )}
          ListEmptyComponent={
            <Text className="px-2 py-4 text-gray-500">
              No created events yet.
            </Text>
          }
        />

        {/* Pagination Indicator */}
        {createdEvents.length > 0 && (
          <View className="mt-4 flex-row items-center justify-center" style={{ gap: 14 }}>
            {createdEvents.map((_, index) => (
              <View
                key={index}
                className="rounded-full"
                style={{
                  width: index === currentIndex ? 11 : 7,
                  height: index === currentIndex ? 11 : 7,
                  backgroundColor: index === currentIndex ? "#51F582" : "#9D9D9D",
                }}
              />
            ))}
          </View>
        )}
      </View>

      {/* upcoming/past events list */}
      <View className="relative mt-8">
        <View className="flex-row items-center gap-8 pb-3">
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

      {/* Tab content */}
      <View className="mt-5 flex-1">
        {activeTab === "upcoming" ? (
          <View>
            {upcomingEvents.length > 0 ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                <View className="flex-row">
                  {/* Timeline line with markers */}
                  <View className="mr-4 w-6 items-center">
                    <View className="w-0.5 bg-blue-400" style={{ height: getTimelineHeight(upcomingEvents.length) }} />
                    {upcomingEvents.map((_, index) => (
                      <View
                        key={index}
                        className="absolute h-3 w-3 rounded-full border-2 bg-gray-200"
                        style={{
                          top: index * 124 + 54, // Center marker: 108 (card height) / 2 = 54, plus accumulated height from previous cards
                          left: 5.5, // Center the marker on the timeline
                          borderColor: index % 2 === 0 ? "#00B0FF" : "#3ADE53", // Match card border color
                          backgroundColor: index % 2 === 0 ? "#00B0FF" : "#3ADE53", // Match card border color
                        }}
                      />
                    ))}
                  </View>
                  
                  {/* Events list */}
                  <View className="flex-1">
                    {upcomingEvents.map((item, index) => (
                      <View key={item.id} style={{ marginBottom: index < upcomingEvents.length - 1 ? 16 : 0 }}>
                        <EventCardMain 
                          event={item} 
                          size="long"
                          onPress={handleEventPress} 
                          borderColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                          iconColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>
            ) : (
              <Text className="text-gray-500">
                No upcoming events in the next month.
              </Text>
            )}
          </View>
        ) : (
          <View>
            {pastEvents.length > 0 ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                <View className="flex-row">
                  {/* Timeline line with markers */}
                  <View className="mr-4 w-6 items-center">
                    <View className="w-0.5 bg-blue-400" style={{ height: getTimelineHeight(pastEvents.length) }} />
                    {pastEvents.map((_, index) => (
                      <View
                        key={index}
                        className="absolute h-3 w-3 rounded-full border-2 bg-gray-200"
                        style={{
                          top: index * 124 + 54, // Center marker: 108 (card height) / 2 = 54, plus accumulated height from previous cards
                          right: 5.5, // Center the marker on the timeline
                          borderColor: index % 2 === 0 ? "#00B0FF" : "#3ADE53", // Match card border color
                          backgroundColor: index % 2 === 0 ? "#00B0FF" : "#3ADE53", // Match card border color
                        }}
                      />
                    ))}
                  </View>
                  
                  {/* Events list */}
                  <View className="flex-1">
                    {pastEvents.map((item, index) => (
                      <View key={item.id} style={{ marginBottom: index < pastEvents.length - 1 ? 16 : 0 }}>
                        <EventCardMain 
                          event={item} 
                          size="long"
                          onPress={handleEventPress} 
                          borderColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                          iconColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>
            ) : (
              <Text className="text-gray-500">No past events to display.</Text>
            )}
          </View>
        )}
      </View>

      {/* Event Details Modal */}
      <EventDetailsModal
        visible={modalVisible}
        event={selectedEvent}
        onClose={handleModalClose}
      />
    </SafeAreaView>
  );
};

export default Events;
