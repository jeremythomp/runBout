import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Linking, Platform, Share, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";

export const HERO_EXPANDED_HEIGHT = 388;
export const HERO_COLLAPSE_DISTANCE = 220;

const ActionButton: React.FC<{
  name: React.ComponentProps<typeof Ionicons>["name"];
  onPress?: () => void;
}> = ({ name, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.85}
    style={{
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.22)",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Ionicons name={name} size={18} color="#FFFFFF" />
  </TouchableOpacity>
);

interface FacilityHeroProps {
  scrollY: SharedValue<number>;
  name: string;
  facilityType: string;
  isOpen: boolean | null;
  topInset: number;
  collapsedHeight: number;
  onBack: () => void;
  address?: string;
  coordinates?: [number, number];
  shareMessage?: string;
}

const FacilityHero: React.FC<FacilityHeroProps> = ({
  scrollY,
  name,
  facilityType,
  isOpen,
  topInset,
  collapsedHeight,
  onBack,
  address,
  coordinates,
  shareMessage,
}) => {
  const heroStyle = useAnimatedStyle(() => ({
    height: interpolate(
      scrollY.value,
      [0, HERO_COLLAPSE_DISTANCE],
      [HERO_EXPANDED_HEIGHT, collapsedHeight],
      Extrapolation.CLAMP
    ),
  }));

  const expandedContentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, HERO_COLLAPSE_DISTANCE * 0.55],
      [1, 0],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [0, HERO_COLLAPSE_DISTANCE],
          [0, -20],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const compactTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [HERO_COLLAPSE_DISTANCE * 0.6, HERO_COLLAPSE_DISTANCE],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  const handleShare = async () => {
    try {
      await Share.share({
        message: shareMessage || `${name} — on Runbout`,
      });
    } catch {
      // no-op
    }
  };

  const handleDirections = () => {
    if (coordinates && coordinates.length === 2) {
      const [lat, lng] = coordinates;
      const url = Platform.select({
        ios: `http://maps.apple.com/?daddr=${lat},${lng}`,
        android: `geo:${lat},${lng}?q=${lat},${lng}`,
        default: `https://maps.google.com/?q=${lat},${lng}`,
      });
      if (url) Linking.openURL(url).catch(() => undefined);
      return;
    }
    if (address) {
      Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(address)}`).catch(() => undefined);
    }
  };

  const displayName = name.replace(/\n/g, " ");

  const openStatusLabel = isOpen === null ? null : isOpen ? "Open now" : "Closed";
  const openStatusColor = isOpen ? "#3ADE53" : "#FF3D00";

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          overflow: "hidden",
          zIndex: 10,
          backgroundColor: "#00B0FF",
        },
        heroStyle,
      ]}
    >
      {/* Pinned top actions */}
      <View
        style={{
          position: "absolute",
          top: topInset + 8,
          left: 20,
          right: 20,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        <ActionButton name="chevron-back" onPress={onBack} />
        <Animated.View
          style={[
            compactTitleStyle,
            {
              flex: 1,
              marginHorizontal: 12,
              alignItems: "center",
            },
          ]}
          pointerEvents="none"
        >
          <Text
            numberOfLines={1}
            style={{
              color: "#FFFFFF",
              fontSize: 15,
              fontWeight: "700",
              letterSpacing: -0.2,
            }}
          >
            {displayName}
          </Text>
        </Animated.View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <ActionButton name="navigate-outline" onPress={handleDirections} />
          <ActionButton name="share-outline" onPress={handleShare} />
        </View>
      </View>

      {/* Large title + chips (fade out on collapse) */}
      <Animated.View
        style={[
          expandedContentStyle,
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: topInset + 62,
            bottom: 0,
            paddingHorizontal: 25,
            justifyContent: "space-between",
            paddingBottom: 80,
          },
        ]}
        pointerEvents="none"
      >
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 34,
            fontWeight: "700",
            lineHeight: 36,
            letterSpacing: -0.5,
            textShadowColor: "rgba(0,0,0,0.25)",
            textShadowRadius: 8,
            textShadowOffset: { width: 0, height: 2 },
          }}
        >
          {name}
        </Text>

        <View
          style={{
            flexDirection: "row",
            gap: 8,
            alignItems: "center",
          }}
        >
          {/* Facility type chip */}
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
            }}
          >
            <Text
              style={{
                color: "#00B0FF",
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1.4,
                textTransform: "uppercase",
              }}
            >
              {facilityType}
            </Text>
          </View>

          {/* Open / Closed status chip */}
          {openStatusLabel !== null && (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.22)",
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: openStatusColor,
                }}
              />
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 10,
                  fontWeight: "600",
                  letterSpacing: 0.3,
                }}
              >
                {openStatusLabel}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    </Animated.View>
  );
};

export default FacilityHero;
