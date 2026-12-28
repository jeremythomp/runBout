import EditEventForm, {
  EditEventFormHandle,
} from "@/components/EditEventForm";
import { useToast } from "@/context/useToast";
import { EditEventFormData, EditEventPayload } from "@/schemas/event";
import {
  Event,
  EVENT_EDIT_WINDOW_MS,
  getEventById,
} from "@/services/EventService";
import {
  useIsUpdatingEvent,
  useUpdateEvent,
} from "@/stores/eventStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

function eventToEditFormDefaults(event: Event): EditEventFormData {
  return {
    name: event.name,
    type: event.type,
    location: {
      coordinates: [
        event.location.coordinates[0],
        event.location.coordinates[1],
      ],
      name: event.location.name,
      address: event.location.address,
    },
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    description: event.description ?? "",
    maxParticipants: event.maxParticipants,
    visibility: event.visibility,
    participants: [],
    facilityId: event.facilityId,
  };
}

function toPayload(data: EditEventFormData): EditEventPayload {
  const { participants: _p, ...rest } = data;
  return rest;
}

export default function EditEventScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = typeof id === "string" ? id : id?.[0] ?? "";
  const formRef = useRef<EditEventFormHandle>(null);
  const { show } = useToast();
  const updateEvent = useUpdateEvent();
  const isUpdating = useIsUpdatingEvent();
  const insets = useSafeAreaInsets();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    isDirty: false,
    isValid: false,
  });

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!eventId) {
        setLoadError("Missing event");
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(null);
      try {
        const e = await getEventById(eventId);
        if (cancelled) return;
        if (!e) {
          setLoadError("Event not found");
          setEvent(null);
        } else {
          const auth = getAuth();
          if (e.createdByUserId !== auth.currentUser?.uid) {
            setLoadError("Only the organiser can edit this event");
            setEvent(null);
          } else {
            setEvent(e);
          }
        }
      } catch {
        if (!cancelled) setLoadError("Could not load event");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const formDefaults = useMemo(
    () => (event ? eventToEditFormDefaults(event) : null),
    [event]
  );

  const editableWindowOk = useMemo(() => {
    if (!event) return false;
    return (
      new Date(event.startsAt).getTime() - Date.now() > EVENT_EDIT_WINDOW_MS
    );
  }, [event]);

  const handleClose = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(`/(app)/event/${eventId}`);
  }, [eventId]);

  const handleSave = useCallback(async () => {
    formRef.current?.submit();
  }, []);

  const onSubmit = useCallback(
    async (data: EditEventFormData) => {
      if (!eventId) return;
      try {
        await updateEvent(eventId, toPayload(data));
        show({
          message: "Event updated · attendees notified",
          variant: "success",
        });
        handleClose();
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not save changes";
        show({ message: msg, variant: "error" });
      }
    },
    [eventId, updateEvent, show, handleClose]
  );

  const canSave =
    formState.isDirty && formState.isValid && editableWindowOk && !isUpdating;

  if (loading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: "#EBEFF2" }}
        edges={["top", "bottom"]}
      >
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ActivityIndicator color="#00B0FF" />
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !event || !formDefaults) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: "#EBEFF2" }}
        edges={["top", "bottom"]}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <TouchableOpacity
            onPress={handleClose}
            accessibilityLabel="Close"
            hitSlop={12}
          >
            <Ionicons name="close" size={28} color="#000000" />
          </TouchableOpacity>
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            paddingHorizontal: 28,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            {loadError || "Something went wrong"}
          </Text>
          <TouchableOpacity
            onPress={handleClose}
            style={{
              marginTop: 16,
              alignSelf: "center",
              paddingVertical: 12,
              paddingHorizontal: 24,
              borderRadius: 14,
              backgroundColor: "#000000",
            }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!editableWindowOk) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: "#EBEFF2" }}
        edges={["top", "bottom"]}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <TouchableOpacity onPress={handleClose} hitSlop={12}>
            <Ionicons name="close" size={28} color="#000000" />
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: "700" }}>Edit Event</Text>
          <View style={{ width: 28 }} />
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            paddingHorizontal: 32,
          }}
        >
          <View
            style={{
              alignItems: "center",
              borderRadius: 16,
              padding: 28,
              backgroundColor: "#FFFFFF",
            }}
          >
            <Ionicons name="lock-closed" size={48} color="#626670" />
            <Text
              style={{
                fontSize: 18,
                fontWeight: "700",
                textAlign: "center",
                marginTop: 16,
              }}
            >
              This event can no longer be edited
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: "#626670",
                textAlign: "center",
                marginTop: 10,
                lineHeight: 20,
              }}
            >
              Events are locked 24 hours before they start.
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={{
                marginTop: 24,
                paddingVertical: 14,
                paddingHorizontal: 28,
                borderRadius: 14,
                backgroundColor: "#000000",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                Back to event
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#EBEFF2" }}
      edges={["top"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 8,
          }}
        >
          <TouchableOpacity onPress={handleClose} hitSlop={12}>
            <Ionicons name="close" size={28} color="#000000" />
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: "700" }}>Edit Event</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            hitSlop={12}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: canSave ? "#00B0FF" : "#B0B4BC",
              }}
            >
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 120,
          }}
          showsVerticalScrollIndicator={false}
        >
          <EditEventForm
            ref={formRef}
            key={event.id}
            defaultValues={formDefaults}
            lockLocation={Boolean(event.facilityId)}
            onSubmit={onSubmit}
            onFormStateChange={setFormState}
          />
        </ScrollView>

        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 24) + 8,
            backgroundColor: "#EBEFF2",
            borderTopWidth: 1,
            borderTopColor: "rgba(0,0,0,0.06)",
          }}
        >
          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            activeOpacity={0.85}
            style={{
              height: 52,
              borderRadius: 14,
              backgroundColor: canSave ? "#000000" : "#B0B4BC",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isUpdating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#FFFFFF" }}>
                Save changes
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
