import { CreateEventFormData } from "@/schemas/event";
import { Facility } from "@/services/FacilityService";
import { useCreateEvent, useCreateEventError, useIsCreatingEvent } from "@/stores/eventStore";
import { SPORTS_ICONS } from "@/utils/icons";
import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SPORTS_LIST = [
  { id: "basketball", name: "Basketball" },
  { id: "cricket", name: "Cricket" },
  { id: "football", name: "Football" },
  { id: "hockey", name: "Hockey" },
  { id: "hiking", name: "Hiking" },
  { id: "circuit-training", name: "Circuit Training" },
  { id: "road-tennis", name: "Road Tennis" },
  { id: "pickleball", name: "Pickleball" },
  { id: "running", name: "Running" },
  { id: "skating", name: "Skating" },
  { id: "tennis", name: "Tennis" },
  { id: "volleyball", name: "Volleyball" },
];

const ConfirmEventCreation = () => {
  const { eventData } = useLocalSearchParams();
  const createEvent = useCreateEvent();
  const isCreating = useIsCreatingEvent();
  const createEventError = useCreateEventError();
  const [facility, setFacility] = useState<Facility | null>(null);

  // Parse the event data from the route params
  const data: CreateEventFormData & { 
    facilityOptions?: {
      facilityId?: string;
      fieldType?: string;
      amenities?: string[];
      equipment?: { name: string; quantity: number }[];
      otherNotes?: string;
    }
  } = eventData
    ? JSON.parse(eventData as string)
    : null;

  // Fetch facility data if facilityId exists
  useEffect(() => {
    const loadFacility = async () => {
      if (data?.facilityOptions?.facilityId) {
        try {
          const db = getFirestore();
          const facilityDoc = await getDoc(doc(db, "users", data.facilityOptions.facilityId));
          
          if (facilityDoc.exists()) {
            const facilityData = facilityDoc.data();
            if (facilityData) {
              setFacility({
                id: facilityDoc.id,
                facilityName: facilityData.facilityName || "Unknown Facility",
                facilityType: facilityData.facilityType || "Facility",
                address: facilityData.address || facilityData.location?.address || "",
                location: {
                  latitude: facilityData.location?.latitude || 0,
                  longitude: facilityData.location?.longitude || 0,
                  address: facilityData.location?.address || facilityData.address || "",
                },
                phone: facilityData.phone || "",
                description: facilityData.description,
                facilityFeatures: facilityData.facilityFeatures,
                amenities: facilityData.amenities,
                equipment: facilityData.equipment,
                openingHours: facilityData.openingHours,
                primaryContact: facilityData.primaryContact,
                businessRegistrationNumber: facilityData.businessRegistrationNumber,
              });
            }
          }
        } catch (error) {
          console.error("Error loading facility:", error);
        }
      }
    };

    loadFacility();
  }, [data?.facilityOptions?.facilityId]);

  if (!data) {
    // If no data, navigate back to create screen
    router.replace("/(app)/(tabs)/(create)");
    return null;
  }

  const selectedSport = SPORTS_LIST.find((sport) => sport.id === data.type);
  const hasFacilityBooking = !!(data.facilityOptions?.facilityId && facility);

  const formatDateTime = (date: Date) => {
    const dateObj = new Date(date);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleConfirmCreate = async () => {
    // Validate data before attempting to create
    if (!data) {
      Alert.alert("Error", "No event data found. Please go back and try again.", [
        { text: "OK" }
      ]);
      return;
    }

    // Basic validation checks
    const validationErrors = [];
    if (!data.name?.trim()) validationErrors.push("Event name is required");
    if (!data.type) validationErrors.push("Event type is required");
    if (!data.location) validationErrors.push("Event location is required");
    if (!data.startsAt) validationErrors.push("Start time is required");
    if (!data.endsAt) validationErrors.push("End time is required");
    if (data.maxParticipants < 1) validationErrors.push("Max participants must be at least 1");
    
    if (validationErrors.length > 0) {
      Alert.alert(
        "Validation Error", 
        `Please fix the following issues:\n\n• ${validationErrors.join('\n• ')}`,
        [{ text: "OK" }]
      );
      return;
    }

    try {
      // Extract facilityId from facilityOptions if present and add to root level
      const eventDataToCreate = {
        ...data,
        facilityId: data.facilityOptions?.facilityId || data.facilityId,
      };
      
      await createEvent(eventDataToCreate);

      // Navigate to the event created screen
      router.navigate("/(app)/eventCreated");
    } catch (error) {
      console.error("Error creating event:", error);
      
      let errorMessage = "Failed to create event. Please try again.";
      
      // Check for specific error types
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (createEventError) {
        errorMessage = createEventError;
      }
      
      // Add more context for common errors
      if (errorMessage.includes("No authenticated user")) {
        errorMessage = "You must be logged in to create events. Please log in and try again.";
      } else if (errorMessage.includes("permission")) {
        errorMessage = "You don't have permission to create events. Please check your account settings.";
      } else if (errorMessage.includes("network")) {
        errorMessage = "Network error. Please check your internet connection and try again.";
      }
      
      Alert.alert(
        "Error Creating Event", 
        errorMessage,
        [
          { text: "OK" },
          {
            text: "View Details",
            onPress: () => {
              Alert.alert(
                "Error Details",
                `Full error: ${JSON.stringify(error, null, 2)}\n\nEvent data: ${JSON.stringify(data, null, 2)}`,
                [{ text: "OK" }]
              );
            }
          }
        ]
      );
    }
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      {/* Header Section */}
      <View style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 46, paddingTop: 45, paddingBottom: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <TouchableOpacity onPress={handleGoBack} style={{ width: 24, height: 24 }}>
            <Ionicons name="arrow-back" size={24} color="#000000" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.navigate("/(app)/(tabs)/(home)")}
            style={{ width: 24, height: 24 }}
          >
            <Ionicons name="close" size={24} color="#000000" />
          </TouchableOpacity>
        </View>
        <Text 
          style={{
            fontSize: 24,
            fontWeight: '700',
            color: '#000000',
            fontFamily: 'Inter',
            marginBottom: 28,
          }}
        >
          Confirm Booking
        </Text>

        {/* Facility Header - Only show if facility booking */}
        {hasFacilityBooking && facility && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Image
                source={require("@/assets/images/Runbout_Man_white-01.png")}
                style={{ width: 16, height: 14, marginRight: 9 }}
                resizeMode="contain"
              />
              <Text 
                style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#000000',
                  textTransform: 'uppercase',
                  fontFamily: 'Inter',
                }}
              >
                {facility.facilityName}
              </Text>
            </View>
            <View style={{ height: 1, backgroundColor: '#969696', marginBottom: 16 }} />
          </>
        )}
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 46, paddingTop: 16, paddingBottom: 20 }}>
          {hasFacilityBooking ? (
            /* Facility Booking View */
            <>
              {/* Field Type */}
              {data.facilityOptions?.fieldType && (
                <View 
                  style={{
                    backgroundColor: '#EBEFF2',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#9D9D9D',
                    paddingHorizontal: 18,
                    paddingVertical: 8,
                    marginBottom: 13,
                    height: 34,
                    justifyContent: 'center',
                  }}
                >
                  <Text 
                    style={{
                      fontSize: 14,
                      fontWeight: '400',
                      color: '#000000',
                      fontFamily: 'Inter',
                    }}
                  >
                    {data.facilityOptions.fieldType}
                  </Text>
                </View>
              )}

              {/* Amenities */}
              {data.facilityOptions?.amenities && data.facilityOptions.amenities.length > 0 && (() => {
                const amenitiesList = data.facilityOptions.amenities;
                return (
                  <View 
                    style={{
                      backgroundColor: '#EBEFF2',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#969696',
                      paddingHorizontal: 19,
                      paddingVertical: 8,
                      marginBottom: 13,
                    }}
                  >
                    {amenitiesList.map((amenity, index) => (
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
                              color: '#000000',
                              fontFamily: 'Inter',
                              flex: 1,
                            }}
                          >
                            {amenity}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text 
                              style={{
                                fontSize: 10,
                                fontWeight: '400',
                                color: '#969696',
                                fontFamily: 'Inter',
                                marginRight: 35,
                              }}
                            >
                              x1
                            </Text>
                          </View>
                        </View>
                        {index < amenitiesList.length - 1 && (
                          <View style={{ height: 1, backgroundColor: '#EBEFF2' }} />
                        )}
                      </View>
                    ))}
                  </View>
                );
              })()}

              {/* Equipment */}
              {data.facilityOptions?.equipment && data.facilityOptions.equipment.length > 0 && (() => {
                const equipmentList = data.facilityOptions.equipment;
                return (
                  <View 
                    style={{
                      backgroundColor: '#EBEFF2',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#969696',
                      paddingHorizontal: 19,
                      paddingVertical: 8,
                      marginBottom: 13,
                    }}
                  >
                    {equipmentList.map((item, index) => (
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
                              color: '#000000',
                              fontFamily: 'Inter',
                              flex: 1,
                            }}
                          >
                            {item.name}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text 
                              style={{
                                fontSize: 10,
                                fontWeight: '400',
                                color: '#969696',
                                fontFamily: 'Inter',
                                marginRight: 35,
                              }}
                            >
                              x{item.quantity}
                            </Text>
                          </View>
                        </View>
                        {index < equipmentList.length - 1 && (
                          <View style={{ height: 1, backgroundColor: '#EBEFF2' }} />
                        )}
                      </View>
                    ))}
                  </View>
                );
              })()}

              {/* Total Section */}
              <View style={{ marginTop: 20, marginBottom: 40 }}>
                <View style={{ height: 1, backgroundColor: '#969696', marginBottom: 16 }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text 
                    style={{
                      fontSize: 20,
                      fontWeight: '700',
                      color: '#000000',
                      fontFamily: 'Inter',
                    }}
                  >
                    Total
                  </Text>
                </View>
              </View>
            </>
          ) : (
            /* Basic Event View for Non-Registered Locations */
            <>
              {/* Event Type */}
              <View 
                style={{
                  backgroundColor: '#EBEFF2',
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#9D9D9D',
                  padding: 8,
                  marginBottom: 16,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {selectedSport && (
                    <>
                      <Image
                        source={SPORTS_ICONS[selectedSport.id as keyof typeof SPORTS_ICONS]}
                        style={{ width: 24, height: 24, marginRight: 12 }}
                        resizeMode="contain"
                      />
                      <Text 
                        style={{
                          fontSize: 14,
                          fontWeight: '400',
                          color: '#000000',
                          fontFamily: 'Inter',
                        }}
                      >
                        {selectedSport.name}
                      </Text>
                    </>
                  )}
                </View>
              </View>

              {/* Date & Time */}
              <View 
                style={{
                  backgroundColor: '#EBEFF2',
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#9D9D9D',
                  padding: 8,
                  marginBottom: 16,
                }}
              >
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#000000',
                    fontFamily: 'Inter',
                    marginBottom: 4,
                  }}
                >
                  Starts: {formatDateTime(data.startsAt)}
                </Text>
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#000000',
                    fontFamily: 'Inter',
                  }}
                >
                  Ends: {formatDateTime(data.endsAt)}
                </Text>
              </View>

              {/* Location */}
              <View 
                style={{
                  backgroundColor: '#EBEFF2',
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#9D9D9D',
                  padding: 8,
                  marginBottom: 16,
                }}
              >
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#000000',
                    fontFamily: 'Inter',
                  }}
                >
                  {data.location.address ||
                    `${data.location.coordinates[0].toFixed(4)}, ${data.location.coordinates[1].toFixed(4)}`}
                </Text>
              </View>

              {/* Description */}
              {data.description && (
                <View 
                  style={{
                    backgroundColor: '#EBEFF2',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#9D9D9D',
                    padding: 8,
                    marginBottom: 16,
                  }}
                >
                  <Text 
                    style={{
                      fontSize: 14,
                      fontWeight: '400',
                      color: '#000000',
                      fontFamily: 'Inter',
                    }}
                  >
                    {data.description}
                  </Text>
                </View>
              )}

              {/* Event Details */}
              <View 
                style={{
                  backgroundColor: '#EBEFF2',
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: '#9D9D9D',
                  padding: 8,
                  marginBottom: 16,
                }}
              >
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#000000',
                    fontFamily: 'Inter',
                    marginBottom: 4,
                  }}
                >
                  Max Participants: {data.maxParticipants}
                </Text>
                <Text 
                  style={{
                    fontSize: 14,
                    fontWeight: '400',
                    color: '#000000',
                    fontFamily: 'Inter',
                    marginBottom: 4,
                  }}
                >
                  Visibility: {data.visibility}
                </Text>
                {data.participants && data.participants.length > 0 && (
                  <Text 
                    style={{
                      fontSize: 14,
                      fontWeight: '400',
                      color: '#000000',
                      fontFamily: 'Inter',
                    }}
                  >
                    Invited: {data.participants.length} friends
                  </Text>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Fixed bottom buttons */}
      <View style={{ paddingHorizontal: 52, paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity 
            style={{
              flex: 3,
              backgroundColor: '#FFC107',
              borderRadius: 10,
              height: 41,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => router.back()}
          >
            <Text 
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: '#FFFFFF',
                fontFamily: 'Inter',
              }}
            >
              Go back & Edit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={{
              flex: 1,
              backgroundColor: '#000000',
              borderRadius: 10,
              height: 41,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={handleConfirmCreate}
            disabled={isCreating}
          >
            {isCreating ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text 
                style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: '#FFFFFF',
                  fontFamily: 'Inter',
                }}
              >
                Continue
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default ConfirmEventCreation;
