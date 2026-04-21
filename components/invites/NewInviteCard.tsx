import type { InviteFeedItem } from "@/services/InviteService";
import { SPORTS_ICONS, type SportId } from "@/utils/icons";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const RB = {
  BLUE: "#00B0FF",
  WASH: "#EBEFF2",
  WHITE: "#FFFFFF",
  INK: "#000000",
  MUTED: "#626670",
  GREEN2: "#3ADE53",
  GREEN_DARK: "#238237",
};

function formatInviteAgo(date: Date): string {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
}

function formatDuration(start: Date, end: Date): string {
  const ms = end.getTime() - start.getTime();
  if (ms <= 0) return "";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function getSportIconSource(eventType: string) {
  const sportId = eventType.toLowerCase().replace(/\s+/g, "-") as SportId;
  if (sportId in SPORTS_ICONS) {
    return SPORTS_ICONS[sportId as SportId];
  }
  return SPORTS_ICONS.basketball;
}

interface NewInviteCardProps {
  item: InviteFeedItem;
  status: "accepted" | "declined" | null;
  onRespond: (next: "accepted" | "declined" | null) => void;
}

const NewInviteCard: React.FC<NewInviteCardProps> = ({
  item,
  status,
  onRespond,
}) => {
  const { event, createdAt, inviterName, inviterInitials, inviterColor, othersGoing, extraGoing, personalNote } = item;
  const start = event.startsAt;
  const month = start.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const day = start.getDate().toString().padStart(2, "0");
  const weekday = start.toLocaleDateString("en-US", { weekday: "short" });
  const time = start.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const duration = formatDuration(event.startsAt, event.endsAt);
  const venue = event.location.address
    ? `${event.location.name} · ${event.location.address}`
    : event.location.name;

  const isPending = status === null;
  const isAccepted = status === "accepted";
  const isDeclined = status === "declined";
  const respondable = event.startsAt.getTime() >= Date.now();

  return (
    <View
      style={{
        backgroundColor: RB.WHITE,
        borderRadius: 16,
        marginBottom: 14,
        overflow: "hidden",
        opacity: isDeclined ? 0.55 : 1,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        borderWidth: 1,
        borderColor: "rgba(0,0,0,0.03)",
      }}
    >
      <View style={{ height: 120, position: "relative" }}>
        <Image
          source={require("@/assets/images/gradient.png")}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.55)"]}
          locations={[0.2, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
          }}
        />
        <View style={{ position: "absolute", top: 12, left: 14, flexDirection: "row", gap: 6 }}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: RB.BLUE,
            }}
          >
            <Text
              style={{
                fontSize: 9,
                fontWeight: "700",
                letterSpacing: 1.2,
                color: RB.WHITE,
                textTransform: "uppercase",
              }}
            >
              {event.type}
            </Text>
          </View>
        </View>
        <View
          style={{
            position: "absolute",
            top: 12,
            right: 14,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: "rgba(0,0,0,0.35)",
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "600", color: RB.WHITE }}>
            {formatInviteAgo(createdAt)}
          </Text>
        </View>
        <Image
          source={getSportIconSource(event.type)}
          style={{
            position: "absolute",
            left: 14,
            top: 44,
            width: 22,
            height: 22,
            tintColor: RB.WHITE,
          }}
          resizeMode="contain"
        />
        <View style={{ position: "absolute", left: 14, right: 14, bottom: 12 }}>
          <Text
            numberOfLines={2}
            style={{
              fontWeight: "700",
              fontSize: 20,
              color: RB.WHITE,
              lineHeight: 22,
              textShadowColor: "rgba(0,0,0,0.35)",
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 3,
            }}
          >
            {event.name}
          </Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: inviterColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: RB.WHITE }}>
              {inviterInitials}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 13, color: RB.INK, lineHeight: 18 }}>
              <Text style={{ fontWeight: "700" }}>{inviterName}</Text>
              <Text style={{ color: RB.MUTED, fontWeight: "400" }}> invited you</Text>
            </Text>
          </View>
        </View>

        {personalNote ? (
          <View
            style={{
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 12,
              backgroundColor: RB.WASH,
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                color: RB.INK,
                lineHeight: 18,
                fontStyle: "italic",
              }}
            >
              &ldquo;{personalNote}&rdquo;
            </Text>
          </View>
        ) : null}

        <View style={{ flexDirection: "row", gap: 12, alignItems: "center", marginBottom: 14 }}>
          <View
            style={{
              width: 50,
              height: 56,
              borderRadius: 12,
              backgroundColor: RB.WHITE,
              borderWidth: 1.5,
              borderColor: RB.BLUE,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "700", letterSpacing: 2, color: RB.BLUE }}>
              {month}
            </Text>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "700",
                color: RB.INK,
                marginTop: 4,
                lineHeight: 24,
              }}
            >
              {day}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 3 }}>
              <Ionicons name="time-outline" size={12} color={RB.BLUE} />
              <Text style={{ fontSize: 12, color: RB.INK, fontWeight: "500" }} numberOfLines={2}>
                {weekday} · {time} · {duration}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Ionicons name="location-outline" size={12} color={RB.BLUE} />
              <Text style={{ fontSize: 12, color: RB.MUTED }} numberOfLines={1}>
                {venue}
              </Text>
            </View>
          </View>
        </View>

        {othersGoing.length > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <View style={{ flexDirection: "row" }}>
              {othersGoing.map((a, idx) => (
                <View
                  key={a.userId}
                  style={{
                    marginLeft: idx === 0 ? 0 : -8,
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: a.color,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 2,
                    borderColor: RB.WHITE,
                  }}
                >
                  <Text style={{ fontSize: 9, fontWeight: "600", color: RB.WHITE }}>
                    {a.initials}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 11, color: RB.MUTED, flex: 1 }} numberOfLines={2}>
              {othersGoing.map((o) => o.initials).join(", ")}
              {extraGoing > 0 ? ` +${extraGoing}` : ""} going
            </Text>
          </View>
        ) : null}

        {isPending && respondable ? (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => onRespond("declined")}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: RB.WASH,
                backgroundColor: RB.WHITE,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
              accessibilityRole="button"
              accessibilityLabel="Decline invite"
            >
              <Ionicons name="close" size={16} color={RB.INK} />
              <Text style={{ fontSize: 13, fontWeight: "600", color: RB.INK }}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onRespond("accepted")}
              style={{
                flex: 1.6,
                height: 44,
                borderRadius: 12,
                backgroundColor: RB.BLUE,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
              accessibilityRole="button"
              accessibilityLabel="Accept invite"
            >
              <Ionicons name="checkmark" size={16} color={RB.WHITE} />
              <Text style={{ fontSize: 13, fontWeight: "700", color: RB.WHITE }}>
                Accept invite
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isPending && !respondable ? (
          <View style={{ gap: 10 }}>
            <Text
              style={{
                fontSize: 12,
                color: RB.MUTED,
                textAlign: "center",
                lineHeight: 17,
              }}
            >
              This event has already started — you can&apos;t accept or decline anymore. Remove it
              from your list to clear the invite.
            </Text>
            <TouchableOpacity
              onPress={() => onRespond("declined")}
              style={{
                height: 44,
                borderRadius: 12,
                backgroundColor: RB.WASH,
                alignItems: "center",
                justifyContent: "center",
              }}
              accessibilityRole="button"
              accessibilityLabel="Remove expired invite"
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: RB.INK }}>
                Remove from list
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isAccepted ? (
          <View
            style={{
              height: 44,
              borderRadius: 12,
              backgroundColor: "rgba(58,222,83,0.15)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingLeft: 14,
              paddingRight: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: RB.GREEN2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="checkmark" size={12} color={RB.WHITE} />
              </View>
              <Text style={{ fontSize: 13, fontWeight: "600", color: RB.GREEN_DARK }}>
                You&apos;re in
              </Text>
            </View>
            <TouchableOpacity onPress={() => onRespond(null)} accessibilityRole="button">
              <Text style={{ fontSize: 12, fontWeight: "600", color: RB.MUTED }}>Undo</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isDeclined ? (
          <View
            style={{
              height: 44,
              borderRadius: 12,
              backgroundColor: "rgba(0,0,0,0.04)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingLeft: 14,
              paddingRight: 12,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "500", color: RB.MUTED }}>
              Invite declined
            </Text>
            <TouchableOpacity onPress={() => onRespond(null)} accessibilityRole="button">
              <Text style={{ fontSize: 12, fontWeight: "600", color: RB.BLUE }}>Undo</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default NewInviteCard;
