import { useUserWelcome } from "@/hooks/useUserWelcome";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileEditScreen() {
  const { initials } = useUserWelcome();
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const interests = [
    { id: 'basketball', icon: require("@/assets/images/icons/sports/Runbout_Icons__Basketball.png") },
    { id: 'circuit', icon: require("@/assets/images/icons/sports/Runbout_Icons__Circuit.png") },
    { id: 'cricket', icon: require("@/assets/images/icons/sports/Runbout_Icons__Cricket.png") },
    { id: 'hiking', icon: require("@/assets/images/icons/sports/Runbout_Icons__hiking.png") },
    { id: 'hockey', icon: require("@/assets/images/icons/sports/Runbout_Icons__hockey.png") },
    { id: 'pickleball', icon: require("@/assets/images/icons/sports/Runbout_Icons__Pickleball.png") },
    { id: 'roadtennis', icon: require("@/assets/images/icons/sports/Runbout_Icons__Road Tennis.png") },
    { id: 'running', icon: require("@/assets/images/icons/sports/Runbout_Icons__Running.png") },
    { id: 'skating', icon: require("@/assets/images/icons/sports/Runbout_Icons__Skating.png") },
    { id: 'tennis', icon: require("@/assets/images/icons/sports/Runbout_Icons__Tennis.png") },
    { id: 'volleyball', icon: require("@/assets/images/icons/sports/Runbout_Icons__Volleyball.png") },
    { id: 'football', icon: require("@/assets/images/icons/sports/Runbout_Icons__Football.png") },
  ];

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      setFullName(user.displayName || "");
      setEmail(user.email || "");
      // These would typically come from user profile data
      setCountry("Barbados"); // Default or from user data
      setDateOfBirth("June 13, 1982"); // Default or from user data
      // Load saved interests from user profile
      setSelectedInterests(['basketball', 'circuit', 'cricket', 'hiking', 'hockey']); // Default or from user data
    }
  }, []);

  const toggleInterest = (interestId: string) => {
    setSelectedInterests(prev => 
      prev.includes(interestId)
        ? prev.filter(id => id !== interestId)
        : [...prev, interestId]
    );
  };

  const handleSave = () => {
    // TODO: Save interests to user profile
    console.log("Saving interests:", selectedInterests);
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center justify-between px-4 py-2">
        <Text className="text-2xl font-bold">Profile</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="black" />
        </TouchableOpacity>
      </View>
      
      <ScrollView className="flex-1 p-4">
        {/* Profile Picture */}
        <View className="mb-6 items-center">
          <View className="relative">
            <View className="h-32 w-32 items-center justify-center rounded-full bg-[#00B0FF]">
              <Text className="text-4xl font-bold text-white">{initials}</Text>
            </View>
            <TouchableOpacity className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-gray-600">
              <Ionicons name="camera" size={16} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Fields */}
        <View className="space-y-4">
          {/* Name - Read Only */}
          <View className="rounded-lg bg-white p-4">
            <Text className="mb-2 text-sm text-gray-500">Name</Text>
            <Text className="text-lg font-medium text-gray-800">{fullName}</Text>
          </View>

          {/* Country - Read Only */}
          <View className="rounded-lg bg-white p-4">
            <Text className="mb-2 text-sm text-gray-500">Country</Text>
            <Text className="text-lg font-medium text-gray-800">{country}</Text>
          </View>

          {/* Date of Birth - Read Only */}
          <View className="rounded-lg bg-white p-4">
            <Text className="mb-2 text-sm text-gray-500">D.O.B</Text>
            <Text className="text-lg font-medium text-gray-800">{dateOfBirth}</Text>
          </View>

          {/* Email - Read Only */}
          <View className="rounded-lg bg-white p-4">
            <Text className="mb-2 text-sm text-gray-500">Email</Text>
            <Text className="text-lg font-medium text-gray-800">{email}</Text>
          </View>

          {/* Interests - Editable */}
          <View className="rounded-lg bg-white p-4">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-medium text-gray-800">Interests</Text>
              <TouchableOpacity>
                <Image
                  className="h-5 w-5" 
                  resizeMode="contain"
                  source={require("@/assets/images/icons/sports/Runbout_Icons__Edit.png")}
                />
              </TouchableOpacity>
            </View>
            
            <View className="flex-row flex-wrap gap-3">
              {interests.map((interest) => (
                <TouchableOpacity
                  key={interest.id}
                  onPress={() => toggleInterest(interest.id)}
                  className={`h-12 w-12 items-center justify-center rounded-full ${
                    selectedInterests.includes(interest.id)
                      ? 'bg-[#00B0FF]'
                      : 'bg-gray-100'
                  }`}
                >
                  <Image
                    className="h-6 w-6"
                    resizeMode="contain"
                    source={interest.icon}
                    style={{
                      tintColor: selectedInterests.includes(interest.id) ? 'white' : '#666'
                    }}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Save Button */}
        <View className="mt-8 pb-4">
          <TouchableOpacity
            onPress={handleSave}
            className="rounded-lg bg-[#00B0FF] py-4"
          >
            <Text className="text-center text-lg font-semibold text-white">
              Save Changes
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
} 