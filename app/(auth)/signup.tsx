import SignupForm from "@/components/SignupForm";
import AntDesign from "@expo/vector-icons/AntDesign";
import { router } from "expo-router";
import {
    Dimensions,
    Image,
    ImageBackground,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Page = () => {
  const { width, height } = Dimensions.get("window");
  return (
    <ImageBackground
      source={require("@/assets/images/bg2.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 24, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity className="self-start mt-4" onPress={() => router.back()}>
              <AntDesign name="left" size={24} color="black" />
            </TouchableOpacity>
            <Image
              source={require("@/assets/images/Runbout_partial.png")}
              className="mt-4 w-24 self-center"
              resizeMode="contain"
            />
            <View className="mb-8 w-full px-4">
              <Text className="mb-5 text-center text-5xl font-semibold">
                Sign up to Run Bout
              </Text>
            </View>
            <View style={{ width: '100%' }}>
              <SignupForm />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default Page;
