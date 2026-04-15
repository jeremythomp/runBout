import { getUiIcon } from "@/utils/icons";
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    FlatList,
    Image,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { Facility, findClosestFacility, getAllFacilities } from '@/services/FacilityService';
import FacilityCard from './FacilityCard';
import { FacilityMapMarker } from './MapViewComponent';

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  facilityId?: string; // Optional facility ID if location is at a registered facility
  facilityName?: string; // Optional facility name for display
}

interface LocationSuggestion {
  address: string;
  latitude: number;
  longitude: number;
}

interface LocationPickerProps {
  value?: LocationData;
  onLocationSelect: (location: LocationData) => void;
  placeholder?: string;
  required?: boolean;
  disableFacilityDetection?: boolean;
}

const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onLocationSelect,
  placeholder = 'Select location',
  required = false,
  disableFacilityDetection = false,
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [region, setRegion] = useState<Region>({
    latitude: 13.1939, // Bridgetown, Barbados
    longitude: -59.5432,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(value || null);
  const [isLoadingCurrentLocation, setIsLoadingCurrentLocation] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [hasUserSelected, setHasUserSelected] = useState(false);
  
  // Facility detection state
  const [matchedFacility, setMatchedFacility] = useState<(Facility & { distance: number }) | null>(null);
  const [showFacilityCard, setShowFacilityCard] = useState(false);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [showFacilityList, setShowFacilityList] = useState(false);

  // Debounce utility function - moved above useCallback to fix dependency issue
  function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
    let timeout: number;
    return ((...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    }) as T;
  }

  // Fetch facilities when modal opens (only if facility detection is enabled)
  useEffect(() => {
    if (isModalVisible && !disableFacilityDetection) {
      const loadFacilities = async () => {
        try {
          const allFacilities = await getAllFacilities();
          setFacilities(allFacilities);
        } catch (error: any) {
          // Silently handle errors - don't disrupt location picking
          if (error?.code !== 'firestore/permission-denied') {
            console.error('Error loading facilities:', error);
          }
          setFacilities([]); // Set empty array so facility detection doesn't work
        }
      };
      loadFacilities();
    }
  }, [isModalVisible, disableFacilityDetection]);

  useEffect(() => {
    if (value) {
      setSelectedLocation(value);
      // Use functional update to avoid dependency on 'region'
      setRegion(prevRegion => ({
        ...prevRegion,
        latitude: value.latitude,
        longitude: value.longitude,
      }));
    }
  }, [value]);

  useEffect(() => {
    if (selectedLocation && hasUserSelected) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [selectedLocation, hasUserSelected, fadeAnim]);


  const debouncedSearch = useCallback(
    debounce(async (query: string) => {
      if (!query.trim() || query.length < 3) {
        setSuggestions([]);
        setShowSuggestions(false);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      try {
        const results = await Location.geocodeAsync(query);
        
        if (results.length === 0) {
          setSuggestions([]);
          setShowSuggestions(false);
          setIsSearching(false);
          return;
        }

        const suggestionResults: LocationSuggestion[] = results.slice(0, 5).map((result, index) => ({
          address: query + (index > 0 ? `, Result ${index + 1}` : ''),
          latitude: result.latitude,
          longitude: result.longitude,
        }));

        // Get more detailed addresses for better suggestions
        const detailedSuggestions = await Promise.all(
          suggestionResults.map(async (suggestion) => {
            try {
              const addressResults = await Location.reverseGeocodeAsync({
                latitude: suggestion.latitude,
                longitude: suggestion.longitude,
              });
              
              const detailedAddress = addressResults[0]
                ? `${addressResults[0].street || ''} ${addressResults[0].city || ''} ${addressResults[0].region || ''}`.trim()
                : suggestion.address;

              return {
                ...suggestion,
                address: detailedAddress || suggestion.address,
              };
            } catch {
              return suggestion;
            }
          })
        );

        setSuggestions(detailedSuggestions);
        setShowSuggestions(detailedSuggestions.length > 0);
      } catch (error: any) {
        // Ignore harmless geocoding warnings (common on iOS Simulator)
        const errorMessage = error?.message || String(error);
        if (errorMessage.includes('default.csv') || errorMessage.includes('GeoServices')) {
          setSuggestions([]);
          setShowSuggestions(false);
        } else {
          console.error('Geocoding error:', error);
          Alert.alert(
            'Location Search Issue',
            'Unable to search locations. This may be due to emulator limitations. Try:\n\n1. Testing on a physical device\n2. Tapping the map directly\n3. Using the current location button',
            [{ text: 'OK' }]
          );
          setSuggestions([]);
          setShowSuggestions(false);
        }
      } finally {
        setIsSearching(false);
      }
    }, 500),
    []
  );

  const handleSearchQueryChange = (text: string) => {
    setSearchQuery(text);
    debouncedSearch(text);
  };

  const handleSuggestionSelect = async (suggestion: LocationSuggestion) => {
    // Check for nearby facilities first (only if facility detection is enabled)
    let facilityId: string | undefined;
    let facilityName: string | undefined;
    
    if (!disableFacilityDetection) {
      try {
        const closestFacility = await findClosestFacility(suggestion.latitude, suggestion.longitude);
        if (closestFacility) {
          setMatchedFacility(closestFacility);
          setShowFacilityCard(true);
          facilityId = closestFacility.id;
          facilityName = closestFacility.facilityName;
        } else {
          setMatchedFacility(null);
          setShowFacilityCard(false);
        }
      } catch (error) {
        console.error('Error checking for nearby facilities:', error);
      }
    }

    const newLocation: LocationData = {
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      address: suggestion.address,
      facilityId,
      facilityName,
    };

    setSelectedLocation(newLocation);
    setHasUserSelected(true);
    setSearchQuery(suggestion.address);
    setShowSuggestions(false);
    setRegion({
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005,
    });
  };

  const getCurrentLocation = async () => {
    setIsLoadingCurrentLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required to use current location.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Get address for the current location
      let address = 'Current Location';
      try {
        const addressResults = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        address = addressResults[0]
          ? `${addressResults[0].street || ''} ${addressResults[0].city || ''} ${addressResults[0].region || ''}`.trim() || 'Current Location'
          : 'Current Location';
      } catch {
        // Keep default 'Current Location' address
      }

      // Check for nearby facilities (only if facility detection is enabled)
      let facilityId: string | undefined;
      let facilityName: string | undefined;
      
      if (!disableFacilityDetection) {
        try {
          const closestFacility = await findClosestFacility(latitude, longitude);
          if (closestFacility) {
            setMatchedFacility(closestFacility);
            setShowFacilityCard(true);
            facilityId = closestFacility.id;
            facilityName = closestFacility.facilityName;
          } else {
            setMatchedFacility(null);
            setShowFacilityCard(false);
          }
        } catch (error) {
          console.error('Error checking for nearby facilities:', error);
        }
      }

      const newLocation: LocationData = {
        latitude,
        longitude,
        address,
        facilityId,
        facilityName,
      };

      setSelectedLocation(newLocation);
      setHasUserSelected(true);
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    } catch {
      Alert.alert('Error', 'Failed to get current location. Please try again.');
    } finally {
      setIsLoadingCurrentLocation(false);
    }
  };

  const searchLocation = async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await Location.geocodeAsync(searchQuery);
      if (results.length > 0) {
        const result = results[0];
        const newLocation: LocationData = {
          latitude: result.latitude,
          longitude: result.longitude,
          address: searchQuery,
        };

        setSelectedLocation(newLocation);
        setHasUserSelected(true);
        setRegion({
          latitude: result.latitude,
          longitude: result.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        });
      } else {
        Alert.alert('Not found', 'Location not found. Please try a different search term.');
      }
    } catch (error: any) {
      // Ignore harmless geocoding warnings (common on iOS Simulator)
      const errorMessage = error?.message || String(error);
      if (!errorMessage.includes('default.csv') && !errorMessage.includes('GeoServices')) {
        Alert.alert('Error', 'Failed to search location. Please try again.');
      }
    }
  };

  const handleMapPress = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;

    // Hide suggestions when map is tapped
    setShowSuggestions(false);

    try {
      let address = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      try {
        const addressResults = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        address = addressResults[0]
          ? `${addressResults[0].street || ''} ${addressResults[0].city || ''} ${addressResults[0].region || ''}`.trim() || address
          : address;
      } catch {
        // Keep coordinate-based address
      }

      // Check for nearby facilities (only if facility detection is enabled)
      let facilityId: string | undefined;
      let facilityName: string | undefined;
      
      if (!disableFacilityDetection) {
        try {
          const closestFacility = await findClosestFacility(latitude, longitude);
          if (closestFacility) {
            setMatchedFacility(closestFacility);
            setShowFacilityCard(true);
            facilityId = closestFacility.id;
            facilityName = closestFacility.facilityName;
          } else {
            setMatchedFacility(null);
            setShowFacilityCard(false);
          }
        } catch (error) {
          console.error('Error checking for nearby facilities:', error);
        }
      }

      const newLocation: LocationData = {
        latitude,
        longitude,
        address,
        facilityId,
        facilityName,
      };

      setSelectedLocation(newLocation);
      setHasUserSelected(true);
    } catch (error: any) {
      // Fallback to coordinates if reverse geocoding fails
      const errorMessage = error?.message || String(error);
      if (!errorMessage.includes('default.csv') && !errorMessage.includes('GeoServices')) {
        console.error('Error handling map press:', error);
      }
      const newLocation: LocationData = {
        latitude,
        longitude,
        address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      };
      setSelectedLocation(newLocation);
      setHasUserSelected(true);
    }
  };

  const confirmSelection = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      setIsModalVisible(false);
      setHasUserSelected(false);
      // Clean up search state
      setSearchQuery('');
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const closeModal = () => {
    setIsModalVisible(false);
    setHasUserSelected(false);
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setMatchedFacility(null);
    setShowFacilityCard(false);
    setShowFacilityList(false);
  };

  const handleFacilityCardDismiss = () => {
    setShowFacilityCard(false);
  };

  const handleFacilitySelect = (facility: Facility) => {
    const locationData: LocationData = {
      latitude: facility.location.latitude,
      longitude: facility.location.longitude,
      address: facility.address || facility.location.address,
      facilityId: facility.id,
      facilityName: facility.facilityName,
    };
    onLocationSelect(locationData);
    setShowFacilityList(false);
    setIsModalVisible(false);
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setMatchedFacility(null);
    setShowFacilityCard(false);
    setHasUserSelected(false);
  };

  const displayText = selectedLocation?.address || placeholder;

  return (
    <>
      <TouchableOpacity
        onPress={() => {
          setIsModalVisible(true);
          setHasUserSelected(false);
        }}
        className="flex-row items-center rounded-xl border border-gray-200 bg-white px-4 py-3"
      >
        <Text className="mr-4 font-medium text-[#969696]">
          Location{required && <Text className="text-red-500"> *</Text>}
        </Text>
        <Text
          className={`flex-1 text-right ${selectedLocation ? 'text-[#22272D]' : 'text-[#969696]'}`}
          numberOfLines={1}
        >
          {displayText}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeModal}
      >
        <View className="flex-1 bg-[#EBEFF2]">
          {/* Header */}
          <View 
            className="flex-row items-center justify-between border-b border-[#D9D9D9] bg-white px-4 py-3"
            style={{ zIndex: 1001 }}
          >
            <TouchableOpacity onPress={closeModal}>
              <Text className="text-lg text-[#00B0FF]">Cancel</Text>
            </TouchableOpacity>
            <Text className="text-lg font-semibold text-[#22272D]">Select Location</Text>
            <TouchableOpacity onPress={confirmSelection} disabled={!selectedLocation}>
              <Text
                className={`text-lg ${selectedLocation ? 'text-[#00B0FF]' : 'text-[#969696]'}`}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>

          {/* Map */}
          <View className="flex-1">
            <MapView
              style={{ 
                flex: 1, 
                width: '100%',
                backgroundColor: '#EBEFF2'
              }}
              region={region}
              onRegionChangeComplete={setRegion}
              onPress={handleMapPress}
              showsUserLocation={true}
              showsMyLocationButton={false}
              mapType="standard"
              initialRegion={{
                latitude: 13.1939,
                longitude: -59.5432,
                latitudeDelta: 0.0922,
                longitudeDelta: 0.0421,
              }}
            >
              {selectedLocation && (
                <Marker
                  coordinate={{
                    latitude: selectedLocation.latitude,
                    longitude: selectedLocation.longitude,
                  }}
                  title="Selected Location"
                  description={selectedLocation.address}
                  pinColor="#00B0FF"
                />
              )}

              {!disableFacilityDetection && facilities.map((facility) => (
                <Marker
                  key={`facility-${facility.id}`}
                  coordinate={{
                    latitude: facility.location.latitude,
                    longitude: facility.location.longitude,
                  }}
                  anchor={{ x: 0.5, y: 1 }}
                  tracksViewChanges={false}
                  onPress={() => handleFacilitySelect(facility)}
                >
                  <FacilityMapMarker isSelected={false} />
                </Marker>
              ))}
            </MapView>

            {/* Floating Search Bar */}
            <View
              style={{
                position: 'absolute',
                top: 20,
                left: 16,
                right: 16,
                backgroundColor: 'white',
                borderRadius: 16,
                shadowColor: '#22272D',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
                elevation: 8,
                paddingHorizontal: 16,
                paddingVertical: 14,
                zIndex: 1000,
              }}
            >
              <View className="flex-row gap-x-2">
                <TextInput
                  className="flex-1 rounded-lg border border-[#D9D9D9] bg-[#EBEFF2] px-3 py-2.5 text-[#22272D]"
                  placeholder="Search for a location..."
                  placeholderTextColor="#969696"
                  value={searchQuery}
                  onChangeText={handleSearchQueryChange}
                  onSubmitEditing={searchLocation}
                  returnKeyType="search"
                  onFocus={() => setShowSuggestions(suggestions.length > 0)}
                />
                <TouchableOpacity
                  onPress={searchLocation}
                  style={{
                    backgroundColor: '#00B0FF',
                    borderRadius: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  {isSearching ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="font-semibold text-white">Search</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <View
                  style={{
                    marginTop: 10,
                    maxHeight: 200,
                    backgroundColor: 'white',
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: '#D9D9D9',
                    overflow: 'hidden',
                  }}
                >
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {suggestions.map((suggestion, index) => (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleSuggestionSelect(suggestion)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          borderBottomWidth: index < suggestions.length - 1 ? 1 : 0,
                          borderBottomColor: '#EBEFF2',
                          backgroundColor: 'white',
                        }}
                      >
                        <Text
                          className="text-[#22272D]"
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {suggestion.address}
                        </Text>
                        <Text className="mt-1 text-xs text-[#969696]">
                          {suggestion.latitude.toFixed(4)}, {suggestion.longitude.toFixed(4)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Floating Current Location Button */}
            <TouchableOpacity
              onPress={getCurrentLocation}
              disabled={isLoadingCurrentLocation}
              style={{
                position: 'absolute',
                bottom: selectedLocation ? 100 : 30,
                right: 20,
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#00B0FF',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#22272D',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 8,
              }}
            >
              {isLoadingCurrentLocation ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Image
                  source={getUiIcon('currentLocation')}
                  style={{ width: 28, height: 28, tintColor: '#FFFFFF' }}
                  resizeMode="contain"
                />
              )}
            </TouchableOpacity>

            {/* Floating Facilities Button */}
            {!disableFacilityDetection && facilities.length > 0 && (
              <TouchableOpacity
                onPress={() => setShowFacilityList(prev => !prev)}
                style={{
                  position: 'absolute',
                  bottom: selectedLocation ? 100 : 30,
                  left: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: showFacilityList ? '#22272D' : '#00B0FF',
                  borderRadius: 28,
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  shadowColor: '#22272D',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  elevation: 8,
                }}
              >
                <Text style={{ color: 'white', fontWeight: '600', fontSize: 14 }}>
                  {showFacilityList ? 'Close' : 'Facilities'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Facility List Bottom Sheet */}
            {showFacilityList && !disableFacilityDetection && (
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '62%',
                  backgroundColor: 'white',
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  shadowColor: '#22272D',
                  shadowOffset: { width: 0, height: -4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  elevation: 16,
                  zIndex: 998,
                }}
              >
                {/* Handle */}
                <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
                  <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#D9D9D9' }} />
                </View>

                {/* Header */}
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: 20,
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: '#EBEFF2',
                  }}
                >
                  <Text style={{ fontSize: 17, fontWeight: '600', color: '#22272D' }}>
                    Select a Facility
                  </Text>
                  <TouchableOpacity onPress={() => setShowFacilityList(false)}>
                    <Text style={{ fontSize: 15, color: '#00B0FF', fontWeight: '500' }}>Close</Text>
                  </TouchableOpacity>
                </View>

                {/* Facility rows */}
                <FlatList
                  data={facilities}
                  keyExtractor={(item) => item.id}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item, index }) => (
                    <TouchableOpacity
                      onPress={() => handleFacilitySelect(item)}
                      style={{
                        paddingHorizontal: 20,
                        paddingVertical: 14,
                        borderBottomWidth: index < facilities.length - 1 ? 1 : 0,
                        borderBottomColor: '#EBEFF2',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                        <Text
                          style={{ fontSize: 15, fontWeight: '600', color: '#22272D', flex: 1 }}
                          numberOfLines={1}
                        >
                          {item.facilityName}
                        </Text>
                        <View
                          style={{
                            backgroundColor: '#E6F7FF',
                            borderRadius: 12,
                            paddingHorizontal: 10,
                            paddingVertical: 3,
                            marginLeft: 8,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#00B0FF' }}>
                            {item.facilityType}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={{ fontSize: 13, color: '#969696' }}
                        numberOfLines={1}
                      >
                        {item.address || item.location.address}
                      </Text>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                      <Text style={{ fontSize: 14, color: '#969696' }}>No facilities available</Text>
                    </View>
                  }
                />
              </View>
            )}

            {/* Floating Location Info Box */}
            <Animated.View
              style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                right: 20,
                opacity: fadeAnim,
                transform: [{ translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }) }],
              }}
              pointerEvents={selectedLocation ? 'auto' : 'none'}
            >
              <View 
                style={{
                  backgroundColor: 'white',
                  borderRadius: 16,
                  padding: 16,
                  shadowColor: '#22272D',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 8,
                  elevation: 8,
                }}
              >
                <Text 
                  className="font-semibold text-[#22272D]" 
                  numberOfLines={2}
                  style={{ fontSize: 15 }}
                >
                  {selectedLocation?.address || ''}
                </Text>
                <Text className="mt-1.5 text-xs text-[#969696]">
                  {selectedLocation ? `${selectedLocation.latitude.toFixed(6)}, ${selectedLocation.longitude.toFixed(6)}` : ''}
                </Text>
              </View>
            </Animated.View>
          </View>

          {/* Facility Card - Outside MapView container so it's positioned relative to Modal */}
          {!disableFacilityDetection && matchedFacility && (
            <FacilityCard
              facility={matchedFacility}
              visible={showFacilityCard}
              onDismiss={handleFacilityCardDismiss}
            />
          )}
        </View>
      </Modal>
    </>
  );
};

export default LocationPicker;