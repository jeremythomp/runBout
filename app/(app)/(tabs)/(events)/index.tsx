import AnimatedTabBar from "@/components/AnimatedTabBar";
import EventCardMain from "@/components/EventCardMain";
import Header from "@/components/Header";
import { Event, getCommunityEventsBySports } from "@/services/EventService";
import { useEventStore, useLoadUserCreatedEvents } from "@/stores/eventStore";
import { useInviteStore } from "@/stores/inviteStore";
import { useUserStore } from "@/stores/userStore";
import { useFocusEffect } from "@react-navigation/native";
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
import { SafeAreaView } from "react-native-safe-area-context";

/** Left rail matches home “Events to Join” (solid accent bar + gray connector). */
function TimelineEventList({
  events,
  onPress,
}: {
  events: Event[];
  onPress: (event: Event) => void;
}) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 20 }}
    >
      <View>
        {events.map((event, index) => {
          const accentColor = index % 2 === 0 ? "#00B0FF" : "#3ADE53";
          const isLast = index === events.length - 1;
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
                  borderColor={accentColor}
                  iconColor={accentColor}
                  showSpacesLeft={true}
                  onPress={onPress}
                />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const Events = () => {
  const [search, setSearch] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [communityEvents, setCommunityEvents] = useState<any[]>([]);
  
  const createdEvents = useEventStore((state) => state.userCreatedEvents || []);
  const loadUserCreatedEvents = useLoadUserCreatedEvents();
  
  // Get current user and sports interests from store
  const currentUser = useUserStore((state) => state.currentUser);
  const loadCurrentUser = useUserStore((state) => state.loadCurrentUser);
  const userSports = useMemo(() => currentUser?.selectedSports || [], [currentUser?.selectedSports]);

  const unreadInviteCount = useInviteStore((s) => s.unreadInviteCount);
  const fetchUnreadInviteCount = useInviteStore((s) => s.fetchUnreadInviteCount);

  useFocusEffect(
    useCallback(() => {
      void fetchUnreadInviteCount();
    }, [fetchUnreadInviteCount])
  );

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

  const EVENTS_TABS = useMemo(
    () => [
      { key: "upcoming", label: "Upcoming Events" },
      { key: "past", label: "Past Events" },
    ],
    []
  );

  // Handle event card press — navigate to the full event detail screen.
  const handleEventPress = useCallback((event: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: event.id } });
  }, []);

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
      <View className="mt-6 flex-row items-stretch justify-between gap-x-4">
        <View className="min-w-0 flex-1 flex-col justify-between rounded-xl bg-white p-4">
          <View>
            <Text className="text-xl font-bold">Host{"\n"}an Event</Text>
            <Text className="my-2 leading-tight">
              Plan it. Invite friends. Make it happen!
            </Text>
          </View>
          <TouchableOpacity
            className="center rounded-xl bg-[#53E8F9] p-2"
            onPress={() => router.push("/(app)/(tabs)/(create)")}
          >
            <Text className="text-center font-bold">Create Event</Text>
          </TouchableOpacity>
        </View>

        <View className="min-w-0 flex-1 flex-col justify-between rounded-xl bg-white p-4">
          <View>
            <Text className="text-xl font-bold">
              {unreadInviteCount > 0 ? (
                <>
                  You&apos;ve{"\n"}Got Invites
                </>
              ) : (
                "Invites"
              )}
            </Text>
            <Text className="my-2 leading-tight">
              {unreadInviteCount > 0
                ? `You've got ${unreadInviteCount} new invite${unreadInviteCount === 1 ? "" : "s"}. RSVP before they fill up.`
                : "No new invites right now"}
            </Text>
          </View>
          <TouchableOpacity
            className="center rounded-xl bg-[#51F582] p-2"
            onPress={() => router.push("/(app)/invites")}
          >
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
      <AnimatedTabBar
        tabs={EVENTS_TABS}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as "upcoming" | "past")}
        containerClassName="relative mt-8"
        tabRowClassName="flex-row items-center gap-8 pb-3"
        tabClassName=""
        activeTextClassName="text-xl font-bold text-black"
        inactiveTextClassName="text-xl font-bold text-[#969696]"
        separatorClassName="h-px bg-[#969696]"
      />

      {/* Tab content */}
      <View className="mt-5 flex-1">
        {activeTab === "upcoming" ? (
          <View>
            {upcomingEvents.length > 0 ? (
              <TimelineEventList events={upcomingEvents} onPress={handleEventPress} />
            ) : (
              <Text className="text-gray-500">
                No upcoming events in the next month.
              </Text>
            )}
          </View>
        ) : (
          <View>
            {pastEvents.length > 0 ? (
              <TimelineEventList events={pastEvents} onPress={handleEventPress} />
            ) : (
              <Text className="text-gray-500">No past events to display.</Text>
            )}
          </View>
        )}
      </View>

    </SafeAreaView>
  );
};

export default Events;
