// import { useState } from "react";
import Button from "@/components/Button";
import { router } from "expo-router";
import {
  Dimensions,
  Image,
  ImageBackground,
  View
} from "react-native";

const Page = () => {
  // const [loading, setLoading] = useState(false);

    const handleLogin = () => {
    router.push('/login'); 
  };
    const handleSignup = () => {
    router.push('/signupChoice'); 
  };

 

  const { width, height } = Dimensions.get("window");
  return (
    <ImageBackground
      source={require("@/assets/images/bg.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <View className="flex-1 items-center justify-center px-8">
        {/* Logo positioned in upper center area */}
        <View className="mt-[90%] flex-1 items-center justify-center">
          <Image
            source={require("@/assets/images/Runbout__FC.png")}
            style={{ width: 310 }}
            resizeMode="contain"
          />
        </View>
          <Image
          source={require("@/assets/images/tagline.png")}
          style={{width:200}}
          resizeMode="contain"
          className="mb-28"
          />

        {/* Bottom section with text and buttons */}
        <View className="w-full items-center pb-12">
          
          {/* <Text className="mb-8 text-center text-2xl font-bold">
            Connect. Play. Have Fun
          </Text> */}

         
          <Button title="Log in" variant="solid" color="primary" onPress={handleLogin} className="mb-6 h-11 w-[90%] rounded-xl" />
          <Button title="Sign up" variant="ghost" color="primary" onPress={handleSignup} className="mb-6 h-11 w-[90%] rounded-xl" />

         
        </View>
      </View>
    </ImageBackground>
  );
};

export default Page;
