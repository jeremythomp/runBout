import { Event } from "@/services/EventService";
import { SPORTS_ICONS, SportId } from "@/utils/icons";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface EventCardUpcomingProps {
  event: Event;
  onPress?: () => void;
}

interface ParticipantUser {
  id: string;
  displayName?: string;
  email?: string;
}

const EventCardUpcoming: React.FC<EventCardUpcomingProps> = ({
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

  // Generate colors for avatars ensuring no consecutive duplicates
  const getAvatarColors = (count: number): string[] => {
    const colors = ["#3ADE53", "#B718EC", "#00B0FF"];
    const result: string[] = [];
    
    for (let i = 0; i < count; i++) {
      if (i === 0) {
        // First avatar: randomly pick any color
        result.push(colors[Math.floor(Math.random() * colors.length)]);
      } else {
        // Subsequent avatars: pick randomly from colors that aren't the previous one
        const previousColor = result[i - 1];
        const availableColors = colors.filter(c => c !== previousColor);
        result.push(availableColors[Math.floor(Math.random() * availableColors.length)]);
      }
    }
    
    return result;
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

  const remainingParticipants = event.participants
    ? event.participants.length - 3
    : 0;

  // Generate colors for displayed participants (up to 3)
  const displayedParticipants = participants.slice(0, 3);
  const avatarColors = useMemo(
    () => getAvatarColors(displayedParticipants.length),
    [displayedParticipants.length]
  );

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <View className="h-[180px] w-full overflow-hidden rounded-[10px]">
        <Image
          source={require("@/assets/images/gradient.png")}
          className="absolute h-full w-full"
          resizeMode="cover"
        />
        <View className="h-full w-full p-4">
          <View className="flex h-full flex-col justify-between">
            {/* Top Row */}
            <View className="flex-row items-start justify-between">
              <Image
                source={getSportIcon(event.type)}
                className="h-8 w-8"
                resizeMode="contain"
                style={{ tintColor: "#00B0FF" }}
              />
              <View className="items-center">
                <Text className="text-[12px] font-bold tracking-widest text-white">
                  {month}
                </Text>
                <Text className="text-center text-xl font-bold leading-tight text-white">
                  {day}
                </Text>
              </View>
            </View>

            {/* Title */}
            <View className="mt-4 flex-1 justify-center">
              <Text
                className="text-xl font-bold leading-tight text-white"
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {event.name}
              </Text>
            </View>

            {/* Bottom Row */}
            <View className="mt-4 flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-2">
                {/* Time Pill */}
                <View className="flex-row items-center gap-1.5 rounded-full border border-[#00B0FF] bg-[#22272D] px-3 py-1">
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
                    resizeMode="contain"
                    className="h-3 w-3"
                    style={{ tintColor: "#FFFFFF" }}
                  />
                  <Text className="text-[10px] text-white">{time}</Text>
                </View>

                <Text className="text-xs text-[#00B0FF]">@</Text>

                <View className="max-w-36 flex-1 flex-row items-center gap-1.5 rounded-full border border-[#00B0FF] bg-[#22272D] px-3 py-1">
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
              {!loading && displayedParticipants.length > 0 && (
                <View className="flex-row items-center gap-2">
                  {displayedParticipants.map((participant, index) => (
                    <View
                      key={participant.id}
                      className="h-8 w-8 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: avatarColors[index],
                      }}
                    >
                      <Text className="text-xs font-medium text-white">
                        {getUserInitials(participant)}
                      </Text>
                    </View>
                  ))}
                  {remainingParticipants > 0 && (
                    <View
                      className="h-8 w-8 items-center justify-center rounded-full border-2 border-white"
                      style={{
                        backgroundColor: "transparent",
                      }}
                    >
                      <Text className="text-xs font-medium text-white">
                        +{remainingParticipants}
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

export default EventCardUpcoming;
