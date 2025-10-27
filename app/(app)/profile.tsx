import AddFriendModal from "@/components/AddFriendModal";
import Avatar from "@/components/Avatar";
import EventCardMain from "@/components/EventCardMain";
import EventDetailsModal from "@/components/EventDetailsModal";
import { useNotifications } from "@/hooks/useNotifications";
import { Event, getAllUserEvents } from "@/services/EventService";
import { Friend, FriendsService } from "@/services/FriendsService";
import { getUiIcon } from "@/utils/icons";
import { getUserMemberSince } from "@/utils/userHelpers";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

export default function ProfileScreen() {
  const { openNotifications } = useNotifications();
  const [fullName, setFullName] = useState<string>("");
  const [memberSince, setMemberSince] = useState<string>("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddFriendModalVisible, setIsAddFriendModalVisible] = useState(false);
  const [userEvents, setUserEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(MONTHS[new Date().getMonth()]);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const friendsService = useMemo(() => new FriendsService(), []);

  const loadFriends = useCallback(async () => {
    try {
      const friendsData = await friendsService.getFriends();
      setFriends(friendsData);
    } catch (error) {
      console.error("Error loading friends:", error);
    } finally {
      setLoading(false);
    }
  }, [friendsService]);

  const loadUserEvents = useCallback(async () => {
    try {
      const events = await getAllUserEvents();
      setUserEvents(events);
    } catch (error) {
      console.error("Error loading user events:", error);
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user?.displayName) {
      setFullName(user.displayName);
    }

    // Get member since date using helper function
    setMemberSince(getUserMemberSince(user));

    // Load friends data and user events
    loadFriends();
    loadUserEvents();
  }, [loadFriends, loadUserEvents]);

  const handleAddFriend = () => {
    setIsAddFriendModalVisible(true);
  };

  const handleCloseModal = () => {
    setIsAddFriendModalVisible(false);
  };

  const handleFriendAdded = (friendName: string) => {
    console.log(`Added ${friendName} as friend`);
    // You could add a toast notification here
  };

  const handleViewAllFriends = () => {
    // TODO: Navigate to friends list screen
    console.log("View all friends pressed");
  };

  const handleSettings = () => {
    // TODO: Navigate to settings screen
    console.log("Settings pressed");
  };

  const handleEventPress = useCallback((event: Event) => {
    setSelectedEvent(event);
    setModalVisible(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalVisible(false);
    setSelectedEvent(null);
  }, []);

  // Filter events by selected month
  const filteredEvents = useMemo(() => {
    if (!selectedMonth) return userEvents;
    
    const monthIndex = MONTHS.indexOf(selectedMonth);
    if (monthIndex === -1) return userEvents;
    
    return userEvents.filter(event => {
      const eventDate = new Date(event.startsAt);
      return eventDate.getMonth() === monthIndex;
    });
  }, [userEvents, selectedMonth]);

  const renderFriendAvatar = (friend: Friend, index: number) => {
    const colors = [
      "#00B0FF",
      "#FF5722",
      "#4CAF50",
      "#FF9800",
      "#9C27B0",
      "#F44336",
    ];
    const backgroundColor = colors[index % colors.length];

    return (
      <View
        key={friend.id}
        className="mr-2 h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor }}
      >
        <Text className="text-sm font-semibold text-white">
          {friend.initials}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <View className="flex-row items-center justify-between px-4">
        <Text className="mb-4 text-2xl font-bold">Profile</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 p-4">
        {/* Large Avatar */}
        <View className="mb-6 items-center">
          <Avatar size={176} textSize={48} />

          <View className="mt-4 flex-row items-center justify-center gap-x-2">
            {/* Full Name */}
            <Text className="text-2xl font-semibold text-gray-800">
              {fullName}
            </Text>
            <TouchableOpacity onPress={() => router.push("/(app)/profileEdit")}>
              <Image
                source={getUiIcon("edit")}
                style={{
                  width: 24,
                  height: 24,
                  tintColor: "#333",
                }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          {/* Member Since */}
          <Text className="text-sm text-gray-500">{memberSince}</Text>
        </View>

        {/* Profile Sections */}
        <View className="space-y-1">
          {/* Notifications */}
          <TouchableOpacity
            onPress={openNotifications}
            className="flex-row items-center justify-between border-b border-gray-300 px-4 py-4"
          >
            <Text className="text-lg font-medium text-gray-800">
              Notifications
            </Text>
            <Image
              source={getUiIcon("home")}
              className="h-5 w-5"
              resizeMode="contain"
            />
          </TouchableOpacity>

          {/* Settings */}
          <TouchableOpacity
            onPress={handleSettings}
            className="flex-row items-center justify-between border-b border-gray-300 px-4 py-4"
          >
            <Text className="text-lg font-medium text-gray-800">Settings</Text>
            <Image
              source={getUiIcon("settings")}
              className="h-6 w-6"
              resizeMode="contain"
            />
          </TouchableOpacity>

          {/* Friends */}
          <View className="px-4 py-4">
            <View className="mb-3 flex-row items-center justify-between border-b border-gray-300 py-4">
              <Text className="text-lg font-medium text-gray-800">
                Friends ({friends.length})
              </Text>
              <View className="flex-row items-center gap-x-3">
                <TouchableOpacity onPress={handleAddFriend}>
                  <View className="flex-row items-center rounded-lg bg-[#00B0FF] px-3 py-1">
                    <Ionicons name="add" size={16} color="white" />
                    <Text className="ml-1 text-sm font-medium text-white">
                      ADD FRIEND
                    </Text>
                  </View>
                </TouchableOpacity>
                {friends.length > 0 && (
                  <TouchableOpacity onPress={handleViewAllFriends}>
                    <Text className="text-sm font-medium text-gray-500">
                      VIEW ALL
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {loading ? (
              <Text className="text-gray-500">Loading friends...</Text>
            ) : friends.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row">
                  {friends
                    .slice(0, 6)
                    .map((friend, index) => renderFriendAvatar(friend, index))}
                  {friends.length > 6 && (
                    <TouchableOpacity
                      onPress={handleViewAllFriends}
                      className="mr-2 h-12 w-12 items-center justify-center rounded-full bg-gray-300"
                    >
                      <Text className="text-xs text-gray-600">
                        +{friends.length - 6}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            ) : (
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-500">Currently no friends</Text>
                <TouchableOpacity
                  onPress={handleAddFriend}
                  className="h-8 w-8 items-center justify-center rounded-full bg-[#00B0FF]"
                >
                  <Ionicons name="add" size={20} color="white" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Activities */}
          <View>
            <View className="flex-row items-center justify-between border-b border-gray-300 px-4 py-4">
              <Text className="text-lg font-medium text-gray-800">
                Activities
              </Text>
            </View>
            
            {/* Month Dropdown Filter */}
            <View className="px-4 py-3">
              <TouchableOpacity
                onPress={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                className="flex-row items-center justify-between px-4 py-3"
              >
                <View className="flex-row items-center">
                  <Text className="mr-2 text-sm font-medium text-gray-800">
                    {selectedMonth}
                  </Text>
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__Home.png")}
                    className="h-4 w-4 rotate-90"
                    resizeMode="contain"
                    style={{ tintColor: "#666" }}
                  />
                </View>
               
              </TouchableOpacity>
              
              {isMonthDropdownOpen && (
                <View className="absolute left-4 right-4 top-16 z-50 rounded-lg border border-gray-200 bg-white shadow-lg">
                  <ScrollView 
                    className="max-h-48"
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled={true}
                  >
                    {MONTHS.map((month, index) => (
                      <TouchableOpacity
                        key={month}
                        onPress={() => {
                          setSelectedMonth(month);
                          setIsMonthDropdownOpen(false);
                        }}
                        className={`px-4 py-3 ${
                          selectedMonth === month ? "bg-gray-50" : ""
                        } ${index < MONTHS.length - 1 ? "border-b border-gray-100" : ""}`}
                      >
                        <Text
                          className={`text-sm ${
                            selectedMonth === month
                              ? "font-semibold text-gray-900"
                              : "font-medium text-gray-700"
                          }`}
                        >
                          {month}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Events List */}
            <View className="px-4">
              {eventsLoading ? (
                <View className="py-8">
                  <Text className="text-center text-gray-500">Loading activities...</Text>
                </View>
              ) : filteredEvents.length > 0 ? (
                <FlatList
                  data={filteredEvents}
                  keyExtractor={(item) => item.id}
                  showsVerticalScrollIndicator={false}
                  scrollEnabled={false}
                  ItemSeparatorComponent={() => <View className="h-4" />}
                  renderItem={({ item, index }) => (
                    <EventCardMain 
                      event={item} 
                      size="long"
                      onPress={() => handleEventPress(item)} 
                      borderColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                      iconColor={index % 2 === 0 ? "#00B0FF" : "#3ADE53"}
                    />
                  )}
                />
              ) : (
                <View className="py-8">
                  <Text className="text-center text-gray-500">
                    No activities found for {selectedMonth}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Add Friend Modal */}
      <AddFriendModal
        visible={isAddFriendModalVisible}
        onClose={handleCloseModal}
        onFriendAdded={handleFriendAdded}
        friends={friends}
        onRefreshFriends={loadFriends}
      />

      {/* Event Details Modal */}
      <EventDetailsModal
        visible={modalVisible}
        event={selectedEvent}
        onClose={handleModalClose}
      />
    </SafeAreaView>
  );
}
