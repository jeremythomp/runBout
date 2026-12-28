import EventAboutCard from "@/components/eventDetail/EventAboutCard";
import EventActionBar, {
  ActionBarState,
} from "@/components/eventDetail/EventActionBar";
import EventAttendeesCard, {
  AttendeeAvatar,
} from "@/components/eventDetail/EventAttendeesCard";
import EventDateCard from "@/components/eventDetail/EventDateCard";
import EventHero, {
  HERO_EXPANDED_HEIGHT,
} from "@/components/eventDetail/EventHero";
import EventHostCard from "@/components/eventDetail/EventHostCard";
import EventLocationCard from "@/components/eventDetail/EventLocationCard";
import EventMetaGrid from "@/components/eventDetail/EventMetaGrid";
import FriendsListModal from "@/components/FriendsListModal";
import InviteFriendsModal from "@/components/eventDetail/InviteFriendsModal";
import { useEventBanner } from "@/hooks/useEventBanner";
import {
  acceptEventInvite,
  declineEventInvite,
  Event,
  EVENT_EDIT_WINDOW_MS,
  getEventById,
} from "@/services/EventService";
import { Friend } from "@/services/FriendsService";
import {
  useIsEventLiked,
  useIsJoiningOrLeavingEvent,
  useJoinEvent,
  useLeaveEvent,
  useRemoveEventParticipant,
  useToggleEventLike,
} from "@/stores/eventStore";
import { useCurrentUser, useIsPlatformAdmin } from "@/stores/userStore";
import { formatEventShareMessage } from "@/utils/eventShare";
import {
  fallbackParticipantFriend,
  friendLikeFromUserDoc,
} from "@/utils/participantProfile";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  StatusBar,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CONTENT_TOP_PADDING = 60;
const COMPACT_HEADER_EXTRA = 56;

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface HostData {
  displayName: string;
  initials: string;
  role?: string;
  isFacility?: boolean;
}

interface FacilityData {
  name?: string;
  address?: string;
}

const ATTENDEE_COLORS = [
  "#00B0FF",
  "#3ADE53",
  "#FF8A00",
  "#B518EC",
  "#2B6DB6",
  "#FFC107",
];

