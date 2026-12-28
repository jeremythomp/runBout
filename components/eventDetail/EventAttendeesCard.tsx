import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export interface AttendeeAvatar {
  id: string;
  initials: string;
  color: string;
}

interface EventAttendeesCardProps {
  total: number;
  capacity: number;
  attendees: AttendeeAvatar[];
  isPast: boolean;
  /** When set with total > 0, "See all" opens the full attendee list. */
  onSeeAllPress?: () => void;
  /** When set with onInvitePress, show the "Invite friends" control for upcoming events. */
  showInviteCta?: boolean;
  onInvitePress?: () => void;
}

const AVATAR_SIZE = 40;

const InitialsCircle: React.FC<{
  initials: string;
  color: string;
  offset: number;
}> = ({ initials, color, offset }) => (
  <View
    style={{
      marginLeft: offset === 0 ? 0 : -10,
      width: AVATAR_SIZE,
      height: AVATAR_SIZE,
      borderRadius: AVATAR_SIZE / 2,
      backgroundColor: color,
      borderWidth: 2,
      borderColor: "#FFFFFF",
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.08,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    }}
  >
    <Text
      style={{
        color: "#FFFFFF",
        fontSize: AVATAR_SIZE * 0.38,
        fontWeight: "600",
        letterSpacing: 0.3,
      }}
    >
      {initials}
    </Text>
  </View>
);

const EventAttendeesCard: React.FC<EventAttendeesCardProps> = ({
  total,
  capacity,
  attendees,
  isPast,
  onSeeAllPress,
  showInviteCta,
  onInvitePress,
}) => {
  const canInvite = Boolean(
    !isPast && showInviteCta && onInvitePress
  );
  const visible = attendees.slice(0, 6);
  const extra = Math.max(0, total - visible.length);
  const hasGreatTurnout = capacity > 0 && total >= capacity / 2;
  const attendeeLabel = `${total} attendee${total === 1 ? "" : "s"}`;

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 18,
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
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 14,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: "700", color: "#000000" }}>
          {isPast ? "Who showed up" : "Who's going"}
        </Text>
        {total > 0 ? (
          onSeeAllPress ? (
            <TouchableOpacity
              onPress={onSeeAllPress}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: "#00B0FF" }}>
                See all {total}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: "600", color: "#00B0FF" }}>
              See all {total}
            </Text>
          )
        ) : (
          <View style={{ minWidth: 1 }} />
        )}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {visible.map((a, idx) => (
          <InitialsCircle
            key={a.id}
            initials={a.initials}
            color={a.color}
            offset={idx}
          />
        ))}
        {extra > 0 && (
          <View
            style={{
              marginLeft: -10,
              width: AVATAR_SIZE,
              height: AVATAR_SIZE,
              borderRadius: AVATAR_SIZE / 2,
              borderWidth: 2,
              borderColor: "#FFFFFF",
              backgroundColor: "#EBEFF2",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#626670" }}>
              +{extra}
            </Text>
          </View>
        )}
        {canInvite && (
          <TouchableOpacity
            onPress={onInvitePress}
            activeOpacity={0.85}
            style={{
              marginLeft: 14,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: "rgba(0,176,255,0.10)",
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: "#00B0FF",
              }}
            >
              Invite friends
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {isPast && (
        <View
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 12,
            backgroundColor: "rgba(255,193,7,0.10)",
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: "rgba(255,193,7,0.25)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 14 }}>🏆</Text>
          </View>
          <Text style={{ fontSize: 12, color: "#000000", lineHeight: 17, flex: 1 }}>
            {hasGreatTurnout ? (
              <>
                <Text style={{ fontWeight: "700" }}>Great turnout. </Text>
                {total} out of {capacity} attended.
              </>
            ) : (
              attendeeLabel
            )}
          </Text>
        </View>
      )}
    </View>
  );
};

export default EventAttendeesCard;
