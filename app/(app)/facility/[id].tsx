import EventAboutCard from "@/components/eventDetail/EventAboutCard";
import EventLocationCard from "@/components/eventDetail/EventLocationCard";
import EventMetaGrid from "@/components/eventDetail/EventMetaGrid";
import FacilityEquipmentCard from "@/components/facilityDetail/FacilityEquipmentCard";
import FacilityHero, {
  HERO_EXPANDED_HEIGHT,
} from "@/components/facilityDetail/FacilityHero";
import FacilityHoursCard from "@/components/facilityDetail/FacilityHoursCard";
import UpcomingEventsSection from "@/components/facilityDetail/UpcomingEventsSection";
import { Event, getFacilityEvents } from "@/services/EventService";
import { Facility, getFacilityById } from "@/services/FacilityService";
import { isOpenAt, todayKey } from "@/utils/openingHours";
import { formatFacilityShareMessage } from "@/utils/facilityShare";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  StatusBar,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CONTENT_TOP_PADDING = 40;
const COMPACT_HEADER_EXTRA = 56;

const FacilityDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [facility, setFacility] = useState<Facility | null>(null);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const collapsedHeaderHeight = insets.top + COMPACT_HEADER_EXTRA;

  const loadData = useCallback(async () => {
    if (!id) {
      setLoadError("Facility not found");
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setLoadError(null);

      const [facilityData, allEvents] = await Promise.all([
        getFacilityById(id),
        getFacilityEvents(id, id).catch(() => [] as Event[]),
      ]);

      if (!facilityData) {
        setLoadError("Facility not found");
        return;
      }

      setFacility(facilityData);

      const now = Date.now();
      const future = allEvents
        .filter((e) => new Date(e.startsAt).getTime() >= now)
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
      setUpcomingEvents(future);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load facility");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isOpen = useMemo(() => {
    const hours = facility?.openingHours;
    if (!hours) return null;
    return isOpenAt(hours[todayKey()]);
  }, [facility]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(tabs)/(home)");
  }, []);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#EBEFF2",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color="#00B0FF" />
      </View>
    );
  }

  if (loadError || !facility) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#EBEFF2",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 24,
        }}
      >
        <StatusBar barStyle="dark-content" />
        <Text
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: "#000000",
            marginBottom: 12,
            textAlign: "center",
          }}
        >
          {loadError || "Facility not found"}
        </Text>
        <Text
          style={{ color: "#00B0FF", fontWeight: "600" }}
          onPress={handleBack}
        >
          Go back
        </Text>
      </View>
    );
  }

  const amenityTags = (facility.amenities || [])
    .filter((a) => a.isAvailable !== false)
    .map((a) => a.name);

  const sportsOffered = (facility.facilityFeatures || [])
    .map((f) => f.name)
    .filter(Boolean)
    .join(", ");

  const metaItems: React.ComponentProps<typeof EventMetaGrid>["items"] = [
    ...(sportsOffered
      ? [
          {
            icon: "trophy-outline" as const,
            label: "Sports",
            value: sportsOffered,
          },
        ]
      : []),
    {
      icon: "calendar-outline" as const,
      label: "Upcoming Events",
      value: upcomingEvents.length > 0 ? `${upcomingEvents.length}` : "None",
    },
    ...(facility.amenities && facility.amenities.length > 0
      ? [
          {
            icon: "checkmark-circle-outline" as const,
            label: "Amenities",
            value: `${facility.amenities.filter((a) => a.isAvailable !== false).length} available`,
          },
        ]
      : []),
    ...(facility.phone
      ? [
          {
            icon: "call-outline" as const,
            label: "Phone",
            value: facility.phone,
          },
        ]
      : []),
  ];

  const coordinates: [number, number] | undefined =
    facility.location.latitude && facility.location.longitude
      ? [facility.location.latitude, facility.location.longitude]
      : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: "#EBEFF2" }}>
      <StatusBar barStyle="light-content" />

      <FacilityHero
        scrollY={scrollY}
        name={facility.facilityName}
        facilityType={facility.facilityType}
        isOpen={isOpen}
        topInset={insets.top}
        collapsedHeight={collapsedHeaderHeight}
        onBack={handleBack}
        address={facility.address}
        coordinates={coordinates}
        shareMessage={formatFacilityShareMessage({
          name: facility.facilityName,
          facilityType: facility.facilityType,
          description: facility.description,
          address: facility.address || facility.location.address,
          coordinates,
          phone: facility.phone,
          openingHours: facility.openingHours,
        })}
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: HERO_EXPANDED_HEIGHT + CONTENT_TOP_PADDING,
          paddingHorizontal: 20,
          paddingBottom: 48,
        }}
      >
        <UpcomingEventsSection events={upcomingEvents} />

        <EventAboutCard
          title="About this facility"
          description={facility.description}
          tags={amenityTags.length > 0 ? amenityTags : undefined}
        />

        <FacilityHoursCard openingHours={facility.openingHours} />

        {metaItems.length > 0 && <EventMetaGrid items={metaItems} />}

        <EventLocationCard
          venue={facility.facilityName}
          address={facility.address || facility.location.address}
          coordinates={coordinates}
        />

        <FacilityEquipmentCard equipment={facility.equipment} />

        <View style={{ height: 16 }} />
      </Animated.ScrollView>
    </View>
  );
};

export default FacilityDetailScreen;
