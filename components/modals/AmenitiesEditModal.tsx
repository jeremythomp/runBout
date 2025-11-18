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
} from "react-native";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { useUserStore } from "@/stores/userStore";

interface AmenitiesEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: string[];
}

export default function AmenitiesEditModal({
  visible,
  onClose,
  initialData = [],
}: AmenitiesEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [amenities, setAmenities] = useState<string[]>(initialData);
  const [newAmenity, setNewAmenity] = useState("");
  
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  useEffect(() => {
    if (visible) {
      setAmenities(initialData);
      setNewAmenity("");
    }
  }, [visible, initialData]);

  const handleAddAmenity = () => {
    if (newAmenity.trim()) {
      setAmenities([...amenities, newAmenity.trim()]);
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[90%] rounded-t-3xl bg-white">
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
            <ScrollView className="px-6 py-4">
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
                        {amenity}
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
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

