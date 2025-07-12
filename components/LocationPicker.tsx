import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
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

interface LocationPickerProps {
  value?: LocationData;
  onLocationSelect: (location: LocationData) => void;
  placeholder?: string;
}

const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onLocationSelect,
  placeholder = 'Select location',
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [region, setRegion] = useState<Region>({
    latitude: 13.1939, // Bridgetown, Barbados
    longitude: -59.5432,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(value || null);
  const [isLoadingCurrentLocation, setIsLoadingCurrentLocation] = useState(false);

  useEffect(() => {
    if (value) {
      setSelectedLocation(value);
      setRegion({
        ...region,
        latitude: value.latitude,
        longitude: value.longitude,
      });
    }
  }, [value]);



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
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    } catch (error) {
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
        setRegion({
          latitude: result.latitude,
          longitude: result.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        });
      } else {
        Alert.alert('Not found', 'Location not found. Please try a different search term.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to search location. Please try again.');
    }
  };

  const handleMapPress = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;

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
    } catch (error) {
      // Fallback to coordinates if reverse geocoding fails
      const newLocation: LocationData = {
        latitude,
        longitude,
        address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      };
      setSelectedLocation(newLocation);
    }
  };

  const confirmSelection = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      setIsModalVisible(false);
    }
  };

  const displayText = selectedLocation?.address || placeholder;

  return (
    <>
      <TouchableOpacity
        onPress={() => setIsModalVisible(true)}
        className="flex-row items-center rounded-xl border border-gray-200 bg-white px-4 py-3"
      >
        <Text className="mr-4 font-medium text-[#969696]">Location</Text>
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
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View className="flex-1 bg-white">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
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

          {/* Search and Current Location Controls */}
          <View className="border-b border-gray-200 bg-gray-50 p-4">
            <View className="mb-3 flex-row gap-x-2">
              <TextInput
                className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
                placeholder="Search for a location..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={searchLocation}
                returnKeyType="search"
              />
              <TouchableOpacity
                onPress={searchLocation}
                className="rounded-lg bg-blue-500 px-4 py-2"
              >
                <Text className="font-medium text-white">Search</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={getCurrentLocation}
              disabled={isLoadingCurrentLocation}
              className="flex-row items-center justify-center rounded-lg bg-green-500 px-4 py-2"
            >
              {isLoadingCurrentLocation ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="font-medium text-white">Use Current Location</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Map */}
          <View className="flex-1" style={{ minHeight: 400 }}>
            <MapView
              style={{ 
                flex: 1, 
                width: '100%',
                height: 400,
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
          </View>

          {/* Selected Location Info */}
          {selectedLocation && (
            <View className="border-t border-gray-200 bg-gray-50 p-4">
              <Text className="text-sm text-gray-600">Selected Location:</Text>
              <Text className="font-medium">{selectedLocation.address}</Text>
              <Text className="text-xs text-gray-500">
                {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
};

export default LocationPicker;