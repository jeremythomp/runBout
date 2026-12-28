import FacilityCardCarousel from '@/components/FacilityCardCarousel';
import { Event } from '@/services/EventService';
import { Facility } from '@/services/FacilityService';
import { getSportMarkerIcon, SPORTS_MARKER_ICONS } from '@/utils/icons';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, ListRenderItem, Platform, StyleSheet, View, ViewabilityConfig, ViewToken } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import EventCardMain from './EventCardMain';
import SportsFilterOverlay from './SportsFilterOverlay';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Map event types to sport marker IDs (case-insensitive)
const getMarkerIconForEventType = (eventType: string) => {
  const eventTypeToSportId: Record<string, keyof typeof SPORTS_MARKER_ICONS> = {
    'basketball': 'basketball',
    'cricket': 'cricket',
    'football': 'football',
    'hockey': 'hockey',
    'hiking': 'hiking',
    'circuit training': 'circuit-training',
    'road tennis': 'road-tennis',
    'pickleball': 'pickleball',
    'running': 'running',
    'skating': 'skating',
    'tennis': 'tennis',
    'volleyball': 'volleyball',
  };
  
  const sportId = eventTypeToSportId[eventType.toLowerCase()];
  return sportId ? getSportMarkerIcon(sportId) : null;
};

interface MapComponentProps {
  initialRegion?: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  events?: Event[];
  markers?: {
    id: string;
    coordinate: {
      latitude: number;
      longitude: number;
    };
    title?: string;
    description?: string;
  }[];
  userCreatedEvents?: Event[];
  facilities?: Facility[];
  facilitiesLoading?: boolean;
  activeTab?: string;
}

const CARD_WIDTH = 332;
const CARD_MARGIN = 16; // mr-4

// Teardrop pin: circle + rotated-square tip pulled ~55% up into the circle
// so the two shapes merge into one continuous silhouette.
export const FacilityMapMarker = React.memo(({ isSelected }: { isSelected: boolean }) => {
  const circleSize = isSelected ? 48 : 38;
  const iconSize = isSelected ? 24 : 20;
  // Diamond (rotated square) — wide enough that its corners reach the circle edges
  const tipSize = Math.round(circleSize * 0.52);
  // Pull the tip up so only ~45% of it peeks below the circle
  const tipOverlap = Math.round(tipSize * 0.55);

  return (
    <View style={markerStyles.wrapper}>
      <View style={[
        markerStyles.circle,
        {
          width: circleSize,
          height: circleSize,
          borderRadius: circleSize / 2,
          zIndex: 1,
        },
      ]}>
        <Ionicons name="business" size={iconSize} color="#FFFFFF" />
      </View>
      <View style={[
        markerStyles.pointer,
        {
          width: tipSize,
          height: tipSize,
          borderRadius: Math.round(tipSize * 0.18),
          marginTop: -tipOverlap,
        },
      ]} />
    </View>
  );
});
FacilityMapMarker.displayName = 'FacilityMapMarker';

const markerStyles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  circle: {
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  pointer: {
    backgroundColor: '#111111',
    transform: [{ rotate: '45deg' }],
  },
});

