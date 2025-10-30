import EventCardGradient from "@/components/EventCardGradient";
import EventCardMain from "@/components/EventCardMain";
import Header from "@/components/Header";
import { useUserWelcome } from "@/hooks/useUserWelcome";
import { useCommunityEvents, useLoadAllEvents, useUserCreatedEvents, useUserJoinedEvents } from "@/stores/eventStore";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const Page = () => {
  const { firstName, greeting } = useUserWelcome();
  
  // Event states
  const userCreatedEvents = useUserCreatedEvents();
  const userJoinedEvents = useUserJoinedEvents();
  const communityEvents = useCommunityEvents();
  const loadAllEvents = useLoadAllEvents();
  
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [isLoading, setIsLoading] = useState(true);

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

  // Combine user's created and joined events
  const userEvents = [...userCreatedEvents, ...userJoinedEvents];
  
  // Filter events by upcoming/past
  const now = new Date();
  const upcomingEvents = userEvents.filter(event => new Date(event.startsAt) >= now);
  const pastEvents = userEvents.filter(event => new Date(event.startsAt) < now);
  
  // Get events to suggest (from community events, excluding user's events)
  const userEventIds = userEvents.map(e => e.id);
  const suggestedEvents = communityEvents
    .filter(event => !userEventIds.includes(event.id) && new Date(event.startsAt) >= now)
    .slice(0, 3); // Get 3: 2 for small cards, 1 for events to join section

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
          <View className="flex-row items-center justify-between border-b border-[#969696] pb-3">
            <View className="relative flex-row items-center gap-8">
              {Object.keys(TAB_CONFIG).map((tab) => (
                <TabButton
                  key={tab}
                  tab={tab as TabType}
                  isActive={activeTab === tab}
                  onPress={updateActiveTab}
                />
              ))}
              {/* Animated underline for active tab */}
              <Animated.View 
                className="absolute -bottom-1 h-1 rounded-xl bg-[#3ADE53]"
                style={animatedIndicatorStyle}
              />
            </View>
            
            {/* Filter Button */}
            <TouchableOpacity className="flex-row items-center gap-x-2">
              <Text className="text-[10px] font-bold tracking-widest text-[#626670]">ALL</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Upcoming Events Content */}
        {activeTab === "upcoming" && (
          <>
            {/* Main Large Gradient Event Card */}
            <View className="mt-6 px-6">
              {isLoading ? (
                <View className="h-[180px] items-center justify-center rounded-[10px] bg-gray-200">
                  <ActivityIndicator size="large" color="#00B0FF" />
                </View>
              ) : upcomingEvents.length > 0 ? (
                <EventCardGradient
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
                ) : suggestedEvents.length >= 2 ? (
                  suggestedEvents.slice(0, 2).map((event, index) => (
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
                ) : suggestedEvents.length === 1 ? (
                  <>
                    <View className="flex-1">
                      <EventCardMain
                        event={suggestedEvents[0]}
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

            {/* Events to Join Section */}
            {suggestedEvents.length >= 3 && (
              <View className="mt-8 px-6">
                <View className="flex-row items-baseline gap-x-2">
                  <Text className="text-base font-semibold uppercase text-black">
                    Events to Join
                  </Text>
                  <Text className="text-[10px] text-black">Based on your interests</Text>
                </View>
                
                {/* Filter Buttons */}
                <View className="mt-3 flex-row items-center justify-between">
                  <TouchableOpacity className="flex-row items-center gap-x-2">
                    <Text className="text-[10px] font-bold tracking-widest text-[#626670]">APRIL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row items-center gap-x-2">
                    <Text className="text-[10px] font-bold tracking-widest text-[#626670]">ALL</Text>
                  </TouchableOpacity>
                </View>
                
                {/* Underline */}
                <View className="mt-2 h-px bg-[#969696]" />
                
                {/* Event Card for Events to Join */}
                <View className="mt-4">
                  <EventCardMain
                    event={suggestedEvents[2]}
                    size="long"
                    borderColor="#626670"
                    iconColor="#626670"
                    onPress={() => {
                      // TODO: Navigate to event details
                    }}
                  />
                </View>
              </View>
            )}

            {/* Advertisement Banner */}
            <View className="mt-8 px-5">
              <View className="h-[88px] overflow-hidden rounded-xl bg-gray-200">
                <Image
                  source={require("@/assets/images/bg.jpg")}
                  className="absolute h-full w-full"
                  resizeMode="cover"
                />
                <View className="absolute bottom-0 left-0 right-0 flex-row items-end justify-end p-4">
                  <Text className="text-[15px] font-bold text-black">
                    Advertise with Us
                  </Text>
                </View>
              </View>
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
                    borderColor="#626670"
                    iconColor="#626670"
                    onPress={() => {
                      // TODO: Navigate to event details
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
    </SafeAreaView>
  );
};

export default Page;

