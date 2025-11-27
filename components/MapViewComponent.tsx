import { Event } from '@/services/EventService';
import { getSportMarkerIcon, SPORTS_MARKER_ICONS } from '@/utils/icons';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, ListRenderItem, StyleSheet, View, ViewabilityConfig, ViewToken } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import EventCardMain from './EventCardMain';
import EventDetailsModal from './EventDetailsModal';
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
    'skating': 'skating', // Fixed: Case-insensitive matching
    'tennis': 'tennis',
    'volleyball': 'volleyball', // Fixed: Case-insensitive matching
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
}

const MapViewComponent: React.FC<MapComponentProps> = ({ 
  initialRegion = {
    latitude: 13.1939,
    longitude: -59.5432,
    latitudeDelta: 0.13,
    longitudeDelta: 0.13,
  },
  events = [],
  markers = [],
  userCreatedEvents = []
}) => {
  const [selectedSport, setSelectedSport] = useState<string | undefined>();
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const mapRef = useRef<MapView>(null);
  const flatListRef = useRef<FlatList>(null);

  // Filter events based on selected sport (case-insensitive)
  const filteredEvents = selectedSport 
    ? events.filter(event => {
        // Map event types to sport IDs for comparison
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
          'skating': 'skating', // Fixed: Case-insensitive matching
          'tennis': 'tennis',
          'volleyball': 'volleyball', // Fixed: Case-insensitive matching
        };
        
        const eventSportId = eventTypeToSportId[event.type.toLowerCase()];
        return eventSportId === selectedSport;
      })
    : events;

  const handleSportSelect = (sportId: string) => {
    setSelectedSport(selectedSport === sportId ? undefined : sportId);
    setSelectedEventId(undefined);
  };

  const handleMarkerPress = (event: Event) => {
    setSelectedEventId(event.id);
    const eventIndex = filteredEvents.findIndex(e => e.id === event.id);
    if (eventIndex !== -1 && flatListRef.current) {
      flatListRef.current.scrollToIndex({ index: eventIndex, animated: true });
    }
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

  // Memoized renderItem for FlatList performance
  const renderEventCard: ListRenderItem<Event> = useCallback(({ item }) => (
    <EventCardMain 
      event={item} 
      onPress={handleEventPress}
    />
  ), [handleEventPress]);

  // Memoized keyExtractor for FlatList
  const keyExtractor = useCallback((item: Event) => item.id, []);

  // Memoized getItemLayout for FlatList
  const getItemLayout = useCallback((_: ArrayLike<Event> | null | undefined, index: number) => ({
    length: 348,
    offset: 348 * index,
    index,
  }), []);

  const getInitialScrollOffset = () => {
    const cardWidth = 348;
    const centerOffset = (screenWidth - cardWidth) / 2;
    return centerOffset - 16;
  };

  const getInitialScrollIndex = () => {
    if (filteredEvents.length === 0) return undefined;
    if (!selectedEventId) return 0;
    const index = filteredEvents.findIndex(event => event.id === selectedEventId);
    return index >= 0 ? index : 0;
  };

  const viewabilityConfig: ViewabilityConfig = {
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 0,
  };

  const handleViewableItemsChanged = React.useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0) {
      const centerItem = viewableItems[0];
      const event = centerItem.item as Event;
      setSelectedEventId(event.id);

      if (mapRef.current) {
        const region: Region = {
          latitude: event.location.coordinates[0],
          longitude: event.location.coordinates[1],
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };
        mapRef.current.animateToRegion(region, 500);
      }
    }
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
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
        
        {filteredEvents.map((event) => {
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
      </MapView>
      
      <SportsFilterOverlay
        onSportSelect={handleSportSelect}
        selectedSport={selectedSport}
      />

      <View className="absolute bottom-24 z-30 w-full">
        <FlatList
          ref={flatListRef}
          data={filteredEvents}
          keyExtractor={keyExtractor}
          renderItem={renderEventCard}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: getInitialScrollOffset(),
          }}
          snapToInterval={348}
          decelerationRate="fast"
          snapToAlignment="center"
          initialScrollIndex={getInitialScrollIndex()}
          getItemLayout={getItemLayout}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={handleViewableItemsChanged}
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          windowSize={5}
          initialNumToRender={3}
        />
      </View>

      {/* Event Details Modal */}
      <EventDetailsModal
        visible={modalVisible}
        event={selectedEvent}
        onClose={handleModalClose}
      />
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