const MapViewComponent: React.FC<MapComponentProps> = ({ 
  initialRegion = {
    latitude: 13.1939,
    longitude: -59.5432,
    latitudeDelta: 0.13,
    longitudeDelta: 0.13,
  },
  events = [],
  markers = [],
  userCreatedEvents = [],
  facilities = [],
  activeTab = 'your-events',
}) => {
  const isFacilitiesTab = activeTab === 'facilities';

  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>();

  const [selectedFacilityId, setSelectedFacilityId] = useState<string | undefined>();

  /** Google Maps on Android needs this true briefly so custom Marker views (building icon) rasterize. */
  const [androidFacilityTracksView, setAndroidFacilityTracksView] = useState(
    () => Platform.OS === 'android'
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    if (!isFacilitiesTab || facilities.length === 0) return;
    setAndroidFacilityTracksView(true);
    const id = setTimeout(() => setAndroidFacilityTracksView(false), 2500);
    return () => clearTimeout(id);
  }, [isFacilitiesTab, facilities, selectedFacilityId]);

  const mapRef = useRef<MapView>(null);
  const eventFlatListRef = useRef<FlatList>(null);
  const facilityFlatListRef = useRef<FlatList>(null);

  const eventTypeToSportId: Record<string, string> = {
    'basketball': 'basketball',
    'cricket': 'cricket',
    'football': 'football',
    'hockey': 'hockey',
    'hiking': 'hiking',
    'circuit training': 'circuit-training',
    'road tennis': 'road-tennis',
    'pickleball': 'pickleball',
    'running': 'running',
    'skating': 'skating',
    'tennis': 'tennis',
    'volleyball': 'volleyball',
  };

  // Filter events based on selected sports; empty selection shows all events
  const filteredEvents = selectedSports.length > 0
    ? events.filter(event => {
        const eventSportId = eventTypeToSportId[event.type.toLowerCase()];
        return eventSportId !== undefined && selectedSports.includes(eventSportId);
      })
    : events;

  const handleToggleSport = (sportId: string) => {
    setSelectedSports(prev =>
      prev.includes(sportId) ? prev.filter(s => s !== sportId) : [...prev, sportId]
    );
    setSelectedEventId(undefined);
  };

  // ── Event handlers ──────────────────────────────────────────────────────────

  const handleMarkerPress = (event: Event) => {
    setSelectedEventId(event.id);
    const eventIndex = filteredEvents.findIndex(e => e.id === event.id);
    if (eventIndex !== -1 && eventFlatListRef.current) {
      eventFlatListRef.current.scrollToIndex({ index: eventIndex, animated: true });
    }
  };

  const handleEventPress = useCallback((event: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: event.id } });
  }, []);

  const viewabilityConfig: ViewabilityConfig = {
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 0,
  };

  const handleViewableEventChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0) {
      const event = viewableItems[0].item as Event;
      setSelectedEventId(event.id);
      if (mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: event.location.coordinates[0],
            longitude: event.location.coordinates[1],
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          },
          500
        );
      }
    }
  }, []);

  // ── Facility handlers ───────────────────────────────────────────────────────

  const handleFacilityMarkerPress = useCallback((facility: Facility) => {
    setSelectedFacilityId(facility.id);
    const index = facilities.findIndex(f => f.id === facility.id);
    if (index !== -1 && facilityFlatListRef.current) {
      facilityFlatListRef.current.scrollToIndex({ index, animated: true });
    }
    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: facility.location.latitude,
          longitude: facility.location.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        500
      );
    }
  }, [facilities]);

  const handleFacilityCardPress = useCallback((facility: Facility) => {
    router.push({ pathname: '/(app)/facility/[id]', params: { id: facility.id } });
  }, []);

  const handleViewableFacilityChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0) {
      const facility = viewableItems[0].item as Facility;
      setSelectedFacilityId(facility.id);
      if (mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: facility.location.latitude,
            longitude: facility.location.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          },
          500
        );
      }
    }
  }, []);

  // ── FlatList helpers ────────────────────────────────────────────────────────

  const getInitialScrollOffset = () => {
    const centerOffset = (screenWidth - CARD_WIDTH) / 2;
    return centerOffset - CARD_MARGIN;
  };

  const getEventInitialScrollIndex = () => {
    if (filteredEvents.length === 0) return undefined;
    if (!selectedEventId) return 0;
    const index = filteredEvents.findIndex(e => e.id === selectedEventId);
    return index >= 0 ? index : 0;
  };

  const renderEventCard: ListRenderItem<Event> = useCallback(({ item }) => (
    <EventCardMain event={item} onPress={handleEventPress} />
  ), [handleEventPress]);

  const eventKeyExtractor = useCallback((item: Event) => item.id, []);

  const eventGetItemLayout = useCallback((_: ArrayLike<Event> | null | undefined, index: number) => ({
    length: CARD_WIDTH + CARD_MARGIN,
    offset: (CARD_WIDTH + CARD_MARGIN) * index,
    index,
  }), []);

  const renderFacilityCard: ListRenderItem<Facility> = useCallback(({ item }) => (
    <FacilityCardCarousel
      facility={item}
      isSelected={item.id === selectedFacilityId}
      onPress={handleFacilityCardPress}
    />
  ), [selectedFacilityId, handleFacilityCardPress]);

  const facilityKeyExtractor = useCallback((item: Facility) => item.id, []);

  const facilityGetItemLayout = useCallback((_: ArrayLike<Facility> | null | undefined, index: number) => ({
    length: CARD_WIDTH + CARD_MARGIN,
    offset: (CARD_WIDTH + CARD_MARGIN) * index,
    index,
  }), []);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        // Android: require Google basemap (tiles) — needs valid Maps SDK key + SHA-1 in Google Cloud.
        // iOS: omit provider to use Apple MapKit (default).
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        mapType="standard"
        initialRegion={initialRegion}
        showsUserLocation={true}
        showsMyLocationButton={true}
        showsCompass={true}
        showsScale={true}
      >
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            coordinate={marker.coordinate}
            title={marker.title}
            description={marker.description}
          />
        ))}

        {/* Event markers — only in events mode */}
        {!isFacilitiesTab && filteredEvents.map((event) => {
          const customIcon = getMarkerIconForEventType(event.type);
          const isSelected = event.id === selectedEventId;
          return (
            <Marker
              key={`event-${event.id}`}
              coordinate={{
                latitude: event.location.coordinates[0],
                longitude: event.location.coordinates[1],
              }}
              image={customIcon || undefined}
              onPress={() => handleMarkerPress(event)}
              tracksViewChanges={false}
              opacity={isSelected ? 0.7 : 1}
            />
          );
        })}

        {/* Facility markers — only in facilities mode */}
        {isFacilitiesTab && facilities.map((facility) => {
          const isSelected = selectedFacilityId === facility.id;
          return (
            <Marker
              key={`facility-${facility.id}-${isSelected ? 's' : 'u'}`}
              coordinate={{
                latitude: facility.location.latitude,
                longitude: facility.location.longitude,
              }}
              onPress={() => handleFacilityMarkerPress(facility)}
              tracksViewChanges={
                Platform.OS === 'android' ? androidFacilityTracksView : false
              }
              anchor={{ x: 0.5, y: 1 }}
              opacity={isSelected ? 0.7 : 1}
            >
              <FacilityMapMarker isSelected={isSelected} />
            </Marker>
          );
        })}
      </MapView>

      {/* Sports filter — only in events mode */}
      {!isFacilitiesTab && (
        <SportsFilterOverlay
          onToggleSport={handleToggleSport}
          selectedSports={selectedSports}
        />
      )}

      {/* Event carousel */}
      {!isFacilitiesTab && (
        <View className="absolute bottom-24 z-30 w-full">
          <FlatList
            ref={eventFlatListRef}
            data={filteredEvents}
            keyExtractor={eventKeyExtractor}
            renderItem={renderEventCard}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: getInitialScrollOffset() }}
            snapToInterval={CARD_WIDTH + CARD_MARGIN}
            decelerationRate="fast"
            snapToAlignment="center"
            initialScrollIndex={getEventInitialScrollIndex()}
            getItemLayout={eventGetItemLayout}
            viewabilityConfig={viewabilityConfig}
            onViewableItemsChanged={handleViewableEventChanged}
            removeClippedSubviews={true}
            maxToRenderPerBatch={5}
            windowSize={5}
            initialNumToRender={3}
          />
        </View>
      )}

      {/* Facility carousel */}
      {isFacilitiesTab && facilities.length > 0 && (
        <View className="absolute bottom-24 z-30 w-full">
          <FlatList
            ref={facilityFlatListRef}
            data={facilities}
            keyExtractor={facilityKeyExtractor}
            renderItem={renderFacilityCard}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: getInitialScrollOffset() }}
            snapToInterval={CARD_WIDTH + CARD_MARGIN}
            decelerationRate="fast"
            snapToAlignment="center"
            getItemLayout={facilityGetItemLayout}
            viewabilityConfig={viewabilityConfig}
            onViewableItemsChanged={handleViewableFacilityChanged}
            removeClippedSubviews={true}
            maxToRenderPerBatch={5}
            windowSize={5}
            initialNumToRender={3}
          />
        </View>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: -32,
    right: -32,
    top: 0,
    bottom: -200,
    width: screenWidth,
    height: screenHeight * 0.7,
  },
  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});

export default MapViewComponent;
