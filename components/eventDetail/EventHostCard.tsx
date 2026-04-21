import {
  useIsFollowPending,
  useIsFollowing,
  useToggleFollow,
} from "@/stores/followStore";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface EventHostCardProps {
  hostId: string;
  hostName: string;
  hostInitials: string;
  hostRole?: string;
  hostEvents?: number;
  hostRating?: number;
  /** When true, hide the Follow CTA (e.g. viewing your own event). */
  isSelf?: boolean;
  /** When true, hide Follow (e.g. platform admin view-only). */
  hideFollowCta?: boolean;
}

const EventHostCard: React.FC<EventHostCardProps> = ({
  hostId,
  hostName,
  hostInitials,
  hostRole,
  hostEvents,
  hostRating,
  isSelf = false,
  hideFollowCta = false,
}) => {
  const isFollowing = useIsFollowing(hostId);
  const isPending = useIsFollowPending(hostId);
  const toggleFollow = useToggleFollow();

  const handleFollowPress = useCallback(async () => {
    if (!hostId || isSelf || hideFollowCta || isPending) return;
    try {
      await toggleFollow(hostId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update follow status";
      Alert.alert("Follow", msg);
    }
  }, [hostId, isSelf, hideFollowCta, isPending, toggleFollow]);

  const subtitleParts: string[] = [];
  if (typeof hostEvents === "number" && hostEvents > 0) {
    subtitleParts.push(`${hostEvents} event${hostEvents === 1 ? "" : "s"}`);
  }
  if (typeof hostRating === "number" && hostRating > 0) {
    subtitleParts.push(`${hostRating.toFixed(1)}★ rating`);
  }
  const subtitle =
    subtitleParts.length > 0 ? subtitleParts.join(" · ") : hostRole || "Event Organizer";

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        marginBottom: 18,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: "#00B0FF",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "600" }}>
          {hostInitials}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: "#626670",
            letterSpacing: 0.5,
            textTransform: "uppercase",
          }}
        >
          Organized by
        </Text>
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: "#000000",
            marginTop: 2,
          }}
          numberOfLines={1}
        >
          {hostName}
        </Text>
        <Text
          style={{ fontSize: 11, color: "#626670", marginTop: 2 }}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      </View>

      {!isSelf && !hideFollowCta && (
        <TouchableOpacity
          onPress={handleFollowPress}
          disabled={isPending}
          activeOpacity={0.85}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 999,
            borderWidth: 1.5,
            borderColor: isFollowing ? "#00B0FF" : "#000000",
            backgroundColor: isFollowing ? "#00B0FF" : "#FFFFFF",
            minWidth: 86,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isPending ? (
            <ActivityIndicator size="small" color={isFollowing ? "#FFFFFF" : "#000000"} />
          ) : (
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: isFollowing ? "#FFFFFF" : "#000000",
              }}
            >
              {isFollowing ? "Following" : "Follow"}
            </Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

export default EventHostCard;
