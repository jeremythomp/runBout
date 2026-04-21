import { Event } from "@/services/EventService";
import {
  useIsJoiningOrLeavingEvent,
  useJoinEvent,
  useLeaveEvent,
} from "@/stores/eventStore";
import { useCurrentUser } from "@/stores/userStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from "react-native";

interface EventDetailsCardProps {
  event: Event;
  /** When true, show capacity and Join / Leave for eligible public events (non-facility viewers). */
  showJoinLeaveActions?: boolean;
  /** Called after a successful join or leave so parents can refresh local lists (e.g. home “Events to join”). */
  onJoinedOrLeft?: () => void;
}

interface UserData {
  displayName?: string;
  email?: string;
  role?: string;
  isFacility?: boolean;
}

const EventDetailsCard: React.FC<EventDetailsCardProps> = ({
  event,
  showJoinLeaveActions = false,
  onJoinedOrLeft,
}) => {
  const currentUser = useCurrentUser();
  const isFacilityViewer = currentUser?.isFacility || false;
  const [creatorData, setCreatorData] = useState<UserData>({});
  const [locationData, setLocationData] = useState<any>(null);

  const joinEvent = useJoinEvent();
  const leaveEvent = useLeaveEvent();
  const isJoiningOrLeaving = useIsJoiningOrLeavingEvent();

  const authUid = getAuth().currentUser?.uid;
  const isHost = Boolean(authUid && event.createdByUserId === authUid);
  const isParticipant = Boolean(authUid && event.participants?.includes(authUid));
  const isPublic =
    String(event.visibility ?? "").toLowerCase() === "public";
  const isUpcoming = useMemo(() => new Date(event.startsAt) >= new Date(), [event.startsAt]);
  const participantCount = event.participants?.length ?? 0;
  const maxParticipants = event.maxParticipants ?? 0;
  const spotsLeft =
    maxParticipants > 0 ? Math.max(0, maxParticipants - participantCount) : null;
  const isFull = maxParticipants > 0 && participantCount >= maxParticipants;

  const handleJoin = useCallback(async () => {
    try {
      await joinEvent(event.id);
      onJoinedOrLeft?.();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not join this event";
      Alert.alert("Join event", msg);
    }
  }, [event.id, joinEvent, onJoinedOrLeft]);

  const handleLeave = useCallback(async () => {
    try {
      await leaveEvent(event.id);
      onJoinedOrLeft?.();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not leave this event";
      Alert.alert("Leave event", msg);
    }
  }, [event.id, leaveEvent, onJoinedOrLeft]);

  // Fetch creator information
  useEffect(() => {
    const fetchCreator = async () => {
      try {
        const db = getFirestore();
        const userDoc = await getDoc(doc(db, "users", event.createdByUserId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const isFacility = userData?.isFacility || false;
          const displayName = isFacility
            ? userData?.facilityName || "Unknown Facility"
            : userData?.firstName || userData?.displayName?.split(" ")[0] || "Unknown";
          setCreatorData({
            displayName,
            email: userData?.email,
            role: userData?.role || "Event Organizer",
            isFacility,
          });
        }
      } catch (error) {
        console.error("Error fetching creator:", error);
      }
    };

    const fetchLocation = async () => {
      if (event.facilityId) {
        try {
          const db = getFirestore();
          const facilityDoc = await getDoc(
            doc(db, "users", event.facilityId)
          );
          if (facilityDoc.exists()) {
            setLocationData(facilityDoc.data());
          }
        } catch (error) {
          console.error("Error fetching facility:", error);
        }
      }
    };

    fetchCreator();
    fetchLocation();
  }, [event.createdByUserId, event.facilityId]);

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

  // Get initials for avatar
  const getInitials = (name: string) => {
    const words = name?.split(" ") || [];
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return name?.substring(0, 2).toUpperCase() || "??";
  };

  // Get amenities from location data, normalizing in case Firestore stored objects instead of strings
  const amenities: string[] = (locationData?.amenities || []).map((a: any) =>
    typeof a === 'string' ? a : a?.name ?? ''
  );

  // Check if the current user is the facility hosting this event
  const isHostingFacility = isFacilityViewer && currentUser?.id === event.facilityId;

  const joinLeavePanel =
    showJoinLeaveActions && !isFacilityViewer && authUid ? (
      <View className="mb-4 border-b border-[#E5E5E5] pb-4">
        <Text className="mb-2 text-[11px] font-semibold uppercase">Spots</Text>
        <Text className="mb-3 text-[10px] font-normal text-gray-700">
          {maxParticipants > 0
            ? `${participantCount} / ${maxParticipants} filled`
            : `${participantCount} participant${participantCount === 1 ? "" : "s"}`}
          {spotsLeft !== null && spotsLeft > 0
            ? ` · ${spotsLeft} spot${spotsLeft === 1 ? "" : "s"} left`
            : ""}
        </Text>

        {isPublic && isHost && (
          <View className="rounded-xl bg-gray-100 px-3 py-2">
            <Text className="text-center text-[10px] font-semibold text-gray-600">
              Your event
            </Text>
          </View>
        )}

        {isPublic && !isHost && isUpcoming && !isParticipant && !isFull && (
          <TouchableOpacity
            onPress={handleJoin}
            disabled={isJoiningOrLeaving}
            className="items-center justify-center rounded-xl bg-[#00B0FF] px-4 py-3"
            activeOpacity={0.85}
          >
            {isJoiningOrLeaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-[12px] font-bold text-white">Join event</Text>
            )}
          </TouchableOpacity>
        )}

        {isPublic && !isHost && isUpcoming && isParticipant && (
          <TouchableOpacity
            onPress={handleLeave}
            disabled={isJoiningOrLeaving}
            className="items-center justify-center rounded-xl border-2 border-[#EF4444] bg-white px-4 py-3"
            activeOpacity={0.85}
          >
            {isJoiningOrLeaving ? (
              <ActivityIndicator color="#EF4444" />
            ) : (
              <Text className="text-[12px] font-bold text-[#EF4444]">Leave event</Text>
            )}
          </TouchableOpacity>
        )}

        {isPublic && !isHost && isUpcoming && !isParticipant && isFull && (
          <View className="rounded-xl bg-gray-200 px-4 py-3">
            <Text className="text-center text-[11px] font-semibold text-gray-600">
              Event full
            </Text>
          </View>
        )}

        {isPublic && !isHost && !isUpcoming && (
          <View className="rounded-xl bg-gray-100 px-3 py-2">
            <Text className="text-center text-[10px] text-gray-500">
              This event is in the past
            </Text>
          </View>
        )}

        {!isPublic && !isHost && (
          <View className="rounded-xl bg-gray-100 px-3 py-2">
            <Text className="text-center text-[10px] text-gray-600">
              Private — join by invitation only
            </Text>
          </View>
        )}
      </View>
    ) : null;

  return (
    <View className="w-full rounded-xl bg-white p-6">
      {/* Header with Avatar and Location/Organizer */}
      <View className="mb-4 flex-row items-center">
        <View className="mr-3 h-[25px] w-[25px] items-center justify-center rounded-full border border-[#FFC107] bg-black">
          <Text className="text-xs font-medium text-white">
            {isFacilityViewer 
              ? getInitials(creatorData.displayName || "User")
              : getInitials(event.location.name)}
          </Text>
        </View>
        <Text className="text-[10px] font-normal">
          {isFacilityViewer ? creatorData.displayName || "Event Organizer" : event.location.name}
        </Text>
      </View>

      {/* Event Title */}
      <View className="mb-3">
        <Text className="text-[14px] font-bold leading-tight">
          {event.name}
        </Text>
      </View>

      {/* Time and Date */}
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-[10px] font-normal">
            {formatTime(eventDate)} - {formatTime(endDate)}
          </Text>
          <Text className="text-[10px] font-bold">{formatDate(eventDate)}</Text>
        </View>

        {/* Participant Count Badge */}
        <View className="h-[25px] w-[25px] items-center justify-center rounded-full border border-black">
          <Text className="text-[10px] font-normal">
            {event.participants?.length || 0}
          </Text>
        </View>
      </View>

      {/* Status Badge */}
      <View className="mb-4 self-start">
        <View className="rounded-[10px] bg-[#00B0FF] px-3 py-[2px]">
          <Text className="text-center text-[10px] font-bold text-white">
            {isFacilityViewer && isHostingFacility ? "Approved" : "Details"}
          </Text>
        </View>
      </View>

      {/* Join / Leave — placed high so it is visible without scrolling inside the modal */}
      {joinLeavePanel}

      {/* Facility View - Show Requests and Contact */}
      {isFacilityViewer ? (
        <>
          {/* Requests Section */}
          <View className="mb-3">
            <Text className="mb-2 text-[11px] font-semibold uppercase">
              Requests
            </Text>
            <View className="mb-3 h-[1px] bg-[#969696]" />
            {event.description ? (
              <Text className="text-[10px] font-normal">{event.description}</Text>
            ) : (
              <Text className="text-[10px] font-normal text-gray-400">No special requests</Text>
            )}
          </View>

          {/* Contact Section - Show Event Organizer */}
          <View className="mb-3">
            <Text className="mb-2 text-[11px] font-semibold uppercase">
              Contact
            </Text>
            <View className="mb-3 h-[1px] bg-[#969696]" />
            <View>
              <Text className="text-[10px] font-bold">
                {creatorData.displayName || "Loading..."}
              </Text>
              <Text className="text-[10px] font-normal text-[#00B0FF]">
                {creatorData.role || "Event Organizer"}
              </Text>
            </View>
          </View>

          {/* Facility Amenities Requested */}
          {amenities.length > 0 && (
            <View className="mb-3">
              <View className="flex-row flex-wrap gap-y-2">
                {amenities.map((amenity: string, index: number) => (
                  <View
                    key={index}
                    className="mb-1 mr-3 flex-row items-center gap-x-2"
                  >
                    <Ionicons name="checkmark" size={10} color="#00B0FF" />
                    <Text className="text-[10px] font-normal">{amenity}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </>
      ) : (
        /* Regular User View - Show Description and Amenities */
        <>
          {/* Event Description/Notes */}
          {event.description && (
            <View className="mb-3">
              <Text className="mb-2 text-[11px] font-semibold uppercase">
                About
              </Text>
              <View className="mb-3 h-[1px] bg-[#969696]" />
              <Text className="text-[10px] font-normal">{event.description}</Text>
            </View>
          )}

          {/* Facility Amenities */}
          {amenities.length > 0 && (
            <View className="mb-3">
              <Text className="mb-2 text-[11px] font-semibold uppercase">
                Amenities
              </Text>
              <View className="mb-3 h-[1px] bg-[#969696]" />
              <View className="flex-row flex-wrap gap-y-2">
                {amenities.map((amenity: string, index: number) => (
                  <View
                    key={index}
                    className="mb-1 mr-3 flex-row items-center gap-x-2"
                  >
                    <Ionicons name="checkmark" size={10} color="#00B0FF" />
                    <Text className="text-[10px] font-normal">{amenity}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Contact Section - Show Event Organizer */}
          <View className="mb-3">
            <Text className="mb-2 text-[11px] font-semibold uppercase">
              Organizer
            </Text>
            <View className="mb-3 h-[1px] bg-[#969696]" />
            <View>
              <Text className="text-[10px] font-bold">
                {creatorData.displayName || "Loading..."}
              </Text>
              <Text className="text-[10px] font-normal text-[#00B0FF]">
                {creatorData.role || "Event Organizer"}
              </Text>
            </View>
          </View>
        </>
      )}

      {/* Private Event Label */}
      {String(event.visibility ?? "").toLowerCase() === "private" && (
        <View className="mt-3 flex-row items-center justify-between">
          <Text className="text-[10px] font-normal">Private Event</Text>
          <View className="h-[9px] w-[9px] rounded-full bg-[#FF3D00]" />
        </View>
      )}
    </View>
  );
};

export default EventDetailsCard;
