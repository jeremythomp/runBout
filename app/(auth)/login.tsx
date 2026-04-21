/* eslint-disable react/no-unescaped-entities */
/* eslint-disable import/no-named-as-default */
import Button from "@/components/Button";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal";
import { LoginFormData, loginSchema } from "@/schemas/auth";
import { getSocialIcon, getUiIcon } from "@/utils/icons";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/utils/notificationPreferences";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth, GoogleAuthProvider, signInWithCredential, signInWithEmailAndPassword } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import Checkbox from "expo-checkbox";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
    Dimensions,
    Image,
    ImageBackground,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";


const Page = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [forgotPasswordVisible, setForgotPasswordVisible] = useState(false);
  const { width, height } = Dimensions.get("window");

  useEffect(() => {
    // Configure Google Sign-In
    GoogleSignin.configure({
      webClientId: '322973058686-vb0bl270js0mdkjb56ulghjstq8avrim.apps.googleusercontent.com',
    });
  }, []);

  const {
    control,
    handleSubmit,
    watch,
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

  // Helper function to format error messages to be more human-readable
  const formatErrorMessage = (error: any): string => {
    // If error is a string, try to clean it up
    if (typeof error === 'string') {
      // Remove technical error codes like [auth/internal-error]
      return error.replace(/\[auth\/[^\]]+\]\s*/g, '').trim();
    }
    
    // If error has a message, clean it up
    if (error?.message) {
      return error.message.replace(/\[auth\/[^\]]+\]\s*/g, '').trim();
    }
    
    return 'An unexpected error occurred. Please try again.';
  };

  // Helper function to check if error is a user cancellation
  const isCancellationError = (error: any): boolean => {
    if (!error) return true;
    
    // Check for known cancellation codes
    const cancellationCodes = [
      'sign_in_cancelled',
      'sign_in_required',
      '10', // Numeric code for cancellation
    ];
    
    if (error.code && cancellationCodes.includes(error.code.toString())) {
      return true;
    }
    
    // Check if error message indicates cancellation
    const errorMessage = error.message?.toLowerCase() || '';
    if (errorMessage.includes('cancelled') || errorMessage.includes('canceled')) {
      return true;
    }
    
    // For auth/internal-error, check if it might be a cancellation
    // This is a heuristic - if the message is very generic, it might be cancellation
    if (error.code === 'auth/internal-error') {
      const message = error.message?.toLowerCase() || '';
      // If it's just the generic "internal error" message, it might be cancellation
      if (message.includes('internal error') && message.length < 50) {
        return true;
      }
    }
    
    return false;
  };

  const handleLogin = async (data: LoginFormData) => {
    // Clear any previous errors
    setLoginError(null);
    setGoogleError(null);
    
    try {
      const auth = getAuth();
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      
      // Navigation will be handled by the auth state listener in _layout.tsx
      // No need to manually navigate here
      
    } catch (error: any) {
      console.error("Login error:", error);
      
      let errorMessage = "An error occurred during login. Please try again.";
      
      if (error?.code) {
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
          case 'auth/internal-error':
            errorMessage = "An internal error occurred. Please try again.";
            break;
          default:
            errorMessage = formatErrorMessage(error);
        }
      } else {
        errorMessage = formatErrorMessage(error);
      }
      
      setLoginError(errorMessage);
    }
  };

  const handleSignUpBtn = () => {
    router.push('/signupChoice');
  };

  const handleGoogleSignIn = async () => {
    // Clear any previous errors
    setLoginError(null);
    setGoogleError(null);
    setGoogleLoading(true);
    
    try {
      // Check if device supports Google Play Services
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // Get user info from Google
      const userInfo = await GoogleSignin.signIn();
      
      // Check if user cancelled or if idToken is missing
      if (!userInfo || !userInfo.data?.idToken) {
        // User cancelled sign-in, silently return
        setGoogleLoading(false);
        return;
      }
      
      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(
        userInfo.data.idToken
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
            friends: [],
            signUpMethod: 'google',
            notificationPreferences: DEFAULT_NOTIFICATION_PREFERENCES,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
        
        // Navigation handled by auth state listener in _layout.tsx
        
      } catch (firestoreError) {
        console.error('Error handling user document:', firestoreError);
        setGoogleError('Signed in successfully but failed to save user data.');
      }
      
    } catch (error: any) {
      // Handle user cancellation gracefully (don't show error or log if user cancels)
      if (isCancellationError(error)) {
        // User cancelled sign-in, silently return without showing error
        setGoogleLoading(false);
        return;
      }
      
      // Only log non-cancellation errors
      console.error('Google Sign-In Error:', error);
      
      let errorMessage = 'Google sign-in failed. Please try again.';
      
      if (error?.code) {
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
          case 'auth/internal-error':
            errorMessage = 'An error occurred during sign-in. Please try again.';
            break;
          default:
            errorMessage = formatErrorMessage(error);
        }
      } else {
        errorMessage = formatErrorMessage(error);
      }
      
      setGoogleError(errorMessage);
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
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="mt-16 flex-1 items-center justify-start p-4" style={{ alignItems: 'center' }}>
        <Image
          source={require("@/assets/images/Runbout_partial.png")}
          className="-mt-2 w-24 self-center"
          resizeMode="contain"
        />
        <View className="mb-12 w-full px-4">
          <Text className="mb-5 text-center text-5xl font-semibold">
            Sign in to your Account
          </Text>
          <Text className="text-center">
            Enter your email and password to log in
          </Text>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="w-[80%] self-center">
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View>
                <TextInput
                  className="mb-2 mt-4 h-12 rounded-xl bg-white px-6 py-1 text-xl"
                  onChangeText={(text) => {
                    onChange(text);
                    // Clear login error when user starts typing
                    if (loginError) {
                      setLoginError(null);
                    }
                  }}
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
                    onChangeText={(text) => {
                      onChange(text);
                      // Clear login error when user starts typing
                      if (loginError) {
                        setLoginError(null);
                      }
                    }}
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
                      source={getUiIcon('eye')}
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
              <View className="mb-4 mt-4 flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <Checkbox
                    value={value}
                    onValueChange={onChange}
                    style={{ marginRight: 8 }}
                  />
                  <Text className="text-gray-700">Remember me</Text>
                </View>
                <TouchableOpacity onPress={() => setForgotPasswordVisible(true)}>
                  <Text className="text-[#00B0FF]">Forgot Password?</Text>
                </TouchableOpacity>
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
          {/* Inline error display for login errors */}
          {loginError && (
            <Text className="mb-2 text-center text-red-500">{loginError}</Text>
          )}
          {/* Inline error display for Google sign-in errors */}
          {googleError && (
            <Text className="mb-2 text-center text-red-500">{googleError}</Text>
          )}
          <View className="my-6 w-full flex-row items-center">
            <View className="h-px flex-1 bg-gray-400" />
            <Text className="mx-4 text-gray-500">or continue with</Text>
            <View className="h-px flex-1 bg-gray-400" />
          </View>
          <TouchableOpacity
            onPress={handleGoogleSignIn}
            disabled={googleLoading}
            className="mb-4 h-12 w-full flex-row items-center justify-center rounded-xl"
            style={{
              backgroundColor: googleLoading ? '#f0f0f0' : '#ffffff',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 3.84,
              elevation: 5,
            }}
            activeOpacity={0.7}
          >
            <Image
              source={getSocialIcon('google')}
              style={{ width: 24, height: 24, opacity: googleLoading ? 0.5 : 1 }}
              resizeMode="contain"
            />
            <Text className="ml-3 text-base font-semibold text-gray-700">
              {googleLoading ? 'Signing in...' : 'Sign in with Google'}
            </Text>
          </TouchableOpacity>
          <View className="mt-8 flex-row items-center justify-center">
            <Text className="mr-2 text-lg">Don't have an account?</Text>
            <TouchableOpacity onPress={handleSignUpBtn}>
              <Text className="text-lg text-[#00B0FF]">Sign Up</Text>
            </TouchableOpacity>
          </View>
          <View className="mt-4 items-center">
            <TouchableOpacity onPress={() => setTermsModalVisible(true)}>
              <Text className="text-sm text-[#00B0FF] underline">Terms of Service</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        {/* Terms and Conditions Modal */}
        <TermsAndConditionsModal
          visible={termsModalVisible}
          onClose={() => setTermsModalVisible(false)}
        />

        {/* Forgot Password Modal */}
        <ForgotPasswordModal
          visible={forgotPasswordVisible}
          onClose={() => setForgotPasswordVisible(false)}
          initialEmail={watch('email')}
        />
      </SafeAreaView>
      </TouchableWithoutFeedback>
    </ImageBackground>
  );
};

export default Page;
