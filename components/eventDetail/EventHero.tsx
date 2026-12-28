import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import { Share, Text, TouchableOpacity, View } from "react-native";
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

interface EventHeroProps {
  scrollY: SharedValue<number>;
  title: string;
  category: string;
  host: string;
  isPast: boolean;
  topInset: number;
  collapsedHeight: number;
  onBack: () => void;
  shareMessage?: string;
  bannerUrl?: string;
}

const EventHero: React.FC<EventHeroProps> = ({
  scrollY,
  title,
  category,
  host,
  isPast,
  topInset,
  collapsedHeight,
  onBack,
  shareMessage,
  bannerUrl,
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
        message: shareMessage || `${title} — Join me on Runbout!`,
      });
    } catch {
      // no-op
    }
  };

  const displayTitle = title.replace(/\n/g, " ");

  const heroBackgroundColor = isPast ? "#1F2430" : "#00B0FF";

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
          backgroundColor: heroBackgroundColor,
        },
        heroStyle,
      ]}
    >
      {bannerUrl ? (
        <>
          <Image
            source={{ uri: bannerUrl }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            recyclingKey={bannerUrl}
          />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              experimental_backgroundImage:
                "linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0))",
            }}
          />
          {isPast ? (
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0,0,0,0.55)",
              }}
            />
          ) : null}
        </>
      ) : null}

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
            {displayTitle}
          </Text>
        </Animated.View>
        <View style={{ flexDirection: "row", gap: 10 }}>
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
          {title}
        </Text>

        <View
          style={{
            flexDirection: "row",
            gap: 8,
            alignItems: "center",
          }}
        >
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
                color: isPast ? "#1F2430" : "#00B0FF",
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1.4,
                textTransform: "uppercase",
              }}
            >
              {isPast ? "Past event" : category}
            </Text>
          </View>
          <View
            style={{
              flexShrink: 1,
              maxWidth: 180,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: "rgba(255,255,255,0.22)",
            }}
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                color: "#FFFFFF",
                fontSize: 10,
                fontWeight: "600",
                letterSpacing: 0.3,
              }}
            >
              Hosted by {host}
            </Text>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

export default EventHero;
