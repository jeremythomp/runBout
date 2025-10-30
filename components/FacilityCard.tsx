import { Facility } from "@/services/FacilityService";
import { formatDistance } from "@/utils/distance";
import React, { useEffect } from "react";
import { Dimensions, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
// Card should take up max 50% of screen height
const CARD_MAX_HEIGHT = SCREEN_HEIGHT * 0.5;

interface FacilityCardProps {
  facility: Facility & { distance: number };
  visible: boolean;
  onDismiss: () => void;
}

const FacilityCard: React.FC<FacilityCardProps> = ({ facility, visible, onDismiss }) => {
  // translateY = 0 means card is at bottom (fully visible)
  // translateY = CARD_MAX_HEIGHT means card is pushed down below screen (hidden)
  const translateY = useSharedValue(CARD_MAX_HEIGHT);
  const backdropOpacity = useSharedValue(0);
  const context = useSharedValue({ y: 0 });

  useEffect(() => {
    if (visible) {
      // Animate in: move to bottom (translateY = 0) - fast with less spring
      translateY.value = withSpring(0, {
        damping: 25,
        stiffness: 180,
      });
      backdropOpacity.value = withTiming(1, { duration: 150 });
    } else {
      // Animate out: push down below screen
      translateY.value = withSpring(CARD_MAX_HEIGHT, {
        damping: 25,
        stiffness: 180,
      });
      backdropOpacity.value = withTiming(0, { duration: 100 });
    }
  }, [visible]);

  const gesture = Gesture.Pan()
    .onStart(() => {
      context.value = { y: translateY.value };
    })
    .onUpdate((event) => {
      // Only allow dragging down (positive translationY = dragging down)
      // Clamp to prevent dragging above bottom (translateY < 0)
      translateY.value = Math.max(
        0, // Don't allow dragging above bottom
        Math.min(
          context.value.y + event.translationY,
          CARD_MAX_HEIGHT // Don't allow dragging below max hide position
        )
      );
    })
    .onEnd((event) => {
      // Dismiss if dragged down significantly or with high velocity
      if (event.translationY > 100 || event.velocityY > 500) {
        translateY.value = withSpring(CARD_MAX_HEIGHT, {
          damping: 25,
          stiffness: 180,
        });
        backdropOpacity.value = withTiming(0, { duration: 100 });
        runOnJS(onDismiss)();
      } else {
        // Snap back to open position (at bottom)
        translateY.value = withSpring(0, {
          damping: 25,
          stiffness: 180,
        });
      }
    });

  const rBottomSheetStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  const rBackdropStyle = useAnimatedStyle(() => {
    return {
      opacity: backdropOpacity.value * 0.5,
    };
  });

  const handleBackdropPress = () => {
    translateY.value = withSpring(CARD_MAX_HEIGHT, {
      damping: 25,
      stiffness: 180,
    });
    backdropOpacity.value = withTiming(0, { duration: 100 });
    onDismiss();
  };

  // Format opening hours for current day
  const getCurrentDayHours = () => {
    if (!facility.openingHours) return null;
    
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDay = days[new Date().getDay()];
    const hours = facility.openingHours[currentDay];
    
    if (!hours || !hours.isOpen) {
      return "Closed today";
    }
    
    return `${hours.openTime} - ${hours.closeTime}`;
  };

  return (
    <>
      {/* Backdrop */}
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#000",
            zIndex: 999,
            pointerEvents: visible ? "auto" : "none",
          },
          rBackdropStyle,
        ]}
      >
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={handleBackdropPress}
          disabled={!visible}
        />
      </Animated.View>

      {/* Bottom Sheet Card */}
      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[
            {
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "white",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              paddingBottom: 40,
              shadowColor: "#22272D",
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 16,
              zIndex: 1000,
              height: CARD_MAX_HEIGHT,
              pointerEvents: visible ? "auto" : "none",
            },
            rBottomSheetStyle,
          ]}
        >
          {/* Drag Handle */}
          <View className="mb-4 items-center">
            <View className="h-1 w-12 rounded-full bg-gray-300" />
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View className="mb-4">
              <View className="mb-1 flex-row items-center justify-between">
                <Text className="flex-1 text-2xl font-bold text-[#22272D]">
                  {facility.facilityName}
                </Text>
                <View className="ml-2 rounded-full bg-[#00B0FF] px-3 py-1">
                  <Text className="text-xs font-semibold text-white">
                    {formatDistance(facility.distance)} away
                  </Text>
                </View>
              </View>
              <Text className="text-base text-[#969696]">{facility.facilityType}</Text>
            </View>

            {/* Address */}
            <View className="mb-4">
              <Text className="mb-1 text-sm font-semibold text-[#22272D]">Address</Text>
              <Text className="text-sm text-[#969696]">{facility.address}</Text>
            </View>

            {/* Contact */}
            {facility.phone && (
              <View className="mb-4">
                <Text className="mb-1 text-sm font-semibold text-[#22272D]">Contact</Text>
                <Text className="text-sm text-[#969696]">{facility.phone}</Text>
              </View>
            )}

            {/* Hours */}
            {facility.openingHours && (
              <View className="mb-4">
                <Text className="mb-1 text-sm font-semibold text-[#22272D]">Hours Today</Text>
                <Text className="text-sm text-[#969696]">{getCurrentDayHours()}</Text>
              </View>
            )}

            {/* Description */}
            {facility.description && (
              <View className="mb-4">
                <Text className="mb-1 text-sm font-semibold text-[#22272D]">About</Text>
                <Text className="text-sm leading-5 text-[#969696]">{facility.description}</Text>
              </View>
            )}

            {/* Amenities */}
            {facility.amenities && facility.amenities.length > 0 && (
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-[#22272D]">Amenities</Text>
                <View className="flex-row flex-wrap gap-2">
                  {facility.amenities
                    .filter((amenity) => amenity.isAvailable)
                    .map((amenity, index) => (
                      <View
                        key={index}
                        className="rounded-full border border-[#00B0FF] bg-[#E6F7FF] px-3 py-1.5"
                      >
                        <Text className="text-xs font-medium text-[#00B0FF]">
                          {amenity.name}
                        </Text>
                      </View>
                    ))}
                </View>
              </View>
            )}

            {/* Equipment */}
            {facility.equipment && facility.equipment.length > 0 && (
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-[#22272D]">Equipment</Text>
                <View className="flex-row flex-wrap gap-2">
                  {facility.equipment.map((item, index) => (
                    <View
                      key={index}
                      className="rounded-full border border-gray-300 bg-gray-50 px-3 py-1.5"
                    >
                      <Text className="text-xs font-medium text-gray-700">
                        {item.name} {item.quantity > 1 ? `(${item.quantity})` : ""}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Info Note */}
            <View className="mt-2 rounded-xl bg-[#EBEFF2] p-3">
              <Text className="text-center text-xs text-[#969696]">
                This location is a registered facility. Tap "Done" to select this location for your event.
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      </GestureDetector>
    </>
  );
};

export default FacilityCard;

