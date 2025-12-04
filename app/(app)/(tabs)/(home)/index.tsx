import AdBanner from "@/components/AdBanner";
import EventCardMain from "@/components/EventCardMain";
import EventCardUpcoming from "@/components/EventCardUpcoming";
import EventDetailsModal from "@/components/EventDetailsModal";
import Header from "@/components/Header";
import { useUserWelcome } from "@/hooks/useUserWelcome";
import { Event, getEventsToJoin } from "@/services/EventService";
import { useCommunityEvents, useLoadAllEvents, useUserCreatedEvents, useUserJoinedEvents } from "@/stores/eventStore";
import { useCurrentUser, useIsFacility } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import FacilityHomeScreen from "./facility";

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

const IndividualHomeScreen = () => {
  const { firstName, greeting } = useUserWelcome();
  
  // Event states
  const userCreatedEvents = useUserCreatedEvents();
  const userJoinedEvents = useUserJoinedEvents();
  const communityEvents = useCommunityEvents();
  const loadAllEvents = useLoadAllEvents();
  const currentUser = useCurrentUser();
  
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [isLoading, setIsLoading] = useState(true);
  
  // Past event modal states
  const [selectedPastEvent, setSelectedPastEvent] = useState<Event | null>(null);
  const [isPastEventModalVisible, setIsPastEventModalVisible] = useState(false);
  
  // Events to Join states
  const [eventsToJoin, setEventsToJoin] = useState<Event[]>([]);
  const [eventsToJoinLoading, setEventsToJoinLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string | "ALL">("ALL");
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [currentEventPage, setCurrentEventPage] = useState(0);

  // Tab configuration for animations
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

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    left: indicatorLeft.value,
    width: indicatorWidth.value,
  }));

  // Load events on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await loadAllEvents();
      setIsLoading(false);
    };
    loadData();
  }, [loadAllEvents]);

  // Load events to join
  useEffect(() => {
    const loadEventsToJoin = async () => {
      try {
        setEventsToJoinLoading(true);
        const auth = getAuth();
        const user = auth.currentUser;
        
        if (!user) {
          setEventsToJoin([]);
          setEventsToJoinLoading(false);
          return;
        }

        const userSports = currentUser?.selectedSports || [];
        if (userSports.length === 0) {
          setEventsToJoin([]);
          setEventsToJoinLoading(false);
          return;
        }

        const events = await getEventsToJoin(userSports, user.uid);
        setEventsToJoin(events);
      } catch (error) {
        console.error("Error loading events to join:", error);
        setEventsToJoin([]);
      } finally {
        setEventsToJoinLoading(false);
      }
    };

    // Always try to load, even if currentUser is null (will handle in function)
    loadEventsToJoin();
  }, [currentUser]);

  // Filter events to join by selected month
  const filteredEventsToJoin = useMemo(() => {
    if (selectedMonth === "ALL") return eventsToJoin;
    
    const monthIndex = MONTHS.indexOf(selectedMonth);
    if (monthIndex === -1) return eventsToJoin;
    
    return eventsToJoin.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate.getMonth() === monthIndex;
    });
  }, [eventsToJoin, selectedMonth]);

  // Reset pagination when month changes
  useEffect(() => {
    setCurrentEventPage(0);
  }, [selectedMonth]);

  // Combine user's created and joined events
  const userEvents = [...userCreatedEvents, ...userJoinedEvents];
  
  // Filter events by upcoming/past and sort by date (closest first)
  const now = new Date();
  const upcomingEvents = userEvents
    .filter(event => new Date(event.startsAt) >= now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const pastEvents = userEvents
    .filter(event => new Date(event.startsAt) < now)
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  
  // Get the next two upcoming events for the small cards (after the first one)
  const nextTwoEvents = upcomingEvents.slice(1, 3);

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
          className={`text-base font-semibold ${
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
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={['top']}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-6 pt-2">
          <Header />
        </View>

        {/* Welcome Message */}
        <View className="mt-6 px-6">
          <Text className="text-2xl font-semibold text-black">
            {greeting}
          </Text>
          <Text className="text-2xl font-semibold text-black">
            {firstName}!
          </Text>
        </View>

        {/* Tabs Section */}
        <View className="mt-6 px-6">
          <View className="relative">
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
        </View>

        {/* Upcoming Events Content */}
        {activeTab === "upcoming" && (
          <>
            {/* Main Upcoming Event Card */}
            <View className="mt-6 px-6">
              {isLoading ? (
                <View className="h-[180px] items-center justify-center rounded-[10px] bg-gray-200">
                  <ActivityIndicator size="large" color="#00B0FF" />
                </View>
              ) : upcomingEvents.length > 0 ? (
                <EventCardUpcoming
                  event={upcomingEvents[0]}
                  onPress={() => {
                    // TODO: Navigate to event details
                  }}
                />
              ) : (
                <View className="h-[180px] items-center justify-center rounded-[10px] border-2 border-dashed border-gray-300 bg-white">
                  <Text className="text-gray-500">No upcoming events</Text>
                </View>
              )}
            </View>

            {/* Two Small Event Cards Side by Side */}
            <View className="mt-6 px-6">
              <View className="flex-row gap-x-3">
                {isLoading ? (
                  <>
                    <View className="flex-1 items-center justify-center rounded-xl bg-gray-100 py-8">
                      <ActivityIndicator size="small" color="#00B0FF" />
                    </View>
                    <View className="flex-1 items-center justify-center rounded-xl bg-gray-100 py-8">
                      <ActivityIndicator size="small" color="#00B0FF" />
                    </View>
                  </>
                ) : nextTwoEvents.length >= 2 ? (
                  nextTwoEvents.map((event, index) => (
                    <View key={event.id} className="flex-1">
                      <EventCardMain
                        event={event}
                        size="small"
                        index={index}
                        onPress={() => {
                          // TODO: Navigate to event details
                        }}
                      />
                    </View>
                  ))
                ) : nextTwoEvents.length === 1 ? (
                  <>
                    <View className="flex-1">
                      <EventCardMain
                        event={nextTwoEvents[0]}
                        size="small"
                        index={0}
                        onPress={() => {
                          // TODO: Navigate to event details
                        }}
                      />
                    </View>
                    <View className="flex-1 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-8">
                      <Text className="text-xs text-gray-400">No more events</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View className="flex-1 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-8">
                      <Text className="text-xs text-gray-400">No events</Text>
                    </View>
                    <View className="flex-1 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-8">
                      <Text className="text-xs text-gray-400">No events</Text>
                    </View>
                  </>
                )}
              </View>
            </View>

            {/* Advertisement Banner */}
            <View className="mt-8 px-5">
              <AdBanner ads={[]} />
            </View>

            {/* Events to Join Section */}
            <View className="mt-8 px-6">
              <View className="flex-row items-baseline gap-x-2">
                <Text className="text-base font-semibold uppercase text-black">
                  Events to Join
                </Text>
                <Text className="text-[10px] text-black">Based on your interests</Text>
              </View>
              
              {/* Filter Row - Month Dropdown and All Toggle */}
              <View className="mt-3 flex-row items-center justify-between">
                {/* Month Dropdown */}
                <TouchableOpacity
                  onPress={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                  className="flex-row items-center"
                >
                  <Text 
                    className="mr-1.5 text-[10px] font-bold"
                    style={{ 
                      color: '#626670',
                      letterSpacing: 0.8
                    }}
                  >
                    {selectedMonth === "ALL" ? "ALL" : selectedMonth}
                  </Text>
                  <Ionicons 
                    name="chevron-down" 
                    size={9} 
                    color="#626670"
                  />
                </TouchableOpacity>
                
                {/* All Toggle */}
                <TouchableOpacity
                  onPress={() => {
                    if (selectedMonth === "ALL") {
                      setSelectedMonth(MONTHS[new Date().getMonth()]);
                    } else {
                      setSelectedMonth("ALL");
                    }
                  }}
                  className="flex-row items-center gap-x-2"
                >
                  <Text 
                    className={`text-[10px] font-bold ${
                      selectedMonth === "ALL" ? "text-[#626670]" : "text-[#969696]"
                    }`}
                    style={{ letterSpacing: 0.8 }}
                  >
                    ALL
                  </Text>
                  <Ionicons 
                    name="filter" 
                    size={12} 
                    color={selectedMonth === "ALL" ? "#626670" : "#969696"}
                  />
                </TouchableOpacity>
              </View>
              
              {/* Underline */}
              <View className="mt-2 h-px bg-[#969696]" />
              
              {/* Month Dropdown Modal */}
              <Modal
                visible={isMonthDropdownOpen}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsMonthDropdownOpen(false)}
              >
                <TouchableOpacity 
                  style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
                  activeOpacity={1}
                  onPress={() => setIsMonthDropdownOpen(false)}
                >
                  <View className="flex-1 items-center justify-center px-4">
                    <TouchableOpacity 
                      activeOpacity={1}
                      className="w-full max-w-xs rounded-lg border border-gray-200 bg-white shadow-lg"
                      style={{ maxHeight: 400 }}
                    >
                      <ScrollView 
                        showsVerticalScrollIndicator={true}
                        bounces={false}
                      >
                        {["ALL", ...MONTHS].map((month, index) => (
                          <TouchableOpacity
                            key={month}
                            onPress={() => {
                              setSelectedMonth(month);
                              setIsMonthDropdownOpen(false);
                            }}
                            className={`px-4 py-3 ${
                              selectedMonth === month ? "bg-gray-50" : ""
                            } ${index < MONTHS.length ? "border-b border-gray-100" : ""}`}
                          >
                            <Text
                              className={`text-[10px] ${
                                selectedMonth === month
                                  ? "font-bold text-gray-900"
                                  : "font-semibold text-gray-700"
                              }`}
                              style={{ 
                                letterSpacing: selectedMonth === month ? 0.8 : 0.5
                              }}
                            >
                              {month}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </Modal>
              
              {/* Events List - Vertical Scroll with List Indicators */}
              {eventsToJoinLoading ? (
                <View className="mt-4 py-8">
                  <ActivityIndicator size="small" color="#626670" />
                </View>
              ) : filteredEventsToJoin.length > 0 ? (
                <View className="mt-4">
                  {filteredEventsToJoin.map((event, index) => (
                    <View key={event.id} className="flex-row">
                      {/* List Indicator - Line with Dot */}
                      <View className="mr-3 items-center" style={{ width: 20 }}>
                        <View 
                          className="rounded-full bg-[#626670]"
                          style={{ width: 8, height: 8 }}
                        />
                        {index < filteredEventsToJoin.length - 1 && (
                          <View 
                            className="bg-[#969696]"
                            style={{ width: 1, flex: 1, marginTop: 4, marginBottom: 16 }}
                          />
                        )}
                      </View>
                      
                      {/* Event Card */}
                      <View className="flex-1">
                        <EventCardMain
                          event={event}
                          size="long"
                          borderColor="#626670"
                          iconColor="#626670"
                          showSpacesLeft={true}
                          onPress={() => {
                            // TODO: Navigate to event details
                          }}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="mt-4 py-8">
                  <Text className="text-center text-gray-500">
                    {selectedMonth === "ALL" 
                      ? "No events to join at this time"
                      : `No events found for ${selectedMonth}`
                    }
                  </Text>
                </View>
              )}
            </View>
          </>
        )}

        {/* Past Events Content */}
        {activeTab === "past" && (
          <View className="mt-6 px-6">
            {isLoading ? (
              <View className="h-[120px] items-center justify-center">
                <ActivityIndicator size="large" color="#00B0FF" />
              </View>
            ) : pastEvents.length > 0 ? (
              <View className="gap-y-4">
                {pastEvents.map((event, index) => (
                  <EventCardMain
                    key={event.id}
                    event={event}
                    size="long"
                    borderColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                    iconColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                    onPress={() => {
                      setSelectedPastEvent(event);
                      setIsPastEventModalVisible(true);
                    }}
                  />
                ))}
              </View>
            ) : (
              <View className="h-[180px] items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white">
                <Text className="text-gray-500">No past events</Text>
              </View>
            )}
          </View>
        )}

        {/* Bottom Padding */}
        <View className="h-8" />
      </ScrollView>

      {/* Past Event Details Modal */}
      <EventDetailsModal
        visible={isPastEventModalVisible}
        event={selectedPastEvent}
        onClose={() => {
          setIsPastEventModalVisible(false);
          setSelectedPastEvent(null);
        }}
        isPastEvent={true}
      />
    </SafeAreaView>
  );
};

const Page = () => {
  const isFacility = useIsFacility();
  
  // Conditionally render facility or individual home screen
  if (isFacility) {
    return <FacilityHomeScreen />;
  }
  
  return <IndividualHomeScreen />;
};

export default Page;

