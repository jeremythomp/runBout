import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ScrollView as GHScrollView,
  TouchableOpacity as GHTouchableOpacity,
} from "react-native-gesture-handler";
import { Text, TouchableOpacity, View, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from "@react-navigation/native";
import Button from "@/components/Button";
import SwipeableNotificationCard from "@/components/SwipeableNotificationCard";
import { getUserNotifications, clearAllNotifications, deleteNotification, type Notification } from "@/services/NotificationsService";
import { useNotificationStore } from "@/stores/notificationStore";
import { useUserStore } from "@/stores/userStore";
import {
  normalizeNotificationPreferences,
  type NotificationPreferenceCategoryKey,
} from "@/utils/notificationPreferences";

/**
 * Helper function to format time ago
 */
const formatTimeAgo = (date: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return "just now";
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }
  
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} ${diffInWeeks === 1 ? "week" : "weeks"} ago`;
  }
  
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} ${diffInMonths === 1 ? "month" : "months"} ago`;
};

/**
 * Get icon and color for notification type
 */
const getNotificationIcon = (type: Notification["type"]) => {
  switch (type) {
    case "event_invitation":
      return { name: "mail-outline" as const, color: "#00B0FF", bgColor: "#00B0FF" };
    case "event_reminder":
      return { name: "time-outline" as const, color: "#FFC107", bgColor: "#FFC107" };
    case "friend_request":
      return { name: "person-add-outline" as const, color: "#3ADE53", bgColor: "#3ADE53" };
    case "event_update":
      return { name: "information-circle-outline" as const, color: "#00B0FF", bgColor: "#00B0FF" };
    case "event_cancelled":
      return { name: "alert-circle-outline" as const, color: "#EF4444", bgColor: "#EF4444" };
    case "booking_request":
      return { name: "business-outline" as const, color: "#FFC107", bgColor: "#FFC107" };
    case "booking_approved":
      return { name: "checkmark-circle-outline" as const, color: "#3ADE53", bgColor: "#3ADE53" };
    case "booking_rejected":
      return { name: "close-circle-outline" as const, color: "#EF4444", bgColor: "#EF4444" };
    case "event_joined":
      return { name: "person-add-outline" as const, color: "#3ADE53", bgColor: "#3ADE53" };
    case "event_left":
      return { name: "person-remove-outline" as const, color: "#969696", bgColor: "#969696" };
    case "organiser_new_event":
      return { name: "megaphone-outline" as const, color: "#00B0FF", bgColor: "#00B0FF" };
    case "event_invite_accepted":
      return { name: "checkmark-circle-outline" as const, color: "#3ADE53", bgColor: "#3ADE53" };
    case "event_invite_declined":
      return { name: "close-circle-outline" as const, color: "#969696", bgColor: "#969696" };
    default:
      return { name: "notifications-outline" as const, color: "#969696", bgColor: "#969696" };
  }
};

