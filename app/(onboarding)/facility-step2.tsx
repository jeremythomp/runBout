import { AntDesign } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, updateDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  ImageBackground,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type FacilityFeature = {
  name: string;
  quantity: number;
};

type Amenity = {
  name: string;
  added: boolean;
};

type Equipment = {
  name: string;
  quantity: number;
  price: string;
};

const FacilityOnboardingStep2 = () => {
  const [loading, setLoading] = useState(false);
  const { width, height } = Dimensions.get("window");

  const [facilityFeatures, setFacilityFeatures] = useState<FacilityFeature[]>([
    { name: "Field Hockey Pitch", quantity: 1 },
    { name: "Small Hockey Field", quantity: 0 },
  ]);

  const [amenities, setAmenities] = useState<Amenity[]>([
    { name: "Locker Rooms", added: false },
    { name: "Showers", added: false },
    { name: "Flood Lights", added: false },
    { name: "Equipment Rental", added: false },
    { name: "Scoreboard", added: false },
    { name: "Accessibility Features", added: false },
  ]);

  const [equipment, setEquipment] = useState<Equipment[]>([
    { name: "Hockey Sticks", quantity: 24, price: "$$" },
    { name: "Hockey Balls", quantity: 10, price: "$$" },
    { name: "Goals & Nets", quantity: 10, price: "$$" },
    { name: "Cones & Markers", quantity: 50, price: "$$" },
  ]);

  const updateFeatureQuantity = (index: number, delta: number) => {
    setFacilityFeatures(prev => {
      const updated = [...prev];
      updated[index].quantity = Math.max(0, updated[index].quantity + delta);
      return updated;
    });
  };

  const toggleAmenity = (index: number) => {
    setAmenities(prev => {
      const updated = [...prev];
      updated[index].added = !updated[index].added;
      return updated;
    });
  };

  const updateEquipmentQuantity = (index: number, delta: number) => {
    setEquipment(prev => {
      const updated = [...prev];
      updated[index].quantity = Math.max(0, updated[index].quantity + delta);
      return updated;
    });
  };

  const handleContinue = async () => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (user) {
        const db = getFirestore();
        await updateDoc(doc(db, "users", user.uid), {
          facilityFeatures: facilityFeatures.filter(f => f.quantity > 0),
          amenities: amenities.filter(a => a.added).map(a => a.name),
          equipment: equipment.filter(e => e.quantity > 0),
          onboardingCompleted: true,
          onboardingStep: 2,
        });

        // Navigate to facility home/feed
        router.replace("/(app)/(tabs)/(home)");
      }
    } catch (error) {
      console.error("Error completing facility onboarding:", error);
      Alert.alert("Error", "Failed to save data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("@/assets/images/dark-bg.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Back Arrow */}
          <View className="px-6 pt-3">
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="arrowleft" size={15} color="white" />
            </TouchableOpacity>
          </View>

          {/* Logo */}
          <View className="mb-4 items-center">
            <Image
              source={require("@/assets/images/Runbout_Man_white-01.png")}
              style={{ width: 50, height: 39 }}
              resizeMode="contain"
            />
          </View>

          {/* Progress Indicator */}
          <View className="mb-4 items-center">
            <Text className="text-[15px] text-[#00B0FF]">2/2</Text>
          </View>

          {/* Title */}
          <View className="mb-6 px-6">
            <Text className="text-center text-2xl font-semibold text-white">
              Features{'\n'}
              & Amenities
            </Text>
          </View>

          {/* FACILITY FEATURES */}
          <View className="mb-6 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              FACILITY FEATURES
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {facilityFeatures.map((feature, index) => (
                <View key={feature.name}>
                  <View className="flex-row items-center justify-between py-2.5">
                    <Text className="flex-1 text-sm text-[#ACB2C0]">{feature.name}</Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="min-w-[40px] text-right text-sm text-white">{feature.quantity}</Text>
                      <TouchableOpacity 
                        onPress={() => updateFeatureQuantity(index, -1)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text className="text-xs text-[#00B0FF]">-</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => updateFeatureQuantity(index, 1)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <AntDesign name="plus" size={5} color="#00B0FF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {index < facilityFeatures.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* AMENITIES */}
          <View className="mb-6 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              AMENITIES
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {amenities.map((amenity, index) => (
                <View key={amenity.name}>
                  <View className="flex-row items-center justify-between py-2.5">
                    <Text className="flex-1 text-sm text-[#ACB2C0]">{amenity.name}</Text>
                    <TouchableOpacity
                      onPress={() => toggleAmenity(index)}
                      className="flex-row items-center gap-1"
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <AntDesign name="plus" size={5} color="#00B0FF" />
                      <Text className="text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
                        ADD
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {index < amenities.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* EQUIPMENT RENTAL */}
          <View className="mb-8 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              EQUIPMENT RENTAL
            </Text>
            <View className="rounded-lg bg-[#22272D] px-5 py-3">
              {equipment.map((item, index) => (
                <View key={item.name}>
                  <View className="flex-row items-center justify-between py-2.5">
                    <Text className="flex-1 text-sm text-[#ACB2C0]">{item.name}</Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="min-w-[30px] text-right text-sm text-white">{item.price}</Text>
                      <Text className="min-w-[30px] text-right text-sm text-white">{item.quantity}</Text>
                      <TouchableOpacity 
                        onPress={() => updateEquipmentQuantity(index, -1)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text className="text-xs text-[#00B0FF]">-</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => updateEquipmentQuantity(index, 1)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <AntDesign name="plus" size={5} color="#00B0FF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {index < equipment.length - 1 && (
                    <View className="h-[1px] bg-black/25" />
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Continue Button */}
          <View className="px-10">
            <TouchableOpacity
              onPress={handleContinue}
              disabled={loading}
              className="items-center justify-center rounded-lg bg-[#00B0FF] py-2.5"
            >
              <Text className="text-lg font-bold text-white">
                {loading ? "Saving..." : "Continue"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default FacilityOnboardingStep2;

