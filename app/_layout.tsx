import "@/global.css";
import { useInitializeSports } from "@/stores/sportsStore";
import { FirebaseAuthTypes, getAuth, onAuthStateChanged } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Slot, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const colorScheme = useColorScheme();
  const initializeSports = useInitializeSports();

  // Load Inter fonts
  const [fontsLoaded] = useFonts({
    'Inter': require('@/assets/fonts/Inter-Regular.ttf'),
    'Inter-Medium': require('@/assets/fonts/Inter-Medium.ttf'),
    'Inter-SemiBold': require('@/assets/fonts/Inter-SemiBold.ttf'),
    'Inter-Bold': require('@/assets/fonts/Inter-Bold.ttf'),
  });

  const onUserAuthStateChanged = useCallback((user: FirebaseAuthTypes.User | null) => {
    setUser(user);
    if (initializing) setInitializing(false);
  }, [initializing]);

  useEffect(() => {
    const auth = getAuth();
    const subscriber = onAuthStateChanged(auth, onUserAuthStateChanged);
    return subscriber;
  }, [onUserAuthStateChanged]);

  // Initialize sports store when app starts
  useEffect(() => {
    initializeSports();
  }, [initializeSports]);

  useEffect(() => {
    if (initializing) return;
    
    if (!user) {
      router.replace("/(auth)");
    } else {
      checkOnboardingStatus(user);
    }
  }, [user, initializing]);

  const checkOnboardingStatus = async (user: FirebaseAuthTypes.User) => {
    try {
      const db = getFirestore();
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData?.onboardingCompleted) {
          router.replace("/(app)/(tabs)/(home)");
        } else {
          // Check if this is a facility account
          if (userData?.isFacility || userData?.accountType === 'facility') {
            // Check onboarding step
            const step = userData?.onboardingStep || 1;
            if (step === 1) {
              router.replace("/(onboarding)/facility");
            } else if (step === 2) {
              router.replace("/(onboarding)/facility-step2");
            } else {
              router.replace("/(onboarding)/facility");
            }
          } else {
            router.replace("/(onboarding)");
          }
        }
      } else {
        router.replace("/(onboarding)");
      }
    } catch (error) {
      console.error("Error checking onboarding status:", error);
      router.replace("/(onboarding)");
    }
  };

  // Show loading screen while fonts are loading
  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <Slot />
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
