/* eslint-disable react/no-unescaped-entities */
/* eslint-disable import/no-named-as-default */
import Button from "@/components/Button";
import SocialCard from "@/components/SocialCard";
import { zodResolver } from "@hookform/resolvers/zod";
import Checkbox from "expo-checkbox";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Dimensions,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean(),
});

type LoginFormData = z.infer<typeof loginSchema>;

const Page = () => {
  const [showPassword, setShowPassword] = useState(false);
  const { width, height } = Dimensions.get("window");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
    mode: "onChange",
  });

  const handleButtonPress = () => {
    setShowPassword(!showPassword);
  };

  const handleLogin = async (data: LoginFormData) => {
    console.log("Login data:", data);
    // Add your login logic here
  };

  const handleSignUpBtn = () => {
    router.push('/signup');
  };

  return (
    <ImageBackground
      source={require("@/assets/images/bg2.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="mt-16 flex-1 items-center justify-start p-4">
        <Image
          source={require("@/assets/images/Runbout_partial.png")}
          className="mb-2 w-24"
          resizeMode="contain"
        />
        <View className="mb-12 w-[70%] text-center">
          <Text className="mb-5 text-center text-5xl font-semibold">
            Sign in to your Account
          </Text>
          <Text className="text-center">
            Enter your email and password to log in
          </Text>
        </View>
        <KeyboardAvoidingView behavior="padding" className="w-[80%]">
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="mb-2 mt-4 h-12 rounded-xl bg-white px-6 py-1 text-xl"
                  onChangeText={onChange}
                  value={value}
                  placeholder="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {errors.email && (
                  <Text className="mb-3 text-red-500">{errors.email.message}</Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View>
                <View className="relative">
                  <TextInput
                    className="h-12 rounded-xl bg-white px-6 py-1 pr-12 text-xl"
                    onChangeText={onChange}
                    value={value}
                    placeholder="Password"
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={handleButtonPress}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ transform: [{ translateY: -12 }] }}
                  >
                    <Image
                      source={require("@/assets/images/icons/eye.png")}
                      className="h-6 w-6"
                      style={{
                        opacity: showPassword ? 1 : 0.5,
                        tintColor: showPassword ? "#000000" : "#666666",
                      }}
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text className="mt-2 text-red-500">{errors.password.message}</Text>
                )}
              </View>
            )}
          />
          <View className="mt-3 flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Controller
                control={control}
                name="rememberMe"
                render={({ field: { onChange, value } }) => (
                  <Checkbox
                    value={value}
                    onValueChange={onChange}
                    color={value ? "#39B54A" : undefined}
                    className="mr-2"
                  />
                )}
              />
              <Text>Remember me</Text>
            </View>
            <TouchableOpacity>
              <Text className="text-[#00B0FF]">Forgot Your Password?</Text>
            </TouchableOpacity>
          </View>
          <Button
            title="Log in"
            variant="solid"
            color="primary"
            onPress={handleSubmit(handleLogin)}
            className="my-8 h-11 rounded-xl"
            disabled={isSubmitting}
          />
          <View className="my-4 flex-row items-center">
            <View className="h-px flex-1 bg-gray-400" />
            <Text className="text-md mx-2">Or continue with</Text>
            <View className="h-px flex-1 bg-gray-400" />
          </View>
          <View className="mt-8 w-full flex-row items-center justify-around">
            <SocialCard
              icon={
                <Image
                  source={require("@/assets/images/icons/Google_social.png")}
                />
              }
              onPress={() => console.log("google login")}
            />
            <SocialCard
              icon={
                <Image
                  source={require("@/assets/images/icons/facebook_social.png")}
                />
              }
              onPress={() => console.log("facebook login")}
            />
          </View>
          <View className="mt-32 flex-row items-center justify-center">
            <Text className="mr-2 text-lg">Don't have an account?</Text>
            <TouchableOpacity onPress={handleSignUpBtn}>
              <Text className="text-lg text-[#00B0FF]">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default Page;
