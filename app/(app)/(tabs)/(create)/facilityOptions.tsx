import { Facility, findClosestFacility, getFacilityById } from "@/services/FacilityService";
import { CreateEventFormData } from "@/schemas/event";
import { resolveFieldTypes } from "@/utils/facilityFieldTypes";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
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
  const [isFieldTypeModalVisible, setIsFieldTypeModalVisible] = useState(false);

  const routeEventData = useMemo(() => {
    if (!eventData) {
      return { ok: true as const, data: null as CreateEventFormData | null };
    }
    try {
      return {
        ok: true as const,
        data: JSON.parse(eventData as string) as CreateEventFormData,
      };
    } catch {
      return { ok: false as const, data: null as CreateEventFormData | null };
    }
  }, [eventData]);

  const data = routeEventData.ok ? routeEventData.data : null;

  useEffect(() => {
    if (!routeEventData.ok) {
      router.replace("/(app)/(tabs)/(create)");
    }
  }, [routeEventData.ok]);

  useEffect(() => {
    if (!routeEventData.ok) {
      return;
    }

    const loadFacility = async () => {
      if (!data?.location) {
        router.replace({
          pathname: "/(app)/(tabs)/(create)/confirm",
          params: { eventData: eventData as string },
        });
        return;
      }

      try {
        // Prefer the explicitly-selected facilityId; fall back to proximity
        const [latitude, longitude] = data.location.coordinates;
        const resolvedFacility = data.facilityId
          ? await getFacilityById(data.facilityId)
          : await findClosestFacility(latitude, longitude);

        const closestFacility = resolvedFacility;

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

        const resolvedFieldTypes = resolveFieldTypes(closestFacility);
        if (resolvedFieldTypes.length > 0) {
          setOptions((prev) => ({
            ...prev,
            selectedFieldType: resolvedFieldTypes[0].name,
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

    void loadFacility();
  }, [routeEventData.ok, data, eventData]);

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

  const handleFieldTypeSelect = (fieldTypeName: string) => {
    setOptions((prev) => ({ ...prev, selectedFieldType: fieldTypeName }));
    setIsFieldTypeModalVisible(false);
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

  const fieldTypes = resolveFieldTypes(facility);
  const amenities = facility.amenities || [];
  const equipment = facility.equipment || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#EBEFF2" }}>
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          enableOnAndroid
          extraScrollHeight={Platform.OS === "ios" ? 110 : 90}
          enableResetScrollToCoords={false}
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
            {fieldTypes.length > 0 && (
              <TouchableOpacity
                onPress={() => setIsFieldTypeModalVisible(true)}
                activeOpacity={0.7}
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
                      flexShrink: 0,
                      marginRight: 8,
                    }}
                  >
                    Field Type
                  </Text>
                  <View
                    style={{
                      flex: 1,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "400",
                        color: "#000000",
                        fontFamily: "Inter",
                        marginRight: 6,
                        flex: 1,
                        textAlign: "right",
                      }}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {options.selectedFieldType ||
                        fieldTypes[0]?.name ||
                        "Select field type"}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color="#626670" />
                  </View>
                </View>
              </TouchableOpacity>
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
        </KeyboardAwareScrollView>

      <Modal
        visible={isFieldTypeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsFieldTypeModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setIsFieldTypeModalVisible(false)}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.5)",
          }}
        >
          <View
            style={{
              width: 320,
              maxHeight: 384,
              borderRadius: 12,
              backgroundColor: "#FFFFFF",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                borderBottomWidth: 1,
                borderBottomColor: "#E5E7EB",
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: "#969696",
                  fontFamily: "Inter",
                }}
              >
                Select Field Type
              </Text>
            </View>
            <FlatList
              data={fieldTypes}
              keyExtractor={(item) => item.name}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isSelected = item.name === options.selectedFieldType;
                return (
                  <TouchableOpacity
                    onPress={() => handleFieldTypeSelect(item.name)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: "#F3F4F6",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "400",
                        color: "#969696",
                        fontFamily: "Inter",
                        flex: 1,
                        marginRight: 8,
                      }}
                    >
                      {item.name}
                    </Text>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#00B0FF"
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

export default FacilityOptions;
