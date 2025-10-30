import { Facility, findClosestFacility } from "@/services/FacilityService";
import { CreateEventFormData } from "@/schemas/event";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface FacilityOptionsState {
  selectedFieldType: string | null;
  selectedAmenities: Set<string>;
  equipmentQuantities: Record<string, number>;
  otherNotes: string;
}

const FacilityOptions = () => {
  const { eventData } = useLocalSearchParams();
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [options, setOptions] = useState<FacilityOptionsState>({
    selectedFieldType: null,
    selectedAmenities: new Set(),
    equipmentQuantities: {},
    otherNotes: "",
  });

  // Parse event data
  const data: CreateEventFormData | null = eventData
    ? JSON.parse(eventData as string)
    : null;

  useEffect(() => {
    const loadFacility = async () => {
      if (!data?.location) {
        console.warn("No location data found for facility options");
        router.replace({
          pathname: "/(app)/(tabs)/(create)/confirm",
          params: { eventData: eventData as string },
        });
        return;
      }

      try {
        const [latitude, longitude] = data.location.coordinates;
        const closestFacility = await findClosestFacility(latitude, longitude);
        
        if (!closestFacility) {
          // No facility found, proceed to confirm page
          console.log("No facility found near location, proceeding to confirm page");
          router.replace({
            pathname: "/(app)/(tabs)/(create)/confirm",
            params: { eventData: eventData as string },
          });
          return;
        }

        setFacility(closestFacility);
        
        // Initialize equipment quantities to 0
        const initialQuantities: Record<string, number> = {};
        if (closestFacility.equipment) {
          closestFacility.equipment.forEach((item) => {
            initialQuantities[item.name] = 0;
          });
        }
        setOptions((prev) => ({
          ...prev,
          equipmentQuantities: initialQuantities,
        }));

        // Set default field type if available
        if (closestFacility.facilityFeatures && closestFacility.facilityFeatures.length > 0) {
          setOptions((prev) => ({
            ...prev,
            selectedFieldType: closestFacility.facilityFeatures![0].name,
          }));
        } else {
          // Default to facility type if no features
          setOptions((prev) => ({
            ...prev,
            selectedFieldType: closestFacility.facilityType,
          }));
        }
      } catch (error: any) {
        console.error("Error loading facility:", error);
        // Don't show alert for permission errors, just proceed to confirm
        if (error?.code === 'firestore/permission-denied') {
          console.warn("Permission denied when loading facility, proceeding to confirm page");
        }
        // Proceed to confirm page instead of going back
        router.replace({
          pathname: "/(app)/(tabs)/(create)/confirm",
          params: { eventData: eventData as string },
        });
      } finally {
        setLoading(false);
      }
    };

    loadFacility();
  }, []);

  const handleAmenityToggle = (amenityName: string) => {
    setOptions((prev) => {
      const newSet = new Set(prev.selectedAmenities);
      if (newSet.has(amenityName)) {
        newSet.delete(amenityName);
      } else {
        newSet.add(amenityName);
      }
      return { ...prev, selectedAmenities: newSet };
    });
  };

  const handleEquipmentQuantityChange = (equipmentName: string, delta: number) => {
    setOptions((prev) => {
      const currentQty = prev.equipmentQuantities[equipmentName] || 0;
      const maxQty = facility?.equipment?.find((e) => e.name === equipmentName)?.quantity || 0;
      const newQty = Math.max(0, Math.min(maxQty, currentQty + delta));
      
      return {
        ...prev,
        equipmentQuantities: {
          ...prev.equipmentQuantities,
          [equipmentName]: newQty,
        },
      };
    });
  };

  const handleAddEvent = () => {
    if (!data) {
      Alert.alert("Error", "No event data found");
      return;
    }

    // Navigate to confirm page with updated event data (including facility options)
    const updatedData = {
      ...data,
      facilityOptions: {
        facilityId: facility?.id,
        fieldType: options.selectedFieldType,
        amenities: Array.from(options.selectedAmenities),
        equipment: Object.entries(options.equipmentQuantities)
          .filter(([_, qty]) => qty > 0)
          .map(([name, quantity]) => ({ name, quantity })),
        otherNotes: options.otherNotes,
      },
    };

    router.push({
      pathname: "/(app)/(tabs)/(create)/confirm",
      params: { eventData: JSON.stringify(updatedData) },
    });
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#EBEFF2]">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#00B0FF" />
        </View>
      </SafeAreaView>
    );
  }

  if (!facility) {
    return null;
  }

  const facilityFeatures = facility.facilityFeatures || [];
  const amenities = facility.amenities || [];
  const equipment = facility.equipment || [];

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      {/* Header */}
      <View style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 46, paddingTop: 45, paddingBottom: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <TouchableOpacity onPress={() => router.back()} style={{ width: 24, height: 24 }}>
            <Ionicons name="arrow-back" size={24} color="#000000" />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <Text 
            style={{
              fontSize: 10,
              fontWeight: '400',
              color: '#000000',
              fontFamily: 'Inter',
            }}
          >
            Booking Details
          </Text>
          <View style={{ flex: 1 }} />
        </View>
        <Text 
          style={{
            fontSize: 16,
            fontWeight: '600',
            color: '#000000',
            textTransform: 'uppercase',
            fontFamily: 'Inter',
            marginBottom: 12,
          }}
        >
          {facility.facilityName}
        </Text>
        <View style={{ height: 1, backgroundColor: '#969696', marginBottom: 16 }} />
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 46, paddingTop: 16, paddingBottom: 20 }}>
          {/* Field Type Section */}
          {facilityFeatures.length > 0 && (
            <View 
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 18,
                paddingVertical: 8,
                marginBottom: 24,
                height: 34,
                justifyContent: 'center',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#969696',
                    fontFamily: 'Inter',
                  }}
                >
                  Field Type
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, justifyContent: 'flex-end' }}>
                  <Text 
                    style={{
                      fontSize: 14,
                      fontWeight: '400',
                      color: '#000000',
                      fontFamily: 'Inter',
                      marginRight: 8,
                    }}
                  >
                    {options.selectedFieldType || facilityFeatures[0]?.name || "Select field type"}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color="#626670" />
                </View>
              </View>
            </View>
          )}

          {/* Amenities Section */}
          {amenities.length > 0 && (
            <View 
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 19,
                paddingTop: 19,
                paddingBottom: 19,
                marginBottom: 24,
              }}
            >
              <Text 
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: '#626670',
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  fontFamily: 'Inter',
                  marginBottom: 16,
                }}
              >
                AMENITIES
              </Text>
              
              {amenities.map((amenity, index) => {
                const isSelected = options.selectedAmenities.has(amenity.name);
                // Check both isAvailable and added for "Included" status
                const isIncluded = amenity.isAvailable === true || amenity.added === true;
                
                return (
                  <View key={index}>
                    <View 
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 12,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <TouchableOpacity
                          onPress={() => handleAmenityToggle(amenity.name)}
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            borderWidth: isSelected ? 0 : 1,
                            borderColor: isSelected ? "#00B0FF" : "#EBEFF2",
                            backgroundColor: isSelected ? "#00B0FF" : "transparent",
                            marginRight: 12,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {isSelected && (
                            <View 
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: '#00B0FF',
                              }} 
                            />
                          )}
                        </TouchableOpacity>
                        <Text 
                          style={{
                            fontSize: 14,
                            fontWeight: '400',
                            color: '#969696',
                            fontFamily: 'Inter',
                            flex: 1,
                          }}
                        >
                          {amenity.name}
                        </Text>
                      </View>
                      {isIncluded && (
                        <Text 
                          style={{
                            fontSize: 10,
                            fontWeight: '400',
                            color: '#00B0FF',
                            fontFamily: 'Inter',
                            textAlign: 'right',
                          }}
                        >
                          Included
                        </Text>
                      )}
                    </View>
                    {index < amenities.length - 1 && (
                      <View style={{ height: 1, backgroundColor: '#EBEFF2' }} />
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* Equipment Section */}
          {equipment.length > 0 && (
            <View 
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 10,
                paddingHorizontal: 19,
                paddingTop: 14,
                paddingBottom: 14,
                marginBottom: 24,
              }}
            >
              <Text 
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: '#626670',
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  fontFamily: 'Inter',
                  marginBottom: 16,
                }}
              >
                EQUIPMENT
              </Text>
              
              {equipment.map((item, index) => {
                const quantity = options.equipmentQuantities[item.name] || 0;
                
                return (
                  <View key={index}>
                    <View 
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 12,
                      }}
                    >
                      <Text 
                        style={{
                          fontSize: 14,
                          fontWeight: '400',
                          color: '#969696',
                          fontFamily: 'Inter',
                          flex: 1,
                        }}
                      >
                        {item.name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text 
                          style={{
                            fontSize: 14,
                            fontWeight: '400',
                            color: '#000000',
                            fontFamily: 'Inter',
                            textAlign: 'right',
                            marginRight: 21,
                            minWidth: 52,
                          }}
                        >
                          {item.quantity}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <TouchableOpacity
                            onPress={() => handleEquipmentQuantityChange(item.name, -1)}
                            disabled={quantity === 0}
                            style={{
                              width: 20,
                              height: 20,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 12,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: '400',
                                color: '#626670',
                                fontFamily: 'Inter',
                              }}
                            >
                              -
                            </Text>
                          </TouchableOpacity>
                          <Text 
                            style={{
                              fontSize: 14,
                              fontWeight: '400',
                              color: '#000000',
                              fontFamily: 'Inter',
                              textAlign: 'right',
                              width: 32,
                              marginRight: 12,
                            }}
                          >
                            {quantity}
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleEquipmentQuantityChange(item.name, 1)}
                            disabled={quantity >= item.quantity}
                            style={{
                              width: 20,
                              height: 20,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <View
                              style={{
                                width: 5,
                                height: 5,
                                borderRadius: 2.5,
                                backgroundColor: '#626670',
                              }}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                    {index < equipment.length - 1 && (
                      <View style={{ height: 1, backgroundColor: '#EBEFF2' }} />
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* Other Section */}
          <View 
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 10,
              paddingHorizontal: 20,
              paddingVertical: 9,
              marginBottom: 24,
              height: 64,
              justifyContent: 'center',
            }}
          >
            <TextInput
              placeholder="Other"
              placeholderTextColor="#969696"
              value={options.otherNotes}
              onChangeText={(text) =>
                setOptions((prev) => ({ ...prev, otherNotes: text }))
              }
              style={{
                fontSize: 14,
                fontWeight: '400',
                color: '#969696',
                fontFamily: 'Inter',
                flex: 1,
                textAlignVertical: 'top',
              }}
              multiline
            />
          </View>
        </View>
      </ScrollView>

      {/* Add Event Button */}
      <View 
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 46,
          paddingTop: 0,
          paddingBottom: 0,
        }}
      >
        <TouchableOpacity
          onPress={handleAddEvent}
          style={{
            backgroundColor: '#000000',
            borderRadius: 10,
            height: 41,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}
        >
          <Text 
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: '#FFFFFF',
              fontFamily: 'Inter',
            }}
          >
            Add Event
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default FacilityOptions;
