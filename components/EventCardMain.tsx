import { Event, toggleEventLike } from "@/services/EventService";
import { SPORTS_ICONS, SportId } from "@/utils/icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface EventCardMainProps {
  event: Event;
  size?: "large" | "small" | "long";
  index?: number;
  borderColor?: string;
  iconColor?: string;
  onPress?: () => void;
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
}) => {
  const [participants, setParticipants] = useState<ParticipantUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isTogglingLike, setIsTogglingLike] = useState(false);

  // Check if event is liked by current user
  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user && event.likedBy) {
      setIsLiked(event.likedBy.includes(user.uid));
    }
  }, [event.likedBy]);

  // Fetch participant user data
  useEffect(() => {
    const fetchParticipants = async () => {
      if (!event.participants || event.participants.length === 0) {
        setLoading(false);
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
        setParticipants(participantUsers);
      } catch (error) {
        console.error("Error fetching participants:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchParticipants();
  }, [event.participants]);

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

  // Format date
  const eventDate = new Date(event.startsAt);
  const month = eventDate
    .toLocaleDateString("en-US", { month: "short" })
    .toUpperCase();
  const day = eventDate.getDate().toString().padStart(2, "0");

  // Format time
  const time = eventDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // Get the sport icon based on event type
  const getSportIcon = (eventType: string) => {
    // Convert event type to sport ID format (lowercase, hyphenated)
    const sportId = eventType.toLowerCase().replace(/\s+/g, "-") as SportId;

    // Check if the sport icon exists, fallback to basketball if not found
    if (SPORTS_ICONS[sportId]) {
      return SPORTS_ICONS[sportId];
    }

    // Fallback to basketball icon if sport not found
    return SPORTS_ICONS.basketball;
  };

  if (size === "small") {
    const backgroundColor = index % 2 === 0 ? "#51F582" : "#53E8F9";
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <View
          className="rounded-[10px] p-2.5"
          style={{ 
            backgroundColor,
            width: 220,
            height: 102,
          }}
        >
          {/* Top row: Sport icon (left) and Date (right) */}
          <View className="flex-row items-center justify-between mb-1">
            <Image
              source={getSportIcon(event.type)}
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
    
    const handleLikePress = async () => {
      if (isTogglingLike) return; // Prevent double taps
      
      setIsTogglingLike(true);
      try {
        const newLikedState = await toggleEventLike(event.id);
        setIsLiked(newLikedState);
      } catch (error) {
        console.error("Error toggling like:", error);
        // Revert optimistic update on error
        setIsLiked(!isLiked);
      } finally {
        setIsTogglingLike(false);
      }
    };

    const handlePollPress = () => {
      // TODO: Implement poll functionality
      console.log("Poll pressed for event:", event.id);
    };
    
    return (
      <View className="mr-4 flex-row">
        <TouchableOpacity onPress={onPress} activeOpacity={0.8} className="flex-1">
          <View 
            className="h-[108] w-full rounded-xl border-2 bg-white p-3"
            style={{ borderColor: borderColor || defaultBorderColor }}
          >
            {/* Top Section - Sport Icon and Date */}
            <View className="flex-row items-center justify-between">
              <Image
                source={getSportIcon(event.type)}
                className="h-8 w-8"
                resizeMode="contain"
                style={{ tintColor: iconColor || defaultIconColor }}
              />
              <View className="flex items-center">
                <Text className="-mb-1 text-xs font-bold text-black">{month}</Text>
                <Text className="text-2xl font-bold text-black">{day}</Text>
              </View>
            </View>
            <View className="flex-row items-center justify-between">
              <Text 
                className="max-w-32 text-lg font-bold text-black"
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {event.name}
              </Text>
              <View>

              {/* Time */}
              <View className="flex-row items-center gap-x-1">
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
                  resizeMode="contain"
                  className="h-4 w-4"
                  style={{ tintColor: iconColor || defaultIconColor }}
                />
                <Text className="text-sm text-black">{time}</Text>
              </View>

              {/* Location */}
              <View className="flex-row items-center gap-x-1">
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__MapView.png")}
                  resizeMode="contain"
                  className="h-4 w-4"
                  style={{ tintColor: iconColor || defaultIconColor }}
                />
                <Text 
                  className="max-w-32 text-sm text-black"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {event.location.name}
                </Text>
              </View>
              </View>

              {/* Participants */}
              <View className="mt-2">
                {loading ? (
                  <Text className="text-xs text-gray-500">...</Text>
                ) : !event.participants || participants.length === 0 ? (
                  <View className="h-8 w-8 items-center justify-center rounded-full border border-black bg-white">
                    <Text className="text-sm font-bold text-black">0</Text>
                  </View>
                ) : (
                  <View className="h-8 w-8 items-center justify-center rounded-full border border-black bg-white">
                    <Text className="text-sm font-bold text-black">
                      +{event.participants.length}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Like and Poll Icons */}
        <View className="ml-3 justify-center" style={{ gap: 12 }}>
          {/* Like Icon (Toggle) */}
          <TouchableOpacity
            onPress={handleLikePress}
            activeOpacity={0.7}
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

          {/* Poll Icon (Button) */}
          <TouchableOpacity
            onPress={handlePollPress}
            activeOpacity={0.7}
            className="items-center justify-center"
          >
            <Image
              source={require("@/assets/images/icons/sports/Runbout_Icons__Poll.png")}
              resizeMode="contain"
              style={{
                width: 22,
                height: 20,
                tintColor: "#626670",
              }}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Large size (default)
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <View className="mr-4 h-[180] w-[332] rounded-xl border-2 border-[#00B0FF] bg-white p-4">
      <View className="flex-row items-center justify-between">
        <Image
          source={getSportIcon(event.type)}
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

export default EventCardMain;
