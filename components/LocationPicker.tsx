import { getUiIcon } from "@/utils/icons";
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Image,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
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
}

const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onLocationSelect,
  placeholder = 'Select location',
  required = false,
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

  // Debounce utility function - moved above useCallback to fix dependency issue
  function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
    let timeout: number;
    return ((...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    }) as T;
  }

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
      } catch {
        setSuggestions([]);
        setShowSuggestions(false);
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

  const handleSuggestionSelect = (suggestion: LocationSuggestion) => {
    const newLocation: LocationData = {
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      address: suggestion.address,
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
      const addressResults = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      const address = addressResults[0]
        ? `${addressResults[0].street || ''} ${addressResults[0].city || ''} ${addressResults[0].region || ''}`.trim()
        : 'Current Location';

      const newLocation: LocationData = {
        latitude,
        longitude,
        address,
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
    } catch {
      Alert.alert('Error', 'Failed to search location. Please try again.');
    }
  };

  const handleMapPress = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;

    // Hide suggestions when map is tapped
    setShowSuggestions(false);

    try {
      const addressResults = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      const address = addressResults[0]
        ? `${addressResults[0].street || ''} ${addressResults[0].city || ''} ${addressResults[0].region || ''}`.trim()
        : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

      const newLocation: LocationData = {
        latitude,
        longitude,
        address,
      };

      setSelectedLocation(newLocation);
      setHasUserSelected(true);
    } catch {
      // Fallback to coordinates if reverse geocoding fails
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
    // Clean up search state
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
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
          className={`flex-1 text-right ${selectedLocation ? 'text-gray-700' : 'text-gray-400'}`}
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
        <View className="flex-1 bg-white">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
            <TouchableOpacity onPress={closeModal}>
              <Text className="text-lg text-blue-500">Cancel</Text>
            </TouchableOpacity>
            <Text className="text-lg font-semibold">Select Location</Text>
            <TouchableOpacity onPress={confirmSelection} disabled={!selectedLocation}>
              <Text
                className={`text-lg ${selectedLocation ? 'text-blue-500' : 'text-gray-400'}`}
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
                backgroundColor: '#f5f5f5'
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
                />
              )}
            </MapView>

            {/* Floating Search Bar */}
            <View
              style={{
                position: 'absolute',
                top: 20,
                left: 20,
                right: 20,
                backgroundColor: 'white',
                borderRadius: 12,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
                paddingHorizontal: 16,
                paddingVertical: 12,
                zIndex: 1000,
              }}
            >
              <View className="flex-row gap-x-2">
                <TextInput
                  className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2"
                  placeholder="Search for a location..."
                  value={searchQuery}
                  onChangeText={handleSearchQueryChange}
                  onSubmitEditing={searchLocation}
                  returnKeyType="search"
                  onFocus={() => setShowSuggestions(suggestions.length > 0)}
                />
                <TouchableOpacity
                  onPress={searchLocation}
                  className="rounded-lg bg-blue-500 px-4 py-2"
                >
                  {isSearching ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="font-medium text-white">Search</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <View
                  style={{
                    marginTop: 8,
                    maxHeight: 200,
                    backgroundColor: 'white',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#e5e7eb',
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
                          paddingHorizontal: 12,
                          paddingVertical: 10,
                          borderBottomWidth: index < suggestions.length - 1 ? 1 : 0,
                          borderBottomColor: '#f3f4f6',
                        }}
                      >
                        <Text
                          className="text-gray-800"
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {suggestion.address}
                        </Text>
                        <Text className="mt-1 text-xs text-gray-500">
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
                bottom: 100,
                right: 20,
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: 'white',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              {isLoadingCurrentLocation ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Image
                  source={getUiIcon('currentLocation')}
                  style={{ width: 24, height: 24 }}
                  resizeMode="contain"
                />
              )}
            </TouchableOpacity>

            {/* Floating Location Info Box */}
            <Animated.View
              style={{
                position: 'absolute',
                bottom: 20,
                left: '10%',
                right: '10%',
                opacity: fadeAnim,
                transform: [{ translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }) }],
              }}
              pointerEvents={selectedLocation ? 'auto' : 'none'}
            >
              <View className="rounded-lg bg-white p-4 shadow-lg">
                <Text className="font-medium text-gray-800" numberOfLines={2}>
                  {selectedLocation?.address || ''}
                </Text>
                <Text className="mt-1 text-xs text-gray-500">
                  {selectedLocation ? `${selectedLocation.latitude.toFixed(6)}, ${selectedLocation.longitude.toFixed(6)}` : ''}
                </Text>
              </View>
            </Animated.View>

            {/* Floating Map View Button */}
            <TouchableOpacity
              onPress={() => {
                setRegion({
                  latitude: selectedLocation?.latitude || 13.1939,
                  longitude: selectedLocation?.longitude || -59.5432,
                  latitudeDelta: 0.0922,
                  longitudeDelta: 0.0421,
                });
                setShowSuggestions(false);
              }}
              disabled={!selectedLocation}
              style={{
                position: 'absolute',
                bottom: 100,
                left: 20,
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: 'white',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <Image
                source={getUiIcon('mapView')}
                style={{
                  width: 24,
                  height: 24,
                  tintColor: "#333",
                }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default LocationPicker;