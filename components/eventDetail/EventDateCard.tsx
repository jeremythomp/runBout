import React from "react";
import { Text, View } from "react-native";
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { HERO_COLLAPSE_DISTANCE } from "./EventHero";

interface EventDateCardProps {
  scrollY: SharedValue<number>;
  month: string;
  day: string;
  weekday: string;
  time: string;
  duration?: string;
  isOpen: boolean;
  isPast: boolean;
  top: number;
}

const EventDateCard: React.FC<EventDateCardProps> = ({
  scrollY,
  month,
  day,
  weekday,
  time,
  duration,
  isOpen,
  isPast,
  top,
}) => {
  const cardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, HERO_COLLAPSE_DISTANCE * 0.45],
      [1, 0],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [0, HERO_COLLAPSE_DISTANCE * 0.5],
          [0, -24],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        cardStyle,
        {
          position: "absolute",
          left: 20,
          right: 20,
          top,
          zIndex: 15,
        },
      ]}
      pointerEvents="none"
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: "#FFFFFF",
          borderRadius: 16,
          padding: 10,
          paddingRight: 16,
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}
      >
        {/* MON / DD block */}
        <View
          style={{
            width: 62,
            height: 68,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: "#00B0FF",
            backgroundColor: "#FFFFFF",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              letterSpacing: 2,
              color: "#00B0FF",
            }}
          >
            {month}
          </Text>
          <Text
            style={{
              fontSize: 28,
              fontWeight: "700",
              color: "#000000",
              lineHeight: 30,
              marginTop: 4,
            }}
          >
            {day}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: "#626670",
              letterSpacing: 0.6,
              textTransform: "uppercase",
            }}
          >
            {weekday}
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: "#000000",
              marginTop: 2,
            }}
          >
            {time}
          </Text>
          {duration ? (
            <Text
              style={{
                fontSize: 12,
                fontWeight: "500",
                color: "#626670",
                marginTop: 3,
              }}
            >
              {duration}
            </Text>
          ) : null}
        </View>

        {!isPast && isOpen && (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: "rgba(58,222,83,0.15)",
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: "#3ADE53",
              }}
            />
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: "rgb(35,130,55)",
                letterSpacing: 0.4,
                textTransform: "uppercase",
              }}
            >
              Open
            </Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

export default EventDateCard;
