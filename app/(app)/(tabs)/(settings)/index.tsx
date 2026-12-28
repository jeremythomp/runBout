import Button from "@/components/Button";
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal";
import { leaveMembership } from "@/services/FacilityMembershipService";
import {
  useActiveMemberships,
  useLoadUserMemberships,
  useFacilityMembershipStore,
} from "@/stores/facilityMembershipStore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth, signOut } from "@react-native-firebase/auth";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Alert, ScrollView, Switch, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "@/stores/userStore";
import { normalizeNotificationPreferences } from "@/utils/notificationPreferences";

interface SettingItemProps {
  label: string;
  onPress?: () => void;
  showArrow?: boolean;
  rightElement?: React.ReactNode;
}

const SettingItem: React.FC<SettingItemProps> = ({
  label,
  onPress,
  showArrow = true,
  rightElement,
}) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={!onPress}
    className="flex-row items-center justify-between border-b border-gray-300 py-5 active:opacity-70"
  >
    <Text className="text-base text-gray-900">{label}</Text>
    <View className="flex-row items-center gap-x-2">
      {rightElement}
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={18} color="#333" />
      )}
    </View>
  </TouchableOpacity>
);

const Settings = () => {
  const loadCurrentUser = useUserStore((s) => s.loadCurrentUser);
  const currentUser = useUserStore((s) => s.currentUser);
  const updateNotificationPreferences = useUserStore(
    (s) => s.updateNotificationPreferences
  );
  const activeMemberships = useActiveMemberships();
  const loadUserMemberships = useLoadUserMemberships();
  const clearActiveManagedFacilityIfRevoked =
    useFacilityMembershipStore.getState().clearActiveManagedFacilityIfRevoked;
  const prefs = normalizeNotificationPreferences(currentUser?.notificationPreferences);

  const [signingOut, setSigningOut] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadCurrentUser(true);
      if (currentUser?.id && !currentUser.isFacility) {
        void loadUserMemberships(currentUser.id, true);
      }
    }, [loadCurrentUser, currentUser?.id, currentUser?.isFacility, loadUserMemberships])
  );

  const handleLeaveFacilityAdmin = useCallback(
    (membershipId: string, facilityName: string, facilityId: string) => {
      Alert.alert(
        "Revoke admin access",
        `Stop managing ${facilityName}? You will lose access to its dashboard and requests.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Revoke access",
            style: "destructive",
            onPress: () => {
              void (async () => {
                try {
                  await leaveMembership(membershipId);
                  clearActiveManagedFacilityIfRevoked(facilityId);
                  if (currentUser?.id) {
                    await loadUserMemberships(currentUser.id, true);
                  }
                } catch (error) {
                  Alert.alert(
                    "Error",
                    error instanceof Error
                      ? error.message
                      : "Failed to revoke admin access."
                  );
                }
              })();
            },
          },
        ]
      );
    },
    [
      clearActiveManagedFacilityIfRevoked,
      currentUser?.id,
      loadUserMemberships,
    ]
  );

  const handleSignOut = useCallback(async () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              setSigningOut(true);
              const auth = getAuth();
              
              // Try to sign out from Google if user was signed in with Google
              try {
                // Check if Google Sign-In is available and user is signed in
                if (GoogleSignin.getCurrentUser) {
                  const currentUser = await GoogleSignin.getCurrentUser();
                  if (currentUser) {
                    await GoogleSignin.signOut();
                  }
                }
              } catch {
                // Silently fail if Google Sign-In is not configured or available
              }
              
              // Sign out from Firebase
              await signOut(auth);
              
              // Navigation will be handled by auth state listener in _layout.tsx
              // User will automatically be redirected to auth flow
            } catch (error) {
              console.error("Error signing out:", error);
              Alert.alert("Error", "Failed to sign out. Please try again.");
              setSigningOut(false);
            }
          },
        },
      ]
    );
  }, []);

  const handleProfile = useCallback(() => {
    router.push("/(app)/profileEdit");
  }, []);

  const handleNotifications = useCallback(() => {
    router.push("/(app)/notifications");
  }, []);

  const handleHelp = useCallback(() => {
    Alert.alert("Help & Support", "Help center coming soon!");
  }, []);

  const handleAbout = useCallback(() => {
    Alert.alert(
      "About runBout",
      "Version 1.0.0\n\nConnect with friends through sports and fitness events.",
      [{ text: "OK" }]
    );
  }, []);

  const handleTerms = useCallback(() => {
    setTermsModalVisible(true);
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top"]}>
      <View className="px-6 py-4">
        <Text className="text-2xl font-bold text-gray-900">Settings</Text>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="py-4"
      >
        <View className="px-6">
          <SettingItem label="Edit Profile" onPress={handleProfile} />
          <SettingItem label="Notifications" onPress={handleNotifications} />
          {activeMemberships.length > 0 ? (
            <View className="border-b border-gray-300 py-4">
              <Text className="mb-3 text-base font-semibold text-gray-900">
                Facility Admin Access
              </Text>
              {activeMemberships.map((membership) => (
                <View
                  key={membership.id}
                  className="mb-3 flex-row items-center justify-between rounded-xl bg-white px-3 py-3"
                >
                  <View className="mr-3 flex-1">
                    <Text className="text-base text-gray-900">
                      {membership.facilityName}
                    </Text>
                    <Text className="text-xs text-gray-500">Active admin</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      handleLeaveFacilityAdmin(
                        membership.id,
                        membership.facilityName,
                        membership.facilityId
                      )
                    }
                    className="rounded-lg bg-red-50 px-3 py-2"
                  >
                    <Text className="text-xs font-semibold text-red-600">
                      Revoke access
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}
          <SettingItem
            label="Push Notifications"
            showArrow={false}
            rightElement={
              <Switch
                value={prefs.pushEnabled}
                onValueChange={(value) => {
                  updateNotificationPreferences({ pushEnabled: value }).catch(() => {
                    Alert.alert("Error", "Could not update notification settings.");
                  });
                }}
                trackColor={{ false: "#D1D5DB", true: "#00B0FF" }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#D1D5DB"
              />
            }
          />
          <SettingItem
            label="Email Notifications"
            showArrow={false}
            rightElement={
              <Switch
                value={prefs.emailEnabled}
                onValueChange={(value) => {
                  updateNotificationPreferences({ emailEnabled: value }).catch(() => {
                    Alert.alert("Error", "Could not update notification settings.");
                  });
                }}
                trackColor={{ false: "#D1D5DB", true: "#00B0FF" }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#D1D5DB"
              />
            }
          />
          <SettingItem label="Help & Support" onPress={handleHelp} />
          <SettingItem label="About" onPress={handleAbout} />
          <SettingItem label="Terms of Service" onPress={handleTerms} />
        </View>

        <View className="px-6 pb-8 pt-8">
          <Button
            title={signingOut ? "Signing Out..." : "Sign Out"}
            onPress={handleSignOut}
            color="danger"
            variant="solid"
            size="lg"
            fullWidth
            disabled={signingOut}
            loading={signingOut}
          />
        </View>

        <View className="items-center pb-6">
          <Text className="text-xs text-gray-400">runBout v1.0.0</Text>
        </View>
      </ScrollView>

      {/* Terms and Conditions Modal */}
      <TermsAndConditionsModal
        visible={termsModalVisible}
        onClose={() => setTermsModalVisible(false)}
      />
    </SafeAreaView>
  );
};

export default Settings;