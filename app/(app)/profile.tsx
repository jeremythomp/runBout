import AddFriendModal from "@/components/AddFriendModal";
import Avatar from "@/components/Avatar";
import EventCardMain from "@/components/EventCardMain";
import EventDetailsModal from "@/components/EventDetailsModal";
import FacilityProfileSection from "@/components/FacilityProfileSection";
import AmenitiesEditModal from "@/components/modals/AmenitiesEditModal";
import BasicInfoEditModal from "@/components/modals/BasicInfoEditModal";
import ContactInfoEditModal from "@/components/modals/ContactInfoEditModal";
import EquipmentEditModal from "@/components/modals/EquipmentEditModal";
import OpeningHoursEditModal from "@/components/modals/OpeningHoursEditModal";
import { useNotifications } from "@/hooks/useNotifications";
import { Event, getAllUserEvents } from "@/services/EventService";
import { Friend, FriendsService } from "@/services/FriendsService";
import { useCurrentUser, useIsFacility, useUserStore } from "@/stores/userStore";
import { getUiIcon } from "@/utils/icons";
import { getUserMemberSince } from "@/utils/userHelpers";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Image, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

export default function ProfileScreen() {
  const { openNotifications } = useNotifications();
  const isFacility = useIsFacility();
  const currentUser = useCurrentUser();
  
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
  const [currentEventPage, setCurrentEventPage] = useState(0);
  
  // Facility-specific modal states
  const [basicInfoModalVisible, setBasicInfoModalVisible] = useState(false);
  const [contactInfoModalVisible, setContactInfoModalVisible] = useState(false);
  const [openingHoursModalVisible, setOpeningHoursModalVisible] = useState(false);
  const [amenitiesModalVisible, setAmenitiesModalVisible] = useState(false);
  const [equipmentModalVisible, setEquipmentModalVisible] = useState(false);
  
  // Facility sections expanded states
  const [basicInfoExpanded, setBasicInfoExpanded] = useState(false);
  const [contactInfoExpanded, setContactInfoExpanded] = useState(false);
  const [openingHoursExpanded, setOpeningHoursExpanded] = useState(false);
  const [amenitiesExpanded, setAmenitiesExpanded] = useState(false);
  const [equipmentExpanded, setEquipmentExpanded] = useState(false);

  const friendsService = useMemo(() => new FriendsService(), []);
  
  // Import loadCurrentUser from store
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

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

    // Load current user data from store (to get isFacility and other fields)
    loadCurrentUser();
    
    // Load friends data and user events
    loadFriends();
    loadUserEvents();
  }, [loadFriends, loadUserEvents, loadCurrentUser]);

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
    router.push("/(app)/(tabs)/(settings)");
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

  // Reset pagination when month changes
  useEffect(() => {
    setCurrentEventPage(0);
  }, [selectedMonth]);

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

  // Render facility profile
  const renderFacilityProfile = () => (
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
            {/* Facility Name */}
            <Text className="text-2xl font-semibold text-gray-800">
              {currentUser?.facilityName || fullName}
            </Text>
          </View>

          {/* Member Since */}
          <Text className="text-sm text-gray-500">{memberSince}</Text>
        </View>

        {/* Profile Sections */}
        <View className="space-y-1">
          {/* Basic Info Section */}
          <FacilityProfileSection
            title="Basic Info"
            isExpanded={basicInfoExpanded}
            onToggle={() => setBasicInfoExpanded(!basicInfoExpanded)}
            onEdit={() => setBasicInfoModalVisible(true)}
          >
            <View className="space-y-3">
              <View>
                <Text className="text-xs font-bold text-gray-700">Facility Name</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.facilityName || "Not set"}
                </Text>
              </View>
              <View>
                <Text className="text-xs font-bold text-gray-700">Facility Type</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.facilityType || "Not set"}
                </Text>
              </View>
              <View>
                <Text className="text-xs font-bold text-gray-700">Description</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.description || "No description provided"}
                </Text>
              </View>
            </View>
          </FacilityProfileSection>

          {/* Contact Info Section */}
          <FacilityProfileSection
            title="Contact Info"
            isExpanded={contactInfoExpanded}
            onToggle={() => setContactInfoExpanded(!contactInfoExpanded)}
            onEdit={() => setContactInfoModalVisible(true)}
          >
            <View className="space-y-3">
              <View>
                <Text className="text-xs font-bold text-gray-700">Contact Person</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.primaryContact || "Not set"}
                </Text>
              </View>
              <View>
                <Text className="text-xs font-bold text-gray-700">Phone</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.phone || "Not set"}
                </Text>
              </View>
              <View>
                <Text className="text-xs font-bold text-gray-700">Email</Text>
                <Text className="mt-1 text-sm text-gray-800">
                  {currentUser?.email || "Not set"}
                </Text>
              </View>
            </View>
          </FacilityProfileSection>

          {/* Opening Hours Section */}
          <FacilityProfileSection
            title="Opening Hours"
            isExpanded={openingHoursExpanded}
            onToggle={() => setOpeningHoursExpanded(!openingHoursExpanded)}
            onEdit={() => setOpeningHoursModalVisible(true)}
          >
            <View className="space-y-2">
              {currentUser?.openingHours && Object.keys(currentUser.openingHours).length > 0 ? (
                Object.entries(currentUser.openingHours).map(([day, schedule]: [string, any]) => (
                  <View key={day} className="flex-row justify-between py-2">
                    <Text className="text-sm font-medium text-gray-700">{day}</Text>
                    <Text className="text-sm text-gray-600">
                      {schedule.isOpen
                        ? `${schedule.openTime} - ${schedule.closeTime}`
                        : "Closed"}
                    </Text>
                  </View>
                ))
              ) : (
                <Text className="text-sm text-gray-500">No hours set</Text>
              )}
            </View>
          </FacilityProfileSection>

          {/* Amenities Section */}
          <FacilityProfileSection
            title="Amenities"
            isExpanded={amenitiesExpanded}
            onToggle={() => setAmenitiesExpanded(!amenitiesExpanded)}
            onEdit={() => setAmenitiesModalVisible(true)}
          >
            <View className="space-y-2">
              {currentUser?.amenities && currentUser.amenities.length > 0 ? (
                currentUser.amenities.map((amenity, index) => (
                  <View key={index} className="flex-row items-center py-1">
                    <View className="mr-2 h-2 w-2 rounded-full bg-[#00B0FF]" />
                    <Text className="text-sm text-gray-800">{amenity}</Text>
                  </View>
                ))
              ) : (
                <Text className="text-sm text-gray-500">No amenities added</Text>
              )}
            </View>
          </FacilityProfileSection>

          {/* Equipment Rentals Section */}
          <FacilityProfileSection
            title="Equipment Rentals & Costs"
            isExpanded={equipmentExpanded}
            onToggle={() => setEquipmentExpanded(!equipmentExpanded)}
            onEdit={() => setEquipmentModalVisible(true)}
          >
            <View className="space-y-3">
              {currentUser?.equipment && currentUser.equipment.length > 0 ? (
                currentUser.equipment.map((item, index) => (
                  <View
                    key={index}
                    className="flex-row items-center justify-between rounded-lg border border-gray-200 bg-white p-3"
                  >
                    <View className="flex-1">
                      <Text className="text-sm font-medium text-gray-800">{item.name}</Text>
                      <Text className="mt-1 text-xs text-gray-600">Qty: {item.quantity}</Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-base font-bold text-gray-800">${item.cost}</Text>
                      <View
                        className={`mt-1 rounded-full px-2 py-1 ${
                          item.available ? "bg-green-100" : "bg-red-100"
                        }`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            item.available ? "text-green-700" : "text-red-700"
                          }`}
                        >
                          {item.available ? "Available" : "Unavailable"}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))
              ) : (
                <Text className="text-sm text-gray-500">No equipment added</Text>
              )}
            </View>
          </FacilityProfileSection>
        </View>
      </ScrollView>

      {/* Modals */}
      <BasicInfoEditModal
        visible={basicInfoModalVisible}
        onClose={() => setBasicInfoModalVisible(false)}
        initialData={{
          facilityName: currentUser?.facilityName || "",
          facilityType: currentUser?.facilityType || "",
          description: currentUser?.description || "",
        }}
      />
      <ContactInfoEditModal
        visible={contactInfoModalVisible}
        onClose={() => setContactInfoModalVisible(false)}
        initialData={{
          primaryContact: currentUser?.primaryContact || "",
          phone: currentUser?.phone || "",
          email: currentUser?.email || "",
        }}
      />
      <OpeningHoursEditModal
        visible={openingHoursModalVisible}
        onClose={() => setOpeningHoursModalVisible(false)}
        initialData={currentUser?.openingHours}
      />
      <AmenitiesEditModal
        visible={amenitiesModalVisible}
        onClose={() => setAmenitiesModalVisible(false)}
        initialData={currentUser?.amenities}
      />
      <EquipmentEditModal
        visible={equipmentModalVisible}
        onClose={() => setEquipmentModalVisible(false)}
        initialData={currentUser?.equipment}
      />
    </SafeAreaView>
  );

  // Render based on user type
  if (isFacility) {
    return renderFacilityProfile();
  }

  // Individual user profile (original)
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
                className="flex-row items-center px-4 py-1"
              >
                <Text 
                  className="mr-1.5 text-[10px] font-bold"
                  style={{ 
                    color: '#626670',
                    letterSpacing: 0.8  // 8% of 10px
                  }}
                >
                  {selectedMonth}
                </Text>
                <Ionicons 
                  name="chevron-down" 
                  size={9} 
                  color="#626670"
                />
              </TouchableOpacity>
            </View>

            {/* Month Dropdown Modal */}
            <Modal
              visible={isMonthDropdownOpen}
              transparent={true}
              animationType="fade"
              onRequestClose={() => setIsMonthDropdownOpen(false)}
            >
              <TouchableOpacity 
                style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
                activeOpacity={1}
                onPress={() => setIsMonthDropdownOpen(false)}
              >
                <View className="flex-1 items-center justify-center px-4">
                  <TouchableOpacity 
                    activeOpacity={1}
                    className="w-full max-w-xs rounded-lg border border-gray-200 bg-white shadow-lg"
                    style={{ maxHeight: 400 }}
                  >
                    <ScrollView 
                      showsVerticalScrollIndicator={true}
                      bounces={false}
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
                            className={`text-[10px] ${
                              selectedMonth === month
                                ? "font-bold text-gray-900"
                                : "font-semibold text-gray-700"
                            }`}
                            style={{ 
                              letterSpacing: selectedMonth === month ? 0.8 : 0.5
                            }}
                          >
                            {month}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            </Modal>

            {/* Events List - Horizontal Scroll */}
            <View>
              {eventsLoading ? (
                <View className="py-8">
                  <Text className="text-center text-gray-500">Loading activities...</Text>
                </View>
              ) : filteredEvents.length > 0 ? (
                <View>
                  <FlatList
                    data={filteredEvents}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    pagingEnabled
                    snapToInterval={231}
                    decelerationRate="fast"
                    contentContainerStyle={{ paddingHorizontal: 16 }}
                    ItemSeparatorComponent={() => <View style={{ width: 11 }} />}
                    onScroll={(event) => {
                      const pageIndex = Math.round(
                        event.nativeEvent.contentOffset.x / 231
                      );
                      setCurrentEventPage(pageIndex);
                    }}
                    scrollEventThrottle={16}
                    renderItem={({ item, index }) => (
                      <EventCardMain 
                        event={item} 
                        size="small"
                        index={index}
                        onPress={() => handleEventPress(item)} 
                      />
                    )}
                  />
                  
                  {/* Pagination Dots */}
                  {filteredEvents.length > 1 && (
                    <View className="mt-4 flex-row items-center justify-center" style={{ gap: 7 }}>
                      {filteredEvents.map((_, index) => (
                        <View
                          key={index}
                          className="rounded-full"
                          style={{
                            width: 7,
                            height: 7,
                            backgroundColor: currentEventPage === index ? '#626670' : '#9D9D9D',
                          }}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <View className="py-8 px-4">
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
