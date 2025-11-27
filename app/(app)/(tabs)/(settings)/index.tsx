import Button from "@/components/Button";
import TermsAndConditionsModal from "@/components/TermsAndConditionsModal";
import { Ionicons } from "@expo/vector-icons";
import { getAuth, signOut } from "@react-native-firebase/auth";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, ScrollView, Switch, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface SettingItemProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  showArrow?: boolean;
  value?: string;
  rightElement?: React.ReactNode;
}

interface SettingSectionProps {
  title: string;
  children: React.ReactNode;
}

const SettingSection: React.FC<SettingSectionProps> = ({ title, children }) => (
  <View className="mb-6">
    <Text className="mb-3 px-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
      {title}
    </Text>
    <View className="bg-white">{children}</View>
  </View>
);

const SettingItem: React.FC<SettingItemProps> = ({
  label,
  icon,
  onPress,
  showArrow = true,
  value,
  rightElement,
}) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={!onPress}
    className="flex-row items-center justify-between border-b border-gray-100 px-4 py-4 active:bg-gray-50"
  >
    <View className="flex-row items-center gap-x-3">
      <View className="h-8 w-8 items-center justify-center">
        <Ionicons name={icon} size={22} color="#333" />
      </View>
      <Text className="text-base text-gray-800">{label}</Text>
    </View>
    <View className="flex-row items-center gap-x-2">
      {value && <Text className="text-sm text-gray-500">{value}</Text>}
      {rightElement}
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={20} color="#969696" />
      )}
    </View>
  </TouchableOpacity>
);

const Settings = () => {
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);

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
              } catch (googleError) {
                // Silently fail if Google Sign-In is not configured or available
                console.log("Google Sign-In not available or user not signed in with Google");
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

  const handlePrivacy = useCallback(() => {
    Alert.alert("Privacy", "Privacy settings coming soon!");
  }, []);

  const handleSecurity = useCallback(() => {
    Alert.alert("Security", "Security settings coming soon!");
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
      {/* Header */}
      <View className="border-b border-gray-100 bg-white px-6 py-4">
        <Text className="text-2xl font-bold text-gray-900">Settings</Text>
      </View>

      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        contentContainerClassName="py-6"
      >
        {/* Account Section */}
        <SettingSection title="Account">
          <SettingItem
            label="Edit Profile"
            icon="person-outline"
            onPress={handleProfile}
          />
          <SettingItem
            label="Notifications"
            icon="notifications-outline"
            onPress={handleNotifications}
          />
        </SettingSection>

        {/* Notification Preferences */}
        <SettingSection title="Notification Preferences">
          <SettingItem
            label="Push Notifications"
            icon="phone-portrait-outline"
            showArrow={false}
            rightElement={
              <Switch
                value={pushNotifications}
                onValueChange={setPushNotifications}
                trackColor={{ false: "#D1D5DB", true: "#00B0FF" }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#D1D5DB"
              />
            }
          />
          <SettingItem
            label="Email Notifications"
            icon="mail-outline"
            showArrow={false}
            rightElement={
              <Switch
                value={emailNotifications}
                onValueChange={setEmailNotifications}
                trackColor={{ false: "#D1D5DB", true: "#00B0FF" }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#D1D5DB"
              />
            }
          />
        </SettingSection>

        {/* Privacy & Security */}
        <SettingSection title="Privacy & Security">
          <SettingItem
            label="Privacy Settings"
            icon="lock-closed-outline"
            onPress={handlePrivacy}
          />
          <SettingItem
            label="Security"
            icon="shield-checkmark-outline"
            onPress={handleSecurity}
          />
        </SettingSection>

        {/* Support */}
        <SettingSection title="Support">
          <SettingItem
            label="Help & Support"
            icon="help-circle-outline"
            onPress={handleHelp}
          />
          <SettingItem
            label="About"
            icon="information-circle-outline"
            onPress={handleAbout}
          />
          <SettingItem
            label="Terms of Service"
            icon="document-text-outline"
            onPress={handleTerms}
          />
        </SettingSection>

        {/* Sign Out Button */}
        <View className="px-4 pb-8 pt-4">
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

        {/* Version Info */}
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