import { Event } from "@/services/EventService";
import { SPORTS_ICONS, SportId } from "@/utils/icons";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";

interface EventDetailsCardProps {
  event: Event;
}

const EventDetailsCard: React.FC<EventDetailsCardProps> = ({ event }) => {
  const [creatorName, setCreatorName] = useState<string>("Loading...");

  // Fetch creator information
  useEffect(() => {
    const fetchCreator = async () => {
      try {
        const db = getFirestore();
        const userDoc = await getDoc(doc(db, "users", event.createdByUserId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setCreatorName(userData?.displayName || userData?.email || "Unknown");
        } else {
          setCreatorName("Unknown");
        }
      } catch (error) {
        console.error("Error fetching creator:", error);
        setCreatorName("Unknown");
      }
    };

    fetchCreator();
  }, [event.createdByUserId]);

  // Get the sport icon based on event type
  const getSportIcon = (eventType: string) => {
    const sportId = eventType.toLowerCase().replace(/\s+/g, "-") as SportId;
    if (SPORTS_ICONS[sportId]) {
      return SPORTS_ICONS[sportId];
    }
    return SPORTS_ICONS.basketball;
  };

  // Format date and time
  const eventDate = new Date(event.startsAt);
  const endDate = new Date(event.endsAt);
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };
  return (
    <View className="w-full rounded-xl border border-[#00B0FF] bg-white p-4">
      {/* Location */}
      <View className="mb-4 flex-row items-center gap-x-2">
        <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full border-4 border-blue-400 bg-white">
          <Image
            source={getSportIcon(event.type)}
            className="h-6 w-6"
            resizeMode="contain"
            style={{ tintColor: "#00B0FF" }}
          />
        </View>
        <Text>{event.location.name}</Text>
      </View>
      {/* Title and visibility status */}
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="max-w-48 text-2xl font-bold">{event.name}</Text>
        <View className={`rounded-full px-4 py-1 ${event.visibility === 'Public' ? 'bg-[#00B0FF]' : 'bg-gray-500'}`}>
          <Text className="text-lg font-bold text-white">{event.visibility}</Text>
        </View>
      </View>
      {/* Date and time */}
      <View className="mb-4 flex-row items-center gap-x-2">
        <View className="flex-row items-center gap-x-8">
          <View>
            <Text>{formatTime(eventDate)} - {formatTime(endDate)}</Text>
            <Text className="font-bold">{formatDate(eventDate)}</Text>
          </View>

          <View className="h-10 w-10 items-center justify-center rounded-full border border-black">
            <Text className="text-sm font-bold">
              {event.participants?.length || 0}
            </Text>
          </View>
        </View>
      </View>

      {/* Description */}
      {event.description && (
        <View className="my-4">
          <Text className="mb-4 border-b border-black pb-2 text-xl font-semibold">
            Notes
          </Text>
          <Text className="text-lg">
            {event.description}
          </Text>
        </View>
      )}

      {/* contact */}
      <View className="my-4">
        <Text className="mb-4 border-b border-black pb-2 text-xl font-semibold">Contact</Text>
        <Text className="text-lg">
          {creatorName}
        </Text>
      </View>
    </View>
  );
};

export default EventDetailsCard;
