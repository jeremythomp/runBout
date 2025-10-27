import SignupFormFacility from "@/components/SignupFormFacility";
import { AntDesign } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Dimensions,
    Image,
    ImageBackground,
    SafeAreaView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const signupFacility = () => {
  const { width, height } = Dimensions.get("window");
  return (
    <ImageBackground
      source={require("@/assets/images/bg2.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="m-4 mt-16 flex-1 items-center justify-start p-4">
        <TouchableOpacity
          className="self-start"
          onPressOut={() => router.back()}
        >
          <AntDesign name="arrowleft" size={24} color="black" />
        </TouchableOpacity>
        <Image
          source={require("@/assets/images/Runbout_partial.png")}
          className="-mt-2 w-24"
          resizeMode="contain"
        />
        <View className="mb-12 w-[65%] text-center">
          <Text className="mb-5 text-center text-5xl font-semibold">
            Sign up to Run Bout
          </Text>
        </View>
        <View className="w-[80%]">
          <SignupFormFacility />
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default signupFacility;
