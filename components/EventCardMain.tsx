import { Event } from "@/services/EventService";
import { useToggleEventLike, useIsEventLiked } from "@/stores/eventStore";
import { SPORTS_ICONS, SportId } from "@/utils/icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface EventCardMainProps {
  event: Event;
  size?: "large" | "small" | "long";
  index?: number;
  borderColor?: string;
  iconColor?: string;
  onPress?: (event: Event) => void;
  showSpacesLeft?: boolean;
  isCreatedByUser?: boolean;
}

interface ParticipantUser {
  id: string;
  displayName?: string;
  email?: string;
}

const EventCardMain: React.FC<EventCardMainProps> = ({
  event,
  size = "large",
  index = 0,
  borderColor,
  iconColor,
  onPress,
  showSpacesLeft = false,
  isCreatedByUser = false,
}) => {
  const [participants, setParticipants] = useState<ParticipantUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  
  // Use global store for like state (fallback to event.likedBy if not in store)
  const toggleEventLike = useToggleEventLike();
  const storeIsLiked = useIsEventLiked(event.id);
  const currentUserId = getAuth().currentUser?.uid;
  const hasCurrentUserAttended = Boolean(
    currentUserId && event.participants?.includes(currentUserId)
  );
  
  // Check store first, fallback to event prop's likedBy for events not yet in store
  const isLiked = useMemo(() => {
    // Store value is authoritative - if event is in store, use store value
    // But we need to check if store returned false because event isn't in store
    // or because it's actually not liked
    
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) return false;
    
    // If event is in store, use store value (storeIsLiked will be true/false)
    // If event is NOT in store, check the event prop's likedBy
    // We can determine this by checking if event exists in store arrays
    // For now, if storeIsLiked is explicitly false and event has likedBy,
    // we'll check the event prop as a fallback
    const eventIsLikedFromProp = event.likedBy?.includes(user.uid) || false;
    
    // Store value takes precedence, but if store doesn't have the event,
    // we'll use the prop value. After toggling, the store will have the updated value.
    // For now, we'll trust the store if it has the event, otherwise use prop.
    return storeIsLiked !== undefined ? storeIsLiked : eventIsLikedFromProp;
  }, [storeIsLiked, event.likedBy]);

  // Fetch participant user data - only for large size cards that show avatars
  useEffect(() => {
    let cancelled = false;

    // Only fetch participants for large size cards
    if (size !== "large") {
      setLoading(false);
      return;
    }

    const fetchParticipants = async () => {
      if (!event.participants || event.participants.length === 0) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const db = getFirestore();
        const participantPromises = event.participants
          .slice(0, 4)
          .map(async (userId) => {
            try {
              const userDoc = await getDoc(doc(db, "users", userId));
              if (userDoc.exists()) {
                const userData = userDoc.data();
                return {
                  id: userId,
                  displayName: userData?.displayName,
                  email: userData?.email,
                };
              }
              return { id: userId, email: "Unknown" };
            } catch (error) {
              console.error(`Error fetching user ${userId}:`, error);
              return { id: userId, email: "Unknown" };
            }
          });

        const participantUsers = await Promise.all(participantPromises);
        if (!cancelled) setParticipants(participantUsers);
      } catch (error) {
        console.error("Error fetching participants:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchParticipants();
    return () => { cancelled = true; };
  }, [event.participants, size]);

  // Get user initials for avatar
  const getUserInitials = (user: ParticipantUser): string => {
    if (user.displayName) {
      const nameParts = user.displayName.trim().split(" ");
      if (nameParts.length >= 2) {
        return (
          nameParts[0][0] + nameParts[nameParts.length - 1][0]
        ).toUpperCase();
      } else {
        return (nameParts[0][0] + (nameParts[0][1] || "")).toUpperCase();
      }
    } else if (user.email) {
      const emailParts = user.email.split("@")[0].split(".");
      if (emailParts.length >= 2) {
        return (emailParts[0][0] + emailParts[1][0]).toUpperCase();
      } else {
        return (emailParts[0][0] + (emailParts[0][1] || "U")).toUpperCase();
      }
    }
    return "U";
  };

  // Generate random color for avatar background
  const getAvatarColor = (userId: string): string => {
    const colors = [
      "#00B0FF",
      "#8B5CF6",
      "#10B981",
      "#F59E0B",
      "#EF4444",
      "#8B5A2B",
    ];
    const hash = userId.split("").reduce((a, b) => {
      a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
      return a;
    }, 0);
    return colors[Math.abs(hash) % colors.length];
  };

  // Memoize date/time formatting
  const { month, day, time } = useMemo(() => {
    const eventDate = new Date(event.startsAt);
    return {
      month: eventDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      day: eventDate.getDate().toString().padStart(2, "0"),
      time: eventDate.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  }, [event.startsAt]);

  // Memoize sport icon
  const sportIcon = useMemo(() => {
    const sportId = event.type.toLowerCase().replace(/\s+/g, "-") as SportId;
    return SPORTS_ICONS[sportId] || SPORTS_ICONS.basketball;
  }, [event.type]);

  // Check if event is past (used by "long" size)
  const isPastEvent = useMemo(() => {
    const now = new Date();
    const eventDate = new Date(event.startsAt);
    return eventDate < now;
  }, [event.startsAt]);

  const handleLikePress = useCallback(async () => {
    if (isTogglingLike || !hasCurrentUserAttended) return;
    setIsTogglingLike(true);
    try {
      await toggleEventLike(event.id);
    } catch (error) {
      console.error("Error toggling like:", error);
    } finally {
      setIsTogglingLike(false);
    }
  }, [event.id, hasCurrentUserAttended, isTogglingLike, toggleEventLike]);

  if (size === "small") {
    const backgroundColor = index % 2 === 0 ? "#51F582" : "#53E8F9";
    return (
      <TouchableOpacity onPress={() => onPress?.(event)} activeOpacity={0.8} style={{ width: '100%' }}>
        <View
          className="rounded-[10px] p-2.5"
          style={{ 
            backgroundColor,
            height: 86,
          }}
        >
          {/* Top row: Sport icon (left) and Date (right) */}
          <View className="flex-row items-center justify-between mb-1">
            <Image
              source={sportIcon}
              className="h-5 w-5"
              resizeMode="contain"
              style={{ tintColor: "#000000" }}
            />
            <View className="flex items-center">
              <Text className="text-[8px] font-bold leading-tight tracking-widest text-black">{month}</Text>
              <Text className="text-[15px] font-bold leading-tight text-black">{day}</Text>
            </View>
          </View>

          {/* Bottom section: Title (left) and Participant count (right, bottom-aligned) */}
          <View className="flex-1 flex-row items-end justify-between">
            <Text
              className="flex-1 text-sm font-bold leading-tight text-black mr-2"
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {event.name}
            </Text>
            <View className="items-center justify-center">
              {loading ? (
                <Text className="text-[10px] text-black">...</Text>
              ) : !event.participants || participants.length === 0 ? (
                <View className="h-[30px] w-[30px] items-center justify-center rounded-full border border-black bg-transparent">
                  <Text className="text-[10px] font-bold text-black">0</Text>
                </View>
              ) : (
                <View className="h-[30px] w-[30px] items-center justify-center rounded-full border border-black bg-transparent">
                  <Text className="text-[10px] font-bold text-black">
                    +{event.participants.length}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  if (size === "long") {
    const defaultBorderColor = "#00B0FF";
    const defaultIconColor = "#00B0FF";

    return (
      <View className="flex-row">
        <TouchableOpacity onPress={() => onPress?.(event)} activeOpacity={0.8} className="min-w-0 flex-1">
          <View
            className="h-[108] w-full rounded-xl border-2 bg-white px-3 py-3"
            style={{
              borderColor: borderColor || defaultBorderColor,
              overflow: "hidden",
            }}
          >
            {isCreatedByUser && (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  backgroundColor: borderColor || defaultBorderColor,
                  borderBottomRightRadius: 8,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                }}
              >
                <Text style={{ color: "white", fontSize: 9, fontWeight: "700", letterSpacing: 0.3 }}>
                  ORGANIZER
                </Text>
              </View>
            )}
            {/* Top Section - Sport Icon and Date */}
            <View className="flex-row items-center justify-between">
              <Image
                source={sportIcon}
                className="h-8 w-8"
                resizeMode="contain"
                style={{ tintColor: iconColor || defaultIconColor }}
              />
              <View className="flex shrink-0 items-center">
                <Text className="-mb-1 text-xs font-bold text-black">{month}</Text>
                <Text className="text-2xl font-bold text-black">{day}</Text>
              </View>
            </View>
            {/* Second row: title | time+location | badge — flex children must shrink (minWidth:0) */}
            <View className="mt-0.5 min-h-0 w-full flex-1 flex-row items-center">
              <View className="min-w-0 flex-1 pr-1">
                <Text
                  className="text-lg font-bold text-black"
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {event.name}
                </Text>
              </View>

              <View className="min-w-0 flex-1 px-1">
                <View className="flex-row items-center gap-x-1">
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
                    resizeMode="contain"
                    className="h-4 w-4 shrink-0"
                    style={{ tintColor: iconColor || defaultIconColor }}
                  />
                  <Text className="shrink text-sm text-black" numberOfLines={1}>
                    {time}
                  </Text>
                </View>
                <View className="mt-0.5 flex-row items-center gap-x-1">
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__MapView.png")}
                    resizeMode="contain"
                    className="h-4 w-4 shrink-0"
                    style={{ tintColor: iconColor || defaultIconColor }}
                  />
                  <Text
                    className="min-w-0 flex-1 text-sm text-black"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {event.location.name}
                  </Text>
                </View>
              </View>

              {/* Participants or Spaces Left — fixed footprint so it never gets squeezed out */}
              <View className="shrink-0 pl-1">
                {showSpacesLeft && event.maxParticipants !== undefined && event.maxParticipants !== null ? (
                  <View className="flex-row items-center gap-x-0.5">
                    <View className="shrink-0">
                      <Text className="text-[9px] font-semibold leading-tight text-black">Spaces</Text>
                      <Text className="text-[9px] font-semibold leading-tight text-black">Left</Text>
                    </View>
                    <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-white">
                      <Text className="text-sm font-bold text-black" numberOfLines={1}>
                        {Math.max(0, event.maxParticipants - (event.participants?.length || 0))}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <>
                    {loading ? (
                      <Text className="text-xs text-gray-500">...</Text>
                    ) : !event.participants || participants.length === 0 ? (
                      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-white">
                        <Text className="text-sm font-bold text-black">0</Text>
                      </View>
                    ) : (
                      <View className="h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-white">
                        <Text className="text-sm font-bold text-black" numberOfLines={1}>
                          +{event.participants.length}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Like and Poll Icons - Only show for past events */}
        {isPastEvent && (
          <View className="ml-3 justify-center" style={{ gap: 12 }}>
            {/* Like Icon (Toggle) — hidden for the event's own creator */}
            {!isCreatedByUser && hasCurrentUserAttended && (
              <TouchableOpacity
                onPress={handleLikePress}
                activeOpacity={0.7}
                accessibilityLabel={isLiked ? "Unlike event" : "Like event"}
                className="items-center justify-center"
              >
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__Like.png")}
                  resizeMode="contain"
                  style={{
                    width: 22,
                    height: 22,
                    tintColor: isLiked ? (iconColor || defaultIconColor) : "#626670",
                  }}
                />
              </TouchableOpacity>
            )}

          </View>
        )}
      </View>
    );
  }

  // Large size (default)
  return (
    <TouchableOpacity onPress={() => onPress?.(event)} activeOpacity={0.8}>
      <View className="mr-4 h-[180] w-[332] rounded-xl border-2 border-[#00B0FF] bg-white p-4">
      <View className="flex-row items-center justify-between">
        <Image
          source={sportIcon}
          className="h-8 w-8"
          resizeMode="contain"
          style={{ tintColor: "#00B0FF" }}
        />
        <View className="flex items-center">
          <Text className="-mb-2 text-sm font-bold">{month}</Text>
          <Text className="text-2xl font-bold">{day}</Text>
        </View>
      </View>
      <Text
        className="max-w-32 text-xl font-bold"
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {event.name}
      </Text>
      <View className="mt-2">
        <View className="mb-1 flex-row items-center gap-2">
          <Image
            source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
            resizeMode="contain"
            className="h-4 w-4"
            style={{ tintColor: "#00B0FF" }}
          />
          <Text>{time}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Image
              source={require("@/assets/images/icons/sports/Runbout_Icons__MapView.png")}
              resizeMode="contain"
              className="h-4 w-4"
              style={{ tintColor: "#00B0FF" }}
            />
            <Text numberOfLines={1} ellipsizeMode="tail" className="max-w-32">
              {event.location.name}
            </Text>
          </View>
          <View>
            {loading ? (
              <Text className="text-sm text-gray-500">Loading...</Text>
            ) : participants.length === 0 ? (
              <Text className="text-sm text-gray-500">No participants</Text>
            ) : (
              <View className="flex-row items-center">
                {participants.slice(0, 3).map((participant, index) => (
                  <View
                    key={participant.id}
                    className="mr-1 h-8 w-8 items-center justify-center rounded-full"
                    style={{ backgroundColor: getAvatarColor(participant.id) }}
                  >
                    <Text className="text-sm font-bold text-white">
                      {getUserInitials(participant)}
                    </Text>
                  </View>
                ))}
                {event.participants && event.participants.length > 3 && (
                  <View className="h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300 bg-white">
                    <Text className="text-sm font-bold text-gray-700">
                      +{event.participants.length - 3}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
      </View>
    </TouchableOpacity>
  );
};

// Memoize the component to prevent unnecessary re-renders
// Returns true if props are equal (no re-render needed), false if different (re-render needed)
export default React.memo(EventCardMain, (prevProps, nextProps) => {
  // Check if props are equal - return true if equal (skip re-render)
  const prevEvent = prevProps.event;
  const nextEvent = nextProps.event;
  
  return (
    prevEvent.id === nextEvent.id &&
    prevEvent.name === nextEvent.name &&
    prevEvent.startsAt === nextEvent.startsAt &&
    prevEvent.participants?.join("|") === nextEvent.participants?.join("|") &&
    prevEvent.likedBy?.length === nextEvent.likedBy?.length &&
    prevProps.size === nextProps.size &&
    prevProps.index === nextProps.index &&
    prevProps.borderColor === nextProps.borderColor &&
    prevProps.iconColor === nextProps.iconColor &&
    prevProps.showSpacesLeft === nextProps.showSpacesLeft &&
    prevProps.onPress === nextProps.onPress
  );
});
