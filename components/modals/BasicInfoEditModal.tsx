import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { facilityBasicInfoSchema, FacilityBasicInfoFormData } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";

interface BasicInfoEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: {
    facilityName: string;
    facilityType: string;
    description?: string;
  };
}

export default function BasicInfoEditModal({
  visible,
  onClose,
  initialData,
}: BasicInfoEditModalProps) {
  const [loading, setLoading] = useState(false);
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FacilityBasicInfoFormData>({
    resolver: zodResolver(facilityBasicInfoSchema),
    defaultValues: initialData || {
      facilityName: "",
      facilityType: "",
      description: "",
    },
  });

  useEffect(() => {
    if (visible && initialData) {
      reset(initialData);
    }
  }, [visible, initialData, reset]);

  const onSubmit = async (data: FacilityBasicInfoFormData) => {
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
        facilityName: data.facilityName,
        facilityType: data.facilityType,
        description: data.description || "",
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Basic info updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating basic info:", error);
      Alert.alert("Error", "Failed to update basic info. Please try again.");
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
                Edit Basic Info
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView className="px-6 py-4">
              {/* Facility Name */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Facility Name *
                </Text>
                <Controller
                  control={control}
                  name="facilityName"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter facility name"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.facilityName && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.facilityName.message}
                  </Text>
                )}
              </View>

              {/* Facility Type */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Facility Type *
                </Text>
                <Controller
                  control={control}
                  name="facilityType"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="e.g., Sports Complex, Gym, Stadium"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.facilityType && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.facilityType.message}
                  </Text>
                )}
              </View>

              {/* Description */}
              <View className="mb-4">
                <Text className="mb-2 text-sm font-semibold text-gray-700">
                  Description
                </Text>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      placeholder="Enter facility description"
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      className="rounded-lg border border-gray-300 px-4 py-3 text-base"
                    />
                  )}
                />
                {errors.description && (
                  <Text className="mt-1 text-sm text-red-500">
                    {errors.description.message}
                  </Text>
                )}
              </View>
            </ScrollView>

            {/* Footer */}
            <View className="border-t border-gray-200 px-6 py-4">
              <TouchableOpacity
                onPress={handleSubmit(onSubmit)}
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

