import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export type ActionBarState =
  | "upcoming-open"
  | "upcoming-joined"
  | "past"
  | "past-owner"
  | "upcoming-host"
  | "upcoming-full"
  | "upcoming-private"
  /** Invitee with pending invite; start time not yet passed */
  | "upcoming-invite-pending"
  /** Invitee still pending but start time passed — cannot accept/decline */
  | "upcoming-invite-expired";

interface EventActionBarProps {
  state: ActionBarState;
  liked: boolean;
  likeCount: number;
  /** Past-event like control: use building icons instead of hearts (facility-hosted events). */
  likeUsesFacilityIcon?: boolean;
  isTogglingLike?: boolean;
  isTogglingJoin?: boolean;
  /** Accept/decline pending invite (paired with upcoming-invite-pending) */
  isTogglingInvite?: boolean;
  onJoin?: () => void;
  onLeave?: () => void;
  onLike?: () => void;
  onAcceptInvite?: () => void;
  onDeclineInvite?: () => void;
  /** Host or public participant: open friend invite modal */
  onInviteFriends?: () => void;
  /** Host-only: open edit screen while editable window is open */
  onEdit?: () => void;
  bottomInset: number;
}

const EventActionBar: React.FC<EventActionBarProps> = ({
  state,
  liked,
  likeCount,
  likeUsesFacilityIcon = false,
  isTogglingLike,
  isTogglingJoin,
  isTogglingInvite,
  onJoin,
  onLeave,
  onLike,
  onAcceptInvite,
  onDeclineInvite,
  onInviteFriends,
  onEdit,
  bottomInset,
}) => {
  const containerStyle = {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: Math.max(bottomInset, 12) + 6,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  } as const;

  if (state === "past") {
    return (
      <View style={containerStyle}>
        <TouchableOpacity
          onPress={onLike}
          disabled={isTogglingLike}
          activeOpacity={0.85}
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: liked ? "rgba(255,61,0,0.10)" : "#000000",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
          }}
        >
          {isTogglingLike ? (
            <ActivityIndicator color={liked ? "#FF3D00" : "#FFFFFF"} />
          ) : (
            <>
              <Ionicons
                name={
                  likeUsesFacilityIcon
                    ? liked
                      ? "business"
                      : "business-outline"
                    : liked
                      ? "heart"
                      : "heart-outline"
                }
                size={20}
                color={liked ? "#FF3D00" : "#FFFFFF"}
              />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: liked ? "#FF3D00" : "#FFFFFF",
                }}
              >
                {likeUsesFacilityIcon
                  ? liked
                    ? `Saved · ${likeCount}`
                    : `Save event · ${likeCount}`
                  : liked
                    ? `Liked · ${likeCount}`
                    : `Like this event · ${likeCount}`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  if (state === "past-owner") {
    return (
      <View style={containerStyle}>
        <View
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#EBEFF2",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#626670" }}>
            This event has ended
          </Text>
        </View>
      </View>
    );
  }

  if (state === "upcoming-host") {
    return (
      <View style={containerStyle}>
        <View
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#EBEFF2",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#626670" }}>
            You&apos;re hosting this event
          </Text>
        </View>
        <View style={{ flexDirection: "column", gap: 6, alignItems: "stretch" }}>
          {onEdit && (
            <TouchableOpacity
              onPress={onEdit}
              activeOpacity={0.85}
              style={{
                height: 52,
                paddingHorizontal: 12,
                borderRadius: 14,
                backgroundColor: "#FFFFFF",
                borderWidth: 1.5,
                borderColor: "#000000",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 6,
              }}
            >
              <Ionicons name="pencil-outline" size={16} color="#000000" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#000000" }}>
                Edit
              </Text>
            </TouchableOpacity>
          )}
          {onInviteFriends && (
            <TouchableOpacity
              onPress={onInviteFriends}
              activeOpacity={0.85}
              style={{
                height: 52,
                paddingHorizontal: 12,
                borderRadius: 14,
                backgroundColor: "#000000",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 6,
              }}
            >
              <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#FFFFFF" }}>
                Invite
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  if (state === "upcoming-full") {
    return (
      <View style={containerStyle}>
        <View
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#EBEFF2",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#626670" }}>
            Event full
          </Text>
        </View>
      </View>
    );
  }

  if (state === "upcoming-invite-expired") {
    return (
      <View style={{ ...containerStyle, flexDirection: "column", gap: 10 }}>
        <View
          style={{
            width: "100%",
            minHeight: 52,
            borderRadius: 14,
            backgroundColor: "#EBEFF2",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14,
            paddingHorizontal: 12,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: "#626670",
              textAlign: "center",
            }}
          >
            This invitation is no longer active — the event has already started
          </Text>
        </View>
        <TouchableOpacity
          onPress={onDeclineInvite}
          disabled={isTogglingInvite}
          activeOpacity={0.85}
          style={{
            width: "100%",
            height: 48,
            borderRadius: 14,
            backgroundColor: "#FFFFFF",
            borderWidth: 1.5,
            borderColor: "#000000",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isTogglingInvite ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text style={{ fontSize: 15, fontWeight: "700", color: "#000000" }}>
              Remove invite
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  if (state === "upcoming-invite-pending") {
    return (
      <View style={containerStyle}>
        <TouchableOpacity
          onPress={onDeclineInvite}
          disabled={isTogglingInvite}
          activeOpacity={0.85}
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#FFFFFF",
            borderWidth: 1.5,
            borderColor: "#000000",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isTogglingInvite ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#000000" }}>
              Decline
            </Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onAcceptInvite}
          disabled={isTogglingInvite}
          activeOpacity={0.85}
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#00B0FF",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isTogglingInvite ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
              Accept
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  if (state === "upcoming-private") {
    return (
      <View style={containerStyle}>
        <View
          style={{
            flex: 1,
            height: 52,
            borderRadius: 14,
            backgroundColor: "#EBEFF2",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#626670" }}>
            Private event — join by invitation
          </Text>
        </View>
      </View>
    );
  }

  const joined = state === "upcoming-joined";
  const showInviteWithJoined = joined && onInviteFriends;

  return (
    <View style={containerStyle}>
      <TouchableOpacity
        onPress={joined ? onLeave : onJoin}
        disabled={isTogglingJoin}
        activeOpacity={0.85}
        style={{
          flex: 1,
          height: 52,
          borderRadius: 14,
          backgroundColor: joined ? "#FFFFFF" : "#00B0FF",
          borderWidth: joined ? 1.5 : 0,
          borderColor: joined ? "#000000" : "transparent",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        {isTogglingJoin ? (
          <ActivityIndicator color={joined ? "#000000" : "#FFFFFF"} />
        ) : (
          <>
            {joined && (
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: "#3ADE53",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              </View>
            )}
            <Text
              style={{
                fontSize: showInviteWithJoined ? 15 : 16,
                fontWeight: "700",
                color: joined ? "#000000" : "#FFFFFF",
              }}
              numberOfLines={1}
            >
              {joined ? "You\u2019re in \u00B7 Tap to leave" : "Join Event"}
            </Text>
          </>
        )}
      </TouchableOpacity>
      {showInviteWithJoined && (
        <TouchableOpacity
          onPress={onInviteFriends}
          activeOpacity={0.85}
          style={{
            height: 52,
            paddingHorizontal: 16,
            borderRadius: 14,
            backgroundColor: "#000000",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            gap: 6,
          }}
        >
          <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
          <Text style={{ fontSize: 14, fontWeight: "700", color: "#FFFFFF" }}>
            Invite
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default EventActionBar;
