import { SignupFormData, signupSchema } from "@/schemas/auth";
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal";
import { getSocialIcon } from "@/utils/icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserWithEmailAndPassword, fetchSignInMethodsForEmail, getAuth, GoogleAuthProvider, signInWithCredential, updateProfile } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { FirebaseError } from "firebase/app";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
    Alert,
    Image,
    Keyboard,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { TextInput } from "react-native-gesture-handler";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import SocialCard from "./SocialCard";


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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);

  useEffect(() => {
    // Configure Google Sign-In
    GoogleSignin.configure({
      webClientId: '322973058686-vb0bl270js0mdkjb56ulghjstq8avrim.apps.googleusercontent.com',
    });
  }, []);

  const signUp = async (data: SignupFormData) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const db = getFirestore();
      
      // Check if user already exists
      const signInMethods = await fetchSignInMethodsForEmail(auth, data.email);
      if (signInMethods.length > 0) {
        Alert.alert("Account Exists", "An account with this email already exists. Please use a different email or try logging in.");
        return;
      }

      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;
      
      // Update user profile
      await updateProfile(user, {
        displayName: `${data.firstName} ${data.lastName}`
      });

      // Store additional user data in Firestore
      await setDoc(doc(db, 'users', user.uid), {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        dateOfBirth: {
          day: parseInt(data.day),
          month: parseInt(data.month),
          year: parseInt(data.year)
        },
        onboardingCompleted: false,
        selectedSports: [],
        friends: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      Alert.alert("Success", "Account created successfully! You are now logged in.");

    } catch (e: any) {
      const err = e as FirebaseError;
      Alert.alert("Registration Failed", mapFirebaseAuthError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (data: SignupFormData) => {
    Keyboard.dismiss();
    await signUp(data);
    if (onSubmit) {
      onSubmit(data);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setGoogleLoading(true);
      
      // Check if device supports Google Play Services
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // Get user info from Google
      const userInfo = await GoogleSignin.signIn();
      
      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(
        userInfo.data?.idToken || null
      );
      
      // Sign-in the user with the credential
      const auth = getAuth();
      const userCredential = await signInWithCredential(auth, googleCredential);
      const user = userCredential.user;
      
      // Check if this is a new user or existing user
      const db = getFirestore();
      const userDocRef = doc(db, 'users', user.uid);
      
      try {
        const userDoc = await getDoc(userDocRef);
        
        if (!userDoc.exists()) {
          // New user - create user document in Firestore
          const displayName = user.displayName || '';
          const nameParts = displayName.split(' ');
          const firstName = nameParts[0] || '';
          const lastName = nameParts.slice(1).join(' ') || '';
          
          await setDoc(userDocRef, {
            firstName: firstName,
            lastName: lastName,
            email: user.email,
            dateOfBirth: {
              day: null,
              month: null,
              year: null
            },
            onboardingCompleted: false,
            selectedSports: [],
            friends: [],
            signUpMethod: 'google',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          
          Alert.alert(
            'Account Created',
            'Your Google account has been successfully linked! Please complete your profile.',
            [{ text: 'OK' }]
          );
        } else {
          Alert.alert(
            'Welcome Back',
            'You have successfully signed in with Google!',
            [{ text: 'OK' }]
          );
        }
      } catch (firestoreError) {
        console.error('Error creating user document:', firestoreError);
        Alert.alert('Error', 'Account created but failed to save user data. Please try again.');
      }
      
    } catch (error: any) {
      console.error('Google Sign-Up Error:', error);
      
      // Handle null/undefined error or user cancellation gracefully
      if (!error || error?.code === 'sign_in_cancelled' || error?.code === 'sign_in_required') {
        // User cancelled sign-in or error is null/undefined, don't show error
        return;
      }
      
      let errorMessage = 'Google sign-up failed. Please try again.';
      
      // Only proceed with error handling if error exists
      if (error) {
        if (error.code) {
          switch (error.code) {
            case 'auth/account-exists-with-different-credential':
              errorMessage = 'An account already exists with this email using a different sign-in method.';
              break;
            case 'auth/email-already-in-use':
              errorMessage = 'This email is already registered. Please try signing in instead.';
              break;
            case 'auth/network-request-failed':
              errorMessage = 'Network error. Please check your connection and try again.';
              break;
            default:
              errorMessage = error.message || errorMessage;
          }
        } else if (error.message) {
          // If there's no code but there's a message, use it
          errorMessage = error.message;
        }
        
        Alert.alert('Google Sign-Up Failed', errorMessage);
      }
    } finally {
      setGoogleLoading(false);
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
          <View className="flex-row items-center gap-x-2">
            <Controller
              control={control}
              name="firstName"
              render={({ field: { onChange, value } }) => (
                <View className="flex-1">
                  <TextInput
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="Enter first name"
                    placeholderTextColor="#9CA3AF"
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
                    placeholderTextColor="#9CA3AF"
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

          {/* Date of Birth */}
          <View className="flex-row items-center gap-x-2">
            <Controller
              control={control}
              name="day"
              render={({ field: { onChange, value } }) => (
                <View className="flex-1">
                  <TextInput
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="DD"
                    placeholderTextColor="#9CA3AF"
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
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="MM"
                    placeholderTextColor="#9CA3AF"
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
                    className="rounded-lg bg-white px-4 py-3 text-gray-900"
                    placeholder="YYYY"
                    placeholderTextColor="#9CA3AF"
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

          {/* Email */}
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter email"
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

          {/* Password */}
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Enter password"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry
                />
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
              <View>
                <TextInput
                  className="rounded-lg bg-white px-4 py-3 text-gray-900"
                  placeholder="Confirm password"
                  placeholderTextColor="#9CA3AF"
                  value={value}
                  onChangeText={onChange}
                  secureTextEntry
                />
                {errors.confirmPassword && (
                  <Text className="mt-1 text-xs text-red-500">
                    {errors.confirmPassword.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Terms Acceptance */}
          <View className="mt-2">
            <Text className="text-center text-sm text-gray-600">
              By signing up you are agreeing to our{" "}
              <TouchableOpacity onPress={() => setTermsModalVisible(true)}>
                <Text className="text-blue-600 underline">Terms of Service.</Text>
              </TouchableOpacity>
            </Text>
          </View>

          {/* Sign Up Button */}
          <TouchableOpacity
            onPress={handleSubmit(handleFormSubmit)}
            disabled={loading || isSubmitting}
            className={`mt-4 rounded-lg py-3 ${
              loading || isSubmitting
                ? "bg-gray-300"
                : "bg-blue-600 active:bg-blue-700"
            }`}
          >
            <Text className="text-center text-lg font-semibold text-white">
              {loading ? "Creating Account..." : "Sign Up"}
            </Text>
          </TouchableOpacity>

          {/* Divider */}
          <View className="my-4 flex-row items-center">
            <View className="h-px flex-1 bg-gray-300" />
            <Text className="mx-3 text-gray-600">Or continue with</Text>
            <View className="h-px flex-1 bg-gray-300" />
          </View>

          {/* Social Sign Up */}
          <View className="flex-row items-center justify-between gap-x-4">
            <TouchableOpacity
              onPress={handleGoogleSignUp}
              disabled={googleLoading}
              style={{
                width: 94,
                height: 82,
                backgroundColor: googleLoading ? '#f0f0f0' : '#ffffff',
                borderRadius: 12,
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.1,
                shadowRadius: 3.84,
                elevation: 5,
              }}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center justify-center">
                <Image
                  source={getSocialIcon('google')}
                  style={{
                    width: 32,
                    height: 32,
                    opacity: googleLoading ? 0.5 : 1,
                  }}
                  resizeMode="contain"
                />
              </View>
            </TouchableOpacity>
            
            <SocialCard
              icon={
                <Image
                  source={getSocialIcon('facebook')}
                  style={{
                    width: 32,
                    height: 32,
                    opacity: googleLoading ? 0.5 : 1,
                  }}
                  resizeMode="contain"
                />
              }
              onPress={() => {}}
             
            />
          </View>
        </View>
      {/* Terms and Conditions Modal */}
      <TermsAndConditionsModal
        visible={termsModalVisible}
        onClose={() => setTermsModalVisible(false)}
      />
    </KeyboardAwareScrollView>
  );
};

export default SignupForm;
