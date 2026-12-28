import "@/global.css";
import { ToastProvider } from "@/context/useToast";
import { useEventStore } from "@/stores/eventStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { useRequestStore } from "@/stores/requestStore";
import { useInitializeSports } from "@/stores/sportsStore";
import { useAdminStore } from "@/stores/adminStore";
import { useFacilityMembershipStore } from "@/stores/facilityMembershipStore";
import { useUserStore, getInitials, User } from "@/stores/userStore";
import {
  isUserAccountBlocked,
  signOutAndShowAccountBlocked,
} from "@/utils/accountBlocked";
import { FirebaseAuthTypes, getAuth, onAuthStateChanged } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore } from "@react-native-firebase/firestore";
import {
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Slot, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Button, Image, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
      <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 12 }}>Something went wrong</Text>
      <Text style={{ color: "#666", marginBottom: 24, textAlign: "center" }}>{error.message}</Text>
      <Button onPress={retry} title="Try Again" />
    </View>
  );
}

function AuthRouteSplash(): ReactElement {
  return (
    <View style={authRouteSplashStyles.root} pointerEvents="none">
      <Image
        source={require("@/assets/images/Runbout__FC_Icon.png")}
        style={authRouteSplashStyles.logo}
        resizeMode="contain"
      />
      <ActivityIndicator size="large" color="#00B0FF" style={authRouteSplashStyles.spinner} />
    </View>
  );
}

const authRouteSplashStyles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  logo: {
    width: 120,
    height: 120,
  },
  spinner: {
    marginTop: 24,
  },
});

export default function RootLayout() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  /** True while resolving Firestore user doc and calling router.replace after sign-in */
  const [isResolvingAuthRoute, setIsResolvingAuthRoute] = useState(false);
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

  const checkOnboardingStatus = useCallback(async (
    firebaseUser: FirebaseAuthTypes.User,
    isCancelled: () => boolean,
    retryCount: number = 0,
  ) => {
    try {
      const db = getFirestore();
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

      if (isCancelled()) return;

      if (!userDoc.exists()) {
        // For brand-new users, the Firestore doc may not be written yet because
        // onAuthStateChanged fires before setDoc() completes in the signup form.
        // Retry up to 3 times with a 600ms delay before falling back.
        const creationTime = firebaseUser.metadata.creationTime;
        const isNewUser = creationTime
          ? Date.now() - new Date(creationTime).getTime() < 10000
          : false;
        if (isNewUser && retryCount < 3) {
          await new Promise(r => setTimeout(r, 600));
          if (isCancelled()) return;
          return checkOnboardingStatus(firebaseUser, isCancelled, retryCount + 1);
        }
        useUserStore.getState().setCurrentUser(null);
        router.replace("/(onboarding)");
        return;
      }

      const userData = userDoc.data();

      const blockedReason = isUserAccountBlocked({
        suspended: userData?.suspended,
        deactivated: userData?.deactivated,
      });
      if (blockedReason) {
        if (isCancelled()) return;
        await signOutAndShowAccountBlocked(blockedReason);
        return;
      }

      // Populate userStore with fetched data before navigation
      // This ensures useIsFacility() returns correct value immediately
      const isFacility = userData?.isFacility || false;
      const displayName = isFacility
        ? userData?.facilityName || 'Unknown Facility'
        : userData?.displayName || (userData?.firstName && userData?.lastName
          ? `${userData.firstName} ${userData.lastName}`.trim()
          : 'Unknown User');

      const storeUser: User = {
        id: userDoc.id,
        displayName: displayName,
        initials: getInitials(displayName),
        email: userData?.email || '',
        firstName: userData?.firstName || '',
        lastName: userData?.lastName || '',
        profilePicture: userData?.profilePicture || '',
        selectedSports: userData?.selectedSports || [],
        createdAt: userData?.createdAt?.toDate?.() || new Date(),
        updatedAt: userData?.updatedAt?.toDate?.() || new Date(),
        isFacility: isFacility,
        facilityStatus: userData?.facilityStatus,
        isPlatformAdmin: userData?.isPlatformAdmin || false,
        suspended: userData?.suspended || false,
        deactivated: userData?.deactivated || false,
        accountType: userData?.accountType || (isFacility ? 'facility' : 'individual'),
        // Facility-specific fields
        facilityName: userData?.facilityName || '',
        facilityType: userData?.facilityType || '',
        primaryContact: userData?.primaryContact || '',
        address: userData?.address || '',
        phone: userData?.phone || '',
        businessRegistrationNumber: userData?.businessRegistrationNumber || '',
        description: userData?.description || '',
        openingHours: userData?.openingHours || {},
        amenities: userData?.amenities || [],
        equipment: userData?.equipment || [],
        facilityFeatures: userData?.facilityFeatures || [],
        fieldTypes: userData?.fieldTypes || [],
      };

      // Set the user in store BEFORE navigating
      useUserStore.getState().setCurrentUser(storeUser);

      if (isCancelled()) return;

      if (userData?.isPlatformAdmin) {
        router.replace("/(app)/(admin)/(dashboard)");
      } else if (userData?.onboardingCompleted) {
        router.replace("/(app)/(tabs)/(home)");
      } else {
        // Check if this is a facility account
        if (isFacility || userData?.accountType === 'facility') {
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
    } catch (error) {
      if (isCancelled()) return;
      console.error("Error checking onboarding status:", error);
      useUserStore.getState().setCurrentUser(null);
      router.replace("/(onboarding)");
    }
  }, []);

  useEffect(() => {
    if (initializing) return;

    let cancelled = false;

    if (!user) {
      setIsResolvingAuthRoute(false);
      // Clear all stores when user logs out to prevent stale data fetches
      useUserStore.getState().reset();
      useEventStore.getState().reset();
      useRequestStore.getState().reset();
      useNotificationStore.getState().reset();
      useAdminStore.getState().reset();
      useFacilityMembershipStore.getState().reset();
      router.replace("/(auth)");
    } else {
      setIsResolvingAuthRoute(true);
      void (async () => {
        try {
          await checkOnboardingStatus(user, () => cancelled);
        } finally {
          if (!cancelled) {
            setIsResolvingAuthRoute(false);
          }
        }
      })();
    }

    return () => { cancelled = true; };
  }, [user, initializing, checkOnboardingStatus]);

  // Show loading screen while fonts are loading
  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ToastProvider>
        <ThemeProvider value={DefaultTheme}>
          <View style={{ flex: 1 }}>
            <Slot />
            {isResolvingAuthRoute ? <AuthRouteSplash /> : null}
          </View>
          <StatusBar style="dark" />
        </ThemeProvider>
      </ToastProvider>
    </GestureHandlerRootView>
  );
}
