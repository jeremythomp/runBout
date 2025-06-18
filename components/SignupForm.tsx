import { zodResolver } from "@hookform/resolvers/zod";
import auth from "@react-native-firebase/auth";
import { FirebaseError } from "firebase/app";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Image,
  KeyboardAvoidingView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInput } from "react-native-gesture-handler";
import { z } from "zod";
import SocialCard from "./SocialCard";

const signupSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .max(50, "First name must be less than 50 characters"),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(50, "Last name must be less than 50 characters"),
    day: z
      .string()
      .min(1, "Day is required")
      .regex(/^(0?[1-9]|[12][0-9]|3[01])$/, "Please enter a valid day (1-31)"),
    month: z
      .string()
      .min(1, "Month is required")
      .regex(/^(0?[1-9]|1[0-2])$/, "Please enter a valid month (1-12)"),
    year: z
      .string()
      .min(4, "Year is required")
      .regex(/^(19|20)\d{2}$/, "Please enter a valid year"),
    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter, one lowercase letter, and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      const currentYear = new Date().getFullYear();
      const birthYear = parseInt(data.year);
      const age = currentYear - birthYear;
      return age >= 13;
    },
    {
      message: "You must be at least 13 years old",
      path: ["year"],
    }
  );

type SignupFormData = z.infer<typeof signupSchema>;

interface SignupFormProps {
  onSubmit?: (data: SignupFormData) => void;
}

const SignupForm: React.FC<SignupFormProps> = ({ onSubmit }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      day: "",
      month: "",
      year: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });

  const [loading, setLoading] = useState(false);

  const signUp = async () => {
    setLoading(true);
    try {
      await auth().createUserWithEmailAndPassword(email, password);
      alert("Check your emails!");
    } catch (e: any) {
      const err = e as FirebaseError;
      alert("Registration failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (data: SignupFormData) => {
    await signUp(data);
    if (onSubmit) {
      await onSubmit(data);
    }
  };

  return (
    <View className="gap-y-4">
      <KeyboardAvoidingView className="gap-y-4">
        <View className="flex-row items-center gap-x-2">
          <Controller
            control={control}
            name="firstName"
            render={({ field: { onChange, value } }) => (
              <View className="flex-1">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter first name"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                {errors.firstName && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.firstName.message}
                  </Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="lastName"
            render={({ field: { onChange, value } }) => (
              <View className="flex-1">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter last name"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                {errors.lastName && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.lastName.message}
                  </Text>
                )}
              </View>
            )}
          />
        </View>
        <Text>Date of Birth</Text>
        <View className="flex-row gap-x-2">
          <Controller
            control={control}
            name="day"
            render={({ field: { onChange, value } }) => (
              <View className="flex-1">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-center text-gray-900"
                  placeholder="Day"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="numeric"
                  maxLength={2}
                />
                {errors.day && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.day.message}
                  </Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="month"
            render={({ field: { onChange, value } }) => (
              <View className="flex-1">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-center text-gray-900"
                  placeholder="Month"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="numeric"
                  maxLength={2}
                />
                {errors.month && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.month.message}
                  </Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="year"
            render={({ field: { onChange, value } }) => (
              <View className="flex-1">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-center text-gray-900"
                  placeholder="Year"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="numeric"
                  maxLength={4}
                />
                {errors.year && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.year.message}
                  </Text>
                )}
              </View>
            )}
          />
        </View>
        <View className="flex gap-y-2">
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter your email"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {errors.email && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.email.message}
                  </Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter your password"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {errors.password && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.password.message}
                  </Text>
                )}
              </View>
            )}
          />
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Confirm your password"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {errors.confirmPassword && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.confirmPassword.message}
                  </Text>
                )}
              </View>
            )}
          />
        </View>
      </KeyboardAvoidingView>
      {/* Submit Button */}
      <TouchableOpacity
        className="items-center rounded-xl bg-[#00B0FF] py-2"
        onPress={handleSubmit(handleFormSubmit)}
        activeOpacity={0.8}
        disabled={isSubmitting || loading}
      >
        <Text className="text-lg font-semibold text-white">
          {isSubmitting || loading ? "Creating Account..." : "Sign Up"}
        </Text>
      </TouchableOpacity>

      <View className="gap-2">
        <Text className="text-center text-sm font-light">
          By signing up you are agreeing to our
          <Text
            onPress={() => console.log("Terms of Service")}
            className="font-semibold text-[#00B0FF]"
          >
            {" "}
            Terms of Service
          </Text>
          .
        </Text>
        <Text className="text-center text-sm font-light">
          View our{" "}
          <Text
            onPress={() => console.log("Privacy Policy")}
            className="font-semibold text-[#00B0FF]"
          >
            Privacy Policy
          </Text>
        </Text>
      </View>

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
    </View>
  );
};

export default SignupForm;
