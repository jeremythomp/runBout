import { completeOnboarding } from "@/services/UserService"; // Adjust import path as needed
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Dimensions,
    FlatList,
    Image,
    ImageBackground,
    SafeAreaView,
    StatusBar,
    Text,
    TouchableOpacity,
    View
} from "react-native";

const Page = () => {
  const [firstName, setFirstName] = useState<string>("");
  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { width, height } = Dimensions.get("window");
  const router = useRouter();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const auth = getAuth();
        const user = auth.currentUser;

        if (user) {
          let userFirstName = "";
          let userSelectedSports: string[] = [];

          const db = getFirestore();
          const userDoc = await getDoc(doc(db, "users", user.uid));

          if (userDoc.exists()) {
            const userData = userDoc.data();
            userFirstName = userData?.firstName || "";
            userSelectedSports = userData?.selectedSports || [];
          }

          // If no firstName in Firestore, fall back to Firebase Auth user data
          if (!userFirstName) {
            if (user.displayName) {
              // Extract first name from displayName
              const nameParts = user.displayName.split(' ');
              userFirstName = nameParts[0] || "";
            } else if (user.email) {
              // Extract name from email as last resort
              const emailParts = user.email.split('@');
              userFirstName = emailParts[0] || "User";
            } else {
              userFirstName = "User";
            }
          }

          setFirstName(userFirstName);
          setSelectedSports(userSelectedSports);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        // Set a default name if everything fails
        setFirstName("User");
      }
    };

    fetchUserData();
  }, []);

  const SPORTS_OPTIONS = [
    { id: "basketball", name: "Basketball", image: require("@/assets/images/icons/sports/Runbout_Icons__Basketball.png") },
    { id: "cricket", name: "Cricket", image: require("@/assets/images/icons/sports/Runbout_Icons__Cricket.png") },
    { id: "football", name: "Football", image: require("@/assets/images/icons/sports/Runbout_Icons__Football.png") },
    { id: "hockey", name: "Hockey", image: require("@/assets/images/icons/sports/Runbout_Icons__hockey.png") },
    { id: "hiking", name: "Hiking", image: require("@/assets/images/icons/sports/Runbout_Icons__hiking.png") },
    { id: "circuit-training", name: "Circuit Training", image: require("@/assets/images/icons/sports/Runbout_Icons__Circuit.png") },
    { id: "road-tennis", name: "Road Tennis", image: require("@/assets/images/icons/sports/Runbout_Icons__Road Tennis.png") },
    { id: "pickleball", name: "Pickleball", image: require("@/assets/images/icons/sports/Runbout_Icons__Pickleball.png") },
    { id: "running", name: "Running", image: require("@/assets/images/icons/sports/Runbout_Icons__Running.png") },
    { id: "skating", name: "Skating", image: require("@/assets/images/icons/sports/Runbout_Icons__Skating.png") },
    { id: "tennis", name: "Tennis", image: require("@/assets/images/icons/sports/Runbout_Icons__Tennis.png") },
    { id: "volleyball", name: "Volleyball", image: require("@/assets/images/icons/sports/Runbout_Icons__Volleyball.png") },
  ];

  const toggleSport = (sportId: string) => {
    setSelectedSports(prev => 
      prev.includes(sportId) 
        ? prev.filter(id => id !== sportId)
        : [...prev, sportId]
    );
  };

  const handleContinue = async () => {
    if (selectedSports.length === 0) {
      Alert.alert("Please select at least one sport");
      return;
    }

    setLoading(true);
    try {
      // Use the service to complete onboarding
      await completeOnboarding(selectedSports);
      
      // Navigate to home screen after successful onboarding
      router.replace("/(app)/home");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      Alert.alert("Error", "Failed to complete onboarding. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderSportItem = ({ item }: { item: typeof SPORTS_OPTIONS[0] }) => {
    const isSelected = selectedSports.includes(item.id);
    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => toggleSport(item.id)}
        className={`m-2 flex-1 items-center justify-center rounded-2xl p-4 ${
          isSelected ? "bg-blue-500" : "bg-white"
        }`}
        style={{ aspectRatio: 1 }}
      >
        <Image
          source={item.image}
          style={{
            width: 40,
            height: 40,
            tintColor: isSelected ? "white" : "#333",
          }}
          resizeMode="contain"
        />
        <Text
          className={`mt-2 text-center text-sm font-medium ${
            isSelected ? "text-white" : "text-gray-800"
          }`}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <ImageBackground
      source={require("@/assets/images/dark-bg.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle={"light-content"} />
      <SafeAreaView className="flex-1 items-center p-4">
        <Image
          source={require("@/assets/images/Runbout__White_Icon.png")}
          resizeMode="contain"
          className="mt-8 h-20 w-24"
        />
        <Text className="mb-2 mt-8 text-center text-5xl font-bold text-white">
          Welcome
        </Text>
        <Text className="mb-8 text-center text-5xl font-bold text-white">
          {firstName}!
        </Text>
        <Text className="mb-6 text-lg text-white">Tell us about your interests</Text>

        {/* Sports Grid */}
        <View className="w-[90%] flex-1">
          <FlatList
            data={SPORTS_OPTIONS}
            renderItem={renderSportItem}
            numColumns={2}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          onPress={handleContinue}
          disabled={loading || selectedSports.length === 0}
          className={`w-[90%] rounded-2xl py-3 mb-16 ${
            loading || selectedSports.length === 0
              ? "bg-gray-400"
              : "bg-blue-500"
          }`}
        >
          <Text className="text-center text-lg font-semibold text-white">
            {loading ? "Saving..." : "Continue"}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default Page;