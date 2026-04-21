import { Facility, findClosestFacility } from "@/services/FacilityService";
import { CreateEventFormData } from "@/schemas/event";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

  let data: CreateEventFormData | null = null;
  try {
    data = eventData ? JSON.parse(eventData as string) : null;
  } catch {
    // Malformed route params - go back to start of create flow
    router.replace("/(app)/(tabs)/(create)");
  }

  useEffect(() => {
    const loadFacility = async () => {
      if (!data?.location) {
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
          router.replace({
            pathname: "/(app)/(tabs)/(create)/confirm",
            params: { eventData: eventData as string },
          });
          return;
        }

        // If the matched facility is the current user's own facility, skip booking
        const currentUserId = getAuth().currentUser?.uid;
        if (currentUserId && closestFacility.id === currentUserId) {
          router.replace({
            pathname: "/(app)/(tabs)/(create)/confirm",
            params: { eventData: eventData as string },
          });
          return;
        }

        setFacility(closestFacility);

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

        if (
          closestFacility.facilityFeatures &&
          closestFacility.facilityFeatures.length > 0
        ) {
          setOptions((prev) => ({
            ...prev,
            selectedFieldType: closestFacility.facilityFeatures![0].name,
          }));
        } else {
          setOptions((prev) => ({
            ...prev,
            selectedFieldType: closestFacility.facilityType,
          }));
        }
      } catch (error: any) {
        if (error?.code !== "firestore/permission-denied") {
          console.error("Error loading facility:", error);
        }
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

  const handleEquipmentQuantityChange = (
    equipmentName: string,
    delta: number
  ) => {
    setOptions((prev) => {
      const currentQty = prev.equipmentQuantities[equipmentName] || 0;
      const maxQty =
        facility?.equipment?.find((e) => e.name === equipmentName)?.quantity ||
        0;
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
      <SafeAreaView style={{ flex: 1, backgroundColor: "#EBEFF2" }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#EBEFF2" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* ── Header ── */}
          <View
            style={{
              backgroundColor: "#EBEFF2",
              paddingHorizontal: 23,
              paddingTop: 16,
              paddingBottom: 0,
            }}
          >
            {/* Back + Close row */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <TouchableOpacity
                onPress={() => router.back()}
                style={{ padding: 4 }}
              >
                <Ionicons name="arrow-back" size={22} color="#000000" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  router.replace("/(app)/(tabs)/(create)")
                }
                style={{ padding: 4 }}
              >
                <Ionicons name="close" size={22} color="#000000" />
              </TouchableOpacity>
            </View>

            {/* "Create" title */}
            <Text
              style={{
                fontSize: 24,
                fontWeight: "700",
                color: "#000000",
                fontFamily: "Inter",
                marginBottom: 10,
              }}
            >
              Create
            </Text>

            {/* Facility name + Booking Details row */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 12,
                gap: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#000000",
                  textTransform: "capitalize",
                  fontFamily: "Inter",
                  flexShrink: 1,
                }}
                numberOfLines={1}
              >
                {facility.facilityName}
              </Text>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "400",
                  color: "#000000",
                  fontFamily: "Inter",
                }}
              >
                Booking Details
              </Text>
            </View>

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: "#969696" }} />
          </View>

          {/* ── Scrollable content area ── */}
          <View style={{ paddingHorizontal: 46, paddingTop: 16, paddingBottom: 20 }}>

            {/* Field Type */}
            {facilityFeatures.length > 0 && (
              <View
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 10,
                  paddingHorizontal: 18,
                  height: 34,
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "400",
                      color: "#969696",
                      fontFamily: "Inter",
                    }}
                  >
                    Field Type
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "400",
                        color: "#000000",
                        fontFamily: "Inter",
                        marginRight: 6,
                      }}
                    >
                      {options.selectedFieldType ||
                        facilityFeatures[0]?.name ||
                        "Select field type"}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#626670" />
                  </View>
                </View>
              </View>
            )}

            {/* ── Amenities ── */}
            {amenities.length > 0 && (
              <>
                {/* Label outside card */}
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: "#626670",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    fontFamily: "Inter",
                    marginBottom: 8,
                  }}
                >
                  Amenities
                </Text>

                <View
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 10,
                    paddingHorizontal: 19,
                    paddingVertical: 4,
                    marginBottom: 16,
                  }}
                >
                  {amenities.map((amenity, index) => {
                    const isSelected = options.selectedAmenities.has(
                      amenity.name
                    );
                    const isIncluded =
                      amenity.isAvailable === true || amenity.added === true;

                    return (
                      <View key={index}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            paddingVertical: 12,
                          }}
                        >
                          {isIncluded ? (
                            /* Included amenities: no circle, just name + "Included" badge */
                            <>
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontWeight: "400",
                                  color: "#969696",
                                  fontFamily: "Inter",
                                  flex: 1,
                                }}
                              >
                                {amenity.name}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 10,
                                  fontStyle: "italic",
                                  color: "#00B0FF",
                                  fontFamily: "Inter",
                                }}
                              >
                                Included
                              </Text>
                            </>
                          ) : (
                            /* Toggleable amenities: circle indicator + name */
                            <TouchableOpacity
                              onPress={() =>
                                handleAmenityToggle(amenity.name)
                              }
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                flex: 1,
                              }}
                            >
                              <Ionicons
                                name={
                                  isSelected
                                    ? "checkmark-circle"
                                    : "ellipse-outline"
                                }
                                size={18}
                                color="#00B0FF"
                                style={{ marginRight: 12 }}
                              />
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontWeight: "400",
                                  color: "#969696",
                                  fontFamily: "Inter",
                                  flex: 1,
                                }}
                              >
                                {amenity.name}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                        {index < amenities.length - 1 && (
                          <View
                            style={{
                              height: 1,
                              backgroundColor: "#EBEFF2",
                            }}
                          />
                        )}
                      </View>
                    );
                  })}
                </View>
              </>
            )}

            {/* ── Equipment ── */}
            {equipment.length > 0 && (
              <>
                {/* Label outside card */}
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: "#626670",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    fontFamily: "Inter",
                    marginBottom: 8,
                  }}
                >
                  Equipment
                </Text>

                <View
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 10,
                    paddingHorizontal: 19,
                    paddingVertical: 4,
                    marginBottom: 16,
                  }}
                >
                  {equipment.map((item, index) => {
                    const quantity =
                      options.equipmentQuantities[item.name] || 0;

                    return (
                      <View key={index}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            paddingVertical: 12,
                          }}
                        >
                          {/* Left: indicator + name */}
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              flex: 1,
                            }}
                          >
                            <Ionicons
                              name="checkmark-circle"
                              size={18}
                              color="#00B0FF"
                              style={{ marginRight: 12 }}
                            />
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "400",
                                color: "#969696",
                                fontFamily: "Inter",
                              }}
                            >
                              {item.name}
                            </Text>
                          </View>

                          {/* Right: stepper */}
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                            }}
                          >
                            {/* Stepper: - qty + */}
                            <TouchableOpacity
                              onPress={() =>
                                handleEquipmentQuantityChange(item.name, -1)
                              }
                              disabled={quantity === 0}
                              style={{
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 16,
                                  fontWeight: "400",
                                  color:
                                    quantity === 0 ? "#C0C0C0" : "#626670",
                                  fontFamily: "Inter",
                                }}
                              >
                                -
                              </Text>
                            </TouchableOpacity>

                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "400",
                                color: "#000000",
                                fontFamily: "Inter",
                                minWidth: 24,
                                textAlign: "center",
                              }}
                            >
                              {quantity}
                            </Text>

                            <TouchableOpacity
                              onPress={() =>
                                handleEquipmentQuantityChange(item.name, 1)
                              }
                              disabled={quantity >= item.quantity}
                              style={{
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 16,
                                  fontWeight: "400",
                                  color:
                                    quantity >= item.quantity
                                      ? "#C0C0C0"
                                      : "#626670",
                                  fontFamily: "Inter",
                                }}
                              >
                                +
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                        {index < equipment.length - 1 && (
                          <View
                            style={{
                              height: 1,
                              backgroundColor: "#EBEFF2",
                            }}
                          />
                        )}
                      </View>
                    );
                  })}
                </View>
              </>
            )}

            {/* ── Other notes ── */}
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 10,
                paddingHorizontal: 20,
                paddingVertical: 9,
                height: 64,
                justifyContent: "center",
                marginBottom: 24,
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
                  fontWeight: "400",
                  color: "#969696",
                  fontFamily: "Inter",
                  flex: 1,
                  textAlignVertical: "top",
                }}
                multiline
              />
            </View>

            {/* ── Add Event button ── */}
            <TouchableOpacity
              onPress={handleAddEvent}
              style={{
                backgroundColor: "#000000",
                borderRadius: 10,
                height: 41,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "700",
                  color: "#FFFFFF",
                  fontFamily: "Inter",
                }}
              >
                Add Event
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default FacilityOptions;
