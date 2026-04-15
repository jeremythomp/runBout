import AdBanner from "@/components/AdBanner";
import AnimatedTabBar from "@/components/AnimatedTabBar";
import EventCardMain from "@/components/EventCardMain";
import EventCardUpcoming from "@/components/EventCardUpcoming";
import EventDetailsModal from "@/components/EventDetailsModal";
import Header from "@/components/Header";
import { useUserWelcome } from "@/hooks/useUserWelcome";
import { Ad, getActiveAds } from "@/services/AdminService";
import { Event, getEventById, getEventsToJoin } from "@/services/EventService";
import { useCommunityEvents, useLoadAllEvents, useUserCreatedEvents, useUserJoinedEvents } from "@/stores/eventStore";
import { useCurrentUser, useIsFacility } from "@/stores/userStore";
import { getAuth } from "@react-native-firebase/auth";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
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
  const [activeAds, setActiveAds] = useState<Ad[]>([]);

  const [joinDetailEvent, setJoinDetailEvent] = useState<Event | null>(null);
  const [joinDetailVisible, setJoinDetailVisible] = useState(false);
  const joinDetailEventRef = useRef<Event | null>(null);
  joinDetailEventRef.current = joinDetailEvent;

  const openJoinableEventDetail = useCallback((event: Event) => {
    setJoinDetailEvent(event);
    setJoinDetailVisible(true);
  }, []);

  const closeJoinDetailModal = useCallback(() => {
    setJoinDetailVisible(false);
    setJoinDetailEvent(null);
  }, []);

  const handleJoinedOrLeftHome = useCallback(async () => {
    const id = joinDetailEventRef.current?.id;
    if (id) {
      try {
        const fresh = await getEventById(id);
        if (fresh) setJoinDetailEvent(fresh);
      } catch (e) {
        console.error("Error refreshing event detail:", e);
      }
    }
    const auth = getAuth();
    const u = auth.currentUser;
    const sports = currentUser?.selectedSports || [];
    if (u && sports.length > 0) {
      try {
        const events = await getEventsToJoin(sports, u.uid);
        setEventsToJoin(events);
      } catch (e) {
        console.error("Error refreshing events to join:", e);
      }
    }
    await loadAllEvents(true);
  }, [currentUser?.selectedSports, loadAllEvents]);

  const HOME_TABS = useMemo(
    () => [
      { key: "upcoming", label: "Upcoming Events" },
      { key: "past", label: "Past Events" },
    ],
    []
  );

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

  // Load active ads when user is authenticated
  useEffect(() => {
    if (!currentUser) {
      setActiveAds([]);
      return;
    }
    getActiveAds()
      .then(setActiveAds)
      .catch((err) => {
        console.error("Error loading active ads:", err);
        setActiveAds([]);
      });
  }, [currentUser?.id]);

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
        <AnimatedTabBar
          tabs={HOME_TABS}
          activeTab={activeTab}
          onTabChange={(key) => setActiveTab(key as "upcoming" | "past")}
          containerClassName="mt-6 px-6"
          tabRowClassName="flex-row items-center gap-8 pb-3"
          tabClassName=""
          activeTextClassName="text-base font-semibold text-black"
          inactiveTextClassName="text-base font-semibold text-[#969696]"
          separatorClassName="h-px bg-[#969696]"
        />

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
                  onPress={() => openJoinableEventDetail(upcomingEvents[0])}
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
                        onPress={() => openJoinableEventDetail(event)}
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
                        onPress={() => openJoinableEventDetail(nextTwoEvents[0])}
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
              <AdBanner ads={activeAds} />
            </View>

            {/* Events to Join Section */}
            <View className="mt-8 px-6">
              <View className="flex-row items-baseline gap-x-2">
                <Text className="text-lg font-bold uppercase text-black">
                  Events to Join
                </Text>
                <Text className="text-[11px] text-black">Based on your interests</Text>
              </View>
              
              {/* Filter Row - Month Dropdown and All Toggle */}
              <View className="mt-3 flex-row items-center justify-between">
                {/* Month Dropdown */}
                <TouchableOpacity
                  onPress={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                  className="flex-row items-center gap-x-1"
                >
                  <Text 
                    className="text-[10px] font-bold"
                    style={{ 
                      color: '#626670',
                      letterSpacing: 0.8
                    }}
                  >
                    {selectedMonth === "ALL" ? "ALL" : selectedMonth}
                  </Text>
                  <Text style={{ color: '#626670', fontSize: 8 }}>▼</Text>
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
                  className="flex-row items-center gap-x-1.5"
                >
                  <Text 
                    className={`text-[10px] font-bold ${
                      selectedMonth === "ALL" ? "text-[#626670]" : "text-[#969696]"
                    }`}
                    style={{ letterSpacing: 0.8 }}
                  >
                    ALL
                  </Text>
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__filters.png")}
                    style={{
                      width: 14,
                      height: 14,
                      tintColor: selectedMonth === "ALL" ? "#626670" : "#969696",
                    }}
                    resizeMode="contain"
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
                  {filteredEventsToJoin.map((event, index) => {
                    const accentColor = index % 2 === 0 ? "#00B0FF" : "#3ADE53";
                    const isLast = index === filteredEventsToJoin.length - 1;
                    // Card height is fixed at 108; gap between cards is 12
                    const barHeight = 108;
                    const connectorHeight = isLast ? 0 : 12;
                    return (
                      <View
                        key={event.id}
                        style={{ flexDirection: "row", marginBottom: isLast ? 0 : connectorHeight }}
                      >
                        {/* Timeline Bar Column */}
                        <View style={{ width: 14, marginRight: 8, alignItems: "center" }}>
                          {/* Solid bar spans card height */}
                          <View
                            style={{
                              width: 4,
                              height: barHeight,
                              backgroundColor: accentColor,
                              borderRadius: 2,
                            }}
                          />
                          {/* Thin connector to next card */}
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

                        {/* Event Card */}
                        <View style={{ flex: 1 }}>
                          <EventCardMain
                            event={event}
                            size="long"
                            borderColor={accentColor}
                            iconColor={accentColor}
                            showSpacesLeft={true}
                            onPress={() => openJoinableEventDetail(event)}
                          />
                        </View>
                      </View>
                    );
                  })}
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
        showJoinLeaveActions={false}
      />

      {/* Upcoming / joinable event detail (join & leave) */}
      <EventDetailsModal
        visible={joinDetailVisible}
        event={joinDetailEvent}
        onClose={closeJoinDetailModal}
        isPastEvent={false}
        showJoinLeaveActions
        onJoinedOrLeft={handleJoinedOrLeftHome}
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

