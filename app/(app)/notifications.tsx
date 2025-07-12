import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function NotificationsModal() {
  const handleClose = () => {
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Modal Header */}
      <View className="flex-row items-center justify-between px-4 py-2 border-b border-gray-200">
        <Text className="text-xl font-bold">Notifications</Text>
        <TouchableOpacity onPress={handleClose}>
          <Ionicons name="close" size={24} color="black" />
        </TouchableOpacity>
      </View>

      {/* Modal Content */}
      <ScrollView className="flex-1 p-4">
        {/* Notification Settings */}
        <View className="mb-6">
          <Text className="text-lg font-semibold mb-3">Notification Settings</Text>
          
          <View className="space-y-4">
            <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
              <Text className="text-gray-800">Event Invitations</Text>
              <View className="w-12 h-6 bg-[#00B0FF] rounded-full justify-center">
                <View className="w-5 h-5 bg-white rounded-full ml-6 shadow-sm" />
              </View>
            </View>
            
            <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
              <Text className="text-gray-800">Event Reminders</Text>
              <View className="w-12 h-6 bg-[#00B0FF] rounded-full justify-center">
                <View className="w-5 h-5 bg-white rounded-full ml-6 shadow-sm" />
              </View>
            </View>
            
            <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
              <Text className="text-gray-800">Friend Requests</Text>
              <View className="w-12 h-6 bg-[#00B0FF] rounded-full justify-center">
                <View className="w-5 h-5 bg-white rounded-full ml-6 shadow-sm" />
              </View>
            </View>
            
            <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
              <Text className="text-gray-800">Event Updates</Text>
              <View className="w-12 h-6 bg-gray-300 rounded-full justify-center">
                <View className="w-5 h-5 bg-white rounded-full ml-1 shadow-sm" />
              </View>
            </View>
          </View>
        </View>

        {/* Recent Notifications */}
        <View className="mb-6">
          <Text className="text-lg font-semibold mb-3">Recent Notifications</Text>
          
          <View className="space-y-3">
            <View className="p-3 bg-gray-50 rounded-lg">
              <Text className="font-medium text-gray-800 mb-1">
                Basketball game tonight
              </Text>
              <Text className="text-sm text-gray-600">
                Don&apos;t forget about the basketball game at 7 PM
              </Text>
              <Text className="text-xs text-gray-400 mt-1">2 hours ago</Text>
            </View>
            
            <View className="p-3 bg-gray-50 rounded-lg">
              <Text className="font-medium text-gray-800 mb-1">
                New friend request
              </Text>
              <Text className="text-sm text-gray-600">
                Sarah Garcia wants to be your friend
              </Text>
              <Text className="text-xs text-gray-400 mt-1">1 day ago</Text>
            </View>
            
            <View className="p-3 bg-gray-50 rounded-lg">
              <Text className="font-medium text-gray-800 mb-1">
                Event canceled
              </Text>
              <Text className="text-sm text-gray-600">
                Soccer practice has been canceled due to rain
              </Text>
              <Text className="text-xs text-gray-400 mt-1">2 days ago</Text>
            </View>
          </View>
        </View>

        {/* Clear All Button */}
        <TouchableOpacity className="mt-4 py-3 px-6 bg-red-500 rounded-lg">
          <Text className="text-white text-center font-semibold">
            Clear All Notifications
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
} 