import AddFriendModal from "@/components/AddFriendModal";
import FriendsListModal from "@/components/FriendsListModal";
import Avatar from "@/components/Avatar";
import EventCardMain from "@/components/EventCardMain";
import FacilityProfileSection, { EditableField } from "@/components/FacilityProfileSection";
import AdminAddModal from "@/components/modals/AdminAddModal";
import AmenitiesEditModal from "@/components/modals/AmenitiesEditModal";
import BasicInfoEditModal from "@/components/modals/BasicInfoEditModal";
import ContactInfoEditModal from "@/components/modals/ContactInfoEditModal";
import EquipmentEditModal from "@/components/modals/EquipmentEditModal";
import FieldTypesEditModal from "@/components/modals/FieldTypesEditModal";
import OpeningHoursEditModal from "@/components/modals/OpeningHoursEditModal";
import { useNotifications } from "@/hooks/useNotifications";
import { Event, getAllUserEvents } from "@/services/EventService";
import {
  getMembershipsForFacility,
  revokeMembership,
  type FacilityMembership,
} from "@/services/FacilityMembershipService";
import { Friend, FriendsService } from "@/services/FriendsService";
import { useCurrentUser, useIsFacility, useIsPlatformAdmin, useUserStore } from "@/stores/userStore";
import { getUiIcon } from "@/utils/icons";
import { formatTimeDisplay } from "@/utils/openingHours";
import { getUserMemberSince } from "@/utils/userHelpers";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { doc, getFirestore, updateDoc } from "@react-native-firebase/firestore";

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

/** Matches Events tab “Created Events” carousel; EventCardMain small uses width 100% of parent. */
const ACTIVITY_CARD_WIDTH = 220;
const ACTIVITY_CARD_GAP = 11;
const ACTIVITY_CARD_SNAP_INTERVAL = ACTIVITY_CARD_WIDTH + ACTIVITY_CARD_GAP;

const normalizeAmenity = (a: any): string =>
  typeof a === 'string' ? a : a?.name ?? '';