const getInitials = (name: string): string => {
  if (!name) return "??";
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

const formatTime = (date: Date): string =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

const formatDuration = (start: Date, end: Date): string => {
  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const totalMinutes = Math.round(diffMs / 60000);
  if (totalMinutes <= 0) return "";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  return `${minutes} min`;
};

const EventDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [event, setEvent] = useState<Event | null>(null);
  const { bannerUrl } = useEventBanner(event);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hostData, setHostData] = useState<HostData | null>(null);
  const [facilityData, setFacilityData] = useState<FacilityData | null>(null);

  const currentUser = useCurrentUser();
  const isPlatformAdmin = useIsPlatformAdmin();
  const authUid = getAuth().currentUser?.uid;

  const toggleEventLike = useToggleEventLike();
  const isLiked = useIsEventLiked(event?.id || "");
  const joinEvent = useJoinEvent();
  const leaveEvent = useLeaveEvent();
  const removeParticipantFromEvent = useRemoveEventParticipant();
  const isJoiningOrLeaving = useIsJoiningOrLeavingEvent();
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isRespondingInvite, setIsRespondingInvite] = useState(false);
  const [isInviteModalVisible, setIsInviteModalVisible] = useState(false);
  const [isAttendeesModalVisible, setIsAttendeesModalVisible] = useState(false);
  const [attendeeFriends, setAttendeeFriends] = useState<Friend[]>([]);
  const [removingAttendeeId, setRemovingAttendeeId] = useState<string | null>(
    null
  );

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const collapsedHeaderHeight = insets.top + COMPACT_HEADER_EXTRA;

  const loadEvent = useCallback(async () => {
    if (!id) {
      setLoadError("Event not found");
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setLoadError(null);
      const fresh = await getEventById(id);
      if (!fresh) {
        setLoadError("Event not found");
      } else {
        setEvent(fresh);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load event");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  // Load host + optional facility info for display
  useEffect(() => {
    const run = async () => {
      if (!event) return;
      try {
        const db = getFirestore();
        const hostSnap = await getDoc(doc(db, "users", event.createdByUserId));
        if (hostSnap.exists()) {
          const data = hostSnap.data() || {};
          const displayName = data.isFacility
            ? data.facilityName || "Unknown Facility"
            : [data.firstName, data.lastName].filter(Boolean).join(" ") ||
              data.displayName ||
              "Unknown";
          setHostData({
            displayName,
            initials: getInitials(displayName),
            role: data.role || "Event Organizer",
            isFacility: Boolean(data.isFacility),
          });
        }
      } catch (e) {
        console.warn("Failed to load host data", e);
      }

      if (event.facilityId) {
        try {
          const db = getFirestore();
          const facSnap = await getDoc(doc(db, "users", event.facilityId));
          if (facSnap.exists()) {
            const data = facSnap.data() || {};
            setFacilityData({
              name: data.facilityName,
              address: data.address,
            });
          }
        } catch (e) {
          console.warn("Failed to load facility data", e);
        }
      } else {
        setFacilityData(null);
      }
    };
    void run();
  }, [event]);

  const isPast = useMemo(() => {
    if (!event) return false;
    return new Date(event.endsAt).getTime() < Date.now();
  }, [event]);

  const isHost = Boolean(
    authUid && event && event.createdByUserId === authUid
  );
  const isParticipant = Boolean(
    authUid && event?.participants?.includes(authUid)
  );
  const canLikePastEvent = isPast && isParticipant;
  const isPublic =
    String(event?.visibility ?? "").toLowerCase() === "public";
  const participantCount = event?.participants?.length ?? 0;
  const maxParticipants = event?.maxParticipants ?? 0;
  const isFull =
    maxParticipants > 0 && participantCount >= maxParticipants;
  const isFacilityViewer = currentUser?.isFacility || false;
  const isParticipationBarHidden = isFacilityViewer || isPlatformAdmin;
  // Facility hosts don't get join/leave UI, but they still need host actions
  // (Edit) for events they created.
  const showFacilityHostActions = isFacilityViewer && isHost;

  const canInvite = useMemo(() => {
    if (!event || isPast) return false;
    if (isPlatformAdmin || isFacilityViewer) return false;
    return isHost || (isPublic && isParticipant);
  }, [
    event,
    isPast,
    isPlatformAdmin,
    isFacilityViewer,
    isHost,
    isPublic,
    isParticipant,
  ]);

  const canEdit = useMemo(() => {
    if (!event || !isHost || isPast) return false;
    return (
      new Date(event.startsAt).getTime() - Date.now() > EVENT_EDIT_WINDOW_MS
    );
  }, [event, isHost, isPast]);

  const openInviteModal = useCallback(() => {
    setIsInviteModalVisible(true);
  }, []);

  const handleInvitesSent = useCallback(async () => {
    if (!event) return;
    const fresh = await getEventById(event.id);
    if (fresh) setEvent(fresh);
  }, [event]);

  const hasPendingInvite = Boolean(
    authUid &&
      event?.pendingInviteUserIds?.includes(authUid) &&
      !event?.participants?.includes(authUid)
  );

  const inviteRespondable = useMemo(() => {
    if (!event || !hasPendingInvite) return false;
    return new Date(event.startsAt).getTime() >= Date.now();
  }, [event, hasPendingInvite]);

  const actionState = useMemo<ActionBarState>(() => {
    if (!event) return "upcoming-open";
    if (isHost) {
      return isPast ? "past-owner" : "upcoming-host";
    }
    if (isParticipant) {
      return isPast ? "past" : "upcoming-joined";
    }
    if (hasPendingInvite) {
      return inviteRespondable
        ? "upcoming-invite-pending"
        : "upcoming-invite-expired";
    }
    if (isPast) {
      return "past-owner";
    }
    if (!isPublic) return "upcoming-private";
    if (isFull) return "upcoming-full";
    return "upcoming-open";
  }, [
    event,
    isHost,
    isParticipant,
    isPast,
    isPublic,
    isFull,
    hasPendingInvite,
    inviteRespondable,
  ]);

  const handleJoin = useCallback(async () => {
    if (!event) return;
    try {
      await joinEvent(event.id);
      const fresh = await getEventById(event.id);
      if (fresh) setEvent(fresh);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not join event";
      Alert.alert("Join event", msg);
    }
  }, [event, joinEvent]);

  const handleLeave = useCallback(async () => {
    if (!event) return;
    try {
      await leaveEvent(event.id);
      const fresh = await getEventById(event.id);
      if (fresh) setEvent(fresh);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not leave event";
      Alert.alert("Leave event", msg);
    }
  }, [event, leaveEvent]);

  const handleRemoveAttendee = useCallback(
    async (participantId: string) => {
      if (!event) return;
      setRemovingAttendeeId(participantId);
      try {
        await removeParticipantFromEvent(event.id, participantId);
        const fresh = await getEventById(event.id);
        if (fresh) setEvent(fresh);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not remove attendee";
        Alert.alert("Remove attendee", msg);
      } finally {
        setRemovingAttendeeId(null);
      }
    },
    [event, removeParticipantFromEvent]
  );

  const openAttendeesModal = useCallback(() => {
    setIsAttendeesModalVisible(true);
  }, []);

  useEffect(() => {
    if (!event?.participants?.length) {
      setAttendeeFriends([]);
      return;
    }
    let cancelled = false;
    const ids = event.participants;
    void (async () => {
      const db = getFirestore();
      const list: Friend[] = await Promise.all(
        ids.map(async (uid) => {
          try {
            const snap = await getDoc(doc(db, "users", uid));
            if (snap.exists()) {
              return friendLikeFromUserDoc(
                uid,
                (snap.data() || {}) as Record<string, unknown>
              );
            }
            return fallbackParticipantFriend(uid);
          } catch {
            return fallbackParticipantFriend(uid);
          }
        })
      );
      if (!cancelled) setAttendeeFriends(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [event?.id, event?.participants]);

  const handleAcceptInvite = useCallback(async () => {
    if (!event) return;
    try {
      setIsRespondingInvite(true);
      await acceptEventInvite(event.id);
      const fresh = await getEventById(event.id);
      if (fresh) setEvent(fresh);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not accept invitation";
      Alert.alert("Invitation", msg);
    } finally {
      setIsRespondingInvite(false);
    }
  }, [event]);

  const handleDeclineInvite = useCallback(async () => {
    if (!event) return;
    try {
      setIsRespondingInvite(true);
      await declineEventInvite(event.id);
      const fresh = await getEventById(event.id);
      if (fresh) setEvent(fresh);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not decline invitation";
      Alert.alert("Invitation", msg);
    } finally {
      setIsRespondingInvite(false);
    }
  }, [event]);

  const handleLike = useCallback(async () => {
    if (!event || isTogglingLike) return;
    setIsTogglingLike(true);
    try {
      await toggleEventLike(event.id);
      const fresh = await getEventById(event.id);
      if (fresh) setEvent(fresh);
    } catch (err) {
      console.warn("Failed to toggle like", err);
    } finally {
      setIsTogglingLike(false);
    }
  }, [event, isTogglingLike, toggleEventLike]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else if (isPlatformAdmin) router.replace("/(app)/(admin)/(events)");
    else router.replace("/(app)/(tabs)/(home)");
  }, [isPlatformAdmin]);

  const attendees: AttendeeAvatar[] = useMemo(() => {
    if (!event) return [];
    const ids = event.participants || [];
    return ids.slice(0, 6).map((participantId, idx) => {
      const f = attendeeFriends.find((a) => a.id === participantId);
      return {
        id: participantId,
        initials:
          f?.initials ?? participantId.substring(0, 2).toUpperCase(),
        color: ATTENDEE_COLORS[idx % ATTENDEE_COLORS.length],
      };
    });
  }, [event, attendeeFriends]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#EBEFF2",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color="#00B0FF" />
      </View>
    );
  }

  if (loadError || !event) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#EBEFF2",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 24,
        }}
      >
        <StatusBar barStyle="dark-content" />
        <Text
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: "#000000",
            marginBottom: 12,
            textAlign: "center",
          }}
        >
          {loadError || "Event not found"}
        </Text>
        <Text
          style={{ color: "#00B0FF", fontWeight: "600" }}
          onPress={handleBack}
        >
          Go back
        </Text>
      </View>
    );
  }

  const startsAt = new Date(event.startsAt);
  const endsAt = new Date(event.endsAt);

  const month = MONTHS_SHORT[startsAt.getMonth()] || "";
  const day = String(startsAt.getDate()).padStart(2, "0");
  const weekday = WEEKDAYS[startsAt.getDay()] || "";
  const time = `${formatTime(startsAt)} - ${formatTime(endsAt)}`;
  const duration = formatDuration(startsAt, endsAt);

  const category = event.type || "Event";
  const hostName = hostData?.displayName || "Organizer";
  const hostInitials = hostData?.initials || getInitials(hostName);

  const address =
    event.location.address || facilityData?.address || undefined;
  const venue = event.location.name || facilityData?.name || "Venue";

  const metaItems: React.ComponentProps<typeof EventMetaGrid>["items"] = [
    {
      icon: "people-outline",
      label: "Attendees",
      value:
        maxParticipants > 0
          ? `${participantCount} / ${maxParticipants}`
          : `${participantCount}`,
    },
    {
      icon: "time-outline",
      label: "Duration",
      value: duration || "—",
    },
  ];

  const likeCount = event.likedBy?.length ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#EBEFF2" }}>
      <StatusBar barStyle="light-content" />

      <EventHero
        scrollY={scrollY}
        title={event.name}
        category={category}
        host={hostName}
        isPast={isPast}
        topInset={insets.top}
        collapsedHeight={collapsedHeaderHeight}
        onBack={handleBack}
        bannerUrl={bannerUrl}
        shareMessage={formatEventShareMessage({
          name: event.name,
          type: category,
          hostName,
          startsAt,
          endsAt,
          venue,
          address,
          coordinates: event.location.coordinates,
        })}
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: HERO_EXPANDED_HEIGHT + CONTENT_TOP_PADDING,
          paddingHorizontal: 20,
          paddingBottom: 48,
        }}
      >
        <EventLocationCard
          venue={venue}
          address={address}
          coordinates={event.location.coordinates}
          onVenuePress={
            event.facilityId
              ? () =>
                  router.push({
                    pathname: "/(app)/facility/[id]",
                    params: { id: event.facilityId! },
                  })
              : undefined
          }
        />

        <EventMetaGrid items={metaItems} />

        <EventAboutCard description={event.description} />

        {(event.participants && event.participants.length > 0) ||
        !isPast ||
        canInvite ? (
          <EventAttendeesCard
            total={participantCount}
            capacity={maxParticipants}
            attendees={attendees}
            isPast={isPast}
            onSeeAllPress={
              participantCount > 0 ? openAttendeesModal : undefined
            }
            showInviteCta={canInvite}
            onInvitePress={openInviteModal}
          />
        ) : null}

        <EventHostCard
          hostId={event.createdByUserId}
          hostName={hostName}
          hostInitials={hostInitials}
          hostRole={hostData?.role}
          isSelf={isHost}
          hideFollowCta={isPlatformAdmin}
        />

        {canLikePastEvent && !isHost && !isParticipationBarHidden && (
          <View
            style={{
              borderRadius: 16,
              padding: 18,
              marginBottom: 18,
              backgroundColor: "rgba(255,61,0,0.06)",
              borderWidth: 1,
              borderColor: "rgba(255,61,0,0.15)",
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: "#000000",
                textAlign: "center",
              }}
            >
              Enjoyed this event?
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: "#626670",
                textAlign: "center",
                marginTop: 4,
                lineHeight: 17,
              }}
            >
              {hostData?.isFacility
                ? "Tap the facility icon below to save it. "
                : "Tap the heart below to save it. "}
              You&apos;ll be notified when {hostName.split(" ")[0]} hosts
              similar events.
            </Text>
          </View>
        )}

        <View style={{ height: 16 }} />
      </Animated.ScrollView>

      <EventDateCard
        scrollY={scrollY}
        month={month}
        day={day}
        weekday={weekday}
        time={time}
        duration={duration}
        isOpen={!isFull}
        isPast={isPast}
        top={HERO_EXPANDED_HEIGHT - 32}
      />

      {(!isParticipationBarHidden || showFacilityHostActions) && (
        <EventActionBar
          state={actionState}
          liked={isLiked}
          likeCount={likeCount}
          likeUsesFacilityIcon={Boolean(hostData?.isFacility)}
          isTogglingLike={isTogglingLike}
          isTogglingJoin={isJoiningOrLeaving}
          isTogglingInvite={isRespondingInvite}
          onJoin={handleJoin}
          onLeave={handleLeave}
          onLike={canLikePastEvent ? handleLike : undefined}
          onAcceptInvite={handleAcceptInvite}
          onDeclineInvite={handleDeclineInvite}
          onInviteFriends={canInvite ? openInviteModal : undefined}
          onEdit={
            canEdit
              ? () =>
                  router.push({
                    pathname: "/(app)/editEvent/[id]",
                    params: { id: event.id },
                  })
              : undefined
          }
          bottomInset={insets.bottom}
        />
      )}

      {event && canInvite && (
        <InviteFriendsModal
          visible={isInviteModalVisible}
          eventId={event.id}
          eventName={event.name}
          alreadyInvited={[
            event.createdByUserId,
            ...(event.participants || []),
            ...(event.pendingInviteUserIds || []),
          ]}
          onClose={() => setIsInviteModalVisible(false)}
          onInvitesSent={handleInvitesSent}
        />
      )}

      <FriendsListModal
        visible={isAttendeesModalVisible}
        onClose={() => setIsAttendeesModalVisible(false)}
        friends={attendeeFriends}
        removingFriendId={removingAttendeeId}
        onConfirmRemoveFriend={
          isHost && !isPast ? handleRemoveAttendee : undefined
        }
        title={isPast ? "Who showed up" : "Who's going"}
        countLabel={`${participantCount} attendee${
          participantCount === 1 ? "" : "s"
        }`}
        searchPlaceholder="Search attendees"
        emptyTitle="No attendees yet"
        emptySubtitle="People who join will appear here."
        noMatchMessage={(q) => `No attendees match "${q}"`}
        closeAccessibilityLabel="Close attendee list"
        removeAlertTitle={(f) => `Remove ${f.displayName}?`}
        removeAlertMessage="They will be removed from this event's attendee list."
        removeAccessibilityLabel={(f) =>
          `Remove ${f.displayName} from this event`
        }
        rowTestIdPrefix="attendee-row"
        removeButtonTestIdPrefix="remove-attendee"
        modalTestId="event-attendees-list-modal"
      />
    </View>
  );
};

export default EventDetailScreen;
