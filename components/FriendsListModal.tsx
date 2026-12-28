import { Friend } from "@/services/FriendsService";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  SectionList,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from "react-native-safe-area-context";

const AVATAR_COLORS = [
  "#00B0FF",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5A2B",
];

const INK = "#000000";
const MUTED = "#626670";
const WASH = "#EBEFF2";

const getAvatarColor = (id: string): string => {
  const hash = id.split("").reduce((a, b) => {
    a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
    return a;
  }, 0);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

export interface FriendsListModalProps {
  visible: boolean;
  onClose: () => void;
  friends: Friend[];
  /** Active row loading indicator (remove in progress). */
  removingFriendId: string | null;
  /** When omitted, rows are read-only (no remove control). */
  onConfirmRemoveFriend?: (friendId: string) => void | Promise<void>;
  /** Defaults to "Your friends". */
  title?: string;
  /** Override subtitle under title (e.g. "3 attendees"). When omitted, uses friends-style count. */
  countLabel?: string;
  /** Defaults to "Search friends". */
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
  /** Called with trimmed search query when filtered list is empty. */
  noMatchMessage?: (trimmedQuery: string) => string;
  modalTestId?: string;
  searchInputTestId?: string;
  clearSearchTestId?: string;
  /** Prefix for row test IDs: `${prefix}-${id}` (default `friend-row`). */
  rowTestIdPrefix?: string;
  /** Prefix for remove button test IDs (default `remove-friend`). */
  removeButtonTestIdPrefix?: string;
  closeAccessibilityLabel?: string;
  removeAlertTitle?: (friend: Friend) => string;
  removeAlertMessage?: string;
  removeButtonLabel?: string;
  removeAccessibilityLabel?: (friend: Friend) => string;
}

type SectionRow = Friend;

interface SectionGroup {
  title: string;
  data: SectionRow[];
}

function groupFriendsAlphabetically(list: Friend[]): SectionGroup[] {
  const sorted = [...list].sort((a, b) =>
    a.displayName.localeCompare(b.displayName, undefined, {
      sensitivity: "base",
    })
  );

  const map = new Map<string, Friend[]>();
  for (const f of sorted) {
    const first = (f.displayName.trim()[0] || "#").toUpperCase();
    const key = /^[A-Z]$/.test(first) ? first : "#";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({ title, data }));
}

function defaultCountLabel(count: number): string {
  return count === 1 ? "1 friend" : `${count} friends`;
}

function defaultNoMatch(trimmed: string): string {
  return `No friends match "${trimmed}"`;
}

export default function FriendsListModal({
  visible,
  onClose,
  friends,
  removingFriendId,
  onConfirmRemoveFriend,
  title = "Your friends",
  countLabel: countLabelProp,
  searchPlaceholder = "Search friends",
  emptyTitle = "No friends yet",
  emptySubtitle = "Add friends from your profile to see them here",
  noMatchMessage = defaultNoMatch,
  modalTestId = "friends-list-modal",
  searchInputTestId = "friends-modal-search-input",
  clearSearchTestId = "friends-modal-clear-search",
  rowTestIdPrefix = "friend-row",
  removeButtonTestIdPrefix = "remove-friend",
  closeAccessibilityLabel = "Close friends list",
  removeAlertTitle = (friend: Friend) => `Remove ${friend.displayName}?`,
  removeAlertMessage = "You'll stop seeing each other's events as friends.",
  removeButtonLabel = "Remove",
  removeAccessibilityLabel = (friend: Friend) =>
    `Remove ${friend.displayName} from friends`,
}: FriendsListModalProps): React.ReactElement {
  const [query, setQuery] = useState("");
  const showRemove = Boolean(onConfirmRemoveFriend);
  const androidTopInset = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;

  useEffect(() => {
    if (!visible) {
      setQuery("");
    }
  }, [visible]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredFriends = useMemo(() => {
    if (!normalizedQuery) return friends;
    return friends.filter((f) => {
      const dn = (f.displayName || "").toLowerCase();
      const em = (f.email || "").toLowerCase();
      const ini = (f.initials || "").toLowerCase();
      return (
        dn.includes(normalizedQuery) ||
        em.includes(normalizedQuery) ||
        ini.includes(normalizedQuery)
      );
    });
  }, [friends, normalizedQuery]);

  const sections = useMemo(
    () => groupFriendsAlphabetically(filteredFriends),
    [filteredFriends]
  );

  const countLabel =
    countLabelProp ?? defaultCountLabel(friends.length);

  const handleRemovePress = (friend: Friend) => {
    if (!onConfirmRemoveFriend || removingFriendId === friend.id) return;

    Alert.alert(removeAlertTitle(friend), removeAlertMessage, [
      { text: "Cancel", style: "cancel" },
      {
        text: removeButtonLabel,
        style: "destructive",
        onPress: () => {
          void onConfirmRemoveFriend(friend.id);
        },
      },
    ]);
  };

  const renderFriendRow = ({
    item,
  }: {
    item: Friend;
  }): React.ReactElement => {
    const removing = removingFriendId === item.id;
    const bg = getAvatarColor(item.id);

    return (
      <View
        testID={`${rowTestIdPrefix}-${item.id}`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 22,
          paddingVertical: 10,
          gap: 12,
          borderBottomWidth: 1,
          borderBottomColor: "#F0F0F0",
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: bg,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
            {item.initials}
          </Text>
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{
              fontWeight: "600",
              fontSize: 14,
              color: INK,
            }}
          >
            {item.displayName}
          </Text>
          {!!item.email && (
            <Text
              numberOfLines={1}
              style={{ fontSize: 11, color: MUTED, marginTop: 2 }}
            >
              {item.email}
            </Text>
          )}
        </View>

        {showRemove ? (
          <TouchableOpacity
            testID={`${removeButtonTestIdPrefix}-${item.id}`}
            onPress={() => handleRemovePress(item)}
            disabled={!!removingFriendId}
            activeOpacity={0.75}
            style={{
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 999,
              borderWidth: 1.5,
              borderColor: "rgba(222,58,58,0.35)",
              backgroundColor: "#FFFFFF",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
            accessibilityRole="button"
            accessibilityLabel={removeAccessibilityLabel(item)}
          >
            {removing ? (
              <ActivityIndicator size="small" color="#DE3A3A" />
            ) : (
              <Ionicons name="trash-outline" size={14} color="#DE3A3A" />
            )}
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: "#DE3A3A",
              }}
            >
              {removeButtonLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined}
      statusBarTranslucent={Platform.OS === "android" ? false : undefined}
      onRequestClose={onClose}
      testID={modalTestId}
    >
      <SafeAreaProvider style={{ flex: 1 }} initialMetrics={initialWindowMetrics}>
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            paddingTop: androidTopInset,
          }}
          edges={Platform.OS === "android" ? ["right", "bottom", "left"] : ["top", "right", "bottom", "left"]}
        >
          <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
          {/* Grabber */}
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View
              style={{
                width: 38,
                height: 4,
                borderRadius: 2,
                backgroundColor: "rgba(0,0,0,0.18)",
              }}
            />
          </View>

          <View
            style={{
              paddingTop: 4,
              paddingHorizontal: 22,
              paddingBottom: 10,
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: Platform.select({
                    ios: "Inter",
                    default: undefined,
                  }),
                  fontWeight: "700",
                  fontSize: 22,
                  color: INK,
                  letterSpacing: -0.3,
                }}
              >
                {title}
              </Text>
              <Text style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>
                {countLabel}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel={closeAccessibilityLabel}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: WASH,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="close" size={18} color={INK} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={{ paddingHorizontal: 22, paddingBottom: 10 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: WASH,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: Platform.OS === "ios" ? 10 : 4,
              }}
            >
              <Ionicons name="search" size={16} color={MUTED} />
              <TextInput
                testID={searchInputTestId}
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: INK,
                  paddingVertical: Platform.OS === "android" ? 8 : 0,
                }}
              />
              {!!query && (
                <TouchableOpacity
                  testID={clearSearchTestId}
                  onPress={() => setQuery("")}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: MUTED }}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {friends.length === 0 ? (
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
                  color: MUTED,
                  textAlign: "center",
                }}
              >
                {emptyTitle}
              </Text>
              <Text
                style={{
                  marginTop: 6,
                  fontSize: 13,
                  color: "#9CA3AF",
                  textAlign: "center",
                }}
              >
                {emptySubtitle}
              </Text>
            </View>
          ) : filteredFriends.length === 0 ? (
            <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 24 }}>
              <Text
                style={{
                  fontSize: 13,
                  color: MUTED,
                  textAlign: "center",
                }}
              >
                {noMatchMessage(query.trim())}
              </Text>
            </View>
          ) : (
            <SectionList
              sections={sections}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              renderSectionHeader={({ section: { title: sectionTitle } }) => (
                <View
                  style={{
                    paddingHorizontal: 22,
                    paddingTop: 10,
                    paddingBottom: 6,
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      letterSpacing: 1.3,
                      color: MUTED,
                    }}
                  >
                    {sectionTitle}
                  </Text>
                </View>
              )}
              renderItem={({ item }) => renderFriendRow({ item })}
              stickySectionHeadersEnabled
              SectionSeparatorComponent={() => null}
            />
          )}
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
