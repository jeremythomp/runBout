import { zodResolver } from "@hookform/resolvers/zod";
import auth, { getAuth, createUserWithEmailAndPassword, fetchSignInMethodsForEmail, updateProfile } from "@react-native-firebase/auth";
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from "@react-native-firebase/firestore";
import { FirebaseError } from "firebase/app";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInput } from "react-native-gesture-handler";
import { signupSchema, SignupFormData } from "@/schemas/auth";
import SocialCard from "./SocialCard";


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

  useEffect(() => {
    // Configure Google Sign-In
    GoogleSignin.configure({
      webClientId: '321728085481-uilrfu4omeud5t6uegk86qek7dlv6jeu.apps.googleusercontent.com',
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
        alert("An account with this email already exists. Please use a different email or try logging in.");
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      alert("Account created successfully! You are now logged in.");
      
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
      const googleCredential = auth.GoogleAuthProvider.credential(
        userInfo.data?.idToken || null
      );
      
      // Sign-in the user with the credential
      const userCredential = await auth().signInWithCredential(googleCredential);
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
      
      let errorMessage = 'Google sign-up failed. Please try again.';
      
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
      }
      
      Alert.alert('Google Sign-Up Failed', errorMessage);
    } finally {
      setGoogleLoading(false);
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
          <Image
            source={require("@/assets/images/icons/Google_social.png")}
            style={{
              width: 32,
              height: 32,
              opacity: googleLoading ? 0.5 : 1,
            }}
            resizeMode="contain"
          />
        </TouchableOpacity>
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
