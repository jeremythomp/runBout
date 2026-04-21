import { Event } from "@/services/EventService";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface FacilityEventCardProps {
  event: Event;
  onPress: (event: Event) => void;
  /** Matches vertical timeline accent (default facility blue). */
  borderColor?: string;
}

interface CreatorInfo {
  displayName: string;
  initials: string;
}

// Avatar background colors
const AVATAR_COLORS = [
  "#00B0FF",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5A2B",
];

const FacilityEventCard: React.FC<FacilityEventCardProps> = ({
  event,
  onPress,
  borderColor = "#00B0FF",
}) => {
  const [creatorInfo, setCreatorInfo] = useState<CreatorInfo>({
    displayName: "Loading...",
    initials: "...",
  });

  // Fetch creator information
  useEffect(() => {
    let cancelled = false;
    const fetchCreator = async () => {
      try {
        const db = getFirestore();
        const userDoc = await getDoc(doc(db, "users", event.createdByUserId));
        if (cancelled) return;
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const displayName =
            userData?.displayName ||
            userData?.facilityName ||
            userData?.email ||
            "Unknown";
          
          // Generate initials
          const nameParts = displayName.trim().split(" ");
          let initials: string;
          if (nameParts.length >= 2) {
            initials = (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
          } else {
            initials = (nameParts[0][0] + (nameParts[0][1] || "")).toUpperCase();
          }

          setCreatorInfo({ displayName, initials });
        }
      } catch (error) {
        console.error("Error fetching creator:", error);
        if (!cancelled) setCreatorInfo({ displayName: "Unknown", initials: "??" });
      }
    };

    fetchCreator();
    return () => { cancelled = true; };
  }, [event.createdByUserId]);

  // Generate consistent avatar color based on creator ID
  const avatarColor = useMemo(() => {
    const hash = event.createdByUserId.split("").reduce((a, b) => {
      a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
      return a;
    }, 0);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }, [event.createdByUserId]);

  // Format time
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Format date
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const timeRange = `${formatTime(event.startsAt)} - ${formatTime(event.endsAt)}`;
  const dateStr = formatDate(event.startsAt);

  return (
    <TouchableOpacity
      onPress={() => onPress(event)}
      activeOpacity={0.8}
      className="w-full"
    >
      <View
        className="h-[92px] w-full flex-row rounded-[10px] border bg-white px-4 py-3"
        style={{ borderColor }}
      >
        {/* Left Section - Avatar */}
        <View className="mr-3">
          <View
            className="h-[25px] w-[25px] items-center justify-center rounded-full"
            style={{ backgroundColor: avatarColor }}
          >
            <Text className="text-[12px] font-medium text-white">
              {creatorInfo.initials}
            </Text>
          </View>
          <Text
            className="mt-1 max-w-[80px] text-[10px] text-black"
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {creatorInfo.displayName}
          </Text>
        </View>

        {/* Center Section - Event Info */}
        <View className="flex-1 justify-between">
          <Text
            className="text-[14px] font-bold leading-tight text-black"
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {event.name}
          </Text>

          <View>
            {/* Time with clock icon */}
            <View className="flex-row items-center">
              <Image
                source={require("@/assets/images/icons/sports/Runbout_Icons__Time.png")}
                className="mr-1 h-3 w-3"
                resizeMode="contain"
                tintColor="#000000"
              />
              <Text className="text-[10px] text-black">{timeRange}</Text>
            </View>

            {/* Date */}
            <Text className="text-[10px] font-bold text-black">{dateStr}</Text>
          </View>
        </View>

        {/* Right Section - Details Button */}
        <View className="items-end justify-end">
          <View className="rounded-[10px] bg-black px-3 py-1">
            <Text className="text-[10px] font-bold text-white">Details</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default FacilityEventCard;


