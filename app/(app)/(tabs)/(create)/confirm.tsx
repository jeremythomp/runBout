import { CreateEventFormData } from "@/schemas/event";
import { useCreateEventFlowReset } from "@/hooks/useCreateEventFlowReset";
import { Facility, normalizeAmenities } from "@/services/FacilityService";
import { createBookingRequest } from "@/services/RequestService";
import { useCreateEvent, useCreateEventError, useIsCreatingEvent } from "@/stores/eventStore";
import { SPORTS_ICONS } from "@/utils/icons";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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

type PricedItem = string | { name: string; price?: number };

type EventDataWithFacility = CreateEventFormData & {
  facilityOptions?: {
    facilityId?: string;
    fieldType?: PricedItem;
    amenities?: PricedItem[];
    equipment?: { name: string; quantity: number; price?: number }[];
    otherNotes?: string;
  };
};

const getName = (x: PricedItem): string =>
  typeof x === "string" ? x : x.name;

const getPrice = (x: PricedItem | undefined): number | undefined =>
  typeof x === "object" && x !== null && typeof x.price === "number"
    ? x.price
    : undefined;

const ConfirmEventCreation = () => {
  const { eventData } = useLocalSearchParams();
  const createEvent = useCreateEvent();
  const isCreating = useIsCreatingEvent();
  const createEventError = useCreateEventError();
  const { resetCreateEventFlow } = useCreateEventFlowReset();
  const [facility, setFacility] = useState<Facility | null>(null);

  const navigateToEventCreated = (params?: {
    isPendingRequest?: string;
    confirmationNumber?: string;
  }) => {
    resetCreateEventFlow();
    router.dismissAll();
    router.navigate(
      params
        ? { pathname: "/(app)/eventCreated", params }
        : "/(app)/eventCreated"
    );
  };

  let data: EventDataWithFacility = null as unknown as EventDataWithFacility;
  try {
    data = eventData ? JSON.parse(eventData as string) : null;
  } catch {
    // Malformed route params - go back to start of create flow
    router.replace("/(app)/(tabs)/(create)");
  }

  useEffect(() => {
    const loadFacility = async () => {
      if (data?.facilityOptions?.facilityId) {
        try {
          const db = getFirestore();
          const facilityDoc = await getDoc(
            doc(db, "users", data.facilityOptions.facilityId)
          );
          if (facilityDoc.exists()) {
            const fd = facilityDoc.data();
            if (fd) {
              setFacility({
                id: facilityDoc.id,
                facilityName: fd.facilityName || "Unknown Facility",
                facilityType: fd.facilityType || "Facility",
                address: fd.address || fd.location?.address || "",
                location: {
                  latitude: fd.location?.latitude || 0,
                  longitude: fd.location?.longitude || 0,
                  address: fd.location?.address || fd.address || "",
                },
                phone: fd.phone || "",
                description: fd.description,
                fieldTypes: fd.fieldTypes,
                facilityFeatures: fd.facilityFeatures,
                amenities: normalizeAmenities(fd.amenities),
                equipment: fd.equipment,
                openingHours: fd.openingHours,
                primaryContact: fd.primaryContact,
                businessRegistrationNumber: fd.businessRegistrationNumber,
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
    router.replace("/(app)/(tabs)/(create)");
    return null;
  }

  const selectedSport = SPORTS_LIST.find((sport) => sport.id === data.type);
  const hasFacilityBooking = !!(data.facilityOptions?.facilityId && facility);

  const total =
    (getPrice(data.facilityOptions?.fieldType) ?? 0) +
    (data.facilityOptions?.amenities ?? []).reduce(
      (s, a) => s + (getPrice(a) ?? 0),
      0
    ) +
    (data.facilityOptions?.equipment ?? []).reduce(
      (s, e) =>
        s + (typeof e.price === "number" ? e.price * e.quantity : 0),
      0
    );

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
    if (!data) {
      Alert.alert("Error", "No event data found. Please go back and try again.", [
        { text: "OK" },
      ]);
      return;
    }

    const validationErrors: string[] = [];
    if (!data.name?.trim()) validationErrors.push("Event name is required");
    if (!data.type) validationErrors.push("Event type is required");
    if (!data.location) validationErrors.push("Event location is required");
    if (!data.startsAt) validationErrors.push("Start time is required");
    if (!data.endsAt) validationErrors.push("End time is required");
    if (data.maxParticipants < 1)
      validationErrors.push("Max participants must be at least 1");

    if (validationErrors.length > 0) {
      Alert.alert(
        "Validation Error",
        `Please fix the following issues:\n\n• ${validationErrors.join("\n• ")}`,
        [{ text: "OK" }]
      );
      return;
    }

    try {
      if (hasFacilityBooking && data.facilityOptions?.facilityId) {
        // Facility booking: only create a request — event creation is deferred until approval
        const currentUser = getAuth().currentUser;
        if (!currentUser) {
          throw new Error("No authenticated user found");
        }
        const { confirmationNumber } = await createBookingRequest({
          type: "booking",
          userId: currentUser.uid,
          facilityId: data.facilityOptions.facilityId,
          eventDetails: {
            name: data.name,
            type: data.type,
            description: data.description,
            maxParticipants: data.maxParticipants,
            location: data.location,
            startsAt: new Date(data.startsAt),
            endsAt: new Date(data.endsAt),
            participants: data.participants || [],
            visibility: data.visibility,
          },
          requestedDate: new Date(data.startsAt),
          requestedStartTime: new Date(data.startsAt),
          requestedEndTime: new Date(data.endsAt),
          fieldType: data.facilityOptions.fieldType
            ? getName(data.facilityOptions.fieldType)
            : undefined,
          message: data.facilityOptions.otherNotes || "",
        });
        navigateToEventCreated({ isPendingRequest: "true", confirmationNumber });
        return;
      }

      // Non-facility event: create immediately
      const eventDataToCreate = {
        ...data,
        facilityId: data.facilityId,
      };

      await createEvent(eventDataToCreate);

      navigateToEventCreated();
    } catch (error) {
      console.error("Error creating event:", error);

      let errorMessage = "Failed to create event. Please try again.";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "string") {
        errorMessage = error;
      } else if (createEventError) {
        errorMessage = createEventError;
      }

      if (errorMessage.includes("No authenticated user")) {
        errorMessage =
          "You must be logged in to create events. Please log in and try again.";
      } else if (errorMessage.includes("permission")) {
        errorMessage =
          "You don't have permission to create events. Please check your account settings.";
      } else if (errorMessage.includes("network")) {
        errorMessage =
          "Network error. Please check your internet connection and try again.";
      }

      Alert.alert("Error Creating Event", errorMessage, [
        { text: "OK" },
        {
          text: "View Details",
          onPress: () => {
            Alert.alert(
              "Error Details",
              `Full error: ${JSON.stringify(error, null, 2)}\n\nEvent data: ${JSON.stringify(data, null, 2)}`,
              [{ text: "OK" }]
            );
          },
        },
      ]);
    }
  };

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
                onPress={() => router.replace("/(app)/(tabs)/(create)")}
                style={{ padding: 4 }}
              >
                <Ionicons name="close" size={22} color="#000000" />
              </TouchableOpacity>
            </View>

            {/* Title */}
            <Text
              style={{
                fontSize: 28,
                fontWeight: "800",
                color: "#000000",
                fontFamily: "Inter",
                marginBottom: hasFacilityBooking ? 16 : 8,
              }}
            >
              Confirm Booking
            </Text>

            {/* Facility name + divider */}
            {hasFacilityBooking && facility && (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 12,
                    gap: 8,
                  }}
                >
                  <MaterialCommunityIcons name="stadium" size={18} color="#00B0FF" />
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
                </View>
                <View style={{ height: 1, backgroundColor: "#969696" }} />
              </>
            )}
          </View>

          {/* ── Content ── */}
          <View
            style={{ paddingHorizontal: 46, paddingTop: 16, paddingBottom: 8 }}
          >
            {hasFacilityBooking ? (
              /* ── Facility Booking View ── */
              <>
                {/* Field Type */}
                {data.facilityOptions?.fieldType && (
                  <View
                    style={{
                      backgroundColor: "#EBEFF2",
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: "#9D9D9D",
                      paddingHorizontal: 18,
                      paddingVertical: 12,
                      marginBottom: 13,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "400",
                          color: "#000000",
                          fontFamily: "Inter",
                          flex: 1,
                        }}
                      >
                        {getName(data.facilityOptions.fieldType)}
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "400",
                          color: "#969696",
                          fontFamily: "Inter",
                          width: 28,
                          textAlign: "right",
                          marginRight: 12,
                        }}
                      >
                        x1
                      </Text>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "600",
                          color: "#000000",
                          fontFamily: "Inter",
                          width: 52,
                          textAlign: "right",
                        }}
                      >
                        {getPrice(data.facilityOptions.fieldType) !== undefined
                          ? `$${getPrice(data.facilityOptions.fieldType)}`
                          : "—"}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Amenities */}
                {data.facilityOptions?.amenities &&
                  data.facilityOptions.amenities.length > 0 && (
                    <View
                      style={{
                        backgroundColor: "#EBEFF2",
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#969696",
                        paddingHorizontal: 18,
                        paddingVertical: 4,
                        marginBottom: 13,
                      }}
                    >
                      {data.facilityOptions.amenities.map((amenity, index) => (
                        <View
                          key={index}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingVertical: 12,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "400",
                              color: "#000000",
                              fontFamily: "Inter",
                              flex: 1,
                            }}
                          >
                            {getName(amenity)}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: "400",
                              color: "#969696",
                              fontFamily: "Inter",
                              width: 28,
                              textAlign: "right",
                              marginRight: 12,
                            }}
                          >
                            x1
                          </Text>
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "600",
                              color: "#000000",
                              fontFamily: "Inter",
                              width: 52,
                              textAlign: "right",
                            }}
                          >
                            {getPrice(amenity) !== undefined
                              ? `$${getPrice(amenity)}`
                              : "—"}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                {/* Equipment */}
                {data.facilityOptions?.equipment &&
                  data.facilityOptions.equipment.length > 0 && (
                    <View
                      style={{
                        backgroundColor: "#EBEFF2",
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#969696",
                        paddingHorizontal: 18,
                        paddingVertical: 4,
                        marginBottom: 13,
                      }}
                    >
                      {data.facilityOptions.equipment.map((item, index) => (
                        <View
                          key={index}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingVertical: 12,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "400",
                              color: "#000000",
                              fontFamily: "Inter",
                              flex: 1,
                            }}
                          >
                            {item.name}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: "400",
                              color: "#969696",
                              fontFamily: "Inter",
                              width: 28,
                              textAlign: "right",
                              marginRight: 12,
                            }}
                          >
                            x{item.quantity}
                          </Text>
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "600",
                              color: "#000000",
                              fontFamily: "Inter",
                              width: 52,
                              textAlign: "right",
                            }}
                          >
                            {typeof item.price === "number"
                              ? `$${item.price * item.quantity}`
                              : "—"}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                {/* Total */}
                <View style={{ marginBottom: 24 }}>
                  <View
                    style={{
                      height: 1,
                      backgroundColor: "#969696",
                      marginBottom: 16,
                    }}
                  />
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 24,
                        fontWeight: "700",
                        color: "#000000",
                        fontFamily: "Inter",
                      }}
                    >
                      Total
                    </Text>
                    <Text
                      style={{
                        fontSize: 24,
                        fontWeight: "700",
                        color: "#000000",
                        fontFamily: "Inter",
                      }}
                    >
                      ${total}
                    </Text>
                  </View>
                </View>

                {/* Divider before payment disclaimer */}
                <View
                  style={{
                    height: 1,
                    backgroundColor: "#969696",
                    marginBottom: 12,
                  }}
                />

                {/* Booking note */}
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
                  What happens next
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "400",
                    color: "#000000",
                    fontFamily: "Inter",
                    lineHeight: 18,
                    marginBottom: 24,
                  }}
                >
                  Your booking request will be sent to the facility for review.
                  You will receive a notification once it has been approved or
                  declined. A confirmation number will be issued when you tap
                  Request below.
                </Text>
              </>
            ) : (
              /* ── Basic Event View (non-registered location) ── */
              <>
                {/* Event Type */}
                <View
                  style={{
                    backgroundColor: "#EBEFF2",
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#9D9D9D",
                    padding: 8,
                    marginBottom: 16,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {selectedSport && (
                      <>
                        <Image
                          source={
                            SPORTS_ICONS[
                              selectedSport.id as keyof typeof SPORTS_ICONS
                            ]
                          }
                          style={{ width: 24, height: 24, marginRight: 12 }}
                          resizeMode="contain"
                        />
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "400",
                            color: "#000000",
                            fontFamily: "Inter",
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
                    backgroundColor: "#EBEFF2",
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#9D9D9D",
                    padding: 8,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "400",
                      color: "#000000",
                      fontFamily: "Inter",
                      marginBottom: 4,
                    }}
                  >
                    Starts: {formatDateTime(data.startsAt)}
                  </Text>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "400",
                      color: "#000000",
                      fontFamily: "Inter",
                    }}
                  >
                    Ends: {formatDateTime(data.endsAt)}
                  </Text>
                </View>

                {/* Location */}
                <View
                  style={{
                    backgroundColor: "#EBEFF2",
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#9D9D9D",
                    padding: 8,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "400",
                      color: "#000000",
                      fontFamily: "Inter",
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
                      backgroundColor: "#EBEFF2",
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#9D9D9D",
                      padding: 8,
                      marginBottom: 16,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "400",
                        color: "#000000",
                        fontFamily: "Inter",
                      }}
                    >
                      {data.description}
                    </Text>
                  </View>
                )}

                {/* Event Details */}
                <View
                  style={{
                    backgroundColor: "#EBEFF2",
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#9D9D9D",
                    padding: 8,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "400",
                      color: "#000000",
                      fontFamily: "Inter",
                      marginBottom: 4,
                    }}
                  >
                    Max Participants: {data.maxParticipants}
                  </Text>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "400",
                      color: "#000000",
                      fontFamily: "Inter",
                      marginBottom: 4,
                    }}
                  >
                    Visibility: {data.visibility}
                  </Text>
                  {data.participants && data.participants.length > 0 && (
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "400",
                        color: "#000000",
                        fontFamily: "Inter",
                      }}
                    >
                      Invited: {data.participants.length} friends
                    </Text>
                  )}
                </View>
              </>
            )}
          </View>

          {/* ── Buttons ── */}
          <View
            style={{
              paddingHorizontal: 23,
              paddingBottom: 32,
              paddingTop: 8,
            }}
          >
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                style={{
                  flex: 2,
                  backgroundColor: "#FFC107",
                  borderRadius: 12,
                  height: 52,
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={() => router.back()}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#FFFFFF",
                    fontFamily: "Inter",
                  }}
                >
                  Go back & Edit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: "#000000",
                  borderRadius: 12,
                  height: 52,
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={handleConfirmCreate}
                disabled={isCreating}
              >
                {isCreating ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "700",
                      color: "#FFFFFF",
                      fontFamily: "Inter",
                    }}
                  >
                    {hasFacilityBooking ? "Request" : "Continue"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ConfirmEventCreation;
