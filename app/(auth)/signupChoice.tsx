import { router } from "expo-router";
import {
    Dimensions,
    Image,
    ImageBackground,
    SafeAreaView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const signupChoice = () => {
  const { width, height } = Dimensions.get("window");
  return (
    <ImageBackground
      source={require("@/assets/images/bg2.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="flex-1 items-center p-4">
        <View className="w-full max-w-sm flex-1 items-center justify-center">
          {/* Logo positioned in upper center area */}
          <View className="mb-8 items-center">
            <Image
              source={require("@/assets/images/Runbout__FC.png")}
              className="h-64"
              resizeMode="contain"
            />
          </View>

          {/* Description text */}
          <View className="mb-8 items-center">
            <Text className="mb-2 text-center text-xl font-semibold text-black">
              Which Option best describes you?
            </Text>
            <Text className="text-center text-base text-black">
              Choose one to continue
            </Text>
          </View>

          {/* Selection boxes */}
          <View className="w-full items-center space-y-4">
            {/* Individual option */}
            <TouchableOpacity onPress={() => router.push('/signup')}>
              <View className="flex-row items-center rounded-2xl p-4">
                <Image
                  source={require("@/assets/images/individual.jpg")}
                  className="relative rounded-xl"
                  resizeMode="cover"
                />
                <View className="absolute right-4 flex-1 pr-4">
                  <Text className="mb-1 text-lg font-bold">
                    Individual
                  </Text>
                  <Text className="text-sm">
                    Enthusiasts, Players,{'\n'}Athletes & Coaches
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Facility option */}
            <View className="w-full items-center space-y-4">
            {/* Individual option */}
            <TouchableOpacity onPress={() => router.push('/signupFacility')}>
              <View className="flex-row items-center rounded-2xl p-4">
                <Image
                  source={require("@/assets/images/facility.jpg")}
                  className="relative rounded-xl"
                  resizeMode="cover"
                />
                <View className="absolute right-4 flex-1 pr-4">
                  <Text className="mb-1 text-lg font-bold">
                    Sporting Facility
                  </Text>
                  <Text className="text-sm">
                    Gyms, Arenas,{'\n'}Fields & Centers
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
          </View>

          {/* Login link */}
          <View className="mt-6 items-center">
            <Text className="text-center text-base text-black">
              Already have an account?{" "}
              <Text 
                className="font-semibold text-[#00B0FF] underline"
                onPress={() => router.push('/login')}
              >
                Log in
              </Text>
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default signupChoice;
