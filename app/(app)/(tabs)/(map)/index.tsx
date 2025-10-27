import Header from "@/components/Header";
import MapViewComponent from "@/components/MapViewComponent";
import { useCommunityEvents, useLoadCommunityEvents, useLoadUserCreatedEvents, useUserCreatedEvents } from '@/stores/eventStore';
import { useInitializeSports, useLoadUserSportsInterests, useUserSportsInterests } from '@/stores/sportsStore';
import { getAuth } from '@react-native-firebase/auth';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from "react-native-safe-area-context";

// Constants
const TAB_CONFIG = {
  'your-events': { left: 0, width: 112, label: 'Your Events' },
  'community-events': { left: 120, width: 176, label: 'Community Events' }
} as const;

type TabType = keyof typeof TAB_CONFIG;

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

// Tab Button Component
const TabButton = React.memo(({ 
  tab, 
  isActive, 
  onPress 
}: { 
  tab: TabType; 
  isActive: boolean; 
  onPress: (tab: TabType) => void; 
}) => (
  <TouchableOpacity onPress={() => onPress(tab)}>
    <Text 
      className={`text-xl font-bold ${
        isActive ? 'text-black' : 'text-[#969696]'
      }`}
    >
      {TAB_CONFIG[tab].label}
    </Text>
  </TouchableOpacity>
));

TabButton.displayName = 'TabButton';

// Title Section Component
const TitleSection = React.memo(() => (
  <View className="mt-8 flex-row items-center justify-between">
    <Text className="text-3xl font-bold text-gray-800">Map View</Text>
  </View>
));

TitleSection.displayName = 'TitleSection';

export default function MapScreen() {
  const [activeTab, setActiveTab] = useState<TabType>('your-events');
  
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
  
  // Animated values for position and width
  const indicatorLeft = useSharedValue(0);
  const indicatorWidth = useSharedValue<number>(TAB_CONFIG['your-events'].width);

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

  // Load events when component mounts or when tab changes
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
    }
  }, [activeTab, loadCommunityEvents, loadUserCreatedEvents]);


  // Filter community events based on user's sports interests
  const filteredCommunityEvents = useMemo(() => {
    if (activeTab !== 'community-events') {
      return [];
    }
    
    // If user has no sports interests, show all events (fallback)
    if (userSportsInterests.length === 0) {
      return communityEvents;
    }
    
    // Convert user's sport IDs to event types for comparison (case-insensitive)
    const userEventTypes = userSportsInterests.map(sportId => 
      SPORT_ID_TO_EVENT_TYPE[sportId]?.toLowerCase()
    ).filter(Boolean); // Remove any undefined mappings
    
    const filtered = communityEvents.filter(event => 
      userEventTypes.includes(event.type.toLowerCase())
    );
    
    return filtered;
  }, [activeTab, communityEvents, userSportsInterests]);

  // Filter user created events based on user's sports interests
  const filteredUserCreatedEvents = useMemo(() => {
    if (activeTab !== 'your-events') {
      return [];
    }
    
    // If user has no sports interests, show all user created events (fallback)
    if (userSportsInterests.length === 0) {
      return userCreatedEvents;
    }
    
    // Convert user's sport IDs to event types for comparison (case-insensitive)
    const userEventTypes = userSportsInterests.map(sportId => 
      SPORT_ID_TO_EVENT_TYPE[sportId]?.toLowerCase()
    ).filter(Boolean); // Remove any undefined mappings
    
    const filtered = userCreatedEvents.filter(event => 
      userEventTypes.includes(event.type.toLowerCase())
    );
    
    return filtered;
  }, [activeTab, userCreatedEvents, userSportsInterests]);

  const updateActiveTab = useCallback((tab: TabType) => {
    setActiveTab(tab);
    
    const config = TAB_CONFIG[tab];
    indicatorLeft.value = withTiming(config.left, { 
      duration: 300, 
      easing: Easing.out(Easing.cubic) 
    });
    indicatorWidth.value = withTiming(config.width, { 
      duration: 300, 
      easing: Easing.out(Easing.cubic) 
    });
  }, [indicatorLeft, indicatorWidth]);

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    left: indicatorLeft.value,
    width: indicatorWidth.value,
  }));

  // Determine which events to show based on active tab
  const eventsToShow = activeTab === 'community-events' ? filteredCommunityEvents : filteredUserCreatedEvents;

 

  return (
    <SafeAreaView className="relative mx-8 flex-1">
      <Header />
      <TitleSection />

      <View className="relative mt-8 flex-row items-center gap-8 border-b border-[#969696] pb-4">
        {Object.keys(TAB_CONFIG).map((tab) => (
          <TabButton
            key={tab}
            tab={tab as TabType}
            isActive={activeTab === tab}
            onPress={updateActiveTab}
          />
        ))}
        {/* Active tab indicator */}
        <Animated.View 
          className="absolute -bottom-1 h-1.5 rounded-xl bg-[#3ADE53]"
          style={animatedIndicatorStyle}
        />
      </View>
      <View className="relative mt-2 flex-1">

        
        {/* Map */}
        <MapViewComponent 
          events={eventsToShow} 
          userCreatedEvents={userCreatedEvents}
        />
      </View>
    </SafeAreaView>
  );
}
