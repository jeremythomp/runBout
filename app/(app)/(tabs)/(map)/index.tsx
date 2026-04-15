import AnimatedTabBar from "@/components/AnimatedTabBar";
import Header from "@/components/Header";
import MapViewComponent from "@/components/MapViewComponent";
import { Facility, getAllFacilities } from '@/services/FacilityService';
import { useCommunityEvents, useLoadCommunityEvents, useLoadUserCreatedEvents, useUserCreatedEvents } from '@/stores/eventStore';
import { useInitializeSports, useLoadUserSportsInterests, useUserSportsInterests } from '@/stores/sportsStore';
import { getAuth } from '@react-native-firebase/auth';
import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MAP_TABS = [
  { key: 'your-events', label: 'Your Events' },
  { key: 'community-events', label: 'Community Events' },
  { key: 'facilities', label: 'Facilities' },
];

type TabType = 'your-events' | 'community-events' | 'facilities';

// Sport ID to Event Type mapping
const SPORT_ID_TO_EVENT_TYPE: Record<string, string> = {
  'basketball': 'basketball',
  'cricket': 'cricket',
  'football': 'football',
  'hockey': 'hockey',
  'hiking': 'hiking',
  'circuit-training': 'circuit training',
  'road-tennis': 'road tennis',
  'pickleball': 'pickleball',
  'running': 'running',
  'skating': 'skating', // Fixed: Database has lowercase s
  'tennis': 'tennis',
  'volleyball': 'volleyball', // Fixed: Database has lowercase v
};

// Title Section Component
const TitleSection = React.memo(() => (
  <View className="mt-8 flex-row items-center justify-between">
    <Text className="text-3xl font-bold text-gray-800">Map View</Text>
  </View>
));

TitleSection.displayName = 'TitleSection';

export default function MapScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('your-events');

  // Facilities state
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(false);
  
  // Get events and loading state from store
  const communityEvents = useCommunityEvents();
  const userCreatedEvents = useUserCreatedEvents();
  const loadCommunityEvents = useLoadCommunityEvents();
  const loadUserCreatedEvents = useLoadUserCreatedEvents();
  
  // Get user's sports interests
  const userSportsInterests = useUserSportsInterests();
  const loadUserSportsInterests = useLoadUserSportsInterests();
  
  // Get initialization function
  const initializeSports = useInitializeSports();
  
  // Initialize sports and load user sports interests when component mounts
  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return;
    }
    
    initializeSports();
    loadUserSportsInterests().catch(error => {
      console.error('Error loading sports interests:', error);
    });
  }, [initializeSports, loadUserSportsInterests]);

  // Load events or facilities when tab changes
  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      return;
    }
    
    if (activeTab === 'community-events') {
      loadCommunityEvents().catch(error => {
        console.error('Error loading community events:', error);
      });
    } else if (activeTab === 'your-events') {
      loadUserCreatedEvents().catch(error => {
        console.error('Error loading user created events:', error);
      });
    } else if (activeTab === 'facilities') {
      setFacilitiesLoading(true);
      getAllFacilities()
        .then(setFacilities)
        .catch(error => {
          console.error('Error loading facilities:', error);
        })
        .finally(() => setFacilitiesLoading(false));
    }
  }, [activeTab, loadCommunityEvents, loadUserCreatedEvents]);


  // Filter community events based on user's sports interests and upcoming date range
  const filteredCommunityEvents = useMemo(() => {
    if (activeTab !== 'community-events') {
      return [];
    }

    const now = new Date();
    const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const upcomingEvents = communityEvents.filter(
      event => event.startsAt >= now && event.startsAt <= twoWeeksFromNow
    );

    // If user has no sports interests, show all upcoming events (fallback)
    if (userSportsInterests.length === 0) {
      return upcomingEvents;
    }
    
    // Convert user's sport IDs to event types for comparison (case-insensitive)
    const userEventTypes = userSportsInterests.map(sportId => 
      SPORT_ID_TO_EVENT_TYPE[sportId]?.toLowerCase()
    ).filter(Boolean); // Remove any undefined mappings
    
    return upcomingEvents.filter(event => 
      userEventTypes.includes(event.type.toLowerCase())
    );
  }, [activeTab, communityEvents, userSportsInterests]);

  // Filter user created events based on user's sports interests and upcoming date range
  const filteredUserCreatedEvents = useMemo(() => {
    if (activeTab !== 'your-events') {
      return [];
    }

    const now = new Date();
    const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const upcomingEvents = userCreatedEvents.filter(
      event => event.startsAt >= now && event.startsAt <= twoWeeksFromNow
    );

    // If user has no sports interests, show all upcoming user created events (fallback)
    if (userSportsInterests.length === 0) {
      return upcomingEvents;
    }
    
    // Convert user's sport IDs to event types for comparison (case-insensitive)
    const userEventTypes = userSportsInterests.map(sportId => 
      SPORT_ID_TO_EVENT_TYPE[sportId]?.toLowerCase()
    ).filter(Boolean); // Remove any undefined mappings
    
    return upcomingEvents.filter(event => 
      userEventTypes.includes(event.type.toLowerCase())
    );
  }, [activeTab, userCreatedEvents, userSportsInterests]);

  // Determine which events to show based on active tab
  const eventsToShow = activeTab === 'community-events' ? filteredCommunityEvents : filteredUserCreatedEvents;

 

  return (
    <SafeAreaView className="relative mx-8 flex-1">
      <Header />
      <TitleSection />

      <AnimatedTabBar
        tabs={MAP_TABS}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as TabType)}
        containerClassName="relative mt-8"
        tabRowClassName="flex-row items-center gap-8 border-b border-[#969696] pb-4"
        tabClassName=""
        activeTextClassName="text-base font-semibold text-black"
        inactiveTextClassName="text-base font-semibold text-[#969696]"
        indicatorClassName="absolute -bottom-1 h-1.5 rounded-xl bg-[#3ADE53]"
        indicatorTranslateY={0}
      />
      <View className="relative mt-2 flex-1">

        
        {/* Map */}
        <MapViewComponent 
          events={eventsToShow} 
          userCreatedEvents={userCreatedEvents}
          facilities={facilities}
          facilitiesLoading={facilitiesLoading}
          activeTab={activeTab}
          onJoinedOrLeft={() => {
            void loadCommunityEvents(true);
            void loadUserCreatedEvents(true);
          }}
        />
      </View>
    </SafeAreaView>
  );
}