export default function ProfileScreen() {
  const { openNotifications } = useNotifications();
  const isFacility = useIsFacility();
  const isPlatformAdmin = useIsPlatformAdmin();
  const currentUser = useCurrentUser();
  
  const [fullName, setFullName] = useState<string>("");
  const [memberSince, setMemberSince] = useState<string>("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFriendsListModalVisible, setIsFriendsListModalVisible] = useState(false);
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);
  const [isAddFriendModalVisible, setIsAddFriendModalVisible] = useState(false);
  const [userEvents, setUserEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(MONTHS[new Date().getMonth()]);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [currentEventPage, setCurrentEventPage] = useState(0);
  
  // Facility-specific modal states
  const [basicInfoModalVisible, setBasicInfoModalVisible] = useState(false);
  const [contactInfoModalVisible, setContactInfoModalVisible] = useState(false);
  const [openingHoursModalVisible, setOpeningHoursModalVisible] = useState(false);
  const [fieldTypesModalVisible, setFieldTypesModalVisible] = useState(false);
  const [amenitiesModalVisible, setAmenitiesModalVisible] = useState(false);
  const [equipmentModalVisible, setEquipmentModalVisible] = useState(false);
  const [adminModalVisible, setAdminModalVisible] = useState(false);
  
  // Facility sections expanded states
  const [basicInfoExpanded, setBasicInfoExpanded] = useState(false);
  const [contactInfoExpanded, setContactInfoExpanded] = useState(false);
  const [openingHoursExpanded, setOpeningHoursExpanded] = useState(false);
  const [fieldTypesExpanded, setFieldTypesExpanded] = useState(false);
  const [amenitiesExpanded, setAmenitiesExpanded] = useState(false);
  const [equipmentExpanded, setEquipmentExpanded] = useState(false);
  const [adminsExpanded, setAdminsExpanded] = useState(false);
  const [facilityMemberships, setFacilityMemberships] = useState<FacilityMembership[]>([]);
  const [membershipsLoading, setMembershipsLoading] = useState(false);
  
  // Equipment inline editing state
  const [editingEquipmentIndex, setEditingEquipmentIndex] = useState<number | null>(null);
  const [editingField, setEditingField] = useState<'cost' | 'quantity' | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');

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

  const handleFriendAdded = (_friendName: string) => {
    // Toast notification can be added here
  };

  const handleViewAllFriends = () => {
    setIsFriendsListModalVisible(true);
  };

  const handleCloseFriendsModal = () => {
    setIsFriendsListModalVisible(false);
  };

  const handleConfirmRemoveFriend = async (friendId: string): Promise<void> => {
    const previous = friends;
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    setRemovingFriendId(friendId);
    try {
      await friendsService.removeFriend(friendId);
    } catch (error) {
      console.error("Error removing friend:", error);
      setFriends(previous);
      const msg =
        error instanceof Error
          ? error.message
          : "Could not remove friend. Please try again.";
      Alert.alert("Remove friend", msg);
      setRemovingFriendId(null);
      return;
    }
    try {
      await loadFriends();
    } catch (e) {
      console.error("Error refreshing friends after remove:", e);
    } finally {
      setRemovingFriendId(null);
    }
  };

  const loadFacilityMemberships = useCallback(async () => {
    if (!currentUser?.id || !isFacility) return;
    setMembershipsLoading(true);
    try {
      const memberships = await getMembershipsForFacility(currentUser.id);
      setFacilityMemberships(memberships);
    } catch (error) {
      console.error("Error loading facility memberships:", error);
    } finally {
      setMembershipsLoading(false);
    }
  }, [currentUser?.id, isFacility]);

  useEffect(() => {
    if (isFacility) {
      void loadFacilityMemberships();
    }
  }, [isFacility, loadFacilityMemberships]);

  const handleRevokeAdmin = useCallback(
    (membership: FacilityMembership) => {
      Alert.alert(
        "Remove admin",
        `Remove ${membership.userDisplayName} as an admin?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () => {
              void (async () => {
                try {
                  await revokeMembership(membership.id);
                  await loadFacilityMemberships();
                } catch (error) {
                  Alert.alert(
                    "Error",
                    error instanceof Error
                      ? error.message
                      : "Failed to remove admin."
                  );
                }
              })();
            },
          },
        ]
      );
    },
    [loadFacilityMemberships]
  );

  const excludedAdminUserIds = useMemo(
    () => facilityMemberships.map((m) => m.userId),
    [facilityMemberships]
  );

  const handleSettings = () => {
    if (isPlatformAdmin) {
      router.push("/(app)/(admin)/(settings)");
    } else {
      router.push("/(app)/(tabs)/(settings)");
    }
  };

  const handleEventPress = useCallback((event: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: event.id } });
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

  // Equipment update handlers
  const updateEquipmentInFirestore = async (updatedEquipment: any[]) => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        Alert.alert("Error", "No authenticated user found");
        return;
      }

      const db = getFirestore();
      await updateDoc(doc(db, "users", user.uid), {
        equipment: updatedEquipment,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);
    } catch (error) {
      console.error("Error updating equipment:", error);
      Alert.alert("Error", "Failed to update equipment. Please try again.");
    }
  };

  const handleEquipmentCostChange = async (index: number, delta: number) => {
    if (!currentUser?.equipment) return;
    
    const updated = [...currentUser.equipment];
    updated[index].cost = Math.max(0, updated[index].cost + delta);
    await updateEquipmentInFirestore(updated);
  };

  const handleEquipmentQuantityChange = async (index: number, delta: number) => {
    if (!currentUser?.equipment) return;
    
    const updated = [...currentUser.equipment];
    updated[index].quantity = Math.max(0, updated[index].quantity + delta);
    await updateEquipmentInFirestore(updated);
  };

  const handleStartEditing = (index: number, field: 'cost' | 'quantity') => {
    if (!currentUser?.equipment) return;
    
    setEditingEquipmentIndex(index);
    setEditingField(field);
    setEditingValue(
      field === 'cost' 
        ? currentUser.equipment[index].cost.toString()
        : currentUser.equipment[index].quantity.toString()
    );
  };

  const handleFinishEditing = async () => {
    if (editingEquipmentIndex === null || !editingField || !currentUser?.equipment) return;

    const updated = [...currentUser.equipment];
    const numValue = parseFloat(editingValue);
    
    if (isNaN(numValue) || numValue < 0) {
      // Reset to original value if invalid
      setEditingEquipmentIndex(null);
      setEditingField(null);
      setEditingValue('');
      return;
    }

    if (editingField === 'cost') {
      updated[editingEquipmentIndex].cost = numValue;
    } else {
      updated[editingEquipmentIndex].quantity = Math.floor(numValue);
    }

    await updateEquipmentInFirestore(updated);
    
    setEditingEquipmentIndex(null);
    setEditingField(null);
    setEditingValue('');
  };

  const handleDeleteEquipment = async (index: number) => {
    if (!currentUser?.equipment) return;
    const equipment = currentUser.equipment;

    Alert.alert(
      "Delete Equipment",
      "Are you sure you want to delete this equipment item?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updated = equipment.filter((_, i) => i !== index);
            await updateEquipmentInFirestore(updated);
          },
        },
      ]
    );
  };

  // Render facility profile
  const renderFacilityProfile = () => (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pt-2 pb-2">
        <Text style={{ fontFamily: 'Inter-Bold', fontWeight: '700', fontSize: 24, color: '#000000' }}>
          Profile
        </Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="close" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Avatar Section */}
        <View className="items-center" style={{ marginTop: 16, marginBottom: 24 }}>
          {/* Large Avatar - 128px as per Figma */}
          <Avatar size={128} textSize={55} />

          {/* Facility Name with Edit Icon */}
          <View className="flex-row items-center justify-center mt-4" style={{ gap: 8 }}>
            <Image
              source={require("@/assets/images/icons/sports/Runbout_Icons__hockey.png")}
              style={{ width: 16, height: 14, tintColor: '#00B0FF' }}
              resizeMode="contain"
            />
            <Text style={{ 
              fontFamily: 'Inter-Bold', 
              fontWeight: '700', 
              fontSize: 20, 
              color: '#000000',
              textAlign: 'center'
            }}>
              {currentUser?.facilityName || fullName}
            </Text>
            <TouchableOpacity 
              onPress={() => setBasicInfoModalVisible(true)} 
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Image
                source={getUiIcon("edit")}
                style={{ width: 11, height: 11, tintColor: "#000000" }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          {/* Member Since */}
          <Text style={{ 
            fontFamily: 'Inter', 
            fontWeight: '400', 
            fontSize: 10, 
            color: '#000000',
            textAlign: 'center',
            marginTop: 4
          }}>
            {memberSince}
          </Text>
        </View>

        {/* Profile Sections */}
        <View style={{ marginTop: 16 }}>
          {/* Basic Info Section */}
          <FacilityProfileSection
            title="Basic Info"
            isExpanded={basicInfoExpanded}
            onToggle={() => setBasicInfoExpanded(!basicInfoExpanded)}
          >
            <EditableField
              label="Facility Name"
              value={currentUser?.facilityName}
              onEdit={() => setBasicInfoModalVisible(true)}
            />
            <EditableField
              label="Facility Type"
              value={currentUser?.facilityType}
              onEdit={() => setBasicInfoModalVisible(true)}
            />
            <EditableField
              label="Description"
              value={currentUser?.description || "No description provided"}
              onEdit={() => setBasicInfoModalVisible(true)}
              multiline
            />
          </FacilityProfileSection>

          {/* Contact Info Section */}
          <FacilityProfileSection
            title="Contact Info"
            isExpanded={contactInfoExpanded}
            onToggle={() => setContactInfoExpanded(!contactInfoExpanded)}
          >
            <EditableField
              label="Contact Person"
              value={currentUser?.primaryContact}
              onEdit={() => setContactInfoModalVisible(true)}
            />
            <EditableField
              label="Phone"
              value={currentUser?.phone}
              onEdit={() => setContactInfoModalVisible(true)}
            />
            <EditableField
              label="Email"
              value={currentUser?.email}
              onEdit={() => setContactInfoModalVisible(true)}
            />
          </FacilityProfileSection>

          {/* Opening Hours Section */}
          <FacilityProfileSection
            title="Opening Hours"
            isExpanded={openingHoursExpanded}
            onToggle={() => setOpeningHoursExpanded(!openingHoursExpanded)}
          >
            <View>
              {currentUser?.openingHours && Object.keys(currentUser.openingHours).length > 0 ? (
                Object.entries(currentUser.openingHours).map(([day, schedule]: [string, any], index) => (
                  <View 
                    key={day} 
                    className="flex-row justify-between items-center"
                    style={{ paddingVertical: 8 }}
                  >
                    <Text style={{ 
                      fontFamily: 'Inter', 
                      fontWeight: '500', 
                      fontSize: 14, 
                      color: '#000000' 
                    }}>
                      {day}
                    </Text>
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <Text style={{ 
                        fontFamily: 'Inter', 
                        fontWeight: '400', 
                        fontSize: 14, 
                        color: '#000000' 
                      }}>
                        {schedule.isOpen
                          ? `${formatTimeDisplay(schedule.openTime)} - ${formatTimeDisplay(schedule.closeTime)}`
                          : "Closed"}
                      </Text>
                      <TouchableOpacity 
                        onPress={() => setOpeningHoursModalVisible(true)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Image
                          source={getUiIcon("edit")}
                          style={{ width: 11, height: 11, tintColor: "#000000" }}
                          resizeMode="contain"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              ) : (
                <View className="flex-row justify-between items-center">
                  <Text style={{ 
                    fontFamily: 'Inter', 
                    fontWeight: '400', 
                    fontSize: 14, 
                    color: '#6B7280' 
                  }}>
                    No hours set
                  </Text>
                  <TouchableOpacity 
                    onPress={() => setOpeningHoursModalVisible(true)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Image
                      source={getUiIcon("edit")}
                      style={{ width: 11, height: 11, tintColor: "#000000" }}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </FacilityProfileSection>

          {/* Field Types Section */}
          <FacilityProfileSection
            title="Field Types"
            isExpanded={fieldTypesExpanded}
            onToggle={() => setFieldTypesExpanded(!fieldTypesExpanded)}
          >
            <View>
              {currentUser?.fieldTypes && currentUser.fieldTypes.length > 0 ? (
                currentUser.fieldTypes.map((fieldType, index) => (
                  <View
                    key={index}
                    className="flex-row items-center justify-between"
                    style={{ paddingVertical: 6 }}
                  >
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <View style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: '#00B0FF'
                      }} />
                      <Text style={{
                        fontFamily: 'Inter',
                        fontWeight: '400',
                        fontSize: 14,
                        color: '#000000'
                      }}>
                        {fieldType?.name} {fieldType?.quantity ? `(${fieldType.quantity})` : ""}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setFieldTypesModalVisible(true)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Image
                        source={getUiIcon("edit")}
                        style={{ width: 11, height: 11, tintColor: "#000000" }}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View className="flex-row justify-between items-center">
                  <Text style={{
                    fontFamily: 'Inter',
                    fontWeight: '400',
                    fontSize: 14,
                    color: '#6B7280'
                  }}>
                    No field types added
                  </Text>
                  <TouchableOpacity
                    onPress={() => setFieldTypesModalVisible(true)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Image
                      source={getUiIcon("edit")}
                      style={{ width: 11, height: 11, tintColor: "#000000" }}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </FacilityProfileSection>

          {/* Amenities Section */}
          <FacilityProfileSection
            title="Amenities"
            isExpanded={amenitiesExpanded}
            onToggle={() => setAmenitiesExpanded(!amenitiesExpanded)}
          >
            <View>
              {currentUser?.amenities && currentUser.amenities.length > 0 ? (
                currentUser.amenities.map((amenity, index) => (
                  <View 
                    key={index} 
                    className="flex-row items-center justify-between"
                    style={{ paddingVertical: 6 }}
                  >
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <View style={{ 
                        width: 6, 
                        height: 6, 
                        borderRadius: 3, 
                        backgroundColor: '#00B0FF' 
                      }} />
                      <Text style={{ 
                        fontFamily: 'Inter', 
                        fontWeight: '400', 
                        fontSize: 14, 
                        color: '#000000' 
                      }}>
                        {normalizeAmenity(amenity)}
                      </Text>
                    </View>
                    <TouchableOpacity 
                      onPress={() => setAmenitiesModalVisible(true)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Image
                        source={getUiIcon("edit")}
                        style={{ width: 11, height: 11, tintColor: "#000000" }}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View className="flex-row justify-between items-center">
                  <Text style={{ 
                    fontFamily: 'Inter', 
                    fontWeight: '400', 
                    fontSize: 14, 
                    color: '#6B7280' 
                  }}>
                    No amenities added
                  </Text>
                  <TouchableOpacity 
                    onPress={() => setAmenitiesModalVisible(true)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Image
                      source={getUiIcon("edit")}
                      style={{ width: 11, height: 11, tintColor: "#000000" }}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </FacilityProfileSection>

          {/* Equipment Rentals & Costs Section */}
          <FacilityProfileSection
            title="Equipment Rentals & Costs"
            isExpanded={equipmentExpanded}
            onToggle={() => setEquipmentExpanded(!equipmentExpanded)}
          >
            <View>
              {/* Add Equipment Button */}
              <TouchableOpacity
                onPress={() => setEquipmentModalVisible(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#00B0FF',
                  borderRadius: 8,
                  paddingVertical: 8,
                  marginBottom: 12,
                }}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 12, color: '#FFFFFF', marginLeft: 4 }}>
                  Add Equipment
                </Text>
              </TouchableOpacity>

              {currentUser?.equipment && currentUser.equipment.length > 0 ? (
                currentUser.equipment.map((item, index) => (
                  <View key={index}>
                    {index > 0 && (
                      <View style={{ height: 1, backgroundColor: '#EBEFF2', width: 300, marginVertical: 2 }} />
                    )}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#FFFFFF',
                        borderRadius: 10,
                        height: 30,
                        paddingLeft: 12,
                        paddingRight: 12,
                      }}
                    >
                      {/* Equipment Name with Edit Icon */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, maxWidth: 140 }}>
                        <Text 
                          style={{ 
                            fontFamily: 'Inter', 
                            fontWeight: '400',
                            fontSize: 14, 
                            color: '#000000',
                          }}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <TouchableOpacity 
                          onPress={() => setEquipmentModalVisible(true)}
                          style={{ marginLeft: 6 }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Image
                            source={getUiIcon("edit")}
                            style={{ width: 11, height: 11, tintColor: "#000000" }}
                            resizeMode="contain"
                          />
                        </TouchableOpacity>
                      </View>

                      {/* Cost Controls */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' }}>
                        <TouchableOpacity
                          onPress={() => handleEquipmentCostChange(index, -1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ fontFamily: 'Inter', fontSize: 11, color: '#000000' }}>-</Text>
                        </TouchableOpacity>
                        
                        {editingEquipmentIndex === index && editingField === 'cost' ? (
                          <TextInput
                            value={editingValue}
                            onChangeText={setEditingValue}
                            onBlur={handleFinishEditing}
                            onSubmitEditing={handleFinishEditing}
                            keyboardType="numeric"
                            autoFocus
                            style={{ 
                              fontFamily: 'Inter', 
                              fontSize: 14, 
                              color: '#000000',
                              textAlign: 'center',
                              minWidth: 40,
                              marginHorizontal: 4,
                            }}
                          />
                        ) : (
                          <TouchableOpacity
                            onPress={() => handleStartEditing(index, 'cost')}
                            style={{ minWidth: 40, marginHorizontal: 4 }}
                          >
                            <Text style={{ 
                              fontFamily: 'Inter', 
                              fontSize: 14, 
                              color: '#000000',
                              textAlign: 'center',
                            }}>
                              ${item.cost}
                            </Text>
                          </TouchableOpacity>
                        )}
                        
                        <TouchableOpacity
                          onPress={() => handleEquipmentCostChange(index, 1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ fontFamily: 'Inter', fontSize: 11, color: '#000000' }}>+</Text>
                        </TouchableOpacity>
                      </View>

                      {/* Quantity Controls */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 16 }}>
                        <TouchableOpacity
                          onPress={() => handleEquipmentQuantityChange(index, -1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ fontFamily: 'Inter', fontSize: 11, color: '#000000' }}>-</Text>
                        </TouchableOpacity>
                        
                        {editingEquipmentIndex === index && editingField === 'quantity' ? (
                          <TextInput
                            value={editingValue}
                            onChangeText={setEditingValue}
                            onBlur={handleFinishEditing}
                            onSubmitEditing={handleFinishEditing}
                            keyboardType="numeric"
                            autoFocus
                            style={{ 
                              fontFamily: 'Inter', 
                              fontSize: 14, 
                              color: '#000000',
                              textAlign: 'center',
                              minWidth: 30,
                              marginHorizontal: 4,
                            }}
                          />
                        ) : (
                          <TouchableOpacity
                            onPress={() => handleStartEditing(index, 'quantity')}
                            style={{ minWidth: 30, marginHorizontal: 4 }}
                          >
                            <Text style={{ 
                              fontFamily: 'Inter', 
                              fontSize: 14, 
                              color: '#000000',
                              textAlign: 'center',
                            }}>
                              {item.quantity}
                            </Text>
                          </TouchableOpacity>
                        )}
                        
                        <TouchableOpacity
                          onPress={() => handleEquipmentQuantityChange(index, 1)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ fontFamily: 'Inter', fontSize: 11, color: '#000000' }}>+</Text>
                        </TouchableOpacity>
                      </View>

                      {/* Delete Button */}
                      <TouchableOpacity
                        onPress={() => handleDeleteEquipment(index)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{ marginLeft: 12 }}
                      >
                        <View
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 7,
                            backgroundColor: '#DE3A3A',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="close" size={10} color="#FFFFFF" />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={{ 
                  fontFamily: 'Inter', 
                  fontWeight: '400', 
                  fontSize: 14, 
                  color: '#6B7280' 
                }}>
                  No equipment added
                </Text>
              )}
            </View>
          </FacilityProfileSection>

          {/* Admins Section */}
          <FacilityProfileSection
            title="Admins"
            isExpanded={adminsExpanded}
            onToggle={() => setAdminsExpanded(!adminsExpanded)}
          >
            <View>
              {/* Add Admin Button */}
              <TouchableOpacity
                onPress={() => setAdminModalVisible(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#00B0FF',
                  borderRadius: 8,
                  paddingVertical: 8,
                  marginBottom: 12,
                }}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 12, color: '#FFFFFF', marginLeft: 4 }}>
                  Add Admin
                </Text>
              </TouchableOpacity>

              {membershipsLoading ? (
                <Text style={{
                  fontFamily: 'Inter',
                  fontWeight: '400',
                  fontSize: 14,
                  color: '#6B7280'
                }}>
                  Loading admins...
                </Text>
              ) : facilityMemberships.length > 0 ? (
                facilityMemberships.map((membership) => {
                  const initials = membership.userDisplayName
                    .split(/\s+/)
                    .map((p) => p.charAt(0))
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || 'AD';

                  return (
                    <View
                      key={membership.id}
                      className="flex-row items-center justify-between"
                      style={{ paddingVertical: 8 }}
                    >
                      <View className="flex-row items-center" style={{ gap: 12 }}>
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: '#00B0FF',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{
                            fontFamily: 'Inter-Bold',
                            fontSize: 12,
                            color: '#FFFFFF',
                          }}>
                            {initials}
                          </Text>
                        </View>
                        <View>
                          <Text style={{
                            fontFamily: 'Inter',
                            fontWeight: '500',
                            fontSize: 14,
                            color: '#000000',
                          }}>
                            {membership.userDisplayName}
                          </Text>
                          <Text style={{
                            fontFamily: 'Inter',
                            fontWeight: '400',
                            fontSize: 10,
                            color: '#6B7280',
                          }}>
                            {membership.userEmail || 'No email'}
                          </Text>
                          <Text style={{
                            fontFamily: 'Inter',
                            fontWeight: '500',
                            fontSize: 10,
                            color: membership.status === 'active' ? '#3ADE53' : '#F59E0B',
                            marginTop: 2,
                          }}>
                            {membership.status === 'active' ? 'Active' : 'Pending invite'}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleRevokeAdmin(membership)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 6,
                          backgroundColor: '#FEE2E2',
                        }}
                      >
                        <Text style={{
                          fontFamily: 'Inter-SemiBold',
                          fontSize: 11,
                          color: '#EF4444',
                        }}>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              ) : (
                <Text style={{
                  fontFamily: 'Inter',
                  fontWeight: '400',
                  fontSize: 14,
                  color: '#6B7280'
                }}>
                  No admins added yet
                </Text>
              )}
            </View>
          </FacilityProfileSection>
        </View>

        {/* Bottom padding for scroll */}
        <View style={{ height: 40 }} />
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
      <FieldTypesEditModal
        visible={fieldTypesModalVisible}
        onClose={() => setFieldTypesModalVisible(false)}
        initialData={currentUser?.fieldTypes ?? []}
      />
      <AmenitiesEditModal
        visible={amenitiesModalVisible}
        onClose={() => setAmenitiesModalVisible(false)}
        initialData={currentUser?.amenities ?? []}
      />
      <EquipmentEditModal
        visible={equipmentModalVisible}
        onClose={() => setEquipmentModalVisible(false)}
        initialData={currentUser?.equipment}
      />
      <AdminAddModal
        visible={adminModalVisible}
        onClose={() => setAdminModalVisible(false)}
        excludedUserIds={excludedAdminUserIds}
        onInviteSent={() => void loadFacilityMemberships()}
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
                    pagingEnabled={false}
                    snapToInterval={ACTIVITY_CARD_SNAP_INTERVAL}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    contentContainerStyle={{ paddingHorizontal: 16 }}
                    ItemSeparatorComponent={() => (
                      <View style={{ width: ACTIVITY_CARD_GAP }} />
                    )}
                    onScroll={(event) => {
                      const pageIndex = Math.round(
                        event.nativeEvent.contentOffset.x /
                          ACTIVITY_CARD_SNAP_INTERVAL
                      );
                      setCurrentEventPage(pageIndex);
                    }}
                    scrollEventThrottle={16}
                    renderItem={({ item, index }) => (
                      <View style={{ width: ACTIVITY_CARD_WIDTH }}>
                        <EventCardMain
                          event={item}
                          size="small"
                          index={index}
                          onPress={handleEventPress}
                        />
                      </View>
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

      <FriendsListModal
        visible={isFriendsListModalVisible}
        onClose={handleCloseFriendsModal}
        friends={friends}
        removingFriendId={removingFriendId}
        onConfirmRemoveFriend={handleConfirmRemoveFriend}
      />

      {/* Add Friend Modal */}
      <AddFriendModal
        visible={isAddFriendModalVisible}
        onClose={handleCloseModal}
        onFriendAdded={handleFriendAdded}
        friends={friends}
        onRefreshFriends={loadFriends}
      />

    </SafeAreaView>
  );
}
