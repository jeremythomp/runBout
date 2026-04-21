import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { useUserStore } from "@/stores/userStore";
import { AmenityItem, normalizeAmenities } from "@/services/FacilityService";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface AmenitiesEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: Array<string | { name: string; added?: boolean; isAvailable?: boolean }>;
}

export default function AmenitiesEditModal({
  visible,
  onClose,
  initialData = [],
}: AmenitiesEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const [amenities, setAmenities] = useState<AmenityItem[]>(normalizeAmenities(initialData));
  const [newAmenity, setNewAmenity] = useState("");
  
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  // Animation values
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

  // Handle open/close animations
  useEffect(() => {
    if (visible) {
      setInternalVisible(true);
      backdropOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      slideOffset.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.ease) });
      slideOffset.value = withTiming(SCREEN_HEIGHT, { 
        duration: 250, 
        easing: Easing.in(Easing.cubic) 
      }, () => {
        runOnJS(setInternalVisible)(false);
      });
    }
  }, [visible, backdropOpacity, slideOffset]);

  useEffect(() => {
    if (visible) {
      setAmenities(normalizeAmenities(initialData));
      setNewAmenity("");
    }
  }, [visible, initialData]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const handleAddAmenity = () => {
    if (newAmenity.trim()) {
      setAmenities([...amenities, { name: newAmenity.trim(), added: true }]);
      setNewAmenity("");
    }
  };

  const handleRemoveAmenity = (index: number) => {
    setAmenities(amenities.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        Alert.alert("Error", "No authenticated user found");
        setLoading(false);
        return;
      }

      const db = getFirestore();
      await updateDoc(doc(db, "users", user.uid), {
        amenities: amenities,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Amenities updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating amenities:", error);
      Alert.alert("Error", "Failed to update amenities. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!internalVisible) return null;

  return (
    <Modal
      visible={internalVisible}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 justify-end">
          {/* Animated Backdrop */}
          <Animated.View 
            style={[
              { 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                backgroundColor: 'rgba(0,0,0,0.5)' 
              },
              backdropStyle
            ]}
          >
            <TouchableOpacity 
              style={{ flex: 1 }} 
              activeOpacity={1} 
              onPress={onClose}
            />
          </Animated.View>

          {/* Animated Content */}
          <Animated.View 
            style={[{ maxHeight: '90%' }, contentStyle]}
            className="rounded-t-3xl bg-white"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-6 py-4">
              <Text className="text-xl font-bold text-gray-800">
                Edit Amenities
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <Text className="mb-4 text-sm text-gray-600">
                Add amenities available at your facility
              </Text>

              {/* Add New Amenity */}
              <View className="mb-4 flex-row gap-2">
                <TextInput
                  value={newAmenity}
                  onChangeText={setNewAmenity}
                  placeholder="Enter amenity name"
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base"
                  onSubmitEditing={handleAddAmenity}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  onPress={handleAddAmenity}
                  className="items-center justify-center rounded-lg bg-[#00B0FF] px-4"
                >
                  <Ionicons name="add" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              {/* Amenities List */}
              <View className="space-y-2">
                {amenities.length === 0 ? (
                  <View className="items-center py-8">
                    <Text className="text-sm text-gray-400">
                      No amenities added yet
                    </Text>
                  </View>
                ) : (
                  amenities.map((amenity, index) => (
                    <View
                      key={index}
                      className="flex-row items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3"
                    >
                      <Text className="flex-1 text-base text-gray-800">
                        {amenity.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleRemoveAmenity(index)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons name="trash-outline" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 py-4">
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                className={`rounded-lg py-4 ${loading ? "bg-gray-400" : "bg-[#00B0FF]"}`}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text className="text-center text-base font-bold text-white">
                    Save Changes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

