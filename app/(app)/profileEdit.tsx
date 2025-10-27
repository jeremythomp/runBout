import Avatar from "@/components/Avatar";
import ImageUploadService from "@/services/ImageUploadService";
import {
  useAllSports,
  useLoadUserSportsInterests,
  useSportsLoading,
  useUpdateUserSportsInterests,
  useUserSportsInterests
} from "@/stores/sportsStore";
import { getUiIcon } from "@/utils/icons";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileEditScreen() {
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [localSelectedInterests, setLocalSelectedInterests] = useState<string[]>([]);
  const [originalInterests, setOriginalInterests] = useState<string[]>([]);
  const [isEditingInterests, setIsEditingInterests] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [avatarRefreshKey, setAvatarRefreshKey] = useState(0);

  // Zustand store hooks
  const allSports = useAllSports();
  const userSportsInterests = useUserSportsInterests();
  const isLoadingSports = useSportsLoading();
  const loadUserSportsInterests = useLoadUserSportsInterests();
  const updateUserSportsInterests = useUpdateUserSportsInterests();

  // Animation values
  const containerHeight = useSharedValue(80); // Initial height for display mode
  const displayOpacity = useSharedValue(1); // For display mode icons
  const editOpacity = useSharedValue(0); // For edit mode icons

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const auth = getAuth();
        const user = auth.currentUser;
        if (user) {
          // Load basic user info
          setFullName(user.displayName || "");
          setEmail(user.email || "");
          
          // Load user data from Firestore
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, "users", user.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Format date of birth
            const dobData = userData?.dateOfBirth;
            if (dobData && dobData.day && dobData.month && dobData.year) {
              const monthNames = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
              ];
              const formattedDOB = `${monthNames[dobData.month - 1]} ${dobData.day}, ${dobData.year}`;
              setDateOfBirth(formattedDOB);
            } else {
              setDateOfBirth("Not set");
            }
          }
          
          // Set default values if not available in Firestore
          setCountry("Barbados"); // Default or from user data
        }
      } catch (error) {
        console.error("Error loading user data:", error);
        Alert.alert("Error", "Failed to load user data. Please try again.");
      }
    };

    // Load sports interests from Zustand store
    loadUserSportsInterests();
    loadUserData();
  }, [loadUserSportsInterests]);

  // Sync store sports interests with local state when they change
  useEffect(() => {
    setLocalSelectedInterests(userSportsInterests);
    setOriginalInterests(userSportsInterests);
  }, [userSportsInterests]);

  const handleImageUpload = async () => {
    try {
      setImageUploading(true);
      
      const result = await ImageUploadService.pickImage();
      
      if (result && !result.canceled && result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        // Upload the image and update user profile
        await ImageUploadService.uploadProfilePicture(imageUri);
        
        // Force avatar refresh
        setAvatarRefreshKey(prev => prev + 1);
        
        Alert.alert("Success", "Profile picture updated successfully!");
      }
    } catch (error) {
      console.error("Error uploading image:", error);
      Alert.alert("Error", "Failed to upload image. Please try again.");
    } finally {
      setImageUploading(false);
    }
  };

  const toggleEditMode = () => {
    if (!isEditingInterests) {
      // Expanding - fade out display icons, then fade in edit icons
      displayOpacity.value = withTiming(0, { duration: 150 });
      containerHeight.value = withTiming(180, { duration: 300 });
      setTimeout(() => {
        setIsEditingInterests(true);
        editOpacity.value = withTiming(1, { duration: 150 });
      }, 150);
    } else {
      // Collapsing - fade out edit icons, then fade in display icons
      editOpacity.value = withTiming(0, { duration: 150 });
      containerHeight.value = withTiming(80, { duration: 300 });
      setTimeout(() => {
        setIsEditingInterests(false);
        displayOpacity.value = withTiming(1, { duration: 150 });
      }, 150);
    }
  };

  const toggleInterest = (interestId: string) => {
    setLocalSelectedInterests(prev =>
      prev.includes(interestId)
        ? prev.filter(id => id !== interestId)
        : [...prev, interestId]
    );
  };

  const saveInterests = async () => {
    if (isLoadingSports) return;

    try {
      await updateUserSportsInterests(localSelectedInterests);
      setOriginalInterests(localSelectedInterests);
      toggleEditMode();
      Alert.alert("Success", "Your interests have been updated successfully!");
    } catch (error) {
      console.error("Error saving interests:", error);
      Alert.alert("Error", "Failed to save interests. Please try again.");
    }
  };

  const cancelEdit = () => {
    // Reset to original interests
    setLocalSelectedInterests(originalInterests);
    toggleEditMode();
  };

  const handleSave = () => {
    // Since this is now a read-only profile view, just navigate back
    router.back();
  };

  // Animated styles
  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      height: containerHeight.value,
    };
  });

  const displayAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: displayOpacity.value,
    };
  });

  const editAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: editOpacity.value,
    };
  });

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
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
            <TouchableOpacity onPress={handleImageUpload} disabled={imageUploading}>
              <View className="relative">
                <Avatar 
                  size={128} 
                  textSize={32} 
                  forceRefresh={avatarRefreshKey > 0}
                />
                {imageUploading && (
                  <View className="absolute inset-0 items-center justify-center rounded-full bg-black bg-opacity-50">
                    <Text className="text-sm text-white">Uploading...</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleImageUpload} 
              disabled={imageUploading}
              className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-[#D9D9D9]"
            >
              <Image
                source={getUiIcon('picture')}
                className="h-6 w-6"
              />
            </TouchableOpacity>
          </View>
          <Text className="mt-2 text-sm text-gray-600">Tap to change profile picture</Text>
        </View>

        {/* Profile Fields */}
        <View className="mx-8 gap-y-2">
          {/* Name - Read Only */}
          <View className="flex-row items-center justify-between rounded-xl bg-white px-4 py-3">
            <Text className="text-sm text-gray-500">Name</Text>
            <Text className="text-lg text-gray-800">{fullName}</Text>
          </View>

          {/* Country - Read Only */}
          <View className="flex-row items-center justify-between rounded-xl bg-white px-4 py-3">
            <Text className="text-sm text-gray-500">Country</Text>
            <Text className="text-lg text-gray-800">{country}</Text>
          </View>

          {/* Date of Birth - Read Only */}
          <View className="flex-row items-center justify-between rounded-xl bg-white px-4 py-3">
            <Text className="text-sm text-gray-500">D.O.B</Text>
            <Text className="text-lg text-gray-800">{dateOfBirth}</Text>
          </View>

          {/* Email - Read Only */}
          <View className="flex-row items-center justify-between rounded-xl bg-white px-4 py-3">
            <Text className="text-sm text-gray-500">Email</Text>
            <Text className="text-lg text-gray-800">{email}</Text>
          </View>

          {/* Interests - Animated Section */}
          <View className="ml-10 mt-4 flex-row items-center gap-x-6">
            <Text className="text-lg font-light text-gray-800">Interests</Text>
            <TouchableOpacity onPress={toggleEditMode} disabled={isLoadingSports}>
              <Image
                className="h-5 w-5"
                resizeMode="contain"
                source={getUiIcon('edit')}
                style={{ opacity: isLoadingSports ? 0.5 : 1 }}
              />
            </TouchableOpacity>
          </View>

          <Animated.View style={[animatedContainerStyle]} className="overflow-hidden rounded-xl bg-white">
            {!isEditingInterests ? (
              // Display mode - show only selected interests
              <Animated.View style={[displayAnimatedStyle]} className="flex-1 justify-center p-4">
                <View className="flex-row flex-wrap justify-center gap-4">
                  {allSports
                    .filter((sport) => localSelectedInterests.includes(sport.id))
                    .map((sport) => (
                      <View
                        key={sport.id}
                        className="items-center justify-center"
                        style={{ width: '16%', maxWidth: 40 }}
                      >
                        <Image
                          className="h-8 w-8"
                          resizeMode="contain"
                          source={sport.icon}
                          style={{ tintColor: "#000" }}
                        />
                      </View>
                    ))}
                </View>
              </Animated.View>
            ) : (
              // Edit mode - show all interests with toggle functionality
              <Animated.View style={[editAnimatedStyle]} className="flex-1">
                <View className="flex-row flex-wrap justify-center gap-4 py-4">
                  {allSports.map((sport) => (
                    <TouchableOpacity
                      key={sport.id}
                      onPress={() => toggleInterest(sport.id)}
                      className="items-center justify-center"
                      disabled={isLoadingSports}
                    >
                      <Image
                        className="h-8 w-8"
                        resizeMode="contain"
                        source={sport.icon}
                        style={{ 
                          tintColor: localSelectedInterests.includes(sport.id) ? "#00B0FF" : "#000",
                          opacity: isLoadingSports ? 0.5 : 1
                        }}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                
                {/* Save/Cancel buttons */}
                <View className="mt-4 flex-row justify-around">
                  <TouchableOpacity
                    onPress={cancelEdit}
                    className="rounded-lg bg-gray-200 px-6 py-2"
                    disabled={isLoadingSports}
                  >
                    <Text className="font-medium text-gray-700">Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={saveInterests}
                    className={`rounded-lg px-6 py-2 ${isLoadingSports ? 'bg-gray-400' : 'bg-[#00B0FF]'}`}
                    disabled={isLoadingSports}
                  >
                    <Text className="font-medium text-white">
                      {isLoadingSports ? 'Saving...' : 'Save'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}
          </Animated.View>
        </View>

        {/* Done Button */}
        <View className="mx-8 mt-8 pb-4">
          <TouchableOpacity
            onPress={handleSave}
            className="rounded-lg bg-black py-4"
          >
            <Text className="text-center text-lg font-semibold text-white">
              Done
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
