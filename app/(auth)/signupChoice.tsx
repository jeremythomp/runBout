import { router } from "expo-router";
import {
    Dimensions,
    Image,
    ImageBackground,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const signupChoice = () => {
  const { width, height } = Dimensions.get("window");
  return (
    <ImageBackground
      source={require("@/assets/images/bg2.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="flex-1 items-center p-4" style={{ alignItems: 'center' }}>
        <View className="mt-12 w-full flex-1 items-center" style={{ alignItems: 'center' }}>
          {/* Logo */}
          <View className="mb-8 items-center">
            <Image
              source={require("@/assets/images/Runbout__FC.png")}
              className="h-36"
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
          <View className="w-full gap-y-4 px-4">
            {/* Individual option */}
            <TouchableOpacity onPress={() => router.push('/signup')}>
              <View style={{ borderWidth: 1, borderColor: '#00B0FF', borderRadius: 16, height: 156, overflow: 'hidden' }}>
                <Image
                  source={require("@/assets/images/individual.jpg")}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
                <View className="absolute right-4 top-0 bottom-0 justify-center">
                  <Text className="mb-1 text-lg font-bold text-right">
                    Individual
                  </Text>
                  <Text className="text-sm text-right">
                    Enthusiasts, Players,{'\n'}Athletes & Coaches
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Facility option */}
            <TouchableOpacity onPress={() => router.push('/signupFacility')}>
              <View style={{ borderWidth: 1, borderColor: '#3ADE53', borderRadius: 16, height: 156, overflow: 'hidden' }}>
                <Image
                  source={require("@/assets/images/facility.jpg")}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
                <View className="absolute right-4 top-0 bottom-0 justify-center">
                  <Text className="mb-1 text-lg font-bold text-right">
                    Sporting Facility
                  </Text>
                  <Text className="text-sm text-right">
                    Gyms, Arenas,{'\n'}Fields & Centers
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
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
