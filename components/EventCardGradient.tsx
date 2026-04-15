import { Event } from "@/services/EventService";
import { SPORTS_ICONS, SportId } from "@/utils/icons";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface EventCardGradientProps {
  event: Event;
  onPress?: () => void;
}

interface ParticipantUser {
  id: string;
  displayName?: string;
  email?: string;
}

const EventCardGradient: React.FC<EventCardGradientProps> = ({
  event,
  onPress,
}) => {
  const [participants, setParticipants] = useState<ParticipantUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch participant user data
  useEffect(() => {
    let cancelled = false;
    const fetchParticipants = async () => {
      if (!event.participants || event.participants.length === 0) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const db = getFirestore();
        const participantPromises = event.participants
          .slice(0, 5)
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
      "#B718EC",
      "#3ADE53",
      "#8B5CF6",
      "#F59E0B",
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
  const day = eventDate.getDate().toString();

  // Format time
  const time = eventDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // Get the sport icon based on event type
  const getSportIcon = (eventType: string) => {
    const sportId = eventType.toLowerCase().replace(/\s+/g, "-") as SportId;
    if (SPORTS_ICONS[sportId]) {
      return SPORTS_ICONS[sportId];
    }
    return SPORTS_ICONS.basketball;
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <View className="h-[180px] w-full overflow-hidden rounded-[10px]">
        {/* Gradient Background Image */}
        <Image
          source={require("@/assets/images/gradient.png")}
          className="absolute h-full w-full"
          resizeMode="cover"
        />
        <View className="relative h-full w-full p-4">
            {/* Sport Icon */}
            <Image
              source={getSportIcon(event.type)}
              className="absolute left-5 top-3.5 h-5 w-5"
              resizeMode="contain"
              style={{ tintColor: "#00B0FF" }}
            />

            {/* Date Badge */}
            <View className="absolute right-6 top-3.5">
              <Text className="mb-0.5 text-[10px] font-bold tracking-wider text-white">
                {month}
              </Text>
              <Text className="text-center text-xl font-bold leading-tight text-white">
                {day}
              </Text>
            </View>

            {/* Event Title */}
            <View className="absolute left-5 top-[67px]">
              <Text className="text-xl font-bold leading-tight text-white">
                {event.name}
              </Text>
            </View>

            {/* Time and Location Row */}
            <View className="absolute bottom-4 left-5 right-20">
              <View className="mb-1 flex-row items-center gap-2">
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
                  resizeMode="contain"
                  className="h-3 w-3"
                  style={{ tintColor: "#FFFFFF" }}
                />
                <Text className="text-[10px] text-white">{time}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__MapView.png")}
                  resizeMode="contain"
                  className="h-3 w-3"
                  style={{ tintColor: "#00B0FF" }}
                />
                <Text 
                  className="flex-1 text-[10px] text-white"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {event.location.name}
                </Text>
              </View>
            </View>

            {/* Participants */}
            {!loading && participants.length > 0 && (
              <View className="absolute right-5 bottom-4">
                <View className="flex-row items-center">
                  {participants.slice(0, 3).map((participant, index) => (
                    <View
                      key={participant.id}
                      className="-mr-2 h-[25px] w-[25px] items-center justify-center rounded-full border-2 border-white"
                      style={{ 
                        backgroundColor: getAvatarColor(participant.id),
                        zIndex: participants.length - index,
                      }}
                    >
                      <Text className="text-[10px] font-medium text-white">
                        {getUserInitials(participant)}
                      </Text>
                    </View>
                  ))}
                  {event.participants && event.participants.length > 3 && (
                    <View className="-mr-2 h-[25px] w-[25px] items-center justify-center rounded-full bg-white">
                      <Text className="text-[10px] font-medium text-black">
                        +{event.participants.length - 3}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </View>
      </View>
    </TouchableOpacity>
  );
};

export default EventCardGradient;

