import { completeOnboarding } from "@/services/UserService"; // Adjust import path as needed
import auth from "@react-native-firebase/auth";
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
        const user = auth().currentUser;

        if (user) {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, "users", user.uid));

          if (userDoc.exists()) {
            const userData = userDoc.data();
            setFirstName(userData?.firstName || "");
            setSelectedSports(userData?.selectedSports || []);
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, []);

  const SPORTS_OPTIONS = [
    {
      id: "basketball",
      sport: "Basketball",
      icon: (
        <Image
          source={require("@/assets/images/icons/sports/Basketball.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
     {
      id: "circuit-training",
      sport: "Circuit Training",
      icon: (
        <Image
          source={require("@/assets/images/icons/sports/CircuitTraining.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "cricket",
      sport: "Cricket",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Cricket.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "football",
      sport: "Football",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Football.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "hiking",
      sport: "Hiking",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Hiking.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "hockey",
      sport: "Hockey",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Hockey.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "pickleball",
      sport: "Pickle Ball",
      icon: (
        <Image
          source={require("@/assets/images/icons/sports/Pickleball.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "roadtennis",
      sport: "Road Tennis",
      icon: (
        <Image
          source={require("@/assets/images/icons/sports/RoadTennis.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "running",
      sport: "Running",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Running.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
     {
      id: "skating",
      sport: "Skating",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Skating.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    {
      id: "tennis",
      sport: "Tennis",
      icon: (
        <Image 
          source={require("@/assets/images/icons/sports/Tennis.png")} 
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
    
    {
      id: "volleyball",
      sport: "Volleyball",
      icon: (
        <Image
          source={require("@/assets/images/icons/sports/Volleyball.png")}
          className="h-6 w-6"
          resizeMode="contain"
        />
      ),
    },
  ];

  const toggleSport = (sportId: string) => {
    setSelectedSports((prev) =>
      prev.includes(sportId) 
        ? prev.filter((s) => s !== sportId) 
        : [...prev, sportId]
    );
  };

  const handleContinue = async () => {
    try {
      setLoading(true);
      
      // Complete onboarding with selected sports
      await completeOnboarding(selectedSports);
      
      // Navigate to the main app
      router.replace("/home");
      
    } catch (error) {
      console.error("Error completing onboarding:", error);
      Alert.alert("Error", "Failed to save your preferences. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderSportItem = ({ item, index }: { item: typeof SPORTS_OPTIONS[0], index: number }) => {
    const isSelected = selectedSports.includes(item.id);
    const isEven = index % 2 === 0;
    
    const row = Math.floor(index / 2);
    const isFirstInRow = index % 2 === 0;
    
    let isGreen: boolean;
    if (row % 2 === 0) {
      // Even rows: Green, Blue
      isGreen = isFirstInRow;
    } else {
      // Odd rows: Blue, Green
      isGreen = !isFirstInRow;
    }
    
    const borderColor = isGreen ? "#3ADE53" : "#00B0FF";
    const backgroundColor = isSelected 
      ? (isGreen ? "#3ADE53" : "#00B0FF") + "33" // Add 33 for 20% opacity
      : "transparent";
    
    return (
      <TouchableOpacity
        onPress={() => toggleSport(item.id)}
        className="mx-2 my-2 flex-1 flex-row items-center rounded-full border-2 px-4 py-3"
        style={{ 
          marginRight: isEven ? 8 : 0,
          marginLeft: isEven ? 0 : 8,
          borderColor: borderColor,
          backgroundColor: backgroundColor,
        }}
      >
        <Text className="flex-1 text-base font-medium text-white">
          {item.sport}
        </Text>
        <View className="ml-2">
          {item.icon}
        </View>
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
        <View className="w-[80%] flex-1">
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
          className={`w-[80%] rounded-2xl py-3 mb-16 ${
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