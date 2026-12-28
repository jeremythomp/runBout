import { Friend, FriendsService } from "@/services/FriendsService";
import { inviteFriendsToEvent } from "@/services/EventService";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface InviteFriendsModalProps {
  visible: boolean;
  eventId: string;
  eventName: string;
  /** UIDs already in participants or pendingInviteUserIds — shown as greyed out */
  alreadyInvited: string[];
  onClose: () => void;
  onInvitesSent: () => void;
}

const AVATAR_COLORS = [
  "#00B0FF",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5A2B",
];

const getAvatarColor = (id: string): string => {
  const hash = id.split("").reduce((a, b) => {
    a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
    return a;
  }, 0);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  visible,
  eventId,
  eventName,
  alreadyInvited,
  onClose,
  onInvitesSent,
}) => {
  const insets = useSafeAreaInsets();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!visible) {
      setSelected(new Set());
      return;
    }
    let cancelled = false;
    setLoadingFriends(true);
    const service = new FriendsService();
    service
      .getFriends()
      .then((list) => {
        if (!cancelled) setFriends(list);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingFriends(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const toggleFriend = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSend = async () => {
    if (!selected.size) return;
    setSending(true);
    try {
      await inviteFriendsToEvent(eventId, Array.from(selected));
      onInvitesSent();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send invites";
      Alert.alert("Invite friends", msg);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }: { item: Friend }) => {
    const isAlreadyInvited = alreadyInvited.includes(item.id);
    const isSelected = selected.has(item.id);

    return (
      <TouchableOpacity
        onPress={() => !isAlreadyInvited && toggleFriend(item.id)}
        activeOpacity={isAlreadyInvited ? 1 : 0.7}
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: "#F0F0F0",
          opacity: isAlreadyInvited ? 0.45 : 1,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: getAvatarColor(item.id),
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
            {item.initials}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "600", fontSize: 15, color: "#000000" }}>
            {item.displayName}
          </Text>
          {isAlreadyInvited && (
            <Text style={{ fontSize: 12, color: "#626670", marginTop: 1 }}>
              Already invited
            </Text>
          )}
        </View>

        {!isAlreadyInvited && (
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              borderWidth: 2,
              borderColor: isSelected ? "#00B0FF" : "#CCCCCC",
              backgroundColor: isSelected ? "#00B0FF" : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isSelected && (
              <Ionicons name="checkmark" size={13} color="#FFFFFF" />
            )}
          </View>
        )}
        {isAlreadyInvited && (
          <Ionicons name="checkmark-circle" size={20} color="#00B0FF" />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
        <View
          style={{
            paddingTop: insets.top + 16,
            paddingHorizontal: 20,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: "#F0F0F0",
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
            <Ionicons name="close" size={24} color="#000000" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: "center", marginHorizontal: 8 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: "#000000" }}>
              Invite Friends
            </Text>
            <Text
              style={{ fontSize: 12, color: "#626670", marginTop: 2 }}
              numberOfLines={1}
            >
              {eventName}
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {loadingFriends ? (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <ActivityIndicator color="#00B0FF" />
          </View>
        ) : friends.length === 0 ? (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 32,
            }}
          >
            <Ionicons name="people-outline" size={48} color="#CCCCCC" />
            <Text
              style={{
                marginTop: 12,
                fontSize: 15,
                fontWeight: "600",
                color: "#626670",
                textAlign: "center",
              }}
            >
              No friends yet
            </Text>
            <Text
              style={{
                marginTop: 6,
                fontSize: 13,
                color: "#9CA3AF",
                textAlign: "center",
              }}
            >
              Add friends to invite them to events
            </Text>
          </View>
        ) : (
          <FlatList
            data={friends}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            style={{ flex: 1 }}
          />
        )}

        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 16) + 4,
            borderTopWidth: 1,
            borderTopColor: "#F0F0F0",
          }}
        >
          <TouchableOpacity
            onPress={handleSend}
            disabled={selected.size === 0 || sending}
            activeOpacity={0.85}
            style={{
              height: 52,
              borderRadius: 14,
              backgroundColor:
                selected.size === 0 ? "#EBEFF2" : "#00B0FF",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {sending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: selected.size === 0 ? "#9CA3AF" : "#FFFFFF",
                }}
              >
                {selected.size === 0
                  ? "Select friends to invite"
                  : `Send ${selected.size} Invite${selected.size !== 1 ? "s" : ""}`}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default InviteFriendsModal;
