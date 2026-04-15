import { FacilitySignupFormData, facilitySignupSchema } from "@/schemas/auth";
import LocationPicker from "@/components/LocationPicker";
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserWithEmailAndPassword, fetchSignInMethodsForEmail, getAuth } from "@react-native-firebase/auth";
import { doc, getFirestore, serverTimestamp, setDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import { FirebaseError } from "firebase/app";
import React, { useState } from 'react';
import { Controller, useForm } from "react-hook-form";
import { Alert, Image, Keyboard, Text, TouchableOpacity, View } from 'react-native';
import { TextInput } from 'react-native-gesture-handler';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

const mapFirebaseAuthError = (code?: string): string => {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a stronger password.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    default:
      return 'Registration failed. Please try again.';
  }
};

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
      address: undefined,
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
  const [termsModalVisible, setTermsModalVisible] = useState(false);

  const handleFormSubmit = async (data: FacilitySignupFormData) => {
    // Dismiss keyboard first
    Keyboard.dismiss();
    
    setLoading(true);
    try {
      const auth = getAuth();
      const db = getFirestore();
      
      // Check if user already exists
      const signInMethods = await fetchSignInMethodsForEmail(auth, data.email);
      if (signInMethods.length > 0) {
        setLoading(false);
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
        address: data.address.address,
        location: {
          latitude: data.address.latitude,
          longitude: data.address.longitude,
          address: data.address.address,
        },
        phone: data.phone,
        email: data.email,
        businessRegistrationNumber: data.businessRegistrationNumber,
        accountType: 'facility',
        onboardingCompleted: false,
        isFacility: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setLoading(false);
      
      // Navigate to facility onboarding (without alert for smoother UX)
      router.replace("/(onboarding)/facility");
      
    } catch (error: any) {
      const err = error as FirebaseError;
      setLoading(false);
      Alert.alert("Registration Failed", mapFirebaseAuthError(err.code));
      console.error("Facility signup error:", error);
    }
  };

  return (
    <KeyboardAwareScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 40 }}
      extraScrollHeight={20}
      enableOnAndroid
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
                  blurOnSubmit={false}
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
                  blurOnSubmit={false}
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
                  blurOnSubmit={false}
                />
                {errors.primaryContact && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.primaryContact.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Address with Location Picker */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, value } }) => (
              <View>
                <LocationPicker
                  value={value}
                  onLocationSelect={onChange}
                  placeholder="Select facility address"
                  required={true}
                  disableFacilityDetection={true}
                />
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
                    blurOnSubmit={false}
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
                    blurOnSubmit={false}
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
                  blurOnSubmit={false}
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
                  textContentType="newPassword"
                  autoComplete="password-new"
                  blurOnSubmit={false}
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
                  textContentType="newPassword"
                  autoComplete="password-new"
                  blurOnSubmit={false}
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
            onPress={() => {
              Keyboard.dismiss();
              handleSubmit(handleFormSubmit)();
            }}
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
              <TouchableOpacity onPress={() => setTermsModalVisible(true)}>
                <Text className="text-blue-600 underline">Terms of Service.</Text>
              </TouchableOpacity>
            </Text>
            <TouchableOpacity onPress={() => setTermsModalVisible(true)}>
              <Text className="mt-1 text-center text-sm text-blue-600 underline">
                View our Privacy Policy
              </Text>
            </TouchableOpacity>
          </View>
          </View>

      {/* Terms and Conditions Modal */}
      <TermsAndConditionsModal
        visible={termsModalVisible}
        onClose={() => setTermsModalVisible(false)}
      />
    </KeyboardAwareScrollView>
  )
}

export default SignupFormFacility