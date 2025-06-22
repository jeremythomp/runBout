import auth from "@react-native-firebase/auth";
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";

const Page = () => {
  const [loading, setLoading] = useState(false);
const router = useRouter();
  const handleSignOut = async () => {
      try {
        setLoading(true);
        await auth().signOut();
        router.replace("/");
      } catch (error) {
        console.error("Error signing out:", error);
        Alert.alert("Error", "Failed to sign out. Please try again.");
      } finally {
        setLoading(false);
      }
    };
  return (
    <SafeAreaView className='mx-8 flex-1'>
      <Text className='text-4xl text-red-700'>homeeeeeee</Text>
       <TouchableOpacity
          onPress={handleSignOut}
          disabled={loading}
          className="mt-4 rounded-lg bg-red-500 px-6 py-3"
        >
          <Text className="text-center font-semibold text-white">
            {loading ? "Signing Out..." : "Sign Out"}
          </Text>
        </TouchableOpacity>
    </SafeAreaView>
  )
}

export default Page