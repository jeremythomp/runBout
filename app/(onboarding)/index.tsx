import { completeOnboarding } from "@/services/UserService";
import { SPORTS_ICONS } from "@/utils/icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  ImageBackground,
  StatusBar,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// accentColor mirrors the fixed per-sport border/icon color from the Figma design.
const SPORTS_DATA = [
  { id: "basketball",      name: "Basketball",      image: SPORTS_ICONS.basketball,            accentColor: "#3ADE53" },
  { id: "circuit-training",name: "Circuit Training",image: SPORTS_ICONS["circuit-training"],   accentColor: "#00B0FF" },
  { id: "cricket",         name: "Cricket",          image: SPORTS_ICONS.cricket,               accentColor: "#00B0FF" },
  { id: "football",        name: "Football",         image: SPORTS_ICONS.football,              accentColor: "#3ADE53" },
  { id: "hiking",          name: "Hiking",           image: SPORTS_ICONS.hiking,                accentColor: "#3ADE53" },
  { id: "hockey",          name: "Hockey",           image: SPORTS_ICONS.hockey,                accentColor: "#00B0FF" },
  { id: "pickleball",      name: "Pickleball",       image: SPORTS_ICONS.pickleball,            accentColor: "#00B0FF" },
  { id: "road-tennis",     name: "Road Tennis",      image: SPORTS_ICONS["road-tennis"],        accentColor: "#3ADE53" },
  { id: "running",         name: "Running",          image: SPORTS_ICONS.running,               accentColor: "#3ADE53" },
  { id: "skating",         name: "Skating",          image: SPORTS_ICONS.skating,               accentColor: "#00B0FF" },
  { id: "tennis",          name: "Tennis",           image: SPORTS_ICONS.tennis,                accentColor: "#00B0FF" },
  { id: "volleyball",      name: "Volleyball",       image: SPORTS_ICONS.volleyball,            accentColor: "#3ADE53" },
];

const Page = () => {
  const [firstName, setFirstName] = useState<string>("");
  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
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

          if (!userFirstName) {
            if (user.displayName) {
              const nameParts = user.displayName.split(' ');
              userFirstName = nameParts[0] || "";
            } else if (user.email) {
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
        setFirstName("User");
      }
    };

    fetchUserData();
  }, []);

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
      await completeOnboarding(selectedSports);
      router.replace("/(app)/(tabs)/(home)");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      Alert.alert("Error", "Failed to complete onboarding. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderSportItem = ({ item }: { item: typeof SPORTS_DATA[0] }) => {
    const isSelected = selectedSports.includes(item.id);
    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => toggleSport(item.id)}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: isSelected ? item.accentColor : "#22272D",
          borderRadius: 30,
          borderWidth: 1,
          borderColor: item.accentColor,
          height: 40,
          marginHorizontal: 6,
          marginVertical: 6,
          paddingHorizontal: 14,
        }}
      >
        <Text
          style={{
            color: isSelected ? "#000000" : "#FFFFFF",
            fontSize: 14,
            fontFamily: "Inter-Bold",
            fontWeight: "700",
          }}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Image
          source={item.image}
          style={{
            width: 20,
            height: 20,
            tintColor: isSelected ? "#000000" : item.accentColor,
          }}
          resizeMode="contain"
        />
      </TouchableOpacity>
    );
  };

  return (
    <ImageBackground
      source={require("@/assets/images/dark-bg.jpg")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={{ flex: 1 }}>
        {/* Back arrow */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ position: "absolute", top: 51, left: 24, zIndex: 10 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={{ color: "#00B0FF", fontSize: 22, fontWeight: "bold" }}>‹</Text>
        </TouchableOpacity>

        <View style={{ flex: 1, alignItems: "center", paddingHorizontal: 16 }}>
          {/* Logo */}
          <Image
            source={require("@/assets/images/Runbout_Man_white-01.png")}
            resizeMode="contain"
            style={{ marginTop: 32, height: 80, width: 96 }}
          />

          {/* Welcome heading */}
          <Text
            style={{
              marginTop: 32,
              marginBottom: 8,
              color: "#FFFFFF",
              fontSize: 40,
              fontFamily: "Inter-Bold",
              fontWeight: "700",
              textAlign: "center",
            }}
          >
            {`Welcome\n${firstName}!`}
          </Text>

          {/* Subtitle */}
          <Text
            style={{
              marginBottom: 24,
              color: "#00B0FF",
              fontSize: 15,
              fontFamily: "Inter",
              textAlign: "center",
            }}
          >
            Tell us about your interests
          </Text>

          {/* Sports Grid */}
          <View style={{ width: "100%", flex: 1 }}>
            <FlatList
              data={SPORTS_DATA}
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
            style={{
              width: "90%",
              borderRadius: 10,
              paddingVertical: 10,
              marginBottom: 32,
              backgroundColor: "#00B0FF",
              alignItems: "center",
              opacity: loading || selectedSports.length === 0 ? 0.45 : 1,
            }}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 18,
                fontFamily: "Inter-Bold",
                fontWeight: "700",
                textAlign: "center",
              }}
            >
              {loading ? "Saving..." : "Continue"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default Page;
