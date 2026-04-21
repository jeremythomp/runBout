import React from "react";
import { Linking, Platform, Text, TouchableOpacity, View } from "react-native";

interface EventLocationCardProps {
  venue: string;
  address?: string;
  coordinates?: [number, number];
  /** Optional handler called when the venue name is tapped (e.g. navigate to facility screen). */
  onVenuePress?: () => void;
}

const MiniMapIllustration: React.FC = () => (
  <View
    style={{
      width: 56,
      height: 56,
      borderRadius: 12,
      backgroundColor: "#E4F3FF",
      overflow: "hidden",
      position: "relative",
    }}
  >
    <View
      style={{
        position: "absolute",
        top: 12,
        left: 6,
        right: 18,
        height: 1,
        backgroundColor: "rgba(0,176,255,0.35)",
      }}
    />
    <View
      style={{
        position: "absolute",
        top: 26,
        left: 14,
        right: 4,
        height: 1,
        backgroundColor: "rgba(0,176,255,0.35)",
      }}
    />
    <View
      style={{
        position: "absolute",
        top: 42,
        left: 2,
        right: 22,
        height: 1,
        backgroundColor: "rgba(0,176,255,0.35)",
      }}
    />
    <View
      style={{
        position: "absolute",
        top: 20,
        left: 24,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: "#00B0FF",
        shadowColor: "#00B0FF",
        shadowOpacity: 0.25,
        shadowRadius: 4,
      }}
    />
  </View>
);

const EventLocationCard: React.FC<EventLocationCardProps> = ({
  venue,
  address,
  coordinates,
  onVenuePress,
}) => {
  const handleDirections = () => {
    if (coordinates && coordinates.length === 2) {
      const [lat, lng] = coordinates;
      const url = Platform.select({
        ios: `http://maps.apple.com/?daddr=${lat},${lng}`,
        android: `geo:${lat},${lng}?q=${lat},${lng}`,
        default: `https://maps.google.com/?q=${lat},${lng}`,
      });
      if (url) {
        Linking.openURL(url).catch(() => undefined);
      }
      return;
    }

    const label = encodeURIComponent(address || venue);
    const fallbackUrl = `https://maps.google.com/?q=${label}`;
    Linking.openURL(fallbackUrl).catch(() => undefined);
  };

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        marginBottom: 18,
      }}
    >
      <MiniMapIllustration />
      <View style={{ flex: 1 }}>
        <TouchableOpacity
          onPress={onVenuePress}
          disabled={!onVenuePress}
          activeOpacity={onVenuePress ? 0.7 : 1}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: onVenuePress ? "#00B0FF" : "#000000",
            }}
          >
            {venue}
          </Text>
        </TouchableOpacity>
        {address ? (
          <Text
            style={{
              fontSize: 12,
              color: "#626670",
              marginTop: 3,
              lineHeight: 17,
            }}
          >
            {address}
          </Text>
        ) : null}
        <TouchableOpacity
          onPress={handleDirections}
          activeOpacity={0.7}
          style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 4 }}
        >
          <Text
            style={{
              fontSize: 11,
              color: "#00B0FF",
              fontWeight: "600",
            }}
          >
            Get directions
          </Text>
          <Text style={{ color: "#00B0FF", fontSize: 11 }}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default EventLocationCard;
