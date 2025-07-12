/* eslint-disable react/no-unescaped-entities */
/* eslint-disable import/no-named-as-default */
import Button from "@/components/Button";
import SocialCard from "@/components/SocialCard";
import { LoginFormData, loginSchema } from "@/schemas/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth, GoogleAuthProvider, signInWithCredential, signInWithEmailAndPassword } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import Checkbox from "expo-checkbox";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
    Alert,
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


const Page = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { width, height } = Dimensions.get("window");

  useEffect(() => {
    // Configure Google Sign-In
    GoogleSignin.configure({
      webClientId: '321728085481-q4j1sjne0ks92rlsbc10ms0uurejtkki.apps.googleusercontent.com',
    });
  }, []);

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
    try {
      console.log("Attempting login with:", data.email);
      
      const auth = getAuth();
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      
      console.log("Login successful:", userCredential.user.email);
      
      // Navigation will be handled by the auth state listener in _layout.tsx
      // No need to manually navigate here
      
    } catch (error: any) {
      console.error("Login error:", error);
      
      let errorMessage = "An error occurred during login. Please try again.";
      
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = "No account found with this email address.";
          break;
        case 'auth/wrong-password':
          errorMessage = "Incorrect password. Please try again.";
          break;
        case 'auth/invalid-email':
          errorMessage = "Please enter a valid email address.";
          break;
        case 'auth/user-disabled':
          errorMessage = "This account has been disabled.";
          break;
        case 'auth/too-many-requests':
          errorMessage = "Too many failed login attempts. Please try again later.";
          break;
        case 'auth/network-request-failed':
          errorMessage = "Network error. Please check your connection and try again.";
          break;
        default:
          errorMessage = error.message || errorMessage;
      }
      
      Alert.alert("Login Failed", errorMessage);
    }
  };

  const handleSignUpBtn = () => {
    router.push('/signup');
  };

  const handleGoogleSignIn = async () => {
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
      
      // Check if user document exists in Firestore
      const db = getFirestore();
      const userDocRef = doc(db, 'users', user.uid);
      
      try {
        const userDoc = await getDoc(userDocRef);
        
        if (!userDoc.exists()) {
          // New user - create user document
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
        }
        
        console.log('Google Sign-In successful:', user.email);
        // Navigation handled by auth state listener in _layout.tsx
        
      } catch (firestoreError) {
        console.error('Error handling user document:', firestoreError);
        Alert.alert('Warning', 'Signed in successfully but failed to save user data.');
      }
      
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      
      let errorMessage = 'Google sign-in failed. Please try again.';
      
      if (error.code) {
        switch (error.code) {
          case 'auth/account-exists-with-different-credential':
            errorMessage = 'An account exists with this email using a different sign-in method.';
            break;
          case 'auth/network-request-failed':
            errorMessage = 'Network error. Please check your connection and try again.';
            break;
          case 'auth/user-disabled':
            errorMessage = 'This account has been disabled.';
            break;
          default:
            errorMessage = error.message || errorMessage;
        }
      }
      
      Alert.alert('Google Sign-In Failed', errorMessage);
    } finally {
      setGoogleLoading(false);
    }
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
          className="-mt-2 w-24"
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
          <Controller
            control={control}
            name="rememberMe"
            render={({ field: { onChange, value } }) => (
              <View className="mb-4 mt-4 flex-row items-center">
                <Checkbox
                  value={value}
                  onValueChange={onChange}
                  style={{ marginRight: 8 }}
                />
                <Text className="text-gray-700">Remember me</Text>
              </View>
            )}
          />
          <Button
            title="Login"
            onPress={handleSubmit(handleLogin)}
            disabled={isSubmitting}
            loading={isSubmitting}
            className="mb-4 h-12 w-full"
          />
          <View className="mt-8 w-full flex-row items-center justify-around">
            <TouchableOpacity
              onPress={handleGoogleSignIn}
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
