import { useNotifications } from "@/hooks/useNotifications";
import { useUserWelcome } from "@/hooks/useUserWelcome";
import { Friend, FriendsService } from "@/services/FriendsService";
import { getUserMemberSince } from "@/utils/userHelpers";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { initials } = useUserWelcome();
  const { openNotifications } = useNotifications();
  const [fullName, setFullName] = useState<string>("");
  const [memberSince, setMemberSince] = useState<string>("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);

  const friendsService = new FriendsService();

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user?.displayName) {
      setFullName(user.displayName);
    }
    
    // Get member since date using helper function
    setMemberSince(getUserMemberSince(user));
    
    // Load friends data
    loadFriends();
  }, []);

  const loadFriends = async () => {
    try {
      const friendsData = await friendsService.getFriends();
      setFriends(friendsData);
    } catch (error) {
      console.error("Error loading friends:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = () => {
    // TODO: Navigate to add friend screen/modal
    console.log("Add friend pressed");
  };

  const handleViewAllFriends = () => {
    // TODO: Navigate to friends list screen
    console.log("View all friends pressed");
  };

  const handleSettings = () => {
    // TODO: Navigate to settings screen
    console.log("Settings pressed");
  };

  const renderFriendAvatar = (friend: Friend, index: number) => {
    const colors = ['#00B0FF', '#FF5722', '#4CAF50', '#FF9800', '#9C27B0', '#F44336'];
    const backgroundColor = colors[index % colors.length];
    
    return (
      <View
        key={friend.id}
        className="mr-2 h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor }}
      >
        <Text className="text-sm font-semibold text-white">{friend.initials}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-4">
        <Text className="mb-4 text-2xl font-bold">Profile</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="black" />
        </TouchableOpacity>
      </View>
      
      <ScrollView className="flex-1 p-4">
        {/* Large Avatar */}
        <View className="mb-6 items-center">
          <View className="h-44 w-44 items-center justify-center rounded-full bg-[#00B0FF]">
            <Text className="text-6xl font-bold text-white">{initials}</Text>
          </View>

          <View className="mt-4 flex-row items-center justify-center gap-x-2">
            {/* Full Name */}
            <Text className="text-2xl font-semibold text-gray-800">
              {fullName}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(app)/profileEdit')}>
              <Image
                className="h-6 w-6" 
                resizeMode="contain"
                source={require("@/assets/images/icons/sports/Runbout_Icons__Edit.png")}
              />
            </TouchableOpacity>
          </View>

          {/* Member Since */}
          <Text className="text-sm text-gray-500">
            {memberSince}
          </Text>
        </View>

        {/* Profile Sections */}
        <View className="space-y-1">
          {/* Notifications */}
          <TouchableOpacity 
            onPress={openNotifications}
            className="flex-row items-center justify-between border-b border-gray-200 px-4 py-4"
          >
            <Text className="text-lg font-medium text-gray-800">Notifications</Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          {/* Settings */}
          <TouchableOpacity 
            onPress={handleSettings}
            className="flex-row items-center justify-between border-b border-gray-200 px-4 py-4"
          >
            <Text className="text-lg font-medium text-gray-800">Settings</Text>
            <Ionicons name="settings-outline" size={20} color="#666" />
          </TouchableOpacity>

          {/* Friends */}
          <View className="px-4 py-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-medium text-gray-800">
                Friends ({friends.length})
              </Text>
              {friends.length > 0 && (
                <TouchableOpacity onPress={handleViewAllFriends}>
                  <Text className="text-sm font-medium text-gray-500">VIEW ALL</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {loading ? (
              <Text className="text-gray-500">Loading friends...</Text>
            ) : friends.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row">
                  {friends.slice(0, 6).map((friend, index) => 
                    renderFriendAvatar(friend, index)
                  )}
                  {friends.length > 6 && (
                    <TouchableOpacity 
                      onPress={handleViewAllFriends}
                      className="mr-2 h-12 w-12 items-center justify-center rounded-full bg-gray-200"
                    >
                      <Text className="text-xs text-gray-600">+{friends.length - 6}</Text>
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
