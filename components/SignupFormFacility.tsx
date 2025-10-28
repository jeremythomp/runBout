import { FacilitySignupFormData, facilitySignupSchema } from "@/schemas/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserWithEmailAndPassword, fetchSignInMethodsForEmail, getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, serverTimestamp, setDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import { FirebaseError } from "firebase/app";
import React, { useState } from 'react';
import { Controller, useForm } from "react-hook-form";
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface SignupFormFacilityProps {
  onSubmit?: (data: FacilitySignupFormData) => void;
}

const SignupFormFacility: React.FC<SignupFormFacilityProps> = ({ onSubmit }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FacilitySignupFormData>({
    resolver: zodResolver(facilitySignupSchema),
    defaultValues: {
      facilityName: "",
      facilityType: "",
      primaryContact: "",
      address: "",
      phone: "",
      email: "",
      businessRegistrationNumber: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = async (data: FacilitySignupFormData) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const db = getFirestore();
      
      // Check if user already exists
      const signInMethods = await fetchSignInMethodsForEmail(auth, data.email);
      if (signInMethods.length > 0) {
        Alert.alert("Error", "An account with this email already exists. Please use a different email or try logging in.");
        return;
      }

      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      // Store facility data in Firestore
      await setDoc(doc(db, 'users', user.uid), {
        facilityName: data.facilityName,
        facilityType: data.facilityType,
        primaryContact: data.primaryContact,
        address: data.address,
        phone: data.phone,
        email: data.email,
        businessRegistrationNumber: data.businessRegistrationNumber,
        accountType: 'facility',
        onboardingCompleted: false,
        isFacility: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      Alert.alert("Success", "Facility account created successfully!");
      
      // Navigate to facility onboarding
      router.replace("/(onboarding)/facility");
      
    } catch (error: any) {
      const err = error as FirebaseError;
      Alert.alert("Registration Failed", err.message);
      console.error("Facility signup error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="gap-y-4"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        <View className="gap-y-4">
          {/* Facility Name */}
          <Controller
            control={control}
            name="facilityName"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Facility Name"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                {errors.facilityName && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.facilityName.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Facility Type */}
          <Controller
            control={control}
            name="facilityType"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Facility Type"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                {errors.facilityType && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.facilityType.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Primary Contact */}
          <Controller
            control={control}
            name="primaryContact"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Primary Contact"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                {errors.primaryContact && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.primaryContact.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, value } }) => (
              <View className="relative">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 pr-12 text-gray-900"
                  placeholder="Address"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                />
                <View className="absolute right-3 top-3">
                  <Image
                    source={require("@/assets/images/icons/sports/Runbout_Icons__MapView.png")}
                    style={{ width: 20, height: 20, opacity: 0.6 }}
                    resizeMode="contain"
                  />
                </View>
                {errors.address && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.address.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Phone & Email Grouped */}
          <View className="flex-row items-center gap-x-2">
            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, value } }) => (
                <View className="flex-1">
                  <TextInput
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="Phone"
                    placeholderTextColor="#9CA3AF"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="phone-pad"
                    maxLength={15}
                  />
                  {errors.phone && (
                    <Text className="mt-1 text-xs text-red-500">
                      {errors.phone.message}
                    </Text>
                  )}
                </View>
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <View className="flex-1">
                  <TextInput
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="Email"
                    placeholderTextColor="#9CA3AF"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  {errors.email && (
                    <Text className="mt-1 text-xs text-red-500">
                      {errors.email.message}
                    </Text>
                  )}
                </View>
              )}
            />
          </View>

          {/* Business Registration Number */}
          <Controller
            control={control}
            name="businessRegistrationNumber"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Business Registration Number"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="characters"
                />
                {errors.businessRegistrationNumber && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.businessRegistrationNumber.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Password */}
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View className="relative">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 pr-12 text-gray-900"
                  placeholder="Password"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3"
                >
                  <Image
                    source={require("@/assets/images/icons/eye.png")}
                    style={{ width: 20, height: 20, opacity: 0.6 }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
                {errors.password && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.password.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Confirm Password */}
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, value } }) => (
              <View className="relative">
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 pr-12 text-gray-900"
                  placeholder="Confirm Password"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3"
                >
                  <Image
                    source={require("@/assets/images/icons/eye.png")}
                    style={{ width: 20, height: 20, opacity: 0.6 }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
                {errors.confirmPassword && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.confirmPassword.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Continue Button */}
          <TouchableOpacity
            onPress={handleSubmit(handleFormSubmit)}
            disabled={loading || isSubmitting}
            className={`rounded-lg py-3 ${
              loading || isSubmitting
                ? "bg-gray-300"
                : "bg-blue-600 active:bg-blue-700"
            }`}
          >
            <Text className="text-center text-lg font-semibold text-white">
              {loading ? "Creating Account..." : "Continue"}
            </Text>
          </TouchableOpacity>

          {/* Helper Text */}
          <Text className="mt-2 text-center text-xs text-gray-500">
            All fields are required. Please ensure all information is accurate.
          </Text>

          {/* Terms and Privacy */}
          <View className="mt-4">
            <Text className="text-center text-sm text-gray-600">
              By signing up you are agreeing to our{" "}
              <Text className="text-blue-600">Terms of Service.</Text>
            </Text>
            <Text className="mt-1 text-center text-sm text-blue-600">
              View our Privacy Policy
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export default SignupFormFacility