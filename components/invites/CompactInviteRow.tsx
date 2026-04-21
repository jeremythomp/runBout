import type { InviteFeedItem } from "@/services/InviteService";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

const ACCENT = "#00B0FF";

interface CompactInviteRowProps {
  item: InviteFeedItem;
  onRevisit?: () => void;
}

function monthDayWeekday(startsAt: Date): { month: string; day: string; weekday: string } {
  const month = startsAt.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const day = startsAt.getDate().toString().padStart(2, "0");
  const weekday = startsAt.toLocaleDateString("en-US", { weekday: "short" });
  return { month, day, weekday };
}

function formatTimeVenue(item: InviteFeedItem): string {
  const t = item.event.startsAt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const place = item.event.location.name;
  return `${t} · ${place}`;
}

const CompactInviteRow: React.FC<CompactInviteRowProps> = ({
  item,
  onRevisit,
}) => {
  const { month, day } = monthDayWeekday(item.event.startsAt);

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 50,
          height: 56,
          borderRadius: 12,
          backgroundColor: "#FFFFFF",
          borderWidth: 1.5,
          borderColor: ACCENT,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 10, fontWeight: "700", letterSpacing: 2, color: ACCENT }}>
          {month}
        </Text>
        <Text
          style={{
            fontSize: 22,
            fontWeight: "700",
            color: "#000",
            marginTop: 4,
            lineHeight: 24,
          }}
        >
          {day}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{
            fontWeight: "700",
            fontSize: 14,
            color: "#000",
            marginBottom: 3,
          }}
        >
          {item.event.name}
        </Text>
        <Text
          numberOfLines={1}
          style={{ fontSize: 11, color: "#626670", marginBottom: 6 }}
        >
          {formatTimeVenue(item)}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: item.inviterColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 8, fontWeight: "600", color: "#FFFFFF" }}>
              {item.inviterInitials}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: "#626670" }}>
            from {item.inviterName}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        disabled={!onRevisit}
        onPress={onRevisit}
        style={{
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 999,
          borderWidth: 1.5,
          borderColor: "#EBEFF2",
          backgroundColor: "#FFFFFF",
        }}
        accessibilityRole="button"
        accessibilityLabel="Revisit invite"
      >
        <Text style={{ fontSize: 11, fontWeight: "600", color: "#626670" }}>
          Revisit
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default CompactInviteRow;