export default function NotificationsModal() {
  const currentUser = useUserStore((s) => s.currentUser);
  const loadCurrentUser = useUserStore((s) => s.loadCurrentUser);
  const updateNotificationPreferences = useUserStore(
    (s) => s.updateNotificationPreferences
  );
  const categoryPrefs = normalizeNotificationPreferences(
    currentUser?.notificationPreferences
  );

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  
  const { fetchUnreadCount, resetCount, decrementCount } = useNotificationStore();

  useFocusEffect(
    useCallback(() => {
      loadCurrentUser(true);
    }, [loadCurrentUser])
  );

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const fetchedNotifications = await getUserNotifications();
      setNotifications(fetchedNotifications);
      // Update unread count after loading notifications
      await fetchUnreadCount();
    } catch (error) {
      console.error("Error loading notifications:", error);
      Alert.alert("Error", "Failed to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [fetchUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const toggleSetting = useCallback(
    async (key: NotificationPreferenceCategoryKey) => {
      const next = !categoryPrefs[key];
      try {
        await updateNotificationPreferences({ [key]: next });
      } catch (error) {
        console.error("Error updating notification preference:", error);
        Alert.alert("Error", "Could not update notification settings.");
      }
    },
    [categoryPrefs, updateNotificationPreferences]
  );

  const handleClearAll = useCallback(async () => {
    if (notifications.length === 0) {
      return;
    }

    Alert.alert(
      "Clear All Notifications",
      "Are you sure you want to clear all notifications? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              setClearing(true);
              await clearAllNotifications();
              setNotifications([]);
              // Reset the badge count
              resetCount();
            } catch (error) {
              console.error("Error clearing notifications:", error);
              Alert.alert("Error", "Failed to clear notifications. Please try again.");
            } finally {
              setClearing(false);
            }
          },
        },
      ]
    );
  }, [notifications.length, resetCount]);

  const handleDismiss = useCallback(
    async (notificationId: string, wasUnread: boolean) => {
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      if (wasUnread) {
        decrementCount();
      }
      try {
        await deleteNotification(notificationId);
      } catch (error) {
        console.error("Error deleting notification:", error);
      }
    },
    [decrementCount]
  );

  const handleClose = () => {
    router.back();
  };

  const handleEventNotificationPress = useCallback((notification: Notification) => {
    const eventId = notification.relatedEventId?.trim();
    if (!eventId) return;
    router.push({ pathname: "/(app)/event/[id]", params: { id: eventId } });
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      {/* Modal Header */}
      <View className="flex-row items-center justify-between px-4 py-3">
        <Text className="text-2xl font-semibold text-gray-900">Notifications</Text>
        <TouchableOpacity
          onPress={handleClose}
          className="h-9 w-9 items-center justify-center rounded-full active:bg-gray-100"
        >
          <Ionicons name="close" size={22} color="#111827" />
        </TouchableOpacity>
      </View>

      {/* Modal Content */}
      <GHScrollView className="flex-1 p-4">
        {/* Notification Settings */}
        <View className="mb-6">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-gray-900">Notification Settings</Text>
          </View>
          <View className="space-y-3 bg-white rounded-xl p-2 shadow-[0px_4px_4px_rgba(0,0,0,0.05)]">
            {([
              { key: "invitations", label: "Event Invitations" },
              { key: "reminders", label: "Event Reminders" },
              { key: "friendRequests", label: "Friend Requests" },
              { key: "eventUpdates", label: "Event Updates" },
            ] as const).map((item, idx) => {
              const isOn = categoryPrefs[item.key];
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => void toggleSetting(item.key)}
                  activeOpacity={0.8}
                  className={`flex-row items-center justify-between px-3 py-4 ${
                    idx < 3 ? "border-b border-gray-100" : ""
                  }`}
                >
                  <Text className="text-gray-800 text-base">{item.label}</Text>
                  <View
                    className={`w-12 h-7 rounded-full justify-center ${
                      isOn ? "bg-[#00B0FF]" : "bg-gray-300"
                    }`}
                  >
                    <View
                      className={`w-6 h-6 bg-white rounded-full shadow-sm ${
                        isOn ? "ml-6" : "ml-1"
                      }`}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Recent Notifications */}
        <View className="mb-6">
          <Text className="text-lg font-semibold text-gray-900 mb-3">
            Recent Notifications {notifications.length > 0 && `(${notifications.length})`}
          </Text>
          
          {loading ? (
            <View className="py-8 items-center justify-center bg-white rounded-xl shadow-[0px_4px_4px_rgba(0,0,0,0.05)]">
              <ActivityIndicator size="large" color="#00B0FF" />
              <Text className="text-gray-600 mt-3">Loading notifications...</Text>
            </View>
          ) : notifications.length === 0 ? (
            <View className="py-8 items-center justify-center bg-white rounded-xl shadow-[0px_4px_4px_rgba(0,0,0,0.05)]">
              <Ionicons name="notifications-off-outline" size={48} color="#ACB2C0" />
              <Text className="text-gray-600 mt-3 text-center">No notifications yet</Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                You&apos;ll see notifications about events and friend requests here
              </Text>
            </View>
          ) : (
            <View>
              {notifications.map((notification) => {
                const icon = getNotificationIcon(notification.type);
                const opensEvent = Boolean(notification.relatedEventId?.trim());
                const cardInner = (
                  <View
                    className={`flex-row items-start gap-3 p-4 bg-white rounded-xl shadow-[0px_4px_4px_rgba(0,0,0,0.05)] ${
                      !notification.read ? "border-l-4 border-l-[#00B0FF]" : ""
                    }`}
                  >
                    <View
                      className="h-9 w-9 rounded-xl items-center justify-center"
                      style={{ backgroundColor: `${icon.color}10` }}
                    >
                      <Ionicons name={icon.name} size={20} color={icon.color} />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-gray-900 mb-0.5">
                        {notification.title}
                      </Text>
                      <Text className="text-sm text-gray-600">{notification.message}</Text>
                      <Text className="text-xs text-gray-400 mt-1">
                        {formatTimeAgo(notification.createdAt)}
                      </Text>
                    </View>
                  </View>
                );
                return (
                  <SwipeableNotificationCard
                    key={notification.id}
                    onDismiss={() => handleDismiss(notification.id, !notification.read)}
                  >
                    {opensEvent ? (
                      <GHTouchableOpacity
                        onPress={() => handleEventNotificationPress(notification)}
                        activeOpacity={0.75}
                        accessibilityRole="button"
                        accessibilityLabel={`Open event: ${notification.title}`}
                      >
                        {cardInner}
                      </GHTouchableOpacity>
                    ) : (
                      cardInner
                    )}
                  </SwipeableNotificationCard>
                );
              })}
            </View>
          )}
        </View>

        {/* Clear All Button */}
        <Button
          title={clearing ? "Clearing..." : "Clear All Notifications"}
          onPress={handleClearAll}
          color="danger"
          variant="solid"
          size="md"
          fullWidth
          disabled={loading || clearing || notifications.length === 0}
          loading={clearing}
        />
      </GHScrollView>
    </SafeAreaView>
  );
}