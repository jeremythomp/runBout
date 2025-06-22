import "@/global.css";
import { getAuth, onAuthStateChanged, FirebaseAuthTypes } from "@react-native-firebase/auth";
import { getFirestore, doc, getDoc } from "@react-native-firebase/firestore";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Slot, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const InitialLayout = ({ user, initializing }: { user: FirebaseAuthTypes.User | null; initializing: boolean }) => {
  useEffect(() => {
    if (initializing) return;
    
    if (!user) {
      // User not authenticated, redirect to public routes
      router.replace("/");
    } else {
      // User authenticated, check if onboarding is completed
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
          router.replace("/home");
        } else {
          router.replace("/onboarding");
        }
      } else {
        // User document doesn't exist, redirect to onboarding
        router.replace("/onboarding");
      }
    } catch (error) {
      console.error("Error checking onboarding status:", error);
      router.replace("/onboarding");
    }
  };
  
  return <Slot />;
};

export default function RootLayout() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

  const onUserAuthStateChanged = useCallback((user: FirebaseAuthTypes.User | null) => {
    console.log("onAuthStateChanged", user);
    setUser(user);
    if (initializing) setInitializing(false);
  }, [initializing]);

  useEffect(() => {
    const auth = getAuth();
    const subscriber = onAuthStateChanged(auth, onUserAuthStateChanged);
    return subscriber;
  }, [onUserAuthStateChanged]);

  const colorScheme = useColorScheme();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <InitialLayout user={user} initializing={initializing} />
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
